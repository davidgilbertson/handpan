export const SAMPLE_RATE = 48000;
export const DURATION = 6;
// The iPad's output crunches near full scale: a pure sine at −1 dBFS clicks; D4 is clean at −9 and below. −12 dBFS still clicked occasionally under overlaps, so −15.
export const NOTE_PEAK = .178;

// Original additive modal approximation, not a fitted model of a particular pan.
// Ratio, amplitude, decay time (seconds), detuned companion (Hz).
const MODES = [
  [1, 1, 1.25, .65],
  [2, .43, .85, 1.15],
  [3, .24, .65, 1.6],
  [4.96, .045, .12, 0],
  [6.27, .022, .075, 0],
];

export function synthesize(midi, variant = 0) {
  const frequency = 440 * 2 ** ((midi - 69) / 12);
  const samples = new Float32Array(SAMPLE_RATE * DURATION);
  const decayScale = (220 / frequency) ** .22;
  for (const [ratio, amplitude, decay, beating] of MODES) {
    for (let pair = 0; pair < (beating ? 2 : 1); pair++) {
      const hz = frequency * ratio + (pair ? beating : 0);
      const level = amplitude * (pair ? .22 : 1) * (ratio > 1 ? 1 + variant * .06 : 1);
      const phase = variant * .21 + ratio * .08;
      const step = 2 * Math.PI * hz / SAMPLE_RATE;
      const cos = Math.cos(step);
      const sin = Math.sin(step);
      let real = Math.cos(phase);
      let imaginary = Math.sin(phase);
      let envelope = level;
      const falloff = Math.exp(-1 / (SAMPLE_RATE * decay * decayScale));
      for (let i = 0; i < samples.length; i++) {
        // An exponential onset avoids a digital click without delaying the strike.
        const attack = 1 - Math.exp(-i / (SAMPLE_RATE * .0015));
        samples[i] += imaginary * envelope * attack;
        const nextReal = real * cos - imaginary * sin;
        imaginary = imaginary * cos + real * sin;
        real = nextReal;
        envelope *= falloff;
      }
    }
  }
  // A little shell air resonance, excited by the note rather than a separate pad.
  for (let i = 0; i < samples.length; i++) {
    const t = i / SAMPLE_RATE;
    samples[i] += .035 * Math.sin(2 * Math.PI * 86 * t) * Math.exp(-t / .16) * (1 - Math.exp(-t / .002));
  }
  let peak = 0;
  for (const sample of samples) peak = Math.max(peak, Math.abs(sample));
  for (let i = 0; i < samples.length; i++) {
    // Only the final 30ms are faded to remove truncation clicks.
    samples[i] *= NOTE_PEAK / peak * Math.min(1, (samples.length - 1 - i) / (SAMPLE_RATE * .03));
  }
  return samples;
}
