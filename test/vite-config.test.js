import assert from "node:assert/strict";
import { test } from "node:test";
import config from "../vite.config.js";

test("Vite preview and build do not require the development certificate", () => {
  delete process.env.LOCALAPPDATA;

  assert.equal(config({ command: "serve", isPreview: true }).server.https, undefined);
  assert.equal(config({ command: "build", isPreview: false }).server.https, undefined);
});
