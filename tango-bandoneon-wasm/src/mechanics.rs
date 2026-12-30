//! Realistic Doble A mechanical action (*zapatilla* leather pads, mother-of-pearl button clicks)
//! and bellows airflow / air-release valve (*botón de aire / desagüe*) synthesis.

use core::f32::consts::TAU;

const MAX_CLICKS: usize = 12;

#[derive(Debug, Clone, Copy)]
struct ClickVoice {
    active: bool,
    is_left: bool,
    age: u32,
    duration: u32,
    /// Resonant wooden thud oscillator (leather zapatilla lifting/seating)
    thud_phase: f32,
    thud_inc: f32,
    thud_amp: f32,
    thud_decay: f32,
    /// Crisp mechanical button click burst
    click_amp: f32,
    click_decay: f32,
    bp_z1: f32,
    bp_z2: f32,
    bp_f: f32,
    bp_q: f32,
}

impl ClickVoice {
    fn inactive() -> Self {
        Self {
            active: false,
            is_left: false,
            age: 0,
            duration: 0,
            thud_phase: 0.0,
            thud_inc: 0.0,
            thud_amp: 0.0,
            thud_decay: 0.99,
            click_amp: 0.0,
            click_decay: 0.95,
            bp_z1: 0.0,
            bp_z2: 0.0,
            bp_f: 0.2,
            bp_q: 0.5,
        }
    }

    fn trigger(
        &mut self,
        sample_rate: f32,
        is_left: bool,
        is_release: bool,
        velocity: f32,
        rng_val: f32,
    ) {
        self.active = true;
        self.is_left = is_left;
        self.age = 0;
        self.duration = ((if is_release { 0.028 } else { 0.024 }) * sample_rate) as u32;
        self.thud_phase = 0.0;

        // Slight organic button-to-button variation
        let pitch_jitter = 0.88 + 0.24 * rng_val;
        let base_thud_hz = if is_release {
            if is_left { 155.0 } else { 190.0 }
        } else if is_left {
            210.0
        } else {
            265.0
        };
        self.thud_inc = (base_thud_hz * pitch_jitter) / sample_rate;
        let vel_scale = 0.45 + 0.55 * velocity.clamp(0.1, 1.0);
        self.thud_amp = (if is_release { 0.065 } else { 0.085 }) * vel_scale;
        self.thud_decay = (-1.0 / (0.0055 * sample_rate)).exp();

        self.click_amp = (if is_release { 0.032 } else { 0.072 }) * vel_scale;
        self.click_decay = (-1.0 / (0.0022 * sample_rate)).exp();

        let click_hz = (if is_release { 1850.0 } else { 3100.0 }) * pitch_jitter;
        self.bp_f = (2.0 * (core::f32::consts::PI * click_hz / sample_rate).sin()).clamp(0.05, 1.2);
        self.bp_q = 0.45;
        self.bp_z1 = 0.0;
        self.bp_z2 = 0.0;
    }

    #[inline(always)]
    fn tick(&mut self, noise: f32) -> f32 {
        if !self.active {
            return 0.0;
        }
        self.age += 1;
        if self.age >= self.duration {
            self.active = false;
            return 0.0;
        }

        // Damped wooden/leather zapatilla thud
        let thud = (self.thud_phase * TAU).sin() * self.thud_amp;
        self.thud_phase += self.thud_inc;
        self.thud_amp *= self.thud_decay;

        // Bandpass-shaped crisp button action click
        let hp = noise - self.bp_z2 - self.bp_q * self.bp_z1;
        self.bp_z1 += self.bp_f * hp;
        self.bp_z2 += self.bp_f * self.bp_z1;
        let click = self.bp_z1 * self.click_amp;
        self.click_amp *= self.click_decay;

        thud + click
    }
}

/// Synthesizes mechanical key clicks, *zapatilla* leather thuds, turbulent reed breath,
/// and the authentic bandoneon *botón de aire* (air release valve).
#[derive(Debug, Clone)]
pub struct MechanicsEngine {
    sample_rate: f32,
    rng: u32,
    clicks: [ClickVoice; MAX_CLICKS],
    next_click: usize,

    // Air valve (*botón de aire*) state
    air_valve_target: f32,
    air_valve_env: f32,
    air_valve_alpha: f32,
    valve_bp1_z1: f32,
    valve_bp1_z2: f32,
    valve_bp2_z1: f32,
    valve_bp2_z2: f32,
    valve_f1: f32,
    valve_f2: f32,

    // Continuous bellows / reed turbulent airflow whisper
    breath_env: f32,
    breath_alpha: f32,
    breath_bp_z1: f32,
    breath_bp_z2: f32,
    breath_f: f32,

    // Pink-ish noise state
    pink_b0: f32,
    pink_b1: f32,
    pink_b2: f32,

    pub mechanics_level: f32,
    pub air_level: f32,
}

impl MechanicsEngine {
    pub fn new(sample_rate: f32) -> Self {
        let sr = sample_rate.max(8000.0);
        let f_calc = |hz: f32| (2.0 * (core::f32::consts::PI * hz / sr).sin()).clamp(0.02, 1.3);
        Self {
            sample_rate: sr,
            rng: 0x1917_1930,
            clicks: [ClickVoice::inactive(); MAX_CLICKS],
            next_click: 0,
            air_valve_target: 0.0,
            air_valve_env: 0.0,
            air_valve_alpha: 1.0 - (-1.0 / (0.018 * sr)).exp(),
            valve_bp1_z1: 0.0,
            valve_bp1_z2: 0.0,
            valve_bp2_z1: 0.0,
            valve_bp2_z2: 0.0,
            valve_f1: f_calc(950.0),
            valve_f2: f_calc(2350.0),
            breath_env: 0.0,
            breath_alpha: 1.0 - (-1.0 / (0.025 * sr)).exp(),
            breath_bp_z1: 0.0,
            breath_bp_z2: 0.0,
            breath_f: f_calc(1850.0),
            pink_b0: 0.0,
            pink_b1: 0.0,
            pink_b2: 0.0,
            mechanics_level: 0.55,
            air_level: 0.45,
        }
    }

    #[inline(always)]
    fn next_white(&mut self) -> f32 {
        let mut x = self.rng;
        x ^= x << 13;
        x ^= x >> 17;
        x ^= x << 5;
        self.rng = x;
        ((x >> 8) as f32) * (2.0 / 16_777_216.0) - 1.0
    }

    #[inline(always)]
    fn next_pink(&mut self) -> f32 {
        let w = self.next_white();
        self.pink_b0 = 0.99765 * self.pink_b0 + w * 0.099046;
        self.pink_b1 = 0.96300 * self.pink_b1 + w * 0.2965164;
        self.pink_b2 = 0.57000 * self.pink_b2 + w * 1.0526913;
        (self.pink_b0 + self.pink_b1 + self.pink_b2 + w * 0.1848) * 0.25
    }

    pub fn trigger_key_click(&mut self, is_left: bool, is_release: bool, velocity: f32) {
        let r = (self.next_white() * 0.5 + 0.5).clamp(0.0, 1.0);
        let idx = self.next_click;
        self.next_click = (self.next_click + 1) % MAX_CLICKS;
        self.clicks[idx].trigger(self.sample_rate, is_left, is_release, velocity, r);
    }

    pub fn set_air_valve(&mut self, pressed: bool, bellows_speed: f32) {
        self.air_valve_target = if pressed {
            (0.35 + 0.65 * bellows_speed.clamp(0.0, 1.0)).clamp(0.0, 1.0)
        } else {
            0.0
        };
    }

    /// Renders one stereo sample of mechanical clicks + bellows airflow + air-release valve.
    #[inline(always)]
    pub fn tick(&mut self, bellows_pressure: f32, active_voices: usize) -> (f32, f32) {
        let white = self.next_white();
        let pink = self.next_pink();

        let mut click_l = 0.0f32;
        let mut click_r = 0.0f32;
        if self.mechanics_level > 0.001 {
            for c in &mut self.clicks {
                if c.active {
                    let s = c.tick(white) * self.mechanics_level;
                    if c.is_left {
                        click_l += s * 0.85;
                        click_r += s * 0.25;
                    } else {
                        click_l += s * 0.25;
                        click_r += s * 0.85;
                    }
                }
            }
        }

        // Air-release valve (*botón de aire* — located on the left wooden cabezal!)
        self.air_valve_env += self.air_valve_alpha * (self.air_valve_target - self.air_valve_env);
        let mut valve_sig = 0.0f32;
        if self.air_valve_env > 1e-4 {
            let hp1 = pink - self.valve_bp1_z2 - 0.55 * self.valve_bp1_z1;
            self.valve_bp1_z1 += self.valve_f1 * hp1;
            self.valve_bp1_z2 += self.valve_f1 * self.valve_bp1_z1;

            let hp2 = white * 0.45 - self.valve_bp2_z2 - 0.65 * self.valve_bp2_z1;
            self.valve_bp2_z1 += self.valve_f2 * hp2;
            self.valve_bp2_z2 += self.valve_f2 * self.valve_bp2_z1;

            valve_sig = (self.valve_bp1_z1 * 0.72 + self.valve_bp2_z1 * 0.38)
                * self.air_valve_env
                * 0.22;
        }

        // Subtle turbulent reed airflow whisper when playing with high bellows pressure
        let voice_load = (active_voices as f32).min(6.0) / 6.0;
        let breath_target = bellows_pressure * bellows_pressure * voice_load * self.air_level;
        self.breath_env += self.breath_alpha * (breath_target - self.breath_env);
        let mut breath_sig = 0.0f32;
        if self.breath_env > 1e-5 {
            let hp = pink - self.breath_bp_z2 - 0.65 * self.breath_bp_z1;
            self.breath_bp_z1 += self.breath_f * hp;
            self.breath_bp_z2 += self.breath_f * self.breath_bp_z1;
            breath_sig = self.breath_bp_z1 * self.breath_env * 0.036;
        }

        // Air valve sits on the left box; breath is centered across the bellows
        let out_l = click_l + valve_sig * 0.78 + breath_sig;
        let out_r = click_r + valve_sig * 0.36 + breath_sig;
        (out_l, out_r)
    }
}
