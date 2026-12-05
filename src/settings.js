import { LOUDNESS_PROFILES } from "./loudness-profiles.js";

const STORAGE_KEY = "handpan-settings";
const settings = {
  loudnessProfile: "equal-loudness",
  gain: 1,
  ...JSON.parse(localStorage.getItem(STORAGE_KEY)),
};

export function initSettings(audio) {
  const dialog = document.querySelector("#settings");
  const profileList = dialog.querySelector("#loudness-profiles");
  const gainSlider = dialog.querySelector("#gain");
  const gainValue = dialog.querySelector("#gain-value");

  function apply() {
    // A stored id can outlive a profile removed after the experiment; fall back rather than break the app.
    const profile =
      LOUDNESS_PROFILES.find((p) => p.id === settings.loudnessProfile) ?? LOUDNESS_PROFILES[0];
    audio.noteGains = profile.db.map((db) => 10 ** (db / 20));
    // Step 1 is the original −15 dBFS note peak; each step is 1.5 dB, so 0–10 spans −16.5 to −1.5 dBFS.
    audio.setGain(10 ** ((1.5 * (settings.gain - 1)) / 20));
    localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
  }

  for (const profile of LOUDNESS_PROFILES) {
    const label = document.createElement("label");
    label.className = "option";
    label.innerHTML = `<input type="radio" name="loudness-profile" value="${profile.id}"><span>${profile.label}<small>${profile.detail}</small></span>`;
    const input = label.querySelector("input");
    input.checked = profile.id === settings.loudnessProfile;
    input.addEventListener("change", () => {
      settings.loudnessProfile = profile.id;
      apply();
    });
    profileList.append(label);
  }
  gainSlider.value = settings.gain;
  gainValue.textContent = settings.gain;
  gainSlider.addEventListener("input", () => {
    settings.gain = gainSlider.valueAsNumber;
    gainValue.textContent = settings.gain;
    apply();
  });

  document.querySelector("#settings-button").addEventListener("click", () => dialog.showModal());
  dialog.addEventListener("click", (event) => {
    if (event.target === dialog) dialog.close();
  });
  apply();
  return dialog;
}
