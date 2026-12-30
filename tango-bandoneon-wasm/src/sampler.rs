//! Real-time 16-voice polyphonic acoustic multi-sampler with bellows physics coupling.
//!
//! Features:
//! - 4-point Catmull-Rom cubic Hermite interpolation (transparent pitch shifting)
//! - Equal-power crossfade looping (zero clicks on infinite sustain)
//! - Bellows-driven dynamic low-pass filter (soft whisper -> fiery tango marcato)
//! - Free-reed nonlinear pitch sag under heavy bellows pressure (~-7 cents sfzorzando)
//! - Opening (*Abriendo*) vs Closing (*Cerrando*) acoustic resonance shift

use crate::sf2::{SampleBank, SampleZone};
use synth_core::Hand;

pub const MAX_SAMPLER_VOICES: usize = 16;
pub const NUM_BANKS: usize = 3;

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum BankId {
    Troilo = 0,
    Ela1930 = 1,
    MiBandoneon = 2,
}

impl BankId {
    pub fn from_u8(id: u8) -> Self {
        match id {
            0 => Self::Troilo,
            1 => Self::Ela1930,
            _ => Self::MiBandoneon,
        }
    }
}

#[derive(Debug, Clone, Copy)]
struct SamplerVoice {
    active: bool,
    key_down: bool,
    midi_note: u8,
    hand: Hand,
    bank_idx: usize,
    zone_idx: usize,
    age: u64,
    pos: f64,
    base_inc: f64,
    velocity: f32,
    env: f32,
    attack_inc: f32,
    release_mul: f32,
    /// Per-voice dynamic lowpass filter (models bellows brightness + abriendo/cerrando tone)
    lp_state: f32,
    lp_state2: f32,
    /// Subtle organic reed detune (in ratio, e.g. ±1.5 cents)
    detune_ratio: f64,
}

impl SamplerVoice {
    fn inactive() -> Self {
        Self {
            active: false,
            key_down: false,
            midi_note: 60,
            hand: Hand::RightCantabile,
            bank_idx: 0,
            zone_idx: 0,
            age: 0,
            pos: 0.0,
            base_inc: 1.0,
            velocity: 0.8,
            env: 0.0,
            attack_inc: 0.01,
            release_mul: 0.998,
            lp_state: 0.0,
            lp_state2: 0.0,
            detune_ratio: 1.0,
        }
    }
}

/// 4-point Catmull-Rom cubic interpolation at fractional index `pos`.
#[inline(always)]
fn read_cubic(data: &[f32], pos: f64) -> f32 {
    let len = data.len();
    if len < 4 {
        return 0.0;
    }
    let idx = (pos as usize).min(len - 2);
    let frac = (pos - idx as f64) as f32;

    let i0 = idx.saturating_sub(1);
    let i1 = idx;
    let i2 = (idx + 1).min(len - 1);
    let i3 = (idx + 2).min(len - 1);

    let y0 = data[i0];
    let y1 = data[i1];
    let y2 = data[i2];
    let y3 = data[i3];

    let c0 = y1;
    let c1 = 0.5 * (y2 - y0);
    let c2 = y0 - 2.5 * y1 + 2.0 * y2 - 0.5 * y3;
    let c3 = 0.5 * (y3 - y0) + 1.5 * (y1 - y2);
    ((c3 * frac + c2) * frac + c1) * frac + c0
}

/// Reads from a `SampleZone` with seamless equal-power loop crossfade.
#[inline(always)]
fn read_zone_sample(zone: &SampleZone, pos: f64) -> f32 {
    let s = read_cubic(&zone.data, pos);
    if !zone.loop_enabled {
        return s;
    }
    let le = zone.loop_end as f64;
    let ls = zone.loop_start as f64;
    let loop_len = le - ls;
    // Crossfade up to 1024 samples (~23 ms) at the loop boundary, capped at 20% of loop length
    let xfade = (loop_len * 0.20).min(1024.0);
    if xfade > 16.0 && pos > le - xfade && ls >= xfade {
        let t = ((pos - (le - xfade)) / xfade).clamp(0.0, 1.0) as f32;
        let pre_pos = ls - xfade + (pos - (le - xfade));
        let s_pre = read_cubic(&zone.data, pre_pos);
        // Smooth equal-power-like Hann crossfade
        let w_pre = 0.5 - 0.5 * (t * core::f32::consts::PI).cos();
        return s * (1.0 - w_pre) + s_pre * w_pre;
    }
    s
}

#[derive(Debug, Clone)]
pub struct AcousticSampler {
    sample_rate: f32,
    banks: [SampleBank; NUM_BANKS],
    voices: [SamplerVoice; MAX_SAMPLER_VOICES],
    event_counter: u64,
    reference_hz: f32,
}

impl AcousticSampler {
    pub fn new(sample_rate: f32) -> Self {
        Self {
            sample_rate: sample_rate.max(8000.0),
            banks: core::array::from_fn(|_| SampleBank::default()),
            voices: [SamplerVoice::inactive(); MAX_SAMPLER_VOICES],
            event_counter: 0,
            reference_hz: 440.0,
        }
    }

    pub fn set_reference_hz(&mut self, hz: f32) {
        self.reference_hz = hz.clamp(415.0, 466.0);
    }

    pub fn set_bank(&mut self, bank_id: BankId, bank: SampleBank) {
        let idx = bank_id as usize;
        // Stop voices referencing this bank before replacing it
        for v in &mut self.voices {
            if v.bank_idx == idx {
                v.active = false;
                v.key_down = false;
            }
        }
        self.banks[idx] = bank;
    }

    pub fn add_zone(&mut self, bank_id: BankId, zone: SampleZone) {
        let idx = bank_id as usize;
        self.banks[idx].zones.push(zone);
    }

    pub fn is_bank_loaded(&self, bank_id: BankId) -> bool {
        self.banks[bank_id as usize].is_loaded()
    }

    pub fn active_voice_count(&self) -> usize {
        self.voices.iter().filter(|v| v.active).count()
    }

    pub fn all_notes_off(&mut self) {
        for v in &mut self.voices {
            v.active = false;
            v.key_down = false;
        }
    }

    fn allocate_voice(&self, note: u8, hand: Hand) -> usize {
        for (i, v) in self.voices.iter().enumerate() {
            if v.active && v.midi_note == note && v.hand == hand {
                return i;
            }
        }
        for (i, v) in self.voices.iter().enumerate() {
            if !v.active {
                return i;
            }
        }
        if let Some((i, _)) = self
            .voices
            .iter()
            .enumerate()
            .filter(|(_, v)| !v.key_down)
            .min_by_key(|(_, v)| v.age)
        {
            return i;
        }
        self.voices
            .iter()
            .enumerate()
            .min_by_key(|(_, v)| v.age)
            .map(|(i, _)| i)
            .unwrap_or(0)
    }

    pub fn note_on(&mut self, bank_id: BankId, note: u8, velocity: u8, hand: Hand) {
        let b_idx = bank_id as usize;
        let bank = &self.banks[b_idx];
        if !bank.is_loaded() {
            return;
        }
        let zone_idx = match bank.find_zone(note) {
            Some(z) => {
                // Find index of z in bank.zones
                let z_ptr = z as *const SampleZone;
                bank.zones
                    .iter()
                    .position(|item| core::ptr::eq(item as *const SampleZone, z_ptr))
                    .unwrap_or(0)
            }
            None => return,
        };
        let z = &bank.zones[zone_idx];

        self.event_counter = self.event_counter.wrapping_add(1);
        let v_idx = self.allocate_voice(note, hand);
        let vel_norm = (velocity.min(127) as f32 / 127.0).clamp(0.05, 1.0);

        // Compute exact pitch ratio: target MIDI note + reference_hz offset vs sample root + fine tune
        let semitones = (note as f64 - z.root_midi as f64) + (z.fine_tune_cents as f64 / 100.0);
        let ref_ratio = (self.reference_hz as f64) / 440.0;
        let pitch_ratio = 2.0f64.powf(semitones / 12.0) * ref_ratio;
        let base_inc = pitch_ratio * (z.sample_rate as f64 / self.sample_rate as f64);

        // Attack: fast snappy tango marcato (6 ms) at high vel, softer lyrical bloom (24 ms) at low vel
        let attack_sec = 0.024 - 0.018 * vel_norm;
        let attack_inc = (1.0 / (attack_sec * self.sample_rate)).clamp(0.0005, 0.2);

        // Natural reed damping release: ~72 ms
        let release_sec = if matches!(hand, Hand::LeftBajos) {
            0.095
        } else {
            0.068
        };
        let release_mul = (-1.0 / (release_sec * self.sample_rate)).exp();

        // Deterministic micro-detune (±1.2 cents) per voice slot for lush chorus warmth in chords
        let detune_cents = (((v_idx as f64 * 37.0) % 7.0) - 3.0) * 0.4;
        let detune_ratio = 2.0f64.powf(detune_cents / 1200.0);

        let v = &mut self.voices[v_idx];
        v.active = true;
        v.key_down = true;
        v.midi_note = note;
        v.hand = hand;
        v.bank_idx = b_idx;
        v.zone_idx = zone_idx;
        v.age = self.event_counter;
        v.pos = 0.0;
        v.base_inc = base_inc;
        v.velocity = vel_norm;
        v.env = 0.0;
        v.attack_inc = attack_inc;
        v.release_mul = release_mul;
        v.lp_state = 0.0;
        v.lp_state2 = 0.0;
        v.detune_ratio = detune_ratio;
    }

    pub fn note_off(&mut self, note: u8, hand: Hand) {
        for v in &mut self.voices {
            if v.active && v.key_down && v.midi_note == note && v.hand == hand {
                v.key_down = false;
            }
        }
    }

    /// Renders one stereo sample `(left_bajos_bus, right_cantabile_bus)` modulated by bellows physics.
    /// `closing` = `true` when closing the bellows (*Cerrando*), `false` when opening (*Abriendo*).
    #[inline(always)]
    pub fn tick(&mut self, bellows_pressure: f32, closing: bool) -> (f32, f32) {
        let mut sum_l = 0.0f32;
        let mut sum_r = 0.0f32;

        // Nonlinear bellows dynamics: expressive quiet pp to blazing ff
        let p = bellows_pressure.clamp(0.0, 1.5);
        // Real free reeds flatten slightly (~6-8 cents) under strong tango sforzando bellows pressure
        let pitch_sag = 1.0 - (0.0038 * p * p) as f64;

        // Bellows brightness: soft air is warm/mellow (~1.3 kHz), strong fueye opens full reed sheen (~12 kHz).
        // Closing (*Cerrando*) reeds sit on the inner reedblock face -> slightly darker, warmer wood tone.
        let dir_brightness = if closing { 0.84 } else { 1.0 };
        let base_cutoff = (1100.0 + 11200.0 * (p.min(1.15) / 1.15).powf(1.35)) * dir_brightness;
        let alpha_treble =
            (1.0 - (-core::f32::consts::TAU * base_cutoff / self.sample_rate).exp()).clamp(0.03, 0.98);
        let alpha_bass = (1.0
            - (-core::f32::consts::TAU * (base_cutoff * 0.78) / self.sample_rate).exp())
        .clamp(0.03, 0.95);

        let bellows_gain = 0.14 + 0.96 * p.powf(0.88);

        for v in &mut self.voices {
            if !v.active {
                continue;
            }
            let bank = &self.banks[v.bank_idx];
            let zone = match bank.zones.get(v.zone_idx) {
                Some(z) => z,
                None => {
                    v.active = false;
                    continue;
                }
            };

            if v.key_down {
                v.env = (v.env + v.attack_inc).min(1.0);
            } else {
                v.env *= v.release_mul;
                if v.env < 1e-4 {
                    v.active = false;
                    continue;
                }
            }

            let raw = read_zone_sample(zone, v.pos);

            // Advance playback head with loop wrapping
            v.pos += v.base_inc * v.detune_ratio * pitch_sag;
            if zone.loop_enabled {
                let le = zone.loop_end as f64;
                let ls = zone.loop_start as f64;
                if v.pos >= le {
                    let loop_len = (le - ls).max(1.0);
                    v.pos = ls + ((v.pos - ls) % loop_len);
                }
            } else if v.pos >= (zone.data.len().saturating_sub(2)) as f64 {
                v.active = false;
                continue;
            }

            // 2-pole gentle bellows dynamic low-pass filter
            let alpha = match v.hand {
                Hand::LeftBajos => alpha_bass,
                Hand::RightCantabile => alpha_treble,
            };
            v.lp_state += alpha * (raw - v.lp_state);
            v.lp_state2 += alpha * (v.lp_state - v.lp_state2);

            let sig = v.lp_state2 * v.env * (0.45 + 0.55 * v.velocity) * bellows_gain * 0.48;
            match v.hand {
                Hand::LeftBajos => sum_l += sig,
                Hand::RightCantabile => sum_r += sig,
            }
        }

        (sum_l, sum_r)
    }
}
