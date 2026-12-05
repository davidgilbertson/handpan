import { NOTES } from "./notes.js";
import { synthesize } from "./synthesis.js";
const tones = NOTES.map((note) => [synthesize(note.midi), synthesize(note.midi, 1)]);
self.postMessage(
  tones,
  tones.flat().map((tone) => tone.buffer),
);
