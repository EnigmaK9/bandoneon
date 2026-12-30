# Repositorios de Bandoneón, Bandólica y Sonidos

Recopilación de repositorios open-source en GitHub y recursos de sonido relacionados con el bandoneón, controladores MIDI, Bandólica, sintetizadores, VSTs, bancos de sonido y herramientas de estudio.

## Estructura local

Los repositorios principales están clonados (con `--depth 1`) en las siguientes subcarpetas:

- `hardware-midi/` — Controladores MIDI DIY, hardware y adaptadores (incl. Bandólica)
- `sonidos-vst-sintesis/` — VSTs, modelado físico, sintetizadores y bancos de sonido
- `estudio-simuladores/` — Simuladores web/escritorio, visualizadores MIDI, afinadores y plugins
- `metodos/` — Métodos y partituras

---

## 1. Controladores MIDI y Hardware DIY

| Repositorio | Lenguaje | Estrellas | Descripción |
| :--- | :--- | :---: | :--- |
| [bandolibre/bandolibre](https://github.com/bandolibre/bandolibre) | C | 10 | Bandoneón MIDI open-source con sensores Hall y sensor de presión para el fuelle (CC#11). |
| [bandolibre/bandolibre.github.io](https://github.com/bandolibre/bandolibre.github.io) | HTML | 0 | Sitio y herramienta web de configuración de Bandolibre. |
| [jebentancour/Bandonberry](https://github.com/jebentancour/Bandonberry) | C++ | 13 | Simulador físico de bandoneón para aprendizaje (Raspberry Pi + Arduino + FluidSynth + 3D). |
| [jebentancour/bandonberry_simple](https://github.com/jebentancour/bandonberry_simple) | Python | 0 | Versión simplificada de Bandonberry. |
| [francotoscano/BMS-Bandonberry](https://github.com/francotoscano/BMS-Bandonberry) | — | 0 | Proyecto relacionado con Bandonberry. |
| [Rowlhouse/bandonino](https://github.com/Rowlhouse/bandonino) | C++ | 5 | Bandoneón MIDI basado en Teensy con switches mecánicos y celda de carga. |
| [CaseresMaxi/presentacio_bandonear](https://github.com/CaseresMaxi/presentacio_bandonear) | HTML | 0 | BandoneAR: presentación, póster y reel de bandoneón digital y accesible (UNLaM). |
| [drewm1980/bando](https://github.com/drewm1980/bando) | — | 0 | Trabajo conceptual de piezas de bandoneón/acordeón impresas en 3D. |
| [JaoRamos/medidor_bandoneones](https://github.com/JaoRamos/medidor_bandoneones) | C++ | 0 | Sistema de medición para bandoneones (UNQ EUdA). |

---

## 2. Bandólica

- **Bandólica** ([bandolica.com](https://bandolica.com)) es un proyecto comercial/cerrado de controlador MIDI y plataforma web, sin repositorio oficial público en GitHub.
- **[zarlanga/BandolicaAdaptadorPy](https://github.com/zarlanga/BandolicaAdaptadorPy)** (Python) — Adaptador comunitario en Python para dos manos orientado a Bandólica.

---

## 3. Sonidos, Síntesis, VST y Bancos de Audio

| Repositorio | Lenguaje | Estrellas | Descripción |
| :--- | :--- | :---: | :--- |
| [bandolibre/bandopm](https://github.com/bandolibre/bandopm) | Rust | 0 | Sintetizador por modelado físico (*Physical Modeling*) para bandoneón. |
| [IgnacioIrigaray/BandoneonVST](https://github.com/IgnacioIrigaray/BandoneonVST) | C++ | 0 | Plugin VST3 que emula el bandoneón con teclado visual interactivo. |
| [bandoneon-repos/synthesizer-test](https://github.com/bandoneon-repos/synthesizer-test) | HTML / Faust | 0 | Página de prueba de sintetizador de bandoneón hecho en Faust DSP. |
| [manuK1777/extended-bandoneon](https://github.com/manuK1777/extended-bandoneon) | TypeScript | 0 | Plataforma multimedia de técnicas extendidas con banco de sonidos, artículos y podcast. |
| [zzigo/bandoneonSimulator](https://github.com/zzigo/bandoneonSimulator) | Max | 0 | Simulador de bandoneón en Max/MSP. |
| [heyobi/pleats](https://github.com/heyobi/pleats) | Swift | 0 | App de acordeón/fuelle para iPhone con sintetizador de lengüetas (*reed synth*). |

### Archivos de sonido (`.sfz`, `.sf2`, `.wav`) en otros repositorios de GitHub
- **[jbbourgoin/renoise-instruments](https://github.com/jbbourgoin/renoise-instruments)** — Referencia en `SOUNDFONTS/readme-mi bandoneon.sf2.txt`.
- **[sinshu/CSharpSynthProject](https://github.com/sinshu/CSharpSynthProject)** — Incluye `RES/Patches/GMBank/patches/Bandoneon.sfz`.
- **[Daivuk/HereticXNA](https://github.com/Daivuk/HereticXNA)** — Incluye `HereticXNA/HereticXNAContent/GM Bank/Bandoneon.sfz`.
- **[hendrickswi/midi-parser-synthesizer](https://github.com/hendrickswi/midi-parser-synthesizer)** — Incluye `Assets/Samples/Melodic/23-Tango-Accordion/Roland-JV-2080-Bandoneon-C4.wav`.

### SoundFonts y Muestras gratuitas fuera de GitHub
- **European Bandoneon V2.5** (Jörg Bleymehl / Mike77154) — `.sf2` muestreado de un bandoneón ELA de 1930, disponible en [Musical Artifacts](https://musical-artifacts.com).
- **mi bandoneon.sf2** — SoundFont `.sf2` comunitario en [Musical Artifacts](https://musical-artifacts.com).
- **Freesound.org** — Muestras `.wav` crudas de notas, acordes y fuelle para armar `.sf2`/`.sfz` con **Polyphone**.
- **Reproductores open-source/gratuitos:** FluidSynth, Plogue sforzando, [Birch-san/juicysfplugin](https://github.com/Birch-san/juicysfplugin) (VST/AU open-source para `.sf2`).

---

## 4. Simuladores Web, Apps de Estudio, Teclados y Visualizadores

| Repositorio | Lenguaje | Estrellas | Descripción |
| :--- | :--- | :---: | :--- |
| [SeeLook/nootka](https://github.com/SeeLook/nootka) | C++ | 47 | App para practicar lectura de partituras y entrenamiento auditivo (soporta bandoneón). |
| [nicokaiser/bandoneon](https://github.com/nicokaiser/bandoneon) | Vue | 22 | App web (`bandoneon.app`) para aprender la disposición del bandoneón. |
| [gerbeldo/bandoneon](https://github.com/gerbeldo/bandoneon) | TypeScript | 0 | Variante/fork de la app anterior. |
| [tabirako/bandoneon_midi_visualizer](https://github.com/tabirako/bandoneon_midi_visualizer) | JavaScript | 2 | Visualizador en tiempo real de botones y notas desde MIDI o teclado. |
| [luciopablogutierrez/bandoneon-studio](https://github.com/luciopablogutierrez/bandoneon-studio) | C | 0 | App de escritorio: dos teclados, MusicXML en tiempo real, lecciones, escalas y acordes. |
| [IgnacioIrigaray/Bandoneon_Plugin_MuseScore](https://github.com/IgnacioIrigaray/Bandoneon_Plugin_MuseScore) | QML | 0 | Plugin para MuseScore 4 con diagrama interactivo de bandoneón. |
| [behinger/bandotuner](https://github.com/behinger/bandotuner) | Python | 1 | Afinador interactivo para bandoneón y acordeón. |
| [torutakenaga/virtual-bandoneon](https://github.com/torutakenaga/virtual-bandoneon) | Python | 1 | Bandoneón virtual en Python. |
| [torutakenaga/virtual-bandoneon-web](https://github.com/torutakenaga/virtual-bandoneon-web) | HTML | 0 | Versión web de `virtual-bandoneon`. |
| [zarlanga/bandoneon](https://github.com/zarlanga/bandoneon) | JavaScript | 1 | Emulador de bandoneón web. |
| [maschfederico/bandoneon](https://github.com/maschfederico/bandoneon) | — | 0 | Emulador de bandoneón web. |
| [awol73/bando-hooks](https://github.com/awol73/bando-hooks) | JavaScript | 0 | Acordes de bandoneón en SVG (React). |
| [yoonjoedat/bandoneon-open-left-hand-chordfinder](https://github.com/yoonjoedat/bandoneon-open-left-hand-chordfinder) | HTML | 0 | Buscador de acordes para mano izquierda abriendo. |
| [BandoneonZeroki/Bandoneon-Virtual-de-Estudio](https://github.com/BandoneonZeroki/Bandoneon-Virtual-de-Estudio) | — | 0 | Bandoneón virtual de estudio. |
| [BandoneonZeroki/BandoneonZeroki.github.io](https://github.com/BandoneonZeroki/BandoneonZeroki.github.io) | JavaScript | 0 | Bandoneón virtual de estudio (web). |
| [EstebanFedericoMansilla/Bandoneon-Digital](https://github.com/EstebanFedericoMansilla/Bandoneon-Digital) | JavaScript | 0 | Bandoneón digital web. |
| [dantepassone/bandoneonweb](https://github.com/dantepassone/bandoneonweb) | JavaScript | 0 | Bandoneón web. |
| [jef586/bandoneon](https://github.com/jef586/bandoneon) | HTML | 0 | Simulador de bandoneón. |
| [XiaonanHu/bandoneonsim](https://github.com/XiaonanHu/bandoneonsim) | HTML | 0 | Simulador de bandoneón. |
| [pasdutra/bandoneon](https://github.com/pasdutra/bandoneon) | TypeScript | 0 | App de aprendizaje de bandoneón. |
| [millsvonmilski/LeBandoneon](https://github.com/millsvonmilski/LeBandoneon) | JavaScript | 0 | Proyecto web de bandoneón. |
| [LuccaMello7/doly-bandoneon](https://github.com/LuccaMello7/doly-bandoneon) | HTML | 0 | Proyecto web de bandoneón. |
| [GustavoLeandroAlmeidaDeAndrade/bandoneon](https://github.com/GustavoLeandroAlmeidaDeAndrade/bandoneon) | JavaScript | 0 | Proyecto web de bandoneón. |
| [adolfotrepiana/bandoneon-multiple](https://github.com/adolfotrepiana/bandoneon-multiple) | HTML | 0 | Proyecto HTML de bandoneón. |
| [adolfotrepiana/bandoneon-single-page](https://github.com/adolfotrepiana/bandoneon-single-page) | HTML | 0 | Proyecto HTML de bandoneón. |
| [matiaspobletefuenzalida-hub/bandoneon](https://github.com/matiaspobletefuenzalida-hub/bandoneon) | HTML | 0 | Proyecto HTML de bandoneón. |
| [sebaromeroale/bandoneon](https://github.com/sebaromeroale/bandoneon) | — | 0 | Repositorio de bandoneón. |
| [theriseplan/bandoneon](https://github.com/theriseplan/bandoneon) | — | 0 | Repositorio de bandoneón. |
| [yulita72/Bandoneon](https://github.com/yulita72/Bandoneon) | JavaScript | 0 | Proyecto JavaScript de bandoneón. |

---

## 5. Métodos, Partituras y Guías

| Repositorio | Lenguaje | Estrellas | Descripción |
| :--- | :--- | :---: | :--- |
| [Bandolorian/Metodo-Moderno-para-Bandoneon](https://github.com/Bandolorian/Metodo-Moderno-para-Bandoneon) | — | 1 | Transcripción del *Método Moderno para Bandoneón* (Marcucci y Lipesker). |
| [nicholascioli/ambros](https://github.com/nicholascioli/ambros) | LilyPond | 1 | *The Ambros Method Bandoneón Book*. |
| [ncreighton/premium-bandoneon-001-bandoneon-bisonoric-reed-layou](https://github.com/ncreighton/premium-bandoneon-001-bandoneon-bisonoric-reed-layou) | — | 0 | Plantilla/guía para mapear la disposición bisonora. |

---

## 6. Otros resultados en GitHub (UI / Web / Varios)

- **Widgets UI tipo "acordeón" web:** [sjaakp/yii2-bandoneon](https://github.com/sjaakp/yii2-bandoneon) (5★), [gillchristian/bandoneon](https://github.com/gillchristian/bandoneon) (3★), [dbondarchuk/jquery.bandoneon](https://github.com/dbondarchuk/jquery.bandoneon)
- **Webs personales / prácticas HTML / eventos:** [jaime90398/jaime](https://github.com/jaime90398/jaime), [estebarrientos/Bandoneon](https://github.com/estebarrientos/Bandoneon), [valenaraya/TiendaBandoneon](https://github.com/valenaraya/TiendaBandoneon) (+ `TiendaBandoneonArayaFinal`, `TiendaBandoneonsass`, `TiendaBandoneonSASSSEO`), `afishasales/leto-v-buenos-ayrese-vremya-tango-bandoneon-skripka-i-royal-v-starinnom-sobore-moskva-29-08-2026`
