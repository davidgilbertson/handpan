import { NOTES } from "./notes.js";

// Experiment (23 September 2026): which per-note level balance sounds right. Values are dB of attenuation
// in NOTES order (D3 ding first). The ding is never changed; only higher notes are cut. To end the
// experiment, keep the chosen row and delete the rest (or this file and its use in settings.js).
const linear = (dbPerSemitone) => NOTES.map((note) => -dbPerSemitone * (note.midi - NOTES[0].midi));

// The equal-loudness rows weight each synthesized partial (first 0.5 s) by the ISO 226:2003 60-phon contour
// and set every note to the ding's weighted power. The small-speaker row also applies a 2nd-order 350 Hz
// high-pass, a rough model of a phone or tablet speaker. They go stale if the synthesis MODES change.
export const LOUDNESS_PROFILES = [
  {
    id: "flat",
    label: "Flat",
    detail: "Every note at the same peak level (original)",
    db: NOTES.map(() => 0),
  },
  {
    id: "gentle-slope",
    label: "Gentle slope",
    detail: "−0.2 dB per semitone, C5 at −4.4 dB",
    db: linear(0.2),
  },
  { id: "slope", label: "Slope", detail: "−0.4 dB per semitone, C5 at −8.8 dB", db: linear(0.4) },
  {
    id: "equal-loudness",
    label: "Equal loudness",
    detail: "Hearing model, C5 at −8.7 dB",
    db: [0, -3.7, -4.1, -5.1, -5.9, -6.5, -6.8, -7.5, -8, -8.7],
  },
  {
    id: "small-speaker",
    label: "Equal loudness, small speaker",
    detail: "Hearing and speaker model, C5 at −14 dB",
    db: [0, -5.7, -6.3, -7.7, -9, -10.1, -10.7, -11.9, -12.8, -14],
  },
];
