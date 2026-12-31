/**
 * Authentic Argentine Tango Doble A Bandoneon (142 tonos, Rheinische Tonlage)
 * - 33 Left-Hand (*Bajos*) buttons + 38 Right-Hand (*Cantabile*) buttons = 71 buttons (142 bisonoric tones)
 * - Calibrated ergonomic curved coordinates adapted from BandoneonVST & Rheinische 142 standard
 * - QWERTY two-hand computer keyboard mapping
 * - Tango chord library & authentic Buenos Aires demo phrases
 */

export const NOTE_NAMES_LATIN = ['Do', 'Do#', 'Re', 'Mib', 'Mi', 'Fa', 'Fa#', 'Sol', 'Lab', 'La', 'Sib', 'Si'];
export const NOTE_NAMES_ANGLO = ['C', 'C#', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B'];

export function midiToName(midi, latin = true) {
  const pc = ((midi % 12) + 12) % 12;
  const oct = Math.floor(midi / 12) - 1;
  return `${latin ? NOTE_NAMES_LATIN[pc] : NOTE_NAMES_ANGLO[pc]}${oct}`;
}

export function midiToPitchClass(midi) {
  return ((midi % 12) + 12) % 12;
}

// Raw calibrated coordinates from BandoneonVST (640x460 canvas)
// We transform them cleanly onto our panoramic 1140x470 SVG instrument view!
const RAW_BASS = [
  [209, 111, 36, 41], [199, 149, 39, 37], [191, 185, 54, 53], [190, 221, 63, 71],
  [192, 258, 69, 68], [198, 295, 67, 66], [206, 323, 47, 52], [215, 354, 38, 40],
  [181, 125, 42, 47], [170, 165, 61, 56], [164, 200, 66, 64], [164, 234, 62, 61],
  [164, 271, 59, 57], [170, 306, 56, 52], [177, 339, 52, 45], [155, 137, 43, 54],
  [142, 177, 48, 65], [141, 211, 64, 62], [139, 246, 60, 59], [141, 283, 57, 55],
  [146, 324, 50, 43], [138, 110, 41, 42], [127, 149, 58, 48], [117, 191, 65, 49],
  [116, 229, 51, 60], [117, 265, 55, 58], [120, 305, 45, 50], [115, 124, 53, 67],
  [102, 163, 68, 63], [97, 212, 49, 51], [95, 246, 46, 46], [99, 287, 44, 44],
  [125, 344, 40, 38],
];

const RAW_TREBLE = [
  [447, 115, 58, 58], [457, 144, 63, 63], [467, 178, 77, 77], [466, 212, 75, 76],
  [464, 240, 78, 80], [463, 279, 81, 83], [453, 314, 85, 88], [445, 352, 79, 75],
  [471, 105, 57, 57], [482, 134, 65, 65], [492, 165, 70, 64], [492, 196, 68, 69],
  [490, 231, 71, 73], [488, 266, 74, 76], [479, 302, 80, 81], [471, 336, 83, 85],
  [506, 124, 59, 59], [515, 154, 64, 66], [517, 184, 73, 78], [515, 221, 66, 67],
  [514, 252, 69, 71], [507, 287, 72, 74], [500, 323, 76, 79], [533, 138, 60, 62],
  [537, 169, 62, 61], [538, 201, 67, 68], [536, 239, 82, 70], [533, 274, 84, 72],
  [525, 312, 86, 86], [555, 149, 61, 60], [557, 184, 93, 91], [557, 220, 90, 82],
  [555, 259, 88, 84], [549, 297, 87, 87], [575, 166, 95, 93], [575, 203, 92, 92],
  [572, 242, 91, 90], [569, 279, 89, 89],
];

// Two-hand QWERTY bindings for comfortable immediate playing on a laptop keyboard
const BASS_KEY_BINDINGS = {
  26: 'KeyZ', // A2 / D3
  32: 'KeyX', // E2 / D2
  20: 'KeyC', // D3 / G2
  14: 'KeyV', // E3 / A2
  19: 'KeyA', // A3 / G3
  18: 'KeyS', // C4 / B3
  17: 'KeyD', // E4 / D4
  12: 'KeyF', // B3 / A3
  11: 'KeyG', // D4 / C#4
  16: 'KeyQ', // C3 / F4
  25: 'KeyW', // G3 / A#3
  13: 'KeyE', // G#3 / E3
  10: 'KeyR', // F#4 / E4
  4:  'KeyT', // A4 / G#4
};

const TREBLE_KEY_BINDINGS = {
  23: 'KeyH', // C4 / D4
  24: 'KeyJ', // D4 / C#4
  17: 'KeyK', // E4 / F#4
  9:  'KeyL', // F4 / F4
  25: 'Semicolon', // G4 / G#4
  20: 'KeyY', // A4 / B4
  12: 'KeyU', // B4 / C#5
  21: 'KeyI', // C5 / D5
  13: 'KeyO', // D5 / E5
  22: 'KeyP', // E5 / G5
  2:  'KeyN', // F5 / F5
  4:  'KeyM', // F#5 / G#5
  7:  'Comma', // G5 / D#5
  5:  'Period', // A5 / B5
  15: 'Slash', // B5 / C#6
};

export const KEY_DISPLAY_LABELS = {
  Backquote: '`', Tab: 'Tab',
  Digit1: '1', Digit2: '2', Digit3: '3', Digit4: '4', Digit5: '5',
  Digit6: '6', Digit7: '7', Digit8: '8', Digit9: '9', Digit0: '0', Minus: '-', Equal: '=',
  KeyQ: 'Q', KeyW: 'W', KeyE: 'E', KeyR: 'R', KeyT: 'T',
  KeyA: 'A', KeyS: 'S', KeyD: 'D', KeyF: 'F', KeyG: 'G',
  KeyZ: 'Z', KeyX: 'X', KeyC: 'C', KeyV: 'V',
  KeyY: 'Y', KeyU: 'U', KeyI: 'I', KeyO: 'O', KeyP: 'P', BracketLeft: '[', BracketRight: ']', Backslash: '\\',
  KeyH: 'H', KeyJ: 'J', KeyK: 'K', KeyL: 'L', Semicolon: ';', Quote: "'",
  KeyN: 'N', KeyM: 'M', Comma: ',', Period: '.', Slash: '/',
  F1: 'F1', F2: 'F2', F3: 'F3', F4: 'F4', F5: 'F5', F6: 'F6',
};

/**
 * Ergonomic 2-Hand Musical Mapping for Razer BlackWidow V4 (42 keys!).
 * Left half of keyboard = Mano Izquierda (Bajos, Ch 0)
 * Right half of keyboard = Mano Derecha (Cantabile / Melodía, Ch 1)
 * Organized musically so you can immediately play tango in Am/Dm & Zelda OoT
 * while lighting up the authentic Doble A buttons on screen!
 */
export const RAZER_EASY_MAP = {
  // Mano Izquierda — Fila 1: Bajos graves (C2, D2, E2, F2, G2)
  Digit1: { ch: 0, note: 38, label: '1' }, // Re2 (D2) — works open & close
  Digit2: { ch: 0, note: 40, label: '2' }, // Mi2 (E2)
  Digit3: { ch: 0, note: 41, label: '3' }, // Fa2 (F2)
  Digit4: { ch: 0, note: 43, label: '4' }, // Sol2 (G2)
  Digit5: { ch: 0, note: 45, label: '5' }, // La2 (A2)
  // Mano Izquierda — Fila 2: Bajos medios (Bb2, B2, C3, C#3, D3)
  KeyQ:   { ch: 0, note: 46, label: 'Q' }, // Sib2
  KeyW:   { ch: 0, note: 47, label: 'W' }, // Si2
  KeyE:   { ch: 0, note: 48, label: 'E' }, // Do3
  KeyR:   { ch: 0, note: 49, label: 'R' }, // Do#3
  KeyT:   { ch: 0, note: 50, label: 'T' }, // Re3
  // Mano Izquierda — Fila 3: Acompañamiento tango (E3, F3, G3, G#3, A3)
  KeyA:   { ch: 0, note: 52, label: 'A' }, // Mi3
  KeyS:   { ch: 0, note: 53, label: 'S' }, // Fa3
  KeyD:   { ch: 0, note: 55, label: 'D' }, // Sol3
  KeyF:   { ch: 0, note: 56, label: 'F' }, // Sol#3
  KeyG:   { ch: 0, note: 57, label: 'G' }, // La3
  // Mano Izquierda — Fila 4: Acordes internos (B3, C4, D4, E4)
  KeyZ:   { ch: 0, note: 59, label: 'Z' }, // Si3
  KeyX:   { ch: 0, note: 60, label: 'X' }, // Do4
  KeyC:   { ch: 0, note: 62, label: 'C' }, // Re4
  KeyV:   { ch: 0, note: 64, label: 'V' }, // Mi4

  // Mano Izquierda — Alteraciones y cromáticos extra (Mib2, Fa#2, Lab2, Mib3, Fa#3, Sib3)
  Backquote: { ch: 0, note: 39, label: '`' },   // Mib2 (Eb2)
  Tab:       { ch: 0, note: 51, label: 'Tab' }, // Mib3 (Eb3)
  F1:        { ch: 0, note: 42, label: 'F1' },  // Fa#2 (F#2)
  F2:        { ch: 0, note: 44, label: 'F2' },  // Lab2 (Ab2)
  F3:        { ch: 0, note: 54, label: 'F3' },  // Fa#3 (F#3)
  F4:        { ch: 0, note: 58, label: 'F4' },  // Sib3 (Bb3)

  // Mano Derecha — Fila 1: Registro medio-grave tiple (C4, D4, E4, F4, G4, G#4, C#4)
  Digit6: { ch: 1, note: 60, label: '6' }, // Do4
  Digit7: { ch: 1, note: 62, label: '7' }, // Re4
  Digit8: { ch: 1, note: 64, label: '8' }, // Mi4
  Digit9: { ch: 1, note: 65, label: '9' }, // Fa4
  Digit0: { ch: 1, note: 67, label: '0' }, // Sol4
  Minus:  { ch: 1, note: 68, label: '-' }, // Sol#4
  Equal:  { ch: 1, note: 61, label: '=' }, // Do#4
  // Mano Derecha — Fila 3 (reposo!): Zona principal de melodía (A4, B4, C5, D5, E5, F5)
  KeyH:      { ch: 1, note: 69, label: 'H' }, // La4
  KeyJ:      { ch: 1, note: 71, label: 'J' }, // Si4
  KeyK:      { ch: 1, note: 72, label: 'K' }, // Do5
  KeyL:      { ch: 1, note: 74, label: 'L' }, // Re5
  Semicolon: { ch: 1, note: 76, label: ';' }, // Mi5
  Quote:     { ch: 1, note: 77, label: "'" }, // Fa5
  // Mano Derecha — Fila 2: Agudos cantabile (G5..D6 + Mib4)
  KeyY:         { ch: 1, note: 79, label: 'Y' }, // Sol5
  KeyU:         { ch: 1, note: 80, label: 'U' }, // Sol#5
  KeyI:         { ch: 1, note: 81, label: 'I' }, // La5
  KeyO:         { ch: 1, note: 82, label: 'O' }, // Sib5
  KeyP:         { ch: 1, note: 83, label: 'P' }, // Si5
  BracketLeft:  { ch: 1, note: 84, label: '[' }, // Do6
  BracketRight: { ch: 1, note: 63, label: ']' }, // Mib4 (Eb4)
  Backslash:    { ch: 1, note: 86, label: '\\' }, // Re6 (D6)
  // Mano Derecha — Fila 4: Alteraciones y cromáticos clave (Sib3, Si3, F#4, Bb4, C#5, Eb5, F#5)
  F5:     { ch: 1, note: 58, label: 'F5' }, // Sib3 (Bb3)
  F6:     { ch: 1, note: 59, label: 'F6' }, // Si3  (B3)
  KeyN:   { ch: 1, note: 66, label: 'N' }, // Fa#4
  KeyM:   { ch: 1, note: 70, label: 'M' }, // Sib4
  Comma:  { ch: 1, note: 73, label: ',' }, // Do#5
  Period: { ch: 1, note: 75, label: '.' }, // Mib5
  Slash:  { ch: 1, note: 78, label: '/' }, // Fa#5
};

// Transform calibrated coordinates to spacious Left Box (x: 56..390) and Right Box (x: 750..1084), y: 55..430
export const BASS_BUTTONS = RAW_BASS.map(([px, py, open, close], idx) => ({
  id: `L${idx}`,
  index: idx,
  hand: 'left',
  channel: 0,
  x: 68 + (px - 95) * 2.55,
  y: 52 + (py - 105) * 1.48,
  open,
  close,
  shortcut: BASS_KEY_BINDINGS[idx] || null,
}));

export const TREBLE_BUTTONS = RAW_TREBLE.map(([px, py, open, close], idx) => ({
  id: `R${idx}`,
  index: idx,
  hand: 'right',
  channel: 1,
  x: 748 + (px - 445) * 2.48,
  y: 52 + (py - 105) * 1.48,
  open,
  close,
  shortcut: TREBLE_KEY_BINDINGS[idx] || null,
}));

export const ALL_BUTTONS = [...BASS_BUTTONS, ...TREBLE_BUTTONS];

export const FINGER_INFO = {
  1: { num: 1, name: 'Pulgar',  short: 'Pul', color: '#c9a56b' },
  2: { num: 2, name: 'Índice',  short: 'Índ', color: '#4fc3f7' },
  3: { num: 3, name: 'Medio',   short: 'Med', color: '#81c784' },
  4: { num: 4, name: 'Anular',  short: 'Anu', color: '#ffb74d' },
  5: { num: 5, name: 'Meñique', short: 'Meñ', color: '#e57373' },
};

/**
 * Ergonomic Doble A Bandoneon fingering by hand & row zone:
 * - Thumb (1): Air valve on Left Hand / strap support on Right Hand
 * - 2 (Index): Top rows, 3 (Middle): Upper-mid, 4 (Ring): Lower-mid, 5 (Pinky): Bottom rows
 */
export function getButtonFinger(btn) {
  if (!btn) return 2;
  if (btn.hand === 'left') {
    if (btn.y < 145) return 2;
    if (btn.y < 228) return 3;
    if (btn.y < 318) return 4;
    return 5;
  }
  if (btn.y < 145) return 2;
  if (btn.y < 225) return 3;
  if (btn.y < 305) return 4;
  return 5;
}

// Real Aníbal Troilo Doble A WAV manifest (exact FFT-verified pitches!)
// Recorded Doble A was tuned ~+16 cents sharp relative to A440 (~A=444 Hz),
// so fineCents = -16 aligns it accurately to A=440 (and scales smoothly with A442/A444 selector).
export const TROILO_WAV_ZONES = [
  { file: 'sounds/mi_troilo/2_f2.wav',  rootMidi: 41, fineCents: -14, keyLo: 0,  keyHi: 43 },
  { file: 'sounds/mi_troilo/1_bb2.wav', rootMidi: 46, fineCents: -16, keyLo: 44, keyHi: 47 },
  { file: 'sounds/mi_troilo/3_c3.wav',  rootMidi: 48, fineCents: -12, keyLo: 48, keyHi: 51 },
  { file: 'sounds/mi_troilo/4_g3.wav',  rootMidi: 55, fineCents: -15, keyLo: 52, keyHi: 58 },
  { file: 'sounds/mi_troilo/5_d4.wav',  rootMidi: 62, fineCents: -14, keyLo: 59, keyHi: 65 },
  { file: 'sounds/mi_troilo/6_a4.wav',  rootMidi: 69, fineCents: -18, keyLo: 66, keyHi: 72 },
  { file: 'sounds/mi_troilo/7_e5.wav',  rootMidi: 76, fineCents: -18, keyLo: 73, keyHi: 79 },
  { file: 'sounds/mi_troilo/8_b5.wav',  rootMidi: 83, fineCents: -18, keyLo: 80, keyHi: 86 },
  { file: 'sounds/mi_troilo/9_f6.wav',  rootMidi: 89, fineCents: -15, keyLo: 87, keyHi: 127 },
];

// Classic Tango Chord Highlights (pitch classes 0..11)
export const TANGO_CHORDS = {
  '':       { label: 'Ninguno', pcs: [] },
  'Am':     { label: 'La menor (Am)', pcs: [9, 0, 4] },
  'E7':     { label: 'Mi 7 (E7)', pcs: [4, 8, 11, 2] },
  'Dm':     { label: 'Re menor (Dm)', pcs: [2, 5, 9] },
  'A7':     { label: 'La 7 (A7)', pcs: [9, 1, 4, 7] },
  'Cm':     { label: 'Do menor (Cm)', pcs: [0, 3, 7] },
  'G7':     { label: 'Sol 7 (G7)', pcs: [7, 11, 2, 5] },
  'Em':     { label: 'Mi menor (Em)', pcs: [4, 7, 11] },
  'B7':     { label: 'Si 7 (B7)', pcs: [11, 3, 6, 9] },
  'Fmaj7':  { label: 'Fa maj7 (Fmaj7)', pcs: [5, 9, 0, 4] },
  'Bdim7':  { label: 'Si dism7 (B°7)', pcs: [11, 2, 5, 8] },
};

/**
 * Built-in Expressive Argentine Tango Demo Phrases
 * Each event: { t (sec), type: 'on'|'off'|'dir'|'expr'|'air', ch (0=left, 1=right), note, vel, closing, val }
 */
export const TANGO_DEMOS = {
  cumparsita: {
    name: 'Marcato Porteño en Re menor',
    tempo: '♩ = 118 · Marcato en 4',
    events: [
      // Bar 1: Abriendo — Dramatic Dm marcato arpeggio with left-hand bass octave
      { t: 0.00, type: 'dir', closing: false },
      { t: 0.00, type: 'expr', val: 0.88 },
      { t: 0.00, type: 'on', ch: 0, note: 38, vel: 118 },
      { t: 0.00, type: 'on', ch: 0, note: 50, vel: 110 },
      { t: 0.00, type: 'on', ch: 1, note: 62, vel: 115 },
      { t: 0.24, type: 'off', ch: 1, note: 62 },
      { t: 0.26, type: 'on', ch: 1, note: 65, vel: 108 },
      { t: 0.45, type: 'off', ch: 0, note: 38 },
      { t: 0.45, type: 'off', ch: 0, note: 50 },
      { t: 0.50, type: 'off', ch: 1, note: 65 },
      { t: 0.52, type: 'expr', val: 0.94 },
      { t: 0.52, type: 'on', ch: 0, note: 45, vel: 105 },
      { t: 0.52, type: 'on', ch: 0, note: 53, vel: 95 },
      { t: 0.52, type: 'on', ch: 1, note: 69, vel: 116 },
      { t: 0.74, type: 'off', ch: 1, note: 69 },
      { t: 0.76, type: 'on', ch: 1, note: 74, vel: 120 },
      { t: 0.96, type: 'off', ch: 0, note: 45 },
      { t: 0.96, type: 'off', ch: 0, note: 53 },
      { t: 1.00, type: 'off', ch: 1, note: 74 },

      // Bar 2: Syncopated tango accent (Bb5 -> A5 sigh)
      { t: 1.04, type: 'expr', val: 0.98 },
      { t: 1.04, type: 'on', ch: 0, note: 46, vel: 112 },
      { t: 1.04, type: 'on', ch: 0, note: 58, vel: 104 },
      { t: 1.04, type: 'on', ch: 1, note: 70, vel: 115 },
      { t: 1.04, type: 'on', ch: 1, note: 74, vel: 115 },
      { t: 1.48, type: 'expr', val: 0.72 },
      { t: 1.54, type: 'off', ch: 0, note: 46 },
      { t: 1.54, type: 'off', ch: 0, note: 58 },
      { t: 1.54, type: 'off', ch: 1, note: 70 },
      { t: 1.54, type: 'off', ch: 1, note: 74 },

      // Bar 3: Cerrando — A7 tension with expressive bellows swell
      { t: 1.62, type: 'dir', closing: true },
      { t: 1.62, type: 'expr', val: 0.62 },
      { t: 1.64, type: 'on', ch: 0, note: 45, vel: 102 },
      { t: 1.64, type: 'on', ch: 0, note: 55, vel: 96 },
      { t: 1.64, type: 'on', ch: 1, note: 73, vel: 108 },
      { t: 1.64, type: 'on', ch: 1, note: 69, vel: 100 },
      { t: 1.95, type: 'expr', val: 0.92 },
      { t: 2.12, type: 'off', ch: 1, note: 73 },
      { t: 2.14, type: 'on', ch: 1, note: 76, vel: 116 },
      { t: 2.40, type: 'off', ch: 1, note: 76 },
      { t: 2.42, type: 'on', ch: 1, note: 79, vel: 118 },
      { t: 2.74, type: 'off', ch: 0, note: 45 },
      { t: 2.74, type: 'off', ch: 0, note: 55 },
      { t: 2.74, type: 'off', ch: 1, note: 69 },
      { t: 2.74, type: 'off', ch: 1, note: 79 },

      // Bar 4: Classic Tango Arrastre + Chan-Chan closure (A7 -> Dm)
      { t: 2.86, type: 'dir', closing: false },
      { t: 2.86, type: 'expr', val: 0.55 },
      { t: 2.88, type: 'on', ch: 0, note: 40, vel: 95 },
      { t: 2.98, type: 'off', ch: 0, note: 40 },
      { t: 2.99, type: 'on', ch: 0, note: 41, vel: 102 },
      { t: 3.09, type: 'off', ch: 0, note: 41 },
      { t: 3.10, type: 'on', ch: 0, note: 42, vel: 110 },
      { t: 3.20, type: 'off', ch: 0, note: 42 },
      { t: 3.21, type: 'expr', val: 0.96 },
      { t: 3.22, type: 'on', ch: 0, note: 45, vel: 122 },
      { t: 3.22, type: 'on', ch: 0, note: 55, vel: 115 },
      { t: 3.22, type: 'on', ch: 1, note: 67, vel: 120 },
      { t: 3.22, type: 'on', ch: 1, note: 73, vel: 122 },
      { t: 3.44, type: 'off', ch: 0, note: 45 },
      { t: 3.44, type: 'off', ch: 0, note: 55 },
      { t: 3.44, type: 'off', ch: 1, note: 67 },
      { t: 3.44, type: 'off', ch: 1, note: 73 },

      // Final CHAN! (Dm full Doble A voicing)
      { t: 3.60, type: 'dir', closing: true },
      { t: 3.60, type: 'expr', val: 1.0 },
      { t: 3.62, type: 'on', ch: 0, note: 38, vel: 127 },
      { t: 3.62, type: 'on', ch: 0, note: 50, vel: 122 },
      { t: 3.62, type: 'on', ch: 0, note: 57, vel: 116 },
      { t: 3.62, type: 'on', ch: 1, note: 62, vel: 124 },
      { t: 3.62, type: 'on', ch: 1, note: 65, vel: 124 },
      { t: 3.62, type: 'on', ch: 1, note: 74, vel: 127 },
      { t: 4.18, type: 'expr', val: 0.45 },
      { t: 4.40, type: 'off', ch: 0, note: 38 },
      { t: 4.40, type: 'off', ch: 0, note: 50 },
      { t: 4.40, type: 'off', ch: 0, note: 57 },
      { t: 4.40, type: 'off', ch: 1, note: 62 },
      { t: 4.40, type: 'off', ch: 1, note: 65 },
      { t: 4.40, type: 'off', ch: 1, note: 74 },
    ],
  },

  cantabile: {
    name: 'Fraseo Lírico (Rubato en La menor)',
    tempo: '♩ = 76 · Expresivo / Cantabile',
    events: [
      { t: 0.00, type: 'dir', closing: false },
      { t: 0.00, type: 'expr', val: 0.35 },
      // Deep warm Am left-hand cushion
      { t: 0.02, type: 'on', ch: 0, note: 45, vel: 78 },
      { t: 0.02, type: 'on', ch: 0, note: 52, vel: 72 },
      { t: 0.02, type: 'on', ch: 0, note: 60, vel: 74 },
      // Singing cantabile right-hand phrase with lush fueye swell
      { t: 0.14, type: 'on', ch: 1, note: 69, vel: 85 },
      { t: 0.45, type: 'expr', val: 0.78 },
      { t: 0.80, type: 'off', ch: 1, note: 69 },
      { t: 0.82, type: 'on', ch: 1, note: 72, vel: 92 },
      { t: 1.15, type: 'expr', val: 0.92 },
      { t: 1.24, type: 'off', ch: 1, note: 72 },
      { t: 1.26, type: 'on', ch: 1, note: 76, vel: 102 },
      { t: 1.75, type: 'expr', val: 0.58 },
      { t: 1.98, type: 'off', ch: 0, note: 45 },
      { t: 1.98, type: 'off', ch: 0, note: 52 },
      { t: 1.98, type: 'off', ch: 0, note: 60 },
      { t: 1.98, type: 'off', ch: 1, note: 76 },

      // Dm7 -> E7b9 dramatic sigh (Cerrando)
      { t: 2.08, type: 'dir', closing: true },
      { t: 2.08, type: 'expr', val: 0.52 },
      { t: 2.10, type: 'on', ch: 0, note: 50, vel: 84 },
      { t: 2.10, type: 'on', ch: 0, note: 57, vel: 80 },
      { t: 2.10, type: 'on', ch: 1, note: 77, vel: 96 },
      { t: 2.50, type: 'expr', val: 0.88 },
      { t: 2.75, type: 'off', ch: 1, note: 77 },
      { t: 2.77, type: 'on', ch: 1, note: 76, vel: 94 },
      { t: 3.15, type: 'off', ch: 1, note: 76 },
      { t: 3.17, type: 'on', ch: 1, note: 74, vel: 88 },
      { t: 3.55, type: 'off', ch: 0, note: 50 },
      { t: 3.55, type: 'off', ch: 0, note: 57 },
      { t: 3.55, type: 'off', ch: 1, note: 74 },

      // E7 resolution with warm vibrato fueye
      { t: 3.65, type: 'dir', closing: false },
      { t: 3.65, type: 'expr', val: 0.48 },
      { t: 3.68, type: 'on', ch: 0, note: 40, vel: 90 },
      { t: 3.68, type: 'on', ch: 0, note: 56, vel: 84 },
      { t: 3.68, type: 'on', ch: 1, note: 68, vel: 94 },
      { t: 3.68, type: 'on', ch: 1, note: 74, vel: 90 },
      { t: 4.10, type: 'expr', val: 0.86 },
      { t: 4.55, type: 'off', ch: 0, note: 40 },
      { t: 4.55, type: 'off', ch: 0, note: 56 },
      { t: 4.55, type: 'off', ch: 1, note: 68 },
      { t: 4.55, type: 'off', ch: 1, note: 74 },

      // Resolve to tender Am9
      { t: 4.65, type: 'dir', closing: true },
      { t: 4.65, type: 'expr', val: 0.42 },
      { t: 4.68, type: 'on', ch: 0, note: 45, vel: 80 },
      { t: 4.68, type: 'on', ch: 0, note: 52, vel: 76 },
      { t: 4.68, type: 'on', ch: 1, note: 69, vel: 84 },
      { t: 4.68, type: 'on', ch: 1, note: 71, vel: 78 },
      { t: 4.68, type: 'on', ch: 1, note: 76, vel: 86 },
      { t: 5.20, type: 'expr', val: 0.68 },
      { t: 5.85, type: 'expr', val: 0.18 },
      { t: 6.20, type: 'off', ch: 0, note: 45 },
      { t: 6.20, type: 'off', ch: 0, note: 52 },
      { t: 6.20, type: 'off', ch: 1, note: 69 },
      { t: 6.20, type: 'off', ch: 1, note: 71 },
      { t: 6.20, type: 'off', ch: 1, note: 76 },
    ],
  },

  milonga: {
    name: 'Milonga Campera (2/4 en Mi menor)',
    tempo: '♩ = 104 · Habanera / Milonga',
    events: [
      { t: 0.00, type: 'dir', closing: false },
      { t: 0.00, type: 'expr', val: 0.85 },
      // Classic 3-3-2 Milonga bass pattern (E2 - B2 - E3 - B2)
      { t: 0.00, type: 'on', ch: 0, note: 40, vel: 112 },
      { t: 0.00, type: 'on', ch: 1, note: 71, vel: 108 },
      { t: 0.18, type: 'off', ch: 1, note: 71 },
      { t: 0.22, type: 'off', ch: 0, note: 40 },
      { t: 0.28, type: 'on', ch: 1, note: 76, vel: 104 },
      { t: 0.42, type: 'off', ch: 1, note: 76 },
      { t: 0.43, type: 'on', ch: 0, note: 47, vel: 104 },
      { t: 0.45, type: 'on', ch: 1, note: 79, vel: 112 },
      { t: 0.56, type: 'off', ch: 0, note: 47 },
      { t: 0.57, type: 'on', ch: 0, note: 52, vel: 106 },
      { t: 0.64, type: 'off', ch: 1, note: 79 },
      { t: 0.72, type: 'off', ch: 0, note: 52 },
      { t: 0.74, type: 'on', ch: 1, note: 78, vel: 106 },
      { t: 0.86, type: 'on', ch: 0, note: 47, vel: 98 },
      { t: 0.92, type: 'off', ch: 1, note: 78 },
      { t: 1.02, type: 'off', ch: 0, note: 47 },

      // Bar 2 (B7 milonga answer — Cerrando)
      { t: 1.12, type: 'dir', closing: true },
      { t: 1.12, type: 'expr', val: 0.90 },
      { t: 1.14, type: 'on', ch: 0, note: 47, vel: 114 },
      { t: 1.14, type: 'on', ch: 1, note: 78, vel: 112 },
      { t: 1.32, type: 'off', ch: 1, note: 78 },
      { t: 1.36, type: 'off', ch: 0, note: 47 },
      { t: 1.42, type: 'on', ch: 1, note: 75, vel: 106 },
      { t: 1.56, type: 'off', ch: 1, note: 75 },
      { t: 1.57, type: 'on', ch: 0, note: 54, vel: 106 },
      { t: 1.59, type: 'on', ch: 1, note: 71, vel: 110 },
      { t: 1.72, type: 'off', ch: 0, note: 54 },
      { t: 1.73, type: 'on', ch: 0, note: 57, vel: 104 },
      { t: 1.82, type: 'off', ch: 1, note: 71 },
      { t: 1.92, type: 'off', ch: 0, note: 57 },
      { t: 1.96, type: 'on', ch: 1, note: 75, vel: 110 },
      { t: 2.12, type: 'off', ch: 1, note: 75 },

      // Resolution Em punch!
      { t: 2.26, type: 'dir', closing: false },
      { t: 2.26, type: 'expr', val: 0.98 },
      { t: 2.28, type: 'on', ch: 0, note: 40, vel: 122 },
      { t: 2.28, type: 'on', ch: 0, note: 52, vel: 116 },
      { t: 2.28, type: 'on', ch: 1, note: 64, vel: 118 },
      { t: 2.28, type: 'on', ch: 1, note: 67, vel: 118 },
      { t: 2.28, type: 'on', ch: 1, note: 76, vel: 124 },
      { t: 2.86, type: 'off', ch: 0, note: 40 },
      { t: 2.86, type: 'off', ch: 0, note: 52 },
      { t: 2.86, type: 'off', ch: 1, note: 64 },
      { t: 2.86, type: 'off', ch: 1, note: 67 },
      { t: 2.86, type: 'off', ch: 1, note: 76 },
    ],
  },
};
