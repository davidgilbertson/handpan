import { test } from "node:test";
import assert from "node:assert/strict";
import { NOTES } from "../src/notes.js";
import { cells, curvedPolygon } from "../src/geometry.js";
import { synthesize, NOTE_PEAK, SAMPLE_RATE } from "../src/synthesis.js";
import { LOUDNESS_PROFILES } from "../src/loudness-profiles.js";

function inside(x, y, polygon) {
  let result = false;
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    const [ax, ay] = polygon[i];
    const [bx, by] = polygon[j];
    if (ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax) result = !result;
  }
  return result;
}

test("every part of the playing surface belongs to exactly one note", () => {
  const polygons = cells().map(curvedPolygon);
  for (let x = 0.0023; x < 1; x += 0.0091) {
    for (let y = 0.0017; y < 1; y += 0.0093) {
      assert.equal(polygons.filter((p) => inside(x, y, p)).length, 1, `Coverage at ${x},${y}`);
    }
  }
});

test("all ten synthesized pitches have clean endpoints, the intended level and the expected fundamental", () => {
  for (const note of NOTES) {
    const tone = synthesize(note.midi);
    let peak = 0;
    for (const value of tone) {
      assert.ok(Number.isFinite(value));
      peak = Math.max(peak, Math.abs(value));
    }
    assert.ok(Math.abs(peak - NOTE_PEAK) < 0.00001);
    assert.equal(tone[0], 0);
    assert.equal(Math.abs(tone.at(-1)), 0);
    const hz = 440 * 2 ** ((note.midi - 69) / 12);
    const energyAt = (frequency) => {
      let real = 0,
        imaginary = 0;
      for (let i = SAMPLE_RATE / 10; i < SAMPLE_RATE; i++) {
        real += tone[i] * Math.cos((2 * Math.PI * frequency * i) / SAMPLE_RATE);
        imaginary += tone[i] * Math.sin((2 * Math.PI * frequency * i) / SAMPLE_RATE);
      }
      return Math.hypot(real, imaginary);
    };
    assert.ok(energyAt(hz) > 5 * energyAt(hz * 2 ** (1 / 12)));
  }
});

test("loudness profiles cover every note and only ever cut notes above the ding", () => {
  for (const profile of LOUDNESS_PROFILES) {
    assert.equal(profile.db.length, NOTES.length, profile.id);
    assert.ok(profile.db[0] === 0, profile.id); // === because the linear rows give -0
    assert.ok(
      profile.db.every((db) => db <= 0),
      profile.id,
    );
  }
});
