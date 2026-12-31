//! `tango-bandoneon-wasm`: Ultra-Realistic Argentine Tango Doble A Bandoneon Hybrid Engine.
//!
//! Combines:
//! 1. `synth-core` (BandoPM) real-time free-reed physical modeling (8' + 4' coupled reeds,
//!    10-mode Left/Right wooden *cabezal* resonators, physiological *fueye* bellows pulsation).
//! 2. `AcousticSampler` real-time Rust multi-sampler playing authentic Aníbal Troilo Doble A
//!    recordings (`mi_troilo`), 1930 ELA European Bandoneon (`bandoneon_v2.sf2`), and
//!    55-note chromatic `Bandoneon.sf2` — dynamically sculpted by bellows pressure & direction.
//! 3. `MechanicsEngine` (*zapatilla* leather pads, mother-of-pearl button clicks, reed breath,
//!    and *botón de aire* release valve).
//! 4. `PostProcessor` (Haas binaural spatializer, optical bus compressor, Buenos Aires *salón* reverb).

pub mod mechanics;
pub mod sampler;
pub mod sf2;
pub mod vintage;

use mechanics::MechanicsEngine;
use sampler::{AcousticSampler, BankId};
use synth_core::{
    BandoneonPreset, BellowsModel, Hand, KeyboardMode, MidiEvent, PostProcessor, SynthEngine,
    SynthVersion, VelocityMode,
};
use vintage::VintageVictorChain;

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum EngineMode {
    /// Real Aníbal Troilo Doble A recordings + BandoPM physical modeling reeds
    HybridTroilo = 0,
    /// Real 1930 ELA European Bandoneon SF2 + BandoPM physical modeling reeds
    HybridEla1930 = 1,
    /// Real 55-sample chromatic Bandoneon SF2 + BandoPM physical modeling reeds
    HybridMiBandoneon = 2,
    /// 100% pure Rust physical modeling (BandoPM V5 Vivo)
    PurePhysicalModel = 3,
    /// 1940 Juan D'Arienzo 4-Bandoneon Fila (Troilo+ELA unison 15c spread + RCA Victor ribbon-mic & tube chain)
    FilaDArienzo1940 = 4,
}

impl EngineMode {
    pub fn from_u8(id: u8) -> Self {
        match id {
            0 => Self::HybridTroilo,
            1 => Self::HybridEla1930,
            2 => Self::HybridMiBandoneon,
            3 => Self::PurePhysicalModel,
            _ => Self::FilaDArienzo1940,
        }
    }

    pub fn bank_id(self) -> Option<BankId> {
        match self {
            Self::HybridTroilo | Self::FilaDArienzo1940 => Some(BankId::Troilo),
            Self::HybridEla1930 => Some(BankId::Ela1930),
            Self::HybridMiBandoneon => Some(BankId::MiBandoneon),
            Self::PurePhysicalModel => None,
        }
    }
}

pub struct TangoContext {
    pm_engine: SynthEngine,
    pm_presets: [BandoneonPreset; SynthVersion::COUNT],
    sampler: AcousticSampler,
    bellows: BellowsModel,
    mechanics: MechanicsEngine,
    post: PostProcessor,
    vintage: VintageVictorChain,

    engine_mode: EngineMode,
    /// Blend in hybrid mode: `0.0` = 100% acoustic samples, `1.0` = 100% physical model.
    pm_blend: f32,
    /// `false` = Abriendo (Opening), `true` = Cerrando (Closing).
    bellows_closing: bool,
    stereo_width: f32,
    master_gain: f32,
    cc11_msb: u8,
    last_peak: f32,

    left_buf: [f32; 128],
    right_buf: [f32; 128],
    pm_left_buf: [f32; 128],
    pm_right_buf: [f32; 128],
}

impl TangoContext {
    pub fn new(sample_rate: f32) -> Self {
        let sr = sample_rate.max(8000.0);
        let pm_presets: [BandoneonPreset; SynthVersion::COUNT] =
            core::array::from_fn(|i| BandoneonPreset::for_version(SynthVersion::from_u8(i as u8)));
        let mut pm_engine = SynthEngine::new(sr, pm_presets[SynthVersion::V5Vivo as usize].clone());
        // Disable internal PM post so our unified master PostProcessor glues samples + PM + mechanics together!
        pm_engine.set_post_enabled(false);
        pm_engine.set_keyboard_mode(KeyboardMode::DualChannelBandolibre);
        pm_engine.set_velocity_mode(VelocityMode::Articulation);
        pm_engine.set_stereo_width(1.0); // Keep PM manuals separated until master stereo stage

        let mut bellows = BellowsModel::new(sr);
        bellows.set_smoothing(1.25, 4.0, 10.0);
        bellows.set_pulsation_depth(0.055); // Subtle physiological fueye breathing!
        bellows.set_expression_norm(0.72);
        pm_engine.handle_midi_event(MidiEvent::ExpressionNormalized(0.72));

        let mut post = PostProcessor::new(sr);
        post.enabled = true;
        post.comp_amount = 0.35;
        post.reverb_mix = 0.24;
        post.reverb_size = 0.48;
        post.spatial_amount = 0.65;

        Self {
            pm_engine,
            pm_presets,
            sampler: AcousticSampler::new(sr),
            bellows,
            mechanics: MechanicsEngine::new(sr),
            post,
            vintage: VintageVictorChain::new(sr),
            engine_mode: EngineMode::HybridTroilo,
            pm_blend: 0.24,
            bellows_closing: false,
            stereo_width: 0.78,
            master_gain: 1.05,
            cc11_msb: 92,
            last_peak: 0.0,
            left_buf: [0.0; 128],
            right_buf: [0.0; 128],
            pm_left_buf: [0.0; 128],
            pm_right_buf: [0.0; 128],
        }
    }

    pub fn handle_midi(&mut self, status: u8, data1: u8, data2: u8) {
        let cmd = status & 0xF0;
        let ch = status & 0x0F;
        let hand = if ch == 0 {
            Hand::LeftBajos
        } else if ch == 1 {
            Hand::RightCantabile
        } else if data1 < 60 {
            Hand::LeftBajos
        } else {
            Hand::RightCantabile
        };
        let is_left = matches!(hand, Hand::LeftBajos);

        // Route to physical modeling engine
        self.pm_engine.handle_raw_midi(status, data1, data2);

        match cmd {
            0x90 if data2 > 0 => {
                let vel_norm = (data2 as f32 / 127.0).clamp(0.05, 1.0);
                self.mechanics.trigger_key_click(is_left, false, vel_norm);
                self.bellows.notify_note_on(data2);
                if self.engine_mode == EngineMode::FilaDArienzo1940 {
                    self.sampler.note_on_fila(data1, data2, hand);
                } else if let Some(bank_id) = self.active_loaded_bank() {
                    self.sampler.note_on(bank_id, data1, data2, hand);
                }
            }
            0x80 | 0x90 => {
                let rel_norm = (data2 as f32 / 127.0).clamp(0.15, 1.0);
                self.mechanics.trigger_key_click(is_left, true, rel_norm);
                self.sampler.note_off(data1, hand);
            }
            0xB0 if data1 == 11 => {
                self.cc11_msb = data2.min(127);
                self.bellows.set_cc11(self.cc11_msb);
            }
            0xB0 if data1 == 43 => {
                let val14 = (((self.cc11_msb as u16) << 7) | (data2.min(127) as u16)) as f32
                    / 16383.0;
                self.bellows.set_expression_norm(val14);
            }
            0xB0 if data1 == 120 || data1 == 123 => {
                self.sampler.all_notes_off();
            }
            _ => {}
        }
    }

    fn active_loaded_bank(&self) -> Option<BankId> {
        let preferred = self.engine_mode.bank_id()?;
        if self.sampler.is_bank_loaded(preferred) {
            return Some(preferred);
        }
        // Graceful fallback if preferred bank is still streaming over HTTP
        for cand in [BankId::Troilo, BankId::Ela1930, BankId::MiBandoneon] {
            if self.sampler.is_bank_loaded(cand) {
                return Some(cand);
            }
        }
        None
    }

    #[inline(always)]
    fn soft_limit(x: f32) -> f32 {
        x / (1.0 + x * x).sqrt()
    }

    pub fn render_quantum(&mut self) {
        let use_sampler = self.active_loaded_bank().is_some();
        let is_fila = self.engine_mode == EngineMode::FilaDArienzo1940;
        let pm_weight = if !use_sampler || self.engine_mode == EngineMode::PurePhysicalModel {
            1.0
        } else if is_fila {
            // Subtle BandoPM reed grit beneath the 4-bandoneon fila (22% max)
            (self.pm_blend * 0.75).clamp(0.08, 0.30)
        } else {
            self.pm_blend.clamp(0.0, 1.0)
        };
        let samp_weight = if !use_sampler || self.engine_mode == EngineMode::PurePhysicalModel {
            0.0
        } else if is_fila {
            1.0
        } else {
            1.0 - pm_weight * 0.65
        };

        // Render physical modeling engine only when contributing
        if pm_weight > 0.001 {
            self.pm_engine
                .render(&mut self.pm_left_buf, &mut self.pm_right_buf);
        } else {
            self.pm_left_buf.fill(0.0);
            self.pm_right_buf.fill(0.0);
        }

        let w = self.stereo_width.clamp(0.0, 1.0);
        let pan_main = 0.5 + 0.5 * w;
        let pan_cross = 0.5 - 0.5 * w;
        let active_voices = self.sampler.active_voice_count();
        let closing = self.bellows_closing;
        let gain = self.master_gain;
        let mut peak = 0.0f32;

        for i in 0..128 {
            let p_bellows = self.bellows.tick(active_voices as f32 * 0.25, 0.35);

            let (samp_l, samp_r) = if samp_weight > 0.001 {
                self.sampler.tick(p_bellows, closing)
            } else {
                (0.0, 0.0)
            };

            let (mech_l, mech_r) = self.mechanics.tick(p_bellows, active_voices);

            // Combine left (*Bajos*) and right (*Cantabile*) acoustic boxes
            let pm_l = self.pm_left_buf[i] * pm_weight;
            let pm_r = self.pm_right_buf[i] * pm_weight;

            let box_l = samp_l * samp_weight + pm_l;
            let box_r = samp_r * samp_weight + pm_r;

            let stereo_l = (pan_main * box_l + pan_cross * box_r + mech_l) * gain;
            let stereo_r = (pan_cross * box_l + pan_main * box_r + mech_r) * gain;

            let (mut post_l, mut post_r) = self.post.tick_stereo(stereo_l, stereo_r);
            if is_fila {
                (post_l, post_r) = self.vintage.tick_stereo(post_l, post_r, active_voices > 0);
            }
            let out_l = Self::soft_limit(post_l);
            let out_r = Self::soft_limit(post_r);
            self.left_buf[i] = out_l;
            self.right_buf[i] = out_r;

            let m = out_l.abs().max(out_r.abs());
            if m > peak {
                peak = m;
            }
        }
        self.last_peak = peak;
    }
}

// ============================
// WebAssembly C-ABI Exports
// ============================

#[no_mangle]
pub extern "C" fn tango_create(sample_rate: f32) -> *mut TangoContext {
    Box::into_raw(Box::new(TangoContext::new(sample_rate)))
}

#[no_mangle]
pub unsafe extern "C" fn tango_destroy(ctx: *mut TangoContext) {
    if !ctx.is_null() {
        drop(Box::from_raw(ctx));
    }
}

#[no_mangle]
pub extern "C" fn tango_alloc(len: usize) -> *mut u8 {
    let mut v = Vec::<u8>::with_capacity(len);
    let ptr = v.as_mut_ptr();
    core::mem::forget(v);
    ptr
}

#[no_mangle]
pub unsafe extern "C" fn tango_dealloc(ptr: *mut u8, len: usize) {
    if !ptr.is_null() && len > 0 {
        drop(Vec::from_raw_parts(ptr, 0, len));
    }
}

/// Parses an `.sf2` buffer from WASM linear memory into `bank_id` (`1 = Ela1930`, `2 = MiBandoneon`).
/// Returns the number of loaded zones on success, or `-1` on error.
#[no_mangle]
pub unsafe extern "C" fn tango_load_sf2(
    ctx: *mut TangoContext,
    bank_id: u8,
    ptr: *const u8,
    len: usize,
) -> i32 {
    let Some(c) = ctx.as_mut() else {
        return -1;
    };
    if ptr.is_null() || len < 64 {
        return -1;
    }
    let slice = core::slice::from_raw_parts(ptr, len);
    match sf2::parse_sf2(slice) {
        Ok(bank) => {
            let count = bank.zones.len() as i32;
            c.sampler.set_bank(BankId::from_u8(bank_id), bank);
            count
        }
        Err(_) => -1,
    }
}

/// Parses a 16-bit PCM WAV sample and appends it as a zone to `bank_id` (`0 = Troilo`).
/// Returns `1` on success, `-1` on error.
#[no_mangle]
pub unsafe extern "C" fn tango_load_wav_zone(
    ctx: *mut TangoContext,
    bank_id: u8,
    root_midi: u8,
    fine_cents: f32,
    key_lo: u8,
    key_hi: u8,
    ptr: *const u8,
    len: usize,
) -> i32 {
    let Some(c) = ctx.as_mut() else {
        return -1;
    };
    if ptr.is_null() || len < 44 {
        return -1;
    }
    let slice = core::slice::from_raw_parts(ptr, len);
    match sf2::parse_wav_zone(slice, root_midi, fine_cents, key_lo, key_hi) {
        Ok(zone) => {
            c.sampler.add_zone(BankId::from_u8(bank_id), zone);
            1
        }
        Err(_) => -1,
    }
}

#[no_mangle]
pub unsafe extern "C" fn tango_handle_midi(
    ctx: *mut TangoContext,
    status: u8,
    data1: u8,
    data2: u8,
) {
    if let Some(c) = ctx.as_mut() {
        c.handle_midi(status, data1, data2);
    }
}

#[no_mangle]
pub unsafe extern "C" fn tango_set_bellows_direction(ctx: *mut TangoContext, closing: u8) {
    if let Some(c) = ctx.as_mut() {
        c.bellows_closing = closing != 0;
    }
}

#[no_mangle]
pub unsafe extern "C" fn tango_set_bellows_pressure(ctx: *mut TangoContext, pressure: f32) {
    if let Some(c) = ctx.as_mut() {
        let p = pressure.clamp(0.0, 1.0);
        c.bellows.set_expression_norm(p);
        c.pm_engine
            .handle_midi_event(MidiEvent::ExpressionNormalized(p));
    }
}

#[no_mangle]
pub unsafe extern "C" fn tango_set_air_valve(
    ctx: *mut TangoContext,
    pressed: u8,
    velocity: f32,
) {
    if let Some(c) = ctx.as_mut() {
        c.mechanics.set_air_valve(pressed != 0, velocity);
    }
}

#[no_mangle]
pub unsafe extern "C" fn tango_set_engine_mode(ctx: *mut TangoContext, mode: u8) {
    if let Some(c) = ctx.as_mut() {
        c.engine_mode = EngineMode::from_u8(mode);
    }
}

#[no_mangle]
pub unsafe extern "C" fn tango_set_pm_blend(ctx: *mut TangoContext, blend: f32) {
    if let Some(c) = ctx.as_mut() {
        c.pm_blend = blend.clamp(0.0, 1.0);
    }
}

#[no_mangle]
pub unsafe extern "C" fn tango_set_mechanics_level(ctx: *mut TangoContext, level: f32) {
    if let Some(c) = ctx.as_mut() {
        c.mechanics.mechanics_level = level.clamp(0.0, 1.0);
    }
}

#[no_mangle]
pub unsafe extern "C" fn tango_set_air_level(ctx: *mut TangoContext, level: f32) {
    if let Some(c) = ctx.as_mut() {
        c.mechanics.air_level = level.clamp(0.0, 1.0);
    }
}

#[no_mangle]
pub unsafe extern "C" fn tango_set_reference_hz(ctx: *mut TangoContext, hz: f32) {
    if let Some(c) = ctx.as_mut() {
        let clamped = hz.clamp(415.0, 466.0);
        c.pm_engine.set_reference_hz(clamped);
        c.sampler.set_reference_hz(clamped);
    }
}

#[no_mangle]
pub unsafe extern "C" fn tango_set_stereo_width(ctx: *mut TangoContext, width: f32) {
    if let Some(c) = ctx.as_mut() {
        c.stereo_width = width.clamp(0.0, 1.0);
    }
}

#[no_mangle]
pub unsafe extern "C" fn tango_set_master_gain(ctx: *mut TangoContext, gain: f32) {
    if let Some(c) = ctx.as_mut() {
        c.master_gain = gain.clamp(0.0, 2.0);
    }
}

#[no_mangle]
pub unsafe extern "C" fn tango_set_pm_version(ctx: *mut TangoContext, ver_id: u8) {
    if let Some(c) = ctx.as_mut() {
        let ver = SynthVersion::from_u8(ver_id);
        let idx = (ver as usize).min(SynthVersion::COUNT - 1);
        c.pm_engine.apply_preset_ref(&c.pm_presets[idx]);
    }
}

#[no_mangle]
pub unsafe extern "C" fn tango_set_post_params(
    ctx: *mut TangoContext,
    enabled: u8,
    comp_amount: f32,
    reverb_mix: f32,
    reverb_size: f32,
    spatial_amount: f32,
) {
    if let Some(c) = ctx.as_mut() {
        c.post.enabled = enabled != 0;
        c.post.comp_amount = comp_amount.clamp(0.0, 1.0);
        c.post.reverb_mix = reverb_mix.clamp(0.0, 1.0);
        c.post.reverb_size = reverb_size.clamp(0.0, 1.0);
        c.post.spatial_amount = spatial_amount.clamp(0.0, 1.0);
    }
}

#[no_mangle]
pub unsafe extern "C" fn tango_render_quantum(ctx: *mut TangoContext) {
    if let Some(c) = ctx.as_mut() {
        c.render_quantum();
    }
}

#[no_mangle]
pub unsafe extern "C" fn tango_left_ptr(ctx: *const TangoContext) -> *const f32 {
    (*ctx).left_buf.as_ptr()
}

#[no_mangle]
pub unsafe extern "C" fn tango_right_ptr(ctx: *const TangoContext) -> *const f32 {
    (*ctx).right_buf.as_ptr()
}

#[no_mangle]
pub unsafe extern "C" fn tango_get_peak_level(ctx: *const TangoContext) -> f32 {
    if let Some(c) = ctx.as_ref() {
        c.last_peak
    } else {
        0.0
    }
}

#[no_mangle]
pub unsafe extern "C" fn tango_get_gr_db(ctx: *const TangoContext) -> f32 {
    if let Some(c) = ctx.as_ref() {
        c.post.last_gain_reduction_db()
    } else {
        0.0
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_hybrid_engine_with_real_sf2_and_wav_files() {
        let mut ctx = TangoContext::new(48000.0);

        // Load real 1930 ELA SF2
        let sf2_ela = std::fs::read(
            "../estudio-simuladores/bandoneon-studio/sound/bandoneon_v2.sf2",
        )
        .expect("bandoneon_v2.sf2 missing");
        let bank_ela = sf2::parse_sf2(&sf2_ela).expect("Failed to parse ELA SF2");
        assert_eq!(bank_ela.zones.len(), 12);
        ctx.sampler.set_bank(BankId::Ela1930, bank_ela);

        // Load real 55-sample Mi Bandoneon SF2
        let sf2_mi = std::fs::read(
            "../sonidos-vst-sintesis/bandoneonSimulator/Bandoneon.sf2",
        )
        .expect("Bandoneon.sf2 missing");
        let bank_mi = sf2::parse_sf2(&sf2_mi).expect("Failed to parse Mi Bandoneon SF2");
        assert_eq!(bank_mi.zones.len(), 55);
        ctx.sampler.set_bank(BankId::MiBandoneon, bank_mi);

        // Load real Troilo A4 WAV sample
        let wav_a4 = std::fs::read(
            "../hardware-midi/BandolicaAdaptadorPy/mi_troilo/6_a4.wav",
        )
        .expect("6_a4.wav missing");
        let zone_a4 = sf2::parse_wav_zone(&wav_a4, 69, -16.0, 0, 127)
            .expect("Failed to parse Troilo WAV");
        assert!(zone_a4.loop_enabled);
        ctx.sampler.add_zone(BankId::Troilo, zone_a4);

        // Test all 5 modes (including Fila D'Arienzo 1940!) with A minor tango chord
        for mode_id in 0..=4u8 {
            ctx.engine_mode = EngineMode::from_u8(mode_id);
            ctx.bellows.set_expression_norm(0.85);
            ctx.pm_engine
                .handle_midi_event(MidiEvent::ExpressionNormalized(0.85));

            ctx.handle_midi(0x90, 45, 110); // Left A2
            ctx.handle_midi(0x91, 69, 105); // Right A4
            ctx.handle_midi(0x91, 72, 100); // Right C5

            let mut max_val = 0.0f32;
            for _ in 0..40 {
                ctx.render_quantum();
                for i in 0..128 {
                    let l = ctx.left_buf[i];
                    let r = ctx.right_buf[i];
                    assert!(l.is_finite() && r.is_finite(), "NaN/Inf in mode {mode_id}");
                    assert!(l.abs() <= 1.0 && r.abs() <= 1.0, "Clipped in mode {mode_id}");
                    max_val = max_val.max(l.abs()).max(r.abs());
                }
            }
            assert!(max_val > 0.05, "Mode {mode_id} produced silence ({max_val})");

            // Release notes & test air valve
            ctx.handle_midi(0x80, 45, 64);
            ctx.handle_midi(0x81, 69, 64);
            ctx.handle_midi(0x81, 72, 64);
            ctx.mechanics.set_air_valve(true, 0.8);
            ctx.render_quantum();
            ctx.mechanics.set_air_valve(false, 0.0);
        }
    }
}
