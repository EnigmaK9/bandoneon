//! Zero-dependency SoundFont 2 (`.sf2`) and PCM WAV parser for WebAssembly.

/// A single playable acoustic sample zone with loop points and pitch metadata.
#[derive(Debug, Clone)]
pub struct SampleZone {
    pub key_lo: u8,
    pub key_hi: u8,
    pub root_midi: u8,
    /// Pitch correction in cents (+ = sharper sample, - = flatter sample).
    pub fine_tune_cents: f32,
    pub sample_rate: f32,
    pub loop_start: usize,
    pub loop_end: usize,
    pub loop_enabled: bool,
    pub data: Vec<f32>,
}

/// Collection of sample zones forming a playable instrument bank.
#[derive(Debug, Clone, Default)]
pub struct SampleBank {
    pub zones: Vec<SampleZone>,
}

impl SampleBank {
    pub fn is_loaded(&self) -> bool {
        !self.zones.is_empty()
    }

    /// Finds the best matching zone for a MIDI note (exact key range match, else nearest root).
    pub fn find_zone(&self, midi_note: u8) -> Option<&SampleZone> {
        // First pass: exact key range match (preferring closest root if ranges overlap)
        let mut best_in_range: Option<(&SampleZone, i32)> = None;
        for z in &self.zones {
            if midi_note >= z.key_lo && midi_note <= z.key_hi {
                let dist = (midi_note as i32 - z.root_midi as i32).abs();
                if best_in_range.map_or(true, |(_, d)| dist < d) {
                    best_in_range = Some((z, dist));
                }
            }
        }
        if let Some((z, _)) = best_in_range {
            return Some(z);
        }
        // Fallback: closest root note across entire bank
        self.zones
            .iter()
            .min_by_key(|z| (midi_note as i32 - z.root_midi as i32).abs())
    }
}

#[inline]
fn read_u16_le(bytes: &[u8], off: usize) -> Option<u16> {
    let slice = bytes.get(off..off + 2)?;
    Some(u16::from_le_bytes([slice[0], slice[1]]))
}

#[inline]
fn read_i16_le(bytes: &[u8], off: usize) -> Option<i16> {
    let slice = bytes.get(off..off + 2)?;
    Some(i16::from_le_bytes([slice[0], slice[1]]))
}

#[inline]
fn read_u32_le(bytes: &[u8], off: usize) -> Option<u32> {
    let slice = bytes.get(off..off + 4)?;
    Some(u32::from_le_bytes([slice[0], slice[1], slice[2], slice[3]]))
}

struct ShdrEntry {
    start: usize,
    end: usize,
    loop_start: usize,
    loop_end: usize,
    sample_rate: u32,
    orig_pitch: u8,
    pitch_correction: i8,
}

/// Parses a standard SoundFont 2 (`.sf2`) binary into a `SampleBank`.
pub fn parse_sf2(bytes: &[u8]) -> Result<SampleBank, &'static str> {
    if bytes.len() < 12 || &bytes[0..4] != b"RIFF" || &bytes[8..12] != b"sfbk" {
        return Err("Invalid SF2 RIFF header");
    }

    let mut smpl_bytes: Option<&[u8]> = None;
    let mut shdr_bytes: Option<&[u8]> = None;
    let mut ibag_bytes: Option<&[u8]> = None;
    let mut igen_bytes: Option<&[u8]> = None;

    let mut pos = 12usize;
    while pos + 8 <= bytes.len() {
        let cid = &bytes[pos..pos + 4];
        let sz = read_u32_le(bytes, pos + 4).unwrap_or(0) as usize;
        let data_start = pos + 8;
        let data_end = data_start.saturating_add(sz).min(bytes.len());

        if cid == b"LIST" && data_start + 4 <= data_end {
            let mut sub_pos = data_start + 4;
            while sub_pos + 8 <= data_end {
                let sub_id = &bytes[sub_pos..sub_pos + 4];
                let sub_sz = read_u32_le(bytes, sub_pos + 4).unwrap_or(0) as usize;
                let s_start = sub_pos + 8;
                let s_end = s_start.saturating_add(sub_sz).min(data_end);
                match sub_id {
                    b"smpl" => smpl_bytes = Some(&bytes[s_start..s_end]),
                    b"shdr" => shdr_bytes = Some(&bytes[s_start..s_end]),
                    b"ibag" => ibag_bytes = Some(&bytes[s_start..s_end]),
                    b"igen" => igen_bytes = Some(&bytes[s_start..s_end]),
                    _ => {}
                }
                sub_pos = s_end + (sub_sz & 1);
            }
        }
        pos = data_end + (sz & 1);
    }

    let smpl = smpl_bytes.ok_or("Missing smpl chunk")?;
    let shdr = shdr_bytes.ok_or("Missing shdr chunk")?;
    let ibag = ibag_bytes.ok_or("Missing ibag chunk")?;
    let igen = igen_bytes.ok_or("Missing igen chunk")?;

    let total_samples = smpl.len() / 2;
    let mut headers = Vec::new();
    let shdr_count = shdr.len() / 46;
    for i in 0..shdr_count.saturating_sub(1) {
        let off = i * 46;
        let start = read_u32_le(shdr, off + 20).unwrap_or(0) as usize;
        let end = read_u32_le(shdr, off + 24).unwrap_or(0) as usize;
        let loop_start = read_u32_le(shdr, off + 28).unwrap_or(0) as usize;
        let loop_end = read_u32_le(shdr, off + 32).unwrap_or(0) as usize;
        let sample_rate = read_u32_le(shdr, off + 36).unwrap_or(44100);
        let orig_pitch = shdr[off + 40];
        let pitch_correction = shdr[off + 41] as i8;
        if start < end && end <= total_samples {
            headers.push(ShdrEntry {
                start,
                end,
                loop_start,
                loop_end,
                sample_rate,
                orig_pitch,
                pitch_correction,
            });
        }
    }

    if headers.is_empty() {
        return Err("No valid sample headers in SF2");
    }

    let mut zones = Vec::new();
    let bag_count = ibag.len() / 4;
    let mut global_fine_tune: f32 = 0.0;
    let mut global_coarse_tune: f32 = 0.0;
    let mut global_sample_mode: u16 = 1;

    for b in 0..bag_count.saturating_sub(1) {
        let g0 = read_u16_le(ibag, b * 4).unwrap_or(0) as usize;
        let g1 = read_u16_le(ibag, (b + 1) * 4).unwrap_or(0) as usize;

        let mut key_lo = 0u8;
        let mut key_hi = 127u8;
        let mut sample_id: Option<usize> = None;
        let mut overriding_root: Option<u8> = None;
        let mut fine_tune: Option<f32> = None;
        let mut coarse_tune: Option<f32> = None;
        let mut sample_mode: Option<u16> = None;

        for g in g0..g1 {
            let goff = g * 4;
            if goff + 4 > igen.len() {
                break;
            }
            let op = read_u16_le(igen, goff).unwrap_or(0);
            let amt = read_u16_le(igen, goff + 2).unwrap_or(0);
            match op {
                43 => {
                    // keyRange
                    key_lo = (amt & 0xFF) as u8;
                    key_hi = (amt >> 8) as u8;
                }
                51 => {
                    // coarseTune (semitones)
                    coarse_tune = Some((amt as i16) as f32 * 100.0);
                }
                52 => {
                    // fineTune (cents)
                    fine_tune = Some((amt as i16) as f32);
                }
                53 => {
                    // sampleID
                    sample_id = Some(amt as usize);
                }
                54 => {
                    // sampleModes (1 or 3 = loop)
                    sample_mode = Some(amt);
                }
                58 => {
                    // overridingRootKey
                    if amt <= 127 {
                        overriding_root = Some(amt as u8);
                    }
                }
                _ => {}
            }
        }

        if let Some(sid) = sample_id {
            if let Some(h) = headers.get(sid) {
                let len = h.end - h.start;
                if len < 64 {
                    continue;
                }
                let mut pcm = Vec::with_capacity(len);
                let mut peak = 0.0f32;
                for s in h.start..h.end {
                    let v = read_i16_le(smpl, s * 2).unwrap_or(0) as f32 / 32768.0;
                    let av = v.abs();
                    if av > peak {
                        peak = av;
                    }
                    pcm.push(v);
                }
                // Gentle per-sample headroom normalization so all zones balance smoothly
                if peak > 0.01 {
                    let norm = (0.78 / peak).clamp(0.45, 2.2);
                    for v in &mut pcm {
                        *v *= norm;
                    }
                }

                let ls = h.loop_start.saturating_sub(h.start).min(len.saturating_sub(2));
                let le = h.loop_end.saturating_sub(h.start).min(len.saturating_sub(1));
                let mode = sample_mode.unwrap_or(global_sample_mode);
                let loop_enabled = (mode == 1 || mode == 3) && le > ls + 32;

                let root = overriding_root.unwrap_or_else(|| {
                    if h.orig_pitch <= 127 {
                        h.orig_pitch
                    } else {
                        60
                    }
                });

                // SF2 pitchCorrection is in cents: positive means sample is sharp,
                // so playback correction subtracts pitch_correction while adding fineTune/coarseTune.
                let total_cents = fine_tune.unwrap_or(global_fine_tune)
                    + coarse_tune.unwrap_or(global_coarse_tune)
                    + h.pitch_correction as f32;

                zones.push(SampleZone {
                    key_lo,
                    key_hi,
                    root_midi: root,
                    fine_tune_cents: total_cents,
                    sample_rate: (h.sample_rate as f32).max(8000.0),
                    loop_start: ls,
                    loop_end: le,
                    loop_enabled,
                    data: pcm,
                });
            }
        } else if b == 0 {
            if let Some(ft) = fine_tune {
                global_fine_tune = ft;
            }
            if let Some(ct) = coarse_tune {
                global_coarse_tune = ct;
            }
            if let Some(sm) = sample_mode {
                global_sample_mode = sm;
            }
        }
    }

    if zones.is_empty() {
        return Err("No playable instrument zones in SF2");
    }

    Ok(SampleBank { zones })
}

/// Parses a 16-bit PCM WAV file into a `SampleZone` with auto-trimmed onset and
/// zero-crossing steady-state loop points for infinite bellows sustain.
pub fn parse_wav_zone(
    bytes: &[u8],
    root_midi: u8,
    fine_tune_cents: f32,
    key_lo: u8,
    key_hi: u8,
) -> Result<SampleZone, &'static str> {
    if bytes.len() < 44 || &bytes[0..4] != b"RIFF" || &bytes[8..12] != b"WAVE" {
        return Err("Invalid WAV header");
    }

    let mut channels = 1u16;
    let mut sample_rate = 44100u32;
    let mut bits_per_sample = 16u16;
    let mut data_slice: Option<&[u8]> = None;

    let mut pos = 12usize;
    while pos + 8 <= bytes.len() {
        let cid = &bytes[pos..pos + 4];
        let sz = read_u32_le(bytes, pos + 4).unwrap_or(0) as usize;
        let start = pos + 8;
        let end = start.saturating_add(sz).min(bytes.len());
        if cid == b"fmt " && end - start >= 16 {
            channels = read_u16_le(bytes, start + 2).unwrap_or(1).max(1);
            sample_rate = read_u32_le(bytes, start + 4).unwrap_or(44100);
            bits_per_sample = read_u16_le(bytes, start + 14).unwrap_or(16);
        } else if cid == b"data" {
            data_slice = Some(&bytes[start..end]);
        }
        pos = end + (sz & 1);
    }

    if bits_per_sample != 16 {
        return Err("Only 16-bit PCM WAV supported");
    }
    let raw = data_slice.ok_or("Missing WAV data chunk")?;
    let frame_bytes = (channels as usize) * 2;
    let frames = raw.len() / frame_bytes;
    if frames < 1024 {
        return Err("WAV too short");
    }

    let mut mono = Vec::with_capacity(frames);
    let mut peak = 0.0f32;
    for f in 0..frames {
        let mut acc = 0.0f32;
        for c in 0..(channels as usize) {
            let v = read_i16_le(raw, f * frame_bytes + c * 2).unwrap_or(0) as f32 / 32768.0;
            acc += v;
        }
        let m = acc / (channels as f32);
        let am = m.abs();
        if am > peak {
            peak = am;
        }
        mono.push(m);
    }

    // Trim leading dead silence so button response is instantaneous (<3 ms)
    let thresh = (peak * 0.04).max(0.002);
    let onset = mono
        .iter()
        .position(|&x| x.abs() >= thresh)
        .unwrap_or(0)
        .saturating_sub(64);
    let trimmed: Vec<f32> = mono[onset..].to_vec();
    let len = trimmed.len();
    if len < 2048 {
        return Err("Trimmed WAV too short");
    }

    // Normalize RMS/peak gently for consistent keyboard balance
    let mut pcm = trimmed;
    let norm = if peak > 0.01 {
        (0.75 / peak).clamp(0.5, 2.5)
    } else {
        1.0
    };
    for v in &mut pcm {
        *v *= norm;
    }

    // Pick steady-state loop points (~18% to ~72% of sustained recording) aligned to upward zero-crossings
    let raw_ls = (len as f32 * 0.18) as usize;
    let raw_le = (len as f32 * 0.72) as usize;

    let find_upward_zc = |target: usize, window: usize| -> usize {
        let lo = target.saturating_sub(window).max(1);
        let hi = (target + window).min(len.saturating_sub(2));
        for i in lo..hi {
            if pcm[i - 1] <= 0.0 && pcm[i] > 0.0 {
                return i;
            }
        }
        target.clamp(1, len.saturating_sub(2))
    };

    let loop_start = find_upward_zc(raw_ls, 2048);
    let loop_end = find_upward_zc(raw_le, 2048).max(loop_start + 4096).min(len - 2);

    Ok(SampleZone {
        key_lo,
        key_hi,
        root_midi,
        fine_tune_cents,
        sample_rate: (sample_rate as f32).max(8000.0),
        loop_start,
        loop_end,
        loop_enabled: loop_end > loop_start + 2048,
        data: pcm,
    })
}
