import {
  ALL_BUTTONS,
  BASS_BUTTONS,
  FINGER_INFO,
  KEY_DISPLAY_LABELS,
  RAZER_EASY_MAP,
  TANGO_CHORDS,
  TANGO_DEMOS,
  TREBLE_BUTTONS,
  TROILO_WAV_ZONES,
  getButtonFinger,
  midiToName,
  midiToPitchClass,
} from './layout.js?v=24';
import {
  DEFAULT_AUDIO_PRESET,
  DEFAULT_SCORE_KEY,
  DEFAULT_TEMPO_PCT,
  TUTORIAL_SCORES,
  getPreferredDefaultScoreKey,
  getSongPlayCount,
  getSortedScoreEntries,
  parseMidiToScore,
  recordSongPlay,
  renderScoreSVG,
} from './tutorial.js?v=36';

const SVG_NS = 'http://www.w3.org/2000/svg';

// Application State
const state = {
  audioCtx: null,
  workletNode: null,
  ready: false,
  initializing: false,
  closing: false, // false = Abriendo, true = Cerrando
  autoBellows: true,
  bellowsPressure: DEFAULT_AUDIO_PRESET.pressure,
  bellowsVisual: DEFAULT_AUDIO_PRESET.pressure,
  airValve: false,
  latinNotation: true,
  showFingers: true,
  highlightChord: '',
  engineMode: DEFAULT_AUDIO_PRESET.engineMode,
  // Active pressed buttons: buttonId -> { midiNote, channel }
  pressedButtons: new Map(),
  // Active external/demo MIDI notes: `${ch}:${note}` -> count
  externalNotes: new Map(),
  // Pointer tracking for multi-touch & glissando
  activePointers: new Map(),
  // Demo & Tutorial state
  demoTimers: [],
  demoActive: false,
  bgQueue: [],
  bgCursor: 0,
  bgMode: null,
  bgWorker: null,
  draggingBellows: false,
  dragStartX: 0,
  dragStartPressure: 0.76,
  // Razer BlackWidow V4 Keyboard Mode (OFF by default so i3/system keys are untouched!)
  razer: {
    enabled: false,
    layout: 'easy',        // 'easy' (42 musical keys) | 'bisonoric' (raw Doble A button map)
    rollerMode: 'pressure', // 'pressure' | 'direction'
    spaceMode: 'toggle',   // 'toggle' | 'hold'
    eventSource: null,
    heldEasyKeys: new Map(), // code -> { ch, note }
  },
  // Interactive Sheet Music Tutorial state (homologated with tablet.html via tutorial.js)
  tutorial: {
    scoreKey: DEFAULT_SCORE_KEY,
    mode: 'idle', // 'idle' | 'play' | 'practice'
    loop: false,
    stepIndex: 0,
    completedCount: 0,
    tempoPct: DEFAULT_TEMPO_PCT,
    timers: [],
    targetNotes: new Set(), // `${ch}:${midi}` expected in current step
    hitNotes: new Set(),    // `${ch}:${midi}` pressed during current practice step
  },
};

// DOM References
const $ = (id) => document.getElementById(id);
const statusDot = $('status-dot');
const statusText = $('status-text');
const btnPower = $('btn-power');
const btnRazerMode = $('btn-razer-mode');
const tabletPill = $('tablet-pill');
const btnRazerExit = $('btn-razer-exit');
const razerBanner = $('razer-banner');
const razerDialStatus = $('razer-dial-status');
const razerLayoutSel = $('razer-layout-sel');
const razerRollerSel = $('razer-roller-sel');
const razerSpaceSel = $('razer-space-sel');
const btnMidi = $('btn-midi');
const btnHelp = $('btn-help');
const btnPanic = $('btn-panic');
const btnDirOpen = $('btn-dir-open');
const btnDirClose = $('btn-dir-close');
const btnAutoBellows = $('btn-auto-bellows');
const btnAirValve = $('btn-air-valve');
const btnNotation = $('btn-notation');
const btnFingers = $('btn-fingers');
const fingerLegend = $('finger-legend');
const engineModeSel = $('engine-mode');
const chordSelect = $('chord-select');
const dirBadge = $('dir-badge');
const activeNotesText = $('active-notes-text');
const bellowsMeter = $('bellows-meter');
const levelMeter = $('level-meter');
const bellowsPleats = $('bellows-pleats');
const bellowsCaption = $('bellows-caption');
const bellowsGroup = $('bellows-group');
const svgAirBtn = $('svg-air-btn');
const bassLayer = $('bass-buttons-layer');
const trebleLayer = $('treble-buttons-layer');
const helpDialog = $('help-dialog');
const tutorialSelect = $('tutorial-select');
const tutorialScoreSvg = $('tutorial-score-svg');
const tutorialCoachTip = $('tutorial-coach-tip');
const tutorialCoachProgress = $('tutorial-coach-progress');
const btnTutPlay = $('btn-tut-play');
const btnTutLoop = $('btn-tut-loop');
const btnTutPractice = $('btn-tut-practice');
const btnTutStop = $('btn-tut-stop');

const buttonElements = new Map();
const shortcutToButton = new Map();

function setStatus(kind, msg) {
  statusDot.className = `status-dot ${kind}`;
  statusText.textContent = msg;
}

// ==========================================
// 1. Build 71-Button Interactive Doble A SVG
// ==========================================
function buildBandoneonSVG() {
  for (const btn of ALL_BUTTONS) {
    if (btn.shortcut) {
      shortcutToButton.set(btn.shortcut, btn);
    }

    const g = document.createElementNS(SVG_NS, 'g');
    g.classList.add('bando-btn');
    g.dataset.id = btn.id;
    g.setAttribute('transform', `translate(${btn.x.toFixed(1)}, ${btn.y.toFixed(1)})`);
    g.setAttribute('role', 'button');
    g.setAttribute('tabindex', '0');

    // Brass collar ring (spacious 17px outer radius guarantees >= 13.8px gap between every neighbor)
    const outer = document.createElementNS(SVG_NS, 'circle');
    outer.classList.add('btn-outer');
    outer.setAttribute('r', '17');
    outer.setAttribute('fill', '#281b14');
    outer.setAttribute('stroke', '#8c6a38');
    outer.setAttribute('stroke-width', '1.8');

    // Mother-of-pearl cap
    const cap = document.createElementNS(SVG_NS, 'circle');
    cap.classList.add('btn-cap');
    cap.setAttribute('r', '14.2');
    cap.setAttribute('fill', 'url(#pearl-cap)');

    // Primary note label
    const txt = document.createElementNS(SVG_NS, 'text');
    txt.classList.add('note-txt');
    txt.setAttribute('y', btn.shortcut ? '-3.2' : '0');

    g.append(outer, cap, txt);

    const hint = document.createElementNS(SVG_NS, 'text');
    hint.classList.add('key-hint');
    hint.setAttribute('y', '8.2');
    g.appendChild(hint);

    // Pointer interaction (mouse + multi-touch)
    g.addEventListener('pointerdown', async (e) => {
      e.preventDefault();
      e.stopPropagation();
      await ensureAudioRunning();
      state.activePointers.set(e.pointerId, btn);
      pressButton(btn, 108);
    });

    g.addEventListener('pointerenter', (e) => {
      // Allow smooth tango glissando when dragging with mouse button held
      if (e.buttons === 1 && !state.draggingBellows) {
        const prev = state.activePointers.get(e.pointerId);
        if (prev && prev.id !== btn.id) {
          releaseButton(prev);
        }
        state.activePointers.set(e.pointerId, btn);
        pressButton(btn, 100);
      }
    });

    buttonElements.set(btn.id, { g, txt, hint, btn });
    (btn.hand === 'left' ? bassLayer : trebleLayer).appendChild(g);
  }

  window.addEventListener('pointerup', (e) => {
    const prev = state.activePointers.get(e.pointerId);
    if (prev) {
      releaseButton(prev);
      state.activePointers.delete(e.pointerId);
    }
    state.draggingBellows = false;
  });

  window.addEventListener('pointercancel', (e) => {
    const prev = state.activePointers.get(e.pointerId);
    if (prev) {
      releaseButton(prev);
      state.activePointers.delete(e.pointerId);
    }
    state.draggingBellows = false;
  });

  // Populate chord selector
  for (const [key, info] of Object.entries(TANGO_CHORDS)) {
    const opt = document.createElement('option');
    opt.value = key;
    opt.textContent = info.label;
    chordSelect.appendChild(opt);
  }

  updateButtonLabelsAndHints();
  renderBellowsPleats(state.bellowsPressure, state.closing);
}

function getButtonNote(btn) {
  return state.closing ? btn.close : btn.open;
}

function updateButtonLabelsAndHints() {
  const chordPcs = TANGO_CHORDS[state.highlightChord]?.pcs || [];
  // Build reverse lookup for Razer Easy mode (ch:note -> key label)
  const easyHintLookup = new Map();
  if (state.razer.enabled && state.razer.layout === 'easy') {
    for (const info of Object.values(RAZER_EASY_MAP)) {
      easyHintLookup.set(`${info.ch}:${info.note}`, info.label);
    }
  }

  for (const { g, txt, hint, btn } of buttonElements.values()) {
    const midi = getButtonNote(btn);
    const label = midiToName(midi, state.latinNotation);
    const finger = getButtonFinger(btn);
    const fInfo = FINGER_INFO[finger];
    txt.textContent = label;
    g.setAttribute('aria-label', `${btn.hand === 'left' ? 'Bajo' : 'Tiple'} ${label} (Dedo ${finger}: ${fInfo.name})`);

    let keyText = '';
    let isFingerHint = false;
    if (state.razer.enabled) {
      if (state.razer.layout === 'easy') {
        keyText = easyHintLookup.get(`${btn.channel}:${midi}`) || '';
      } else if (btn.shortcut && KEY_DISPLAY_LABELS[btn.shortcut]) {
        keyText = KEY_DISPLAY_LABELS[btn.shortcut];
      }
    } else if (state.showFingers) {
      keyText = `D${finger}`;
      isFingerHint = true;
    }
    hint.textContent = keyText;
    hint.classList.toggle('is-finger', isFingerHint);
    txt.setAttribute('y', keyText ? '-3.2' : '0');

    for (let f = 2; f <= 5; f++) {
      g.classList.toggle(`finger-${f}`, state.showFingers && f === finger);
    }

    const pc = midiToPitchClass(midi);
    g.classList.toggle('chord-hint', chordPcs.includes(pc));
  }
}

function updateVisualButtonStates() {
  const activeNotesSummary = [];
  for (const { g, btn } of buttonElements.values()) {
    const isPressedDirect = state.pressedButtons.has(btn.id);
    const note = getButtonNote(btn);
    const extKey = `${btn.channel}:${note}`;
    const isPressedExt = (state.externalNotes.get(extKey) || 0) > 0;
    const active = isPressedDirect || isPressedExt;

    g.classList.toggle('pressed-open', active && !state.closing);
    g.classList.toggle('pressed-close', active && state.closing);
    const isTutTarget = state.tutorial.mode !== 'idle' && state.tutorial.targetNotes.has(extKey);
    g.classList.toggle('tutorial-target', isTutTarget && !active);

    if (active) {
      const fTag = state.showFingers ? ` [D${getButtonFinger(btn)}]` : '';
      activeNotesSummary.push(`${btn.hand === 'left' ? 'Izq' : 'Der'} ${midiToName(note, state.latinNotation)}${fTag}`);
    }
  }

  if (activeNotesSummary.length > 0) {
    activeNotesText.textContent = `Sonando: ${[...new Set(activeNotesSummary)].join(' · ')}`;
  } else {
    activeNotesText.textContent = 'Mano Izquierda (33 bajos) · Arrastra el fuelle central o usa la rueda · Espacio invierte fuelle';
  }
}

// ==========================================
// 2. Animated Central Leather Bellows SVG
// ==========================================
function renderBellowsPleats(pressure, closing) {
  const folds = 11;
  const centerX = 570;
  // Opening stretches the bellows wider; closing compresses pleats inward!
  const spread = closing
    ? 220 + (1.0 - pressure) * 62
    : 256 + pressure * 64;
  const startX = centerX - spread / 2;
  const step = spread / folds;

  let html = '';
  for (let i = 0; i < folds; i++) {
    const x = startX + i * step;
    const w = step - 2.5;
    // Slight perspective arch for realistic leather bellows depth
    const insetY = Math.abs(i - (folds - 1) / 2) * 1.4;
    const y = 48 + insetY;
    const h = 374 - insetY * 2;
    html += `<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${Math.max(8, w).toFixed(1)}" height="${h.toFixed(1)}" rx="3" fill="url(#pleat-dark)" stroke="${closing ? '#783333' : '#70532c'}" stroke-width="1.2"/>`;
    // Gold/silver tape along the fold edge (authentic Doble A bellows tape!)
    html += `<line x1="${(x + w * 0.5).toFixed(1)}" y1="${(y + 6).toFixed(1)}" x2="${(x + w * 0.5).toFixed(1)}" y2="${(y + h - 6).toFixed(1)}" stroke="${closing ? 'rgba(235,105,105,0.28)' : 'rgba(242,203,133,0.34)'}" stroke-width="1.6"/>`;
  }
  bellowsPleats.innerHTML = html;
  bellowsCaption.textContent = `${closing ? 'CERRANDO' : 'ABRIENDO'} · ${Math.round(pressure * 100)}%`;
  bellowsMeter.style.width = `${Math.round(pressure * 100)}%`;
}

// ==========================================
// 3. Rust WebAssembly AudioWorklet Boot & Sound Bank Streaming
// ==========================================
async function ensureAudioRunning() {
  if (state.ready) {
    if (state.audioCtx && state.audioCtx.state === 'suspended') {
      await state.audioCtx.resume();
    }
    return;
  }
  if (state.initializing) return;
  state.initializing = true;
  setStatus('loading', 'Iniciando motor Rust WebAssembly…');

  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    const ctx = new AudioCtx({ latencyHint: 'interactive' });
    state.audioCtx = ctx;

    await ctx.audioWorklet.addModule('worklet-processor.js');
    const node = new AudioWorkletNode(ctx, 'tango-bandoneon-processor', {
      numberOfInputs: 0,
      numberOfOutputs: 1,
      outputChannelCount: [2],
    });
    node.connect(ctx.destination);
    state.workletNode = node;

    node.port.onmessage = (e) => handleWorkletMessage(e.data);

    const wasmResp = await fetch('tango_bandoneon_wasm.wasm?v=20');
    if (!wasmResp.ok) throw new Error(`HTTP ${wasmResp.status} cargando WASM`);
    const wasmBytes = await wasmResp.arrayBuffer();

    node.port.postMessage({ type: 'init-wasm', wasmBytes }, [wasmBytes]);
    await ctx.resume();
  } catch (err) {
    state.initializing = false;
    setStatus('', `Error de audio: ${err.message}`);
    console.error(err);
  }
}

function handleWorkletMessage(msg) {
  if (msg.type === 'ready') {
    state.ready = true;
    state.initializing = false;
    btnPower.textContent = 'Audio Activo';
    btnPower.classList.remove('btn-primary');
    btnPower.classList.add('btn-active');
    setStatus('ready', `Rust WASM listo (${msg.sampleRate} Hz) · Cargando muestras acústicas…`);
    $('bank-status-3').textContent = 'Listo';
    $('bank-status-3').classList.add('ok');

    syncAllParametersToWasm();
    streamAcousticBanks();
  } else if (msg.type === 'bank-loaded') {
    const el = $(`bank-status-${msg.bankId}`);
    if (el) {
      el.textContent = msg.zones > 0 ? `${msg.zones} zonas` : 'Error';
      if (msg.zones > 0) el.classList.add('ok');
    }
  } else if (msg.type === 'telemetry') {
    const pct = Math.min(100, Math.round(msg.peak * 115));
    levelMeter.style.width = `${pct}%`;
  } else if (msg.type === 'error') {
    setStatus('', `WASM error: ${msg.message}`);
    console.error('Worklet error:', msg.message);
  }
}

async function streamAcousticBanks() {
  if (!state.workletNode) return;

  // 1. Stream Aníbal Troilo Doble A WAV zones (Bank 0)
  const b0 = $('bank-status-0');
  b0.textContent = 'Cargando…';
  let troiloLoaded = 0;
  for (const z of TROILO_WAV_ZONES) {
    try {
      const r = await fetch(z.file);
      if (!r.ok) continue;
      const buf = await r.arrayBuffer();
      state.workletNode.port.postMessage(
        {
          type: 'load-wav-zone',
          bankId: 0,
          name: z.file,
          rootMidi: z.rootMidi,
          fineCents: z.fineCents,
          keyLo: z.keyLo,
          keyHi: z.keyHi,
          buffer: buf,
        },
        [buf]
      );
      troiloLoaded++;
    } catch (e) {
      console.warn('Error cargando WAV Troilo:', z.file, e);
    }
  }
  if (troiloLoaded > 0) {
    b0.textContent = `${troiloLoaded} zonas WAV`;
    b0.classList.add('ok');
  }

  // 2. Stream 1930 ELA European Bandoneon SF2 (Bank 1)
  try {
    $('bank-status-1').textContent = 'Cargando 2.4 MB…';
    const r = await fetch('sounds/bandoneon_v2.sf2');
    if (r.ok) {
      const buf = await r.arrayBuffer();
      state.workletNode.port.postMessage(
        { type: 'load-sf2', bankId: 1, name: 'ELA 1930', buffer: buf },
        [buf]
      );
    }
  } catch (e) {
    console.warn('Error cargando ELA SF2:', e);
  }

  // 3. Stream 55-note Chromatic Mi Bandoneón SF2 (Bank 2)
  try {
    $('bank-status-2').textContent = 'Cargando 4.8 MB…';
    const r = await fetch('sounds/Bandoneon.sf2');
    if (r.ok) {
      const buf = await r.arrayBuffer();
      state.workletNode.port.postMessage(
        { type: 'load-sf2', bankId: 2, name: 'Mi Bandoneón', buffer: buf },
        [buf]
      );
    }
  } catch (e) {
    console.warn('Error cargando Mi Bandoneón SF2:', e);
  }

  setStatus('ready', `Doble A listo (${state.audioCtx.sampleRate} Hz) · 4 motores activos`);
}

function post(msg) {
  if (state.workletNode) {
    state.workletNode.port.postMessage(msg);
  }
}

function sendMidi(status, data1, data2) {
  post({ type: 'midi', status, data1, data2 });
}

// ==========================================
// 4. Playing Logic & Bisonoric Bellows Handling
// ==========================================
function pressButton(btn, velocity = 104) {
  if (state.pressedButtons.has(btn.id)) return;
  const note = getButtonNote(btn);
  state.pressedButtons.set(btn.id, { note, channel: btn.channel });

  if (state.autoBellows && state.bellowsPressure < 0.25) {
    setBellowsPressure(0.76);
  }

  sendMidi(0x90 | btn.channel, note, velocity);
  onTutorialNoteHit(btn.channel, note);
  updateVisualButtonStates();
}

function releaseButton(btn) {
  const active = state.pressedButtons.get(btn.id);
  if (!active) return;
  state.pressedButtons.delete(btn.id);
  sendMidi(0x80 | active.channel, active.note, 64);
  updateVisualButtonStates();
}

function setBellowsDirection(closing) {
  if (state.closing === closing) return;

  // Authentic bisonoric physics: held buttons switch to the opposite reed when reversing bellows!
  const held = [...state.pressedButtons.entries()];
  for (const [, info] of held) {
    sendMidi(0x80 | info.channel, info.note, 50);
  }
  state.pressedButtons.clear();

  state.closing = closing;
  post({ type: 'bellows-direction', closing });

  btnDirOpen.classList.toggle('active-open', !closing);
  btnDirOpen.setAttribute('aria-pressed', String(!closing));
  btnDirClose.classList.toggle('active-close', closing);
  btnDirClose.setAttribute('aria-pressed', String(closing));

  dirBadge.textContent = closing ? 'CERRANDO' : 'ABRIENDO';
  dirBadge.classList.toggle('closing', closing);

  updateButtonLabelsAndHints();

  // Re-trigger held buttons with their new bisonoric pitch!
  for (const [id] of held) {
    const entry = buttonElements.get(id);
    if (entry) {
      pressButton(entry.btn, 96);
    }
  }
  renderBellowsPleats(state.bellowsPressure, state.closing);
  updateVisualButtonStates();
  pushStateToTablet();
}

function setBellowsPressure(val, fromSlider = false) {
  const clamped = Math.max(0, Math.min(1, val));
  state.bellowsPressure = clamped;
  post({ type: 'bellows-pressure', pressure: clamped });
  if (!fromSlider) {
    const pct = Math.round(clamped * 100);
    $('slider-bellows').value = String(pct);
    $('out-bellows').textContent = `${pct}%`;
  }
  renderBellowsPleats(clamped, state.closing);
}

function setAirValve(pressed) {
  if (state.airValve === pressed) return;
  state.airValve = pressed;
  post({ type: 'air-valve', pressed, velocity: 0.55 + 0.45 * state.bellowsPressure });
  btnAirValve.classList.toggle('btn-active', pressed);
  svgAirBtn.classList.toggle('active', pressed);
}

function releaseManualNotes() {
  for (const [btnId, active] of state.pressedButtons.entries()) {
    sendMidi(0x80 | active.channel, active.note, 64);
  }
  state.pressedButtons.clear();
  state.razer.heldEasyKeys.clear();
  setAirValve(false);
  updateVisualButtonStates();
}

function ensureBgWorker() {
  if (state.bgWorker) return state.bgWorker;
  try {
    const code = `
      let id = null;
      self.onmessage = (e) => {
        if (e.data === 'start') {
          if (id === null) id = setInterval(() => self.postMessage(0), 10);
        } else if (e.data === 'stop') {
          if (id !== null) { clearInterval(id); id = null; }
        }
      };
    `;
    const url = URL.createObjectURL(new Blob([code], { type: 'application/javascript' }));
    const w = new Worker(url);
    URL.revokeObjectURL(url);
    w.onmessage = () => flushBgQueue();
    state.bgWorker = w;
  } catch (e) {
    console.warn('Web Worker fallback:', e);
  }
  return state.bgWorker;
}

function flushBgQueue() {
  if (!state.bgMode || !state.audioCtx) return;
  const now = state.audioCtx.currentTime;
  while (state.bgCursor < state.bgQueue.length && state.bgQueue[state.bgCursor].timeSec <= now) {
    const ev = state.bgQueue[state.bgCursor++];
    ev.fn();
    if (!state.bgMode) break;
  }
}

function stopBgQueue(expectedMode = null) {
  if (expectedMode && state.bgMode !== expectedMode) return;
  state.bgQueue = [];
  state.bgCursor = 0;
  state.bgMode = null;
  if (state.bgWorker) state.bgWorker.postMessage('stop');
}

function allNotesOff() {
  stopDemo();
  stopTutorial();
  state.pressedButtons.clear();
  state.externalNotes.clear();
  state.razer.heldEasyKeys.clear();
  sendMidi(0xB0, 123, 0);
  sendMidi(0xB1, 123, 0);
  setAirValve(false);
  updateVisualButtonStates();
}

// ==========================================
// 4B. Modo Teclado Razer BlackWidow V4 (Safe Toggle + Volume Roller SSE)
// ==========================================
async function setRazerMode(enabled, reason = '') {
  if (state.razer.enabled === enabled) return;
  state.razer.enabled = enabled;

  btnRazerMode.classList.toggle('btn-razer-on', enabled);
  btnRazerMode.setAttribute('aria-pressed', String(enabled));
  btnRazerMode.textContent = enabled ? '🎹 Modo Razer: ON (ESC)' : '🎹 Modo Razer: OFF';
  razerBanner.classList.toggle('visible', enabled);

  if (enabled) {
    // Release DOM focus from toggle button so Spacebar never accidentally re-clicks it!
    if (document.activeElement && typeof document.activeElement.blur === 'function') {
      document.activeElement.blur();
    }
    await ensureAudioRunning();
    connectRazerRollerBridge();
    setStatus('ready', 'Modo Teclado Razer ACTIVO · Rueda de Volumen = Fuelle · ESC para salir');
  } else {
    // Immediately release all held Razer notes & release evdev grab on the volume roller!
    for (const [, info] of state.razer.heldEasyKeys.entries()) {
      sendMidi(0x80 | info.ch, info.note, 64);
      state.externalNotes.delete(`${info.ch}:${info.note}`);
    }
    state.razer.heldEasyKeys.clear();
    for (const [id, info] of state.pressedButtons.entries()) {
      sendMidi(0x80 | info.channel, info.note, 64);
      state.pressedButtons.delete(id);
    }
    setAirValve(false);
    disconnectRazerRollerBridge();
    if (reason) {
      setStatus('ready', `Modo Razer desactivado (${reason}) · Rueda devuelta a i3`);
    } else {
      setStatus('ready', 'Modo Razer OFF · Tu teclado y volumen funcionan normal en i3');
    }
  }

  updateButtonLabelsAndHints();
  updateVisualButtonStates();
}

function connectRazerRollerBridge() {
  disconnectRazerRollerBridge();
  razerDialStatus.textContent = 'Conectando rueda Razer…';
  razerDialStatus.classList.remove('ok');

  try {
    const es = new EventSource('/api/razer-stream?grab=1');
    state.razer.eventSource = es;

    es.onmessage = (ev) => {
      try {
        const msg = JSON.parse(ev.data);
        if (msg.type === 'connected') {
          const devs = msg.devices || [];
          if (devs.length > 0) {
            const grabbed = devs.some((d) => d.grabbed);
            razerDialStatus.textContent = grabbed
              ? `🎛️ Rueda BlackWidow V4 conectada (i3 protegido)`
              : `🎛️ Rueda Razer conectada (solo lectura)`;
            razerDialStatus.classList.add('ok');
          } else {
            razerDialStatus.textContent = 'Sin rueda Razer detectada (usa ↑↓ o Numpad +/-)';
          }
        } else if (msg.type === 'razer') {
          handleRazerMediaAction(msg.action);
        }
      } catch (e) {
        console.warn('SSE parse error:', e);
      }
    };

    es.onerror = () => {
      razerDialStatus.textContent = 'Puente local no activo (usa ↑↓ / Scroll)';
      razerDialStatus.classList.remove('ok');
    };
  } catch (err) {
    razerDialStatus.textContent = 'Usa ↑↓ / Numpad +/- para el fuelle';
  }
}

function disconnectRazerRollerBridge() {
  if (state.razer.eventSource) {
    state.razer.eventSource.close();
    state.razer.eventSource = null;
  }
  fetch('/api/razer-release', { method: 'POST' }).catch(() => {});
}

function handleRazerMediaAction(action) {
  if (!state.razer.enabled) return;

  if (action === 'volume_up') {
    if (state.razer.rollerMode === 'direction') {
      if (state.closing) setBellowsDirection(false);
      setBellowsPressure(Math.min(1, state.bellowsPressure + 0.08));
    } else {
      setBellowsPressure(Math.min(1, state.bellowsPressure + 0.06));
    }
  } else if (action === 'volume_down') {
    if (state.razer.rollerMode === 'direction') {
      if (!state.closing) setBellowsDirection(true);
      setBellowsPressure(Math.min(1, state.bellowsPressure + 0.08));
    } else {
      setBellowsPressure(Math.max(0.05, state.bellowsPressure - 0.06));
    }
  } else if (action === 'mute') {
    if (state.razer.rollerMode === 'direction') {
      setAirValve(!state.airValve);
    } else {
      setBellowsDirection(!state.closing);
    }
  } else if (action === 'play_pause') {
    if (state.tutorial.mode === 'play') stopTutorial();
    else startTutorialPlay();
  } else if (action === 'next' || action === 'prev') {
    const keys = Object.keys(TUTORIAL_SCORES);
    const cur = keys.indexOf(state.tutorial.scoreKey);
    const nextIdx = (cur + (action === 'next' ? 1 : -1) + keys.length) % keys.length;
    state.tutorial.scoreKey = keys[nextIdx];
    tutorialSelect.value = keys[nextIdx];
    stopTutorial();
  }
}

// ==========================================
// 5. Parameter Controls Sync
// ==========================================
function syncAllParametersToWasm() {
  post({ type: 'engine-mode', mode: Number(engineModeSel.value) });
  post({ type: 'bellows-direction', closing: state.closing });
  post({ type: 'bellows-pressure', pressure: state.bellowsPressure });
  post({ type: 'pm-blend', blend: Number($('slider-blend').value) / 100 });
  post({ type: 'mechanics-level', level: Number($('slider-mech').value) / 100 });
  post({ type: 'air-level', level: Number($('slider-air').value) / 100 });
  post({ type: 'reference-hz', hz: Number($('slider-tuning').value) });
  post({ type: 'stereo-width', width: Number($('slider-stereo').value) / 100 });
  post({ type: 'master-gain', gain: Number($('slider-gain').value) / 100 });
  sendPostParams();
}

function sendPostParams() {
  post({
    type: 'post-params',
    enabled: true,
    comp: Number($('slider-comp').value) / 100,
    reverbMix: Number($('slider-rev-mix').value) / 100,
    reverbSize: Number($('slider-rev-size').value) / 100,
    spatial: 0.65,
  });
}

function bindSlider(id, outId, suffix, onChange) {
  const input = $(id);
  const out = $(outId);
  input.addEventListener('input', () => {
    out.textContent = `${input.value}${suffix}`;
    onChange(Number(input.value));
  });
}

// ==========================================
// 6. Tango Demo Sequencer
// ==========================================
function stopDemo() {
  stopBgQueue('demo');
  state.demoActive = false;
  for (const t of state.demoTimers) clearTimeout(t);
  state.demoTimers = [];
  for (const [k, count] of state.externalNotes.entries()) {
    if (count > 0) {
      const [ch, note] = k.split(':').map(Number);
      sendMidi(0x80 | ch, note, 64);
    }
  }
  state.externalNotes.clear();
  updateVisualButtonStates();
}

async function playDemo(demoKey) {
  const demo = TANGO_DEMOS[demoKey];
  if (!demo) return;
  await ensureAudioRunning();
  stopDemo();
  stopTutorial();
  state.demoActive = true;
  setStatus('ready', `Reproduciendo: ${demo.name} (${demo.tempo})`);

  const baseSec = state.audioCtx.currentTime + 0.02;
  const queue = demo.events.map((ev) => ({
    timeSec: baseSec + ev.t,
    fn: () => {
      if (!state.demoActive) return;
      if (ev.type === 'dir') {
        setBellowsDirection(ev.closing);
      } else if (ev.type === 'expr') {
        setBellowsPressure(ev.val);
      } else if (ev.type === 'on') {
        sendMidi(0x90 | ev.ch, ev.note, ev.vel);
        const k = `${ev.ch}:${ev.note}`;
        state.externalNotes.set(k, (state.externalNotes.get(k) || 0) + 1);
        if (!document.hidden) updateVisualButtonStates();
      } else if (ev.type === 'off') {
        sendMidi(0x80 | ev.ch, ev.note, 64);
        const k = `${ev.ch}:${ev.note}`;
        const next = Math.max(0, (state.externalNotes.get(k) || 1) - 1);
        if (next === 0) state.externalNotes.delete(k);
        else state.externalNotes.set(k, next);
        if (!document.hidden) updateVisualButtonStates();
      }
    },
  }));
  const lastT = demo.events.length ? demo.events[demo.events.length - 1].t : 0;
  queue.push({
    timeSec: baseSec + lastT + 0.2,
    fn: () => {
      state.demoActive = false;
      stopBgQueue('demo');
      updateVisualButtonStates();
    },
  });

  state.bgQueue = queue;
  state.bgCursor = 0;
  state.bgMode = 'demo';
  const w = ensureBgWorker();
  if (w) {
    w.postMessage('start');
  } else {
    for (const item of queue) {
      state.demoTimers.push(setTimeout(item.fn, Math.max(0, Math.round((item.timeSec - state.audioCtx.currentTime) * 1000))));
    }
  }
}

// ==========================================
// 7. Web MIDI Support (Bandolibre / Bandólica / MIDI Keyboard)
// ==========================================
async function connectWebMidi() {
  if (!navigator.requestMIDIAccess) {
    setStatus('', 'Tu navegador no soporta Web MIDI API');
    return;
  }
  await ensureAudioRunning();
  try {
    const access = await navigator.requestMIDIAccess();
    let count = 0;
    const attach = () => {
      count = 0;
      for (const input of access.inputs.values()) {
        input.onmidimessage = (e) => {
          const [status, d1 = 0, d2 = 0] = e.data;
          sendMidi(status, d1, d2);
          const cmd = status & 0xF0;
          const ch = status & 0x0F;
          const mappedCh = ch <= 1 ? ch : (d1 < 60 ? 0 : 1);
          if (cmd === 0x90 && d2 > 0) {
            const k = `${mappedCh}:${d1}`;
            state.externalNotes.set(k, (state.externalNotes.get(k) || 0) + 1);
            onTutorialNoteHit(mappedCh, d1);
            updateVisualButtonStates();
          } else if (cmd === 0x80 || (cmd === 0x90 && d2 === 0)) {
            const k = `${mappedCh}:${d1}`;
            state.externalNotes.delete(k);
            updateVisualButtonStates();
          } else if (cmd === 0xB0 && d1 === 11) {
            setBellowsPressure(d2 / 127);
          }
        };
        count++;
      }
      btnMidi.classList.toggle('btn-active', count > 0);
      btnMidi.textContent = count > 0 ? `MIDI (${count})` : 'Web MIDI';
      setStatus('ready', count > 0 ? `Web MIDI conectado (${count} entrada/s)` : 'Sin dispositivos MIDI detectados');
    };
    attach();
    access.onstatechange = attach;
  } catch (err) {
    setStatus('', `Permiso MIDI denegado: ${err.message}`);
  }
}

// ==========================================
// 8. Wire UI, Keyboard & Bellows Interactions
// ==========================================
function initEvents() {
  btnPower.addEventListener('click', ensureAudioRunning);
  btnRazerMode.addEventListener('click', () => setRazerMode(!state.razer.enabled));
  btnRazerExit.addEventListener('click', () => setRazerMode(false, 'botón salir'));
  razerLayoutSel.addEventListener('change', () => {
    state.razer.layout = razerLayoutSel.value;
    updateButtonLabelsAndHints();
  });
  razerRollerSel.addEventListener('change', () => {
    state.razer.rollerMode = razerRollerSel.value;
  });
  razerSpaceSel.addEventListener('change', () => {
    state.razer.spaceMode = razerSpaceSel.value;
  });
  btnMidi.addEventListener('click', connectWebMidi);
  btnPanic.addEventListener('click', allNotesOff);
  btnHelp.addEventListener('click', () => helpDialog.showModal());

  btnDirOpen.addEventListener('click', () => setBellowsDirection(false));
  btnDirClose.addEventListener('click', () => setBellowsDirection(true));

  btnAutoBellows.addEventListener('click', () => {
    state.autoBellows = !state.autoBellows;
    btnAutoBellows.classList.toggle('btn-active', state.autoBellows);
    btnAutoBellows.setAttribute('aria-pressed', String(state.autoBellows));
  });

  // Air valve button (HTML + SVG)
  for (const el of [btnAirValve, svgAirBtn]) {
    el.addEventListener('pointerdown', async (e) => {
      e.preventDefault();
      await ensureAudioRunning();
      setAirValve(true);
    });
    el.addEventListener('pointerup', () => setAirValve(false));
    el.addEventListener('pointerleave', () => setAirValve(false));
  }

  // Notation toggle
  btnNotation.addEventListener('click', () => {
    state.latinNotation = !state.latinNotation;
    btnNotation.textContent = state.latinNotation ? 'Do·Re·Mi' : 'C·D·E';
    updateButtonLabelsAndHints();
    updateVisualButtonStates();
    refreshTutorialScore();
  });

  if (btnFingers) {
    btnFingers.addEventListener('click', () => {
      state.showFingers = !state.showFingers;
      btnFingers.classList.toggle('btn-active', state.showFingers);
      btnFingers.setAttribute('aria-pressed', String(state.showFingers));
      btnFingers.textContent = state.showFingers ? '🖐️ Dedos: ON' : '🖐️ Dedos: OFF';
      if (fingerLegend) fingerLegend.classList.toggle('hidden', !state.showFingers);
      updateButtonLabelsAndHints();
      updateVisualButtonStates();
    });
  }

  // Engine mode & chord overlay
  engineModeSel.addEventListener('change', async () => {
    await ensureAudioRunning();
    state.engineMode = Number(engineModeSel.value);
    post({ type: 'engine-mode', mode: state.engineMode });
  });

  chordSelect.addEventListener('change', () => {
    state.highlightChord = chordSelect.value;
    updateButtonLabelsAndHints();
  });

  // Sliders
  bindSlider('slider-bellows', 'out-bellows', '%', (v) => setBellowsPressure(v / 100, true));
  bindSlider('slider-blend', 'out-blend', '%', (v) => post({ type: 'pm-blend', blend: v / 100 }));
  bindSlider('slider-mech', 'out-mech', '%', (v) => post({ type: 'mechanics-level', level: v / 100 }));
  bindSlider('slider-air', 'out-air', '%', (v) => post({ type: 'air-level', level: v / 100 }));
  bindSlider('slider-tuning', 'out-tuning', ' Hz', (v) => post({ type: 'reference-hz', hz: v }));
  bindSlider('slider-rev-mix', 'out-rev-mix', '%', sendPostParams);
  bindSlider('slider-rev-size', 'out-rev-size', '%', sendPostParams);
  bindSlider('slider-comp', 'out-comp', '%', sendPostParams);
  bindSlider('slider-stereo', 'out-stereo', '%', (v) => post({ type: 'stereo-width', width: v / 100 }));
  bindSlider('slider-gain', 'out-gain', '%', (v) => post({ type: 'master-gain', gain: v / 100 }));

  // Demo buttons
  const btnPlayGanonLoop = $('btn-play-ganon-loop');
  if (btnPlayGanonLoop) {
    btnPlayGanonLoop.addEventListener('click', () => {
      setTutorialLoop(true);
      state.tutorial.scoreKey = 'zelda_ganon_organ';
      tutorialSelect.value = 'zelda_ganon_organ';
      startTutorialPlay();
    });
  }
  const btnPlaySariaLoop = $('btn-play-saria-loop');
  if (btnPlaySariaLoop) {
    btnPlaySariaLoop.addEventListener('click', () => {
      setTutorialLoop(true);
      state.tutorial.scoreKey = 'zelda_saria';
      tutorialSelect.value = 'zelda_saria';
      startTutorialPlay();
    });
  }
  const btnPlayInvierno = $('btn-play-invierno');
  if (btnPlayInvierno) {
    btnPlayInvierno.addEventListener('click', () => {
      state.tutorial.scoreKey = 'invierno_canaro';
      tutorialSelect.value = 'invierno_canaro';
      startTutorialPlay();
    });
  }
  const btnPlayStorms = $('btn-play-storms');
  if (btnPlayStorms) {
    btnPlayStorms.addEventListener('click', () => {
      state.tutorial.scoreKey = 'zelda_storms';
      tutorialSelect.value = 'zelda_storms';
      startTutorialPlay();
    });
  }
  for (const b of document.querySelectorAll('[data-demo]')) {
    b.addEventListener('click', () => playDemo(b.dataset.demo));
  }
  $('btn-stop-demo').addEventListener('click', () => {
    stopDemo();
    stopTutorial();
  });

  // Interactive Bellows Drag + Mouse Wheel
  bellowsGroup.addEventListener('pointerdown', async (e) => {
    e.preventDefault();
    await ensureAudioRunning();
    state.draggingBellows = true;
    state.dragStartX = e.clientX;
    state.dragStartPressure = state.bellowsPressure;
  });

  window.addEventListener('pointermove', (e) => {
    if (!state.draggingBellows) return;
    const dx = e.clientX - state.dragStartX;
    // Dragging left/right dynamically modulates bellows pressure
    const delta = (state.closing ? -dx : dx) / 180;
    setBellowsPressure(state.dragStartPressure + delta);
  });

  $('bandoneon-svg').addEventListener(
    'wheel',
    (e) => {
      e.preventDefault();
      const step = e.deltaY < 0 ? 0.05 : -0.05;
      setBellowsPressure(state.bellowsPressure + step);
    },
    { passive: false }
  );

  // Computer Keyboard Playability — ONLY ACTIVE when "Modo Teclado Razer" is ON (protects i3!)
  let savedPressureBeforeShift = null;

  window.addEventListener('keydown', async (e) => {
    if (!state.razer.enabled) return;
    // Never steal Super/Alt/Ctrl combos so i3wm ($mod+...) always stays 100% responsive!
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.target && ['INPUT', 'SELECT', 'TEXTAREA'].includes(e.target.tagName)) return;

    if (e.code === 'Escape') {
      e.preventDefault();
      setRazerMode(false, 'tecla ESC');
      return;
    }

    // Browser-level fallback if volume keys ever reach the browser directly
    if (e.key === 'AudioVolumeUp') {
      e.preventDefault();
      handleRazerMediaAction('volume_up');
      return;
    }
    if (e.key === 'AudioVolumeDown') {
      e.preventDefault();
      handleRazerMediaAction('volume_down');
      return;
    }
    if (e.key === 'AudioVolumeMute') {
      e.preventDefault();
      handleRazerMediaAction('mute');
      return;
    }

    // Arrows & Numpad +/- for bellows control
    if (e.code === 'ArrowUp' || e.code === 'NumpadAdd') {
      e.preventDefault();
      setBellowsPressure(state.bellowsPressure + 0.07);
      return;
    }
    if (e.code === 'ArrowDown' || e.code === 'NumpadSubtract') {
      e.preventDefault();
      setBellowsPressure(state.bellowsPressure - 0.07);
      return;
    }
    if (e.code === 'ArrowLeft') {
      e.preventDefault();
      setBellowsDirection(false);
      return;
    }
    if (e.code === 'ArrowRight') {
      e.preventDefault();
      setBellowsDirection(true);
      return;
    }

    if (e.repeat) return;

    if (e.code === 'Space') {
      e.preventDefault();
      await ensureAudioRunning();
      if (state.razer.spaceMode === 'hold') {
        setBellowsDirection(true);
      } else {
        setBellowsDirection(!state.closing);
      }
      return;
    }

    if (e.code === 'KeyB' || e.code === 'CapsLock') {
      e.preventDefault();
      await ensureAudioRunning();
      setAirValve(true);
      return;
    }

    if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') {
      savedPressureBeforeShift = state.bellowsPressure;
      setBellowsPressure(1.0);
      return;
    }

    if (e.code === 'Tab' || e.code === 'Backquote' || e.code === 'Slash' || e.code === 'Quote' || e.code === 'F1' || e.code === 'F2' || e.code === 'F3' || e.code === 'F4') {
      e.preventDefault();
    }

    // Play notes according to selected Razer layout
    if (state.razer.layout === 'easy') {
      const mapping = RAZER_EASY_MAP[e.code];
      if (mapping && !state.razer.heldEasyKeys.has(e.code)) {
        e.preventDefault();
        await ensureAudioRunning();
        if (state.autoBellows && state.bellowsPressure < 0.25) {
          setBellowsPressure(0.76);
        }
        state.razer.heldEasyKeys.set(e.code, mapping);
        const vel = e.shiftKey ? 124 : 106;
        sendMidi(0x90 | mapping.ch, mapping.note, vel);
        const k = `${mapping.ch}:${mapping.note}`;
        state.externalNotes.set(k, (state.externalNotes.get(k) || 0) + 1);
        onTutorialNoteHit(mapping.ch, mapping.note);
        updateVisualButtonStates();
      }
    } else {
      const btn = shortcutToButton.get(e.code);
      if (btn) {
        e.preventDefault();
        await ensureAudioRunning();
        pressButton(btn, e.shiftKey ? 124 : 104);
      }
    }
  });

  window.addEventListener('keyup', (e) => {
    if (!state.razer.enabled) return;

    if (e.code === 'Space' && state.razer.spaceMode === 'hold') {
      setBellowsDirection(false);
      return;
    }
    if (e.code === 'KeyB' || e.code === 'CapsLock') {
      setAirValve(false);
      return;
    }
    if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') {
      if (savedPressureBeforeShift !== null) {
        setBellowsPressure(savedPressureBeforeShift);
        savedPressureBeforeShift = null;
      }
      return;
    }

    if (state.razer.layout === 'easy') {
      const held = state.razer.heldEasyKeys.get(e.code);
      if (held) {
        state.razer.heldEasyKeys.delete(e.code);
        sendMidi(0x80 | held.ch, held.note, 64);
        const k = `${held.ch}:${held.note}`;
        const next = Math.max(0, (state.externalNotes.get(k) || 1) - 1);
        if (next === 0) state.externalNotes.delete(k);
        else state.externalNotes.set(k, next);
        updateVisualButtonStates();
      }
    } else {
      const btn = shortcutToButton.get(e.code);
      if (btn) {
        releaseButton(btn);
      }
    }
  });

  // Auto-release Razer Mode whenever you switch i3 workspace, blur window, switch tab, or close!
  // Keep automatic tutorial/demo playback running in the background when switching tabs!
  window.addEventListener('blur', () => {
    const autoPlaying = state.tutorial.mode === 'play' || state.demoActive;
    if (state.razer.enabled) {
      setRazerMode(false, 'cambio de ventana');
    } else if (autoPlaying) {
      releaseManualNotes();
    } else {
      allNotesOff();
    }
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      if (state.razer.enabled) {
        setRazerMode(false, 'pestaña oculta');
      }
      return;
    }
    if (state.audioCtx && state.audioCtx.state === 'suspended') {
      state.audioCtx.resume().catch(() => {});
    }
    if (state.tutorial.mode === 'play') {
      refreshTutorialScore();
      updateVisualButtonStates();
      const wrap = tutorialScoreSvg.parentElement;
      if (wrap) {
        const localIdx = state.tutorial.stepIndex - Number(tutorialScoreSvg.dataset.winStart || 0);
        const targetX = Math.max(0, 78 + localIdx * 58 - wrap.clientWidth * 0.42);
        wrap.scrollTo({ left: targetX, behavior: 'auto' });
      }
    } else if (state.demoActive) {
      updateVisualButtonStates();
    }
  });
  window.addEventListener('beforeunload', () => {
    if (state.razer.enabled) {
      navigator.sendBeacon('/api/razer-release');
    }
  });
  initTutorialUI();
}

// ==========================================
// 9. Interactive Sheet Music Tutorial Controller
// ==========================================
function getCurrentTutorialScore() {
  return TUTORIAL_SCORES[state.tutorial.scoreKey] || TUTORIAL_SCORES.invierno_canaro;
}

function refreshTutorialScore() {
  const score = getCurrentTutorialScore();
  const idx = state.tutorial.mode === 'idle' ? -1 : state.tutorial.stepIndex;
  renderScoreSVG(
    tutorialScoreSvg,
    score,
    idx,
    state.tutorial.completedCount,
    state.latinNotation
  );
}

function setTutorialTargetsForStep(step) {
  state.tutorial.targetNotes.clear();
  state.tutorial.hitNotes.clear();
  if (!step) return;
  for (const n of step.left) state.tutorial.targetNotes.add(`0:${n}`);
  for (const n of step.right) state.tutorial.targetNotes.add(`1:${n}`);
}

function stopTutorial() {
  stopBgQueue('tutorial');
  for (const t of state.tutorial.timers) clearTimeout(t);
  state.tutorial.timers = [];
  if (state.tutorial.mode === 'play') {
    for (const [k, count] of state.externalNotes.entries()) {
      if (count > 0) {
        const [ch, note] = k.split(':').map(Number);
        sendMidi(0x80 | ch, note, 64);
      }
    }
    state.externalNotes.clear();
  }
  state.tutorial.mode = 'idle';
  state.tutorial.stepIndex = 0;
  state.tutorial.completedCount = 0;
  state.tutorial.targetNotes.clear();
  state.tutorial.hitNotes.clear();
  btnTutPlay.classList.remove('btn-active');
  btnTutPractice.classList.remove('btn-active');
  const score = getCurrentTutorialScore();
  tutorialCoachTip.textContent = `${score.title} — ${score.subtitle}`;
  tutorialCoachProgress.textContent = `${score.steps.length} pasos`;
  refreshTutorialScore();
  updateVisualButtonStates();
}

function setTutorialLoop(enabled) {
  state.tutorial.loop = !!enabled;
  if (btnTutLoop) {
    btnTutLoop.classList.toggle('btn-active', state.tutorial.loop);
    btnTutLoop.setAttribute('aria-pressed', String(state.tutorial.loop));
    btnTutLoop.textContent = state.tutorial.loop ? '🔁 Bucle: ON' : '🔁 Bucle Infinito';
  }
}

async function startTutorialPlay() {
  await ensureAudioRunning();
  stopDemo();
  stopTutorial();
  recordSongPlay(state.tutorial.scoreKey);
  populateTutorialSelect();
  const score = getCurrentTutorialScore();
  state.tutorial.mode = 'play';
  btnTutPlay.classList.add('btn-active');

  const schedulePass = (startIdx = 0, passStartSec = null) => {
    if (state.tutorial.mode !== 'play') return;
    const secPerBeat = (60 / score.bpm) * (100 / state.tutorial.tempoPct);
    const originSec = passStartSec ?? (state.audioCtx.currentTime + 0.02);
    const events = [];
    let cursorBeats = 0;

    for (let idx = startIdx; idx < score.steps.length; idx++) {
      const step = score.steps[idx];
      const prevStep = idx > startIdx ? score.steps[idx - 1] : null;
      const nextStep = idx + 1 < score.steps.length ? score.steps[idx + 1] : null;
      const tiedRFromPrev = !!(step.tieRight && prevStep && prevStep.dir === step.dir);
      const keepRightNext = !!(nextStep && nextStep.tieRight && nextStep.dir === step.dir);
      const tiedLFromPrev = !!(step.tieLeft && prevStep && prevStep.dir === step.dir);
      const keepLeftNext = !!(nextStep && nextStep.tieLeft && nextStep.dir === step.dir);
      const startSec = originSec + cursorBeats * secPerBeat;
      const durSec = Math.max(0.024, step.beats * secPerBeat);
      const articR = step.artic ?? 0.88;
      const articL = step.articL ?? articR;
      const offRSec = Math.min(Math.max(0.018, durSec - 0.008), Math.max(0.032, durSec * articR));
      const offLSec = Math.min(Math.max(0.018, durSec - 0.008), Math.max(0.032, durSec * articL));
      const baseExpr = step.expr ?? (step.beats >= 1.5 ? 0.88 : 0.78);

      events.push({
        timeSec: startSec,
        fn: () => {
          if (state.tutorial.mode !== 'play') return;
          state.tutorial.stepIndex = idx;
          state.tutorial.completedCount = idx;
          setTutorialTargetsForStep(step);

          setBellowsDirection(step.dir === 'close');
          setBellowsPressure(baseExpr);

          const velL = Math.round(78 + baseExpr * 40);
          const velR = Math.round(84 + baseExpr * 42);
          for (const n of step.left) {
            if (tiedLFromPrev && prevStep.left.includes(n)) continue;
            sendMidi(0x90, n, velL);
            const k = `0:${n}`;
            state.externalNotes.set(k, (state.externalNotes.get(k) || 0) + 1);
          }
          for (const n of step.right) {
            if (tiedRFromPrev && prevStep.right.includes(n)) continue;
            sendMidi(0x91, n, velR);
            const k = `1:${n}`;
            state.externalNotes.set(k, (state.externalNotes.get(k) || 0) + 1);
          }

          if (!document.hidden) {
            const dirTxt = step.dir === 'close' ? 'CERRANDO →' : '← ABRIENDO';
            const loopTag = state.tutorial.loop ? ' [🔁 BUCLE]' : '';
            tutorialCoachTip.textContent = `[${dirTxt}]${loopTag} ${step.tip || ''}`;
            tutorialCoachProgress.textContent = `Paso ${idx + 1} / ${score.steps.length}`;
            refreshTutorialScore();
            updateVisualButtonStates();

            const wrap = tutorialScoreSvg.parentElement;
            if (wrap) {
              const localIdx = idx - Number(tutorialScoreSvg.dataset.winStart || 0);
              const targetX = Math.max(0, 78 + localIdx * 58 - wrap.clientWidth * 0.42);
              wrap.scrollTo({ left: targetX, behavior: 'auto' });
            }
          }
        },
      });

      if (step.swell !== undefined && durSec >= 0.32) {
        events.push({
          timeSec: startSec + durSec * 0.52,
          fn: () => {
            if (state.tutorial.mode !== 'play') return;
            setBellowsPressure(step.swell);
          },
        });
      }

      if (Math.abs(offLSec - offRSec) < 0.002) {
        events.push({
          timeSec: startSec + offRSec,
          fn: () => {
            if (state.tutorial.mode !== 'play') return;
            for (const n of step.left) {
              if (keepLeftNext && nextStep.left.includes(n)) continue;
              sendMidi(0x80, n, 64);
              state.externalNotes.delete(`0:${n}`);
            }
            for (const n of step.right) {
              if (keepRightNext && nextStep.right.includes(n)) continue;
              sendMidi(0x81, n, 64);
              state.externalNotes.delete(`1:${n}`);
            }
            if (!document.hidden) updateVisualButtonStates();
          },
        });
      } else {
        events.push({
          timeSec: startSec + offLSec,
          fn: () => {
            if (state.tutorial.mode !== 'play') return;
            for (const n of step.left) {
              if (keepLeftNext && nextStep.left.includes(n)) continue;
              sendMidi(0x80, n, 64);
              state.externalNotes.delete(`0:${n}`);
            }
            if (!document.hidden) updateVisualButtonStates();
          },
        });
        events.push({
          timeSec: startSec + offRSec,
          fn: () => {
            if (state.tutorial.mode !== 'play') return;
            for (const n of step.right) {
              if (keepRightNext && nextStep.right.includes(n)) continue;
              sendMidi(0x81, n, 64);
              state.externalNotes.delete(`1:${n}`);
            }
            if (!document.hidden) updateVisualButtonStates();
          },
        });
      }

      cursorBeats += step.beats;
    }

    const totalSec = cursorBeats * secPerBeat;
    events.push({
      timeSec: originSec + totalSec + (state.tutorial.loop ? 0 : 0.25),
      fn: () => {
        if (state.tutorial.mode !== 'play') return;
        if (state.tutorial.loop) {
          schedulePass(score.loopStartStep || 0, originSec + totalSec);
          return;
        }
        stopBgQueue('tutorial');
        state.tutorial.completedCount = score.steps.length;
        state.tutorial.mode = 'idle';
        state.tutorial.targetNotes.clear();
        btnTutPlay.classList.remove('btn-active');
        tutorialCoachTip.textContent = `¡Partitura completada! Activa "🔁 Bucle Infinito" o prueba "Practicar Paso a Paso".`;
        tutorialCoachProgress.textContent = `✓ ${score.steps.length} / ${score.steps.length}`;
        refreshTutorialScore();
        updateVisualButtonStates();
      },
    });

    events.sort((a, b) => a.timeSec - b.timeSec);
    state.bgQueue = events;
    state.bgCursor = 0;
    state.bgMode = 'tutorial';
    const w = ensureBgWorker();
    if (w) {
      w.postMessage('start');
    } else {
      for (const ev of events) {
        state.tutorial.timers.push(setTimeout(ev.fn, Math.max(0, Math.round((ev.timeSec - state.audioCtx.currentTime) * 1000))));
      }
    }
  };

  schedulePass(0);
}

async function startTutorialPractice() {
  await ensureAudioRunning();
  stopDemo();
  stopTutorial();
  recordSongPlay(state.tutorial.scoreKey);
  populateTutorialSelect();
  state.tutorial.mode = 'practice';
  state.tutorial.stepIndex = 0;
  state.tutorial.completedCount = 0;
  btnTutPractice.classList.add('btn-active');
  advancePracticeStep(0);
}

function advancePracticeStep(idx) {
  const score = getCurrentTutorialScore();
  if (idx >= score.steps.length) {
    state.tutorial.mode = 'idle';
    state.tutorial.completedCount = score.steps.length;
    state.tutorial.targetNotes.clear();
    btnTutPractice.classList.remove('btn-active');
    tutorialCoachTip.textContent = `¡Excelente! Completaste "${score.title}" paso a paso.`;
    tutorialCoachProgress.textContent = `✓ ${score.steps.length} / ${score.steps.length}`;
    refreshTutorialScore();
    updateVisualButtonStates();
    return;
  }

  const step = score.steps[idx];
  state.tutorial.stepIndex = idx;
  state.tutorial.completedCount = idx;
  setTutorialTargetsForStep(step);
  // Automatically align bellows direction so beginners see the exact glowing pearl button(s)!
  setBellowsDirection(step.dir === 'close');

  const dirTxt = step.dir === 'close' ? 'CERRANDO →' : '← ABRIENDO';
  const notesDesc = [
    ...step.right.map((n) => `Der ${midiToName(n, state.latinNotation)}`),
    ...step.left.map((n) => `Izq ${midiToName(n, state.latinNotation)}`),
  ].join(' + ');
  tutorialCoachTip.textContent = `Toca el botón verde brillante: ${notesDesc} (${dirTxt}) · ${step.tip || ''}`;
  tutorialCoachProgress.textContent = `Práctica ${idx + 1} / ${score.steps.length}`;
  refreshTutorialScore();
  updateVisualButtonStates();
  pushStateToTablet();
}

function onTutorialNoteHit(channel, midiNote) {
  if (state.tutorial.mode !== 'practice') return;
  const key = `${channel}:${midiNote}`;
  if (!state.tutorial.targetNotes.has(key)) return;
  state.tutorial.hitNotes.add(key);

  // Advance once every target note of this step (or at least the melody note if single-hand clicking) is hit
  const score = getCurrentTutorialScore();
  const step = score.steps[state.tutorial.stepIndex];
  if (!step) return;
  const rightHit = step.right.every((n) => state.tutorial.hitNotes.has(`1:${n}`));
  const allHit = [...state.tutorial.targetNotes].every((k) => state.tutorial.hitNotes.has(k));

  // If playing with mouse (one button at a time), hitting the melody note or all notes advances smoothly!
  if (allHit || (step.right.length > 0 && rightHit && state.pressedButtons.size <= 1)) {
    const nextIdx = state.tutorial.stepIndex + 1;
    const t = setTimeout(() => {
      if (state.tutorial.mode === 'practice') {
        advancePracticeStep(nextIdx);
      }
    }, 220);
    state.tutorial.timers.push(t);
  }
}

function populateTutorialSelect() {
  tutorialSelect.innerHTML = '';
  for (const [key, sc] of getSortedScoreEntries()) {
    const opt = document.createElement('option');
    opt.value = key;
    const cnt = getSongPlayCount(key);
    opt.textContent = cnt > 0 ? `★ ${cnt} · ${sc.title}` : sc.title;
    if (key === state.tutorial.scoreKey) opt.selected = true;
    tutorialSelect.appendChild(opt);
  }
}

function initTutorialUI() {
  state.tutorial.scoreKey = getPreferredDefaultScoreKey();
  populateTutorialSelect();

  tutorialSelect.addEventListener('change', () => {
    state.tutorial.scoreKey = tutorialSelect.value;
    stopTutorial();
  });

  btnTutPlay.addEventListener('click', startTutorialPlay);
  if (btnTutLoop) {
    btnTutLoop.addEventListener('click', () => setTutorialLoop(!state.tutorial.loop));
  }
  btnTutPractice.addEventListener('click', startTutorialPractice);
  btnTutStop.addEventListener('click', stopTutorial);

  bindSlider('slider-tut-tempo', 'out-tut-tempo', '%', (v) => {
    state.tutorial.tempoPct = v;
  });

  const midiInput = $('input-tut-midi');
  if (midiInput) {
    midiInput.addEventListener('change', async (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      try {
        const buf = await file.arrayBuffer();
        const customScore = parseMidiToScore(buf, `MIDI: ${file.name}`);
        TUTORIAL_SCORES.custom_midi = customScore;
        let opt = tutorialSelect.querySelector('option[value="custom_midi"]');
        if (!opt) {
          opt = document.createElement('option');
          opt.value = 'custom_midi';
          tutorialSelect.appendChild(opt);
        }
        opt.textContent = customScore.title;
        tutorialSelect.value = 'custom_midi';
        state.tutorial.scoreKey = 'custom_midi';
        stopTutorial();
      } catch (err) {
        tutorialCoachTip.textContent = `Error leyendo MIDI: ${err.message}`;
      }
      midiInput.value = '';
    });
  }

  stopTutorial();
  connectTabletBridge();
}

// ==========================================
// 10. USB Tablet Multi-Touch Controller Bridge (Huawei MatePad <-> PC)
// ==========================================
let tabletConnectedCount = 0;

function pushStateToTablet() {
  if (tabletConnectedCount <= 0) return;
  fetch('/api/remote-state', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      closing: state.closing,
      pressure: state.bellowsPressure,
      latin: state.latinNotation,
      targetNotes: [...state.tutorial.targetNotes],
      tip: tutorialCoachTip ? tutorialCoachTip.textContent : '',
    }),
  }).catch(() => {});
}

function connectTabletBridge() {
  try {
    const es = new EventSource('/api/remote-stream?role=pc');
    es.onmessage = async (ev) => {
      try {
        const msg = JSON.parse(ev.data);
        if (msg.type === 'hello' || msg.type === 'peers') {
          tabletConnectedCount = msg.tablet || 0;
          if (tabletPill) {
            if (tabletConnectedCount > 0) {
              tabletPill.textContent = `📱 Tablet USB: Conectada`;
              tabletPill.style.borderColor = '#4cd97b';
              tabletPill.style.color = '#8dffb5';
              pushStateToTablet();
            } else {
              tabletPill.textContent = '📱 Modo Tablet';
              tabletPill.style.borderColor = '';
              tabletPill.style.color = '';
            }
          }
          return;
        }

        if (msg.type === 'note_on') {
          await ensureAudioRunning();
          if (state.autoBellows && state.bellowsPressure < 0.25) {
            setBellowsPressure(0.76);
          }
          const ch = msg.ch | 0;
          const note = msg.note | 0;
          const vel = (msg.vel || 110) | 0;
          sendMidi(0x90 | ch, note, vel);
          const k = `${ch}:${note}`;
          state.externalNotes.set(k, (state.externalNotes.get(k) || 0) + 1);
          onTutorialNoteHit(ch, note);
          updateVisualButtonStates();
        } else if (msg.type === 'note_off') {
          const ch = msg.ch | 0;
          const note = msg.note | 0;
          sendMidi(0x80 | ch, note, 64);
          const k = `${ch}:${note}`;
          const next = Math.max(0, (state.externalNotes.get(k) || 1) - 1);
          if (next === 0) state.externalNotes.delete(k);
          else state.externalNotes.set(k, next);
          updateVisualButtonStates();
        } else if (msg.type === 'dir') {
          setBellowsDirection(!!msg.closing);
        } else if (msg.type === 'pressure') {
          setBellowsPressure(Number(msg.val));
        } else if (msg.type === 'air') {
          await ensureAudioRunning();
          setAirValve(!!msg.pressed);
        } else if (msg.type === 'tut_select' && msg.key && TUTORIAL_SCORES[msg.key]) {
          state.tutorial.scoreKey = msg.key;
          tutorialSelect.value = msg.key;
          stopTutorial();
        } else if (msg.type === 'tut_play') {
          if (msg.key && TUTORIAL_SCORES[msg.key]) {
            state.tutorial.scoreKey = msg.key;
            tutorialSelect.value = msg.key;
          }
          if (state.tutorial.mode === 'play') stopTutorial();
          else startTutorialPlay();
        } else if (msg.type === 'tut_loop') {
          setTutorialLoop(!!msg.loop);
        } else if (msg.type === 'tut_practice') {
          if (msg.key && TUTORIAL_SCORES[msg.key]) {
            state.tutorial.scoreKey = msg.key;
            tutorialSelect.value = msg.key;
          }
          startTutorialPractice();
        } else if (msg.type === 'panic') {
          allNotesOff();
        }
      } catch {}
    };
  } catch {}
}

// Register Service Worker so PC (:8090) and Tablet share the exact same network-first code & WASM cache
if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('sw.js?v=16').then((reg) => reg.update()).catch(() => {});
}

buildBandoneonSVG();
initEvents();
