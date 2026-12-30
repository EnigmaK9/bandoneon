# Bandoneón Argentino Doble A · Rust WebAssembly Simulator, 3D CAD & Multi-Touch Tablet App

**[English](#english)** | **[Español](#español)**

![Doble A 3D Isometric](models/snapshots/bandoneon_iso.png)

---

<a id="english"></a>
## English

An ultra-realistic **142-tone Argentine Tango Doble A (*Rheinische Tonlage*) Bandoneon** simulator powered by a **Rust + WebAssembly** hybrid audio engine (`AudioWorklet`), paired with an interactive **Sheet Music Tutorial**, **Razer BlackWidow V4** keyboard + volume-roller mode, **Android Tablet USB Multi-Touch PWA**, and a parametric **3D CAD STEP/GLB** model.

### Features
- **Hybrid Rust WebAssembly Audio Engine (`tango-bandoneon-wasm/`):**
  - **4 live-switchable sound engines:**
    1. *Hybrid Doble A (Troilo + Physics)* — 9 real Aníbal Troilo Doble A recordings (`mi_troilo/*.wav`, Catmull-Rom cubic interpolation + seamless loop crossfade) blended with `bandopm` physical modeling.
    2. *Hybrid ELA 1930 (SF2 + Physics)* — 1930 European ELA Bandoneon (`bandoneon_v2.sf2`).
    3. *Mi Bandoneón Chromatic (55-note SF2)* — 48 kHz chromatic SoundFont (`Bandoneon.sf2`).
    4. *Pure Physical Modeling* — `synth-core` (`bandopm` V5 Vivo) coupled 8'+4' free reeds + 10-mode wooden *cabezal* resonators.
  - **Mechanical & Bellows Realism:** *zapatilla* leather pad thuds, mother-of-pearl key clicks, turbulent reed breath, functional **Air Valve (*Botón de Aire*)**, and **Abriendo / Cerrando** bisonoric reed switching.
  - **Master Studio DSP:** Haas binaural spatializer (Left *Bajos* vs. Right *Cantabile*), optical bus compressor, and Buenos Aires *salón* reverb.
- **Interactive Sheet Music Tutorial (`web/tutorial.js`):**
  - Live SVG Grand Staff (Treble + Bass clefs) with **Abriendo / Cerrando** cues, adjustable tempo, **Infinite Loop (`🔁`)**, **Step-by-Step Practice (`🎯`)**, and a **`.mid` file importer**.
  - Includes **13 ready-to-play scores**: *Invierno (Francisco Canaro 1937)*, *La Cumparsita (Full)*, *El Choclo*, *Vals Porteño*, *La menor Scale*, and **7 Zelda: Ocarina of Time arrangements** (*Ganon's Castle Organ*, *Saria's Song*, *Song of Storms*, *Zelda's Lullaby*, *Song of Time*, *Epona's Song*, *6 Temple Warps Medley*).
- **Razer BlackWidow V4 Mode (`serve.py` + `web/app.js`):**
  - Off by default so **i3wm** and system shortcuts are untouched; auto-disables on `ESC` or window blur.
  - Uses Linux `evdev` (`EVIOCGRAB` strictly on the pure volume-roller interface `if02-event-mouse`, never on typing interfaces) so the Razer volume wheel controls bellows pressure/direction.
  - **51-key ergonomic 2-hand mapping** covering 100% of notes across all 13 scores.
- **Standalone Tablet / Phone Touch App (`web/tablet.html` + `sw.js`):**
  - Runs the full Rust WASM engine + samples **natively on Android/iOS** (offline-capable PWA) and also supports USB `adb reverse` sync with the PC.
- **Parametric 3D CAD Model (`models/bandoneon_doble_a.py` + `web/3d.html`):**
  - `build123d` STEP assembly (`431.6 × 229.0 × 248.1 mm`) with 12-pleat bellows, 71 pearl buttons, brass moldings, air valve, and leather straps, plus an interactive WebGL2 + Canvas 2D fallback viewer (`3d.html`).
- **Curated Repository Index:** see [REPOS.md](REPOS.md) for the catalog of 58 open-source bandoneon, MIDI controller, and soundfont repositories.

### Quick Start
```bash
# 1. Start the server (includes pre-built WASM, sound banks, 3D GLB & Razer/Tablet bridges)
python3 tango-bandoneon-wasm/serve.py 8090

# Open in browser:
#   Simulator:    http://127.0.0.1:8090/
#   Tablet Touch: http://127.0.0.1:8090/tablet.html
#   3D Viewer:    http://127.0.0.1:8090/3d.html
```

*(Optional — recompile Rust WASM from source: requires [bandolibre/bandopm](https://github.com/bandolibre/bandopm) cloned at `sonidos-vst-sintesis/bandopm` and `rustup target add wasm32-unknown-unknown`, then run `./tango-bandoneon-wasm/build.sh`.)*

---

<a id="español"></a>
## Español

Simulador ultrarrealista de **Bandoneón Argentino Doble A (142 tonos, *Rheinische Tonlage*)** impulsado por un motor híbrido en **Rust + WebAssembly** (`AudioWorklet`), con **Modo Tutorial de Partitura Interactiva**, **Modo Teclado Razer BlackWidow V4** (rueda de volumen como fuelle), **App Táctil para Tablet Android** y **Modelo 3D CAD paramétrico (STEP/GLB)**.

### Características
- **Motor Híbrido Rust WebAssembly (`tango-bandoneon-wasm/`):**
  - **4 motores intercambiables en vivo:**
    1. *Híbrido Doble A (Troilo + Física)* — 9 grabaciones reales del Doble A de Aníbal Troilo (`mi_troilo/*.wav`, interpolación cúbica Catmull-Rom y *crossfade* en bucle) mezcladas con modelado físico `bandopm`.
    2. *Híbrido ELA 1930 (SF2 + Física)* — SoundFont de bandoneón europeo ELA de 1930 (`bandoneon_v2.sf2`).
    3. *Mi Bandoneón Cromático (55 notas SF2)* — SoundFont cromático a 48 kHz (`Bandoneon.sf2`).
    4. *Modelado Físico Puro* — `synth-core` (`bandopm` V5 Vivo) con lengüetas acopladas 8'+4' y resonadores de madera *cabezal* de 10 modos.
  - **Realismo Mecánico y de Fuelle:** golpe de *zapatillas* de cuero, clic de botones de nácar, soplo de aire, **Botón de Aire (*Desagüe*)** funcional y cambio bisonoro real **Abriendo / Cerrando**.
  - **Master Studio DSP:** espacializador binaural Haas (Bajos a la izquierda, Cantabile a la derecha), compresor óptico y reverb de *Salón Porteño*.
- **Modo Tutorial con Partitura Interactiva (`web/tutorial.js`):**
  - Doble pentagrama SVG en vivo (Clave de Sol + Clave de Fa) con barras de **Abriendo / Cerrando**, control de **Tempo**, **Bucle Infinito (`🔁`)**, **Práctica Paso a Paso (`🎯`)** e **importador de archivos `.mid`**.
  - Incluye **13 partituras listas**: *Invierno (Francisco Canaro 1937)*, *La Cumparsita (Completa)*, *El Choclo*, *Vals Porteño*, *Escala de La menor* y **7 arreglos de *Zelda: Ocarina of Time*** (*Órgano de Ganon's Castle*, *Saria's Song*, *Song of Storms*, *Zelda's Lullaby*, *Song of Time*, *Epona's Song*, *Medley de los 6 Templos*).
- **Modo Teclado Razer BlackWidow V4 (`serve.py` + `web/app.js`):**
  - Apagado por defecto para proteger **i3wm** y tus atajos del sistema; se desactiva al instante con `ESC` o al cambiar de ventana.
  - Usa `evdev` (`EVIOCGRAB` únicamente sobre la interfaz pura de la rueda de volumen `if02-event-mouse`, nunca sobre el teclado de escritura) para controlar el fuelle con la rueda de volumen.
  - **Mapa ergonómico de 51 teclas a 2 manos** que cubre el 100% de las notas de las 13 partituras.
- **App Táctil Autónoma para Tablet / Teléfono (`web/tablet.html` + `sw.js`):**
  - Ejecuta el motor Rust WASM completo y los sonidos **directamente en Android/iOS** (PWA instalable con caché offline) y soporta puente USB por `adb reverse`.
- **Modelo 3D CAD Paramétrico (`models/bandoneon_doble_a.py` + `web/3d.html`):**
  - Ensamble STEP en `build123d` (`431.6 × 229.0 × 248.1 mm`) con fuelle de 12 pliegues, 71 botones de nácar, molduras de latón, botón de aire y correas, más visor web WebGL2 con respaldo automático en Canvas 2D (`3d.html`).
- **Índice de Repositorios:** consulta [REPOS.md](REPOS.md) para ver el catálogo completo de 58 repositorios open-source de bandoneón, controladores MIDI y soundfonts.

### Inicio Rápido
```bash
# 1. Inicia el servidor (incluye WASM precompilado, bancos de sonido, GLB 3D y puentes Razer/Tablet)
python3 tango-bandoneon-wasm/serve.py 8090

# Abre en tu navegador:
#   Simulador:    http://127.0.0.1:8090/
#   App Tablet:   http://127.0.0.1:8090/tablet.html
#   Visor 3D:     http://127.0.0.1:8090/3d.html
```
