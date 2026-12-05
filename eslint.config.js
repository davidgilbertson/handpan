import { join } from "node:path";
import js from "@eslint/js";
import { defineConfig, includeIgnoreFile } from "eslint/config";
import globals from "globals";

export default defineConfig([
  includeIgnoreFile(join(import.meta.dirname, ".gitignore")),
  js.configs.recommended,
  {
    files: ["src/**/*.js"],
    ignores: ["src/synth-worker.js"],
    languageOptions: { globals: globals.browser },
  },
  {
    files: ["src/synth-worker.js"],
    languageOptions: { globals: globals.worker },
  },
  {
    files: ["vite.config.js", "scripts/**/*.js", "test/**/*.js"],
    languageOptions: { globals: globals.nodeBuiltin },
  },
]);
