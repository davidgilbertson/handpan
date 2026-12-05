import "./style.css";
import { registerSW } from "virtual:pwa-register";
import { NOTES } from "./notes.js";
import { cells, curvedPolygon, warp } from "./geometry.js";
import { HandpanAudio } from "./audio.js";
import { initSettings } from "./settings.js";

const instrument = document.querySelector("#instrument");
const surface = document.querySelector("#surface");
const noteLayer = document.querySelector("#notes");
const audio = new HandpanAudio();
const settingsDialog = initSettings(audio);
const polygons = cells().map(curvedPolygon);
const animations = new Map();
const buttons = [];
let ready = false;

surface.setAttribute("viewBox", "0 0 1000 1000");
surface.innerHTML =
  '<defs><radialGradient id="light" cx="45%" cy="35%" r="80%"><stop stop-color="#fff" stop-opacity=".08"/><stop offset="1" stop-color="#000" stop-opacity=".12"/></radialGradient></defs>';
polygons.forEach((polygon, index) => {
  const note = NOTES[index];
  const coords = polygon.map(([x, y]) => `${x * 1000},${y * 1000}`).join(" ");
  const group = document.createElementNS("http://www.w3.org/2000/svg", "g");
  group.innerHTML = `<polygon points="${coords}" fill="${note.color}"/><polygon points="${coords}" fill="url(#light)"/><polygon class="flash" points="${coords}"/><polygon class="edge" points="${coords}"/>`;
  surface.append(group);
  const button = document.createElement("button");
  button.className = "note";
  button.dataset.note = index;
  button.setAttribute(
    "aria-label",
    `${note.name}${note.octave}${index === 0 ? ", central ding" : ""}`,
  );
  button.style.clipPath = `polygon(${polygon.map(([x, y]) => `${x * 100}% ${y * 100}%`).join(",")})`;
  const [x, y] = warp(note.x, note.y);
  button.innerHTML = `<span class="note-label" style="--x:${x * 100}%;--y:${y * 100}%"><span class="pitch">${note.name}<span class="octave">${note.octave}</span></span><span class="note-detail">${index === 0 ? "DING" : index}</span></span>`;
  // Keyboard/assistive activation, and the very first strike: iOS does not count a touch pointerdown
  // as the user activation that unlocks audio, only the click that follows it. So the first note sounds
  // on click (slightly late) and every later note on pointerdown.
  button.addEventListener("click", (event) => {
    if (event.detail === 0 || !audio.context) strike(index);
  });
  noteLayer.append(button);
  buttons.push(button);
});

function strike(index) {
  if (!ready) return;
  // The first strike is the gesture that unlocks audio; every caller runs inside a user activation.
  if (!audio.context) audio.start();
  audio.strike(index);
  // Audio is scheduled before any visual work. No frame or timer gates a strike.
  animations.get(index)?.cancel();
  animations.set(
    index,
    surface.children[index + 1]
      .querySelector(".flash")
      .animate([{ opacity: 0.3 }, { opacity: 0 }], { duration: 650, easing: "ease-out" }),
  );
}

instrument.addEventListener(
  "pointerdown",
  (event) => {
    if (!ready || !audio.context || (event.pointerType === "mouse" && event.button !== 0)) return;
    event.preventDefault();
    const target = event.target.closest("[data-note]");
    if (target) strike(Number(target.dataset.note));
  },
  { passive: false },
);
instrument.addEventListener("contextmenu", (event) => event.preventDefault());

document.addEventListener("keydown", (event) => {
  if (event.repeat || event.altKey || event.ctrlKey || event.metaKey || settingsDialog.open) return;
  // Keep Space/Enter native activation for focused buttons, including the note cells.
  if (event.code === "Space" && document.activeElement.tagName === "BUTTON") return;
  const index = event.code === "Space" ? 0 : /^[1-9]$/.test(event.key) ? Number(event.key) : -1;
  if (index !== -1 && ready) {
    event.preventDefault();
    strike(index);
  }
});

audio.ready.then(() => {
  ready = true;
  instrument.classList.remove("preparing");
});

// The browser re-fetches sw.js on every page load; when a new build is found, Workbox precaches the new
// files, activates, and the plugin reloads the page. Show a note while that happens. The installed app
// is often resumed rather than loaded, so also check when it returns to the foreground, at most once
// every five minutes.
const UPDATE_CHECK_INTERVAL_MS = 5 * 60 * 1000;
registerSW({
  immediate: true,
  onRegisterError(error) {
    console.error(error);
  },
  onRegisteredSW(_, registration) {
    registration.addEventListener("updatefound", () => {
      // updatefound also fires on the very first install, when nothing is controlling the page yet.
      if (navigator.serviceWorker.controller)
        document.querySelector("#update-banner").hidden = false;
    });
    let lastCheck = Date.now();
    document.addEventListener("visibilitychange", () => {
      if (document.hidden || Date.now() - lastCheck < UPDATE_CHECK_INTERVAL_MS) return;
      lastCheck = Date.now();
      registration.update().catch((error) => console.error(error));
    });
  },
});
