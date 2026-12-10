"use strict";

const storageKey = "pub-neon-club-demo-v1";
const defaults = { issued: false, stamps: 0, goal: 3, reward: "Detalle del Club" };
const byId = (id) => document.getElementById(id);
const setText = (id, value) => { byId(id).textContent = value; };

function readState(raw) {
  try {
    const saved = JSON.parse(raw);
    if (typeof saved?.issued === "boolean"
      && Number.isInteger(saved.stamps) && saved.stamps >= 0
      && Number.isInteger(saved.goal) && saved.goal >= 1 && saved.goal <= 12
      && typeof saved.reward === "string" && saved.reward.trim() && saved.reward.length <= 60) {
      return saved;
    }
  } catch {
    // Invalid saved data falls back to the original demo.
  }
  return { ...defaults };
}

let state;
try {
  state = readState(localStorage.getItem(storageKey));
} catch {
  state = { ...defaults };
}

function saveState(changes) {
  state = { ...state, ...changes };
  try {
    localStorage.setItem(storageKey, JSON.stringify(state));
  } catch {
    // The demonstration remains usable until the page closes.
  }
  render();
}

function syncSettings() {
  byId("edit-goal").value = state.goal;
  byId("edit-reward").value = state.reward;
}

function render() {
  const { issued, stamps, goal, reward } = state;
  const ready = issued && stamps >= goal;
  const progress = Math.min(stamps, goal) + " de " + goal + " sellos";
  byId("create-card").hidden = issued;
  byId("jump-to-card").hidden = !issued;
  byId("card-unissued").hidden = issued;
  byId("card-issued").hidden = !issued;
  byId("simulate-scan").disabled = !issued || ready;
  byId("redeem").disabled = !ready;
  setText("card-reward", reward);
  setText("stamp-count", ready ? "Recompensa lista · " + progress : progress);
  setText("owner-card-status", !issued ? "Crea primero una tarjeta de prueba."
    : ready ? "Recompensa lista. Simula el canje antes de añadir otro sello."
    : "Tarjeta de prueba activa · " + progress);

  const stampNodes = Array.from({ length: goal }, (_, index) => {
    const stamp = document.createElement("span");
    stamp.className = index < stamps ? "stamp earned" : "stamp";
    stamp.textContent = index < stamps ? "✓" : index + 1;
    return stamp;
  });
  byId("stamps").replaceChildren(...stampNodes);
}

const fromLocalQr = new URLSearchParams(location.search).get("club") === "alta";
byId("local-qr").hidden = fromLocalQr;
byId("from-qr").hidden = !fromLocalQr;

byId("create-card").addEventListener("click", () => {
  saveState({ issued: true });
  byId("mi-tarjeta").focus();
});
byId("owner-panel").addEventListener("toggle", (event) => {
  event.currentTarget.querySelector("summary span").textContent = event.currentTarget.open
    ? "Cerrar panel de prueba" : "Abrir panel de prueba";
});
byId("simulate-scan").addEventListener("click", () => {
  if (!state.issued || state.stamps >= state.goal) return;
  saveState({ stamps: state.stamps + 1 });
  setText("owner-feedback", state.stamps === state.goal
    ? "Sello añadido. Recompensa lista." : "Sello añadido correctamente.");
});
byId("redeem").addEventListener("click", () => {
  if (!state.issued || state.stamps < state.goal) return;
  saveState({ stamps: state.stamps - state.goal });
  setText("owner-feedback", "Canje de prueba registrado.");
});
byId("settings-form").addEventListener("submit", (event) => {
  event.preventDefault();
  const data = new FormData(event.currentTarget);
  const goal = Number(data.get("goal"));
  const reward = data.get("reward").trim();
  if (!Number.isInteger(goal) || goal < 1 || goal > 12 || !reward) {
    setText("settings-feedback", "Elige de 1 a 12 sellos y escribe la recompensa.");
    return;
  }
  saveState({ goal, reward });
  syncSettings();
  setText("settings-feedback", "Ajustes guardados.");
  setText("owner-feedback", "");
});
byId("reset").addEventListener("click", () => {
  saveState(defaults);
  syncSettings();
  setText("settings-feedback", "");
  setText("owner-feedback", "Demo restablecida.");
});

window.addEventListener("storage", (event) => {
  if (event.key !== storageKey) return;
  state = readState(event.newValue);
  if (!byId("settings-form").contains(document.activeElement)) syncSettings();
  render();
});

const galleryDialog = byId("gallery-dialog");
document.querySelectorAll("[data-gallery]").forEach((button) => {
  button.addEventListener("click", () => {
    byId("gallery-image").src = button.dataset.gallery;
    byId("gallery-image").alt = button.querySelector("img").alt;
    setText("gallery-caption", button.dataset.caption);
    galleryDialog.showModal();
  });
});

syncSettings();
render();
