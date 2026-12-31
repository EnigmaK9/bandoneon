/**
 * Interactive Sheet Music Tutorial Engine for Doble A Bandoneon Simulator.
 * Renders a live SVG Grand Staff (Treble + Bass clefs) with bellows direction cues
 * (Abriendo / Cerrando), adjustable tempo guided playback, and step-by-step
 * "wait-for-my-key" interactive practice mode.
 */

import { midiToName } from './layout.js';

const SVG_NS = 'http://www.w3.org/2000/svg';

// Diatonic step index (C4 = 0, D4 = 1, ..., B4 = 6, C5 = 7) + accidental
const PC_TO_DIATONIC = [
  { step: 0, acc: '' },   // C
  { step: 0, acc: '♯' },  // C#
  { step: 1, acc: '' },   // D
  { step: 2, acc: '♭' },  // Eb
  { step: 2, acc: '' },   // E
  { step: 3, acc: '' },   // F
  { step: 3, acc: '♯' },  // F#
  { step: 4, acc: '' },   // G
  { step: 4, acc: '♯' },  // G#
  { step: 5, acc: '' },   // A
  { step: 6, acc: '♭' },  // Bb
  { step: 6, acc: '' },   // B
];

function midiToStaffInfo(midi) {
  const pc = ((midi % 12) + 12) % 12;
  const oct = Math.floor(midi / 12) - 1;
  const info = PC_TO_DIATONIC[pc];
  // Diatonic step relative to C4 (octave 4, step 0 = 28)
  const absStep = oct * 7 + info.step;
  return { absStep, acc: info.acc };
}

export const DEFAULT_SCORE_KEY = 'darienzo_loca';
export const DEFAULT_TEMPO_PCT = 100;
export const DEFAULT_AUDIO_PRESET = {
  engineMode: 4,
  pressure: 0.82,
  pmBlend: 0.24,
  mechanicsLevel: 0.62,
  airLevel: 0.45,
  referenceHz: 444,
  stereoWidth: 0.78,
  masterGain: 1.08,
  comp: 0.42,
  reverbMix: 0.18,
  reverbSize: 0.34,
  spatial: 0.65,
};

/**
 * Curated beginner Argentine Tango & Doble A tutorial scores.
 * Each step: { dir: 'open'|'close', beats: number, right: number[], left: number[], tip?: string }
 */
export const TUTORIAL_SCORES = {
  invierno_canaro: {
    title: '1. Invierno · Interpretación Francisco Canaro (1937)',
    subtitle: 'Horacio Pettorossi / E. Cadícamo · Arreglo interpretativo Doble A en La menor (Intro, Estrofa y Estribillo)',
    bpm: 102,
    timeSig: '4/4',
    steps: [
      // ============================================================
      // INTRODUCCIÓN · ORQUESTA TÍPICA FRANCISCO CANARO (1937)
      // Armonía: Am - Dm - G7 - C | Am - Dm - B7 - E7 | Am - Dm - E7 - Am - E7 - Am
      // ============================================================
      { dir: 'open',  beats: 0.5, right: [64],          left: [],       expr: 0.68, artic: 0.80, tip: 'Intro (Canaro 1937) · Anacrusa: Mi4 abriendo' },
      { dir: 'open',  beats: 0.5, right: [69],          left: [],       expr: 0.78, artic: 0.82, tip: 'La4 marcato hacia el primer tiempo' },
      { dir: 'open',  beats: 1,   right: [72, 76],      left: [45, 52], expr: 0.90, artic: 0.75, tip: 'Am · Golpe marcato: Do5+Mi5 con bajo La2+Mi3' },
      { dir: 'open',  beats: 0.5, right: [74],          left: [],       expr: 0.82, artic: 0.85, tip: 'Re5 floreo' },
      { dir: 'open',  beats: 0.5, right: [72],          left: [],       expr: 0.80, artic: 0.85, tip: 'Do5' },
      { dir: 'open',  beats: 1,   right: [71],          left: [57],     expr: 0.84, artic: 0.85, tip: 'Si4 + La3' },
      { dir: 'open',  beats: 1,   right: [72],          left: [60],     expr: 0.88, artic: 0.80, tip: 'Do5 + Do4' },

      { dir: 'open',  beats: 1,   right: [77, 74],      left: [50, 57], expr: 0.92, artic: 0.80, tip: 'Dm · Re5+Fa5 con bajo Re3+La3' },
      { dir: 'open',  beats: 0.5, right: [76],          left: [],       expr: 0.84, artic: 0.85, tip: 'Mi5' },
      { dir: 'open',  beats: 0.5, right: [74],          left: [],       expr: 0.80, artic: 0.85, tip: 'Re5' },
      { dir: 'open',  beats: 1,   right: [71, 74],      left: [43, 55], expr: 0.88, artic: 0.82, tip: 'G7 · Si4+Re5 con bajo Sol2+Sol3' },
      { dir: 'open',  beats: 1,   right: [77],          left: [59],     expr: 0.92, artic: 0.85, tip: 'Fa5 (séptima de G7) hacia Do mayor' },
      { dir: 'open',  beats: 2,   right: [76, 72],      left: [48, 55], expr: 0.85, swell: 0.55, artic: 0.94, tip: 'C · Resolución cálida Do5+Mi5 + Do3+Sol3' },

      { dir: 'close', beats: 1,   right: [76, 72],      left: [45, 52], expr: 0.86, artic: 0.78, tip: 'Cerrando · Am: Mi5+Do5 + La2+Mi3' },
      { dir: 'close', beats: 0.5, right: [74],          left: [],       expr: 0.82, artic: 0.85, tip: 'Re5' },
      { dir: 'close', beats: 0.5, right: [72],          left: [],       expr: 0.80, artic: 0.85, tip: 'Do5' },
      { dir: 'close', beats: 1,   right: [74, 69],      left: [50, 57], expr: 0.88, artic: 0.82, tip: 'Dm · La4+Re5 + Re3+La3' },
      { dir: 'close', beats: 1,   right: [75, 78],      left: [47, 54], expr: 0.94, artic: 0.85, tip: 'B7 · Tensión tanguera Re#5+Fa#5 + Si2+Fa#3' },
      { dir: 'close', beats: 2,   right: [76, 71],      left: [40, 56], expr: 0.95, swell: 0.60, artic: 0.92, tip: 'E7 · Si4+Mi5 sobre Mi2+Sol#3 (fuelle intenso)' },

      { dir: 'open',  beats: 1,   right: [72, 69],      left: [45, 52], expr: 0.84, artic: 0.74, tip: 'Cierre Intro · Am: La4+Do5 + La2+Mi3' },
      { dir: 'open',  beats: 1,   right: [74, 69],      left: [50, 53], expr: 0.86, artic: 0.74, tip: 'Dm: La4+Re5 + Re3+Fa3' },
      { dir: 'close', beats: 1,   right: [68, 74],      left: [40, 56], expr: 0.92, artic: 0.65, tip: 'E7 staccato: Sol#4+Re5 + Mi2+Sol#3' },
      { dir: 'close', beats: 1,   right: [69, 72],      left: [45, 52], expr: 0.94, artic: 0.65, tip: 'Am marcato: La4+Do5 + La2+Mi3' },
      { dir: 'close', beats: 0.5, right: [68, 71],      left: [40, 56], expr: 0.96, artic: 0.60, tip: 'E7 (¡chan!)' },
      { dir: 'close', beats: 1.5, right: [69, 72, 76],  left: [45, 52], expr: 0.98, swell: 0.45, artic: 0.85, tip: 'Am (¡chan!) · Silencio antes del canto' },

      // ============================================================
      // ESTROFA · "Volvió... El invierno con su blanco ajuar..."
      // Armonía: Am - Dm - G7 - C | Am - Dm - B7 - E7 | Am - Dm - E7 - Am - E7 - Am
      // ============================================================
      { dir: 'open',  beats: 2,   right: [76],          left: [45, 52], expr: 0.58, swell: 0.88, artic: 0.96, tip: '"Volvió..." · Mi5 cantabile con fuelle creciendo (Am)' },
      { dir: 'open',  beats: 0.5, right: [74],          left: [],       expr: 0.78, artic: 0.92, tip: '"El in-" · Re5' },
      { dir: 'open',  beats: 0.5, right: [72],          left: [],       expr: 0.80, artic: 0.92, tip: '"-vier-" · Do5' },
      { dir: 'open',  beats: 1,   right: [74],          left: [50, 57], expr: 0.86, artic: 0.92, tip: '"-no con su blan-" · Re5 sobre Dm' },
      { dir: 'open',  beats: 1,   right: [77],          left: [53],     expr: 0.90, artic: 0.92, tip: '"-co a-" · Fa5 expresivo' },
      { dir: 'open',  beats: 1.5, right: [76],          left: [50],     expr: 0.84, swell: 0.62, artic: 0.94, tip: '"-juar..." · Mi5 suspiro' },

      { dir: 'open',  beats: 0.5, right: [74],          left: [],       expr: 0.72, artic: 0.90, tip: '"Ya la es-" · Re5' },
      { dir: 'open',  beats: 1,   right: [79],          left: [43, 55], expr: 0.86, artic: 0.92, tip: '"-car-cha co-men-" · Sol5 sobre G7' },
      { dir: 'open',  beats: 0.5, right: [77],          left: [],       expr: 0.82, artic: 0.92, tip: 'Fa5' },
      { dir: 'open',  beats: 0.5, right: [74],          left: [],       expr: 0.78, artic: 0.92, tip: 'Re5' },
      { dir: 'open',  beats: 2,   right: [76, 72],      left: [48, 55], expr: 0.84, swell: 0.56, artic: 0.95, tip: '"-zó a bri-llar..." · Do5+Mi5 sobre C' },

      { dir: 'close', beats: 1,   right: [72],          left: [45, 52], expr: 0.72, artic: 0.92, tip: 'Cerrando · "En mi vi-" · Do5 sobre Am' },
      { dir: 'close', beats: 1,   right: [74],          left: [50, 57], expr: 0.80, artic: 0.92, tip: '"-da sin" · Re5 sobre Dm' },
      { dir: 'close', beats: 1,   right: [75],          left: [47, 54], expr: 0.88, artic: 0.92, tip: '"a-" · Re#5 sobre B7 (color melancólico)' },
      { dir: 'close', beats: 2,   right: [71, 68],      left: [40, 56], expr: 0.86, swell: 0.52, artic: 0.94, tip: '"-mor..." · Sol#4+Si4 sobre E7' },

      { dir: 'open',  beats: 1,   right: [69],          left: [45, 52], expr: 0.66, artic: 0.92, tip: '"Pro-fun-do pa-de-cer..." · La4 sobre Am' },
      { dir: 'open',  beats: 1,   right: [72],          left: [60],     expr: 0.76, artic: 0.92, tip: 'Do5' },
      { dir: 'open',  beats: 1.5, right: [74],          left: [50, 57], expr: 0.84, artic: 0.94, tip: 'Re5 sobre Dm' },
      { dir: 'open',  beats: 0.5, right: [72],          left: [],       expr: 0.76, artic: 0.90, tip: 'Do5' },
      { dir: 'close', beats: 1,   right: [71],          left: [40, 56], expr: 0.84, artic: 0.92, tip: '"Que me ha-ce com-pren-der" · Si4 sobre E7' },
      { dir: 'close', beats: 1,   right: [68],          left: [52],     expr: 0.80, artic: 0.92, tip: 'Sol#4' },
      { dir: 'close', beats: 1.5, right: [69],          left: [45, 52], expr: 0.82, artic: 0.92, tip: 'La4 sobre Am' },
      { dir: 'close', beats: 0.5, right: [71],          left: [40, 56], expr: 0.86, artic: 0.88, tip: '"Que ha-llar-se so-lo..." · Si4 (E7)' },
      { dir: 'close', beats: 2,   right: [69, 72],      left: [45, 52], expr: 0.88, swell: 0.48, artic: 0.94, tip: '"...es un ho-rror" · Resolución en Am' },

      // ============================================================
      // ESTRIBILLO · "Y al ver... Cómo soplan en mi corazón..."
      // Armonía: Am - Dm - G7 - C - A7 - Dm - G7 - C - Dm - E7 - Am
      // ============================================================
      { dir: 'open',  beats: 2,   right: [69, 81],      left: [45, 52], expr: 0.72, swell: 0.96, artic: 0.96, tip: '"Y al ver..." · Octava La4+La5 abriendo con fuerza (Am)' },
      { dir: 'open',  beats: 0.5, right: [79],          left: [],       expr: 0.90, artic: 0.90, tip: '"Có-mo" · Sol5' },
      { dir: 'open',  beats: 0.5, right: [77],          left: [],       expr: 0.90, artic: 0.90, tip: '"so-plan" · Fa5' },
      { dir: 'open',  beats: 1.5, right: [77, 74],      left: [50, 57], expr: 0.94, artic: 0.94, tip: '"en mi co-ra-zón" · Re5+Fa5 sobre Dm' },
      { dir: 'open',  beats: 0.5, right: [76],          left: [],       expr: 0.86, artic: 0.90, tip: 'Mi5' },

      { dir: 'open',  beats: 1,   right: [79, 74],      left: [43, 55], expr: 0.92, artic: 0.92, tip: '"Vien-tos frí-os" · Re5+Sol5 sobre G7' },
      { dir: 'open',  beats: 1,   right: [77],          left: [59],     expr: 0.88, artic: 0.92, tip: '"de de-so-la-" · Fa5' },
      { dir: 'open',  beats: 1.5, right: [76, 72],      left: [48, 55], expr: 0.86, artic: 0.94, tip: '"-ción..." · Do5+Mi5 sobre C' },

      { dir: 'close', beats: 1,   right: [79, 73],      left: [45, 55], expr: 0.95, artic: 0.92, tip: 'Cerrando · "Quie-ro..." · Do#5+Sol5 sobre A7 (clímax!)' },
      { dir: 'close', beats: 2,   right: [77, 74],      left: [50, 57], expr: 0.94, swell: 0.58, artic: 0.96, tip: '"...llo-rar!" · Re5+Fa5 sobre Dm' },

      { dir: 'open',  beats: 1,   right: [74, 71],      left: [43, 55], expr: 0.80, artic: 0.92, tip: '"Por-que mi al-ma lle-va bru-mas" · G7' },
      { dir: 'open',  beats: 1,   right: [76, 72],      left: [48, 55], expr: 0.84, artic: 0.94, tip: '"de un in-vier-no..." · C' },
      { dir: 'close', beats: 1,   right: [74, 69],      left: [50, 53], expr: 0.88, artic: 0.90, tip: '"Que hoy no pue-do" · Dm cerrando' },
      { dir: 'close', beats: 1,   right: [71, 68],      left: [40, 56], expr: 0.92, artic: 0.88, tip: '"di-si-par..." · E7' },

      // Arrastre final + Cierre Canaro "¡Chan-Chan!"
      { dir: 'open',  beats: 0.5, right: [69],          left: [40],     expr: 0.72, artic: 0.80, tip: 'Arrastre cromático final: Mi2' },
      { dir: 'open',  beats: 0.5, right: [71],          left: [42],     expr: 0.82, artic: 0.80, tip: 'Arrastre: Fa#2 → Sol#2' },
      { dir: 'close', beats: 1,   right: [68, 74, 80],  left: [40, 56], expr: 0.98, artic: 0.62, tip: '¡CHAN! Dominante E7 a pleno fuelle' },
      { dir: 'close', beats: 2.5, right: [69, 72, 76, 81], left: [45, 52, 57], expr: 1.0, swell: 0.42, artic: 0.96, tip: '¡CHAN! Final Doble A en La menor (Francisco Canaro 1937)' },
    ],
  },

  escala_am: {
    title: '2. Escala de La menor (Abriendo y Cerrando)',
    subtitle: 'Nivel Inicial · Aprende cómo cambian los botones bisonoros en el Doble A',
    bpm: 84,
    timeSig: '4/4',
    steps: [
      { dir: 'open',  beats: 1, right: [69], left: [45], tip: 'Abriendo: La4 en mano derecha + bajo La2' },
      { dir: 'open',  beats: 1, right: [71], left: [],   tip: 'Si4 abriendo (botón vecino)' },
      { dir: 'open',  beats: 1, right: [72], left: [],   tip: 'Do5 abriendo' },
      { dir: 'open',  beats: 1, right: [74], left: [],   tip: 'Re5 abriendo' },
      { dir: 'open',  beats: 1, right: [76], left: [52], tip: 'Mi5 + bajo Mi3' },
      { dir: 'open',  beats: 1, right: [77], left: [],   tip: 'Fa5 abriendo' },
      { dir: 'open',  beats: 1, right: [80], left: [56], tip: 'Sol#5 (sensible de La menor)' },
      { dir: 'open',  beats: 2, right: [81], left: [45], tip: 'La5 resolución abriendo' },
      { dir: 'close', beats: 1, right: [81], left: [45], tip: '¡Invierte fuelle (Espacio)! La5 cerrando' },
      { dir: 'close', beats: 1, right: [80], left: [],   tip: 'Sol#5 cerrando' },
      { dir: 'close', beats: 1, right: [77], left: [],   tip: 'Fa5 cerrando' },
      { dir: 'close', beats: 1, right: [76], left: [52], tip: 'Mi5 cerrando + bajo Mi3' },
      { dir: 'close', beats: 1, right: [74], left: [],   tip: 'Re5 cerrando' },
      { dir: 'close', beats: 1, right: [72], left: [],   tip: 'Do5 cerrando' },
      { dir: 'close', beats: 1, right: [71], left: [],   tip: 'Si4 cerrando' },
      { dir: 'close', beats: 2, right: [69], left: [45], tip: 'La4 final cerrando con bajo La2' },
    ],
  },

  cumparsita_completa: {
    title: '3. La Cumparsita (Completa · Tema A, B y Final)',
    subtitle: 'Gerardo Matos Rodríguez (1917) · Arreglo completo para Doble A (Abriendo y Cerrando)',
    bpm: 108,
    timeSig: '4/4',
    steps: [
      // === INTRODUCCIÓN / TEMA A1 (Re menor) ===
      { dir: 'open',  beats: 1,   right: [62], left: [38], tip: 'Tema A · Compás 1: Re4 + bajo Re2 (marcato)' },
      { dir: 'open',  beats: 1,   right: [65], left: [],   tip: 'Fa4' },
      { dir: 'open',  beats: 1,   right: [69], left: [45], tip: 'La4 + bajo La2' },
      { dir: 'open',  beats: 1,   right: [74], left: [],   tip: 'Re5 agudo' },
      { dir: 'open',  beats: 1.5, right: [70], left: [46], tip: 'Compás 2: Sib4 + bajo Sib2 (tensión)' },
      { dir: 'open',  beats: 0.5, right: [69], left: [],   tip: 'Resolución a La4' },
      { dir: 'open',  beats: 2,   right: [69], left: [45], tip: 'Sostén La4' },

      { dir: 'close', beats: 1,   right: [69], left: [45], tip: 'Compás 3 (Cerrando): Dominante A7 · La4' },
      { dir: 'close', beats: 1,   right: [73], left: [],   tip: 'Do#5' },
      { dir: 'close', beats: 1,   right: [76], left: [55], tip: 'Mi5 + bajo Sol3' },
      { dir: 'close', beats: 1,   right: [79], left: [],   tip: 'Sol5' },
      { dir: 'close', beats: 1.5, right: [77], left: [50], tip: 'Compás 4: Fa5 + bajo Re3' },
      { dir: 'close', beats: 0.5, right: [76], left: [],   tip: 'Mi5' },
      { dir: 'close', beats: 2,   right: [74], left: [38], tip: 'Re5 + bajo Re2' },

      // === TEMA A2 (Respuesta melódica) ===
      { dir: 'open',  beats: 1,   right: [74], left: [50], tip: 'Tema A2 · Compás 5: Re5 + Re3' },
      { dir: 'open',  beats: 0.5, right: [76], left: [],   tip: 'Mi5' },
      { dir: 'open',  beats: 0.5, right: [77], left: [],   tip: 'Fa5' },
      { dir: 'open',  beats: 1,   right: [76], left: [48], tip: 'Mi5 + Do3' },
      { dir: 'open',  beats: 1,   right: [74], left: [],   tip: 'Re5' },
      { dir: 'open',  beats: 1.5, right: [72], left: [45], tip: 'Compás 6: Do5 + La2' },
      { dir: 'open',  beats: 0.5, right: [70], left: [],   tip: 'Sib4' },
      { dir: 'open',  beats: 2,   right: [69], left: [45], tip: 'La4 sostenido' },

      { dir: 'close', beats: 1,   right: [67], left: [43], tip: 'Compás 7 (Cerrando): Sol4 + Sol2' },
      { dir: 'close', beats: 1,   right: [69], left: [],   tip: 'La4' },
      { dir: 'close', beats: 1,   right: [70], left: [46], tip: 'Sib4 + Sib2' },
      { dir: 'close', beats: 1,   right: [73], left: [45], tip: 'Do#5 + La2 (A7)' },
      { dir: 'close', beats: 2,   right: [74], left: [38], tip: 'Compás 8: Re5 + Re2' },
      { dir: 'close', beats: 2,   right: [62, 65, 69], left: [50], tip: 'Acorde Dm de apoyo' },

      // === TEMA B (Melodía lírica en Fa mayor / Re menor) ===
      { dir: 'open',  beats: 1,   right: [77], left: [41], tip: 'Tema B · Compás 9: Fa5 + bajo Fa2' },
      { dir: 'open',  beats: 0.5, right: [76], left: [],   tip: 'Mi5' },
      { dir: 'open',  beats: 0.5, right: [74], left: [],   tip: 'Re5' },
      { dir: 'open',  beats: 1,   right: [72], left: [48], tip: 'Do5 + Do3' },
      { dir: 'open',  beats: 1,   right: [70], left: [],   tip: 'Sib4' },
      { dir: 'open',  beats: 1.5, right: [69], left: [45], tip: 'Compás 10: La4 + La2' },
      { dir: 'open',  beats: 0.5, right: [67], left: [],   tip: 'Sol4' },
      { dir: 'open',  beats: 2,   right: [65], left: [41], tip: 'Fa4 + Fa2' },

      { dir: 'close', beats: 1,   right: [76], left: [40], tip: 'Compás 11 (Cerrando): Mi5 + Mi2' },
      { dir: 'close', beats: 0.5, right: [74], left: [],   tip: 'Re5' },
      { dir: 'close', beats: 0.5, right: [72], left: [],   tip: 'Do5' },
      { dir: 'close', beats: 1,   right: [71], left: [47], tip: 'Si4 + Si2' },
      { dir: 'close', beats: 1,   right: [69], left: [],   tip: 'La4' },
      { dir: 'close', beats: 2,   right: [68], left: [40], tip: 'Compás 12: Sol#4 + Mi2 (E7)' },
      { dir: 'close', beats: 2,   right: [69], left: [45], tip: 'La4 + La2' },

      // === REEXPOSICIÓN Y CIERRE "CHAN-CHAN" ===
      { dir: 'open',  beats: 0.5, right: [62], left: [38], tip: 'Final · Compás 13: Re4 + Re2' },
      { dir: 'open',  beats: 0.5, right: [65], left: [],   tip: 'Fa4' },
      { dir: 'open',  beats: 0.5, right: [69], left: [],   tip: 'La4' },
      { dir: 'open',  beats: 0.5, right: [74], left: [50], tip: 'Re5' },
      { dir: 'open',  beats: 1,   right: [70], left: [46], tip: 'Sib4 + Sib2' },
      { dir: 'open',  beats: 1,   right: [69], left: [45], tip: 'La4 + La2' },
      { dir: 'close', beats: 1,   right: [73], left: [45], tip: 'Compás 14 (Cerrando): Do#5 + La2' },
      { dir: 'close', beats: 1,   right: [76], left: [55], tip: 'Mi5 + Sol3' },
      { dir: 'close', beats: 1,   right: [67, 73], left: [45], tip: '¡CHAN! (A7)' },
      { dir: 'close', beats: 2,   right: [62, 65, 74], left: [38, 50], tip: '¡CHAN! Final en Re menor (Doble A completo)' },
    ],
  },

  invierno_estilo: {
    title: '4. Estudio Estilo "Invierno Porteño" (Tango Nuevo)',
    subtitle: 'Estudio educativo en Re menor (bajos descendentes, rubato y acordes de 9ª)',
    bpm: 74,
    timeSig: '4/4',
    steps: [
      // === SECCIÓN A: CLIMA INVERNAL (BAJO LAMENTO CROMÁTICO) ===
      { dir: 'open',  beats: 1.5, right: [69], left: [38], tip: 'Frase 1: La4 cantabile sobre bajo Re2 (fuelle suave)' },
      { dir: 'open',  beats: 0.5, right: [70], left: [],   tip: 'Sib4 expresivo' },
      { dir: 'open',  beats: 1,   right: [69], left: [50], tip: 'La4 + Re3' },
      { dir: 'open',  beats: 1,   right: [65], left: [],   tip: 'Fa4' },
      { dir: 'open',  beats: 2,   right: [64], left: [49], tip: 'Mi4 sobre bajo Do#3 (tensión Dm/C#)' },
      { dir: 'open',  beats: 1,   right: [69], left: [49], tip: 'Salto expresivo a La4' },
      { dir: 'open',  beats: 1,   right: [72], left: [],   tip: 'Do5' },

      { dir: 'close', beats: 1.5, right: [74], left: [48], tip: 'Cerrando: Re5 sobre bajo Do3 (Dm7/C)' },
      { dir: 'close', beats: 0.5, right: [76], left: [],   tip: 'Mi5' },
      { dir: 'close', beats: 1,   right: [74], left: [47], tip: 'Re5 sobre Si2 (Bm7b5)' },
      { dir: 'close', beats: 1,   right: [70], left: [],   tip: 'Sib4' },
      { dir: 'close', beats: 2,   right: [69], left: [46], tip: 'La4 sobre Sib2 (Bbmaj7 · color porteño)' },
      { dir: 'close', beats: 2,   right: [67, 73], left: [45], tip: 'Suspensión A7 sobre La2' },

      // === SECCIÓN B: DESARROLLO DRAMÁTICO (SFORZANDO) ===
      { dir: 'open',  beats: 1,   right: [74], left: [38], tip: 'Sección B (Abriendo): Re5 + Re2 con fuelle intenso' },
      { dir: 'open',  beats: 0.5, right: [77], left: [],   tip: 'Fa5' },
      { dir: 'open',  beats: 0.5, right: [76], left: [],   tip: 'Mi5' },
      { dir: 'open',  beats: 1,   right: [74], left: [53], tip: 'Re5 + Fa3' },
      { dir: 'open',  beats: 1,   right: [72], left: [],   tip: 'Do5' },
      { dir: 'open',  beats: 1.5, right: [71], left: [43], tip: 'Si4 sobre Sol2 (G7)' },
      { dir: 'open',  beats: 0.5, right: [72], left: [],   tip: 'Do5' },
      { dir: 'open',  beats: 2,   right: [74], left: [43], tip: 'Re5 sostenido' },

      // === CODA MELANCÓLICA (Dm add9) ===
      { dir: 'close', beats: 1,   right: [76], left: [40], tip: 'Coda (Cerrando): Mi5 sobre Mi2 (Em7b5)' },
      { dir: 'close', beats: 1,   right: [74], left: [45], tip: 'Re5 sobre La2' },
      { dir: 'close', beats: 1,   right: [73], left: [45], tip: 'Do#5 (sensible A7b9)' },
      { dir: 'close', beats: 1,   right: [70], left: [],   tip: 'Sib4' },
      { dir: 'open',  beats: 3,   right: [64, 65, 69], left: [38, 50], tip: 'Acorde final Dm(add9): Mi4+Fa4+La4 + Re2/Re3' },
    ],
  },

  choclo_inicio: {
    title: '5. El Choclo · Frase de Apertura (Tango Clásico)',
    subtitle: 'Nivel 1 · Melodía cantabile en Re menor (Abriendo → Cerrando)',
    bpm: 96,
    timeSig: '4/4',
    steps: [
      { dir: 'open',  beats: 0.5, right: [62], left: [38], tip: 'Arranque en Re4 + bajo Re2' },
      { dir: 'open',  beats: 0.5, right: [65], left: [],   tip: 'Fa4' },
      { dir: 'open',  beats: 0.5, right: [69], left: [],   tip: 'La4' },
      { dir: 'open',  beats: 1.5, right: [74], left: [50], tip: 'Re5 sostenido con expresión' },
      { dir: 'open',  beats: 0.5, right: [76], left: [],   tip: 'Mi5' },
      { dir: 'open',  beats: 0.5, right: [77], left: [],   tip: 'Fa5' },
      { dir: 'open',  beats: 0.5, right: [76], left: [],   tip: 'Mi5' },
      { dir: 'open',  beats: 1.5, right: [74], left: [45], tip: 'Re5' },
      { dir: 'close', beats: 1,   right: [73], left: [45], tip: 'Cerrando: Do#5 (tensión dominante A7)' },
      { dir: 'close', beats: 0.5, right: [74], left: [],   tip: 'Re5 floreo' },
      { dir: 'close', beats: 0.5, right: [76], left: [],   tip: 'Mi5' },
      { dir: 'close', beats: 1,   right: [73], left: [55], tip: 'Do#5 + Sol3' },
      { dir: 'close', beats: 1,   right: [69], left: [45], tip: 'La4' },
      { dir: 'close', beats: 2,   right: [74], left: [38], tip: 'Re5 final + bajo Re2' },
    ],
  },

  vals_criollo: {
    title: '6. Vals Porteño Sencillo (3/4 en La menor)',
    subtitle: 'Nivel 2 · Coordinación de mano izquierda (bajo + acorde) y melodía',
    bpm: 108,
    timeSig: '3/4',
    steps: [
      { dir: 'open',  beats: 1, right: [76], left: [45], tip: 'Tiempo 1: bajo La2 + melodía Mi5' },
      { dir: 'open',  beats: 1, right: [72], left: [60], tip: 'Tiempo 2: acompañamiento Do4 + Do5' },
      { dir: 'open',  beats: 1, right: [71], left: [60], tip: 'Tiempo 3: acompañamiento Do4 + Si4' },
      { dir: 'open',  beats: 1, right: [69], left: [45], tip: 'Tiempo 1: La2 + La4' },
      { dir: 'open',  beats: 1, right: [72], left: [60], tip: 'Tiempo 2: Do5' },
      { dir: 'open',  beats: 1, right: [76], left: [60], tip: 'Tiempo 3: Mi5' },
      { dir: 'close', beats: 1, right: [77], left: [50], tip: 'Cerrando (Dm): bajo Re3 + Fa5' },
      { dir: 'close', beats: 1, right: [74], left: [57], tip: 'Tiempo 2: La3 + Re5' },
      { dir: 'close', beats: 1, right: [76], left: [57], tip: 'Tiempo 3: Mi5' },
      { dir: 'close', beats: 1, right: [74], left: [40], tip: 'Dominante E7: bajo Mi2 + Re5' },
      { dir: 'close', beats: 1, right: [71], left: [56], tip: 'Sol#3 + Si4' },
      { dir: 'close', beats: 1, right: [68], left: [56], tip: 'Sol#4' },
      { dir: 'open',  beats: 3, right: [69, 76], left: [45], tip: 'Acorde final Am: La4 + Mi5 + bajo La2' },
    ],
  },

  // ============================================================
  // ZELDA: OCARINA OF TIME — ARREGLOS PARA BANDONEÓN DOBLE A
  // ============================================================
  zelda_storms: {
    title: '7. Zelda OoT · Song of Storms (Vals Porteño en Dm)',
    subtitle: 'Canción de las Tormentas · 3/4 Vals Criollo con fuelle tormentoso',
    bpm: 138,
    timeSig: '3/4',
    steps: [
      // Frase 1 (Abriendo)
      { dir: 'open',  beats: 0.5, right: [62],      left: [38],     expr: 0.78, artic: 0.80, tip: 'Re4 + bajo Re2 (Dm)' },
      { dir: 'open',  beats: 0.5, right: [65],      left: [],       expr: 0.82, artic: 0.82, tip: 'Fa4' },
      { dir: 'open',  beats: 2,   right: [74],      left: [50, 57], expr: 0.92, swell: 0.72, artic: 0.92, tip: 'Re5 agudo sobre Dm' },
      { dir: 'open',  beats: 0.5, right: [62],      left: [46],     expr: 0.78, artic: 0.80, tip: 'Re4 + Sib2 (Bb)' },
      { dir: 'open',  beats: 0.5, right: [65],      left: [],       expr: 0.82, artic: 0.82, tip: 'Fa4' },
      { dir: 'open',  beats: 2,   right: [74],      left: [50, 58], expr: 0.94, swell: 0.75, artic: 0.92, tip: 'Re5 sobre Bb' },
      // Cascada Mi5-Fa5 (Cerrando)
      { dir: 'close', beats: 1.5, right: [76],      left: [48, 55], expr: 0.92, artic: 0.88, tip: 'Cerrando · Mi5 sobre Do mayor' },
      { dir: 'close', beats: 0.5, right: [77],      left: [],       expr: 0.95, artic: 0.85, tip: 'Fa5' },
      { dir: 'close', beats: 0.5, right: [76],      left: [52],     expr: 0.90, artic: 0.85, tip: 'Mi5' },
      { dir: 'close', beats: 0.5, right: [77],      left: [],       expr: 0.92, artic: 0.85, tip: 'Fa5' },
      { dir: 'close', beats: 0.5, right: [76],      left: [45],     expr: 0.86, artic: 0.85, tip: 'Mi5 sobre Am' },
      { dir: 'close', beats: 0.5, right: [72],      left: [],       expr: 0.84, artic: 0.85, tip: 'Do5' },
      { dir: 'close', beats: 2,   right: [69],      left: [45, 52], expr: 0.88, swell: 0.60, artic: 0.94, tip: 'La4 sostenido sobre Am' },
      // Respuesta 1 (Abriendo)
      { dir: 'open',  beats: 1,   right: [69],      left: [38],     expr: 0.82, artic: 0.86, tip: 'Abriendo · La4 + Re2 (Dm)' },
      { dir: 'open',  beats: 1,   right: [62],      left: [50],     expr: 0.80, artic: 0.86, tip: 'Re4' },
      { dir: 'open',  beats: 0.5, right: [65],      left: [53],     expr: 0.82, artic: 0.86, tip: 'Fa4' },
      { dir: 'open',  beats: 0.5, right: [67],      left: [],       expr: 0.84, artic: 0.86, tip: 'Sol4' },
      { dir: 'open',  beats: 3,   right: [69],      left: [45, 52], expr: 0.88, swell: 0.64, artic: 0.94, tip: 'La4 cantabile sobre Am' },
      // Respuesta 2 (Cerrando)
      { dir: 'close', beats: 1,   right: [69],      left: [38],     expr: 0.82, artic: 0.86, tip: 'Cerrando · La4 + Re2' },
      { dir: 'close', beats: 1,   right: [62],      left: [50],     expr: 0.80, artic: 0.86, tip: 'Re4' },
      { dir: 'close', beats: 0.5, right: [65],      left: [53],     expr: 0.82, artic: 0.86, tip: 'Fa4' },
      { dir: 'close', beats: 0.5, right: [67],      left: [],       expr: 0.84, artic: 0.86, tip: 'Sol4' },
      { dir: 'close', beats: 3,   right: [64],      left: [40, 52], expr: 0.86, swell: 0.55, artic: 0.94, tip: 'Mi4 sobre E / A7' },
      // Clímax y Resolución Final (Abriendo -> Cerrando)
      { dir: 'open',  beats: 0.5, right: [62],      left: [38],     expr: 0.86, artic: 0.80, tip: '¡Tormenta! Re4 + Re2' },
      { dir: 'open',  beats: 0.5, right: [65],      left: [],       expr: 0.90, artic: 0.82, tip: 'Fa4' },
      { dir: 'open',  beats: 2,   right: [74, 62],  left: [50, 57], expr: 0.98, swell: 0.80, artic: 0.92, tip: 'Octava Re4+Re5 a pleno fuelle' },
      { dir: 'close', beats: 1.5, right: [76],      left: [48, 55], expr: 0.95, artic: 0.88, tip: 'Mi5 sobre C' },
      { dir: 'close', beats: 0.5, right: [77],      left: [],       expr: 0.96, artic: 0.85, tip: 'Fa5' },
      { dir: 'close', beats: 0.5, right: [76],      left: [52],     expr: 0.92, artic: 0.85, tip: 'Mi5' },
      { dir: 'close', beats: 0.5, right: [77],      left: [],       expr: 0.94, artic: 0.85, tip: 'Fa5' },
      { dir: 'close', beats: 0.5, right: [76],      left: [45],     expr: 0.90, artic: 0.85, tip: 'Mi5' },
      { dir: 'close', beats: 0.5, right: [72],      left: [],       expr: 0.86, artic: 0.85, tip: 'Do5' },
      { dir: 'close', beats: 2,   right: [69],      left: [45, 52], expr: 0.88, artic: 0.94, tip: 'La4' },
      { dir: 'open',  beats: 1,   right: [69],      left: [38],     expr: 0.86, artic: 0.86, tip: 'La4 + Re2' },
      { dir: 'open',  beats: 1,   right: [62],      left: [50],     expr: 0.84, artic: 0.86, tip: 'Re4' },
      { dir: 'open',  beats: 0.5, right: [65],      left: [53],     expr: 0.86, artic: 0.86, tip: 'Fa4' },
      { dir: 'open',  beats: 0.5, right: [67],      left: [],       expr: 0.88, artic: 0.86, tip: 'Sol4' },
      { dir: 'open',  beats: 1.5, right: [69],      left: [45, 55], expr: 0.92, artic: 0.90, tip: 'La4 sobre A7' },
      { dir: 'open',  beats: 1.5, right: [69],      left: [45, 52], expr: 0.86, artic: 0.90, tip: 'La4 resolviendo...' },
      { dir: 'close', beats: 3,   right: [62, 65, 74], left: [38, 50], expr: 0.96, swell: 0.45, artic: 0.96, tip: 'Final en Re menor (Doble A completo)' },
    ],
  },

  zelda_lullaby: {
    title: '8. Zelda OoT · Zelda\'s Lullaby (Vals Cantabile)',
    subtitle: 'Nana de Zelda · 3/4 dulce y expresivo con fuelle respirado',
    bpm: 98,
    timeSig: '3/4',
    steps: [
      { dir: 'open',  beats: 2,   right: [71],     left: [43, 55], expr: 0.56, swell: 0.78, artic: 0.96, tip: 'Si4 + Sol2/Sol3 (G)' },
      { dir: 'open',  beats: 1,   right: [74],     left: [59],     expr: 0.76, artic: 0.94, tip: 'Re5' },
      { dir: 'open',  beats: 2,   right: [69],     left: [50, 57], expr: 0.74, swell: 0.58, artic: 0.95, tip: 'La4 + Re3/La3 (D)' },
      { dir: 'open',  beats: 0.5, right: [67],     left: [],       expr: 0.64, artic: 0.92, tip: 'Sol4' },
      { dir: 'open',  beats: 0.5, right: [69],     left: [],       expr: 0.68, artic: 0.92, tip: 'La4' },

      { dir: 'close', beats: 2,   right: [71],     left: [43, 55], expr: 0.64, swell: 0.82, artic: 0.96, tip: 'Cerrando · Si4 sobre Sol mayor' },
      { dir: 'close', beats: 1,   right: [74],     left: [59],     expr: 0.80, artic: 0.94, tip: 'Re5' },
      { dir: 'close', beats: 3,   right: [69],     left: [50, 57], expr: 0.78, swell: 0.52, artic: 0.96, tip: 'La4 largo y tierno' },

      { dir: 'open',  beats: 2,   right: [71],     left: [40, 52], expr: 0.66, swell: 0.84, artic: 0.96, tip: 'Abriendo · Si4 sobre Em' },
      { dir: 'open',  beats: 1,   right: [74],     left: [55],     expr: 0.84, artic: 0.94, tip: 'Re5' },
      { dir: 'open',  beats: 2,   right: [81],     left: [48, 55], expr: 0.90, swell: 0.74, artic: 0.96, tip: 'La5 agudo luminoso sobre C' },
      { dir: 'open',  beats: 1,   right: [79],     left: [60],     expr: 0.84, artic: 0.94, tip: 'Sol5' },
      { dir: 'open',  beats: 2,   right: [74],     left: [43, 55], expr: 0.80, swell: 0.62, artic: 0.95, tip: 'Re5 sobre G' },
      { dir: 'open',  beats: 0.5, right: [72],     left: [],       expr: 0.72, artic: 0.92, tip: 'Do5' },
      { dir: 'open',  beats: 0.5, right: [71],     left: [],       expr: 0.68, artic: 0.92, tip: 'Si4' },
      { dir: 'close', beats: 3,   right: [69],     left: [50, 57], expr: 0.76, swell: 0.48, artic: 0.96, tip: 'Cerrando · La4 sobre D7' },

      { dir: 'open',  beats: 2,   right: [71],     left: [43, 55], expr: 0.64, swell: 0.82, artic: 0.96, tip: 'Reexposición: Si4' },
      { dir: 'open',  beats: 1,   right: [74],     left: [59],     expr: 0.82, artic: 0.94, tip: 'Re5' },
      { dir: 'open',  beats: 2,   right: [81],     left: [48, 55], expr: 0.90, artic: 0.95, tip: 'La5' },
      { dir: 'open',  beats: 1,   right: [79],     left: [60],     expr: 0.86, artic: 0.94, tip: 'Sol5' },
      { dir: 'close', beats: 3,   right: [74, 86], left: [43, 55, 59], expr: 0.92, swell: 0.44, artic: 0.98, tip: 'Final luminoso en Sol mayor (Re5+Re6)' },
    ],
  },

  zelda_time: {
    title: '9. Zelda OoT · Song of Time (Solemne en Dm)',
    subtitle: 'Canción del Tiempo · Estilo catedral en Bandoneón Doble A',
    bpm: 84,
    timeSig: '4/4',
    steps: [
      { dir: 'open',  beats: 1,   right: [69],         left: [38, 50], expr: 0.64, artic: 0.95, tip: 'La4 + Re2/Re3 (Dm)' },
      { dir: 'open',  beats: 2,   right: [62],         left: [38, 57], expr: 0.72, swell: 0.88, artic: 0.96, tip: 'Re4 profundo' },
      { dir: 'open',  beats: 1,   right: [65],         left: [41, 53], expr: 0.78, artic: 0.95, tip: 'Fa4 sobre F' },

      { dir: 'open',  beats: 1,   right: [69],         left: [38, 50], expr: 0.76, artic: 0.95, tip: 'La4' },
      { dir: 'open',  beats: 2,   right: [62],         left: [38, 57], expr: 0.80, swell: 0.92, artic: 0.96, tip: 'Re4' },
      { dir: 'open',  beats: 1,   right: [65],         left: [41, 53], expr: 0.84, artic: 0.95, tip: 'Fa4' },

      { dir: 'close', beats: 0.5, right: [69],         left: [45, 52], expr: 0.82, artic: 0.92, tip: 'Cerrando · La4 sobre Am' },
      { dir: 'close', beats: 0.5, right: [72],         left: [],       expr: 0.88, artic: 0.92, tip: 'Do5' },
      { dir: 'close', beats: 1,   right: [71],         left: [43, 55], expr: 0.90, artic: 0.94, tip: 'Si4 (color dórico G mayor!)' },
      { dir: 'close', beats: 1,   right: [67],         left: [59],     expr: 0.84, artic: 0.94, tip: 'Sol4' },
      { dir: 'close', beats: 0.5, right: [65],         left: [41, 53], expr: 0.82, artic: 0.92, tip: 'Fa4' },
      { dir: 'close', beats: 0.5, right: [67],         left: [],       expr: 0.84, artic: 0.92, tip: 'Sol4' },

      { dir: 'open',  beats: 1,   right: [69],         left: [45, 52], expr: 0.88, artic: 0.95, tip: 'Abriendo · La4 sobre Am' },
      { dir: 'open',  beats: 1,   right: [62],         left: [38, 50], expr: 0.80, artic: 0.95, tip: 'Re4' },
      { dir: 'open',  beats: 0.5, right: [60],         left: [48, 55], expr: 0.78, artic: 0.92, tip: 'Do4 sobre C' },
      { dir: 'open',  beats: 0.5, right: [64],         left: [52],     expr: 0.82, artic: 0.92, tip: 'Mi4' },
      { dir: 'close', beats: 3,   right: [62, 69, 74], left: [38, 50], expr: 0.90, swell: 0.40, artic: 0.98, tip: 'Acorde solemne final en Re' },
    ],
  },

  zelda_saria: {
    title: '10. Zelda OoT · Saria\'s Song / Lost Woods (Loop Completo)',
    subtitle: 'Bosque Perdido · Versión completa lista para bucle infinito en Doble A',
    bpm: 138,
    timeSig: '4/4',
    steps: [
      // Frase A1
      { dir: 'open',  beats: 0.5, right: [65],     left: [41],     expr: 0.80, artic: 0.76, tip: 'Fa4 + Fa2 (F)' },
      { dir: 'open',  beats: 0.5, right: [69],     left: [],       expr: 0.84, artic: 0.76, tip: 'La4' },
      { dir: 'open',  beats: 1,   right: [71],     left: [43, 55], expr: 0.88, artic: 0.82, tip: 'Si4 + Sol2/Sol3 (G)' },
      { dir: 'open',  beats: 0.5, right: [65],     left: [41],     expr: 0.80, artic: 0.76, tip: 'Fa4' },
      { dir: 'open',  beats: 0.5, right: [69],     left: [],       expr: 0.84, artic: 0.76, tip: 'La4' },
      { dir: 'open',  beats: 1,   right: [71],     left: [43, 55], expr: 0.88, artic: 0.82, tip: 'Si4' },

      { dir: 'close', beats: 0.5, right: [65],     left: [41],     expr: 0.84, artic: 0.76, tip: 'Cerrando · Fa4' },
      { dir: 'close', beats: 0.5, right: [69],     left: [],       expr: 0.86, artic: 0.76, tip: 'La4' },
      { dir: 'close', beats: 0.5, right: [71],     left: [43],     expr: 0.90, artic: 0.78, tip: 'Si4' },
      { dir: 'close', beats: 0.5, right: [76],     left: [52],     expr: 0.94, artic: 0.82, tip: 'Mi5 agudo' },
      { dir: 'close', beats: 1,   right: [74],     left: [50, 57], expr: 0.92, artic: 0.84, tip: 'Re5' },
      { dir: 'close', beats: 0.5, right: [71],     left: [47],     expr: 0.86, artic: 0.80, tip: 'Si4' },
      { dir: 'close', beats: 0.5, right: [72],     left: [],       expr: 0.88, artic: 0.80, tip: 'Do5' },

      { dir: 'open',  beats: 0.5, right: [71],     left: [43],     expr: 0.84, artic: 0.80, tip: 'Abriendo · Si4' },
      { dir: 'open',  beats: 0.5, right: [67],     left: [],       expr: 0.80, artic: 0.80, tip: 'Sol4' },
      { dir: 'open',  beats: 2,   right: [64],     left: [40, 52], expr: 0.84, swell: 0.62, artic: 0.90, tip: 'Mi4 sobre Em' },
      { dir: 'open',  beats: 0.5, right: [62],     left: [50],     expr: 0.78, artic: 0.80, tip: 'Re4' },
      { dir: 'open',  beats: 0.5, right: [64],     left: [],       expr: 0.80, artic: 0.80, tip: 'Mi4' },
      { dir: 'open',  beats: 0.5, right: [67],     left: [43],     expr: 0.84, artic: 0.80, tip: 'Sol4' },
      { dir: 'open',  beats: 1.5, right: [64],     left: [45, 52], expr: 0.84, artic: 0.88, tip: 'Mi4 sobre Am' },

      // Frase B (Sección ascendente del Bosque Perdido para loop perfecto)
      { dir: 'close', beats: 0.5, right: [62],     left: [50],     expr: 0.80, artic: 0.78, tip: 'Sección B · Re4' },
      { dir: 'close', beats: 0.5, right: [64],     left: [],       expr: 0.82, artic: 0.78, tip: 'Mi4' },
      { dir: 'close', beats: 1,   right: [65],     left: [41, 53], expr: 0.86, artic: 0.82, tip: 'Fa4 (F)' },
      { dir: 'close', beats: 0.5, right: [67],     left: [43],     expr: 0.86, artic: 0.78, tip: 'Sol4' },
      { dir: 'close', beats: 0.5, right: [69],     left: [],       expr: 0.88, artic: 0.78, tip: 'La4' },
      { dir: 'close', beats: 1,   right: [71],     left: [43, 55], expr: 0.90, artic: 0.82, tip: 'Si4 (G)' },
      { dir: 'close', beats: 0.5, right: [72],     left: [48],     expr: 0.92, artic: 0.80, tip: 'Do5' },
      { dir: 'close', beats: 0.5, right: [71],     left: [],       expr: 0.88, artic: 0.80, tip: 'Si4' },
      { dir: 'close', beats: 2,   right: [64],     left: [40, 52], expr: 0.86, swell: 0.62, artic: 0.90, tip: 'Mi4 (Em)' },

      { dir: 'open',  beats: 0.5, right: [62],     left: [50],     expr: 0.82, artic: 0.78, tip: 'Abriendo · Re4' },
      { dir: 'open',  beats: 0.5, right: [64],     left: [],       expr: 0.84, artic: 0.78, tip: 'Mi4' },
      { dir: 'open',  beats: 1,   right: [65],     left: [41, 53], expr: 0.88, artic: 0.82, tip: 'Fa4' },
      { dir: 'open',  beats: 0.5, right: [67],     left: [43],     expr: 0.88, artic: 0.78, tip: 'Sol4' },
      { dir: 'open',  beats: 0.5, right: [69],     left: [],       expr: 0.90, artic: 0.78, tip: 'La4' },
      { dir: 'open',  beats: 1,   right: [71],     left: [43, 55], expr: 0.92, artic: 0.82, tip: 'Si4' },
      { dir: 'open',  beats: 0.5, right: [72],     left: [48],     expr: 0.94, artic: 0.80, tip: 'Do5' },
      { dir: 'open',  beats: 0.5, right: [74],     left: [50],     expr: 0.96, artic: 0.80, tip: 'Re5' },
      { dir: 'open',  beats: 2,   right: [76],     left: [48, 55], expr: 0.94, swell: 0.72, artic: 0.90, tip: 'Mi5 — ¡Vuelve al inicio del loop!' },
    ],
  },

  zelda_epona: {
    title: '11. Zelda OoT · Epona\'s Song (Vals Pastoral)',
    subtitle: 'Rancho Lon Lon · 3/4 cálido en Re mayor',
    bpm: 96,
    timeSig: '3/4',
    steps: [
      { dir: 'open',  beats: 1,   right: [74],         left: [50, 57], expr: 0.66, artic: 0.94, tip: 'Re5 + Re3/La3 (D)' },
      { dir: 'open',  beats: 1,   right: [71],         left: [59],     expr: 0.72, artic: 0.94, tip: 'Si4' },
      { dir: 'open',  beats: 2,   right: [69],         left: [45, 57], expr: 0.74, swell: 0.58, artic: 0.95, tip: 'La4 sobre A' },
      { dir: 'open',  beats: 1,   right: [74],         left: [50, 57], expr: 0.72, artic: 0.94, tip: 'Re5' },
      { dir: 'open',  beats: 1,   right: [71],         left: [59],     expr: 0.76, artic: 0.94, tip: 'Si4' },
      { dir: 'open',  beats: 2,   right: [69],         left: [45, 57], expr: 0.78, swell: 0.60, artic: 0.95, tip: 'La4' },

      { dir: 'close', beats: 1,   right: [74],         left: [43, 55], expr: 0.76, artic: 0.94, tip: 'Cerrando · Re5 sobre G' },
      { dir: 'close', beats: 1,   right: [71],         left: [59],     expr: 0.80, artic: 0.94, tip: 'Si4' },
      { dir: 'close', beats: 1,   right: [69],         left: [50],     expr: 0.78, artic: 0.94, tip: 'La4' },
      { dir: 'close', beats: 1,   right: [71],         left: [47],     expr: 0.82, artic: 0.94, tip: 'Si4 sobre Bm' },
      { dir: 'close', beats: 2,   right: [69],         left: [45, 52], expr: 0.80, swell: 0.54, artic: 0.95, tip: 'La4 sobre A7' },

      { dir: 'open',  beats: 1,   right: [66],         left: [50, 54], expr: 0.72, artic: 0.94, tip: 'Abriendo · Fa#4 sobre D' },
      { dir: 'open',  beats: 1,   right: [69],         left: [57],     expr: 0.76, artic: 0.94, tip: 'La4' },
      { dir: 'open',  beats: 1,   right: [71],         left: [43, 55], expr: 0.82, artic: 0.94, tip: 'Si4 sobre G' },
      { dir: 'open',  beats: 1,   right: [74],         left: [50],     expr: 0.84, artic: 0.94, tip: 'Re5' },
      { dir: 'open',  beats: 1,   right: [71],         left: [45, 55], expr: 0.80, artic: 0.94, tip: 'Si4 sobre A7' },
      { dir: 'close', beats: 3,   right: [62, 66, 69], left: [38, 50], expr: 0.86, swell: 0.44, artic: 0.98, tip: 'Final cálido en Re mayor' },
    ],
  },

  zelda_warps: {
    title: '12. Zelda OoT · 6 Canciones de Templos (Medley)',
    subtitle: 'Minuet of Forest · Bolero of Fire · Serenade · Requiem · Nocturne · Prelude',
    bpm: 108,
    timeSig: '4/4',
    steps: [
      // 1. Minuet of Forest (D4 - D5 - B4 - A4 - B4 - A4)
      { dir: 'open',  beats: 0.5, right: [62],     left: [38],     expr: 0.72, artic: 0.88, tip: '1/6 Minuet of Forest · Re4' },
      { dir: 'open',  beats: 0.5, right: [74],     left: [50],     expr: 0.84, artic: 0.88, tip: 'Re5' },
      { dir: 'open',  beats: 1,   right: [71],     left: [43, 55], expr: 0.82, artic: 0.92, tip: 'Si4' },
      { dir: 'open',  beats: 0.5, right: [69],     left: [57],     expr: 0.78, artic: 0.88, tip: 'La4' },
      { dir: 'open',  beats: 0.5, right: [71],     left: [],       expr: 0.80, artic: 0.88, tip: 'Si4' },
      { dir: 'open',  beats: 2,   right: [69],     left: [50, 57], expr: 0.82, swell: 0.52, artic: 0.94, tip: 'La4 (Bosque)' },

      // 2. Bolero of Fire (F4 - D4 - F4 - D4 - A4 - F4 - A4 - F4)
      { dir: 'close', beats: 0.5, right: [65],     left: [50],     expr: 0.86, artic: 0.72, tip: '2/6 Bolero of Fire (Marcato) · Fa4' },
      { dir: 'close', beats: 0.5, right: [62],     left: [38],     expr: 0.82, artic: 0.72, tip: 'Re4' },
      { dir: 'close', beats: 0.5, right: [65],     left: [50],     expr: 0.88, artic: 0.72, tip: 'Fa4' },
      { dir: 'close', beats: 0.5, right: [62],     left: [38],     expr: 0.84, artic: 0.72, tip: 'Re4' },
      { dir: 'close', beats: 0.5, right: [69],     left: [45],     expr: 0.94, artic: 0.74, tip: 'La4' },
      { dir: 'close', beats: 0.5, right: [65],     left: [50],     expr: 0.90, artic: 0.74, tip: 'Fa4' },
      { dir: 'close', beats: 0.5, right: [69],     left: [45],     expr: 0.96, artic: 0.76, tip: 'La4' },
      { dir: 'close', beats: 1.5, right: [65, 69], left: [38, 50], expr: 0.96, swell: 0.58, artic: 0.90, tip: 'Fa4+La4 (Fuego!)' },

      // 3. Serenade of Water (D4 - F4 - A4 - A4 - B4)
      { dir: 'open',  beats: 1,   right: [62],     left: [38, 50], expr: 0.62, artic: 0.95, tip: '3/6 Serenade of Water · Re4' },
      { dir: 'open',  beats: 1,   right: [65],     left: [41, 53], expr: 0.68, artic: 0.95, tip: 'Fa4' },
      { dir: 'open',  beats: 1,   right: [69],     left: [45, 52], expr: 0.74, artic: 0.95, tip: 'La4' },
      { dir: 'open',  beats: 1,   right: [69],     left: [57],     expr: 0.76, artic: 0.95, tip: 'La4' },
      { dir: 'open',  beats: 2,   right: [71],     left: [43, 55], expr: 0.80, swell: 0.50, artic: 0.96, tip: 'Si4 (Agua)' },

      // 4. Requiem of Spirit (D4 - F4 - D4 - A4 - F4 - D4)
      { dir: 'close', beats: 1.5, right: [62],     left: [38, 50], expr: 0.76, swell: 0.90, artic: 0.96, tip: '4/6 Requiem of Spirit · Re4 profundo' },
      { dir: 'close', beats: 0.5, right: [65],     left: [],       expr: 0.82, artic: 0.92, tip: 'Fa4' },
      { dir: 'close', beats: 1,   right: [62],     left: [50],     expr: 0.80, artic: 0.94, tip: 'Re4' },
      { dir: 'close', beats: 1,   right: [69],     left: [45, 55], expr: 0.90, artic: 0.94, tip: 'La4' },
      { dir: 'close', beats: 1,   right: [65],     left: [46, 53], expr: 0.84, artic: 0.94, tip: 'Fa4' },
      { dir: 'close', beats: 2,   right: [62],     left: [38, 50], expr: 0.86, swell: 0.48, artic: 0.96, tip: 'Re4 (Espíritu)' },

      // 5. Nocturne of Shadow (B4 - A4 - A4 - D4 - B4 - A4 - F4)
      { dir: 'open',  beats: 1.5, right: [71],     left: [47, 54], expr: 0.74, artic: 0.94, tip: '5/6 Nocturne of Shadow · Si4 misterioso' },
      { dir: 'open',  beats: 1,   right: [69],     left: [45, 52], expr: 0.78, artic: 0.94, tip: 'La4' },
      { dir: 'open',  beats: 0.5, right: [69],     left: [],       expr: 0.74, artic: 0.90, tip: 'La4' },
      { dir: 'open',  beats: 0.5, right: [62],     left: [38],     expr: 0.80, artic: 0.90, tip: 'Re4' },
      { dir: 'open',  beats: 0.5, right: [71],     left: [47],     expr: 0.84, artic: 0.90, tip: 'Si4' },
      { dir: 'open',  beats: 0.5, right: [69],     left: [45],     expr: 0.80, artic: 0.90, tip: 'La4' },
      { dir: 'open',  beats: 2,   right: [65],     left: [41, 53], expr: 0.84, swell: 0.48, artic: 0.96, tip: 'Fa4 (Sombra)' },

      // 6. Prelude of Light (D5 - A4 - D5 - A4 - B4 - D5)
      { dir: 'close', beats: 0.5, right: [74],         left: [50],         expr: 0.80, artic: 0.92, tip: '6/6 Prelude of Light · Re5' },
      { dir: 'close', beats: 1.5, right: [69],         left: [45, 57],     expr: 0.84, artic: 0.94, tip: 'La4' },
      { dir: 'close', beats: 0.5, right: [74],         left: [50],         expr: 0.86, artic: 0.92, tip: 'Re5' },
      { dir: 'close', beats: 0.5, right: [69],         left: [],           expr: 0.84, artic: 0.92, tip: 'La4' },
      { dir: 'close', beats: 0.5, right: [71],         left: [47, 54],     expr: 0.90, artic: 0.92, tip: 'Si4' },
      { dir: 'close', beats: 2.5, right: [62, 69, 74], left: [38, 50, 57], expr: 0.96, swell: 0.45, artic: 0.98, tip: 'Re5 luminoso (Templo del Tiempo)' },
    ],
  },

  zelda_ganon_organ: {
    title: '13. Zelda OoT · Ganon\'s Castle (Órgano de Ganondorf)',
    subtitle: 'Tema del Órgano en la Torre de Ganon · Estilo Toccata Barroca en Re menor (Loop infinito)',
    bpm: 112,
    timeSig: '4/4',
    steps: [
      // === COMPÁS 1–2: PEDAL DE ÓRGANO EN Dm + MOTIVO SOMBRÍO DE GANONDORF ===
      { dir: 'close', beats: 0.5, right: [62],         left: [38, 50], expr: 0.92, artic: 0.90, tip: 'Torre de Ganon · Pedal grave Re2+Re3 + Re4' },
      { dir: 'close', beats: 0.5, right: [69],         left: [],       expr: 0.90, artic: 0.88, tip: 'La4 (quinta sombría)' },
      { dir: 'close', beats: 0.5, right: [68],         left: [53],     expr: 0.94, artic: 0.88, tip: 'Sol#4 (tritono gótico!)' },
      { dir: 'close', beats: 0.5, right: [69],         left: [],       expr: 0.92, artic: 0.88, tip: 'La4' },
      { dir: 'close', beats: 0.5, right: [70],         left: [38, 50], expr: 0.96, artic: 0.90, tip: 'Sib4 tensión oscura' },
      { dir: 'close', beats: 0.5, right: [69],         left: [],       expr: 0.92, artic: 0.88, tip: 'La4' },
      { dir: 'close', beats: 0.5, right: [67],         left: [57],     expr: 0.90, artic: 0.88, tip: 'Sol4' },
      { dir: 'close', beats: 0.5, right: [65],         left: [],       expr: 0.88, artic: 0.88, tip: 'Fa4' },

      // === COMPÁS 3–4: ACORDE NAPOLITANO (Eb / Mib) — SELLO DE GANONDORF ===
      { dir: 'open',  beats: 0.5, right: [63],         left: [39, 51], expr: 0.94, artic: 0.90, tip: 'Abriendo · Napolitano Mib2+Mib3 + Mib4' },
      { dir: 'open',  beats: 0.5, right: [70],         left: [],       expr: 0.92, artic: 0.88, tip: 'Sib4' },
      { dir: 'open',  beats: 0.5, right: [69],         left: [55],     expr: 0.96, artic: 0.88, tip: 'La4 (fricción barroca)' },
      { dir: 'open',  beats: 0.5, right: [70],         left: [],       expr: 0.94, artic: 0.88, tip: 'Sib4' },
      { dir: 'open',  beats: 0.5, right: [72],         left: [39, 51], expr: 0.98, artic: 0.90, tip: 'Do5' },
      { dir: 'open',  beats: 0.5, right: [70],         left: [],       expr: 0.94, artic: 0.88, tip: 'Sib4' },
      { dir: 'open',  beats: 0.5, right: [69],         left: [58],     expr: 0.92, artic: 0.88, tip: 'La4' },
      { dir: 'open',  beats: 0.5, right: [67],         left: [],       expr: 0.90, artic: 0.88, tip: 'Sol4' },

      // === COMPÁS 5–6: SUBIENDO LA ESCALERA (OCTAVAS DE ÓRGANO · Dm -> A7b9) ===
      { dir: 'open',  beats: 1,   right: [62, 74],     left: [38, 50], expr: 0.98, artic: 0.92, tip: 'Abriendo · Octava de órgano Re4+Re5 (Dm)' },
      { dir: 'open',  beats: 0.5, right: [77],         left: [53],     expr: 0.94, artic: 0.88, tip: 'Fa5' },
      { dir: 'open',  beats: 0.5, right: [76],         left: [],       expr: 0.92, artic: 0.88, tip: 'Mi5' },
      { dir: 'open',  beats: 1,   right: [74, 65],     left: [38, 57], expr: 0.96, artic: 0.92, tip: 'Re5+Fa4' },
      { dir: 'open',  beats: 0.5, right: [73],         left: [49],     expr: 0.96, artic: 0.88, tip: 'Do#5 sobre bajo Do#3 (A7/C#)' },
      { dir: 'open',  beats: 0.5, right: [76],         left: [],       expr: 0.96, artic: 0.88, tip: 'Mi5' },

      { dir: 'close', beats: 0.5, right: [79],         left: [45, 55], expr: 0.98, artic: 0.88, tip: 'Cerrando · Sol5 sobre A7' },
      { dir: 'close', beats: 0.5, right: [82],         left: [],       expr: 1.00, artic: 0.90, tip: 'Sib5 (novena menor de A7b9!)' },
      { dir: 'close', beats: 1,   right: [81, 69],     left: [45, 52], expr: 1.00, swell: 0.78, artic: 0.94, tip: 'Octava La4+La5 resonando en el castillo' },
      { dir: 'close', beats: 0.5, right: [79],         left: [55],     expr: 0.94, artic: 0.86, tip: 'Sol5' },
      { dir: 'close', beats: 0.5, right: [77],         left: [],       expr: 0.92, artic: 0.86, tip: 'Fa5' },
      { dir: 'close', beats: 0.5, right: [76],         left: [52],     expr: 0.90, artic: 0.86, tip: 'Mi5' },
      { dir: 'close', beats: 0.5, right: [73],         left: [],       expr: 0.94, artic: 0.86, tip: 'Do#5' },

      // === COMPÁS 7–8: CLÍMAX BARROCO (Gm -> E°7 -> A7) LISTO PARA BUCLE INFINITO ===
      { dir: 'open',  beats: 0.5, right: [67, 79],     left: [43, 55], expr: 0.96, artic: 0.88, tip: 'Abriendo · Sol menor (Gm): Sol4+Sol5' },
      { dir: 'open',  beats: 0.5, right: [70],         left: [],       expr: 0.92, artic: 0.86, tip: 'Sib4' },
      { dir: 'open',  beats: 0.5, right: [74],         left: [58],     expr: 0.94, artic: 0.86, tip: 'Re5' },
      { dir: 'open',  beats: 0.5, right: [79],         left: [],       expr: 0.96, artic: 0.86, tip: 'Sol5' },
      { dir: 'open',  beats: 0.5, right: [77],         left: [41, 53], expr: 0.96, artic: 0.88, tip: 'Fa5 sobre Dm/F' },
      { dir: 'open',  beats: 0.5, right: [76],         left: [],       expr: 0.94, artic: 0.86, tip: 'Mi5' },
      { dir: 'open',  beats: 0.5, right: [74],         left: [40, 52], expr: 0.96, artic: 0.88, tip: 'Re5 sobre Mi disminuido' },
      { dir: 'open',  beats: 0.5, right: [70],         left: [],       expr: 0.94, artic: 0.86, tip: 'Sib4' },

      { dir: 'close', beats: 1,   right: [69, 73, 76], left: [45, 55], expr: 1.00, artic: 0.92, tip: 'Cerrando · Acorde monumental A7 (La2+Sol3)' },
      { dir: 'close', beats: 0.5, right: [79],         left: [],       expr: 0.96, artic: 0.86, tip: 'Sol5' },
      { dir: 'close', beats: 0.5, right: [76],         left: [52],     expr: 0.94, artic: 0.86, tip: 'Mi5' },
      { dir: 'close', beats: 1,   right: [73, 70],     left: [45, 49], expr: 0.98, artic: 0.92, tip: 'Do#5+Sib4 (tensión máxima A7b9)' },
      { dir: 'close', beats: 1,   right: [69, 73],     left: [45, 55], expr: 1.00, artic: 0.90, tip: 'Cadencia al órgano — ¡repite sin pausa!' },
    ],
  },

  banjo_gruntilda_final: {
    title: 'Banjo-Kazooie Music: The Final Battle',
    subtitle: 'Grant Kirkhope · Completa (134 compases · 8 fases) de youtu.be/0eKK3CZPKac · 180 BPM · Cm → Marcha → Fuga Em → Clímax Dm (Loop)',
    bpm: 180,
    timeSig: '4/4',
    steps: [
      // ============================================================
      // INTRO FANFARRIA DE TROMPETAS Y TIMBALES (Compases 1–6 · Cm)
      // ============================================================
      { dir: 'open',  beats: 1,   right: [67, 60],     left: [48],     expr: 0.96, artic: 0.72, tip: 'Intro Final Battle · Sol4+Do4 + Do3 (Cm)' },
      { dir: 'open',  beats: 0.5, right: [63],         left: [40],     expr: 0.92, artic: 0.70, tip: 'Mib4' },
      { dir: 'open',  beats: 0.5, right: [62],         left: [],       expr: 0.90, artic: 0.70, tip: 'Re4' },
      { dir: 'open',  beats: 1,   right: [67, 60],     left: [48],     expr: 0.96, artic: 0.72, tip: 'Sol4+Do4' },
      { dir: 'open',  beats: 1,   right: [70, 63],     left: [55],     expr: 0.98, artic: 0.74, tip: 'Sib4+Mib4' },

      { dir: 'open',  beats: 1,   right: [79, 67],     left: [48],     expr: 1.00, artic: 0.76, tip: '¡Sol4+Sol5!' },
      { dir: 'open',  beats: 1,   right: [76, 64],     left: [48],     expr: 0.98, artic: 0.76, tip: 'Mi4+Mi5' },
      { dir: 'open',  beats: 1,   right: [84, 72],     left: [48],     expr: 1.00, artic: 0.78, tip: '¡Do5+Do6!' },
      { dir: 'open',  beats: 1,   right: [79, 72],     left: [48, 55], expr: 1.00, artic: 0.80, tip: 'Do5+Sol5' },

      { dir: 'close', beats: 1,   right: [79, 75],     left: [48],     expr: 0.96, artic: 0.70, tip: 'Cerrando · Cm (Mib5+Sol5)' },
      { dir: 'close', beats: 1,   right: [67, 62],     left: [43],     expr: 0.92, artic: 0.70, tip: 'Sol4+Re4 + Sol2' },
      { dir: 'close', beats: 1,   right: [79, 75],     left: [48],     expr: 0.96, artic: 0.70, tip: 'Cm' },
      { dir: 'close', beats: 1,   right: [67, 62],     left: [43],     expr: 0.92, artic: 0.70, tip: 'G' },

      { dir: 'close', beats: 1,   right: [68, 63],     left: [44],     expr: 0.96, artic: 0.74, tip: 'Lab4+Mib4 + Lab2 (Ab)' },
      { dir: 'close', beats: 1,   right: [82, 75],     left: [51],     expr: 0.98, artic: 0.74, tip: 'Mib5+Sib5' },
      { dir: 'close', beats: 1,   right: [68, 63],     left: [44],     expr: 0.96, artic: 0.74, tip: 'Ab' },
      { dir: 'close', beats: 1,   right: [79, 74],     left: [51],     expr: 0.98, artic: 0.74, tip: 'Re5+Sol5' },

      { dir: 'open',  beats: 1,   right: [79, 75],     left: [48],     expr: 0.96, artic: 0.70, tip: 'Abriendo · Cm' },
      { dir: 'open',  beats: 1,   right: [67, 62],     left: [43],     expr: 0.92, artic: 0.70, tip: 'G' },
      { dir: 'open',  beats: 1,   right: [84, 75],     left: [48],     expr: 1.00, artic: 0.74, tip: 'Mib5+Do6' },
      { dir: 'open',  beats: 1,   right: [82, 70],     left: [46],     expr: 1.00, artic: 0.76, tip: '¡Sib4+Sib5! (Bb)' },

      // ============================================================
      // FASE 1: TEMA CLÁSICO DE GRUNTILDA EN DO MENOR (Compases 7–28)
      // ============================================================
      // Bars 7–8 (Eb)
      { dir: 'open',  beats: 1,   right: [75, 70],     left: [51],     expr: 0.96, artic: 0.72, tip: 'Fase 1 (Gruntilda) · Mib5+Sib4 + Mib3' },
      { dir: 'open',  beats: 1,   right: [70, 65],     left: [46],     expr: 0.94, artic: 0.70, tip: 'Fa4+Sib4 + Sib2' },
      { dir: 'open',  beats: 1,   right: [82, 75],     left: [51],     expr: 0.98, artic: 0.74, tip: 'Mib5+Sib5' },
      { dir: 'open',  beats: 1,   right: [84, 82],     left: [46],     expr: 1.00, artic: 0.76, tip: 'Do6→Sib5' },

      // Bars 9–12 (Fm -> Cm -> Db -> G7 -> Ab -> Fm -> G7)
      { dir: 'close', beats: 1,   right: [77, 80],     left: [53],     expr: 0.98, artic: 0.74, tip: 'Cerrando · Fa5+Lab5 (Fm)' },
      { dir: 'close', beats: 1,   right: [80, 82],     left: [48],     expr: 0.98, artic: 0.74, tip: 'Lab5→Sib5' },
      { dir: 'close', beats: 1,   right: [79, 72],     left: [48],     expr: 0.98, artic: 0.74, tip: 'Do5+Sol5 (Cm)' },
      { dir: 'close', beats: 1,   right: [75, 74],     left: [43],     expr: 0.96, artic: 0.74, tip: 'Mib5→Re5' },

      { dir: 'close', beats: 1,   right: [80, 73],     left: [49],     expr: 1.00, artic: 0.76, tip: '¡Do#5+Lab5! (Db)' },
      { dir: 'close', beats: 1,   right: [77, 80],     left: [44],     expr: 0.96, artic: 0.74, tip: 'Fa5+Lab5' },
      { dir: 'close', beats: 1,   right: [79, 71],     left: [43],     expr: 0.98, artic: 0.76, tip: 'Si4+Sol5 (G7)' },
      { dir: 'close', beats: 1,   right: [74, 71],     left: [50],     expr: 0.96, artic: 0.74, tip: 'Si4+Re5' },

      { dir: 'open',  beats: 1,   right: [80, 75],     left: [44],     expr: 0.98, artic: 0.74, tip: 'Abriendo · Lab5+Mib5 (Ab)' },
      { dir: 'open',  beats: 1,   right: [82, 75],     left: [51],     expr: 0.98, artic: 0.74, tip: 'Sib5+Mib5' },
      { dir: 'open',  beats: 1,   right: [77, 79],     left: [41],     expr: 0.98, artic: 0.74, tip: 'Fa5→Sol5 (Fm)' },
      { dir: 'open',  beats: 1,   right: [80, 84],     left: [48],     expr: 1.00, artic: 0.76, tip: 'Lab5+Do6' },

      { dir: 'open',  beats: 1,   right: [79, 74],     left: [43],     expr: 1.00, artic: 0.78, tip: 'Sol5+Re5 (G7)' },
      { dir: 'open',  beats: 1,   right: [83, 74],     left: [50],     expr: 1.00, artic: 0.78, tip: '¡Si5+Re5!' },
      { dir: 'open',  beats: 2,   right: [79, 74, 71], left: [43, 50], expr: 1.00, artic: 0.82, tip: 'Acorde G7 dramático' },

      // Bars 17–20 (Cm -> Eb con melodía icónica de metales)
      { dir: 'close', beats: 0.5, right: [63],         left: [48],     expr: 0.94, artic: 0.70, tip: 'Cerrando · Tema Metales: Mib4 + Do3' },
      { dir: 'close', beats: 0.5, right: [62],         left: [43],     expr: 0.92, artic: 0.70, tip: 'Re4' },
      { dir: 'close', beats: 0.5, right: [67],         left: [48],     expr: 0.96, artic: 0.70, tip: 'Sol4' },
      { dir: 'close', beats: 0.5, right: [68],         left: [43],     expr: 0.96, artic: 0.70, tip: 'Lab4' },
      { dir: 'close', beats: 0.5, right: [67],         left: [48],     expr: 0.96, artic: 0.70, tip: 'Sol4' },
      { dir: 'close', beats: 0.5, right: [63],         left: [43],     expr: 0.92, artic: 0.70, tip: 'Mib4' },
      { dir: 'close', beats: 1,   right: [79, 78],     left: [46],     expr: 1.00, artic: 0.74, tip: '¡Sol5→Fa#5! (tritono Kirkhope)' },

      { dir: 'open',  beats: 0.5, right: [63],         left: [51],     expr: 0.94, artic: 0.70, tip: 'Abriendo (Eb) · Mib4' },
      { dir: 'open',  beats: 0.5, right: [67],         left: [],       expr: 0.94, artic: 0.70, tip: 'Sol4' },
      { dir: 'open',  beats: 0.5, right: [65],         left: [46],     expr: 0.92, artic: 0.70, tip: 'Fa4' },
      { dir: 'open',  beats: 0.5, right: [63],         left: [],       expr: 0.92, artic: 0.70, tip: 'Mib4' },
      { dir: 'open',  beats: 0.5, right: [70],         left: [51],     expr: 0.96, artic: 0.70, tip: 'Sib4' },
      { dir: 'open',  beats: 0.5, right: [72],         left: [],       expr: 0.98, artic: 0.70, tip: 'Do5' },
      { dir: 'open',  beats: 1,   right: [70, 79],     left: [46],     expr: 0.98, artic: 0.74, tip: 'Sib4+Sol5' },

      // Bars 21–28 (El Riff Inconfundible de Gruntilda: Fm->Cm->Db->G7->Ab->Fm->G7)
      { dir: 'close', beats: 0.5, right: [65],         left: [41],     expr: 0.96, artic: 0.74, tip: '¡Riff Gruntilda! Fa4 + Fa2 (Fm)' },
      { dir: 'close', beats: 0.5, right: [68],         left: [],       expr: 0.96, artic: 0.74, tip: 'Lab4' },
      { dir: 'close', beats: 0.5, right: [70],         left: [48],     expr: 0.98, artic: 0.74, tip: 'Sib4' },
      { dir: 'close', beats: 0.5, right: [72],         left: [],       expr: 0.98, artic: 0.74, tip: 'Do5' },
      { dir: 'close', beats: 0.5, right: [74],         left: [48],     expr: 0.98, artic: 0.74, tip: 'Re5' },
      { dir: 'close', beats: 0.5, right: [75],         left: [43],     expr: 1.00, artic: 0.74, tip: 'Mib5' },
      { dir: 'close', beats: 1,   right: [74],         left: [43],     expr: 0.98, artic: 0.78, tip: 'Re5' },

      { dir: 'open',  beats: 0.5, right: [73],         left: [49],     expr: 1.00, artic: 0.74, tip: 'Abriendo (Db→G7) · Do#5 + Do#3' },
      { dir: 'open',  beats: 0.5, right: [72],         left: [],       expr: 0.98, artic: 0.74, tip: 'Do5' },
      { dir: 'open',  beats: 0.5, right: [70],         left: [44],     expr: 0.96, artic: 0.74, tip: 'Sib4' },
      { dir: 'open',  beats: 0.5, right: [68],         left: [],       expr: 0.94, artic: 0.74, tip: 'Lab4' },
      { dir: 'open',  beats: 0.5, right: [67],         left: [43],     expr: 0.96, artic: 0.74, tip: 'Sol4 + Sol2 (G7)' },
      { dir: 'open',  beats: 0.5, right: [69],         left: [],       expr: 0.96, artic: 0.74, tip: 'La4' },
      { dir: 'open',  beats: 0.5, right: [71],         left: [50],     expr: 0.98, artic: 0.74, tip: 'Si4' },
      { dir: 'open',  beats: 0.5, right: [74],         left: [],       expr: 1.00, artic: 0.74, tip: 'Re5' },

      { dir: 'close', beats: 0.5, right: [68],         left: [44],     expr: 0.96, artic: 0.74, tip: 'Cerrando (Ab→Fm→G7) · Lab4' },
      { dir: 'close', beats: 0.5, right: [70],         left: [51],     expr: 0.98, artic: 0.74, tip: 'Sib4' },
      { dir: 'close', beats: 0.5, right: [68],         left: [],       expr: 0.96, artic: 0.74, tip: 'Lab4' },
      { dir: 'close', beats: 0.5, right: [65],         left: [41],     expr: 0.96, artic: 0.74, tip: 'Fa4 (Fm)' },
      { dir: 'close', beats: 0.5, right: [67],         left: [],       expr: 0.96, artic: 0.74, tip: 'Sol4' },
      { dir: 'close', beats: 0.5, right: [68],         left: [48],     expr: 0.98, artic: 0.74, tip: 'Lab4' },
      { dir: 'close', beats: 1,   right: [72],         left: [48],     expr: 1.00, artic: 0.78, tip: 'Do5' },

      { dir: 'open',  beats: 0.5, right: [67],         left: [43],     expr: 0.98, artic: 0.76, tip: 'Abriendo (G7) · Sol4' },
      { dir: 'open',  beats: 0.5, right: [71],         left: [50],     expr: 0.98, artic: 0.76, tip: 'Si4' },
      { dir: 'open',  beats: 1,   right: [74, 71],     left: [43],     expr: 1.00, artic: 0.80, tip: 'Si4+Re5' },
      { dir: 'open',  beats: 1,   right: [75, 71],     left: [50],     expr: 1.00, artic: 0.80, tip: 'Si4+Mib5 (tensión G7b13)' },
      { dir: 'open',  beats: 1,   right: [74, 71],     left: [43, 50], expr: 1.00, artic: 0.82, tip: 'Si4+Re5' },

      // ============================================================
      // FASE 2: DANZA OOMPAH DE LA BRUJA (Compases 29–45)
      // ============================================================
      { dir: 'close', beats: 1,   right: [72, 84],     left: [48],     expr: 0.98, artic: 0.66, tip: 'Fase 2 (Danza Oompah!) · Do5+Do6 + Do3' },
      { dir: 'close', beats: 1,   right: [79, 63],     left: [48],     expr: 0.94, artic: 0.64, tip: 'Mib4+Sol5' },
      { dir: 'close', beats: 1,   right: [82, 65],     left: [53],     expr: 0.98, artic: 0.66, tip: 'Fa4+Sib5 (Fm/Bb)' },
      { dir: 'close', beats: 1,   right: [70, 65],     left: [46],     expr: 0.94, artic: 0.64, tip: 'Fa4+Sib4' },

      { dir: 'close', beats: 1,   right: [75, 72],     left: [51],     expr: 0.98, artic: 0.66, tip: 'Do5+Mib5 (Eb)' },
      { dir: 'close', beats: 1,   right: [75, 68],     left: [44],     expr: 0.96, artic: 0.66, tip: 'Lab4+Mib5 (Ab)' },
      { dir: 'close', beats: 1,   right: [71, 74],     left: [43],     expr: 1.00, artic: 0.68, tip: 'Si4+Re5 (G7)' },
      { dir: 'close', beats: 1,   right: [81, 74],     left: [43],     expr: 0.98, artic: 0.68, tip: 'Re5+La5' },

      { dir: 'open',  beats: 1,   right: [72, 84],     left: [48],     expr: 0.98, artic: 0.66, tip: 'Abriendo · Cm' },
      { dir: 'open',  beats: 1,   right: [79, 75],     left: [48],     expr: 0.96, artic: 0.66, tip: 'Mib5+Sol5' },
      { dir: 'open',  beats: 1,   right: [74, 71],     left: [55],     expr: 0.98, artic: 0.66, tip: 'Si4+Re5 (G)' },
      { dir: 'open',  beats: 1,   right: [71, 74],     left: [55],     expr: 0.96, artic: 0.66, tip: 'G' },

      { dir: 'open',  beats: 1,   right: [75, 70],     left: [51],     expr: 0.98, artic: 0.66, tip: 'Sib4+Mib5 (Eb)' },
      { dir: 'open',  beats: 1,   right: [77, 72],     left: [53],     expr: 0.98, artic: 0.66, tip: 'Do5+Fa5 (F)' },
      { dir: 'open',  beats: 1,   right: [73, 80],     left: [49],     expr: 1.00, artic: 0.68, tip: 'Do#5+Lab5 (Db)' },
      { dir: 'open',  beats: 1,   right: [79, 80],     left: [43],     expr: 1.00, artic: 0.72, tip: 'Sol5+Lab5 (G7b9)' },

      // Bajada épica del bajo Cm -> Bb -> Ab -> G7 (Bars 37–45)
      { dir: 'close', beats: 1,   right: [72, 84],     left: [48],     expr: 1.00, artic: 0.74, tip: 'Cerrando (Bajada Cm→Bb→Ab→G7) · Do5+Do6' },
      { dir: 'close', beats: 1,   right: [79, 84],     left: [48],     expr: 0.98, artic: 0.74, tip: 'Sol5+Do6' },
      { dir: 'close', beats: 1,   right: [82, 74],     left: [46],     expr: 1.00, artic: 0.74, tip: 'Re5+Sib5 (Bb)' },
      { dir: 'close', beats: 1,   right: [77, 84],     left: [46],     expr: 0.98, artic: 0.74, tip: 'Fa5+Do6' },
      { dir: 'close', beats: 1,   right: [80, 75],     left: [44],     expr: 1.00, artic: 0.74, tip: 'Mib5+Lab5 (Ab)' },
      { dir: 'close', beats: 1,   right: [79, 84],     left: [44],     expr: 0.98, artic: 0.74, tip: 'Sol5+Do6' },
      { dir: 'close', beats: 1,   right: [79, 71],     left: [43],     expr: 1.00, artic: 0.76, tip: 'Si4+Sol5 (G7)' },
      { dir: 'close', beats: 1,   right: [83, 74],     left: [43, 55], expr: 1.00, artic: 0.80, tip: '¡Re5+Si5! (G7 → ¡Marcha!)' },

      // ============================================================
      // FASE 3: MARCHA HEROICA DE METALES C MAYOR ↔ Ab ↔ F# (Compases 46–58)
      // ============================================================
      { dir: 'open',  beats: 1,   right: [76, 79],     left: [48, 55], expr: 1.00, artic: 0.78, tip: 'Fase 3 (Marcha C Mayor!) · Mi5+Sol5' },
      { dir: 'open',  beats: 1,   right: [76, 79],     left: [43],     expr: 0.96, artic: 0.76, tip: 'Mi5+Sol5' },
      { dir: 'open',  beats: 1,   right: [76, 75],     left: [43],     expr: 0.98, artic: 0.74, tip: 'Mi5→Mib5' },
      { dir: 'open',  beats: 1,   right: [71, 67],     left: [43],     expr: 0.94, artic: 0.74, tip: 'Sol4+Si4' },

      { dir: 'open',  beats: 1,   right: [72, 75],     left: [44],     expr: 0.98, artic: 0.78, tip: 'Do5+Mib5 (Ab Mayor)' },
      { dir: 'open',  beats: 1,   right: [68, 75],     left: [51],     expr: 0.96, artic: 0.76, tip: 'Lab4+Mib5' },
      { dir: 'open',  beats: 1,   right: [68, 72],     left: [56],     expr: 0.98, artic: 0.76, tip: 'Lab4+Do5' },
      { dir: 'open',  beats: 1,   right: [71, 68],     left: [51],     expr: 0.96, artic: 0.74, tip: 'Lab4+Si4' },

      { dir: 'close', beats: 1,   right: [72, 84],     left: [48, 55], expr: 1.00, artic: 0.78, tip: 'Cerrando (C Mayor triunfal) · Do5+Do6' },
      { dir: 'close', beats: 1,   right: [76, 84],     left: [55],     expr: 1.00, artic: 0.78, tip: 'Mi5+Do6' },
      { dir: 'close', beats: 1,   right: [79, 71],     left: [43],     expr: 0.98, artic: 0.76, tip: 'Si4+Sol5' },
      { dir: 'close', beats: 1,   right: [71, 67],     left: [43],     expr: 0.94, artic: 0.74, tip: 'Sol4+Si4' },

      { dir: 'close', beats: 1,   right: [70, 78],     left: [42],     expr: 1.00, artic: 0.78, tip: '¡Choque F#! Sib4+Fa#5 + Fa#2' },
      { dir: 'close', beats: 1,   right: [73, 66],     left: [42],     expr: 0.98, artic: 0.76, tip: 'Fa#4+Do#5' },
      { dir: 'close', beats: 1,   right: [73, 78],     left: [49],     expr: 1.00, artic: 0.76, tip: 'Do#5+Fa#5' },
      { dir: 'close', beats: 1,   right: [77, 73],     left: [50],     expr: 1.00, artic: 0.78, tip: 'Do#5+Fa5' },

      { dir: 'open',  beats: 1,   right: [76, 84],     left: [48, 55], expr: 1.00, artic: 0.80, tip: 'Abriendo · ¡Mi5+Do6!' },
      { dir: 'open',  beats: 1,   right: [83, 75],     left: [43],     expr: 1.00, artic: 0.80, tip: 'Mib5+Si5 (G aug)' },
      { dir: 'open',  beats: 1,   right: [78, 74],     left: [50],     expr: 1.00, artic: 0.80, tip: 'Re5+Fa#5 (D)' },
      { dir: 'open',  beats: 2,   right: [76, 79, 84], left: [48, 55], expr: 1.00, swell: 0.84, artic: 0.88, tip: '¡Gran Acorde C Mayor!' },

      // ============================================================
      // FASE 4: TENSIÓN CROMÁTICA OSCURA (Compases 59–78)
      // ============================================================
      { dir: 'close', beats: 1,   right: [79, 72],     left: [48],     expr: 0.96, artic: 0.72, tip: 'Fase 4 (Tensión Oscura) · Do5+Sol5' },
      { dir: 'close', beats: 1,   right: [80, 79],     left: [43],     expr: 0.98, artic: 0.72, tip: 'Sol5+Lab5' },
      { dir: 'close', beats: 1,   right: [78, 80],     left: [44],     expr: 1.00, artic: 0.74, tip: '¡Fa#5+Lab5! (Ab)' },
      { dir: 'close', beats: 1,   right: [82, 75],     left: [51],     expr: 1.00, artic: 0.74, tip: 'Mib5+Sib5 (Eb)' },
      { dir: 'close', beats: 1,   right: [83, 75],     left: [47],     expr: 1.00, artic: 0.74, tip: 'Mib5+Si5 (B)' },
      { dir: 'close', beats: 1,   right: [84, 77],     left: [41, 48], expr: 1.00, artic: 0.74, tip: 'Fa5+Do6 (Fm)' },
      { dir: 'close', beats: 1,   right: [83, 77],     left: [49],     expr: 1.00, artic: 0.74, tip: 'Fa5+Si5 (Db)' },
      { dir: 'close', beats: 1,   right: [83, 76],     left: [40, 47], expr: 1.00, artic: 0.76, tip: 'Mi5+Si5 (E)' },

      // Bajada amenazante C3 -> Bb2 -> Ab3 -> F#3 bajo C6-C#5-Bb5 (Bars 67–74)
      { dir: 'open',  beats: 1,   right: [84, 79],     left: [48],     expr: 1.00, artic: 0.74, tip: 'Abriendo (Bajada Amenazante) · Do6 sobre Do3' },
      { dir: 'open',  beats: 1,   right: [73, 82],     left: [48],     expr: 0.98, artic: 0.74, tip: 'Do#5+Sib5' },
      { dir: 'open',  beats: 1,   right: [84, 72],     left: [46],     expr: 1.00, artic: 0.74, tip: 'Do5+Do6 sobre Sib2' },
      { dir: 'open',  beats: 1,   right: [73, 82],     left: [44],     expr: 1.00, artic: 0.74, tip: 'Do#5+Sib5 sobre Lab2' },
      { dir: 'open',  beats: 1,   right: [84, 72],     left: [42],     expr: 1.00, artic: 0.74, tip: 'Do5+Do6 sobre Fa#2' },
      { dir: 'open',  beats: 1,   right: [77, 84],     left: [41],     expr: 1.00, artic: 0.76, tip: 'Fa5+Do6 sobre Fa2' },
      { dir: 'open',  beats: 1,   right: [77, 82],     left: [51],     expr: 1.00, artic: 0.76, tip: 'Fa5+Sib5 sobre Mib3' },
      { dir: 'open',  beats: 1,   right: [81, 73],     left: [45],     expr: 1.00, artic: 0.78, tip: '¡Do#5+La5! (A Mayor)' },
      { dir: 'open',  beats: 1,   right: [84, 81],     left: [41],     expr: 1.00, artic: 0.78, tip: 'La5+Do6 (F Mayor)' },
      { dir: 'open',  beats: 1,   right: [81, 77],     left: [45],     expr: 1.00, artic: 0.80, tip: 'Fa5+La5 → ¡A la Fuga!' },

      // ============================================================
      // FASE 5: LA ICÓNICA FUGA GÓTICA DESCENDENTE EN Mi MENOR (Compases 79–96)
      // ============================================================
      // Intro B -> G (Bars 79–82)
      { dir: 'close', beats: 1,   right: [83, 75],     left: [47],     expr: 1.00, artic: 0.74, tip: 'Fase 5 (Fuga Gótica!) · Mib5+Si5 (B)' },
      { dir: 'close', beats: 1,   right: [78, 83],     left: [47],     expr: 0.98, artic: 0.74, tip: 'Fa#5+Si5' },
      { dir: 'close', beats: 1,   right: [74, 83],     left: [43],     expr: 1.00, artic: 0.74, tip: 'Re5+Si5 (G)' },
      { dir: 'close', beats: 1,   right: [79, 83],     left: [43],     expr: 0.98, artic: 0.74, tip: 'Sol5+Si5' },

      // ¡LA CORRIDA FAMOSA DE BARROCO/FUGA! B5-C6-A5-B5-G5-A5-F#5-E5 (Bars 83–86)
      { dir: 'open',  beats: 0.5, right: [83],         left: [40],     expr: 1.00, artic: 0.74, tip: '¡Fuga Em! Si5 + Mi2' },
      { dir: 'open',  beats: 0.5, right: [84],         left: [],       expr: 1.00, artic: 0.74, tip: 'Do6' },
      { dir: 'open',  beats: 0.5, right: [81],         left: [52],     expr: 0.98, artic: 0.74, tip: 'La5' },
      { dir: 'open',  beats: 0.5, right: [83],         left: [],       expr: 0.98, artic: 0.74, tip: 'Si5' },
      { dir: 'open',  beats: 0.5, right: [79],         left: [47],     expr: 0.98, artic: 0.74, tip: 'Sol5' },
      { dir: 'open',  beats: 0.5, right: [81],         left: [],       expr: 0.98, artic: 0.74, tip: 'La5' },
      { dir: 'open',  beats: 0.5, right: [78],         left: [54],     expr: 0.98, artic: 0.74, tip: 'Fa#5' },
      { dir: 'open',  beats: 0.5, right: [76],         left: [],       expr: 0.96, artic: 0.74, tip: 'Mi5' },

      // Respuesta una octava abajo: B4-C5-A4-B4-G4-A4-F#4-E4 + golpe Bb!
      { dir: 'close', beats: 0.5, right: [71],         left: [40],     expr: 0.96, artic: 0.74, tip: 'Cerrando (Octava abajo) · Si4' },
      { dir: 'close', beats: 0.5, right: [72],         left: [],       expr: 0.96, artic: 0.74, tip: 'Do5' },
      { dir: 'close', beats: 0.5, right: [69],         left: [52],     expr: 0.94, artic: 0.74, tip: 'La4' },
      { dir: 'close', beats: 0.5, right: [71],         left: [],       expr: 0.94, artic: 0.74, tip: 'Si4' },
      { dir: 'close', beats: 0.5, right: [67],         left: [47],     expr: 0.94, artic: 0.74, tip: 'Sol4' },
      { dir: 'close', beats: 0.5, right: [69],         left: [],       expr: 0.94, artic: 0.74, tip: 'La4' },
      { dir: 'close', beats: 0.5, right: [66],         left: [45],     expr: 0.96, artic: 0.74, tip: 'Fa#4' },
      { dir: 'close', beats: 0.5, right: [64],         left: [],       expr: 0.94, artic: 0.74, tip: 'Mi4' },

      { dir: 'close', beats: 1,   right: [82, 74],     left: [46, 53], expr: 1.00, artic: 0.78, tip: '¡Golpe Bb! Re5+Sib5 + Sib2/Fa3' },
      { dir: 'close', beats: 1,   right: [77, 74],     left: [53],     expr: 0.98, artic: 0.76, tip: 'Re5+Fa5' },

      // Repetición de la fuga + cascada disminuida (Bars 87–96)
      { dir: 'open',  beats: 0.5, right: [83],         left: [40],     expr: 1.00, artic: 0.74, tip: 'Abriendo · ¡Fuga 2da vez! Si5' },
      { dir: 'open',  beats: 0.5, right: [84],         left: [],       expr: 1.00, artic: 0.74, tip: 'Do6' },
      { dir: 'open',  beats: 0.5, right: [81],         left: [52],     expr: 0.98, artic: 0.74, tip: 'La5' },
      { dir: 'open',  beats: 0.5, right: [83],         left: [],       expr: 0.98, artic: 0.74, tip: 'Si5' },
      { dir: 'open',  beats: 0.5, right: [79],         left: [47],     expr: 0.98, artic: 0.74, tip: 'Sol5' },
      { dir: 'open',  beats: 0.5, right: [81],         left: [],       expr: 0.98, artic: 0.74, tip: 'La5' },
      { dir: 'open',  beats: 0.5, right: [78],         left: [54],     expr: 0.98, artic: 0.74, tip: 'Fa#5' },
      { dir: 'open',  beats: 0.5, right: [76],         left: [],       expr: 0.96, artic: 0.74, tip: 'Mi5' },

      { dir: 'open',  beats: 1,   right: [82, 74],     left: [46, 53], expr: 1.00, artic: 0.78, tip: '¡Bb!' },
      { dir: 'open',  beats: 1,   right: [84, 77],     left: [50, 55], expr: 1.00, artic: 0.76, tip: 'Fa5+Do6 (Dm7/G)' },
      { dir: 'close', beats: 0.5, right: [83],         left: [47],     expr: 1.00, artic: 0.74, tip: 'Cerrando (Cascada disminuida) · Si5' },
      { dir: 'close', beats: 0.5, right: [79],         left: [],       expr: 0.98, artic: 0.74, tip: 'Sol5' },
      { dir: 'close', beats: 0.5, right: [76],         left: [41],     expr: 0.98, artic: 0.74, tip: 'Mi5' },
      { dir: 'close', beats: 0.5, right: [70],         left: [43],     expr: 0.98, artic: 0.74, tip: 'Sib4' },
      { dir: 'close', beats: 1,   right: [66, 71],     left: [47],     expr: 1.00, artic: 0.78, tip: 'Fa#4+Si4 (B7)' },
      { dir: 'close', beats: 1,   right: [80, 83],     left: [47, 54], expr: 1.00, artic: 0.80, tip: 'Lab5+Si5 (B7b13)' },

      // ============================================================
      // FASE 6: ESCALADA URGENTE Y BALANCEO SINIESTRO (Compases 97–112)
      // ============================================================
      // Bars 97–104: Cm -> D -> Eb -> F# -> Cm -> A -> G -> F#
      { dir: 'open',  beats: 1,   right: [67, 63],     left: [48],     expr: 0.98, artic: 0.72, tip: 'Fase 6 (Escalada!) · Mib4+Sol4 (Cm)' },
      { dir: 'open',  beats: 1,   right: [69, 66],     left: [50],     expr: 0.98, artic: 0.72, tip: 'Fa#4+La4 (D)' },
      { dir: 'open',  beats: 1,   right: [70, 67],     left: [51],     expr: 1.00, artic: 0.72, tip: 'Sol4+Sib4 (Eb)' },
      { dir: 'open',  beats: 1,   right: [78, 69],     left: [54],     expr: 1.00, artic: 0.74, tip: 'La4+Fa#5 (F#)' },

      { dir: 'close', beats: 1,   right: [72, 84],     left: [48],     expr: 1.00, artic: 0.74, tip: 'Cerrando (Agudo!) · Do5+Do6 (Cm)' },
      { dir: 'close', beats: 1,   right: [81, 69],     left: [45],     expr: 1.00, artic: 0.74, tip: 'La4+La5 (A)' },
      { dir: 'close', beats: 1,   right: [79, 84],     left: [43],     expr: 1.00, artic: 0.74, tip: 'Sol5+Do6 (G)' },
      { dir: 'close', beats: 1,   right: [81, 78],     left: [42],     expr: 1.00, artic: 0.76, tip: 'Fa#5+La5 (F#)' },

      // Bars 105–112: Balanceo siniestro Ab <-> F# y F <-> Eb subiendo hasta C6!
      { dir: 'open',  beats: 1,   right: [72, 63],     left: [44],     expr: 0.96, artic: 0.70, tip: 'Abriendo (Balanceo Siniestro) · Ab' },
      { dir: 'open',  beats: 1,   right: [78, 66],     left: [42],     expr: 0.98, artic: 0.70, tip: 'F#' },
      { dir: 'open',  beats: 1,   right: [69, 65],     left: [41],     expr: 0.96, artic: 0.70, tip: 'F' },
      { dir: 'open',  beats: 1,   right: [75, 66],     left: [51],     expr: 0.98, artic: 0.70, tip: 'Eb' },

      { dir: 'close', beats: 1,   right: [84, 75],     left: [44],     expr: 1.00, artic: 0.74, tip: 'Cerrando · ¡Mib5+Do6! (Ab)' },
      { dir: 'close', beats: 1,   right: [78, 81],     left: [42],     expr: 1.00, artic: 0.74, tip: 'Fa#5+La5 (F#)' },
      { dir: 'close', beats: 1,   right: [81, 83],     left: [41],     expr: 1.00, artic: 0.76, tip: 'La5→Si5 (F)' },
      { dir: 'close', beats: 1,   right: [84, 75],     left: [51],     expr: 1.00, artic: 0.78, tip: '¡Mib5+Do6! → ¡Gran Fanfarria!' },

      // ============================================================
      // FASE 7: GRAN FANFARRIA ORQUESTAL Cm/C ↔ Ab (Compases 113–120)
      // ============================================================
      { dir: 'open',  beats: 0.5, right: [72],         left: [48],     expr: 0.98, artic: 0.76, tip: 'Fase 7 (Gran Fanfarria!) · Do5' },
      { dir: 'open',  beats: 0.5, right: [75],         left: [],       expr: 0.98, artic: 0.76, tip: 'Mib5' },
      { dir: 'open',  beats: 0.5, right: [79],         left: [55],     expr: 1.00, artic: 0.76, tip: 'Sol5' },
      { dir: 'open',  beats: 0.5, right: [82],         left: [],       expr: 1.00, artic: 0.76, tip: 'Sib5' },
      { dir: 'open',  beats: 1,   right: [79, 72],     left: [48, 55], expr: 1.00, artic: 0.80, tip: 'Do5+Sol5 (Cm)' },
      { dir: 'open',  beats: 1,   right: [80, 84],     left: [44],     expr: 1.00, artic: 0.80, tip: 'Lab5+Do6 (Ab)' },
      { dir: 'open',  beats: 1,   right: [75, 82],     left: [51],     expr: 1.00, artic: 0.80, tip: 'Mib5+Sib5' },
      { dir: 'open',  beats: 1,   right: [84, 75],     left: [44, 51], expr: 1.00, artic: 0.82, tip: 'Mib5+Do6' },

      { dir: 'close', beats: 1,   right: [79, 64],     left: [48, 55], expr: 1.00, artic: 0.78, tip: 'Cerrando · ¡C Mayor!' },
      { dir: 'close', beats: 1,   right: [79, 72],     left: [55],     expr: 1.00, artic: 0.78, tip: 'Do5+Sol5' },
      { dir: 'close', beats: 0.5, right: [68],         left: [44],     expr: 0.96, artic: 0.76, tip: 'Lab4 (Ab)' },
      { dir: 'close', beats: 0.5, right: [72],         left: [],       expr: 0.98, artic: 0.76, tip: 'Do5' },
      { dir: 'close', beats: 0.5, right: [75],         left: [56],     expr: 1.00, artic: 0.76, tip: 'Mib5' },
      { dir: 'close', beats: 0.5, right: [77],         left: [],       expr: 1.00, artic: 0.76, tip: 'Fa5' },
      { dir: 'close', beats: 1,   right: [80, 72],     left: [44, 56], expr: 1.00, artic: 0.84, tip: '¡Do5+Lab5! → ¡CAMBIO A RE MENOR!' },

      // ============================================================
      // FASE 8: ¡CLÍMAX FINAL EN RE MENOR! (Compases 121–134)
      // ============================================================
      // Bars 121–122: Dm (A5-F5-E5-D5-A5-Bb5-A5 / D5-F5-E5-D5-A5-C6)
      { dir: 'open',  beats: 0.5, right: [81],         left: [50],     expr: 1.00, artic: 0.78, tip: '¡FASE FINAL EN Re MENOR! La5 + Re3' },
      { dir: 'open',  beats: 1,   right: [77],         left: [45],     expr: 1.00, artic: 0.78, tip: 'Fa5' },
      { dir: 'open',  beats: 0.5, right: [76],         left: [],       expr: 0.98, artic: 0.76, tip: 'Mi5' },
      { dir: 'open',  beats: 0.5, right: [74],         left: [50],     expr: 1.00, artic: 0.78, tip: 'Re5' },
      { dir: 'open',  beats: 0.5, right: [81],         left: [],       expr: 1.00, artic: 0.78, tip: 'La5' },
      { dir: 'open',  beats: 0.5, right: [82],         left: [45],     expr: 1.00, artic: 0.78, tip: 'Sib5' },
      { dir: 'open',  beats: 0.5, right: [81],         left: [],       expr: 0.98, artic: 0.78, tip: 'La5' },

      { dir: 'open',  beats: 0.5, right: [74],         left: [50],     expr: 1.00, artic: 0.78, tip: 'Re5' },
      { dir: 'open',  beats: 1,   right: [77],         left: [52],     expr: 1.00, artic: 0.78, tip: 'Fa5' },
      { dir: 'open',  beats: 0.5, right: [76],         left: [],       expr: 0.98, artic: 0.76, tip: 'Mi5' },
      { dir: 'open',  beats: 0.5, right: [74],         left: [50],     expr: 1.00, artic: 0.78, tip: 'Re5' },
      { dir: 'open',  beats: 0.5, right: [81],         left: [],       expr: 1.00, artic: 0.78, tip: 'La5' },
      { dir: 'open',  beats: 1,   right: [84, 76],     left: [48],     expr: 1.00, artic: 0.80, tip: '¡Mi5+Do6!' },

      // Bars 123–124: F Mayor glorioso (F5-A5-G5-F5-C6)
      { dir: 'close', beats: 0.5, right: [77],         left: [53],     expr: 1.00, artic: 0.78, tip: 'Cerrando (F Mayor!) · Fa5 + Fa3' },
      { dir: 'close', beats: 1,   right: [81],         left: [48],     expr: 1.00, artic: 0.78, tip: 'La5' },
      { dir: 'close', beats: 0.5, right: [79],         left: [],       expr: 0.98, artic: 0.76, tip: 'Sol5' },
      { dir: 'close', beats: 0.5, right: [77],         left: [53],     expr: 1.00, artic: 0.78, tip: 'Fa5' },
      { dir: 'close', beats: 1.5, right: [84, 81],     left: [48],     expr: 1.00, artic: 0.82, tip: '¡La5+Do6!' },

      { dir: 'close', beats: 0.5, right: [77],         left: [53],     expr: 1.00, artic: 0.78, tip: 'Fa5' },
      { dir: 'close', beats: 1,   right: [81],         left: [48],     expr: 1.00, artic: 0.78, tip: 'La5' },
      { dir: 'close', beats: 0.5, right: [79],         left: [],       expr: 0.98, artic: 0.76, tip: 'Sol5' },
      { dir: 'close', beats: 0.5, right: [77],         left: [53],     expr: 1.00, artic: 0.78, tip: 'Fa5' },
      { dir: 'close', beats: 1.5, right: [81, 77],     left: [48],     expr: 1.00, artic: 0.82, tip: 'Fa5+La5' },

      // Bars 125–128: Gm -> Dm -> Eb -> A -> Bb -> Dm -> E -> A (cascada épica!)
      { dir: 'open',  beats: 0.5, right: [79],         left: [55],     expr: 1.00, artic: 0.76, tip: 'Abriendo (Cascada Final!) · Sol5 (Gm)' },
      { dir: 'open',  beats: 1,   right: [82],         left: [50],     expr: 1.00, artic: 0.76, tip: 'Sib5' },
      { dir: 'open',  beats: 0.5, right: [84],         left: [],       expr: 1.00, artic: 0.76, tip: 'Do6' },
      { dir: 'open',  beats: 0.5, right: [74],         left: [50],     expr: 0.98, artic: 0.76, tip: 'Re5 (Dm)' },
      { dir: 'open',  beats: 0.5, right: [76],         left: [],       expr: 0.98, artic: 0.76, tip: 'Mi5' },
      { dir: 'open',  beats: 0.5, right: [77],         left: [45],     expr: 1.00, artic: 0.76, tip: 'Fa5' },
      { dir: 'open',  beats: 0.5, right: [76],         left: [],       expr: 0.98, artic: 0.76, tip: 'Mi5' },

      { dir: 'open',  beats: 0.5, right: [75],         left: [51],     expr: 1.00, artic: 0.76, tip: 'Mib5 (Eb)' },
      { dir: 'open',  beats: 0.5, right: [74],         left: [],       expr: 0.98, artic: 0.76, tip: 'Re5' },
      { dir: 'open',  beats: 0.5, right: [84],         left: [46],     expr: 1.00, artic: 0.76, tip: 'Do6' },
      { dir: 'open',  beats: 0.5, right: [82],         left: [],       expr: 1.00, artic: 0.76, tip: 'Sib5' },
      { dir: 'open',  beats: 0.5, right: [81],         left: [45],     expr: 1.00, artic: 0.76, tip: 'La5 (A)' },
      { dir: 'open',  beats: 0.5, right: [83],         left: [],       expr: 1.00, artic: 0.76, tip: 'Si5' },
      { dir: 'open',  beats: 0.5, right: [73],         left: [52],     expr: 1.00, artic: 0.76, tip: 'Do#5' },
      { dir: 'open',  beats: 0.5, right: [76],         left: [],       expr: 1.00, artic: 0.76, tip: 'Mi5' },

      { dir: 'close', beats: 0.5, right: [82],         left: [53],     expr: 1.00, artic: 0.76, tip: 'Cerrando · Sib5 (Bb/F)' },
      { dir: 'close', beats: 1,   right: [84],         left: [53],     expr: 1.00, artic: 0.76, tip: 'Do6' },
      { dir: 'close', beats: 0.5, right: [82],         left: [],       expr: 0.98, artic: 0.76, tip: 'Sib5' },
      { dir: 'close', beats: 0.5, right: [79],         left: [50],     expr: 0.98, artic: 0.76, tip: 'Sol5 (Dm)' },
      { dir: 'close', beats: 0.5, right: [81],         left: [],       expr: 1.00, artic: 0.76, tip: 'La5' },
      { dir: 'close', beats: 0.5, right: [82],         left: [50],     expr: 1.00, artic: 0.76, tip: 'Sib5' },
      { dir: 'close', beats: 0.5, right: [74],         left: [],       expr: 0.98, artic: 0.76, tip: 'Re5' },

      { dir: 'close', beats: 0.5, right: [76],         left: [52],     expr: 1.00, artic: 0.78, tip: 'Mi5 (E→A)' },
      { dir: 'close', beats: 1,   right: [81],         left: [52],     expr: 1.00, artic: 0.78, tip: 'La5' },
      { dir: 'close', beats: 1,   right: [73, 76],     left: [45, 52], expr: 1.00, artic: 0.80, tip: 'Do#5+Mi5 (A)' },
      { dir: 'close', beats: 0.5, right: [77],         left: [],       expr: 1.00, artic: 0.78, tip: 'Fa5' },
      { dir: 'close', beats: 1,   right: [76, 80],     left: [52],     expr: 1.00, artic: 0.80, tip: 'Mi5+Lab5 (E7)' },

      // Bars 133–134: Gran Cadencia Final Ab -> G7 lanzando directo al Compás 1 (Loop perfecto!)
      { dir: 'open',  beats: 1,   right: [68, 72],     left: [44, 51], expr: 1.00, artic: 0.82, tip: 'Abriendo (Gran Cadencia!) · Lab4+Do5 (Ab)' },
      { dir: 'open',  beats: 1,   right: [72, 75],     left: [44, 51], expr: 1.00, artic: 0.82, tip: 'Do5+Mib5' },
      { dir: 'open',  beats: 1,   right: [75, 76],     left: [51],     expr: 1.00, artic: 0.82, tip: 'Mib5→Mi5' },
      { dir: 'open',  beats: 1,   right: [75, 80],     left: [44, 51], expr: 1.00, artic: 0.84, tip: 'Mib5+Lab5' },

      { dir: 'close', beats: 1,   right: [74, 79],     left: [43, 50], expr: 1.00, artic: 0.82, tip: 'Cerrando (¡G7 Final!) · Re5+Sol5' },
      { dir: 'close', beats: 1,   right: [79, 83],     left: [43, 50], expr: 1.00, artic: 0.84, tip: '¡Sol5+Si5!' },
      { dir: 'close', beats: 1,   right: [78, 79],     left: [43],     expr: 1.00, artic: 0.84, tip: 'Fa#5→Sol5' },
      { dir: 'close', beats: 1.5, right: [74, 79, 83], left: [43, 50], expr: 1.00, swell: 0.80, artic: 0.90, tip: '¡G7 ÉPICO! (Vuelve al Compás 1 en Loop)' },
    ],
  },

  // ============================================================
  // JEFES FINALES ICÓNICOS PARA BANDONEÓN DOBLE A
  // ============================================================
  pokemon_champion: {
    title: '15. Pokémon · Champion Red / Lance (World Champion)',
    subtitle: 'Junichi Masuda · Ostinato frenético de Campeón Mundial en Mi menor (Loop)',
    bpm: 154,
    timeSig: '4/4',
    steps: [
      // Intro ostinato clásico del Campeón (Em -> D -> C -> B7)
      { dir: 'open',  beats: 0.5, right: [64],         left: [40, 52], expr: 0.94, artic: 0.72, tip: 'Intro Campeón · Mi4 + Mi2/Mi3' },
      { dir: 'open',  beats: 0.5, right: [71],         left: [],       expr: 0.92, artic: 0.72, tip: 'Si4' },
      { dir: 'open',  beats: 0.5, right: [64],         left: [40],     expr: 0.94, artic: 0.72, tip: 'Mi4' },
      { dir: 'open',  beats: 0.5, right: [72],         left: [],       expr: 0.96, artic: 0.72, tip: 'Do5' },
      { dir: 'open',  beats: 0.5, right: [64],         left: [40],     expr: 0.94, artic: 0.72, tip: 'Mi4' },
      { dir: 'open',  beats: 0.5, right: [71],         left: [],       expr: 0.92, artic: 0.72, tip: 'Si4' },
      { dir: 'open',  beats: 0.5, right: [69],         left: [47],     expr: 0.94, artic: 0.72, tip: 'La4' },
      { dir: 'open',  beats: 0.5, right: [67],         left: [],       expr: 0.92, artic: 0.72, tip: 'Sol4' },

      // Melodía principal de batalla contra Red / Lance
      { dir: 'close', beats: 1.5, right: [76, 64],     left: [40, 52], expr: 1.00, artic: 0.88, tip: 'Cerrando · ¡Octava Mi4+Mi5! (Tema principal)' },
      { dir: 'close', beats: 0.5, right: [74],         left: [],       expr: 0.92, artic: 0.82, tip: 'Re5' },
      { dir: 'close', beats: 1,   right: [76],         left: [55],     expr: 0.96, artic: 0.85, tip: 'Mi5' },
      { dir: 'close', beats: 1,   right: [79],         left: [43, 55], expr: 0.98, artic: 0.88, tip: 'Sol5 sobre Sol mayor' },

      { dir: 'open',  beats: 1.5, right: [78],         left: [50, 57], expr: 0.98, artic: 0.88, tip: 'Abriendo · Fa#5 sobre Re mayor' },
      { dir: 'open',  beats: 0.5, right: [76],         left: [],       expr: 0.92, artic: 0.82, tip: 'Mi5' },
      { dir: 'open',  beats: 1,   right: [74],         left: [54],     expr: 0.94, artic: 0.85, tip: 'Re5' },
      { dir: 'open',  beats: 1,   right: [71],         left: [47, 59], expr: 0.96, artic: 0.88, tip: 'Si4 sobre B' },

      // Subida épica (C -> D -> Em)
      { dir: 'close', beats: 0.5, right: [72],         left: [48, 55], expr: 0.94, artic: 0.80, tip: 'Cerrando · Do5 sobre C' },
      { dir: 'close', beats: 0.5, right: [74],         left: [],       expr: 0.96, artic: 0.80, tip: 'Re5' },
      { dir: 'close', beats: 1,   right: [76],         left: [52],     expr: 0.98, artic: 0.84, tip: 'Mi5' },
      { dir: 'close', beats: 0.5, right: [74],         left: [50, 57], expr: 0.96, artic: 0.80, tip: 'Re5 sobre D' },
      { dir: 'close', beats: 0.5, right: [76],         left: [],       expr: 0.98, artic: 0.80, tip: 'Mi5' },
      { dir: 'close', beats: 1,   right: [78],         left: [54],     expr: 1.00, artic: 0.84, tip: 'Fa#5' },

      { dir: 'open',  beats: 1,   right: [79, 67],     left: [40, 52], expr: 1.00, artic: 0.85, tip: 'Abriendo · ¡Sol5+Sol4 sobre Em!' },
      { dir: 'open',  beats: 1,   right: [78, 66],     left: [47, 54], expr: 0.98, artic: 0.85, tip: 'Fa#5+Fa#4 (B7)' },
      { dir: 'close', beats: 1,   right: [75, 71],     left: [47, 54], expr: 1.00, artic: 0.78, tip: 'Cerrando · Si4+Mib5 (B7 staccato)' },
      { dir: 'close', beats: 1,   right: [76, 64],     left: [40, 52], expr: 1.00, artic: 0.86, tip: '¡Mi4+Mi5! (Cierra el loop del Campeón)' },
    ],
  },

  pokemon_cynthia: {
    title: 'Pokémon Diamond, Pearl & Platinum - Champion Cynthia Battle Music (HQ)',
    subtitle: 'Go Ichinose · Completa (66 compases · 187 BPM) de youtu.be/rXefFHRgyE0 · Intro Mib2 + Tema Abm/F#/E + Puente Cromático (Loop)',
    bpm: 187,
    timeSig: '4/4',
    steps: [
      // ============================================================
      // INTRO TERRORÍFICO DE BAJO Mib2 + STABS DISONANTES (Bars 1–12)
      // ============================================================
      { dir: 'open',  beats: 1,   right: [68],         left: [39],     expr: 0.94, artic: 0.68, tip: 'Intro Cynthia · Bajo Mib2 + Lab4' },
      { dir: 'open',  beats: 1,   right: [81, 68],     left: [56],     expr: 1.00, artic: 0.68, tip: '¡Choque Lab4+La5!' },
      { dir: 'open',  beats: 1,   right: [68, 81],     left: [39],     expr: 0.98, artic: 0.68, tip: 'Mib2 + Lab4/La5' },
      { dir: 'open',  beats: 1,   right: [68],         left: [39],     expr: 0.94, artic: 0.68, tip: 'Lab4' },

      { dir: 'open',  beats: 0.5, right: [71],         left: [39],     expr: 0.96, artic: 0.70, tip: 'Barrido cromático · Si4' },
      { dir: 'open',  beats: 0.5, right: [72],         left: [],       expr: 0.98, artic: 0.70, tip: 'Do5' },
      { dir: 'open',  beats: 0.5, right: [75],         left: [39],     expr: 1.00, artic: 0.70, tip: 'Mib5' },
      { dir: 'open',  beats: 1,   right: [81],         left: [56],     expr: 1.00, artic: 0.72, tip: '¡La5!' },
      { dir: 'open',  beats: 0.5, right: [73, 81],     left: [39],     expr: 1.00, artic: 0.72, tip: 'Do#5+La5' },
      { dir: 'open',  beats: 1,   right: [76, 80],     left: [39],     expr: 1.00, artic: 0.74, tip: 'Mi5+Lab5' },

      // Ostinato implacable sobre Mib2 subiendo tensión (Bars 4–12)
      { dir: 'open',  beats: 1,   right: [63],         left: [39],     expr: 0.92, artic: 0.66, tip: 'Ostinato Mib2 · Mib4' },
      { dir: 'open',  beats: 1,   right: [80, 63],     left: [39],     expr: 0.98, artic: 0.66, tip: '¡Stab Lab5!' },
      { dir: 'open',  beats: 1,   right: [63],         left: [39],     expr: 0.92, artic: 0.66, tip: 'Mib4' },
      { dir: 'open',  beats: 1,   right: [65],         left: [39],     expr: 0.94, artic: 0.66, tip: 'Fa4' },
      { dir: 'open',  beats: 1,   right: [63],         left: [39],     expr: 0.92, artic: 0.66, tip: 'Mib4' },
      { dir: 'open',  beats: 1,   right: [78, 63],     left: [39],     expr: 0.98, artic: 0.68, tip: '¡Stab Fa#5!' },
      { dir: 'open',  beats: 1,   right: [80, 75],     left: [39],     expr: 1.00, artic: 0.70, tip: 'Mib5+Lab5' },
      { dir: 'open',  beats: 0.5, right: [80],         left: [39],     expr: 1.00, artic: 0.70, tip: 'Lab5' },
      { dir: 'open',  beats: 0.5, right: [81],         left: [],       expr: 1.00, artic: 0.70, tip: 'La5' },
      { dir: 'open',  beats: 0.5, right: [80],         left: [39],     expr: 1.00, artic: 0.70, tip: 'Lab5' },
      { dir: 'open',  beats: 0.5, right: [79],         left: [],       expr: 0.98, artic: 0.70, tip: 'Sol5' },
      { dir: 'open',  beats: 0.5, right: [81],         left: [39],     expr: 1.00, artic: 0.72, tip: 'La5' },
      { dir: 'open',  beats: 0.5, right: [80],         left: [],       expr: 1.00, artic: 0.74, tip: 'Lab5 → ¡ESTALLIDO CYNTHIA!' },

      // ============================================================
      // SECCIÓN A: TEMA LEGENDARIO DE CYNTHIA (Bars 13–27 · F#→E→B→F#→Abm)
      // ============================================================
      // Vuelta 1 (Bars 13–20)
      { dir: 'close', beats: 1,   right: [78, 73],     left: [49, 42], expr: 1.00, artic: 0.78, tip: '¡TEMA CYNTHIA! · Do#5+Fa#5 (F#)' },
      { dir: 'close', beats: 0.5, right: [77],         left: [49],     expr: 0.96, artic: 0.72, tip: 'Fa5' },
      { dir: 'close', beats: 0.5, right: [78],         left: [],       expr: 0.98, artic: 0.72, tip: 'Fa#5' },
      { dir: 'close', beats: 1,   right: [78, 66],     left: [42, 49], expr: 1.00, artic: 0.78, tip: 'Fa#4+Fa#5' },
      { dir: 'close', beats: 0.5, right: [77],         left: [47],     expr: 0.96, artic: 0.72, tip: 'Fa5' },
      { dir: 'close', beats: 0.5, right: [78],         left: [49],     expr: 0.98, artic: 0.74, tip: 'Fa#5' },

      { dir: 'close', beats: 1,   right: [78, 76],     left: [40, 47], expr: 1.00, artic: 0.76, tip: 'Fa#5→Mi5 (E)' },
      { dir: 'close', beats: 1,   right: [76, 64],     left: [40, 47], expr: 0.98, artic: 0.78, tip: 'Mi4+Mi5' },
      // ¡LA ESCALADA CROMÁTICA ICÓNICA 1! Ab5-A5-Ab5-A5-Bb5-B5
      { dir: 'open',  beats: 0.5, right: [80],         left: [40],     expr: 0.98, artic: 0.74, tip: 'Abriendo (Escalada Cynthia!) · Lab5' },
      { dir: 'open',  beats: 0.5, right: [81],         left: [],       expr: 0.98, artic: 0.74, tip: 'La5' },
      { dir: 'open',  beats: 0.5, right: [80],         left: [40],     expr: 1.00, artic: 0.74, tip: 'Lab5' },
      { dir: 'open',  beats: 0.5, right: [81],         left: [],       expr: 1.00, artic: 0.74, tip: 'La5' },
      { dir: 'open',  beats: 0.5, right: [82],         left: [47],     expr: 1.00, artic: 0.74, tip: 'Sib5' },
      { dir: 'open',  beats: 0.5, right: [83],         left: [],       expr: 1.00, artic: 0.76, tip: '¡Si5!' },

      { dir: 'open',  beats: 1.5, right: [83, 71],     left: [47, 54], expr: 1.00, artic: 0.84, tip: '¡Octava Si4+Si5! (B)' },
      { dir: 'open',  beats: 2,   right: [78, 73],     left: [49, 54], expr: 1.00, artic: 0.84, tip: 'Do#5+Fa#5 (F#)' },
      // ¡LA ESCALADA CROMÁTICA ICÓNICA 2! Bb5-B5-Bb5-B5-C6-C#5+Lab5
      { dir: 'close', beats: 0.5, right: [82],         left: [42],     expr: 1.00, artic: 0.74, tip: 'Cerrando (Escalada 2!) · Sib5' },
      { dir: 'close', beats: 0.5, right: [83],         left: [],       expr: 1.00, artic: 0.74, tip: 'Si5' },
      { dir: 'close', beats: 0.5, right: [82],         left: [46],     expr: 1.00, artic: 0.74, tip: 'Sib5' },
      { dir: 'close', beats: 0.5, right: [83],         left: [],       expr: 1.00, artic: 0.74, tip: 'Si5' },
      { dir: 'close', beats: 0.5, right: [84],         left: [54],     expr: 1.00, artic: 0.76, tip: '¡Do6!' },
      { dir: 'close', beats: 1.5, right: [73, 80],     left: [46, 54], expr: 1.00, artic: 0.84, tip: '¡Do#5+Lab5! (Cumbre)' },
      { dir: 'close', beats: 1.5, right: [80, 75],     left: [44, 51], expr: 1.00, artic: 0.84, tip: 'Mib5+Lab5 (Abm)' },
      { dir: 'close', beats: 1,   right: [75, 68],     left: [44, 56], expr: 0.96, artic: 0.80, tip: 'Lab4+Mib5' },

      // Vuelta 2 de Sección A (Bars 21–27, aún más intensa!)
      { dir: 'open',  beats: 1,   right: [80, 77],     left: [44, 49], expr: 1.00, artic: 0.78, tip: 'Abriendo (Vuelta 2!) · Fa5+Lab5' },
      { dir: 'open',  beats: 1,   right: [78, 73],     left: [42, 49], expr: 1.00, artic: 0.78, tip: 'Do#5+Fa#5 (F#)' },
      { dir: 'open',  beats: 1,   right: [77, 73],     left: [42, 49], expr: 0.98, artic: 0.76, tip: 'Do#5+Fa5' },
      { dir: 'open',  beats: 1,   right: [78, 73],     left: [42],     expr: 1.00, artic: 0.78, tip: 'Do#5+Fa#5' },
      { dir: 'open',  beats: 1,   right: [78, 76],     left: [40, 47], expr: 1.00, artic: 0.76, tip: 'Fa#5→Mi5 (E)' },
      { dir: 'open',  beats: 1,   right: [76, 64],     left: [40],     expr: 0.98, artic: 0.78, tip: 'Mi4+Mi5' },

      { dir: 'close', beats: 0.5, right: [80],         left: [40],     expr: 0.98, artic: 0.74, tip: 'Cerrando · Lab5' },
      { dir: 'close', beats: 0.5, right: [81],         left: [],       expr: 0.98, artic: 0.74, tip: 'La5' },
      { dir: 'close', beats: 0.5, right: [80],         left: [47],     expr: 1.00, artic: 0.74, tip: 'Lab5' },
      { dir: 'close', beats: 0.5, right: [81],         left: [],       expr: 1.00, artic: 0.74, tip: 'La5' },
      { dir: 'close', beats: 0.5, right: [82],         left: [47],     expr: 1.00, artic: 0.74, tip: 'Sib5' },
      { dir: 'close', beats: 0.5, right: [83],         left: [],       expr: 1.00, artic: 0.76, tip: 'Si5' },
      { dir: 'close', beats: 1.5, right: [83, 71],     left: [47, 54], expr: 1.00, artic: 0.84, tip: '¡Si4+Si5!' },
      { dir: 'close', beats: 1.5, right: [78, 73],     left: [42, 49], expr: 1.00, artic: 0.84, tip: 'Do#5+Fa#5' },

      { dir: 'open',  beats: 0.5, right: [70],         left: [42],     expr: 0.98, artic: 0.74, tip: 'Abriendo · Sib4' },
      { dir: 'open',  beats: 0.5, right: [71],         left: [],       expr: 0.98, artic: 0.74, tip: 'Si4' },
      { dir: 'open',  beats: 0.5, right: [70],         left: [49],     expr: 0.98, artic: 0.74, tip: 'Sib4' },
      { dir: 'open',  beats: 0.5, right: [71],         left: [],       expr: 0.98, artic: 0.74, tip: 'Si4' },
      { dir: 'open',  beats: 0.5, right: [72],         left: [49],     expr: 1.00, artic: 0.74, tip: 'Do5' },
      { dir: 'open',  beats: 0.5, right: [73],         left: [],       expr: 1.00, artic: 0.76, tip: 'Do#5' },
      { dir: 'open',  beats: 1,   right: [82, 73],     left: [49, 42], expr: 1.00, artic: 0.80, tip: 'Do#5+Sib5' },
      { dir: 'open',  beats: 1.5, right: [80, 75],     left: [44, 56], expr: 1.00, artic: 0.84, tip: '¡Mib5+Lab5! (Ab)' },

      // ============================================================
      // SECCIÓN B: CONTRAPUNTO VELOZ EN Lab / Fa# / Fa (Bars 28–38)
      // ============================================================
      // Bars 28–31: Corrida brillante Ab -> C5 -> C#5 -> D5 -> Eb5 -> Ab5 -> C6!
      { dir: 'close', beats: 0.5, right: [68],         left: [44],     expr: 0.96, artic: 0.74, tip: 'Fase B (Contrapunto Ab!) · Lab4' },
      { dir: 'close', beats: 0.5, right: [72],         left: [],       expr: 0.98, artic: 0.74, tip: 'Do5' },
      { dir: 'close', beats: 0.5, right: [73],         left: [44],     expr: 0.98, artic: 0.74, tip: 'Do#5' },
      { dir: 'close', beats: 0.5, right: [80],         left: [],       expr: 1.00, artic: 0.74, tip: 'Lab5' },
      { dir: 'close', beats: 0.5, right: [73],         left: [51],     expr: 0.98, artic: 0.74, tip: 'Do#5' },
      { dir: 'close', beats: 0.5, right: [74],         left: [],       expr: 0.98, artic: 0.74, tip: 'Re5' },
      { dir: 'close', beats: 0.5, right: [75],         left: [51],     expr: 1.00, artic: 0.74, tip: 'Mib5' },
      { dir: 'close', beats: 0.5, right: [80],         left: [],       expr: 1.00, artic: 0.76, tip: 'Lab5' },
      { dir: 'close', beats: 1,   right: [84, 75],     left: [44, 56], expr: 1.00, artic: 0.80, tip: '¡Mib5+Do6!' },
      { dir: 'close', beats: 1,   right: [72, 75],     left: [44],     expr: 0.98, artic: 0.78, tip: 'Do5+Mib5' },

      // Bars 32–38: Golpes heroicos F# -> F -> Ab (x2)
      { dir: 'open',  beats: 0.5, right: [78],         left: [42],     expr: 1.00, artic: 0.76, tip: 'Abriendo (F#→F→Ab) · Fa#5 + Fa#2' },
      { dir: 'open',  beats: 0.5, right: [73],         left: [],       expr: 0.98, artic: 0.74, tip: 'Do#5' },
      { dir: 'open',  beats: 0.5, right: [78],         left: [42],     expr: 1.00, artic: 0.76, tip: 'Fa#5' },
      { dir: 'open',  beats: 0.5, right: [80],         left: [],       expr: 1.00, artic: 0.76, tip: 'Lab5' },
      { dir: 'open',  beats: 1,   right: [77, 80],     left: [41, 49], expr: 1.00, artic: 0.78, tip: 'Fa5+Lab5 (F)' },
      { dir: 'open',  beats: 1,   right: [73, 77],     left: [41],     expr: 0.98, artic: 0.78, tip: 'Do#5+Fa5' },
      { dir: 'open',  beats: 1,   right: [80, 77],     left: [41],     expr: 1.00, artic: 0.80, tip: 'Fa5+Lab5' },
      { dir: 'open',  beats: 1,   right: [80, 68],     left: [44],     expr: 1.00, artic: 0.80, tip: 'Lab4+Lab5 (Ab)' },
      { dir: 'open',  beats: 1,   right: [82, 80],     left: [44],     expr: 1.00, artic: 0.82, tip: 'Lab5→Sib5' },

      { dir: 'close', beats: 0.5, right: [78],         left: [42],     expr: 1.00, artic: 0.76, tip: 'Cerrando · Fa#5' },
      { dir: 'close', beats: 0.5, right: [73],         left: [],       expr: 0.98, artic: 0.74, tip: 'Do#5' },
      { dir: 'close', beats: 0.5, right: [78],         left: [42],     expr: 1.00, artic: 0.76, tip: 'Fa#5' },
      { dir: 'close', beats: 0.5, right: [80],         left: [],       expr: 1.00, artic: 0.76, tip: 'Lab5' },
      { dir: 'close', beats: 1,   right: [77, 80],     left: [41, 49], expr: 1.00, artic: 0.78, tip: 'Fa5+Lab5' },
      { dir: 'close', beats: 1,   right: [77, 73],     left: [41],     expr: 1.00, artic: 0.80, tip: 'Do#5+Fa5' },
      { dir: 'close', beats: 1,   right: [80, 78],     left: [44, 47], expr: 1.00, artic: 0.82, tip: '¡Fa#5+Lab5! → ¡Al Puente Frenético!' },

      // ============================================================
      // SECCIÓN C: PUENTE FRENÉTICO SINCOPADO DE CYNTHIA (Bars 39–60)
      // ============================================================
      // Motivo 1: B4-C5-B4-C#5-F5-D5 / B4-C5-Bb4-C5-B4-F#5-F5-D5 (Bars 39–42)
      { dir: 'open',  beats: 0.5, right: [71],         left: [47],     expr: 0.98, artic: 0.72, tip: 'Puente Frenético · Si4 + Si2' },
      { dir: 'open',  beats: 0.5, right: [72],         left: [],       expr: 0.98, artic: 0.72, tip: 'Do5' },
      { dir: 'open',  beats: 0.5, right: [71],         left: [42],     expr: 0.98, artic: 0.72, tip: 'Si4 + Fa#2' },
      { dir: 'open',  beats: 0.5, right: [73],         left: [],       expr: 1.00, artic: 0.72, tip: 'Do#5' },
      { dir: 'open',  beats: 0.5, right: [77],         left: [38],     expr: 1.00, artic: 0.74, tip: 'Fa5 + Re2' },
      { dir: 'open',  beats: 0.5, right: [74],         left: [],       expr: 0.98, artic: 0.74, tip: 'Re5' },

      { dir: 'open',  beats: 0.5, right: [71],         left: [48],     expr: 0.98, artic: 0.72, tip: 'Si4 + Do3' },
      { dir: 'open',  beats: 0.5, right: [72],         left: [],       expr: 0.98, artic: 0.72, tip: 'Do5' },
      { dir: 'open',  beats: 0.5, right: [70],         left: [48],     expr: 0.98, artic: 0.72, tip: 'Sib4' },
      { dir: 'open',  beats: 0.5, right: [72],         left: [],       expr: 0.98, artic: 0.72, tip: 'Do5' },
      { dir: 'open',  beats: 0.5, right: [71],         left: [42],     expr: 1.00, artic: 0.72, tip: 'Si4 + Fa#2' },
      { dir: 'open',  beats: 0.5, right: [78],         left: [],       expr: 1.00, artic: 0.74, tip: 'Fa#5' },
      { dir: 'open',  beats: 0.5, right: [77],         left: [38],     expr: 1.00, artic: 0.74, tip: 'Fa5 + Re2' },
      { dir: 'open',  beats: 0.5, right: [74],         left: [],       expr: 0.98, artic: 0.74, tip: 'Re5' },

      // Motivo 2: B4-D5-Eb5-D5-B4-C#5-Eb5-D5 -> F#5-E5-F#5-D5 (Bars 41–46)
      { dir: 'close', beats: 0.5, right: [71],         left: [38],     expr: 0.98, artic: 0.72, tip: 'Cerrando · Si4 + Re2' },
      { dir: 'close', beats: 0.5, right: [74],         left: [],       expr: 0.98, artic: 0.72, tip: 'Re5' },
      { dir: 'close', beats: 0.5, right: [75],         left: [38],     expr: 1.00, artic: 0.72, tip: 'Mib5' },
      { dir: 'close', beats: 0.5, right: [74],         left: [],       expr: 0.98, artic: 0.72, tip: 'Re5' },
      { dir: 'close', beats: 0.5, right: [71],         left: [42],     expr: 0.98, artic: 0.72, tip: 'Si4 + Fa#2' },
      { dir: 'close', beats: 0.5, right: [73],         left: [],       expr: 1.00, artic: 0.72, tip: 'Do#5' },
      { dir: 'close', beats: 0.5, right: [75],         left: [38],     expr: 1.00, artic: 0.74, tip: 'Mib5' },
      { dir: 'close', beats: 0.5, right: [74],         left: [],       expr: 0.98, artic: 0.74, tip: 'Re5' },

      { dir: 'close', beats: 0.5, right: [78],         left: [40],     expr: 1.00, artic: 0.74, tip: 'Fa#5 + Mi2' },
      { dir: 'close', beats: 0.5, right: [76],         left: [],       expr: 0.98, artic: 0.74, tip: 'Mi5' },
      { dir: 'close', beats: 0.5, right: [78],         left: [38],     expr: 1.00, artic: 0.74, tip: 'Fa#5 + Re2' },
      { dir: 'close', beats: 0.5, right: [74],         left: [],       expr: 0.98, artic: 0.74, tip: 'Re5' },
      { dir: 'close', beats: 0.5, right: [71],         left: [42],     expr: 1.00, artic: 0.74, tip: 'Si4 + Fa#2' },
      { dir: 'close', beats: 0.5, right: [78],         left: [],       expr: 1.00, artic: 0.74, tip: 'Fa#5' },
      { dir: 'close', beats: 0.5, right: [77],         left: [38],     expr: 1.00, artic: 0.74, tip: 'Fa5' },
      { dir: 'close', beats: 0.5, right: [74],         left: [],       expr: 0.98, artic: 0.74, tip: 'Re5' },

      // Motivo 3: Escalada cromática del bajo F2->Eb2->B2->Bb2->G2->F2->F#2->A2 (Bars 47–54)
      { dir: 'open',  beats: 0.5, right: [78],         left: [41],     expr: 1.00, artic: 0.74, tip: 'Abriendo (Subida Cromática!) · Fa#5 + Fa2' },
      { dir: 'open',  beats: 0.5, right: [76],         left: [],       expr: 0.98, artic: 0.74, tip: 'Mi5' },
      { dir: 'open',  beats: 0.5, right: [81],         left: [39],     expr: 1.00, artic: 0.74, tip: '¡La5! + Mib2' },
      { dir: 'open',  beats: 0.5, right: [74],         left: [],       expr: 0.98, artic: 0.74, tip: 'Re5' },
      { dir: 'open',  beats: 0.5, right: [71],         left: [47],     expr: 1.00, artic: 0.74, tip: 'Si4 + Si2' },
      { dir: 'open',  beats: 0.5, right: [78],         left: [46],     expr: 1.00, artic: 0.74, tip: 'Fa#5 + Sib2' },
      { dir: 'open',  beats: 0.5, right: [77],         left: [43],     expr: 1.00, artic: 0.74, tip: 'Fa5 + Sol2' },
      { dir: 'open',  beats: 0.5, right: [74],         left: [41],     expr: 0.98, artic: 0.74, tip: 'Re5 + Fa2' },

      { dir: 'open',  beats: 0.5, right: [71],         left: [39],     expr: 1.00, artic: 0.74, tip: 'Si4 + Mib2' },
      { dir: 'open',  beats: 0.5, right: [79],         left: [42],     expr: 1.00, artic: 0.74, tip: 'Sol5 + Fa#2' },
      { dir: 'open',  beats: 0.5, right: [70],         left: [45],     expr: 1.00, artic: 0.74, tip: 'Sib4 + La2' },
      { dir: 'open',  beats: 0.5, right: [72],         left: [],       expr: 1.00, artic: 0.74, tip: 'Do5' },
      { dir: 'open',  beats: 0.5, right: [71],         left: [42],     expr: 1.00, artic: 0.74, tip: 'Si4' },
      { dir: 'open',  beats: 0.5, right: [78],         left: [],       expr: 1.00, artic: 0.74, tip: 'Fa#5' },
      { dir: 'open',  beats: 0.5, right: [77],         left: [53],     expr: 1.00, artic: 0.74, tip: 'Fa5 + Fa3' },
      { dir: 'open',  beats: 0.5, right: [73],         left: [],       expr: 1.00, artic: 0.74, tip: 'Do#5' },

      // ============================================================
      // CLÍMAX FINAL AGUDO Y RETORNO AL LOOP (Bars 55–66)
      // ============================================================
      { dir: 'close', beats: 0.5, right: [78],         left: [42],     expr: 1.00, artic: 0.76, tip: '¡CLÍMAX AGUDO CYNTHIA! · Fa#5' },
      { dir: 'close', beats: 0.5, right: [76],         left: [],       expr: 1.00, artic: 0.76, tip: 'Mi5' },
      { dir: 'close', beats: 0.5, right: [81],         left: [48],     expr: 1.00, artic: 0.76, tip: '¡La5!' },
      { dir: 'close', beats: 0.5, right: [74],         left: [],       expr: 0.98, artic: 0.76, tip: 'Re5' },
      { dir: 'close', beats: 0.5, right: [83],         left: [51],     expr: 1.00, artic: 0.76, tip: '¡Si5! + Mib3' },
      { dir: 'close', beats: 0.5, right: [78],         left: [],       expr: 1.00, artic: 0.76, tip: 'Fa#5' },
      { dir: 'close', beats: 0.5, right: [77],         left: [41],     expr: 1.00, artic: 0.76, tip: 'Fa5 + Fa2' },
      { dir: 'close', beats: 0.5, right: [83],         left: [],       expr: 1.00, artic: 0.78, tip: 'Si5' },

      { dir: 'open',  beats: 0.5, right: [84],         left: [51],     expr: 1.00, artic: 0.78, tip: 'Abriendo · ¡Do6!' },
      { dir: 'open',  beats: 0.5, right: [80],         left: [],       expr: 1.00, artic: 0.76, tip: 'Lab5' },
      { dir: 'open',  beats: 0.5, right: [77],         left: [38],     expr: 1.00, artic: 0.76, tip: 'Fa5' },
      { dir: 'open',  beats: 0.5, right: [74],         left: [],       expr: 0.98, artic: 0.76, tip: 'Re5' },
      { dir: 'open',  beats: 0.5, right: [83],         left: [47],     expr: 1.00, artic: 0.78, tip: 'Si5' },
      { dir: 'open',  beats: 0.5, right: [78],         left: [],       expr: 1.00, artic: 0.76, tip: 'Fa#5' },
      { dir: 'open',  beats: 0.5, right: [77],         left: [41],     expr: 1.00, artic: 0.76, tip: 'Fa5' },
      { dir: 'open',  beats: 0.5, right: [83],         left: [],       expr: 1.00, artic: 0.78, tip: 'Si5' },

      // Remate de vértigo D5-C5-D5-F#5-F5 sobre Mib3 -> relanza al Loop!
      { dir: 'close', beats: 0.5, right: [74],         left: [51],     expr: 1.00, artic: 0.76, tip: 'Cerrando (Remate Final!) · Re5 + Mib3' },
      { dir: 'close', beats: 0.5, right: [72],         left: [],       expr: 0.98, artic: 0.74, tip: 'Do5' },
      { dir: 'close', beats: 0.5, right: [74],         left: [51],     expr: 1.00, artic: 0.76, tip: 'Re5' },
      { dir: 'close', beats: 0.5, right: [72],         left: [],       expr: 0.98, artic: 0.74, tip: 'Do5' },
      { dir: 'close', beats: 0.5, right: [74],         left: [51],     expr: 1.00, artic: 0.76, tip: 'Re5' },
      { dir: 'close', beats: 0.5, right: [78],         left: [],       expr: 1.00, artic: 0.78, tip: 'Fa#5' },
      { dir: 'close', beats: 0.5, right: [77],         left: [41],     expr: 1.00, artic: 0.78, tip: 'Fa5 + Fa2' },
      { dir: 'close', beats: 0.5, right: [74],         left: [],       expr: 0.98, artic: 0.76, tip: 'Re5' },

      { dir: 'close', beats: 1,   right: [73, 78],     left: [51, 42], expr: 1.00, artic: 0.80, tip: '¡Do#5+Fa#5!' },
      { dir: 'close', beats: 1,   right: [77, 82],     left: [41, 46], expr: 1.00, artic: 0.82, tip: '¡Fa5+Sib5!' },
      { dir: 'open',  beats: 2,   right: [75, 80, 82], left: [39, 51], expr: 1.00, swell: 0.78, artic: 0.90, tip: '¡CAMPEONA CYNTHIA! (Acorde Mib/Abm · Reinicia Loop)' },
    ],
  },

  ff7_sephiroth: {
    title: '17. Final Fantasy VII · One-Winged Angel (Sephiroth)',
    subtitle: 'Nobuo Uematsu · Ostinato brutal en Mi menor + Estribillo Coral (Loop)',
    bpm: 144,
    timeSig: '4/4',
    steps: [
      // Ostinato implacable de cuerdas/órgano de Sephiroth
      { dir: 'close', beats: 0.5, right: [64, 71],     left: [40, 52], expr: 1.00, artic: 0.66, tip: 'Sephiroth! · Golpe Em' },
      { dir: 'close', beats: 0.5, right: [65, 72],     left: [41, 53], expr: 1.00, artic: 0.66, tip: 'Disonancia semitono F sobre E!' },
      { dir: 'close', beats: 0.5, right: [64, 71],     left: [40, 52], expr: 0.96, artic: 0.66, tip: 'Em' },
      { dir: 'close', beats: 0.5, right: [67, 74],     left: [43, 55], expr: 0.98, artic: 0.66, tip: 'G' },
      { dir: 'close', beats: 0.5, right: [64, 71],     left: [40, 52], expr: 0.96, artic: 0.66, tip: 'Em' },
      { dir: 'close', beats: 0.5, right: [65, 72],     left: [41, 53], expr: 1.00, artic: 0.66, tip: 'Choque F!' },
      { dir: 'close', beats: 1,   right: [68, 74],     left: [40, 56], expr: 1.00, artic: 0.78, tip: 'Tritono E7!' },

      // Coro: "Es-tu-ans in-te-ri-us..."
      { dir: 'open',  beats: 1,   right: [76],         left: [40, 52], expr: 0.94, artic: 0.88, tip: 'Abriendo (Coro) · Mi5' },
      { dir: 'open',  beats: 1,   right: [77],         left: [41, 53], expr: 0.96, artic: 0.88, tip: 'Fa5' },
      { dir: 'open',  beats: 1,   right: [76],         left: [40, 52], expr: 0.94, artic: 0.88, tip: 'Mi5' },
      { dir: 'open',  beats: 1,   right: [74],         left: [50, 57], expr: 0.92, artic: 0.88, tip: 'Re5' },

      { dir: 'close', beats: 1,   right: [72],         left: [48, 55], expr: 0.94, artic: 0.88, tip: 'Cerrando · Do5' },
      { dir: 'close', beats: 1,   right: [74],         left: [50, 57], expr: 0.96, artic: 0.88, tip: 'Re5' },
      { dir: 'close', beats: 2,   right: [71, 64],     left: [47, 52], expr: 1.00, swell: 0.72, artic: 0.92, tip: 'Si4+Mi4' },

      // "¡SEPHIROTH!" (4 golpes monumentales)
      { dir: 'open',  beats: 1,   right: [76, 83],     left: [40, 52], expr: 1.00, artic: 0.72, tip: '¡SE-!' },
      { dir: 'open',  beats: 1,   right: [77, 84],     left: [41, 53], expr: 1.00, artic: 0.72, tip: '¡-PHI-!' },
      { dir: 'close', beats: 2,   right: [76, 79, 83], left: [40, 52], expr: 1.00, swell: 0.68, artic: 0.92, tip: '¡-ROTH! (Acorde Em final)' },
    ],
  },

  undertale_megalovania: {
    title: '18. Undertale · Megalovania (Sans)',
    subtitle: 'Toby Fox · Riff en Re menor + descenso cromático en Bandoneón (Loop)',
    bpm: 120,
    timeSig: '4/4',
    steps: [
      // Riff 1 (Dm)
      { dir: 'open',  beats: 0.25, right: [62],     left: [38], expr: 0.92, artic: 0.70, tip: 'Re4 + Re2' },
      { dir: 'open',  beats: 0.25, right: [62],     left: [],   expr: 0.90, artic: 0.70, tip: 'Re4' },
      { dir: 'open',  beats: 0.5,  right: [74],     left: [50], expr: 0.96, artic: 0.75, tip: 'Re5' },
      { dir: 'open',  beats: 0.5,  right: [69],     left: [],   expr: 0.94, artic: 0.78, tip: 'La4' },
      { dir: 'open',  beats: 0.5,  right: [68],     left: [],   expr: 0.95, artic: 0.78, tip: 'Lab4 (blue note!)' },
      { dir: 'open',  beats: 0.5,  right: [67],     left: [],   expr: 0.92, artic: 0.78, tip: 'Sol4' },
      { dir: 'open',  beats: 0.5,  right: [65],     left: [],   expr: 0.90, artic: 0.78, tip: 'Fa4' },
      { dir: 'open',  beats: 0.25, right: [62],     left: [],   expr: 0.90, artic: 0.74, tip: 'Re4' },
      { dir: 'open',  beats: 0.25, right: [65],     left: [],   expr: 0.90, artic: 0.74, tip: 'Fa4' },
      { dir: 'open',  beats: 0.5,  right: [67],     left: [],   expr: 0.94, artic: 0.78, tip: 'Sol4' },

      // Riff 2 (C)
      { dir: 'close', beats: 0.25, right: [60],     left: [48], expr: 0.92, artic: 0.70, tip: 'Cerrando · Do4 + Do3' },
      { dir: 'close', beats: 0.25, right: [60],     left: [],   expr: 0.90, artic: 0.70, tip: 'Do4' },
      { dir: 'close', beats: 0.5,  right: [74],     left: [55], expr: 0.96, artic: 0.75, tip: 'Re5' },
      { dir: 'close', beats: 0.5,  right: [69],     left: [],   expr: 0.94, artic: 0.78, tip: 'La4' },
      { dir: 'close', beats: 0.5,  right: [68],     left: [],   expr: 0.95, artic: 0.78, tip: 'Lab4' },
      { dir: 'close', beats: 0.5,  right: [67],     left: [],   expr: 0.92, artic: 0.78, tip: 'Sol4' },
      { dir: 'close', beats: 0.5,  right: [65],     left: [],   expr: 0.90, artic: 0.78, tip: 'Fa4' },
      { dir: 'close', beats: 0.25, right: [62],     left: [],   expr: 0.90, artic: 0.74, tip: 'Re4' },
      { dir: 'close', beats: 0.25, right: [65],     left: [],   expr: 0.90, artic: 0.74, tip: 'Fa4' },
      { dir: 'close', beats: 0.5,  right: [67],     left: [],   expr: 0.94, artic: 0.78, tip: 'Sol4' },

      // Riff 3 (B)
      { dir: 'open',  beats: 0.25, right: [59],     left: [47], expr: 0.92, artic: 0.70, tip: 'Abriendo · Si3 + Si2' },
      { dir: 'open',  beats: 0.25, right: [59],     left: [],   expr: 0.90, artic: 0.70, tip: 'Si3' },
      { dir: 'open',  beats: 0.5,  right: [74],     left: [54], expr: 0.96, artic: 0.75, tip: 'Re5' },
      { dir: 'open',  beats: 0.5,  right: [69],     left: [],   expr: 0.94, artic: 0.78, tip: 'La4' },
      { dir: 'open',  beats: 0.5,  right: [68],     left: [],   expr: 0.95, artic: 0.78, tip: 'Lab4' },
      { dir: 'open',  beats: 0.5,  right: [67],     left: [],   expr: 0.92, artic: 0.78, tip: 'Sol4' },
      { dir: 'open',  beats: 0.5,  right: [65],     left: [],   expr: 0.90, artic: 0.78, tip: 'Fa4' },
      { dir: 'open',  beats: 0.25, right: [62],     left: [],   expr: 0.90, artic: 0.74, tip: 'Re4' },
      { dir: 'open',  beats: 0.25, right: [65],     left: [],   expr: 0.90, artic: 0.74, tip: 'Fa4' },
      { dir: 'open',  beats: 0.5,  right: [67],     left: [],   expr: 0.94, artic: 0.78, tip: 'Sol4' },

      // Riff 4 (Bb -> A7)
      { dir: 'close', beats: 0.25, right: [58],     left: [46], expr: 0.94, artic: 0.70, tip: 'Cerrando · Sib3 + Sib2' },
      { dir: 'close', beats: 0.25, right: [58],     left: [],   expr: 0.92, artic: 0.70, tip: 'Sib3' },
      { dir: 'close', beats: 0.5,  right: [74],     left: [58], expr: 0.98, artic: 0.75, tip: 'Re5' },
      { dir: 'close', beats: 0.5,  right: [69],     left: [45], expr: 0.96, artic: 0.78, tip: 'La4 + La2' },
      { dir: 'close', beats: 0.5,  right: [68],     left: [],   expr: 0.96, artic: 0.78, tip: 'Lab4' },
      { dir: 'close', beats: 0.5,  right: [67],     left: [],   expr: 0.94, artic: 0.78, tip: 'Sol4' },
      { dir: 'close', beats: 0.5,  right: [65],     left: [],   expr: 0.92, artic: 0.78, tip: 'Fa4' },
      { dir: 'close', beats: 0.25, right: [62],     left: [],   expr: 0.92, artic: 0.74, tip: 'Re4' },
      { dir: 'close', beats: 0.25, right: [65],     left: [],   expr: 0.92, artic: 0.74, tip: 'Fa4' },
      { dir: 'close', beats: 0.5,  right: [67],     left: [45], expr: 0.96, artic: 0.78, tip: 'Sol4 (reinicia loop!)' },
    ],
  },

  pokemon_wcs2022: {
    title: '19. Pokémon · World Championships 2022 (Claim Your Glory)',
    subtitle: 'Londres 2022 · Himno épico en Re menor (Dm -> Bb -> C -> A7) para Doble A',
    bpm: 102,
    timeSig: '4/4',
    steps: [
      // Intro épica de estadio en Re menor
      { dir: 'open',  beats: 1,   right: [62, 74],     left: [38, 50], expr: 0.78, artic: 0.92, tip: 'WCS 2022 · Re4+Re5 sobre Re2+Re3 (Dm)' },
      { dir: 'open',  beats: 0.5, right: [65],         left: [],       expr: 0.80, artic: 0.88, tip: 'Fa4' },
      { dir: 'open',  beats: 0.5, right: [69],         left: [],       expr: 0.84, artic: 0.88, tip: 'La4' },
      { dir: 'open',  beats: 1,   right: [74],         left: [46, 58], expr: 0.90, artic: 0.92, tip: 'Re5 sobre Sib2 (Bb)' },
      { dir: 'open',  beats: 1,   right: [72],         left: [48, 55], expr: 0.88, artic: 0.92, tip: 'Do5 sobre Do3 (C)' },

      // Estribillo heroico "Claim Your Glory"
      { dir: 'close', beats: 1.5, right: [77, 69],     left: [38, 50], expr: 0.96, swell: 0.84, artic: 0.94, tip: 'Cerrando · ¡Fa5+La4! (Dm)' },
      { dir: 'close', beats: 0.5, right: [76],         left: [],       expr: 0.90, artic: 0.86, tip: 'Mi5' },
      { dir: 'close', beats: 1,   right: [74],         left: [57],     expr: 0.92, artic: 0.88, tip: 'Re5' },
      { dir: 'close', beats: 1,   right: [72],         left: [46, 58], expr: 0.94, artic: 0.90, tip: 'Do5 sobre Bb' },

      { dir: 'open',  beats: 1.5, right: [74, 65],     left: [48, 55], expr: 0.94, swell: 0.80, artic: 0.94, tip: 'Abriendo · Re5+Fa4 sobre C' },
      { dir: 'open',  beats: 0.5, right: [72],         left: [],       expr: 0.88, artic: 0.86, tip: 'Do5' },
      { dir: 'open',  beats: 1,   right: [69],         left: [45, 57], expr: 0.90, artic: 0.88, tip: 'La4' },
      { dir: 'open',  beats: 1,   right: [76],         left: [45, 55], expr: 0.96, artic: 0.90, tip: 'Mi5 sobre A7' },

      // Clímax de Campeón Mundial
      { dir: 'close', beats: 1,   right: [77, 81],     left: [46, 58], expr: 1.00, artic: 0.90, tip: 'Cerrando · ¡Fa5+La5! (BbMaj7)' },
      { dir: 'close', beats: 1,   right: [76, 79],     left: [48, 55], expr: 0.98, artic: 0.90, tip: 'Mi5+Sol5 (C)' },
      { dir: 'close', beats: 1,   right: [73, 76],     left: [45, 55], expr: 1.00, artic: 0.88, tip: 'Do#5+Mi5 (A7)' },
      { dir: 'close', beats: 1,   right: [74, 81],     left: [38, 50], expr: 1.00, swell: 0.65, artic: 0.94, tip: '¡Re5+La5! (Final WCS 2022)' },
    ],
  },

  pokemon_pwt_finals: {
    title: '20. Pokémon · World Tournament Finals (PWT B2W2)',
    subtitle: 'Go Ichinose · Bajo slap frenético y metales agresivos (i - VI - III - V · Loop)',
    bpm: 162,
    timeSig: '4/4',
    steps: [
      // Bajo slap + ostinato PWT Finals (Am - F - C - E7)
      { dir: 'open',  beats: 0.5, right: [69, 76],     left: [45],     expr: 0.96, artic: 0.64, tip: 'PWT Finals · La4+Mi5 + La2' },
      { dir: 'open',  beats: 0.5, right: [69],         left: [57],     expr: 0.90, artic: 0.64, tip: 'Octava slap La3' },
      { dir: 'open',  beats: 0.5, right: [72, 79],     left: [45],     expr: 0.98, artic: 0.68, tip: 'Do5+Sol5' },
      { dir: 'open',  beats: 0.5, right: [71],         left: [52],     expr: 0.92, artic: 0.68, tip: 'Si4' },
      { dir: 'open',  beats: 0.5, right: [69],         left: [41],     expr: 0.96, artic: 0.68, tip: 'La4 + Fa2 (F)' },
      { dir: 'open',  beats: 0.5, right: [72],         left: [53],     expr: 0.94, artic: 0.68, tip: 'Do5 + Fa3' },
      { dir: 'open',  beats: 0.5, right: [76],         left: [48],     expr: 0.98, artic: 0.68, tip: 'Mi5 + Do3 (C)' },
      { dir: 'open',  beats: 0.5, right: [79],         left: [55],     expr: 1.00, artic: 0.68, tip: 'Sol5' },

      // Respuesta de metales agresiva (Cerrando -> E7)
      { dir: 'close', beats: 1,   right: [81, 69],     left: [45, 52], expr: 1.00, artic: 0.78, tip: 'Cerrando · ¡Octava La4+La5!' },
      { dir: 'close', beats: 0.5, right: [80],         left: [56],     expr: 0.96, artic: 0.72, tip: 'Sol#5 (tensión)' },
      { dir: 'close', beats: 0.5, right: [76],         left: [],       expr: 0.94, artic: 0.72, tip: 'Mi5' },
      { dir: 'close', beats: 0.5, right: [77],         left: [41, 53], expr: 0.96, artic: 0.72, tip: 'Fa5 sobre F' },
      { dir: 'close', beats: 0.5, right: [76],         left: [],       expr: 0.92, artic: 0.72, tip: 'Mi5' },
      { dir: 'close', beats: 0.5, right: [74],         left: [50],     expr: 0.94, artic: 0.72, tip: 'Re5' },
      { dir: 'close', beats: 0.5, right: [72],         left: [48],     expr: 0.92, artic: 0.72, tip: 'Do5' },

      // Remate de torneo mundial
      { dir: 'open',  beats: 0.5, right: [71, 74],     left: [40, 56], expr: 0.98, artic: 0.70, tip: 'Abriendo · Si4+Re5 (E7)' },
      { dir: 'open',  beats: 0.5, right: [76],         left: [],       expr: 0.96, artic: 0.70, tip: 'Mi5' },
      { dir: 'open',  beats: 1,   right: [80, 68],     left: [40, 56], expr: 1.00, artic: 0.78, tip: '¡Sol#4+Sol#5! (E7)' },
      { dir: 'close', beats: 2,   right: [69, 76, 81], left: [45, 52], expr: 1.00, artic: 0.86, tip: '¡Am Campeón Mundial! (Loop)' },
    ],
  },

  pokemon_mewtwo: {
    title: '21. Pokémon · Mewtwo Battle Theme (Psíquico / Jefe)',
    subtitle: 'Cueva Celeste / Stadium · Motivo psíquico cromático en Dm (Loop)',
    bpm: 146,
    timeSig: '4/4',
    steps: [
      // Intro psíquica inquietante (cromatismo rápido en Re menor)
      { dir: 'open',  beats: 0.5, right: [62],         left: [38],     expr: 0.84, artic: 0.72, tip: 'Aura Psíquica · Re4 + Re2' },
      { dir: 'open',  beats: 0.5, right: [63],         left: [39],     expr: 0.88, artic: 0.72, tip: 'Mib4 + Mib2 (choque!)' },
      { dir: 'open',  beats: 0.5, right: [62],         left: [38],     expr: 0.86, artic: 0.72, tip: 'Re4 + Re2' },
      { dir: 'open',  beats: 0.5, right: [68],         left: [44],     expr: 0.94, artic: 0.72, tip: 'Lab4 + Lab2 (tritono psíquico!)' },
      { dir: 'open',  beats: 0.5, right: [67],         left: [43],     expr: 0.90, artic: 0.72, tip: 'Sol4' },
      { dir: 'open',  beats: 0.5, right: [65],         left: [41],     expr: 0.88, artic: 0.72, tip: 'Fa4' },
      { dir: 'open',  beats: 1,   right: [61, 73],     left: [45, 49], expr: 0.98, artic: 0.80, tip: 'Do#4+Do#5 (A7)' },

      // Melodía feroz de Mewtwo (Cerrando)
      { dir: 'close', beats: 1,   right: [74, 62],     left: [38, 50], expr: 1.00, artic: 0.82, tip: 'Cerrando · ¡Mewtwo ataca! Re4+Re5' },
      { dir: 'close', beats: 0.5, right: [77],         left: [53],     expr: 0.96, artic: 0.76, tip: 'Fa5' },
      { dir: 'close', beats: 0.5, right: [76],         left: [],       expr: 0.94, artic: 0.76, tip: 'Mi5' },
      { dir: 'close', beats: 1,   right: [75, 63],     left: [51, 58], expr: 1.00, artic: 0.82, tip: 'Mib4+Mib5 sobre Mib3+Sib3' },
      { dir: 'close', beats: 1,   right: [74, 69],     left: [45, 57], expr: 0.96, artic: 0.82, tip: 'La4+Re5' },

      // Descenso psíquico hacia el bucle
      { dir: 'open',  beats: 0.5, right: [79],         left: [43, 55], expr: 0.98, artic: 0.74, tip: 'Abriendo · Sol5 (Gm)' },
      { dir: 'open',  beats: 0.5, right: [78],         left: [],       expr: 0.96, artic: 0.74, tip: 'Fa#5' },
      { dir: 'open',  beats: 0.5, right: [77],         left: [53],     expr: 0.96, artic: 0.74, tip: 'Fa5' },
      { dir: 'open',  beats: 0.5, right: [76],         left: [],       expr: 0.94, artic: 0.74, tip: 'Mi5' },
      { dir: 'close', beats: 1,   right: [73, 70],     left: [45, 55], expr: 1.00, artic: 0.78, tip: 'Cerrando · Sib4+Do#5 (A7b9)' },
      { dir: 'close', beats: 1,   right: [62, 69, 74], left: [38, 50], expr: 1.00, artic: 0.86, tip: '¡Re menor! (Reinicia Mewtwo)' },
    ],
  },

  pokemon_bw_world_final: {
    title: 'Pokémon Black & White - World Champion Final Music (HQ)',
    subtitle: 'Transcripción MIDI exacta nota por nota (173 BPM) de youtu.be/zrVw5rnwdrE · Intro + Arpegios + Tema + Himno + Clímax (Loop sin intro)',
    bpm: 173,
    timeSig: '4/4',
    loopStartStep: 209,
    steps: [
      { dir: 'open',  beats: 3.0, right: [65, 70], left: [41, 46], expr: 0.98, artic: 0.84, tip: 'Intro Mundial B&W · Fanfarria Bb5' },
      { dir: 'open',  beats: 0.333, right: [65, 70], left: [41], expr: 0.98, artic: 0.72 },
      { dir: 'open',  beats: 0.334, right: [65, 70], left: [41], expr: 0.98, artic: 0.72 },
      { dir: 'open',  beats: 0.333, right: [65, 70], left: [41], expr: 0.98, artic: 0.72 },
      { dir: 'open',  beats: 3.0, right: [65, 70], left: [41], expr: 0.98, artic: 0.84 },
      { dir: 'open',  beats: 0.333, right: [65, 70], left: [41], expr: 0.98, artic: 0.72 },
      { dir: 'open',  beats: 0.334, right: [65, 70], left: [41], expr: 0.98, artic: 0.72 },
      { dir: 'open',  beats: 0.333, right: [65, 70], left: [41], expr: 0.98, artic: 0.72 },
      { dir: 'close', beats: 0.25, right: [72, 82], left: [43, 48], expr: 0.98, artic: 0.72, tip: 'Intro Sirena · C5' },
      { dir: 'close', beats: 0.25, right: [84], left: [], expr: 0.94, artic: 0.72 },
      { dir: 'close', beats: 0.25, right: [73], left: [], expr: 0.94, artic: 0.72 },
      { dir: 'close', beats: 0.25, right: [84], left: [], expr: 0.94, artic: 0.72 },
      { dir: 'close', beats: 0.25, right: [75], left: [], expr: 0.94, artic: 0.72 },
      { dir: 'close', beats: 0.25, right: [84], left: [], expr: 0.94, artic: 0.72 },
      { dir: 'close', beats: 0.25, right: [76], left: [], expr: 0.94, artic: 0.72 },
      { dir: 'close', beats: 0.25, right: [73], left: [], expr: 0.94, artic: 0.72 },
      { dir: 'close', beats: 0.25, right: [82], left: [], expr: 0.94, artic: 0.72 },
      { dir: 'close', beats: 0.25, right: [73], left: [], expr: 0.94, artic: 0.72 },
      { dir: 'close', beats: 0.5, right: [84], left: [], expr: 0.94, artic: 0.76 },
      { dir: 'close', beats: 0.333, right: [67, 72], left: [], expr: 0.94, artic: 0.72 },
      { dir: 'close', beats: 0.334, right: [67, 72], left: [], expr: 0.94, artic: 0.72 },
      { dir: 'close', beats: 0.333, right: [67, 72], left: [], expr: 0.94, artic: 0.72 },
      { dir: 'close', beats: 0.25, right: [67, 72], left: [43, 48], expr: 0.98, artic: 0.72 },
      { dir: 'close', beats: 0.5, right: [84], left: [], expr: 0.94, artic: 0.76 },
      { dir: 'close', beats: 0.5, right: [84], left: [], expr: 0.94, artic: 0.76 },
      { dir: 'close', beats: 0.5, right: [84], left: [], expr: 0.94, artic: 0.76 },
      { dir: 'close', beats: 0.5, right: [84], left: [], expr: 0.94, artic: 0.76 },
      { dir: 'close', beats: 0.5, right: [84], left: [], expr: 0.94, artic: 0.76 },
      { dir: 'close', beats: 0.25, right: [84], left: [], expr: 0.94, artic: 0.72 },
      { dir: 'close', beats: 0.25, right: [67, 72], left: [43, 51], expr: 0.98, artic: 0.72 },
      { dir: 'close', beats: 0.083, right: [84], left: [], expr: 0.94, artic: 0.72 },
      { dir: 'close', beats: 0.334, right: [67, 72], left: [43], expr: 0.98, artic: 0.72 },
      { dir: 'close', beats: 0.333, right: [67, 72], left: [43], expr: 0.98, artic: 0.72 },
      { dir: 'open',  beats: 0.25, right: [67, 72], left: [43, 48], expr: 0.98, artic: 0.72, tip: 'Fanfarria Ascendente · C→Db→Eb→F' },
      { dir: 'open',  beats: 0.5, right: [67, 72], left: [], expr: 0.94, artic: 0.76 },
      { dir: 'open',  beats: 0.25, right: [], left: [48], expr: 0.86, artic: 0.72 },
      { dir: 'open',  beats: 1.0, right: [], left: [48], expr: 0.86, artic: 0.84 },
      { dir: 'open',  beats: 0.25, right: [68, 73], left: [44, 49], expr: 0.98, artic: 0.72 },
      { dir: 'open',  beats: 0.5, right: [68, 73], left: [], expr: 0.94, artic: 0.76 },
      { dir: 'open',  beats: 0.25, right: [], left: [49], expr: 0.86, artic: 0.72 },
      { dir: 'open',  beats: 1.0, right: [], left: [49], expr: 0.86, artic: 0.84 },
      { dir: 'open',  beats: 0.25, right: [70, 75], left: [46, 51], expr: 0.98, artic: 0.72 },
      { dir: 'open',  beats: 0.5, right: [70, 75], left: [], expr: 0.94, artic: 0.76 },
      { dir: 'open',  beats: 0.25, right: [], left: [51], expr: 0.86, artic: 0.72 },
      { dir: 'open',  beats: 1.0, right: [], left: [51], expr: 0.86, artic: 0.84 },
      { dir: 'open',  beats: 0.25, right: [72, 77], left: [48, 53], expr: 0.98, artic: 0.72 },
      { dir: 'open',  beats: 0.5, right: [72, 77], left: [], expr: 0.94, artic: 0.76 },
      { dir: 'open',  beats: 0.25, right: [], left: [53], expr: 0.86, artic: 0.72 },
      { dir: 'open',  beats: 1.0, right: [], left: [53], expr: 0.86, artic: 0.84 },
      { dir: 'close', beats: 0.25, right: [67, 72], left: [43, 48], expr: 0.98, artic: 0.72 },
      { dir: 'close', beats: 0.5, right: [67, 72], left: [], expr: 0.94, artic: 0.76 },
      { dir: 'close', beats: 0.25, right: [], left: [48], expr: 0.86, artic: 0.72 },
      { dir: 'close', beats: 1.0, right: [], left: [48], expr: 0.86, artic: 0.84 },
      { dir: 'close', beats: 0.25, right: [68, 73], left: [44, 49], expr: 0.98, artic: 0.72 },
      { dir: 'close', beats: 0.5, right: [68, 73], left: [], expr: 0.94, artic: 0.76 },
      { dir: 'close', beats: 0.25, right: [], left: [49], expr: 0.86, artic: 0.72 },
      { dir: 'close', beats: 1.0, right: [], left: [49], expr: 0.86, artic: 0.84 },
      { dir: 'close', beats: 0.25, right: [70, 75], left: [46, 51], expr: 0.98, artic: 0.72 },
      { dir: 'close', beats: 0.5, right: [70, 75], left: [], expr: 0.94, artic: 0.76 },
      { dir: 'close', beats: 0.25, right: [], left: [51], expr: 0.86, artic: 0.72 },
      { dir: 'close', beats: 1.0, right: [], left: [51], expr: 0.86, artic: 0.84 },
      { dir: 'close', beats: 0.25, right: [72, 77], left: [48, 53], expr: 0.98, artic: 0.72 },
      { dir: 'close', beats: 0.5, right: [72, 77], left: [], expr: 0.94, artic: 0.76 },
      { dir: 'close', beats: 0.25, right: [], left: [53], expr: 0.86, artic: 0.72 },
      { dir: 'close', beats: 0.25, right: [60, 67], left: [53], expr: 0.98, artic: 0.72 },
      { dir: 'close', beats: 0.25, right: [62, 69], left: [], expr: 0.94, artic: 0.72 },
      { dir: 'close', beats: 0.5, right: [58, 63], left: [], expr: 0.94, artic: 0.76 },
      { dir: 'open',  beats: 0.25, right: [72, 79], left: [43, 48], expr: 0.98, artic: 0.72, tip: 'Subida Épica · C→Db→Eb→F (Octava Alta)' },
      { dir: 'open',  beats: 0.5, right: [72, 79], left: [], expr: 0.94, artic: 0.76 },
      { dir: 'open',  beats: 0.25, right: [], left: [43], expr: 0.86, artic: 0.72 },
      { dir: 'open',  beats: 1.0, right: [], left: [43], expr: 0.86, artic: 0.84 },
      { dir: 'open',  beats: 0.25, right: [73, 80], left: [44, 49], expr: 0.98, artic: 0.72 },
      { dir: 'open',  beats: 0.5, right: [73, 80], left: [], expr: 0.94, artic: 0.76 },
      { dir: 'open',  beats: 0.25, right: [], left: [44], expr: 0.86, artic: 0.72 },
      { dir: 'open',  beats: 1.0, right: [], left: [44], expr: 0.86, artic: 0.84 },
      { dir: 'open',  beats: 0.25, right: [75, 82], left: [46, 51], expr: 0.98, artic: 0.72 },
      { dir: 'open',  beats: 0.5, right: [75, 82], left: [], expr: 0.94, artic: 0.76 },
      { dir: 'open',  beats: 0.25, right: [], left: [46], expr: 0.86, artic: 0.72 },
      { dir: 'open',  beats: 1.0, right: [], left: [46], expr: 0.86, artic: 0.84 },
      { dir: 'open',  beats: 0.25, right: [77, 84], left: [48, 53], expr: 0.98, artic: 0.72 },
      { dir: 'open',  beats: 0.5, right: [77, 84], left: [], expr: 0.94, artic: 0.76 },
      { dir: 'open',  beats: 0.25, right: [], left: [48], expr: 0.86, artic: 0.72 },
      { dir: 'open',  beats: 1.0, right: [], left: [48], expr: 0.86, artic: 0.84 },
      { dir: 'close', beats: 0.25, right: [72, 79], left: [43, 48], expr: 0.98, artic: 0.72 },
      { dir: 'close', beats: 0.5, right: [72, 79], left: [], expr: 0.94, artic: 0.76 },
      { dir: 'close', beats: 0.25, right: [], left: [43], expr: 0.86, artic: 0.72 },
      { dir: 'close', beats: 1.0, right: [], left: [43], expr: 0.86, artic: 0.84 },
      { dir: 'close', beats: 0.25, right: [73, 80], left: [44, 49], expr: 0.98, artic: 0.72 },
      { dir: 'close', beats: 0.5, right: [73, 80], left: [], expr: 0.94, artic: 0.76 },
      { dir: 'close', beats: 0.25, right: [], left: [44], expr: 0.86, artic: 0.72 },
      { dir: 'close', beats: 1.0, right: [], left: [44], expr: 0.86, artic: 0.84 },
      { dir: 'close', beats: 0.25, right: [75, 82], left: [46, 51], expr: 0.98, artic: 0.72 },
      { dir: 'close', beats: 0.5, right: [75, 82], left: [], expr: 0.94, artic: 0.76 },
      { dir: 'close', beats: 0.25, right: [], left: [46], expr: 0.86, artic: 0.72 },
      { dir: 'close', beats: 1.0, right: [], left: [46], expr: 0.86, artic: 0.84 },
      { dir: 'close', beats: 0.25, right: [77, 84], left: [48, 53], expr: 0.98, artic: 0.72 },
      { dir: 'close', beats: 0.5, right: [77, 84], left: [], expr: 0.94, artic: 0.76 },
      { dir: 'close', beats: 0.25, right: [], left: [48], expr: 0.86, artic: 0.72 },
      { dir: 'close', beats: 1.0, right: [], left: [48], expr: 0.86, artic: 0.84 },
      { dir: 'open',  beats: 0.5, right: [73, 78], left: [54], expr: 0.98, artic: 0.76, tip: '¡Arpegios Pre-Coro! Gb → F' },
      { dir: 'open',  beats: 0.5, right: [78], left: [], expr: 0.94, artic: 0.76 },
      { dir: 'open',  beats: 0.5, right: [82], left: [], expr: 0.94, artic: 0.76 },
      { dir: 'open',  beats: 0.5, right: [84], left: [], expr: 0.94, artic: 0.76 },
      { dir: 'open',  beats: 0.5, right: [73], left: [], expr: 0.94, artic: 0.76 },
      { dir: 'open',  beats: 0.5, right: [84], left: [], expr: 0.94, artic: 0.76 },
      { dir: 'open',  beats: 0.5, right: [82], left: [], expr: 0.94, artic: 0.76 },
      { dir: 'open',  beats: 0.5, right: [80], left: [], expr: 0.94, artic: 0.76 },
      { dir: 'open',  beats: 0.5, right: [78, 80], left: [], expr: 0.94, artic: 0.76 },
      { dir: 'open',  beats: 0.5, right: [73], left: [], expr: 0.94, artic: 0.76 },
      { dir: 'open',  beats: 0.5, right: [78], left: [], expr: 0.94, artic: 0.76 },
      { dir: 'open',  beats: 0.5, right: [82], left: [], expr: 0.94, artic: 0.76 },
      { dir: 'open',  beats: 0.5, right: [73, 78], left: [], expr: 0.94, artic: 0.76 },
      { dir: 'open',  beats: 0.5, right: [84], left: [], expr: 0.94, artic: 0.76 },
      { dir: 'open',  beats: 0.5, right: [82], left: [], expr: 0.94, artic: 0.76 },
      { dir: 'open',  beats: 0.5, right: [80], left: [], expr: 0.94, artic: 0.76 },
      { dir: 'close', beats: 0.5, right: [72, 77], left: [53], expr: 0.98, artic: 0.76 },
      { dir: 'close', beats: 0.5, right: [77], left: [], expr: 0.94, artic: 0.76 },
      { dir: 'close', beats: 0.5, right: [81], left: [], expr: 0.94, artic: 0.76 },
      { dir: 'close', beats: 0.5, right: [82], left: [], expr: 0.94, artic: 0.76 },
      { dir: 'close', beats: 0.5, right: [84], left: [], expr: 0.94, artic: 0.76 },
      { dir: 'close', beats: 0.5, right: [82], left: [], expr: 0.94, artic: 0.76 },
      { dir: 'close', beats: 0.5, right: [81], left: [], expr: 0.94, artic: 0.76 },
      { dir: 'close', beats: 0.5, right: [79], left: [], expr: 0.94, artic: 0.76 },
      { dir: 'close', beats: 0.5, right: [72, 77], left: [], expr: 0.94, artic: 0.76 },
      { dir: 'close', beats: 0.5, right: [72], left: [], expr: 0.94, artic: 0.76 },
      { dir: 'close', beats: 0.5, right: [77], left: [], expr: 0.94, artic: 0.76 },
      { dir: 'close', beats: 0.5, right: [81], left: [], expr: 0.94, artic: 0.76 },
      { dir: 'close', beats: 0.5, right: [77, 84], left: [], expr: 0.94, artic: 0.76 },
      { dir: 'close', beats: 0.5, right: [82], left: [], expr: 0.94, artic: 0.76 },
      { dir: 'close', beats: 0.5, right: [81], left: [], expr: 0.94, artic: 0.76 },
      { dir: 'close', beats: 0.5, right: [79], left: [], expr: 0.94, artic: 0.76 },
      { dir: 'open',  beats: 0.5, right: [70, 75], left: [51], expr: 0.98, artic: 0.76, tip: 'Arpegios Pre-Coro · Eb → Db' },
      { dir: 'open',  beats: 0.5, right: [75], left: [], expr: 0.94, artic: 0.76 },
      { dir: 'open',  beats: 0.5, right: [79], left: [], expr: 0.94, artic: 0.76 },
      { dir: 'open',  beats: 0.5, right: [80], left: [], expr: 0.94, artic: 0.76 },
      { dir: 'open',  beats: 0.5, right: [82], left: [], expr: 0.94, artic: 0.76 },
      { dir: 'open',  beats: 0.5, right: [80], left: [], expr: 0.94, artic: 0.76 },
      { dir: 'open',  beats: 0.5, right: [79], left: [], expr: 0.94, artic: 0.76 },
      { dir: 'open',  beats: 0.5, right: [77], left: [], expr: 0.94, artic: 0.76 },
      { dir: 'open',  beats: 0.5, right: [75, 77], left: [46], expr: 0.98, artic: 0.76 },
      { dir: 'open',  beats: 0.5, right: [70], left: [], expr: 0.94, artic: 0.76 },
      { dir: 'open',  beats: 0.5, right: [75], left: [], expr: 0.94, artic: 0.76 },
      { dir: 'open',  beats: 0.5, right: [79], left: [], expr: 0.94, artic: 0.76 },
      { dir: 'open',  beats: 0.5, right: [75, 82], left: [], expr: 0.94, artic: 0.76 },
      { dir: 'open',  beats: 0.5, right: [80], left: [], expr: 0.94, artic: 0.76 },
      { dir: 'open',  beats: 0.5, right: [79], left: [], expr: 0.94, artic: 0.76 },
      { dir: 'open',  beats: 0.5, right: [77], left: [], expr: 0.94, artic: 0.76 },
      { dir: 'close', beats: 0.5, right: [68, 73], left: [49], expr: 0.98, artic: 0.76 },
      { dir: 'close', beats: 0.5, right: [73], left: [], expr: 0.94, artic: 0.76 },
      { dir: 'close', beats: 0.5, right: [77], left: [], expr: 0.94, artic: 0.76 },
      { dir: 'close', beats: 0.5, right: [78], left: [], expr: 0.94, artic: 0.76 },
      { dir: 'close', beats: 0.5, right: [80], left: [], expr: 0.94, artic: 0.76 },
      { dir: 'close', beats: 0.5, right: [78], left: [], expr: 0.94, artic: 0.76 },
      { dir: 'close', beats: 0.5, right: [77], left: [], expr: 0.94, artic: 0.76 },
      { dir: 'close', beats: 0.5, right: [75], left: [], expr: 0.94, artic: 0.76 },
      { dir: 'close', beats: 0.5, right: [70, 73], left: [46], expr: 0.98, artic: 0.76 },
      { dir: 'close', beats: 0.5, right: [70], left: [], expr: 0.94, artic: 0.76 },
      { dir: 'close', beats: 0.5, right: [73], left: [], expr: 0.94, artic: 0.76 },
      { dir: 'close', beats: 0.5, right: [77], left: [], expr: 0.94, artic: 0.76 },
      { dir: 'close', beats: 0.5, right: [73, 80], left: [49], expr: 0.98, artic: 0.76 },
      { dir: 'close', beats: 0.5, right: [78], left: [], expr: 0.94, artic: 0.76 },
      { dir: 'close', beats: 0.5, right: [77], left: [], expr: 0.94, artic: 0.76 },
      { dir: 'close', beats: 0.5, right: [75], left: [], expr: 0.94, artic: 0.76 },
      { dir: 'open',  beats: 0.5, right: [67, 72], left: [48], expr: 0.98, artic: 0.76, tip: '¡Arpegio C Mayor → Explosión!' },
      { dir: 'open',  beats: 0.5, right: [72], left: [], expr: 0.94, artic: 0.76 },
      { dir: 'open',  beats: 0.5, right: [76], left: [], expr: 0.94, artic: 0.76 },
      { dir: 'open',  beats: 0.5, right: [77], left: [], expr: 0.94, artic: 0.76 },
      { dir: 'open',  beats: 0.5, right: [79], left: [], expr: 0.94, artic: 0.76 },
      { dir: 'open',  beats: 0.5, right: [77], left: [], expr: 0.94, artic: 0.76 },
      { dir: 'open',  beats: 0.5, right: [76], left: [], expr: 0.94, artic: 0.76 },
      { dir: 'open',  beats: 0.5, right: [74], left: [], expr: 0.94, artic: 0.76 },
      { dir: 'open',  beats: 0.5, right: [72, 76], left: [48], expr: 0.98, artic: 0.76 },
      { dir: 'open',  beats: 0.5, right: [67], left: [], expr: 0.94, artic: 0.76 },
      { dir: 'open',  beats: 0.5, right: [72], left: [], expr: 0.94, artic: 0.76 },
      { dir: 'open',  beats: 0.5, right: [76], left: [], expr: 0.94, artic: 0.76 },
      { dir: 'open',  beats: 0.5, right: [79], left: [], expr: 0.94, artic: 0.76 },
      { dir: 'open',  beats: 0.5, right: [77], left: [], expr: 0.94, artic: 0.76 },
      { dir: 'open',  beats: 0.5, right: [76], left: [], expr: 0.94, artic: 0.76 },
      { dir: 'open',  beats: 0.5, right: [74], left: [], expr: 0.94, artic: 0.76 },
      { dir: 'close', beats: 0.25, right: [79, 84], left: [48], expr: 0.98, artic: 0.72, tip: '¡TEMA PRINCIPAL WORLD CHAMPION! C→B→Bb→G→F#→G' },
      { dir: 'close', beats: 1.75, right: [], left: [48], expr: 0.86, artic: 0.84 },
      { dir: 'close', beats: 0.25, right: [78, 83], left: [47], expr: 0.98, artic: 0.72 },
      { dir: 'close', beats: 1.75, right: [], left: [47], expr: 0.86, artic: 0.84 },
      { dir: 'close', beats: 0.25, right: [77, 82], left: [46], expr: 0.98, artic: 0.72 },
      { dir: 'close', beats: 1.75, right: [], left: [46], expr: 0.86, artic: 0.84 },
      { dir: 'close', beats: 0.25, right: [74, 79], left: [43, 50], expr: 0.98, artic: 0.72 },
      { dir: 'close', beats: 1.75, right: [], left: [50], expr: 0.86, artic: 0.84 },
      { dir: 'open',  beats: 1.0, right: [73, 78], left: [42], expr: 0.98, artic: 0.84 },
      { dir: 'open',  beats: 0.5, right: [74, 79], left: [43], expr: 0.98, artic: 0.76 },
      { dir: 'open',  beats: 0.5, right: [], left: [50], expr: 0.86, artic: 0.76 },
      { dir: 'open',  beats: 0.5, right: [], left: [43], expr: 0.86, artic: 0.76 },
      { dir: 'open',  beats: 0.5, right: [], left: [50], expr: 0.86, artic: 0.76 },
      { dir: 'open',  beats: 0.5, right: [], left: [43], expr: 0.86, artic: 0.76 },
      { dir: 'open',  beats: 0.5, right: [], left: [50], expr: 0.86, artic: 0.76 },
      { dir: 'open',  beats: 0.25, right: [58, 67], left: [43], expr: 0.98, artic: 0.72 },
      { dir: 'open',  beats: 0.25, right: [66, 69], left: [], expr: 0.94, artic: 0.72 },
      { dir: 'open',  beats: 0.25, right: [62, 67], left: [50], expr: 0.98, artic: 0.72 },
      { dir: 'open',  beats: 0.25, right: [58, 67], left: [], expr: 0.94, artic: 0.72 },
      { dir: 'open',  beats: 0.25, right: [60, 69], left: [43], expr: 0.98, artic: 0.72 },
      { dir: 'open',  beats: 0.25, right: [58, 67], left: [], expr: 0.94, artic: 0.72 },
      { dir: 'open',  beats: 0.25, right: [66, 69], left: [50], expr: 0.98, artic: 0.72 },
      { dir: 'open',  beats: 0.25, right: [60, 69], left: [], expr: 0.94, artic: 0.72 },
      { dir: 'open',  beats: 0.25, right: [58, 62], left: [43], expr: 0.98, artic: 0.72 },
      { dir: 'open',  beats: 0.25, right: [60, 69], left: [], expr: 0.94, artic: 0.72 },
      { dir: 'open',  beats: 0.25, right: [58, 67], left: [50], expr: 0.98, artic: 0.72 },
      { dir: 'open',  beats: 0.25, right: [58, 62], left: [], expr: 0.94, artic: 0.72 },
      { dir: 'open',  beats: 0.25, right: [60, 63], left: [43], expr: 0.98, artic: 0.72 },
      { dir: 'open',  beats: 0.25, right: [58, 67], left: [], expr: 0.94, artic: 0.72 },
      { dir: 'open',  beats: 0.5, right: [58, 62], left: [50], expr: 0.98, artic: 0.76 },
      { dir: 'close', beats: 0.5, right: [79, 84], left: [43, 48], expr: 0.98, artic: 0.76, tip: '¡Tema Principal · Vuelta 2!' },
      { dir: 'close', beats: 0.5, right: [], left: [48], expr: 0.86, artic: 0.76 },
      { dir: 'close', beats: 0.5, right: [], left: [43], expr: 0.86, artic: 0.76 },
      { dir: 'close', beats: 0.5, right: [], left: [48], expr: 0.86, artic: 0.76 },
      { dir: 'close', beats: 0.5, right: [78, 83], left: [43, 47], expr: 0.98, artic: 0.76 },
      { dir: 'close', beats: 0.5, right: [], left: [48], expr: 0.86, artic: 0.76 },
      { dir: 'close', beats: 0.5, right: [], left: [43], expr: 0.86, artic: 0.76 },
      { dir: 'close', beats: 0.5, right: [], left: [48], expr: 0.86, artic: 0.76 },
      { dir: 'close', beats: 0.5, right: [77, 82], left: [43, 46], expr: 0.98, artic: 0.76 },
      { dir: 'close', beats: 0.5, right: [], left: [48], expr: 0.86, artic: 0.76 },
      { dir: 'close', beats: 0.5, right: [], left: [43], expr: 0.86, artic: 0.76 },
      { dir: 'close', beats: 0.5, right: [], left: [48], expr: 0.86, artic: 0.76 },
      { dir: 'close', beats: 0.5, right: [74, 79], left: [43], expr: 0.98, artic: 0.76 },
      { dir: 'close', beats: 0.5, right: [], left: [48], expr: 0.86, artic: 0.76 },
      { dir: 'close', beats: 0.5, right: [], left: [43], expr: 0.86, artic: 0.76 },
      { dir: 'close', beats: 0.5, right: [], left: [48], expr: 0.86, artic: 0.76 },
      { dir: 'open',  beats: 0.5, right: [73, 78], left: [42, 43], expr: 0.98, artic: 0.76 },
      { dir: 'open',  beats: 0.5, right: [], left: [50], expr: 0.86, artic: 0.76 },
      { dir: 'open',  beats: 0.5, right: [74, 79], left: [43], expr: 0.98, artic: 0.76 },
      { dir: 'open',  beats: 0.5, right: [], left: [50], expr: 0.86, artic: 0.76 },
      { dir: 'open',  beats: 0.5, right: [], left: [43], expr: 0.86, artic: 0.76 },
      { dir: 'open',  beats: 0.5, right: [], left: [50], expr: 0.86, artic: 0.76 },
      { dir: 'open',  beats: 0.5, right: [], left: [43], expr: 0.86, artic: 0.76 },
      { dir: 'open',  beats: 0.5, right: [], left: [50], expr: 0.86, artic: 0.76 },
      { dir: 'open',  beats: 0.25, right: [78, 83], left: [47, 48], expr: 0.98, artic: 0.72 },
      { dir: 'open',  beats: 0.25, right: [], left: [47], expr: 0.86, artic: 0.72 },
      { dir: 'open',  beats: 0.25, right: [], left: [46], expr: 0.86, artic: 0.72 },
      { dir: 'open',  beats: 0.25, right: [], left: [50], expr: 0.86, artic: 0.72 },
      { dir: 'open',  beats: 0.5, right: [79, 84], left: [48], expr: 0.98, artic: 0.76 },
      { dir: 'open',  beats: 0.5, right: [], left: [43], expr: 0.86, artic: 0.76 },
      { dir: 'open',  beats: 0.5, right: [], left: [48], expr: 0.86, artic: 0.76 },
      { dir: 'open',  beats: 0.5, right: [], left: [43], expr: 0.86, artic: 0.76 },
      { dir: 'open',  beats: 0.5, right: [], left: [48], expr: 0.86, artic: 0.76 },
      { dir: 'open',  beats: 0.5, right: [], left: [43], expr: 0.86, artic: 0.76 },
      { dir: 'close', beats: 0.5, right: [], left: [48], expr: 0.86, artic: 0.76 },
      { dir: 'close', beats: 0.5, right: [], left: [43], expr: 0.86, artic: 0.76 },
      { dir: 'close', beats: 0.5, right: [], left: [48], expr: 0.86, artic: 0.76 },
      { dir: 'close', beats: 0.5, right: [], left: [43], expr: 0.86, artic: 0.76 },
      { dir: 'close', beats: 0.5, right: [77, 82], left: [46], expr: 0.98, artic: 0.76 },
      { dir: 'close', beats: 0.5, right: [], left: [53], expr: 0.86, artic: 0.76 },
      { dir: 'close', beats: 0.5, right: [], left: [46], expr: 0.86, artic: 0.76 },
      { dir: 'close', beats: 0.5, right: [], left: [49], expr: 0.86, artic: 0.76 },
      { dir: 'close', beats: 0.5, right: [73, 80], left: [46, 49], expr: 0.98, artic: 0.76 },
      { dir: 'close', beats: 0.5, right: [], left: [53], expr: 0.86, artic: 0.76 },
      { dir: 'close', beats: 0.5, right: [], left: [49], expr: 0.86, artic: 0.76 },
      { dir: 'close', beats: 0.5, right: [], left: [48], expr: 0.86, artic: 0.76 },
      { dir: 'close', beats: 0.5, right: [77, 82], left: [46], expr: 0.98, artic: 0.76 },
      { dir: 'close', beats: 0.25, right: [70, 77], left: [41], expr: 0.98, artic: 0.72 },
      { dir: 'close', beats: 0.25, right: [65, 70], left: [], expr: 0.94, artic: 0.72 },
      { dir: 'close', beats: 0.25, right: [72, 74], left: [46], expr: 0.98, artic: 0.72 },
      { dir: 'close', beats: 0.25, right: [71, 76], left: [], expr: 0.94, artic: 0.72 },
      { dir: 'close', beats: 0.5, right: [77, 79], left: [49], expr: 0.98, artic: 0.76 },
      { dir: 'open',  beats: 0.25, right: [72, 79], left: [48], expr: 0.98, artic: 0.72, tip: 'Puente Sincopado de Batalla' },
      { dir: 'open',  beats: 1.75, right: [72, 79], left: [48], expr: 0.98, artic: 0.84 },
      { dir: 'open',  beats: 0.25, right: [72, 79], left: [48], expr: 0.98, artic: 0.72 },
      { dir: 'open',  beats: 1.75, right: [72, 79], left: [48], expr: 0.98, artic: 0.84 },
      { dir: 'open',  beats: 0.25, right: [72, 79], left: [48], expr: 0.98, artic: 0.72 },
      { dir: 'open',  beats: 0.75, right: [72, 79], left: [48], expr: 0.98, artic: 0.76 },
      { dir: 'open',  beats: 1.0, right: [], left: [43], expr: 0.86, artic: 0.84 },
      { dir: 'open',  beats: 0.25, right: [72, 79], left: [48], expr: 0.98, artic: 0.72 },
      { dir: 'open',  beats: 0.25, right: [72], left: [], expr: 0.94, artic: 0.72 },
      { dir: 'open',  beats: 1.0, right: [79], left: [43], expr: 0.98, artic: 0.84 },
      { dir: 'open',  beats: 0.5, right: [82], left: [46], expr: 0.98, artic: 0.76 },
      { dir: 'close', beats: 0.25, right: [72, 79], left: [48], expr: 0.98, artic: 0.72 },
      { dir: 'close', beats: 0.75, right: [72, 79], left: [48], expr: 0.98, artic: 0.76 },
      { dir: 'close', beats: 1.0, right: [73], left: [42, 43], expr: 0.98, artic: 0.84 },
      { dir: 'close', beats: 0.25, right: [72, 79], left: [48], expr: 0.98, artic: 0.72 },
      { dir: 'close', beats: 0.75, right: [72, 79], left: [48], expr: 0.98, artic: 0.76 },
      { dir: 'close', beats: 1.0, right: [73], left: [43], expr: 0.98, artic: 0.84 },
      { dir: 'close', beats: 0.25, right: [72, 79], left: [48], expr: 0.98, artic: 0.72 },
      { dir: 'close', beats: 0.75, right: [72, 79], left: [48], expr: 0.98, artic: 0.76 },
      { dir: 'close', beats: 1.0, right: [75], left: [42, 43], expr: 0.98, artic: 0.84 },
      { dir: 'close', beats: 0.5, right: [79], left: [48], expr: 0.98, artic: 0.76 },
      { dir: 'close', beats: 1.0, right: [73, 79], left: [43], expr: 0.98, artic: 0.84 },
      { dir: 'close', beats: 0.5, right: [82], left: [46], expr: 0.98, artic: 0.76 },
      { dir: 'open',  beats: 0.5, right: [75, 84], left: [48], expr: 0.98, artic: 0.76, tip: 'Subidas Cromáticas de Estadio' },
      { dir: 'open',  beats: 0.5, right: [60], left: [55], expr: 0.98, artic: 0.76 },
      { dir: 'open',  beats: 0.5, right: [73, 76], left: [48], expr: 0.98, artic: 0.76 },
      { dir: 'open',  beats: 0.5, right: [79, 86], left: [55], expr: 0.98, artic: 0.76 },
      { dir: 'open',  beats: 0.25, right: [64], left: [48], expr: 0.98, artic: 0.72 },
      { dir: 'open',  beats: 0.25, right: [63], left: [], expr: 0.94, artic: 0.72 },
      { dir: 'open',  beats: 0.25, right: [64], left: [55], expr: 0.98, artic: 0.72 },
      { dir: 'open',  beats: 0.25, right: [66], left: [], expr: 0.94, artic: 0.72 },
      { dir: 'open',  beats: 0.5, right: [67], left: [48], expr: 0.98, artic: 0.76 },
      { dir: 'open',  beats: 0.25, right: [68, 73], left: [55], expr: 0.98, artic: 0.72 },
      { dir: 'open',  beats: 0.25, right: [69, 74], left: [], expr: 0.94, artic: 0.72 },
      { dir: 'open',  beats: 0.5, right: [70, 75], left: [39, 48], expr: 0.98, artic: 0.76 },
      { dir: 'open',  beats: 0.25, right: [60], left: [55], expr: 0.98, artic: 0.72 },
      { dir: 'open',  beats: 0.25, right: [62], left: [], expr: 0.94, artic: 0.72 },
      { dir: 'open',  beats: 0.5, right: [63], left: [48], expr: 0.98, artic: 0.76 },
      { dir: 'open',  beats: 0.25, right: [69, 74], left: [48, 55], expr: 0.98, artic: 0.72 },
      { dir: 'open',  beats: 0.25, right: [68, 73], left: [], expr: 0.94, artic: 0.72 },
      { dir: 'open',  beats: 0.5, right: [67, 72], left: [48], expr: 0.98, artic: 0.76 },
      { dir: 'open',  beats: 0.25, right: [67], left: [48, 55], expr: 0.98, artic: 0.72 },
      { dir: 'open',  beats: 0.25, right: [68], left: [], expr: 0.94, artic: 0.72 },
      { dir: 'open',  beats: 0.25, right: [72], left: [56], expr: 0.98, artic: 0.72 },
      { dir: 'open',  beats: 0.25, right: [67], left: [], expr: 0.94, artic: 0.72 },
      { dir: 'open',  beats: 0.5, right: [65], left: [55], expr: 0.98, artic: 0.76 },
      { dir: 'close', beats: 0.5, right: [73, 76], left: [49], expr: 0.98, artic: 0.76 },
      { dir: 'close', beats: 0.5, right: [61], left: [59], expr: 0.98, artic: 0.76 },
      { dir: 'close', beats: 0.5, right: [77, 86], left: [49], expr: 0.98, artic: 0.76 },
      { dir: 'close', beats: 0.5, right: [75, 80], left: [59], expr: 0.98, artic: 0.76 },
      { dir: 'close', beats: 0.25, right: [65], left: [49], expr: 0.98, artic: 0.72 },
      { dir: 'close', beats: 0.25, right: [64], left: [], expr: 0.94, artic: 0.72 },
      { dir: 'close', beats: 0.25, right: [65], left: [59], expr: 0.98, artic: 0.72 },
      { dir: 'close', beats: 0.25, right: [67], left: [], expr: 0.94, artic: 0.72 },
      { dir: 'close', beats: 0.5, right: [68], left: [49], expr: 0.98, artic: 0.76 },
      { dir: 'close', beats: 0.25, right: [69, 74], left: [59], expr: 0.98, artic: 0.72 },
      { dir: 'close', beats: 0.25, right: [70, 75], left: [], expr: 0.94, artic: 0.72 },
      { dir: 'close', beats: 0.5, right: [71, 76], left: [40, 49], expr: 0.98, artic: 0.76 },
      { dir: 'close', beats: 0.25, right: [61], left: [56], expr: 0.98, artic: 0.72 },
      { dir: 'close', beats: 0.25, right: [63], left: [], expr: 0.94, artic: 0.72 },
      { dir: 'close', beats: 0.5, right: [64], left: [49], expr: 0.98, artic: 0.76 },
      { dir: 'close', beats: 0.25, right: [70, 75], left: [49, 56], expr: 0.98, artic: 0.72 },
      { dir: 'close', beats: 0.25, right: [69, 74], left: [], expr: 0.94, artic: 0.72 },
      { dir: 'close', beats: 0.5, right: [68, 73], left: [49], expr: 0.98, artic: 0.76 },
      { dir: 'close', beats: 0.25, right: [68], left: [49, 56], expr: 0.98, artic: 0.72 },
      { dir: 'close', beats: 0.25, right: [69], left: [], expr: 0.94, artic: 0.72 },
      { dir: 'close', beats: 0.25, right: [73], left: [58], expr: 0.98, artic: 0.72 },
      { dir: 'close', beats: 0.25, right: [68], left: [], expr: 0.94, artic: 0.72 },
      { dir: 'close', beats: 0.5, right: [66], left: [56], expr: 0.98, artic: 0.76 },
      { dir: 'open',  beats: 0.5, right: [77, 86], left: [38, 50], expr: 0.98, artic: 0.76 },
      { dir: 'open',  beats: 0.5, right: [62], left: [57], expr: 0.98, artic: 0.76 },
      { dir: 'open',  beats: 0.5, right: [75, 78], left: [50], expr: 0.98, artic: 0.76 },
      { dir: 'open',  beats: 0.5, right: [76, 81], left: [57], expr: 0.98, artic: 0.76 },
      { dir: 'open',  beats: 0.25, right: [66], left: [50], expr: 0.98, artic: 0.72 },
      { dir: 'open',  beats: 0.25, right: [65], left: [], expr: 0.94, artic: 0.72 },
      { dir: 'open',  beats: 0.25, right: [66], left: [57], expr: 0.98, artic: 0.72 },
      { dir: 'open',  beats: 0.25, right: [68], left: [], expr: 0.94, artic: 0.72 },
      { dir: 'open',  beats: 0.5, right: [69], left: [50], expr: 0.98, artic: 0.76 },
      { dir: 'open',  beats: 0.25, right: [70, 75], left: [57], expr: 0.98, artic: 0.72 },
      { dir: 'open',  beats: 0.25, right: [71, 76], left: [], expr: 0.94, artic: 0.72 },
      { dir: 'open',  beats: 0.5, right: [72, 77], left: [41, 50], expr: 0.98, artic: 0.76 },
      { dir: 'open',  beats: 0.25, right: [62], left: [57], expr: 0.98, artic: 0.72 },
      { dir: 'open',  beats: 0.25, right: [64], left: [], expr: 0.94, artic: 0.72 },
      { dir: 'open',  beats: 0.5, right: [65], left: [50], expr: 0.98, artic: 0.76 },
      { dir: 'open',  beats: 0.25, right: [71, 76], left: [38, 57], expr: 0.98, artic: 0.72 },
      { dir: 'open',  beats: 0.25, right: [70, 75], left: [], expr: 0.94, artic: 0.72 },
      { dir: 'open',  beats: 0.5, right: [69, 74], left: [50], expr: 0.98, artic: 0.76 },
      { dir: 'open',  beats: 0.25, right: [69], left: [38, 57], expr: 0.98, artic: 0.72 },
      { dir: 'open',  beats: 0.25, right: [70], left: [], expr: 0.94, artic: 0.72 },
      { dir: 'open',  beats: 0.25, right: [74], left: [58], expr: 0.98, artic: 0.72 },
      { dir: 'open',  beats: 0.25, right: [69], left: [], expr: 0.94, artic: 0.72 },
      { dir: 'open',  beats: 0.5, right: [67], left: [57], expr: 0.98, artic: 0.76 },
      { dir: 'close', beats: 0.5, right: [81, 86], left: [38, 50], expr: 0.98, artic: 0.76 },
      { dir: 'close', beats: 0.5, right: [], left: [57], expr: 0.86, artic: 0.76 },
      { dir: 'close', beats: 0.5, right: [], left: [50], expr: 0.86, artic: 0.76 },
      { dir: 'close', beats: 0.5, right: [], left: [57], expr: 0.86, artic: 0.76 },
      { dir: 'close', beats: 0.5, right: [], left: [50], expr: 0.86, artic: 0.76 },
      { dir: 'close', beats: 0.5, right: [], left: [57], expr: 0.86, artic: 0.76 },
      { dir: 'close', beats: 0.5, right: [], left: [50], expr: 0.86, artic: 0.76 },
      { dir: 'close', beats: 0.25, right: [79, 84], left: [57], expr: 0.98, artic: 0.72 },
      { dir: 'close', beats: 0.25, right: [73, 80], left: [], expr: 0.94, artic: 0.72 },
      { dir: 'close', beats: 0.5, right: [81, 86], left: [38, 50], expr: 0.98, artic: 0.76 },
      { dir: 'close', beats: 0.5, right: [], left: [57], expr: 0.86, artic: 0.76 },
      { dir: 'close', beats: 0.5, right: [], left: [50], expr: 0.86, artic: 0.76 },
      { dir: 'close', beats: 0.5, right: [], left: [57], expr: 0.86, artic: 0.76 },
      { dir: 'close', beats: 0.5, right: [], left: [50], expr: 0.86, artic: 0.76 },
      { dir: 'close', beats: 0.5, right: [], left: [57], expr: 0.86, artic: 0.76 },
      { dir: 'close', beats: 0.5, right: [], left: [50], expr: 0.86, artic: 0.76 },
      { dir: 'close', beats: 0.5, right: [], left: [57], expr: 0.86, artic: 0.76 },
      { dir: 'open',  beats: 0.5, right: [69, 74], left: [38, 50], expr: 0.98, artic: 0.76, tip: '¡HIMNO DEL CAMPEÓN MUNDIAL! Eb Mayor' },
      { dir: 'open',  beats: 0.5, right: [], left: [57], expr: 0.86, artic: 0.76 },
      { dir: 'open',  beats: 0.5, right: [], left: [50], expr: 0.86, artic: 0.76 },
      { dir: 'open',  beats: 0.5, right: [], left: [57], expr: 0.86, artic: 0.76 },
      { dir: 'open',  beats: 0.25, right: [62, 69], left: [50], expr: 0.98, artic: 0.72 },
      { dir: 'open',  beats: 0.25, right: [62, 69], left: [], expr: 0.94, artic: 0.72 },
      { dir: 'open',  beats: 0.25, right: [62, 69], left: [57], expr: 0.98, artic: 0.72 },
      { dir: 'open',  beats: 0.25, right: [62, 65], left: [], expr: 0.94, artic: 0.72 },
      { dir: 'open',  beats: 0.5, right: [62, 69], left: [50], expr: 0.98, artic: 0.76 },
      { dir: 'open',  beats: 0.25, right: [72], left: [57], expr: 0.98, artic: 0.72 },
      { dir: 'open',  beats: 0.25, right: [74], left: [], expr: 0.94, artic: 0.72 },
      { dir: 'open',  beats: 0.5, right: [70, 75], left: [39, 51], expr: 0.98, artic: 0.76 },
      { dir: 'open',  beats: 0.5, right: [70], left: [58], expr: 0.98, artic: 0.76 },
      { dir: 'open',  beats: 0.5, right: [75], left: [51], expr: 0.98, artic: 0.76 },
      { dir: 'open',  beats: 0.5, right: [79], left: [58], expr: 0.98, artic: 0.76 },
      { dir: 'open',  beats: 0.5, right: [75], left: [51], expr: 0.98, artic: 0.76 },
      { dir: 'open',  beats: 0.5, right: [79], left: [58], expr: 0.98, artic: 0.76 },
      { dir: 'open',  beats: 0.5, right: [82], left: [51], expr: 0.98, artic: 0.76 },
      { dir: 'open',  beats: 0.5, right: [75], left: [58], expr: 0.98, artic: 0.76 },
      { dir: 'close', beats: 0.5, right: [79, 82], left: [43, 51], expr: 0.98, artic: 0.76 },
      { dir: 'close', beats: 0.5, right: [], left: [55], expr: 0.86, artic: 0.76 },
      { dir: 'close', beats: 0.5, right: [67], left: [51], expr: 0.98, artic: 0.76 },
      { dir: 'close', beats: 0.25, right: [78, 81], left: [55], expr: 0.98, artic: 0.72 },
      { dir: 'close', beats: 0.25, right: [77, 80], left: [], expr: 0.94, artic: 0.72 },
      { dir: 'close', beats: 0.5, right: [75, 79], left: [51], expr: 0.98, artic: 0.76 },
      { dir: 'close', beats: 0.5, right: [], left: [55], expr: 0.86, artic: 0.76 },
      { dir: 'close', beats: 0.5, right: [], left: [51], expr: 0.86, artic: 0.76 },
      { dir: 'close', beats: 0.5, right: [], left: [55], expr: 0.86, artic: 0.76 },
      { dir: 'close', beats: 0.5, right: [77, 81], left: [41, 53], expr: 0.98, artic: 0.76 },
      { dir: 'close', beats: 0.5, right: [], left: [60], expr: 0.86, artic: 0.76 },
      { dir: 'close', beats: 0.5, right: [], left: [53], expr: 0.86, artic: 0.76 },
      { dir: 'close', beats: 0.5, right: [], left: [60], expr: 0.86, artic: 0.76 },
      { dir: 'close', beats: 0.5, right: [], left: [53], expr: 0.86, artic: 0.76 },
      { dir: 'close', beats: 0.5, right: [], left: [60], expr: 0.86, artic: 0.76 },
      { dir: 'close', beats: 0.5, right: [], left: [53], expr: 0.86, artic: 0.76 },
      { dir: 'close', beats: 0.25, right: [77], left: [60], expr: 0.98, artic: 0.72 },
      { dir: 'close', beats: 0.25, right: [79], left: [], expr: 0.94, artic: 0.72 },
      { dir: 'open',  beats: 0.5, right: [77, 81], left: [45, 53], expr: 0.98, artic: 0.76, tip: '¡Himno Campeón! F Mayor → Gb → Ab' },
      { dir: 'open',  beats: 0.5, right: [77], left: [60], expr: 0.98, artic: 0.76 },
      { dir: 'open',  beats: 0.5, right: [81], left: [53], expr: 0.98, artic: 0.76 },
      { dir: 'open',  beats: 0.25, right: [80, 84], left: [60], expr: 0.98, artic: 0.72 },
      { dir: 'open',  beats: 0.25, right: [74, 79], left: [], expr: 0.94, artic: 0.72 },
      { dir: 'open',  beats: 0.5, right: [77, 81], left: [41, 53], expr: 0.98, artic: 0.76 },
      { dir: 'open',  beats: 0.5, right: [72], left: [60], expr: 0.98, artic: 0.76 },
      { dir: 'open',  beats: 0.5, right: [77], left: [53], expr: 0.98, artic: 0.76 },
      { dir: 'open',  beats: 0.5, right: [84], left: [60], expr: 0.98, artic: 0.76 },
      { dir: 'open',  beats: 0.5, right: [78, 82], left: [42, 54], expr: 0.98, artic: 0.76 },
      { dir: 'open',  beats: 0.5, right: [], left: [49], expr: 0.86, artic: 0.76 },
      { dir: 'open',  beats: 0.5, right: [], left: [54], expr: 0.86, artic: 0.76 },
      { dir: 'open',  beats: 0.5, right: [], left: [49], expr: 0.86, artic: 0.76 },
      { dir: 'open',  beats: 0.5, right: [77, 82], left: [54], expr: 0.98, artic: 0.76 },
      { dir: 'open',  beats: 0.5, right: [], left: [49], expr: 0.86, artic: 0.76 },
      { dir: 'open',  beats: 0.5, right: [], left: [54], expr: 0.86, artic: 0.76 },
      { dir: 'open',  beats: 0.5, right: [], left: [49], expr: 0.86, artic: 0.76 },
      { dir: 'close', beats: 0.5, right: [75, 80], left: [42, 54], expr: 0.98, artic: 0.76 },
      { dir: 'close', beats: 0.5, right: [], left: [49], expr: 0.86, artic: 0.76 },
      { dir: 'close', beats: 0.5, right: [], left: [51], expr: 0.86, artic: 0.76 },
      { dir: 'close', beats: 0.5, right: [], left: [49], expr: 0.86, artic: 0.76 },
      { dir: 'close', beats: 0.5, right: [73, 78], left: [42, 59], expr: 0.98, artic: 0.76 },
      { dir: 'close', beats: 0.5, right: [], left: [58], expr: 0.86, artic: 0.76 },
      { dir: 'close', beats: 0.5, right: [], left: [57], expr: 0.86, artic: 0.76 },
      { dir: 'close', beats: 0.5, right: [], left: [54], expr: 0.86, artic: 0.76 },
      { dir: 'close', beats: 0.5, right: [77, 84], left: [41, 53], expr: 0.98, artic: 0.76 },
      { dir: 'close', beats: 0.5, right: [], left: [60], expr: 0.86, artic: 0.76 },
      { dir: 'close', beats: 0.5, right: [], left: [53], expr: 0.86, artic: 0.76 },
      { dir: 'close', beats: 0.5, right: [], left: [60], expr: 0.86, artic: 0.76 },
      { dir: 'close', beats: 0.5, right: [], left: [53], expr: 0.86, artic: 0.76 },
      { dir: 'close', beats: 0.5, right: [], left: [60], expr: 0.86, artic: 0.76 },
      { dir: 'close', beats: 0.5, right: [], left: [53], expr: 0.86, artic: 0.76 },
      { dir: 'close', beats: 0.25, right: [77], left: [60], expr: 0.98, artic: 0.72 },
      { dir: 'close', beats: 0.25, right: [79], left: [], expr: 0.94, artic: 0.72 },
      { dir: 'open',  beats: 0.5, right: [72, 81], left: [48, 53], expr: 0.98, artic: 0.76, tip: '¡Himno Campeón! F → Eb Glorioso' },
      { dir: 'open',  beats: 0.5, right: [77], left: [60], expr: 0.98, artic: 0.76 },
      { dir: 'open',  beats: 0.5, right: [81], left: [53], expr: 0.98, artic: 0.76 },
      { dir: 'open',  beats: 0.5, right: [84], left: [60], expr: 0.98, artic: 0.76 },
      { dir: 'open',  beats: 0.5, right: [81], left: [41, 53], expr: 0.98, artic: 0.76 },
      { dir: 'open',  beats: 0.5, right: [77], left: [60], expr: 0.98, artic: 0.76 },
      { dir: 'open',  beats: 0.5, right: [72], left: [53], expr: 0.98, artic: 0.76 },
      { dir: 'open',  beats: 0.5, right: [81], left: [52], expr: 0.98, artic: 0.76 },
      { dir: 'open',  beats: 0.5, right: [75, 82], left: [39, 51], expr: 0.98, artic: 0.76 },
      { dir: 'open',  beats: 0.5, right: [81], left: [58], expr: 0.98, artic: 0.76 },
      { dir: 'open',  beats: 0.5, right: [79], left: [51], expr: 0.98, artic: 0.76 },
      { dir: 'open',  beats: 0.5, right: [81], left: [58], expr: 0.98, artic: 0.76 },
      { dir: 'open',  beats: 0.5, right: [82], left: [51], expr: 0.98, artic: 0.76 },
      { dir: 'open',  beats: 0.5, right: [79], left: [58], expr: 0.98, artic: 0.76 },
      { dir: 'open',  beats: 0.5, right: [86], left: [51], expr: 0.98, artic: 0.76 },
      { dir: 'open',  beats: 0.5, right: [82], left: [58], expr: 0.98, artic: 0.76 },
      { dir: 'close', beats: 0.5, right: [79, 82], left: [43, 51], expr: 0.98, artic: 0.76 },
      { dir: 'close', beats: 0.5, right: [81], left: [58], expr: 0.98, artic: 0.76 },
      { dir: 'close', beats: 0.5, right: [79], left: [51], expr: 0.98, artic: 0.76 },
      { dir: 'close', beats: 0.5, right: [81], left: [58], expr: 0.98, artic: 0.76 },
      { dir: 'close', beats: 0.5, right: [75, 82], left: [51], expr: 0.98, artic: 0.76 },
      { dir: 'close', beats: 0.5, right: [79], left: [58], expr: 0.98, artic: 0.76 },
      { dir: 'close', beats: 0.5, right: [86], left: [51], expr: 0.98, artic: 0.76 },
      { dir: 'close', beats: 0.5, right: [82], left: [58], expr: 0.98, artic: 0.76 },
      { dir: 'close', beats: 0.5, right: [72, 79], left: [48], expr: 0.98, artic: 0.76 },
      { dir: 'close', beats: 0.5, right: [], left: [53], expr: 0.86, artic: 0.76 },
      { dir: 'close', beats: 0.5, right: [], left: [55], expr: 0.86, artic: 0.76 },
      { dir: 'close', beats: 0.5, right: [], left: [48], expr: 0.86, artic: 0.76 },
      { dir: 'close', beats: 0.5, right: [72, 78], left: [48], expr: 0.98, artic: 0.76 },
      { dir: 'close', beats: 0.5, right: [], left: [55], expr: 0.86, artic: 0.76 },
      { dir: 'close', beats: 0.5, right: [], left: [48], expr: 0.86, artic: 0.76 },
      { dir: 'close', beats: 0.25, right: [], left: [48, 55], expr: 0.86, artic: 0.72 },
      { dir: 'close', beats: 0.25, right: [], left: [48], expr: 0.86, artic: 0.72 },
      { dir: 'open',  beats: 0.5, right: [72, 77], left: [48], expr: 0.98, artic: 0.76, tip: '¡GRAN CLÍMAX FINAL!' },
      { dir: 'open',  beats: 0.5, right: [], left: [55], expr: 0.86, artic: 0.76 },
      { dir: 'open',  beats: 0.5, right: [], left: [48], expr: 0.86, artic: 0.76 },
      { dir: 'open',  beats: 0.5, right: [], left: [55], expr: 0.86, artic: 0.76 },
      { dir: 'open',  beats: 0.5, right: [67, 74], left: [48], expr: 0.98, artic: 0.76 },
      { dir: 'open',  beats: 0.5, right: [], left: [55], expr: 0.86, artic: 0.76 },
      { dir: 'open',  beats: 0.5, right: [], left: [48], expr: 0.86, artic: 0.76 },
      { dir: 'open',  beats: 0.5, right: [], left: [55], expr: 0.86, artic: 0.76 },
      { dir: 'open',  beats: 0.5, right: [67, 73], left: [39, 51], expr: 0.98, artic: 0.76 },
      { dir: 'open',  beats: 0.5, right: [], left: [58], expr: 0.86, artic: 0.76 },
      { dir: 'open',  beats: 0.5, right: [67, 74], left: [51], expr: 0.98, artic: 0.76 },
      { dir: 'open',  beats: 0.5, right: [], left: [58], expr: 0.86, artic: 0.76 },
      { dir: 'open',  beats: 0.5, right: [], left: [51], expr: 0.86, artic: 0.76 },
      { dir: 'open',  beats: 0.5, right: [], left: [58], expr: 0.86, artic: 0.76 },
      { dir: 'open',  beats: 0.5, right: [], left: [51], expr: 0.86, artic: 0.76 },
      { dir: 'open',  beats: 0.25, right: [], left: [39, 58], expr: 0.86, artic: 0.72 },
      { dir: 'open',  beats: 0.25, right: [], left: [39], expr: 0.86, artic: 0.72 },
      { dir: 'close', beats: 0.5, right: [72, 77], left: [51], expr: 0.98, artic: 0.76 },
      { dir: 'close', beats: 0.5, right: [], left: [58], expr: 0.86, artic: 0.76 },
      { dir: 'close', beats: 0.5, right: [], left: [51], expr: 0.86, artic: 0.76 },
      { dir: 'close', beats: 0.5, right: [], left: [58], expr: 0.86, artic: 0.76 },
      { dir: 'close', beats: 0.5, right: [68, 75], left: [49, 51], expr: 0.98, artic: 0.76 },
      { dir: 'close', beats: 0.5, right: [], left: [58], expr: 0.86, artic: 0.76 },
      { dir: 'close', beats: 0.5, right: [], left: [51], expr: 0.86, artic: 0.76 },
      { dir: 'close', beats: 0.25, right: [], left: [58], expr: 0.86, artic: 0.72 },
      { dir: 'close', beats: 0.25, right: [79, 81], left: [], expr: 0.94, artic: 0.72 },
      { dir: 'close', beats: 0.5, right: [83, 84], left: [48], expr: 0.98, artic: 0.76 },
      { dir: 'close', beats: 0.5, right: [], left: [55], expr: 0.86, artic: 0.76 },
      { dir: 'close', beats: 0.5, right: [], left: [48], expr: 0.86, artic: 0.76 },
      { dir: 'close', beats: 0.5, right: [], left: [55], expr: 0.86, artic: 0.76 },
      { dir: 'close', beats: 0.5, right: [78, 83], left: [48], expr: 0.98, artic: 0.76 },
      { dir: 'close', beats: 0.5, right: [], left: [55], expr: 0.86, artic: 0.76 },
      { dir: 'close', beats: 0.5, right: [], left: [48], expr: 0.86, artic: 0.76 },
      { dir: 'close', beats: 0.25, right: [], left: [48, 55], expr: 0.86, artic: 0.72 },
      { dir: 'close', beats: 0.25, right: [], left: [48], expr: 0.86, artic: 0.72 },
      { dir: 'open',  beats: 0.5, right: [77, 82], left: [48], expr: 0.98, artic: 0.76 },
      { dir: 'open',  beats: 0.5, right: [], left: [55], expr: 0.86, artic: 0.76 },
      { dir: 'open',  beats: 0.5, right: [], left: [48], expr: 0.86, artic: 0.76 },
      { dir: 'open',  beats: 0.5, right: [], left: [55], expr: 0.86, artic: 0.76 },
      { dir: 'open',  beats: 0.5, right: [74, 79], left: [48], expr: 0.98, artic: 0.76 },
      { dir: 'open',  beats: 0.5, right: [], left: [49], expr: 0.86, artic: 0.76 },
      { dir: 'open',  beats: 0.5, right: [], left: [51], expr: 0.86, artic: 0.76 },
      { dir: 'open',  beats: 0.5, right: [], left: [50], expr: 0.86, artic: 0.76 },
      { dir: 'open',  beats: 0.5, right: [73, 78], left: [39, 51], expr: 0.98, artic: 0.76 },
      { dir: 'open',  beats: 0.5, right: [], left: [58], expr: 0.86, artic: 0.76 },
      { dir: 'open',  beats: 0.5, right: [74, 79], left: [51], expr: 0.98, artic: 0.76 },
      { dir: 'open',  beats: 0.5, right: [], left: [58], expr: 0.86, artic: 0.76 },
      { dir: 'open',  beats: 0.5, right: [], left: [51], expr: 0.86, artic: 0.76 },
      { dir: 'open',  beats: 0.5, right: [], left: [58], expr: 0.86, artic: 0.76 },
      { dir: 'open',  beats: 0.5, right: [], left: [51], expr: 0.86, artic: 0.76 },
      { dir: 'open',  beats: 0.25, right: [], left: [39, 58], expr: 0.86, artic: 0.72 },
      { dir: 'open',  beats: 0.25, right: [], left: [39], expr: 0.86, artic: 0.72 },
      { dir: 'close', beats: 0.5, right: [77, 82], left: [51], expr: 0.98, artic: 0.76 },
      { dir: 'close', beats: 0.5, right: [], left: [58], expr: 0.86, artic: 0.76 },
      { dir: 'close', beats: 0.5, right: [], left: [51], expr: 0.86, artic: 0.76 },
      { dir: 'close', beats: 0.5, right: [], left: [58], expr: 0.86, artic: 0.76 },
      { dir: 'close', beats: 0.5, right: [73, 80], left: [49, 51], expr: 0.98, artic: 0.76 },
      { dir: 'close', beats: 0.5, right: [], left: [58], expr: 0.86, artic: 0.76 },
      { dir: 'close', beats: 0.5, right: [], left: [50], expr: 0.86, artic: 0.76 },
      { dir: 'close', beats: 0.5, right: [], left: [49], expr: 0.86, artic: 0.76 },
      { dir: 'close', beats: 0.25, right: [79, 84], left: [48], expr: 0.98, artic: 0.72 },
      { dir: 'close', beats: 1.75, right: [], left: [48], expr: 0.86, artic: 0.84 },
      { dir: 'close', beats: 0.25, right: [], left: [48], expr: 0.86, artic: 0.72 },
      { dir: 'close', beats: 1.75, right: [], left: [48], expr: 0.86, artic: 0.84 },
      { dir: 'open',  beats: 0.25, right: [72, 78], left: [48], expr: 0.98, artic: 0.72 },
      { dir: 'open',  beats: 0.75, right: [], left: [48], expr: 0.86, artic: 0.76 },
      { dir: 'open',  beats: 1.0, right: [72, 79], left: [], expr: 0.94, artic: 0.84 },
      { dir: 'open',  beats: 0.25, right: [], left: [48], expr: 0.86, artic: 0.72 },
      { dir: 'open',  beats: 1.75, right: [], left: [48], expr: 0.86, artic: 0.84 },
      { dir: 'open',  beats: 0.25, right: [79, 84], left: [48], expr: 0.98, artic: 0.72, tip: '¡TEMA PRINCIPAL REPETIDO! (Momento exacto del video · Loop)' },
      { dir: 'open',  beats: 1.75, right: [], left: [48], expr: 0.86, artic: 0.84 },
      { dir: 'open',  beats: 0.25, right: [78, 83], left: [47], expr: 0.98, artic: 0.72 },
      { dir: 'open',  beats: 1.75, right: [], left: [47], expr: 0.86, artic: 0.84 },
      { dir: 'close', beats: 0.25, right: [77, 82], left: [46], expr: 0.98, artic: 0.72 },
      { dir: 'close', beats: 1.75, right: [], left: [46], expr: 0.86, artic: 0.84 },
      { dir: 'close', beats: 0.25, right: [74, 79], left: [43, 50], expr: 0.98, artic: 0.72 },
      { dir: 'close', beats: 1.75, right: [], left: [50], expr: 0.86, artic: 0.84 },
      { dir: 'close', beats: 1.0, right: [73, 78], left: [42], expr: 0.98, artic: 0.84 },
      { dir: 'close', beats: 0.5, right: [74, 79], left: [43], expr: 0.98, artic: 0.76 },
      { dir: 'close', beats: 0.5, right: [], left: [50], expr: 0.86, artic: 0.76 },
      { dir: 'close', beats: 0.5, right: [], left: [43], expr: 0.86, artic: 0.76 },
      { dir: 'close', beats: 0.5, right: [], left: [50], expr: 0.86, artic: 0.76 },
      { dir: 'close', beats: 0.5, right: [], left: [43], expr: 0.86, artic: 0.76 },
      { dir: 'close', beats: 0.5, right: [], left: [50], expr: 0.86, artic: 0.76 },
      { dir: 'open',  beats: 0.25, right: [58, 67], left: [43], expr: 0.98, artic: 0.72 },
      { dir: 'open',  beats: 0.25, right: [66, 69], left: [], expr: 0.94, artic: 0.72 },
      { dir: 'open',  beats: 0.25, right: [62, 67], left: [50], expr: 0.98, artic: 0.72 },
      { dir: 'open',  beats: 0.25, right: [58, 67], left: [], expr: 0.94, artic: 0.72 },
      { dir: 'open',  beats: 0.25, right: [60, 69], left: [43], expr: 0.98, artic: 0.72 },
      { dir: 'open',  beats: 0.25, right: [58, 67], left: [], expr: 0.94, artic: 0.72 },
      { dir: 'open',  beats: 0.25, right: [66, 69], left: [50], expr: 0.98, artic: 0.72 },
      { dir: 'open',  beats: 0.25, right: [60, 69], left: [], expr: 0.94, artic: 0.72 },
      { dir: 'open',  beats: 0.25, right: [58, 62], left: [43], expr: 0.98, artic: 0.72 },
      { dir: 'open',  beats: 0.25, right: [60, 69], left: [], expr: 0.94, artic: 0.72 },
      { dir: 'open',  beats: 0.25, right: [58, 67], left: [50], expr: 0.98, artic: 0.72 },
      { dir: 'open',  beats: 0.25, right: [58, 62], left: [], expr: 0.94, artic: 0.72 },
      { dir: 'open',  beats: 0.25, right: [60, 63], left: [43], expr: 0.98, artic: 0.72 },
      { dir: 'open',  beats: 0.25, right: [58, 67], left: [], expr: 0.94, artic: 0.72 },
      { dir: 'open',  beats: 0.25, right: [58, 62], left: [50], expr: 0.98, artic: 0.72 },
      { dir: 'open',  beats: 0.25, right: [63, 67], left: [], expr: 0.94, artic: 0.72 },
    ],
  },

  zelda_kotake_koume: {
    title: "Kotake & Koume's Theme - The Legend of Zelda: Ocarina of Time [V1.0]",
    subtitle: 'Koji Kondo · Transcripción exacta nota por nota (105 BPM) con repetición exacta del coro en el compás 23 (Loop sin repetir intro)',
    bpm: 105,
    timeSig: '4/4',
    loopStartStep: 68,
    steps: [
      { dir: 'open',  beats: 0.25, right: [], left: [40], expr: 0.94, artic: 0.72, tip: 'Intro Flamenco · Kotake & Koume' },
      { dir: 'open',  beats: 0.125, right: [64], left: [52, 57], expr: 0.94, artic: 0.72 },
      { dir: 'open',  beats: 0.25, right: [64], left: [52, 57], expr: 0.94, artic: 0.72 },
      { dir: 'open',  beats: 0.25, right: [64], left: [52, 57], expr: 0.94, artic: 0.72 },
      { dir: 'open',  beats: 0.25, right: [64], left: [52, 57], expr: 0.94, artic: 0.72 },
      { dir: 'open',  beats: 0.5, right: [64], left: [52, 57], expr: 0.94, artic: 0.72 },
      { dir: 'open',  beats: 0.25, right: [64], left: [52, 57], expr: 0.94, artic: 0.72 },
      { dir: 'open',  beats: 0.125, right: [64], left: [52, 57], expr: 0.94, artic: 0.72 },
      { dir: 'open',  beats: 1.0, right: [64], left: [52, 57], expr: 0.94, artic: 0.72 },
      { dir: 'open',  beats: 0.125, right: [65], left: [53, 57], expr: 0.94, artic: 0.72 },
      { dir: 'open',  beats: 0.125, right: [65], left: [53, 57], expr: 0.94, artic: 0.72 },
      { dir: 'open',  beats: 1.375, right: [65], left: [53, 57], expr: 0.94, artic: 0.72 },
      { dir: 'open',  beats: 0.5, right: [], left: [45], expr: 0.86, artic: 0.68, tip: 'Groove Bajo Caminante (Am→B→C→D)' },
      { dir: 'open',  beats: 1.5, right: [], left: [48, 57], expr: 0.86, artic: 0.68 },
      { dir: 'open',  beats: 0.5, right: [], left: [47], expr: 0.86, artic: 0.68 },
      { dir: 'open',  beats: 1.5, right: [], left: [50, 59], expr: 0.86, artic: 0.68 },
      { dir: 'close', beats: 0.5, right: [], left: [48], expr: 0.86, artic: 0.68 },
      { dir: 'close', beats: 1.5, right: [], left: [52, 60], expr: 0.86, artic: 0.68 },
      { dir: 'close', beats: 0.5, right: [], left: [38, 50], expr: 0.86, artic: 0.68 },
      { dir: 'close', beats: 1.5, right: [], left: [53, 62], expr: 0.86, artic: 0.68 },
      { dir: 'open',  beats: 0.5, right: [], left: [45], expr: 0.86, artic: 0.68 },
      { dir: 'open',  beats: 1.5, right: [], left: [48, 57], expr: 0.86, artic: 0.68 },
      { dir: 'open',  beats: 0.5, right: [], left: [47], expr: 0.86, artic: 0.68 },
      { dir: 'open',  beats: 1.5, right: [], left: [50, 59], expr: 0.86, artic: 0.68 },
      { dir: 'close', beats: 0.5, right: [], left: [48], expr: 0.86, artic: 0.68 },
      { dir: 'close', beats: 1.5, right: [], left: [52, 60], expr: 0.86, artic: 0.68 },
      { dir: 'close', beats: 0.5, right: [], left: [38, 50], expr: 0.86, artic: 0.68 },
      { dir: 'close', beats: 1.5, right: [], left: [53, 62], expr: 0.86, artic: 0.68 },
      { dir: 'open',  beats: 0.5, right: [69], left: [45], expr: 0.96, artic: 0.82, tip: '¡Coro Principal Kotake & Koume! (Vuelta 1)' },
      { dir: 'open',  beats: 0.5, right: [72], left: [48, 57], expr: 0.96, artic: 0.82 },
      { dir: 'open',  beats: 0.25, right: [71], left: [45], expr: 0.96, artic: 0.76 },
      { dir: 'open',  beats: 0.25, right: [72], left: [], expr: 0.96, artic: 0.76 },
      { dir: 'open',  beats: 0.25, right: [71], left: [48, 57], expr: 0.96, artic: 0.76 },
      { dir: 'open',  beats: 0.25, right: [69], left: [], expr: 0.96, artic: 0.76 },
      { dir: 'open',  beats: 0.5, right: [68], left: [47], expr: 0.96, artic: 0.82 },
      { dir: 'open',  beats: 0.5, right: [71], left: [50, 59], expr: 0.96, artic: 0.82 },
      { dir: 'open',  beats: 0.5, right: [77], left: [47], expr: 0.96, artic: 0.82 },
      { dir: 'open',  beats: 0.5, right: [], left: [50, 59], expr: 0.84, artic: 0.82 },
      { dir: 'close', beats: 0.5, right: [76], left: [45], expr: 0.96, artic: 0.82 },
      { dir: 'close', beats: 0.5, right: [80], left: [48, 57], expr: 0.96, artic: 0.82 },
      { dir: 'close', beats: 0.25, right: [77], left: [45], expr: 0.96, artic: 0.76 },
      { dir: 'close', beats: 0.25, right: [80], left: [], expr: 0.96, artic: 0.76 },
      { dir: 'close', beats: 0.25, right: [77], left: [48, 57], expr: 0.96, artic: 0.76 },
      { dir: 'close', beats: 0.25, right: [76], left: [], expr: 0.96, artic: 0.76 },
      { dir: 'close', beats: 0.5, right: [74], left: [47], expr: 0.96, artic: 0.82 },
      { dir: 'close', beats: 0.5, right: [77], left: [50, 59], expr: 0.96, artic: 0.82 },
      { dir: 'close', beats: 0.5, right: [71], left: [47], expr: 0.96, artic: 0.82 },
      { dir: 'close', beats: 0.5, right: [], left: [50, 59], expr: 0.84, artic: 0.82 },
      { dir: 'open',  beats: 0.5, right: [69], left: [45], expr: 0.96, artic: 0.82, tip: 'Coro Principal (Vuelta 2)' },
      { dir: 'open',  beats: 0.5, right: [72], left: [48, 57], expr: 0.96, artic: 0.82 },
      { dir: 'open',  beats: 0.25, right: [71], left: [45], expr: 0.96, artic: 0.76 },
      { dir: 'open',  beats: 0.25, right: [72], left: [], expr: 0.96, artic: 0.76 },
      { dir: 'open',  beats: 0.25, right: [71], left: [48, 57], expr: 0.96, artic: 0.76 },
      { dir: 'open',  beats: 0.25, right: [69], left: [], expr: 0.96, artic: 0.76 },
      { dir: 'open',  beats: 0.5, right: [68], left: [47], expr: 0.96, artic: 0.82 },
      { dir: 'open',  beats: 0.5, right: [71], left: [50, 59], expr: 0.96, artic: 0.82 },
      { dir: 'open',  beats: 0.5, right: [77], left: [47], expr: 0.96, artic: 0.82 },
      { dir: 'open',  beats: 0.5, right: [], left: [50, 59], expr: 0.84, artic: 0.82 },
      { dir: 'close', beats: 0.5, right: [76], left: [45], expr: 0.96, artic: 0.82 },
      { dir: 'close', beats: 0.5, right: [80], left: [48, 57], expr: 0.96, artic: 0.82 },
      { dir: 'close', beats: 0.25, right: [77], left: [45], expr: 0.96, artic: 0.76 },
      { dir: 'close', beats: 0.25, right: [80], left: [], expr: 0.96, artic: 0.76 },
      { dir: 'close', beats: 0.25, right: [77], left: [48, 57], expr: 0.96, artic: 0.76 },
      { dir: 'close', beats: 0.25, right: [76], left: [], expr: 0.96, artic: 0.76 },
      { dir: 'close', beats: 0.5, right: [74], left: [47], expr: 0.96, artic: 0.82 },
      { dir: 'close', beats: 0.5, right: [77], left: [50, 59], expr: 0.96, artic: 0.82 },
      { dir: 'close', beats: 0.5, right: [71], left: [47], expr: 0.96, artic: 0.82 },
      { dir: 'close', beats: 0.5, right: [], left: [50, 59], expr: 0.84, artic: 0.82 },
      { dir: 'open',  beats: 0.5, right: [], left: [45], expr: 0.84, artic: 0.82, tip: 'Sección B · Brujas Juguetonas' },
      { dir: 'open',  beats: 0.25, right: [72], left: [48, 57], expr: 0.96, artic: 0.76 },
      { dir: 'open',  beats: 0.25, right: [71], left: [], expr: 0.96, artic: 0.76 },
      { dir: 'open',  beats: 0.25, right: [72], left: [], expr: 0.96, artic: 0.76 },
      { dir: 'open',  beats: 0.25, right: [71], left: [], expr: 0.96, artic: 0.76 },
      { dir: 'open',  beats: 0.25, right: [69], left: [], expr: 0.96, artic: 0.76 },
      { dir: 'open',  beats: 0.25, right: [68], left: [], expr: 0.96, artic: 0.76 },
      { dir: 'open',  beats: 0.5, right: [69], left: [47], expr: 0.96, artic: 0.82 },
      { dir: 'open',  beats: 0.25, right: [71], left: [50, 59], expr: 0.96, artic: 0.76 },
      { dir: 'open',  beats: 0.25, right: [72], left: [], expr: 0.96, artic: 0.76 },
      { dir: 'open',  beats: 0.25, right: [74], left: [], expr: 0.96, artic: 0.76 },
      { dir: 'open',  beats: 0.25, right: [72], left: [], expr: 0.96, artic: 0.76 },
      { dir: 'open',  beats: 0.25, right: [71], left: [], expr: 0.96, artic: 0.76 },
      { dir: 'open',  beats: 0.25, right: [72], left: [], expr: 0.96, artic: 0.76 },
      { dir: 'close', beats: 0.5, right: [71], left: [45], expr: 0.96, artic: 0.82 },
      { dir: 'close', beats: 0.25, right: [74], left: [48, 57], expr: 0.96, artic: 0.76 },
      { dir: 'close', beats: 0.25, right: [72], left: [], expr: 0.96, artic: 0.76 },
      { dir: 'close', beats: 0.25, right: [74], left: [], expr: 0.96, artic: 0.76 },
      { dir: 'close', beats: 0.25, right: [72], left: [], expr: 0.96, artic: 0.76 },
      { dir: 'close', beats: 0.25, right: [71], left: [], expr: 0.96, artic: 0.76 },
      { dir: 'close', beats: 0.25, right: [72], left: [], expr: 0.96, artic: 0.76 },
      { dir: 'close', beats: 0.5, right: [69], left: [47], expr: 0.96, artic: 0.82 },
      { dir: 'close', beats: 0.25, right: [76], left: [50, 59], expr: 0.96, artic: 0.76 },
      { dir: 'close', beats: 0.25, right: [77], left: [], expr: 0.96, artic: 0.76 },
      { dir: 'close', beats: 0.25, right: [80], left: [], expr: 0.96, artic: 0.76 },
      { dir: 'close', beats: 0.25, right: [77], left: [], expr: 0.96, artic: 0.76 },
      { dir: 'close', beats: 0.25, right: [76], left: [], expr: 0.96, artic: 0.76 },
      { dir: 'close', beats: 0.25, right: [77], left: [], expr: 0.96, artic: 0.76 },
      { dir: 'open',  beats: 0.5, right: [76], left: [45], expr: 0.96, artic: 0.82, tip: 'Sección B · Respuesta' },
      { dir: 'open',  beats: 0.25, right: [72], left: [48, 57], expr: 0.96, artic: 0.76 },
      { dir: 'open',  beats: 0.25, right: [71], left: [], expr: 0.96, artic: 0.76 },
      { dir: 'open',  beats: 0.25, right: [72], left: [], expr: 0.96, artic: 0.76 },
      { dir: 'open',  beats: 0.25, right: [71], left: [], expr: 0.96, artic: 0.76 },
      { dir: 'open',  beats: 0.25, right: [69], left: [], expr: 0.96, artic: 0.76 },
      { dir: 'open',  beats: 0.25, right: [68], left: [], expr: 0.96, artic: 0.76 },
      { dir: 'open',  beats: 0.5, right: [69], left: [47], expr: 0.96, artic: 0.82 },
      { dir: 'open',  beats: 0.25, right: [71], left: [50, 59], expr: 0.96, artic: 0.76 },
      { dir: 'open',  beats: 0.25, right: [72], left: [], expr: 0.96, artic: 0.76 },
      { dir: 'open',  beats: 0.25, right: [74], left: [], expr: 0.96, artic: 0.76 },
      { dir: 'open',  beats: 0.25, right: [72], left: [], expr: 0.96, artic: 0.76 },
      { dir: 'open',  beats: 0.25, right: [71], left: [], expr: 0.96, artic: 0.76 },
      { dir: 'open',  beats: 0.25, right: [72], left: [], expr: 0.96, artic: 0.76 },
      { dir: 'close', beats: 0.5, right: [71], left: [45], expr: 0.96, artic: 0.82 },
      { dir: 'close', beats: 0.25, right: [74], left: [48, 57], expr: 0.96, artic: 0.76 },
      { dir: 'close', beats: 0.25, right: [72], left: [], expr: 0.96, artic: 0.76 },
      { dir: 'close', beats: 0.25, right: [74], left: [], expr: 0.96, artic: 0.76 },
      { dir: 'close', beats: 0.25, right: [72], left: [], expr: 0.96, artic: 0.76 },
      { dir: 'close', beats: 0.25, right: [71], left: [], expr: 0.96, artic: 0.76 },
      { dir: 'close', beats: 0.25, right: [72], left: [], expr: 0.96, artic: 0.76 },
      { dir: 'close', beats: 0.5, right: [71], left: [47], expr: 0.96, artic: 0.82 },
      { dir: 'close', beats: 0.25, right: [76], left: [50, 59], expr: 0.96, artic: 0.76 },
      { dir: 'close', beats: 0.25, right: [77], left: [], expr: 0.96, artic: 0.76 },
      { dir: 'close', beats: 0.25, right: [80], left: [], expr: 0.96, artic: 0.76 },
      { dir: 'close', beats: 0.25, right: [77], left: [], expr: 0.96, artic: 0.76 },
      { dir: 'close', beats: 0.25, right: [80], left: [], expr: 0.96, artic: 0.76 },
      { dir: 'close', beats: 0.25, right: [77], left: [], expr: 0.96, artic: 0.76 },
      { dir: 'open',  beats: 0.25, right: [83], left: [45], expr: 0.96, artic: 0.76, tip: '¡Cascada Descendente Flamenca!' },
      { dir: 'open',  beats: 0.25, right: [81], left: [], expr: 0.96, artic: 0.76 },
      { dir: 'open',  beats: 0.25, right: [80], left: [48, 57], expr: 0.96, artic: 0.76 },
      { dir: 'open',  beats: 0.25, right: [77], left: [], expr: 0.96, artic: 0.76 },
      { dir: 'open',  beats: 0.25, right: [76], left: [45], expr: 0.96, artic: 0.76 },
      { dir: 'open',  beats: 0.25, right: [74], left: [], expr: 0.96, artic: 0.76 },
      { dir: 'open',  beats: 0.25, right: [72], left: [48, 57], expr: 0.96, artic: 0.76 },
      { dir: 'open',  beats: 0.25, right: [71], left: [], expr: 0.96, artic: 0.76 },
      { dir: 'open',  beats: 0.25, right: [74], left: [47], expr: 0.96, artic: 0.76 },
      { dir: 'open',  beats: 0.25, right: [72], left: [], expr: 0.96, artic: 0.76 },
      { dir: 'open',  beats: 0.25, right: [71], left: [50, 59], expr: 0.96, artic: 0.76 },
      { dir: 'open',  beats: 0.25, right: [69], left: [], expr: 0.96, artic: 0.76 },
      { dir: 'open',  beats: 0.25, right: [68], left: [47], expr: 0.96, artic: 0.76 },
      { dir: 'open',  beats: 0.25, right: [65], left: [], expr: 0.96, artic: 0.76 },
      { dir: 'open',  beats: 0.25, right: [64], left: [50, 59], expr: 0.96, artic: 0.76 },
      { dir: 'open',  beats: 0.25, right: [62], left: [], expr: 0.96, artic: 0.76 },
      { dir: 'close', beats: 0.25, right: [], left: [45], expr: 0.84, artic: 0.76 },
      { dir: 'close', beats: 0.25, right: [72], left: [], expr: 0.96, artic: 0.76 },
      { dir: 'close', beats: 0.25, right: [71], left: [48, 57], expr: 0.96, artic: 0.76 },
      { dir: 'close', beats: 0.25, right: [69], left: [], expr: 0.96, artic: 0.76 },
      { dir: 'close', beats: 0.25, right: [68], left: [45], expr: 0.96, artic: 0.76 },
      { dir: 'close', beats: 0.25, right: [65], left: [], expr: 0.96, artic: 0.76 },
      { dir: 'close', beats: 0.25, right: [64], left: [48, 57], expr: 0.96, artic: 0.76 },
      { dir: 'close', beats: 0.25, right: [62], left: [], expr: 0.96, artic: 0.76 },
      { dir: 'close', beats: 0.25, right: [64], left: [47], expr: 0.96, artic: 0.76 },
      { dir: 'close', beats: 0.25, right: [62], left: [], expr: 0.96, artic: 0.76 },
      { dir: 'close', beats: 0.25, right: [60], left: [50, 59], expr: 0.96, artic: 0.76 },
      { dir: 'close', beats: 0.25, right: [59], left: [], expr: 0.96, artic: 0.76 },
      { dir: 'close', beats: 0.25, right: [69], left: [47], expr: 0.96, artic: 0.76 },
      { dir: 'close', beats: 0.25, right: [68], left: [], expr: 0.96, artic: 0.76 },
      { dir: 'close', beats: 0.25, right: [65], left: [50, 59], expr: 0.96, artic: 0.76 },
      { dir: 'close', beats: 0.25, right: [64], left: [], expr: 0.96, artic: 0.76 },
      { dir: 'open',  beats: 0.5, right: [], left: [45], expr: 0.84, artic: 0.82, tip: 'Subida Cromática Misteriosa' },
      { dir: 'open',  beats: 0.25, right: [69], left: [48, 57], expr: 0.96, artic: 0.76 },
      { dir: 'open',  beats: 0.25, right: [68], left: [], expr: 0.96, artic: 0.76 },
      { dir: 'open',  beats: 0.25, right: [69], left: [45], expr: 0.96, artic: 0.76 },
      { dir: 'open',  beats: 0.25, right: [68], left: [], expr: 0.96, artic: 0.76 },
      { dir: 'open',  beats: 0.25, right: [69], left: [48, 57], expr: 0.96, artic: 0.76 },
      { dir: 'open',  beats: 0.25, right: [59], left: [], expr: 0.96, artic: 0.76 },
      { dir: 'open',  beats: 0.25, right: [60], left: [47], expr: 0.96, artic: 0.76 },
      { dir: 'open',  beats: 0.25, right: [59], left: [], expr: 0.96, artic: 0.76 },
      { dir: 'open',  beats: 0.25, right: [60], left: [50, 59], expr: 0.96, artic: 0.76 },
      { dir: 'open',  beats: 0.25, right: [59], left: [], expr: 0.96, artic: 0.76 },
      { dir: 'open',  beats: 0.25, right: [60], left: [47], expr: 0.96, artic: 0.76 },
      { dir: 'open',  beats: 0.25, right: [59], left: [], expr: 0.96, artic: 0.76 },
      { dir: 'open',  beats: 0.25, right: [60], left: [50, 59], expr: 0.96, artic: 0.76 },
      { dir: 'open',  beats: 0.25, right: [62], left: [], expr: 0.96, artic: 0.76 },
      { dir: 'close', beats: 0.5, right: [], left: [45], expr: 0.84, artic: 0.82 },
      { dir: 'close', beats: 0.25, right: [64], left: [48, 57], expr: 0.96, artic: 0.76 },
      { dir: 'close', beats: 0.25, right: [62], left: [], expr: 0.96, artic: 0.76 },
      { dir: 'close', beats: 0.25, right: [64], left: [45], expr: 0.96, artic: 0.76 },
      { dir: 'close', beats: 0.25, right: [62], left: [], expr: 0.96, artic: 0.76 },
      { dir: 'close', beats: 0.25, right: [64], left: [48, 57], expr: 0.96, artic: 0.76 },
      { dir: 'close', beats: 0.25, right: [65], left: [], expr: 0.96, artic: 0.76 },
      { dir: 'close', beats: 0.25, right: [64], left: [47], expr: 0.96, artic: 0.76 },
      { dir: 'close', beats: 0.25, right: [65], left: [], expr: 0.96, artic: 0.76 },
      { dir: 'close', beats: 0.25, right: [64], left: [50, 59], expr: 0.96, artic: 0.76 },
      { dir: 'close', beats: 0.25, right: [65], left: [], expr: 0.96, artic: 0.76 },
      { dir: 'close', beats: 0.25, right: [68], left: [47], expr: 0.96, artic: 0.76 },
      { dir: 'close', beats: 0.25, right: [69], left: [], expr: 0.96, artic: 0.76 },
      { dir: 'close', beats: 0.5, right: [71], left: [50, 59], expr: 0.96, artic: 0.82 },
      { dir: 'open',  beats: 0.5, right: [], left: [45], expr: 0.84, artic: 0.82, tip: 'Clímax Twinrova · Parte 1' },
      { dir: 'open',  beats: 0.25, right: [71], left: [48, 57], expr: 0.96, artic: 0.76 },
      { dir: 'open',  beats: 0.25, right: [72], left: [], expr: 0.96, artic: 0.76 },
      { dir: 'open',  beats: 0.25, right: [71], left: [45], expr: 0.96, artic: 0.76 },
      { dir: 'open',  beats: 0.25, right: [72], left: [], expr: 0.96, artic: 0.76 },
      { dir: 'open',  beats: 0.25, right: [71], left: [48, 57], expr: 0.96, artic: 0.76 },
      { dir: 'open',  beats: 0.25, right: [69], left: [], expr: 0.96, artic: 0.76 },
      { dir: 'open',  beats: 0.25, right: [68], left: [47], expr: 0.96, artic: 0.76 },
      { dir: 'open',  beats: 0.25, right: [69], left: [], expr: 0.96, artic: 0.76 },
      { dir: 'open',  beats: 0.25, right: [68], left: [50, 59], expr: 0.96, artic: 0.76 },
      { dir: 'open',  beats: 0.25, right: [69], left: [], expr: 0.96, artic: 0.76 },
      { dir: 'open',  beats: 0.25, right: [68], left: [47], expr: 0.96, artic: 0.76 },
      { dir: 'open',  beats: 0.25, right: [65], left: [], expr: 0.96, artic: 0.76 },
      { dir: 'open',  beats: 0.25, right: [64], left: [50, 59], expr: 0.96, artic: 0.76 },
      { dir: 'open',  beats: 0.25, right: [62], left: [], expr: 0.96, artic: 0.76 },
      { dir: 'close', beats: 0.25, right: [], left: [45], expr: 0.84, artic: 0.76 },
      { dir: 'close', beats: 0.25, right: [64], left: [], expr: 0.96, artic: 0.76 },
      { dir: 'close', beats: 0.25, right: [71], left: [48, 57], expr: 0.96, artic: 0.76 },
      { dir: 'close', beats: 0.25, right: [72], left: [], expr: 0.96, artic: 0.76 },
      { dir: 'close', beats: 0.25, right: [71], left: [45], expr: 0.96, artic: 0.76 },
      { dir: 'close', beats: 0.25, right: [72], left: [], expr: 0.96, artic: 0.76 },
      { dir: 'close', beats: 0.25, right: [71], left: [48, 57], expr: 0.96, artic: 0.76 },
      { dir: 'close', beats: 0.25, right: [69], left: [], expr: 0.96, artic: 0.76 },
      { dir: 'close', beats: 0.25, right: [68], left: [47], expr: 0.96, artic: 0.76 },
      { dir: 'close', beats: 0.25, right: [69], left: [], expr: 0.96, artic: 0.76 },
      { dir: 'close', beats: 0.25, right: [68], left: [50, 59], expr: 0.96, artic: 0.76 },
      { dir: 'close', beats: 0.25, right: [69], left: [], expr: 0.96, artic: 0.76 },
      { dir: 'close', beats: 0.25, right: [68], left: [47], expr: 0.96, artic: 0.76 },
      { dir: 'close', beats: 0.25, right: [69], left: [], expr: 0.96, artic: 0.76 },
      { dir: 'close', beats: 0.25, right: [71], left: [50, 59], expr: 0.96, artic: 0.76 },
      { dir: 'close', beats: 0.25, right: [72], left: [], expr: 0.96, artic: 0.76 },
      { dir: 'open',  beats: 0.25, right: [72], left: [45], expr: 0.96, artic: 0.76, tip: 'Clímax Final Twinrova → ¡Al Coro!' },
      { dir: 'open',  beats: 0.25, right: [74], left: [], expr: 0.96, artic: 0.76 },
      { dir: 'open',  beats: 0.25, right: [72], left: [48, 57], expr: 0.96, artic: 0.76 },
      { dir: 'open',  beats: 0.25, right: [71], left: [], expr: 0.96, artic: 0.76 },
      { dir: 'open',  beats: 0.25, right: [72], left: [45], expr: 0.96, artic: 0.76 },
      { dir: 'open',  beats: 0.25, right: [74], left: [], expr: 0.96, artic: 0.76 },
      { dir: 'open',  beats: 0.25, right: [76], left: [48, 57], expr: 0.96, artic: 0.76 },
      { dir: 'open',  beats: 0.25, right: [77], left: [], expr: 0.96, artic: 0.76 },
      { dir: 'open',  beats: 0.25, right: [80], left: [47], expr: 0.96, artic: 0.76 },
      { dir: 'open',  beats: 0.25, right: [81], left: [], expr: 0.96, artic: 0.76 },
      { dir: 'open',  beats: 0.25, right: [80], left: [50, 59], expr: 0.96, artic: 0.76 },
      { dir: 'open',  beats: 0.25, right: [77], left: [], expr: 0.96, artic: 0.76 },
      { dir: 'open',  beats: 0.25, right: [76], left: [47], expr: 0.96, artic: 0.76 },
      { dir: 'open',  beats: 0.25, right: [74], left: [], expr: 0.96, artic: 0.76 },
      { dir: 'open',  beats: 0.25, right: [76], left: [50, 59], expr: 0.96, artic: 0.76 },
      { dir: 'open',  beats: 0.25, right: [74], left: [], expr: 0.96, artic: 0.76 },
      { dir: 'close', beats: 0.25, right: [72], left: [45], expr: 0.96, artic: 0.76 },
      { dir: 'close', beats: 0.25, right: [71], left: [], expr: 0.96, artic: 0.76 },
      { dir: 'close', beats: 0.25, right: [72], left: [48, 57], expr: 0.96, artic: 0.76 },
      { dir: 'close', beats: 0.25, right: [74], left: [], expr: 0.96, artic: 0.76 },
      { dir: 'close', beats: 0.25, right: [71], left: [45], expr: 0.96, artic: 0.76 },
      { dir: 'close', beats: 0.25, right: [72], left: [], expr: 0.96, artic: 0.76 },
      { dir: 'close', beats: 0.25, right: [71], left: [48, 57], expr: 0.96, artic: 0.76 },
      { dir: 'close', beats: 0.25, right: [68], left: [], expr: 0.96, artic: 0.76 },
      { dir: 'close', beats: 0.25, right: [69], left: [47], expr: 0.96, artic: 0.76 },
      { dir: 'close', beats: 0.25, right: [71], left: [], expr: 0.96, artic: 0.76 },
      { dir: 'close', beats: 0.25, right: [69], left: [50, 59], expr: 0.96, artic: 0.76 },
      { dir: 'close', beats: 0.25, right: [65], left: [], expr: 0.96, artic: 0.76 },
      { dir: 'close', beats: 0.5, right: [64], left: [47], expr: 0.96, artic: 0.82 },
      { dir: 'close', beats: 0.5, right: [], left: [50, 59], expr: 0.84, artic: 0.82 },
      { dir: 'open',  beats: 0.5, right: [69], left: [45], expr: 0.98, artic: 0.82, tip: '¡CORO PRINCIPAL REPETIDO! (Momento exacto del video)' },
      { dir: 'open',  beats: 0.5, right: [72], left: [48, 57], expr: 0.98, artic: 0.82 },
      { dir: 'open',  beats: 0.25, right: [71], left: [45], expr: 0.98, artic: 0.76 },
      { dir: 'open',  beats: 0.25, right: [72], left: [], expr: 0.98, artic: 0.76 },
      { dir: 'open',  beats: 0.25, right: [71], left: [48, 57], expr: 0.98, artic: 0.76 },
      { dir: 'open',  beats: 0.25, right: [69], left: [], expr: 0.98, artic: 0.76 },
      { dir: 'open',  beats: 0.5, right: [68], left: [47], expr: 0.98, artic: 0.82 },
      { dir: 'open',  beats: 0.5, right: [71], left: [50, 59], expr: 0.98, artic: 0.82 },
      { dir: 'open',  beats: 0.5, right: [77], left: [47], expr: 0.98, artic: 0.82 },
      { dir: 'open',  beats: 0.5, right: [], left: [50, 59], expr: 0.98, artic: 0.82 },
      { dir: 'close', beats: 0.5, right: [76], left: [45], expr: 0.98, artic: 0.82 },
      { dir: 'close', beats: 0.5, right: [80], left: [48, 57], expr: 0.98, artic: 0.82 },
      { dir: 'close', beats: 0.25, right: [77], left: [45], expr: 0.98, artic: 0.76 },
      { dir: 'close', beats: 0.25, right: [80], left: [], expr: 0.98, artic: 0.76 },
      { dir: 'close', beats: 0.25, right: [77], left: [48, 57], expr: 0.98, artic: 0.76 },
      { dir: 'close', beats: 0.25, right: [76], left: [], expr: 0.98, artic: 0.76 },
      { dir: 'close', beats: 0.5, right: [74], left: [47], expr: 0.98, artic: 0.82 },
      { dir: 'close', beats: 0.5, right: [77], left: [50, 59], expr: 0.98, artic: 0.82 },
      { dir: 'close', beats: 0.5, right: [71], left: [47], expr: 0.98, artic: 0.82 },
      { dir: 'close', beats: 0.5, right: [], left: [50, 59], expr: 0.98, artic: 0.82 },
      { dir: 'open',  beats: 0.5, right: [69], left: [45], expr: 0.98, artic: 0.82, tip: '¡Coro Principal · Vuelta 2! (Loop perfecto)' },
      { dir: 'open',  beats: 0.5, right: [72], left: [48, 57], expr: 0.98, artic: 0.82 },
      { dir: 'open',  beats: 0.25, right: [71], left: [45], expr: 0.98, artic: 0.76 },
      { dir: 'open',  beats: 0.25, right: [72], left: [], expr: 0.98, artic: 0.76 },
      { dir: 'open',  beats: 0.25, right: [71], left: [48, 57], expr: 0.98, artic: 0.76 },
      { dir: 'open',  beats: 0.25, right: [69], left: [], expr: 0.98, artic: 0.76 },
      { dir: 'open',  beats: 0.5, right: [68], left: [47], expr: 0.98, artic: 0.82 },
      { dir: 'open',  beats: 0.5, right: [71], left: [50, 59], expr: 0.98, artic: 0.82 },
      { dir: 'open',  beats: 0.5, right: [77], left: [47], expr: 0.98, artic: 0.82 },
      { dir: 'open',  beats: 0.5, right: [], left: [50, 59], expr: 0.98, artic: 0.82 },
      { dir: 'close', beats: 0.5, right: [76], left: [45], expr: 0.98, artic: 0.82 },
      { dir: 'close', beats: 0.5, right: [80], left: [48, 57], expr: 0.98, artic: 0.82 },
      { dir: 'close', beats: 0.25, right: [77], left: [45], expr: 0.98, artic: 0.76 },
      { dir: 'close', beats: 0.25, right: [80], left: [], expr: 0.98, artic: 0.76 },
      { dir: 'close', beats: 0.25, right: [77], left: [48, 57], expr: 0.98, artic: 0.76 },
      { dir: 'close', beats: 0.25, right: [76], left: [], expr: 0.98, artic: 0.76 },
      { dir: 'close', beats: 0.5, right: [74], left: [47], expr: 0.98, artic: 0.82 },
      { dir: 'close', beats: 0.5, right: [77], left: [50, 59], expr: 0.98, artic: 0.82 },
      { dir: 'close', beats: 0.5, right: [71], left: [47], expr: 0.98, artic: 0.82 },
      { dir: 'close', beats: 0.5, right: [], left: [50, 59], expr: 0.98, artic: 0.82 },
    ],
  },

  mgs_main_theme: {
    title: 'Metal Gear Solid',
    subtitle: 'Tappy Iwase · Tema Principal Completo (90 compases · 136 BPM) de youtu.be/o7slVN3z6g8 · Sol menor (Intro + Tema + Espionaje + Gran Final)',
    bpm: 136,
    timeSig: '4/4',
    steps: [
      // ============================================================
      // INTRO PULSO TÁCTICO EN SOL MENOR (Bars 1–10 · G2 pedal)
      // ============================================================
      { dir: 'open',  beats: 1,   right: [74, 62],     left: [43],     expr: 0.84, artic: 0.82, tip: 'Intro Metal Gear Solid · Re4+Re5 + Sol2 (Gm)' },
      { dir: 'open',  beats: 1,   right: [81, 74],     left: [55],     expr: 0.90, artic: 0.84, tip: 'Re5+La5' },
      { dir: 'open',  beats: 1,   right: [75, 70],     left: [43],     expr: 0.88, artic: 0.82, tip: 'Sib4+Mib5' },
      { dir: 'open',  beats: 0.5, right: [70],         left: [48],     expr: 0.84, artic: 0.78, tip: 'Sib4' },
      { dir: 'open',  beats: 0.5, right: [72],         left: [],       expr: 0.86, artic: 0.78, tip: 'Do5' },

      { dir: 'open',  beats: 1,   right: [67, 74],     left: [43, 55], expr: 0.90, artic: 0.82, tip: 'Sol4+Re5 (Gm)' },
      { dir: 'open',  beats: 1,   right: [69, 66],     left: [42],     expr: 0.88, artic: 0.80, tip: 'Fa#4+La4 + Fa#2 (D7/F#)' },
      { dir: 'open',  beats: 1,   right: [67, 70],     left: [43],     expr: 0.86, artic: 0.78, tip: 'Sol4+Sib4 (Gm)' },
      { dir: 'open',  beats: 1,   right: [68, 62],     left: [43],     expr: 0.88, artic: 0.78, tip: 'Re4+Lab4 (tensión espionaje)' },

      { dir: 'close', beats: 1,   right: [74, 81],     left: [43],     expr: 0.92, artic: 0.82, tip: 'Cerrando · Re5+La5' },
      { dir: 'close', beats: 0.5, right: [75],         left: [43],     expr: 0.90, artic: 0.78, tip: 'Mib5' },
      { dir: 'close', beats: 0.5, right: [74],         left: [],       expr: 0.88, artic: 0.78, tip: 'Re5' },
      { dir: 'close', beats: 0.5, right: [72],         left: [43],     expr: 0.88, artic: 0.78, tip: 'Do5' },
      { dir: 'close', beats: 0.5, right: [70],         left: [],       expr: 0.86, artic: 0.78, tip: 'Sib4' },
      { dir: 'close', beats: 0.5, right: [70],         left: [44],     expr: 0.90, artic: 0.80, tip: 'Anacrusa · Sib4' },
      { dir: 'close', beats: 0.5, right: [72],         left: [],       expr: 0.94, artic: 0.80, tip: 'Do5 → ¡Tema Principal!' },

      // ============================================================
      // SECCIÓN A1: EL TEMA ICÓNICO DE METAL GEAR SOLID (Bars 11–18 · Gm)
      // ============================================================
      { dir: 'open',  beats: 2,   right: [74, 62],     left: [43, 50], expr: 0.98, swell: 0.84, artic: 0.90, tip: '¡TEMA MGS! · Re4+Re5 sobre Sol menor' },
      { dir: 'open',  beats: 1,   right: [79, 74],     left: [43, 55], expr: 1.00, artic: 0.86, tip: 'Re5+Sol5' },
      { dir: 'open',  beats: 0.5, right: [77],         left: [50],     expr: 0.96, artic: 0.80, tip: 'Fa5' },
      { dir: 'open',  beats: 0.5, right: [74],         left: [],       expr: 0.94, artic: 0.80, tip: 'Re5' },

      { dir: 'open',  beats: 1,   right: [70, 82],     left: [43, 55], expr: 0.96, artic: 0.84, tip: 'Sib4+Sib5' },
      { dir: 'open',  beats: 1,   right: [72, 79],     left: [48, 55], expr: 0.96, artic: 0.84, tip: 'Do5+Sol5' },
      { dir: 'open',  beats: 1,   right: [74, 79],     left: [43, 50], expr: 0.98, artic: 0.86, tip: 'Re5+Sol5' },
      { dir: 'open',  beats: 1,   right: [70, 74],     left: [43],     expr: 0.94, artic: 0.84, tip: 'Sib4+Re5' },

      { dir: 'close', beats: 1.5, right: [70, 74],     left: [46, 51], expr: 0.96, artic: 0.86, tip: 'Cerrando · Sib4+Re5 (Eb/Bb)' },
      { dir: 'close', beats: 0.5, right: [69],         left: [],       expr: 0.92, artic: 0.80, tip: 'La4' },
      { dir: 'close', beats: 0.5, right: [70],         left: [43],     expr: 0.94, artic: 0.80, tip: 'Sib4' },
      { dir: 'close', beats: 0.5, right: [72],         left: [],       expr: 0.96, artic: 0.80, tip: 'Do5' },
      { dir: 'close', beats: 1,   right: [70, 79],     left: [43, 55], expr: 0.98, artic: 0.86, tip: 'Sib4+Sol5' },
      { dir: 'close', beats: 0.5, right: [77],         left: [44],     expr: 0.96, artic: 0.80, tip: 'Fa5' },
      { dir: 'close', beats: 0.5, right: [79],         left: [],       expr: 0.98, artic: 0.80, tip: 'Sol5' },

      { dir: 'open',  beats: 1.5, right: [69, 74],     left: [50, 54], expr: 0.98, artic: 0.86, tip: 'Abriendo (D7) · La4+Re5' },
      { dir: 'open',  beats: 0.5, right: [70],         left: [],       expr: 0.96, artic: 0.80, tip: 'Sib4' },
      { dir: 'open',  beats: 1,   right: [69, 74],     left: [50],     expr: 0.96, artic: 0.84, tip: 'La4+Re5' },
      { dir: 'open',  beats: 0.5, right: [67],         left: [43],     expr: 0.92, artic: 0.80, tip: 'Sol4' },
      { dir: 'open',  beats: 0.5, right: [65],         left: [],       expr: 0.92, artic: 0.80, tip: 'Fa4' },
      { dir: 'open',  beats: 2,   right: [67, 79],     left: [43, 55], expr: 1.00, swell: 0.78, artic: 0.92, tip: '¡Octava Sol4+Sol5! (Gm)' },

      // ============================================================
      // SECCIÓN A2: ORQUESTA COMPLETA CON BAJO MÓVIL (Bars 19–27 · Eb→F→D→C)
      // ============================================================
      { dir: 'close', beats: 1,   right: [70, 77],     left: [51, 55], expr: 0.96, artic: 0.84, tip: 'Cerrando (Orquesta!) · Sib4+Fa5 + Mib3' },
      { dir: 'close', beats: 1,   right: [75, 70],     left: [51],     expr: 0.96, artic: 0.84, tip: 'Sib4+Mib5' },
      { dir: 'close', beats: 1.5, right: [74, 79],     left: [46, 51], expr: 1.00, artic: 0.88, tip: '¡Re5+Sol5! (EbMaj7)' },
      { dir: 'close', beats: 0.5, right: [77],         left: [53],     expr: 0.98, artic: 0.82, tip: 'Fa5' },
      { dir: 'close', beats: 1,   right: [74, 70],     left: [51],     expr: 0.98, artic: 0.86, tip: 'Sib4+Re5' },
      { dir: 'close', beats: 1,   right: [79, 72],     left: [51],     expr: 1.00, artic: 0.86, tip: 'Do5+Sol5' },

      { dir: 'open',  beats: 1.5, right: [70, 74],     left: [39, 43], expr: 0.98, artic: 0.86, tip: 'Abriendo · Sib4+Re5 sobre Mib2' },
      { dir: 'open',  beats: 0.5, right: [69],         left: [41],     expr: 0.94, artic: 0.80, tip: 'La4 + Fa2' },
      { dir: 'open',  beats: 0.5, right: [70],         left: [],       expr: 0.96, artic: 0.80, tip: 'Sib4' },
      { dir: 'open',  beats: 0.5, right: [72],         left: [41],     expr: 0.98, artic: 0.80, tip: 'Do5' },
      { dir: 'open',  beats: 1,   right: [70, 79],     left: [51],     expr: 1.00, artic: 0.86, tip: 'Sib4+Sol5 (Eb)' },
      { dir: 'open',  beats: 0.5, right: [77],         left: [51],     expr: 0.98, artic: 0.82, tip: 'Fa5' },
      { dir: 'open',  beats: 0.5, right: [79],         left: [],       expr: 1.00, artic: 0.82, tip: 'Sol5' },

      { dir: 'close', beats: 1.5, right: [69, 74],     left: [50, 54], expr: 1.00, artic: 0.86, tip: 'Cerrando · La4+Re5 (D)' },
      { dir: 'close', beats: 0.5, right: [70],         left: [],       expr: 0.98, artic: 0.82, tip: 'Sib4' },
      { dir: 'close', beats: 1,   right: [69, 77],     left: [50],     expr: 0.98, artic: 0.84, tip: 'La4+Fa5' },
      { dir: 'close', beats: 1,   right: [67, 79],     left: [48, 55], expr: 1.00, artic: 0.88, tip: 'Sol4+Sol5 sobre C' },
      { dir: 'close', beats: 2,   right: [76, 79, 84], left: [48, 55], expr: 1.00, swell: 0.86, artic: 0.92, tip: '¡Florecimiento C Mayor! (Mi5+Sol5+Do6)' },

      // ============================================================
      // SECCIÓN B: PUENTE HEROICO C → D → G → F#m → Eb → C (Bars 28–39)
      // ============================================================
      { dir: 'open',  beats: 1,   right: [76, 84],     left: [48, 55], expr: 1.00, artic: 0.84, tip: 'Sección B (Puente Heroico) · Mi5+Do6 (C)' },
      { dir: 'open',  beats: 1,   right: [72, 79],     left: [45, 48], expr: 0.98, artic: 0.84, tip: 'Do5+Sol5' },
      { dir: 'open',  beats: 1,   right: [74, 81],     left: [50],     expr: 1.00, artic: 0.84, tip: 'Re5+La5 (D)' },
      { dir: 'open',  beats: 1,   right: [74, 79],     left: [43, 55], expr: 1.00, artic: 0.86, tip: 'Re5+Sol5 (G)' },

      { dir: 'open',  beats: 1,   right: [79, 74],     left: [55],     expr: 0.98, artic: 0.82, tip: 'Sol5 (G)' },
      { dir: 'open',  beats: 1,   right: [81, 74],     left: [50],     expr: 1.00, artic: 0.82, tip: 'La5 (D)' },
      { dir: 'open',  beats: 0.5, right: [82],         left: [50],     expr: 1.00, artic: 0.78, tip: 'Sib5' },
      { dir: 'open',  beats: 0.5, right: [81],         left: [],       expr: 0.98, artic: 0.78, tip: 'La5' },
      { dir: 'open',  beats: 0.5, right: [79],         left: [54],     expr: 0.98, artic: 0.78, tip: 'Sol5' },
      { dir: 'open',  beats: 0.5, right: [78],         left: [],       expr: 1.00, artic: 0.80, tip: 'Fa#5 (F#m)' },

      { dir: 'close', beats: 1,   right: [81, 74],     left: [54, 50], expr: 1.00, artic: 0.84, tip: 'Cerrando · Re5+La5' },
      { dir: 'close', beats: 1,   right: [79, 74],     left: [43, 55], expr: 1.00, artic: 0.84, tip: 'Re5+Sol5' },
      { dir: 'close', beats: 1,   right: [74, 82],     left: [51],     expr: 1.00, artic: 0.84, tip: 'Re5+Sib5 (Eb)' },
      { dir: 'close', beats: 1,   right: [72, 84],     left: [48],     expr: 1.00, artic: 0.84, tip: 'Do5+Do6 (C)' },
      { dir: 'close', beats: 1,   right: [76, 79],     left: [48],     expr: 0.98, artic: 0.84, tip: 'Mi5+Sol5' },
      { dir: 'close', beats: 1,   right: [72, 79],     left: [48, 55], expr: 0.96, artic: 0.86, tip: 'Do5+Sol5' },

      // ============================================================
      // SECCIÓN C: INTERLUDIO TÁCTICO / ESPIONAJE (Bars 42–57)
      // Riff agudo Bb5-C6-G5-C6 / F4-Bb4-D5-F#5-A5 / Bb5-A5-F5-G5
      // ============================================================
      { dir: 'open',  beats: 0.5, right: [82],         left: [43],     expr: 0.94, artic: 0.72, tip: 'Sección C (Espionaje!) · Sib5 + Sol2' },
      { dir: 'open',  beats: 1,   right: [84],         left: [50],     expr: 0.98, artic: 0.74, tip: 'Do6 + Re3' },
      { dir: 'open',  beats: 0.5, right: [79],         left: [42],     expr: 0.96, artic: 0.72, tip: 'Sol5 + Fa#2' },
      { dir: 'open',  beats: 1,   right: [84, 80],     left: [43],     expr: 0.98, artic: 0.74, tip: 'Lab5+Do6' },
      { dir: 'open',  beats: 1,   right: [82, 75],     left: [39, 51], expr: 0.96, artic: 0.74, tip: 'Mib5+Sib5 (Eb)' },
      { dir: 'open',  beats: 1,   right: [84, 82],     left: [50],     expr: 0.98, artic: 0.76, tip: 'Sib5→Do6' },

      // Arpegio ascendente de espionaje F4-Bb4-D5-F#5-A5 -> Bb5-A5-F5-G5
      { dir: 'open',  beats: 0.5, right: [65],         left: [40],     expr: 0.92, artic: 0.74, tip: 'Arpegio táctico · Fa4' },
      { dir: 'open',  beats: 0.5, right: [70],         left: [],       expr: 0.94, artic: 0.74, tip: 'Sib4' },
      { dir: 'open',  beats: 0.5, right: [74],         left: [43],     expr: 0.96, artic: 0.74, tip: 'Re5' },
      { dir: 'open',  beats: 0.5, right: [78],         left: [],       expr: 0.98, artic: 0.74, tip: 'Fa#5' },
      { dir: 'open',  beats: 1,   right: [81, 79],     left: [43],     expr: 1.00, artic: 0.78, tip: 'Sol5+La5' },
      { dir: 'open',  beats: 0.5, right: [82],         left: [50],     expr: 1.00, artic: 0.74, tip: 'Sib5' },
      { dir: 'open',  beats: 0.5, right: [81],         left: [],       expr: 0.98, artic: 0.74, tip: 'La5' },
      { dir: 'open',  beats: 0.5, right: [77],         left: [51],     expr: 0.96, artic: 0.74, tip: 'Fa5' },
      { dir: 'open',  beats: 1.5, right: [79, 74],     left: [43, 51], expr: 0.98, artic: 0.84, tip: 'Re5+Sol5' },

      // Motivo tenso C#5-D5-Bb4-C5-G5 -> A5 sostenido (Bars 52–60)
      { dir: 'close', beats: 0.5, right: [73],         left: [46],     expr: 0.96, artic: 0.74, tip: 'Cerrando · Do#5' },
      { dir: 'close', beats: 1,   right: [74, 70],     left: [49],     expr: 0.98, artic: 0.76, tip: 'Sib4+Re5' },
      { dir: 'close', beats: 0.5, right: [72],         left: [43],     expr: 0.96, artic: 0.74, tip: 'Do5' },
      { dir: 'close', beats: 1,   right: [79, 82],     left: [45],     expr: 1.00, artic: 0.78, tip: 'Sol5+Sib5' },
      { dir: 'close', beats: 1,   right: [77, 81],     left: [51],     expr: 1.00, artic: 0.80, tip: 'Fa5+La5' },
      { dir: 'close', beats: 2,   right: [81, 74],     left: [54, 50], expr: 1.00, swell: 0.85, artic: 0.90, tip: '¡Pedal dramático La5+Re5! (D/F#)' },

      // ============================================================
      // SECCIÓN D: TENSIÓN DRAMÁTICA D → F# → D (Bars 59–67)
      // ============================================================
      { dir: 'open',  beats: 1,   right: [79, 81],     left: [50, 42], expr: 1.00, artic: 0.84, tip: 'Abriendo (Tensión D/F#) · Sol5→La5' },
      { dir: 'open',  beats: 1,   right: [78, 74],     left: [50],     expr: 1.00, artic: 0.84, tip: 'Re5+Fa#5' },
      { dir: 'open',  beats: 1,   right: [74, 67],     left: [43, 55], expr: 0.98, artic: 0.84, tip: 'Sol4+Re5 (Gm)' },
      { dir: 'open',  beats: 1,   right: [72, 70],     left: [50],     expr: 0.96, artic: 0.84, tip: 'Sib4+Do5' },
      { dir: 'open',  beats: 1,   right: [78, 84],     left: [50],     expr: 1.00, artic: 0.86, tip: 'Fa#5+Do6 (D7)' },
      { dir: 'open',  beats: 1.5, right: [74, 81],     left: [50, 46], expr: 1.00, artic: 0.88, tip: 'Re5+La5' },
      { dir: 'open',  beats: 1.5, right: [73, 78],     left: [42, 54], expr: 1.00, artic: 0.88, tip: 'Do#5+Fa#5 (F#m)' },
      { dir: 'open',  beats: 2,   right: [74, 81],     left: [50],     expr: 1.00, swell: 0.88, artic: 0.90, tip: '¡Re5+La5! → ¡GRAN FINAL ORQUESTAL!' },

      // ============================================================
      // GRAN FINAL ORQUESTAL ÉPICO (Bars 68–89 · Bajada G → F → E → Eb → D → Gm!)
      // ============================================================
      // Subida gloriosa G -> D -> B -> E -> D (Bars 76–80)
      { dir: 'close', beats: 1,   right: [78, 81],     left: [47],     expr: 1.00, artic: 0.84, tip: '¡GRAN FINAL MGS! · Fa#5+La5 + Si2' },
      { dir: 'close', beats: 1,   right: [74, 81],     left: [47, 51], expr: 1.00, artic: 0.84, tip: 'Re5+La5' },
      { dir: 'close', beats: 1,   right: [79, 71],     left: [48],     expr: 1.00, artic: 0.84, tip: 'Si4+Sol5 (C)' },
      { dir: 'close', beats: 1,   right: [76, 81],     left: [50],     expr: 1.00, artic: 0.84, tip: 'Mi5+La5 (D)' },
      { dir: 'close', beats: 1.5, right: [74, 79],     left: [40],     expr: 1.00, artic: 0.86, tip: 'Re5+Sol5 + Mi2 (Em7)' },
      { dir: 'close', beats: 0.5, right: [78],         left: [40],     expr: 1.00, artic: 0.82, tip: 'Fa#5' },
      { dir: 'close', beats: 1,   right: [74, 83],     left: [49],     expr: 1.00, artic: 0.84, tip: 'Re5+Si5' },
      { dir: 'close', beats: 1,   right: [78, 74],     left: [50],     expr: 1.00, artic: 0.86, tip: 'Re5+Fa#5 (D)' },

      // ¡LA BAJADA ÉPICA DEL BAJO: G2 -> F2 -> E2 -> Eb3 -> D2! (Bars 81–89)
      { dir: 'open',  beats: 1,   right: [74, 79],     left: [43, 55], expr: 1.00, artic: 0.86, tip: '¡Bajada Épica! Re5+Sol5 sobre Sol2' },
      { dir: 'open',  beats: 1,   right: [78, 74],     left: [43],     expr: 1.00, artic: 0.84, tip: 'Re5+Fa#5' },
      { dir: 'open',  beats: 1,   right: [74, 81],     left: [43],     expr: 1.00, artic: 0.86, tip: 'Re5+La5' },

      { dir: 'open',  beats: 1,   right: [74, 79],     left: [41, 53], expr: 1.00, artic: 0.86, tip: 'Re5+Sol5 sobre Fa2' },
      { dir: 'open',  beats: 1,   right: [79, 74],     left: [41],     expr: 1.00, artic: 0.84, tip: 'Re5+Sol5' },
      { dir: 'open',  beats: 1,   right: [74, 81],     left: [53],     expr: 1.00, artic: 0.86, tip: 'Re5+La5' },

      { dir: 'close', beats: 1,   right: [72, 84],     left: [40, 52], expr: 1.00, artic: 0.86, tip: 'Cerrando · ¡Do5+Do6 sobre Mi2!' },
      { dir: 'close', beats: 0.5, right: [71],         left: [40],     expr: 0.98, artic: 0.82, tip: 'Si4' },
      { dir: 'close', beats: 0.5, right: [69],         left: [],       expr: 0.98, artic: 0.82, tip: 'La4' },
      { dir: 'close', beats: 1,   right: [79, 67],     left: [40, 52], expr: 1.00, artic: 0.86, tip: 'Sol4+Sol5' },

      { dir: 'close', beats: 1,   right: [79, 74],     left: [51],     expr: 1.00, artic: 0.86, tip: 'Re5+Sol5 sobre Mib3' },
      { dir: 'close', beats: 1,   right: [77, 79],     left: [51],     expr: 1.00, artic: 0.86, tip: 'Fa5→Sol5' },
      { dir: 'close', beats: 1,   right: [74, 79],     left: [51],     expr: 1.00, artic: 0.86, tip: 'Re5+Sol5' },

      { dir: 'open',  beats: 1,   right: [74, 78],     left: [38, 50], expr: 1.00, artic: 0.86, tip: 'Abriendo (Cadencia D→Gm!) · Re5+Fa#5 + Re2' },
      { dir: 'open',  beats: 1,   right: [81, 79],     left: [50],     expr: 1.00, artic: 0.86, tip: 'Sol5+La5' },
      { dir: 'open',  beats: 1,   right: [74, 72],     left: [38],     expr: 1.00, artic: 0.86, tip: 'Re5→Do5' },
      { dir: 'open',  beats: 3,   right: [67, 70, 74], left: [43, 50], expr: 1.00, swell: 0.55, artic: 0.95, tip: '¡METAL GEAR SOLID! (Acorde Sol menor final · Loop)' },
    ],
  },

  darienzo_loca: {
    title: 'Juan Darienzo Loca · Completa (Fila 4 Bandoneones 1938)',
    subtitle: 'Manuel Jovés / Juan D\'Arienzo (youtu.be/j1qh-dq6GFE) · 140 BPM · Completa (2:20 · 505 pasos · A + Pausa + Solo Fila + Estribillo + Tutti + Puente + Variación + Chan-Chan)',
    bpm: 140,
    timeSig: '4/4',
    steps: [
      { dir: 'open', beats: 1, right: [64, 67], left: [40, 59], expr: 0.96, artic: 0.74, tip: "Parte A · Tema Principal (Fila D'Arienzo)" },
      { dir: 'open', beats: 1, right: [64], left: [55, 59], expr: 0.90, artic: 0.74 },
      { dir: 'open', beats: 1, right: [64], left: [47, 52], expr: 0.90, artic: 0.74 },
      { dir: 'open', beats: 1, right: [64, 67], left: [55, 59], expr: 0.96, artic: 0.74 },
      { dir: 'open', beats: 0.5, right: [64, 67], left: [40, 59], expr: 0.96, artic: 0.62 },
      { dir: 'open', beats: 0.5, right: [64, 71], left: [], expr: 0.96, artic: 0.62 },
      { dir: 'open', beats: 1, right: [71, 74], left: [55, 59], expr: 0.96, artic: 0.74 },
      { dir: 'open', beats: 0.5, right: [67], left: [38, 55], expr: 0.90, artic: 0.62 },
      { dir: 'open', beats: 0.5, right: [67], left: [], expr: 0.85, artic: 0.62 },
      { dir: 'open', beats: 0.5, right: [62, 67], left: [59, 62], expr: 0.96, artic: 0.62 },
      { dir: 'open', beats: 0.5, right: [67, 74], left: [], expr: 0.96, artic: 0.62 },
      { dir: 'close', beats: 0.5, right: [71, 74], left: [43, 50], expr: 0.96, artic: 0.62 },
      { dir: 'close', beats: 0.5, right: [72], left: [], expr: 0.85, artic: 0.62 },
      { dir: 'close', beats: 1, right: [71, 79], left: [59, 62], expr: 0.96, artic: 0.74 },
      { dir: 'close', beats: 1, right: [71, 79], left: [38, 55], expr: 0.96, artic: 0.74 },
      { dir: 'close', beats: 1, right: [62, 67], left: [59, 62], expr: 0.96, artic: 0.74 },
      { dir: 'close', beats: 1, right: [62, 67], left: [43, 50], expr: 0.96, artic: 0.74 },
      { dir: 'close', beats: 1, right: [72], left: [52, 55], expr: 0.90, artic: 0.74 },
      { dir: 'close', beats: 0.5, right: [64, 72], left: [43, 48], expr: 0.96, artic: 0.62 },
      { dir: 'close', beats: 0.5, right: [69], left: [], expr: 0.85, artic: 0.62 },
      { dir: 'close', beats: 1, right: [64, 72], left: [52, 55], expr: 0.96, artic: 0.74 },
      { dir: 'open', beats: 0.5, right: [69, 72], left: [45, 52], expr: 0.96, artic: 0.62 },
      { dir: 'open', beats: 0.5, right: [69], left: [], expr: 0.85, artic: 0.62 },
      { dir: 'open', beats: 0.5, right: [72], left: [48, 52], expr: 0.90, artic: 0.62 },
      { dir: 'open', beats: 0.5, right: [69], left: [], expr: 0.85, artic: 0.62 },
      { dir: 'open', beats: 0.5, right: [66, 72], left: [40, 57], expr: 0.96, artic: 0.62 },
      { dir: 'open', beats: 0.5, right: [69], left: [], expr: 0.85, artic: 0.62 },
      { dir: 'open', beats: 0.5, right: [69], left: [48, 52], expr: 0.90, artic: 0.62 },
      { dir: 'open', beats: 0.5, right: [69, 72], left: [], expr: 0.96, artic: 0.62 },
      { dir: 'open', beats: 1, right: [69, 78], left: [47, 54], expr: 0.96, artic: 0.74 },
      { dir: 'open', beats: 0.5, right: [71, 75], left: [51, 57], expr: 0.96, artic: 0.62 },
      { dir: 'open', beats: 0.5, right: [70], left: [], expr: 0.85, artic: 0.62 },
      { dir: 'open', beats: 0.5, right: [65, 73], left: [44, 49], expr: 0.96, artic: 0.62 },
      { dir: 'open', beats: 0.5, right: [68], left: [], expr: 0.85, artic: 0.62 },
      { dir: 'open', beats: 0.5, right: [71, 75], left: [53, 59], expr: 0.96, artic: 0.62 },
      { dir: 'open', beats: 0.5, right: [63, 70], left: [], expr: 0.96, artic: 0.62 },
      { dir: 'close', beats: 1, right: [64, 71], left: [42, 49], expr: 0.96, artic: 0.74 },
      { dir: 'close', beats: 1, right: [66], left: [52, 58], expr: 0.90, artic: 0.74 },
      { dir: 'close', beats: 1, right: [66, 69], left: [49, 54], expr: 0.96, artic: 0.74 },
      { dir: 'close', beats: 0.5, right: [79], left: [52, 58], expr: 0.90, artic: 0.62 },
      { dir: 'close', beats: 0.5, right: [74, 83], left: [], expr: 0.96, artic: 0.62 },
      { dir: 'close', beats: 0.5, right: [78], left: [40, 59], expr: 0.90, artic: 0.62 },
      { dir: 'close', beats: 0.5, right: [69, 75], left: [], expr: 0.96, artic: 0.62 },
      { dir: 'close', beats: 1, right: [64, 71], left: [55, 59], expr: 0.96, artic: 0.74 },
      { dir: 'close', beats: 0.5, right: [], left: [], expr: 0.35, artic: 0.50, tip: "Pausa dramática" },
      { dir: 'close', beats: 0.5, right: [71], left: [], expr: 0.85, artic: 0.62 },
      { dir: 'close', beats: 0.5, right: [67, 71], left: [55, 59], expr: 0.96, artic: 0.62 },
      { dir: 'close', beats: 0.5, right: [], left: [], expr: 0.35, artic: 0.50, tip: "Pausa dramática" },
      { dir: 'open', beats: 0.5, right: [63, 69], left: [40, 59], expr: 0.96, artic: 0.62 },
      { dir: 'open', beats: 0.5, right: [63], left: [], expr: 0.85, artic: 0.62 },
      { dir: 'open', beats: 0.5, right: [64], left: [55, 59], expr: 0.90, artic: 0.62 },
      { dir: 'open', beats: 0.5, right: [64], left: [], expr: 0.85, artic: 0.62 },
      { dir: 'open', beats: 1, right: [62], left: [47, 52], expr: 0.90, artic: 0.74 },
      { dir: 'open', beats: 0.5, right: [64, 67], left: [55, 59], expr: 0.96, artic: 0.62 },
      { dir: 'open', beats: 0.5, right: [74], left: [], expr: 0.85, artic: 0.62 },
      { dir: 'open', beats: 0.5, right: [63, 69], left: [45, 52], expr: 0.96, artic: 0.62 },
      { dir: 'open', beats: 0.5, right: [64, 71], left: [], expr: 0.96, artic: 0.62 },
      { dir: 'open', beats: 1, right: [67, 74], left: [49, 55], expr: 0.96, artic: 0.74 },
      { dir: 'open', beats: 1, right: [71], left: [42, 59], expr: 0.90, artic: 0.74 },
      { dir: 'open', beats: 1, right: [62], left: [50, 54], expr: 0.90, artic: 0.74 },
      { dir: 'close', beats: 1, right: [62], left: [47, 54], expr: 0.90, artic: 0.74 },
      { dir: 'close', beats: 0.5, right: [62], left: [50, 54], expr: 0.90, artic: 0.62 },
      { dir: 'close', beats: 0.5, right: [67, 71], left: [], expr: 0.96, artic: 0.62 },
      { dir: 'close', beats: 1, right: [71], left: [42, 59], expr: 0.90, artic: 0.74 },
      { dir: 'close', beats: 1, right: [62, 71], left: [50, 54], expr: 0.96, artic: 0.74 },
      { dir: 'close', beats: 1, right: [62, 67], left: [45, 52], expr: 0.96, artic: 0.74 },
      { dir: 'close', beats: 0.5, right: [69, 72], left: [48, 52], expr: 0.96, artic: 0.62 },
      { dir: 'close', beats: 1, right: [], left: [], expr: 0.35, artic: 0.50, tip: "Pausa dramática" },
      { dir: 'close', beats: 0.5, right: [72], left: [], expr: 0.85, artic: 0.62 },
      { dir: 'close', beats: 0.5, right: [64], left: [48, 52], expr: 0.90, artic: 0.62 },
      { dir: 'close', beats: 0.5, right: [], left: [], expr: 0.35, artic: 0.50, tip: "Pausa dramática" },
      { dir: 'open', beats: 0.5, right: [64], left: [45, 52], expr: 0.90, artic: 0.62 },
      { dir: 'open', beats: 0.5, right: [], left: [], expr: 0.35, artic: 0.50, tip: "Pausa dramática" },
      { dir: 'open', beats: 0.5, right: [64, 69], left: [48, 52], expr: 0.96, artic: 0.62 },
      { dir: 'open', beats: 0.5, right: [69], left: [], expr: 0.85, artic: 0.62 },
      { dir: 'open', beats: 1, right: [67, 72], left: [43, 48], expr: 0.96, artic: 0.74 },
      { dir: 'open', beats: 0.5, right: [72], left: [52, 58], expr: 0.90, artic: 0.62 },
      { dir: 'open', beats: 0.5, right: [], left: [], expr: 0.35, artic: 0.50, tip: "Pausa dramática" },
      { dir: 'open', beats: 0.5, right: [64], left: [48, 55], expr: 0.90, artic: 0.62 },
      { dir: 'open', beats: 0.5, right: [], left: [], expr: 0.35, artic: 0.50, tip: "Pausa dramática" },
      { dir: 'open', beats: 0.5, right: [71, 78], left: [52, 58], expr: 0.96, artic: 0.62 },
      { dir: 'open', beats: 0.5, right: [], left: [], expr: 0.35, artic: 0.50, tip: "Pausa dramática" },
      { dir: 'open', beats: 1, right: [62], left: [46, 51], expr: 0.90, artic: 0.74 },
      { dir: 'open', beats: 0.5, right: [63], left: [49, 55], expr: 0.90, artic: 0.62 },
      { dir: 'open', beats: 0.5, right: [63, 70], left: [], expr: 0.96, artic: 0.62 },
      { dir: 'close', beats: 1, right: [64, 71], left: [40, 59], expr: 0.96, artic: 0.74 },
      { dir: 'close', beats: 1, right: [66], left: [55, 59], expr: 0.90, artic: 0.74 },
      { dir: 'close', beats: 1, right: [69], left: [40, 57], expr: 0.90, artic: 0.74 },
      { dir: 'close', beats: 1, right: [62, 67], left: [49, 55], expr: 0.96, artic: 0.74 },
      { dir: 'close', beats: 1, right: [66], left: [42, 49], expr: 0.90, artic: 0.74 },
      { dir: 'close', beats: 1, right: [64], left: [52, 58], expr: 0.90, artic: 0.74 },
      { dir: 'close', beats: 0.5, right: [71], left: [47, 52], expr: 0.90, artic: 0.62 },
      { dir: 'close', beats: 0.5, right: [], left: [], expr: 0.35, artic: 0.50, tip: "Pausa dramática" },
      { dir: 'close', beats: 0.5, right: [64], left: [56, 62], expr: 0.90, artic: 0.62 },
      { dir: 'close', beats: 2, right: [], left: [], expr: 0.35, artic: 0.50, tip: "Gran Pausa Dramática" },
      { dir: 'open', beats: 2.5, right: [], left: [], expr: 0.35, artic: 0.50, tip: "Pausa dramática" },
      { dir: 'open', beats: 3, right: [], left: [], expr: 0.35, artic: 0.50, tip: "Pausa dramática" },
      { dir: 'open', beats: 0.5, right: [74], left: [49, 55], expr: 0.90, artic: 0.62, tip: "Parte B · Solo de Fila de Bandoneones" },
      { dir: 'open', beats: 0.5, right: [75], left: [], expr: 0.85, artic: 0.62 },
      { dir: 'close', beats: 0.5, right: [64, 69], left: [40, 59], expr: 0.96, artic: 0.62 },
      { dir: 'close', beats: 0.5, right: [64, 71], left: [], expr: 0.96, artic: 0.62 },
      { dir: 'close', beats: 0.5, right: [67, 71], left: [55, 59], expr: 0.96, artic: 0.62 },
      { dir: 'close', beats: 0.5, right: [70], left: [], expr: 0.85, artic: 0.62 },
      { dir: 'close', beats: 0.5, right: [71], left: [47, 52], expr: 0.90, artic: 0.62 },
      { dir: 'close', beats: 0.5, right: [69], left: [], expr: 0.85, artic: 0.62 },
      { dir: 'close', beats: 0.5, right: [64], left: [55, 59], expr: 0.90, artic: 0.62 },
      { dir: 'close', beats: 0.5, right: [], left: [], expr: 0.35, artic: 0.50, tip: "Pausa dramática" },
      { dir: 'close', beats: 1, right: [64], left: [42, 49], expr: 0.90, artic: 0.74 },
      { dir: 'close', beats: 0.5, right: [63], left: [52, 58], expr: 0.90, artic: 0.62 },
      { dir: 'close', beats: 0.5, right: [], left: [], expr: 0.35, artic: 0.50, tip: "Pausa dramática" },
      { dir: 'close', beats: 1, right: [63], left: [49, 54], expr: 0.90, artic: 0.74 },
      { dir: 'close', beats: 0.5, right: [62, 66], left: [52, 58], expr: 0.96, artic: 0.62 },
      { dir: 'close', beats: 0.5, right: [64, 73], left: [], expr: 0.96, artic: 0.62 },
      { dir: 'open', beats: 0.5, right: [76, 79], left: [42, 49], expr: 0.96, artic: 0.62 },
      { dir: 'open', beats: 0.5, right: [64, 71], left: [], expr: 0.96, artic: 0.62 },
      { dir: 'open', beats: 0.5, right: [63, 71], left: [52, 58], expr: 0.96, artic: 0.62 },
      { dir: 'open', beats: 0.5, right: [70], left: [], expr: 0.85, artic: 0.62 },
      { dir: 'open', beats: 0.5, right: [81], left: [49, 54], expr: 0.90, artic: 0.62 },
      { dir: 'open', beats: 0.5, right: [80], left: [], expr: 0.85, artic: 0.62 },
      { dir: 'open', beats: 0.5, right: [69, 74], left: [52, 58], expr: 0.96, artic: 0.62 },
      { dir: 'open', beats: 0.5, right: [], left: [], expr: 0.35, artic: 0.50, tip: "Pausa dramática" },
      { dir: 'open', beats: 0.5, right: [63], left: [42, 49], expr: 0.90, artic: 0.62 },
      { dir: 'open', beats: 0.5, right: [64], left: [], expr: 0.85, artic: 0.62 },
      { dir: 'open', beats: 0.5, right: [63], left: [52, 58], expr: 0.90, artic: 0.62 },
      { dir: 'open', beats: 0.5, right: [70], left: [], expr: 0.85, artic: 0.62 },
      { dir: 'open', beats: 0.5, right: [62, 66], left: [49, 54], expr: 0.96, artic: 0.62 },
      { dir: 'open', beats: 0.5, right: [62, 66], left: [], expr: 0.96, artic: 0.62 },
      { dir: 'open', beats: 1, right: [66, 75], left: [52, 58], expr: 0.96, artic: 0.74 },
      { dir: 'close', beats: 0.5, right: [64, 70], left: [44, 51], expr: 0.96, artic: 0.62 },
      { dir: 'close', beats: 0.5, right: [64], left: [], expr: 0.85, artic: 0.62 },
      { dir: 'close', beats: 0.5, right: [63], left: [48, 54], expr: 0.90, artic: 0.62 },
      { dir: 'close', beats: 0.5, right: [63, 69], left: [], expr: 0.96, artic: 0.62 },
      { dir: 'close', beats: 0.5, right: [63], left: [42, 59], expr: 0.90, artic: 0.62 },
      { dir: 'close', beats: 0.5, right: [63], left: [], expr: 0.85, artic: 0.62 },
      { dir: 'close', beats: 0.5, right: [66, 69], left: [51, 57], expr: 0.96, artic: 0.62 },
      { dir: 'close', beats: 0.5, right: [75], left: [], expr: 0.85, artic: 0.62 },
      { dir: 'close', beats: 0.5, right: [63, 69], left: [47, 54], expr: 0.96, artic: 0.62 },
      { dir: 'close', beats: 0.5, right: [63, 66], left: [], expr: 0.96, artic: 0.62 },
      { dir: 'close', beats: 0.5, right: [64], left: [51, 57], expr: 0.90, artic: 0.62 },
      { dir: 'close', beats: 0.5, right: [67], left: [47], expr: 0.90, artic: 0.62 },
      { dir: 'close', beats: 0.5, right: [62, 71], left: [42, 59], expr: 0.96, artic: 0.62 },
      { dir: 'close', beats: 0.5, right: [66], left: [], expr: 0.85, artic: 0.62 },
      { dir: 'close', beats: 0.5, right: [64, 67], left: [51, 57], expr: 0.96, artic: 0.62 },
      { dir: 'close', beats: 0.5, right: [62], left: [], expr: 0.85, artic: 0.62 },
      { dir: 'open', beats: 0.5, right: [69], left: [40, 59], expr: 0.90, artic: 0.62 },
      { dir: 'open', beats: 0.5, right: [66, 71], left: [], expr: 0.96, artic: 0.62 },
      { dir: 'open', beats: 0.5, right: [71, 79], left: [56, 62], expr: 0.96, artic: 0.62 },
      { dir: 'open', beats: 0.5, right: [69, 74], left: [], expr: 0.96, artic: 0.62 },
      { dir: 'open', beats: 0.5, right: [83], left: [47, 52], expr: 0.90, artic: 0.62 },
      { dir: 'open', beats: 0.5, right: [82], left: [], expr: 0.85, artic: 0.62 },
      { dir: 'open', beats: 0.5, right: [76, 79], left: [56, 62], expr: 0.96, artic: 0.62 },
      { dir: 'open', beats: 0.5, right: [78], left: [], expr: 0.85, artic: 0.62 },
      { dir: 'open', beats: 0.5, right: [63, 69], left: [40, 59], expr: 0.96, artic: 0.62 },
      { dir: 'open', beats: 0.5, right: [71], left: [40], expr: 0.90, artic: 0.62 },
      { dir: 'open', beats: 0.5, right: [64, 71], left: [55, 59], expr: 0.96, artic: 0.62 },
      { dir: 'open', beats: 0.5, right: [64, 71], left: [40], expr: 0.96, artic: 0.62 },
      { dir: 'open', beats: 0.5, right: [64, 71], left: [47, 52], expr: 0.96, artic: 0.62 },
      { dir: 'open', beats: 0.5, right: [67], left: [40], expr: 0.90, artic: 0.62 },
      { dir: 'open', beats: 1, right: [64, 71], left: [55, 59], expr: 0.96, artic: 0.74 },
      { dir: 'close', beats: 0.5, right: [67], left: [40, 59], expr: 0.90, artic: 0.62 },
      { dir: 'close', beats: 0.5, right: [67], left: [], expr: 0.85, artic: 0.62 },
      { dir: 'close', beats: 0.5, right: [64], left: [55, 59], expr: 0.90, artic: 0.62 },
      { dir: 'close', beats: 0.5, right: [64], left: [], expr: 0.85, artic: 0.62 },
      { dir: 'close', beats: 0.5, right: [68], left: [47, 52], expr: 0.90, artic: 0.62 },
      { dir: 'close', beats: 0.5, right: [68, 71], left: [], expr: 0.96, artic: 0.62 },
      { dir: 'close', beats: 1, right: [62, 71], left: [56, 62], expr: 0.96, artic: 0.74 },
      { dir: 'close', beats: 1, right: [71, 80], left: [40, 59], expr: 0.96, artic: 0.74 },
      { dir: 'close', beats: 1, right: [65, 74], left: [56, 62], expr: 0.96, artic: 0.74 },
      { dir: 'close', beats: 0.5, right: [72], left: [40, 57], expr: 0.90, artic: 0.62 },
      { dir: 'close', beats: 0.5, right: [72, 77], left: [], expr: 0.96, artic: 0.62 },
      { dir: 'close', beats: 0.5, right: [64, 72], left: [48, 52], expr: 0.96, artic: 0.62 },
      { dir: 'close', beats: 0.5, right: [69], left: [], expr: 0.85, artic: 0.62 },
      { dir: 'open', beats: 0.5, right: [72], left: [45, 52], expr: 0.90, artic: 0.62 },
      { dir: 'open', beats: 0.5, right: [64, 71], left: [], expr: 0.96, artic: 0.62 },
      { dir: 'open', beats: 0.5, right: [69], left: [48, 52], expr: 0.90, artic: 0.62 },
      { dir: 'open', beats: 0.5, right: [69], left: [], expr: 0.85, artic: 0.62 },
      { dir: 'open', beats: 0.5, right: [69], left: [40, 57], expr: 0.90, artic: 0.62 },
      { dir: 'open', beats: 0.5, right: [69], left: [], expr: 0.85, artic: 0.62 },
      { dir: 'open', beats: 0.5, right: [69, 72], left: [48, 52], expr: 0.96, artic: 0.62 },
      { dir: 'open', beats: 0.5, right: [72], left: [], expr: 0.85, artic: 0.62 },
      { dir: 'open', beats: 0.5, right: [64, 72], left: [48, 55], expr: 0.96, artic: 0.62 },
      { dir: 'open', beats: 0.5, right: [62, 69], left: [], expr: 0.96, artic: 0.62 },
      { dir: 'open', beats: 1, right: [64], left: [52, 58], expr: 0.90, artic: 0.74 },
      { dir: 'open', beats: 1, right: [62], left: [43, 48], expr: 0.90, artic: 0.74 },
      { dir: 'open', beats: 0.5, right: [62, 71], left: [52, 58], expr: 0.96, artic: 0.62 },
      { dir: 'open', beats: 0.5, right: [70], left: [], expr: 0.85, artic: 0.62 },
      { dir: 'close', beats: 3, right: [], left: [], expr: 0.35, artic: 0.50, tip: "Pausa & Anacrusa al Estribillo" },
      { dir: 'close', beats: 0.5, right: [78], left: [51, 57], expr: 0.90, artic: 0.62 },
      { dir: 'close', beats: 0.5, right: [], left: [], expr: 0.35, artic: 0.50, tip: "Parte C · Estribillo / Trío" },
      { dir: 'close', beats: 0.5, right: [76, 79], left: [42, 49], expr: 0.96, artic: 0.62 },
      { dir: 'close', beats: 0.5, right: [78], left: [], expr: 0.85, artic: 0.62 },
      { dir: 'close', beats: 0.5, right: [64], left: [52, 58], expr: 0.90, artic: 0.62 },
      { dir: 'close', beats: 0.5, right: [65], left: [], expr: 0.85, artic: 0.62 },
      { dir: 'close', beats: 0.5, right: [62], left: [49, 54], expr: 0.90, artic: 0.62 },
      { dir: 'close', beats: 0.5, right: [64], left: [], expr: 0.85, artic: 0.62 },
      { dir: 'close', beats: 0.5, right: [63, 70], left: [52, 58], expr: 0.96, artic: 0.62 },
      { dir: 'close', beats: 0.5, right: [72], left: [], expr: 0.85, artic: 0.62 },
      { dir: 'open', beats: 0.5, right: [73], left: [40, 59], expr: 0.90, artic: 0.62 },
      { dir: 'open', beats: 0.5, right: [74, 78], left: [], expr: 0.96, artic: 0.62 },
      { dir: 'open', beats: 1, right: [71, 79], left: [56, 62], expr: 0.96, artic: 0.74 },
      { dir: 'open', beats: 0.5, right: [76, 79], left: [47, 52], expr: 0.96, artic: 0.62 },
      { dir: 'open', beats: 0.5, right: [66, 75], left: [], expr: 0.96, artic: 0.62 },
      { dir: 'open', beats: 1, right: [67, 76], left: [56, 62], expr: 0.96, artic: 0.74 },
      { dir: 'open', beats: 0.5, right: [76, 79], left: [43, 50], expr: 0.96, artic: 0.62 },
      { dir: 'open', beats: 0.5, right: [78], left: [], expr: 0.85, artic: 0.62 },
      { dir: 'open', beats: 0.5, right: [71, 76], left: [53, 59], expr: 0.96, artic: 0.62 },
      { dir: 'open', beats: 0.5, right: [79], left: [], expr: 0.85, artic: 0.62 },
      { dir: 'open', beats: 1, right: [71, 79], left: [38, 55], expr: 0.96, artic: 0.74 },
      { dir: 'open', beats: 0.5, right: [67, 74], left: [53, 59], expr: 0.96, artic: 0.62 },
      { dir: 'open', beats: 0.5, right: [62, 67], left: [], expr: 0.96, artic: 0.62 },
      { dir: 'close', beats: 0.5, right: [62, 67], left: [43, 50], expr: 0.96, artic: 0.62 },
      { dir: 'close', beats: 0.5, right: [65], left: [], expr: 0.85, artic: 0.62 },
      { dir: 'close', beats: 1, right: [63, 69], left: [51, 57], expr: 0.96, artic: 0.74 },
      { dir: 'close', beats: 0.5, right: [63, 69], left: [42, 59], expr: 0.96, artic: 0.62 },
      { dir: 'close', beats: 0.5, right: [63, 71], left: [], expr: 0.96, artic: 0.62 },
      { dir: 'close', beats: 0.5, right: [63, 72], left: [51, 57], expr: 0.96, artic: 0.62 },
      { dir: 'close', beats: 0.5, right: [63, 71], left: [], expr: 0.96, artic: 0.62 },
      { dir: 'close', beats: 1, right: [71, 78], left: [40, 59], expr: 0.96, artic: 0.74 },
      { dir: 'close', beats: 1, right: [64, 71], left: [55, 59], expr: 0.96, artic: 0.74 },
      { dir: 'close', beats: 0.5, right: [64, 71], left: [47, 52], expr: 0.96, artic: 0.62 },
      { dir: 'close', beats: 0.5, right: [64], left: [], expr: 0.85, artic: 0.62 },
      { dir: 'close', beats: 0.5, right: [67], left: [55, 59], expr: 0.90, artic: 0.62 },
      { dir: 'close', beats: 0.5, right: [68], left: [], expr: 0.85, artic: 0.62 },
      { dir: 'open', beats: 0.5, right: [69], left: [47, 54], expr: 0.90, artic: 0.62 },
      { dir: 'open', beats: 0.5, right: [70], left: [], expr: 0.85, artic: 0.62 },
      { dir: 'open', beats: 0.5, right: [71], left: [51, 57], expr: 0.90, artic: 0.62 },
      { dir: 'open', beats: 0.5, right: [71], left: [], expr: 0.85, artic: 0.62 },
      { dir: 'open', beats: 0.5, right: [69], left: [42, 59], expr: 0.90, artic: 0.62 },
      { dir: 'open', beats: 0.5, right: [69], left: [], expr: 0.85, artic: 0.62 },
      { dir: 'open', beats: 0.5, right: [69], left: [51, 57], expr: 0.90, artic: 0.62 },
      { dir: 'open', beats: 0.5, right: [66], left: [], expr: 0.85, artic: 0.62 },
      { dir: 'open', beats: 0.5, right: [71], left: [47, 54], expr: 0.90, artic: 0.62 },
      { dir: 'open', beats: 0.5, right: [69, 78], left: [], expr: 0.96, artic: 0.62 },
      { dir: 'open', beats: 1, right: [64, 71], left: [51, 57], expr: 0.96, artic: 0.74 },
      { dir: 'open', beats: 1, right: [62], left: [42, 59], expr: 0.90, artic: 0.74 },
      { dir: 'open', beats: 0.5, right: [71], left: [51, 57], expr: 0.90, artic: 0.62 },
      { dir: 'open', beats: 0.5, right: [66, 72], left: [], expr: 0.96, artic: 0.62 },
      { dir: 'close', beats: 1, right: [62], left: [47, 54], expr: 0.90, artic: 0.74 },
      { dir: 'close', beats: 1, right: [69], left: [51, 57], expr: 0.90, artic: 0.74 },
      { dir: 'close', beats: 0.5, right: [64], left: [40, 57], expr: 0.90, artic: 0.62 },
      { dir: 'close', beats: 0.5, right: [64], left: [], expr: 0.85, artic: 0.62 },
      { dir: 'close', beats: 0.5, right: [62, 66], left: [49, 52], expr: 0.96, artic: 0.62 },
      { dir: 'close', beats: 0.5, right: [71], left: [], expr: 0.85, artic: 0.62 },
      { dir: 'close', beats: 0.5, right: [63], left: [40, 59], expr: 0.90, artic: 0.62 },
      { dir: 'close', beats: 0.5, right: [63], left: [], expr: 0.85, artic: 0.62 },
      { dir: 'close', beats: 0.5, right: [64], left: [55, 59], expr: 0.90, artic: 0.62 },
      { dir: 'close', beats: 0.5, right: [71], left: [], expr: 0.85, artic: 0.62 },
      { dir: 'close', beats: 0.5, right: [67, 71], left: [47, 52], expr: 0.96, artic: 0.62 },
      { dir: 'close', beats: 0.5, right: [66], left: [], expr: 0.85, artic: 0.62 },
      { dir: 'close', beats: 0.5, right: [68], left: [55, 59], expr: 0.90, artic: 0.62 },
      { dir: 'close', beats: 0.5, right: [70], left: [], expr: 0.85, artic: 0.62 },
      { dir: 'open', beats: 1, right: [62], left: [40, 59], expr: 0.90, artic: 0.74 },
      { dir: 'open', beats: 1, right: [76], left: [56, 62], expr: 0.90, artic: 0.74 },
      { dir: 'open', beats: 0.5, right: [71, 76], left: [47, 52], expr: 0.96, artic: 0.62 },
      { dir: 'open', beats: 0.5, right: [63, 71], left: [], expr: 0.96, artic: 0.62 },
      { dir: 'open', beats: 0.5, right: [67], left: [56, 62], expr: 0.90, artic: 0.62 },
      { dir: 'open', beats: 0.5, right: [64], left: [], expr: 0.85, artic: 0.62 },
      { dir: 'open', beats: 1, right: [64], left: [40, 59], expr: 0.90, artic: 0.74 },
      { dir: 'open', beats: 0.5, right: [64, 71], left: [56, 62], expr: 0.96, artic: 0.62 },
      { dir: 'open', beats: 0.5, right: [64, 72], left: [], expr: 0.96, artic: 0.62 },
      { dir: 'open', beats: 1, right: [67], left: [38, 55], expr: 0.90, artic: 0.74 },
      { dir: 'open', beats: 0.5, right: [67, 71], left: [59, 62], expr: 0.96, artic: 0.62 },
      { dir: 'open', beats: 0.5, right: [71, 74], left: [], expr: 0.96, artic: 0.62 },
      { dir: 'close', beats: 1, right: [62, 71], left: [43, 50], expr: 0.96, artic: 0.74 },
      { dir: 'close', beats: 1, right: [69], left: [48, 52], expr: 0.90, artic: 0.74 },
      { dir: 'close', beats: 1, right: [69], left: [40, 57], expr: 0.90, artic: 0.74 },
      { dir: 'close', beats: 0.5, right: [72], left: [48, 52], expr: 0.90, artic: 0.62 },
      { dir: 'close', beats: 0.5, right: [69], left: [], expr: 0.85, artic: 0.62 },
      { dir: 'close', beats: 0.5, right: [62, 71], left: [40, 59], expr: 0.96, artic: 0.62 },
      { dir: 'close', beats: 0.5, right: [66], left: [], expr: 0.85, artic: 0.62 },
      { dir: 'close', beats: 1, right: [64, 71], left: [55, 59], expr: 0.96, artic: 0.74 },
      { dir: 'close', beats: 0.5, right: [64, 71], left: [47, 52], expr: 0.96, artic: 0.62 },
      { dir: 'close', beats: 0.5, right: [64], left: [], expr: 0.85, artic: 0.62 },
      { dir: 'close', beats: 0.5, right: [67], left: [55, 59], expr: 0.90, artic: 0.62 },
      { dir: 'close', beats: 0.5, right: [68], left: [], expr: 0.85, artic: 0.62 },
      { dir: 'open', beats: 0.5, right: [69], left: [47, 54], expr: 0.90, artic: 0.62 },
      { dir: 'open', beats: 0.5, right: [70], left: [], expr: 0.85, artic: 0.62 },
      { dir: 'open', beats: 1, right: [71], left: [51, 57], expr: 0.90, artic: 0.74 },
      { dir: 'open', beats: 0.5, right: [71], left: [42, 59], expr: 0.90, artic: 0.62 },
      { dir: 'open', beats: 0.5, right: [], left: [], expr: 0.35, artic: 0.50, tip: "Pausa dramática" },
      { dir: 'open', beats: 0.5, right: [66, 71], left: [51, 57], expr: 0.96, artic: 0.62 },
      { dir: 'open', beats: 0.5, right: [], left: [], expr: 0.35, artic: 0.50, tip: "Pausa dramática" },
      { dir: 'open', beats: 0.5, right: [71, 78], left: [48, 55], expr: 0.96, artic: 0.62 },
      { dir: 'open', beats: 0.5, right: [], left: [], expr: 0.35, artic: 0.50, tip: "Pausa dramática" },
      { dir: 'open', beats: 0.5, right: [67, 71], left: [52, 58], expr: 0.96, artic: 0.62 },
      { dir: 'open', beats: 0.5, right: [], left: [], expr: 0.35, artic: 0.50, tip: "Pausa dramática" },
      { dir: 'open', beats: 0.5, right: [71], left: [43, 48], expr: 0.90, artic: 0.62 },
      { dir: 'open', beats: 0.5, right: [70], left: [], expr: 0.85, artic: 0.62 },
      { dir: 'open', beats: 0.5, right: [71], left: [52, 58], expr: 0.90, artic: 0.62 },
      { dir: 'open', beats: 0.5, right: [], left: [], expr: 0.35, artic: 0.50, tip: "Pausa dramática" },
      { dir: 'close', beats: 0.5, right: [62, 67], left: [45, 52], expr: 0.96, artic: 0.62 },
      { dir: 'close', beats: 0.5, right: [], left: [], expr: 0.35, artic: 0.50, tip: "Pausa dramática" },
      { dir: 'close', beats: 0.5, right: [69], left: [49, 55], expr: 0.90, artic: 0.62 },
      { dir: 'close', beats: 1.5, right: [], left: [], expr: 0.35, artic: 0.50, tip: "Corte & Reexposición Tutti" },
      { dir: 'close', beats: 0.5, right: [69], left: [49, 55], expr: 0.90, artic: 0.62 },
      { dir: 'close', beats: 0.5, right: [], left: [], expr: 0.35, artic: 0.50, tip: "Pausa dramática" },
      { dir: 'close', beats: 1, right: [63, 71], left: [40, 59], expr: 0.96, artic: 0.74, tip: "Parte A' · Tutti Orquesta Típica" },
      { dir: 'close', beats: 0.5, right: [64, 71], left: [55, 59], expr: 0.96, artic: 0.62 },
      { dir: 'close', beats: 0.5, right: [74], left: [], expr: 0.85, artic: 0.62 },
      { dir: 'close', beats: 0.5, right: [71, 75], left: [47, 52], expr: 0.96, artic: 0.62 },
      { dir: 'close', beats: 0.5, right: [71], left: [], expr: 0.85, artic: 0.62 },
      { dir: 'close', beats: 0.5, right: [64], left: [55, 59], expr: 0.90, artic: 0.62 },
      { dir: 'close', beats: 0.5, right: [64, 71], left: [], expr: 0.96, artic: 0.62 },
      { dir: 'open', beats: 0.5, right: [72], left: [40, 59], expr: 0.90, artic: 0.62 },
      { dir: 'open', beats: 0.5, right: [62, 71], left: [], expr: 0.96, artic: 0.62 },
      { dir: 'open', beats: 1, right: [64, 71], left: [55, 59], expr: 0.96, artic: 0.74 },
      { dir: 'open', beats: 0.5, right: [67, 71], left: [47, 52], expr: 0.96, artic: 0.62 },
      { dir: 'open', beats: 0.5, right: [67, 76], left: [], expr: 0.96, artic: 0.62 },
      { dir: 'open', beats: 0.5, right: [67, 76], left: [55, 59], expr: 0.96, artic: 0.62 },
      { dir: 'open', beats: 0.5, right: [71, 79], left: [], expr: 0.96, artic: 0.62 },
      { dir: 'open', beats: 0.5, right: [76, 79], left: [40, 59], expr: 0.96, artic: 0.62 },
      { dir: 'open', beats: 0.5, right: [67, 76], left: [], expr: 0.96, artic: 0.62 },
      { dir: 'open', beats: 0.5, right: [71, 76], left: [55, 59], expr: 0.96, artic: 0.62 },
      { dir: 'open', beats: 0.5, right: [71, 79], left: [], expr: 0.96, artic: 0.62 },
      { dir: 'open', beats: 1, right: [79, 83], left: [47, 52], expr: 0.96, artic: 0.74 },
      { dir: 'open', beats: 0.5, right: [67, 76], left: [55, 59], expr: 0.96, artic: 0.62 },
      { dir: 'open', beats: 0.5, right: [71, 78], left: [], expr: 0.96, artic: 0.62 },
      { dir: 'close', beats: 0.5, right: [71, 76], left: [40, 59], expr: 0.96, artic: 0.62 },
      { dir: 'close', beats: 0.5, right: [64, 71], left: [], expr: 0.96, artic: 0.62 },
      { dir: 'close', beats: 0.5, right: [62, 67], left: [59, 62], expr: 0.96, artic: 0.62 },
      { dir: 'close', beats: 0.5, right: [67, 74], left: [], expr: 0.96, artic: 0.62 },
      { dir: 'close', beats: 0.5, right: [71, 74], left: [38, 55], expr: 0.96, artic: 0.62 },
      { dir: 'close', beats: 0.5, right: [74, 81], left: [], expr: 0.96, artic: 0.62 },
      { dir: 'close', beats: 1, right: [71, 74], left: [59, 62], expr: 0.96, artic: 0.74 },
      { dir: 'close', beats: 1, right: [71, 74], left: [43, 50], expr: 0.96, artic: 0.74 },
      { dir: 'close', beats: 0.5, right: [70, 74], left: [59, 62], expr: 0.96, artic: 0.62 },
      { dir: 'close', beats: 0.5, right: [71, 79], left: [], expr: 0.96, artic: 0.62 },
      { dir: 'close', beats: 1, right: [71, 79], left: [38, 55], expr: 0.96, artic: 0.74 },
      { dir: 'close', beats: 1, right: [67, 74], left: [59, 62], expr: 0.96, artic: 0.74 },
      { dir: 'open', beats: 1, right: [74, 79], left: [43, 50], expr: 0.96, artic: 0.74 },
      { dir: 'open', beats: 0.5, right: [69], left: [48, 52], expr: 0.90, artic: 0.62 },
      { dir: 'open', beats: 0.5, right: [72], left: [], expr: 0.85, artic: 0.62 },
      { dir: 'open', beats: 1, right: [72, 76], left: [40, 57], expr: 0.96, artic: 0.74 },
      { dir: 'open', beats: 1, right: [72], left: [48, 52], expr: 0.90, artic: 0.74 },
      { dir: 'open', beats: 0.5, right: [72], left: [45, 52], expr: 0.90, artic: 0.62 },
      { dir: 'open', beats: 0.5, right: [69], left: [], expr: 0.85, artic: 0.62 },
      { dir: 'open', beats: 0.5, right: [69, 72], left: [48, 52], expr: 0.96, artic: 0.62 },
      { dir: 'open', beats: 0.5, right: [66, 69], left: [], expr: 0.96, artic: 0.62 },
      { dir: 'open', beats: 0.5, right: [69], left: [40, 57], expr: 0.90, artic: 0.62 },
      { dir: 'open', beats: 0.5, right: [69, 72], left: [], expr: 0.96, artic: 0.62 },
      { dir: 'open', beats: 1, right: [72, 81], left: [48, 52], expr: 0.96, artic: 0.74 },
      { dir: 'close', beats: 0.5, right: [72, 81], left: [45, 52], expr: 0.96, artic: 0.62 },
      { dir: 'close', beats: 0.5, right: [69, 78], left: [], expr: 0.96, artic: 0.62 },
      { dir: 'close', beats: 0.5, right: [71, 78], left: [48, 52], expr: 0.96, artic: 0.62 },
      { dir: 'close', beats: 0.5, right: [], left: [], expr: 0.35, artic: 0.50, tip: "Pausa dramática" },
      { dir: 'close', beats: 1, right: [73], left: [46, 51], expr: 0.90, artic: 0.74 },
      { dir: 'close', beats: 0.5, right: [75], left: [49, 55], expr: 0.90, artic: 0.62 },
      { dir: 'close', beats: 0.5, right: [63, 70], left: [], expr: 0.96, artic: 0.62 },
      { dir: 'close', beats: 1, right: [64, 71], left: [42, 49], expr: 0.96, artic: 0.74 },
      { dir: 'close', beats: 1, right: [66], left: [52, 58], expr: 0.90, artic: 0.74 },
      { dir: 'close', beats: 1, right: [69], left: [40, 57], expr: 0.90, artic: 0.74 },
      { dir: 'close', beats: 1, right: [62], left: [49, 55], expr: 0.90, artic: 0.74 },
      { dir: 'open', beats: 1, right: [66], left: [40, 59], expr: 0.90, artic: 0.74 },
      { dir: 'open', beats: 1, right: [67], left: [55, 59], expr: 0.90, artic: 0.74 },
      { dir: 'open', beats: 1, right: [67], left: [47, 52], expr: 0.90, artic: 0.74 },
      { dir: 'open', beats: 1, right: [71], left: [55, 59], expr: 0.90, artic: 0.74 },
      { dir: 'open', beats: 1, right: [71], left: [40, 59], expr: 0.90, artic: 0.74 },
      { dir: 'open', beats: 1, right: [71], left: [55, 59], expr: 0.90, artic: 0.74 },
      { dir: 'open', beats: 0.5, right: [64, 71], left: [47, 52], expr: 0.96, artic: 0.62 },
      { dir: 'open', beats: 0.5, right: [64, 71], left: [], expr: 0.96, artic: 0.62 },
      { dir: 'open', beats: 1, right: [71, 76], left: [55, 59], expr: 0.96, artic: 0.74 },
      { dir: 'close', beats: 0.5, right: [71, 76], left: [43, 50], expr: 0.96, artic: 0.62 },
      { dir: 'close', beats: 0.5, right: [71], left: [], expr: 0.85, artic: 0.62 },
      { dir: 'close', beats: 0.5, right: [74], left: [59, 62], expr: 0.90, artic: 0.62 },
      { dir: 'close', beats: 1, right: [], left: [], expr: 0.35, artic: 0.50, tip: "Pausa dramática" },
      { dir: 'close', beats: 0.5, right: [74], left: [], expr: 0.85, artic: 0.62 },
      { dir: 'close', beats: 1, right: [74], left: [59, 62], expr: 0.90, artic: 0.74 },
      { dir: 'close', beats: 0.5, right: [74], left: [43, 50], expr: 0.90, artic: 0.62 },
      { dir: 'close', beats: 0.5, right: [], left: [], expr: 0.35, artic: 0.50, tip: "Pausa dramática" },
      { dir: 'close', beats: 0.5, right: [74], left: [59, 62], expr: 0.90, artic: 0.62 },
      { dir: 'close', beats: 0.5, right: [71], left: [], expr: 0.85, artic: 0.62 },
      { dir: 'close', beats: 0.5, right: [62, 71], left: [38, 55], expr: 0.96, artic: 0.62 },
      { dir: 'close', beats: 0.5, right: [71], left: [], expr: 0.85, artic: 0.62 },
      { dir: 'close', beats: 0.5, right: [71, 74], left: [59, 62], expr: 0.96, artic: 0.62 },
      { dir: 'close', beats: 0.5, right: [67], left: [], expr: 0.85, artic: 0.62 },
      { dir: 'open', beats: 0.5, right: [62, 69], left: [38, 57], expr: 0.96, artic: 0.62 },
      { dir: 'open', beats: 0.5, right: [70], left: [], expr: 0.85, artic: 0.62 },
      { dir: 'open', beats: 1, right: [66, 72], left: [54, 60], expr: 0.96, artic: 0.74 },
      { dir: 'open', beats: 2, right: [], left: [], expr: 0.35, artic: 0.50, tip: "Puente · Pausa y Cortes Staccato" },
      { dir: 'open', beats: 1, right: [], left: [], expr: 0.35, artic: 0.50, tip: "Pausa dramática" },
      { dir: 'open', beats: 1, right: [69], left: [48, 52], expr: 0.90, artic: 0.74 },
      { dir: 'open', beats: 0.5, right: [69, 72], left: [40, 57], expr: 0.96, artic: 0.62 },
      { dir: 'open', beats: 0.5, right: [69], left: [], expr: 0.85, artic: 0.62 },
      { dir: 'open', beats: 1, right: [69, 72], left: [48, 52], expr: 0.96, artic: 0.74 },
      { dir: 'close', beats: 1, right: [66], left: [47, 54], expr: 0.90, artic: 0.74 },
      { dir: 'close', beats: 1, right: [71], left: [51, 57], expr: 0.90, artic: 0.74 },
      { dir: 'close', beats: 1, right: [65, 73], left: [46, 51], expr: 0.96, artic: 0.74 },
      { dir: 'close', beats: 1, right: [75], left: [49, 55], expr: 0.90, artic: 0.74 },
      { dir: 'close', beats: 1, right: [64], left: [42, 49], expr: 0.90, artic: 0.74 },
      { dir: 'close', beats: 0.5, right: [66], left: [52, 58], expr: 0.90, artic: 0.62 },
      { dir: 'close', beats: 0.5, right: [63], left: [], expr: 0.85, artic: 0.62 },
      { dir: 'close', beats: 1, right: [64], left: [49, 54], expr: 0.90, artic: 0.74 },
      { dir: 'close', beats: 1, right: [62], left: [52, 58], expr: 0.90, artic: 0.74 },
      { dir: 'open', beats: 1, right: [62, 66], left: [42, 49], expr: 0.96, artic: 0.74 },
      { dir: 'open', beats: 0.5, right: [64], left: [52, 58], expr: 0.90, artic: 0.62 },
      { dir: 'open', beats: 0.5, right: [71], left: [], expr: 0.85, artic: 0.62 },
      { dir: 'open', beats: 0.5, right: [71], left: [47, 52], expr: 0.90, artic: 0.62 },
      { dir: 'open', beats: 0.5, right: [63, 70], left: [], expr: 0.96, artic: 0.62 },
      { dir: 'open', beats: 0.5, right: [64, 71], left: [56, 62], expr: 0.96, artic: 0.62 },
      { dir: 'open', beats: 0.5, right: [], left: [], expr: 0.35, artic: 0.50, tip: "Pausa dramática" },
      { dir: 'open', beats: 0.5, right: [79], left: [40, 59], expr: 0.90, artic: 0.62 },
      { dir: 'open', beats: 0.5, right: [75], left: [], expr: 0.85, artic: 0.62 },
      { dir: 'open', beats: 0.5, right: [79], left: [56, 62], expr: 0.90, artic: 0.62 },
      { dir: 'open', beats: 1.5, right: [], left: [], expr: 0.35, artic: 0.50, tip: "Pausa dramática" },
      { dir: 'open', beats: 0.5, right: [64], left: [56, 62], expr: 0.90, artic: 0.62 },
      { dir: 'open', beats: 0.5, right: [], left: [], expr: 0.35, artic: 0.50, tip: "Pausa dramática" },
      { dir: 'close', beats: 0.5, right: [63], left: [40, 59], expr: 0.90, artic: 0.62 },
      { dir: 'close', beats: 1.5, right: [], left: [], expr: 0.35, artic: 0.50, tip: "Pausa dramática" },
      { dir: 'close', beats: 0.5, right: [63], left: [47, 52], expr: 0.90, artic: 0.62 },
      { dir: 'close', beats: 0.5, right: [], left: [], expr: 0.35, artic: 0.50, tip: "Pausa dramática" },
      { dir: 'close', beats: 0.5, right: [71], left: [56, 62], expr: 0.90, artic: 0.62 },
      { dir: 'close', beats: 0.5, right: [], left: [], expr: 0.35, artic: 0.50, tip: "Pausa dramática" },
      { dir: 'close', beats: 0.5, right: [63], left: [42, 49], expr: 0.90, artic: 0.62, tip: "Parte B' · Variación Final de Bandoneones" },
      { dir: 'close', beats: 0.5, right: [64], left: [], expr: 0.85, artic: 0.62 },
      { dir: 'close', beats: 0.5, right: [64], left: [52, 58], expr: 0.90, artic: 0.62 },
      { dir: 'close', beats: 0.5, right: [66], left: [], expr: 0.85, artic: 0.62 },
      { dir: 'close', beats: 1, right: [62, 67], left: [49, 54], expr: 0.96, artic: 0.74 },
      { dir: 'close', beats: 1, right: [67], left: [52, 58], expr: 0.90, artic: 0.74 },
      { dir: 'open', beats: 0.5, right: [62], left: [42, 49], expr: 0.90, artic: 0.62 },
      { dir: 'open', beats: 0.5, right: [64], left: [], expr: 0.85, artic: 0.62 },
      { dir: 'open', beats: 1, right: [66], left: [52, 58], expr: 0.90, artic: 0.74 },
      { dir: 'open', beats: 1, right: [63], left: [49, 54], expr: 0.90, artic: 0.74 },
      { dir: 'open', beats: 0.5, right: [62, 66], left: [52, 58], expr: 0.96, artic: 0.62 },
      { dir: 'open', beats: 0.5, right: [66, 70], left: [], expr: 0.96, artic: 0.62 },
      { dir: 'open', beats: 1, right: [63, 70], left: [47, 54], expr: 0.96, artic: 0.74 },
      { dir: 'open', beats: 0.5, right: [63], left: [51, 57], expr: 0.90, artic: 0.62 },
      { dir: 'open', beats: 0.5, right: [64], left: [], expr: 0.85, artic: 0.62 },
      { dir: 'open', beats: 1, right: [62, 66], left: [42, 59], expr: 0.96, artic: 0.74 },
      { dir: 'open', beats: 1, right: [63], left: [51, 57], expr: 0.90, artic: 0.74 },
      { dir: 'close', beats: 1, right: [63], left: [47, 54], expr: 0.90, artic: 0.74 },
      { dir: 'close', beats: 0.5, right: [63], left: [51, 57], expr: 0.90, artic: 0.62 },
      { dir: 'close', beats: 0.5, right: [63, 70], left: [], expr: 0.96, artic: 0.62 },
      { dir: 'close', beats: 0.5, right: [66, 75], left: [42, 59], expr: 0.96, artic: 0.62 },
      { dir: 'close', beats: 0.5, right: [66, 70], left: [], expr: 0.96, artic: 0.62 },
      { dir: 'close', beats: 1, right: [63, 71], left: [51, 57], expr: 0.96, artic: 0.74 },
      { dir: 'close', beats: 0.5, right: [63, 70], left: [47, 54], expr: 0.96, artic: 0.62 },
      { dir: 'close', beats: 0.5, right: [64], left: [], expr: 0.85, artic: 0.62 },
      { dir: 'close', beats: 0.5, right: [66, 71], left: [51, 57], expr: 0.96, artic: 0.62 },
      { dir: 'close', beats: 0.5, right: [66], left: [], expr: 0.85, artic: 0.62 },
      { dir: 'close', beats: 1, right: [62, 66], left: [42, 59], expr: 0.96, artic: 0.74 },
      { dir: 'close', beats: 1, right: [63], left: [51, 57], expr: 0.90, artic: 0.74 },
      { dir: 'open', beats: 1, right: [63], left: [40, 59], expr: 0.90, artic: 0.74 },
      { dir: 'open', beats: 1, right: [64], left: [56, 62], expr: 0.90, artic: 0.74 },
      { dir: 'open', beats: 0.5, right: [63], left: [47, 52], expr: 0.90, artic: 0.62 },
      { dir: 'open', beats: 0.5, right: [62], left: [], expr: 0.85, artic: 0.62 },
      { dir: 'open', beats: 0.5, right: [64], left: [56, 62], expr: 0.90, artic: 0.62 },
      { dir: 'open', beats: 0.5, right: [66], left: [], expr: 0.85, artic: 0.62 },
      { dir: 'open', beats: 1, right: [63], left: [40, 59], expr: 0.90, artic: 0.74 },
      { dir: 'open', beats: 0.5, right: [64], left: [55, 59], expr: 0.90, artic: 0.62 },
      { dir: 'open', beats: 0.5, right: [64, 67], left: [], expr: 0.96, artic: 0.62 },
      { dir: 'open', beats: 0.5, right: [67], left: [47, 52], expr: 0.90, artic: 0.62 },
      { dir: 'open', beats: 0.5, right: [63, 67], left: [], expr: 0.96, artic: 0.62 },
      { dir: 'open', beats: 0.5, right: [71, 76], left: [55, 59], expr: 0.96, artic: 0.62 },
      { dir: 'open', beats: 0.5, right: [82], left: [], expr: 0.85, artic: 0.62 },
      { dir: 'close', beats: 0.5, right: [75, 81], left: [40, 59], expr: 0.96, artic: 0.62 },
      { dir: 'close', beats: 0.5, right: [71, 76], left: [], expr: 0.96, artic: 0.62 },
      { dir: 'close', beats: 0.5, right: [64, 71], left: [55, 59], expr: 0.96, artic: 0.62 },
      { dir: 'close', beats: 0.5, right: [64, 71], left: [40], expr: 0.96, artic: 0.62 },
      { dir: 'close', beats: 0.5, right: [71], left: [47, 52], expr: 0.90, artic: 0.62 },
      { dir: 'close', beats: 0.5, right: [67, 76], left: [], expr: 0.96, artic: 0.62 },
      { dir: 'close', beats: 0.5, right: [71], left: [55, 59], expr: 0.90, artic: 0.62 },
      { dir: 'close', beats: 0.5, right: [67], left: [], expr: 0.85, artic: 0.62 },
      { dir: 'close', beats: 0.5, right: [64, 67], left: [40, 59], expr: 0.96, artic: 0.62 },
      { dir: 'close', beats: 0.5, right: [66], left: [], expr: 0.85, artic: 0.62 },
      { dir: 'close', beats: 1, right: [64], left: [55, 59], expr: 0.90, artic: 0.74 },
      { dir: 'close', beats: 1, right: [64], left: [47, 52], expr: 0.90, artic: 0.74 },
      { dir: 'close', beats: 1, right: [64], left: [56, 62], expr: 0.90, artic: 0.74 },
      { dir: 'open', beats: 0.5, right: [64], left: [40, 59], expr: 0.90, artic: 0.62 },
      { dir: 'open', beats: 0.5, right: [64, 71], left: [], expr: 0.96, artic: 0.62 },
      { dir: 'open', beats: 1, right: [71, 74], left: [56, 62], expr: 0.96, artic: 0.74 },
      { dir: 'open', beats: 0.5, right: [64, 72], left: [40, 57], expr: 0.96, artic: 0.62 },
      { dir: 'open', beats: 0.5, right: [72, 77], left: [], expr: 0.96, artic: 0.62 },
      { dir: 'open', beats: 0.5, right: [76], left: [48, 52], expr: 0.90, artic: 0.62 },
      { dir: 'open', beats: 0.5, right: [64, 69], left: [], expr: 0.96, artic: 0.62 },
      { dir: 'open', beats: 0.5, right: [64, 72], left: [45, 52], expr: 0.96, artic: 0.62 },
      { dir: 'open', beats: 0.5, right: [64, 72], left: [], expr: 0.96, artic: 0.62 },
      { dir: 'open', beats: 1, right: [69], left: [48, 52], expr: 0.90, artic: 0.74 },
      { dir: 'open', beats: 1, right: [69], left: [40, 57], expr: 0.90, artic: 0.74 },
      { dir: 'open', beats: 0.5, right: [64, 71], left: [48, 52], expr: 0.96, artic: 0.62 },
      { dir: 'open', beats: 0.5, right: [64, 72], left: [], expr: 0.96, artic: 0.62 },
      { dir: 'close', beats: 0.5, right: [69, 72], left: [40, 59], expr: 0.96, artic: 0.62 },
      { dir: 'close', beats: 0.5, right: [62, 69], left: [], expr: 0.96, artic: 0.62 },
      { dir: 'close', beats: 1, right: [64], left: [56, 62], expr: 0.90, artic: 0.74 },
      { dir: 'close', beats: 0.5, right: [62], left: [47, 52], expr: 0.90, artic: 0.62 },
      { dir: 'close', beats: 0.5, right: [63], left: [], expr: 0.85, artic: 0.62 },
      { dir: 'close', beats: 0.5, right: [71], left: [56, 62], expr: 0.90, artic: 0.62 },
      { dir: 'open', beats: 0.5, right: [66, 71], left: [], expr: 0.96, artic: 0.62, tip: "Coda · Final D'Arienzo (Chan-Chan!)" },
      { dir: 'open', beats: 1, right: [64, 71], left: [40, 59], expr: 0.96, artic: 0.74 },
      { dir: 'open', beats: 0.5, right: [62, 69], left: [56, 62], expr: 0.96, artic: 0.62 },
      { dir: 'open', beats: 0.5, right: [63, 70], left: [], expr: 0.96, artic: 0.62 },
      { dir: 'open', beats: 1, right: [62, 70], left: [47, 52], expr: 0.96, artic: 0.74 },
      { dir: 'open', beats: 0.5, right: [71, 78], left: [56, 62], expr: 0.96, artic: 0.62 },
      { dir: 'open', beats: 0.5, right: [62, 71], left: [], expr: 0.96, artic: 0.62 },
      { dir: 'open', beats: 0.5, right: [62, 69], left: [40, 59], expr: 0.96, artic: 0.62 },
      { dir: 'open', beats: 0.5, right: [66, 71], left: [], expr: 0.96, artic: 0.62 },
      { dir: 'open', beats: 0.5, right: [64], left: [56, 62], expr: 0.90, artic: 0.62 },
      { dir: 'open', beats: 0.5, right: [62, 70], left: [], expr: 0.96, artic: 0.62 },
      { dir: 'open', beats: 0.5, right: [63, 71], left: [47, 52], expr: 0.96, artic: 0.62 },
      { dir: 'open', beats: 0.5, right: [63, 71], left: [], expr: 0.96, artic: 0.62 },
      { dir: 'open', beats: 1, right: [64, 71], left: [56, 62], expr: 0.96, artic: 0.74 },
      { dir: 'open', beats: 0.5, right: [62, 71], left: [40, 59], expr: 0.96, artic: 0.62 },
      { dir: 'open', beats: 0.5, right: [74], left: [], expr: 0.85, artic: 0.62 },
      { dir: 'open', beats: 0.5, right: [80, 83], left: [56, 62], expr: 0.96, artic: 0.62 },
      { dir: 'open', beats: 0.5, right: [71, 75], left: [47, 54], expr: 0.96, artic: 0.62, tip: "¡CHAN! (B7 staccato)" },
      { dir: 'open', beats: 1.5, right: [64, 67, 71], left: [40, 52], expr: 0.96, artic: 0.84, tip: "¡CHAN! (Mi menor · Final D'Arienzo)" },
    ],
  },
};

/**
 * Parses a Standard MIDI File (.mid) ArrayBuffer into a playable tutorial score.
 */
export function parseMidiToScore(arrayBuffer, title = 'MIDI Importado') {
  const dv = new DataView(arrayBuffer);
  if (dv.getUint32(0) !== 0x4d546864) throw new Error('Archivo MIDI inválido');
  const ntrks = dv.getUint16(10);
  const division = dv.getUint16(12);
  let pos = 8 + dv.getUint32(4);
  let tempoUs = 500000;
  const rawEvents = [];

  for (let tr = 0; tr < ntrks && pos + 8 <= dv.byteLength; tr++) {
    const id = dv.getUint32(pos);
    const len = dv.getUint32(pos + 4);
    pos += 8;
    const end = Math.min(dv.byteLength, pos + len);
    if (id !== 0x4d54726b) {
      pos = end;
      continue;
    }
    let p = pos;
    let tick = 0;
    let running = 0;
    const readVar = () => {
      let v = 0;
      while (p < end) {
        const b = dv.getUint8(p++);
        v = (v << 7) | (b & 0x7f);
        if ((b & 0x80) === 0) break;
      }
      return v;
    };
    while (p < end) {
      tick += readVar();
      if (p >= end) break;
      let st = dv.getUint8(p);
      if (st < 0x80) {
        st = running;
      } else {
        p++;
        if (st < 0xf0) running = st;
      }
      if (st === 0xff) {
        const meta = dv.getUint8(p++);
        const mlen = readVar();
        if (meta === 0x51 && mlen === 3 && p + 3 <= end) {
          tempoUs = (dv.getUint8(p) << 16) | (dv.getUint8(p + 1) << 8) | dv.getUint8(p + 2);
        }
        p += mlen;
      } else if (st === 0xf0 || st === 0xf7) {
        p += readVar();
      } else {
        const cmd = st & 0xf0;
        const d1 = dv.getUint8(p++);
        const d2 = (cmd === 0xc0 || cmd === 0xd0) ? 0 : dv.getUint8(p++);
        if (cmd === 0x90 && d2 > 0) {
          rawEvents.push({ tick, ch: st & 0x0f, note: d1 });
        }
      }
    }
    pos = end;
  }

  rawEvents.sort((a, b) => a.tick - b.tick);
  // Group simultaneous notes (within 1/16th beat) into tutorial steps (cap at 120 steps for crisp rendering)
  const quant = Math.max(1, Math.round(division / 4));
  const groups = [];
  for (const ev of rawEvents) {
    const qTick = Math.round(ev.tick / quant) * quant;
    const last = groups[groups.length - 1];
    if (last && last.tick === qTick) {
      if (ev.ch === 0 || (ev.ch > 1 && ev.note < 60)) last.left.push(ev.note);
      else last.right.push(ev.note);
    } else {
      groups.push({
        tick: qTick,
        left: (ev.ch === 0 || (ev.ch > 1 && ev.note < 60)) ? [ev.note] : [],
        right: (ev.ch === 0 || (ev.ch > 1 && ev.note < 60)) ? [] : [ev.note],
      });
    }
    if (groups.length >= 120) break;
  }

  const steps = groups.map((g, i) => {
    const nextTick = i + 1 < groups.length ? groups[i + 1].tick : g.tick + division;
    const beats = Math.max(0.5, Math.min(2, (nextTick - g.tick) / division));
    return {
      dir: Math.floor(i / 8) % 2 === 0 ? 'open' : 'close',
      beats,
      right: [...new Set(g.right)].slice(0, 3),
      left: [...new Set(g.left)].slice(0, 3),
      tip: `Compás ${Math.floor(i / 4) + 1}`,
    };
  });

  return {
    title,
    subtitle: `Archivo MIDI importado (${steps.length} pasos)`,
    bpm: Math.round(60_000_000 / tempoUs),
    timeSig: '4/4',
    steps: steps.length > 0 ? steps : [{ dir: 'open', beats: 1, right: [69], left: [], tip: 'Sin notas' }],
  };
}

/**
 * Renders the Grand Staff SVG for a tutorial score.
 * Treble staff lines: E4(30), G4(32), B4(34), D5(36), F5(38) -> step_spacing = 5.5 px
 * Bass staff lines:   G2(18), B2(20), D3(22), F3(24), A3(26)
 */
export function renderScoreSVG(svgEl, score, currentIndex, completedCount, latinNotation = true) {
  const stepWidth = 58;
  const leftMargin = 78;
  const rightMargin = 28;
  const totalW = Math.max(760, leftMargin + score.steps.length * stepWidth + rightMargin);
  const totalH = 212;

  svgEl.setAttribute('viewBox', `0 0 ${totalW} ${totalH}`);
  svgEl.style.minWidth = `${totalW}px`;

  const trebleBottomY = 92; // E4 (absStep 30)
  const bassBottomY = 178;  // G2 (absStep 18)
  const halfSpace = 5.5;    // vertical pixels per diatonic step

  const yForTreble = (absStep) => trebleBottomY - (absStep - 30) * halfSpace;
  const yForBass = (absStep) => bassBottomY - (absStep - 18) * halfSpace;

  let html = '';

  // Staff background subtle tint
  html += `<rect x="0" y="0" width="${totalW}" height="${totalH}" rx="10" fill="#130d0a"/>`;

  // Treble 5 lines (y = 92, 81, 70, 59, 48)
  for (let i = 0; i < 5; i++) {
    const y = trebleBottomY - i * (halfSpace * 2);
    html += `<line x1="20" y1="${y}" x2="${totalW - 14}" y2="${y}" stroke="rgba(244,234,219,0.28)" stroke-width="1"/>`;
  }
  // Bass 5 lines (y = 178, 167, 156, 145, 134)
  for (let i = 0; i < 5; i++) {
    const y = bassBottomY - i * (halfSpace * 2);
    html += `<line x1="20" y1="${y}" x2="${totalW - 14}" y2="${y}" stroke="rgba(244,234,219,0.28)" stroke-width="1"/>`;
  }

  // Left grand staff barline + Clefs + Time Signature
  html += `<line x1="20" y1="${trebleBottomY - 44}" x2="20" y2="${bassBottomY}" stroke="#d4a359" stroke-width="2.5"/>`;
  html += `<text x="27" y="84" font-size="42" fill="#e8c88c" font-family="serif" aria-hidden="true">𝄞</text>`;
  html += `<text x="27" y="168" font-size="34" fill="#e8c88c" font-family="serif" aria-hidden="true">𝄢</text>`;

  const [tsTop, tsBot] = score.timeSig.split('/');
  html += `<text x="58" y="68" font-size="14" font-weight="700" fill="#c7b299" text-anchor="middle">${tsTop}</text>`;
  html += `<text x="58" y="84" font-size="14" font-weight="700" fill="#c7b299" text-anchor="middle">${tsBot}</text>`;
  html += `<text x="58" y="154" font-size="14" font-weight="700" fill="#c7b299" text-anchor="middle">${tsTop}</text>`;
  html += `<text x="58" y="170" font-size="14" font-weight="700" fill="#c7b299" text-anchor="middle">${tsBot}</text>`;

  // Bellows direction phrase spans across the top
  let segStart = 0;
  while (segStart < score.steps.length) {
    const dir = score.steps[segStart].dir;
    let segEnd = segStart;
    while (segEnd + 1 < score.steps.length && score.steps[segEnd + 1].dir === dir) {
      segEnd++;
    }
    const x0 = leftMargin + segStart * stepWidth - 18;
    const x1 = leftMargin + segEnd * stepWidth + 22;
    const isClose = dir === 'close';
    const bg = isClose ? 'rgba(196,60,60,0.24)' : 'rgba(212,163,89,0.22)';
    const stroke = isClose ? '#e86868' : '#e5b864';
    const txt = isClose ? 'CERRANDO →' : '← ABRIENDO';
    html += `<rect x="${x0}" y="8" width="${x1 - x0}" height="20" rx="5" fill="${bg}" stroke="${stroke}" stroke-width="1"/>`;
    html += `<text x="${(x0 + x1) / 2}" y="22" font-size="10" font-weight="700" fill="${stroke}" text-anchor="middle" letter-spacing="0.8">${txt}</text>`;
    segStart = segEnd + 1;
  }

  // Draw each step (notes, ledger lines, stems, barlines, active playhead)
  const beatsPerMeasure = Number(tsTop) || 4;
  let beatAccum = 0;

  score.steps.forEach((step, idx) => {
    const cx = leftMargin + idx * stepWidth;
    const isCurrent = idx === currentIndex;
    const isDone = idx < completedCount;

    if (isCurrent) {
      const col = step.dir === 'close' ? 'rgba(235,94,94,0.18)' : 'rgba(245,185,66,0.18)';
      const border = step.dir === 'close' ? '#ff6b6b' : '#f5b942';
      html += `<rect x="${cx - 22}" y="34" width="44" height="168" rx="6" fill="${col}" stroke="${border}" stroke-width="1.5"/>`;
    }

    const noteColor = isCurrent
      ? (step.dir === 'close' ? '#ff7d7d' : '#ffd166')
      : isDone
      ? '#5de0a8'
      : '#f4eadb';

    const isHollow = step.beats >= 2;
    const isEighth = step.beats <= 0.5;

    const drawNotesOnStaff = (notes, isTreble) => {
      const labelYs = [];
      for (const midi of notes) {
        const { absStep, acc } = midiToStaffInfo(midi);
        const ny = isTreble ? yForTreble(absStep) : yForBass(absStep);
        labelYs.push(ny);

        // Ledger lines
        if (isTreble) {
          if (absStep <= 28) {
            for (let s = 28; s >= absStep; s -= 2) {
              const ly = yForTreble(s);
              html += `<line x1="${cx - 11}" y1="${ly}" x2="${cx + 11}" y2="${ly}" stroke="rgba(244,234,219,0.5)" stroke-width="1.1"/>`;
            }
          }
          if (absStep >= 40) {
            for (let s = 40; s <= absStep; s += 2) {
              const ly = yForTreble(s);
              html += `<line x1="${cx - 11}" y1="${ly}" x2="${cx + 11}" y2="${ly}" stroke="rgba(244,234,219,0.5)" stroke-width="1.1"/>`;
            }
          }
        } else {
          if (absStep >= 28) {
            for (let s = 28; s <= absStep; s += 2) {
              const ly = yForBass(s);
              html += `<line x1="${cx - 11}" y1="${ly}" x2="${cx + 11}" y2="${ly}" stroke="rgba(244,234,219,0.5)" stroke-width="1.1"/>`;
            }
          }
          if (absStep <= 16) {
            for (let s = 16; s >= absStep; s -= 2) {
              const ly = yForBass(s);
              html += `<line x1="${cx - 11}" y1="${ly}" x2="${cx + 11}" y2="${ly}" stroke="rgba(244,234,219,0.5)" stroke-width="1.1"/>`;
            }
          }
        }

        // Accidental
        if (acc) {
          html += `<text x="${cx - 14}" y="${ny + 4}" font-size="13" font-weight="700" fill="${noteColor}">${acc}</text>`;
        }

        // Notehead
        html += `<ellipse cx="${cx}" cy="${ny}" rx="6.4" ry="4.8" transform="rotate(-18 ${cx} ${ny})" fill="${isHollow ? '#130d0a' : noteColor}" stroke="${noteColor}" stroke-width="1.8"/>`;

        // Stem
        const stemUp = isTreble ? absStep < 34 : absStep < 22;
        const sx = stemUp ? cx + 5.8 : cx - 5.8;
        const sy2 = stemUp ? ny - 26 : ny + 26;
        html += `<line x1="${sx}" y1="${ny}" x2="${sx}" y2="${sy2}" stroke="${noteColor}" stroke-width="1.5"/>`;

        // Eighth-note flag
        if (isEighth) {
          const dir = stemUp ? 1 : -1;
          html += `<path d="M ${sx} ${sy2} q 8 ${6 * dir} 5 ${14 * dir}" fill="none" stroke="${noteColor}" stroke-width="1.8"/>`;
        }
      }

      if (notes.length > 0) {
        const label = notes.map((m) => midiToName(m, latinNotation)).join('+');
        const ly = isTreble ? 114 : 199;
        html += `<text x="${cx}" y="${ly}" font-size="9.5" font-weight="700" fill="${noteColor}" text-anchor="middle">${label}</text>`;
      }
    };

    drawNotesOnStaff(step.right, true);
    drawNotesOnStaff(step.left, false);

    // Measure barlines
    beatAccum += step.beats;
    if (beatAccum >= beatsPerMeasure - 0.01 && idx < score.steps.length - 1) {
      beatAccum = 0;
      const bx = cx + stepWidth * 0.5;
      html += `<line x1="${bx}" y1="${trebleBottomY - 44}" x2="${bx}" y2="${bassBottomY}" stroke="rgba(212,163,89,0.28)" stroke-width="1.1"/>`;
    }
  });

  // Final double barline
  const endX = totalW - 14;
  html += `<line x1="${endX - 4}" y1="${trebleBottomY - 44}" x2="${endX - 4}" y2="${bassBottomY}" stroke="#d4a359" stroke-width="1.2"/>`;
  html += `<line x1="${endX}" y1="${trebleBottomY - 44}" x2="${endX}" y2="${bassBottomY}" stroke="#d4a359" stroke-width="3"/>`;

  svgEl.innerHTML = html;
}
