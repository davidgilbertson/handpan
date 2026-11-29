import {defineConfig} from "vite";
import {VitePWA} from "vite-plugin-pwa";

export default defineConfig({
  // iPadOS 17.7.10 is the primary device; do not let Vite's moving default raise this floor.
  build: {
    target: ["safari17", "chrome111"], cssTarget: ["safari17", "chrome111"],
  },
  server: {host: true, port: 8099, strictPort: true},
  preview: {port: 8099, strictPort: true},
  plugins: [VitePWA({
    registerType: "autoUpdate",
    includeAssets: ["**/*", "!_headers"],
    manifest: {
      id: "/", name: "Handpan", short_name: "Handpan",
      start_url: "/", display: "standalone",
      theme_color: "#0f1e22", background_color: "#0f1e22",
      icons: [
        {src: "/icon-192.png", sizes: "192x192", type: "image/png"},
        {src: "/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any maskable"},
      ],
    },
    workbox: {
      globPatterns: ["**/*.{js,css,html,png,svg,webmanifest}"],
      navigateFallback: "/index.html",
      navigateFallbackAllowlist: [/^\/$/],
    },
  })],
});
