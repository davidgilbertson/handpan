import { SAMPLE_RATE } from "./synthesis.js";

export class HandpanAudio {
  constructor() {
    this.context = null;
    this.buffers = [];
    this.voices = [];
    this.variants = new Uint8Array(10);
    this.noteGains = new Array(10).fill(1);
    this.gain = 1;
    this.ready = new Promise((resolve, reject) => {
      const worker = new Worker(new URL("./synth-worker.js", import.meta.url), { type: "module" });
      worker.onmessage = ({ data }) => {
        worker.terminate();
        resolve(data);
      };
      worker.onerror = (event) => {
        worker.terminate();
        reject(new Error(event.message));
      };
    }).then((tones) => {
      this.tones = tones;
    });
  }

  // Call synchronously inside the first gesture, after `ready` settles. Strikes may follow at once;
  // sources scheduled while the context is still resuming play as soon as it runs.
  start() {
    this.context = new AudioContext({ latencyHint: "interactive" });
    void this.context.resume();
    // Native compression only. An AudioWorklet limiter glitched all audio output on the iPad, so no JavaScript runs on the audio thread.
    this.output = this.context.createDynamicsCompressor();
    this.output.threshold.value = -17;
    this.output.knee.value = 6;
    this.output.ratio.value = 8;
    // Gain sits after the compressor so the compression of chords stays relative to single notes.
    this.master = this.context.createGain();
    this.master.gain.value = this.gain;
    this.output.connect(this.master).connect(this.context.destination);
    this.buffers = this.tones.map((variants) =>
      variants.map((samples) => {
        const buffer = this.context.createBuffer(1, samples.length, SAMPLE_RATE);
        buffer.copyToChannel(samples, 0);
        return buffer;
      }),
    );
    this.tones = null; // Release the worker's PCM arrays after copying into AudioBuffers.
  }

  setGain(gain) {
    this.gain = gain;
    // Smoothed so dragging the slider under a ringing note does not click.
    this.master?.gain.setTargetAtTime(gain, this.context.currentTime, 0.02);
  }

  strike(index) {
    const now = this.context.currentTime;
    if (this.context.state !== "running") void this.context.resume();
    // Bound repeated rolls without chopping the start of a fresh note.
    if (this.voices.length >= 48) {
      const oldest = this.voices.shift();
      oldest.gain.gain.setTargetAtTime(0, now, 0.005);
      oldest.source.stop(now + 0.03);
    }
    const source = this.context.createBufferSource();
    source.buffer = this.buffers[index][this.variants[index]++ % 2];
    const gain = this.context.createGain();
    gain.gain.value = this.noteGains[index];
    source.connect(gain).connect(this.output);
    source.start();
    const voice = { source, gain };
    this.voices.push(voice);
    source.onended = () => {
      source.disconnect();
      gain.disconnect();
      const position = this.voices.indexOf(voice);
      if (position !== -1) this.voices.splice(position, 1);
    };
  }
}
