#!/usr/bin/env bash
set -euo pipefail

cd "$(dirname "$0")"

echo "-> Ejecutando tests unitarios Rust..."
cargo test -- --nocapture

echo "-> Compilando motor híbrido a WebAssembly (wasm32-unknown-unknown --release)..."
cargo build --release --target wasm32-unknown-unknown

cp target/wasm32-unknown-unknown/release/tango_bandoneon_wasm.wasm web/tango_bandoneon_wasm.wasm

echo "-> Vinculando bancos de sonido acústicos..."
mkdir -p web/sounds/mi_troilo
cp -u ../estudio-simuladores/bandoneon-studio/sound/bandoneon_v2.sf2 web/sounds/bandoneon_v2.sf2
cp -u ../sonidos-vst-sintesis/bandoneonSimulator/Bandoneon.sf2 web/sounds/Bandoneon.sf2
cp -u ../hardware-midi/BandolicaAdaptadorPy/mi_troilo/*.wav web/sounds/mi_troilo/

ls -lh web/tango_bandoneon_wasm.wasm web/sounds/
echo "✓ Compilación completada."
