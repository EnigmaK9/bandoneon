/**
 * AudioWorkletProcessor running the Rust WebAssembly Hybrid Tango Bandoneon Engine
 * (`tango_bandoneon_wasm.wasm`) directly on the real-time audio rendering thread.
 */
class TangoBandoneonProcessor extends AudioWorkletProcessor {
  constructor() {
    super();
    this.wasm = null;
    this.ctx = 0;
    this.leftPtr = 0;
    this.rightPtr = 0;
    this.pendingMidi = [];
    this.quantumCounter = 0;

    this.port.onmessage = async (event) => {
      const msg = event.data;
      try {
        switch (msg.type) {
          case 'init-wasm': {
            const { instance } = await WebAssembly.instantiate(msg.wasmBytes, {});
            this.wasm = instance.exports;
            this.ctx = this.wasm.tango_create(sampleRate);
            this.leftPtr = this.wasm.tango_left_ptr(this.ctx);
            this.rightPtr = this.wasm.tango_right_ptr(this.ctx);

            for (const ev of this.pendingMidi) {
              this.wasm.tango_handle_midi(this.ctx, ev[0], ev[1], ev[2]);
            }
            this.pendingMidi = [];
            this.port.postMessage({ type: 'ready', sampleRate });
            break;
          }

          case 'load-sf2': {
            if (!this.wasm || !this.ctx) return;
            const bytes = new Uint8Array(msg.buffer);
            const ptr = this.wasm.tango_alloc(bytes.length);
            new Uint8Array(this.wasm.memory.buffer, ptr, bytes.length).set(bytes);
            const zones = this.wasm.tango_load_sf2(this.ctx, msg.bankId | 0, ptr, bytes.length);
            this.wasm.tango_dealloc(ptr, bytes.length);
            this.port.postMessage({
              type: 'bank-loaded',
              bankId: msg.bankId,
              name: msg.name,
              zones,
            });
            break;
          }

          case 'load-wav-zone': {
            if (!this.wasm || !this.ctx) return;
            const bytes = new Uint8Array(msg.buffer);
            const ptr = this.wasm.tango_alloc(bytes.length);
            new Uint8Array(this.wasm.memory.buffer, ptr, bytes.length).set(bytes);
            const ok = this.wasm.tango_load_wav_zone(
              this.ctx,
              msg.bankId | 0,
              msg.rootMidi | 0,
              +msg.fineCents,
              msg.keyLo | 0,
              msg.keyHi | 0,
              ptr,
              bytes.length
            );
            this.wasm.tango_dealloc(ptr, bytes.length);
            this.port.postMessage({
              type: 'wav-zone-loaded',
              bankId: msg.bankId,
              name: msg.name,
              ok: ok > 0,
            });
            break;
          }

          case 'midi': {
            if (this.wasm && this.ctx) {
              this.wasm.tango_handle_midi(this.ctx, msg.status | 0, msg.data1 | 0, msg.data2 | 0);
            } else {
              this.pendingMidi.push([msg.status | 0, msg.data1 | 0, msg.data2 | 0]);
            }
            break;
          }

          case 'bellows-direction': {
            if (this.wasm && this.ctx) {
              this.wasm.tango_set_bellows_direction(this.ctx, msg.closing ? 1 : 0);
            }
            break;
          }

          case 'bellows-pressure': {
            if (this.wasm && this.ctx) {
              this.wasm.tango_set_bellows_pressure(this.ctx, +msg.pressure);
            }
            break;
          }

          case 'air-valve': {
            if (this.wasm && this.ctx) {
              this.wasm.tango_set_air_valve(this.ctx, msg.pressed ? 1 : 0, +(msg.velocity ?? 0.7));
            }
            break;
          }

          case 'engine-mode': {
            if (this.wasm && this.ctx) {
              this.wasm.tango_set_engine_mode(this.ctx, msg.mode | 0);
            }
            break;
          }

          case 'pm-blend': {
            if (this.wasm && this.ctx) {
              this.wasm.tango_set_pm_blend(this.ctx, +msg.blend);
            }
            break;
          }

          case 'mechanics-level': {
            if (this.wasm && this.ctx) {
              this.wasm.tango_set_mechanics_level(this.ctx, +msg.level);
            }
            break;
          }

          case 'air-level': {
            if (this.wasm && this.ctx) {
              this.wasm.tango_set_air_level(this.ctx, +msg.level);
            }
            break;
          }

          case 'reference-hz': {
            if (this.wasm && this.ctx) {
              this.wasm.tango_set_reference_hz(this.ctx, +msg.hz);
            }
            break;
          }

          case 'stereo-width': {
            if (this.wasm && this.ctx) {
              this.wasm.tango_set_stereo_width(this.ctx, +msg.width);
            }
            break;
          }

          case 'master-gain': {
            if (this.wasm && this.ctx) {
              this.wasm.tango_set_master_gain(this.ctx, +msg.gain);
            }
            break;
          }

          case 'pm-version': {
            if (this.wasm && this.ctx) {
              this.wasm.tango_set_pm_version(this.ctx, msg.version | 0);
            }
            break;
          }

          case 'post-params': {
            if (this.wasm && this.ctx) {
              this.wasm.tango_set_post_params(
                this.ctx,
                msg.enabled ? 1 : 0,
                +msg.comp,
                +msg.reverbMix,
                +msg.reverbSize,
                +msg.spatial
              );
            }
            break;
          }
        }
      } catch (err) {
        this.port.postMessage({ type: 'error', message: String(err) });
      }
    };
  }

  process(_inputs, outputs) {
    const output = outputs[0];
    if (!output || output.length === 0) return true;
    const outL = output[0];
    const outR = output.length > 1 ? output[1] : output[0];

    if (!this.wasm || !this.ctx) {
      outL.fill(0);
      outR.fill(0);
      return true;
    }

    this.wasm.tango_render_quantum(this.ctx);

    // Re-read buffer view each quantum in case WASM memory grew after loading SF2/WAV banks
    const buf = this.wasm.memory.buffer;
    const wasmL = new Float32Array(buf, this.leftPtr, 128);
    const wasmR = new Float32Array(buf, this.rightPtr, 128);

    outL.set(wasmL.subarray(0, outL.length));
    outR.set(wasmR.subarray(0, outR.length));

    this.quantumCounter = (this.quantumCounter + 1) & 7;
    if (this.quantumCounter === 0) {
      const peak = this.wasm.tango_get_peak_level(this.ctx);
      const grDb = this.wasm.tango_get_gr_db(this.ctx);
      this.port.postMessage({ type: 'telemetry', peak, grDb });
    }

    return true;
  }
}

registerProcessor('tango-bandoneon-processor', TangoBandoneonProcessor);
