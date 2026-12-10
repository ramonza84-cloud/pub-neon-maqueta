"use strict";

const storageKey = "pub-neon-demo-v2";
const weekdays = ["Lunes", "Martes", "Miércoles", "Jueves"];
const channels = ["Sin indicar", "Instagram", "Google Maps", "En el local"];
const sourceParams = new Map([["instagram", "Instagram"], ["maps", "Google Maps"], ["local", "En el local"]]);
const sourceCodes = new Map([["NEON-DEMO", "Sin indicar"], ["NEON-DEMO-IG", "Instagram"], ["NEON-DEMO-MAPS", "Google Maps"], ["NEON-DEMO-LOCAL", "En el local"]]);
const source = sourceParams.get(new URLSearchParams(location.search).get("origen")) ?? channels[0];
const couponCode = [...sourceCodes].find(([, channel]) => channel === source)[0];
const money = new Intl.NumberFormat("es-ES", { style: "currency", currency: "EUR" });
const byId = (id) => document.getElementById(id);
const setText = (id, value) => { byId(id).textContent = value; };

function initialState() {
  return {
    promo: { title: "Vuelve entre semana", day: "Miércoles", active: true, limit: 12 },
    goal: 4,
    stamps: 2,
    redeems: 0,
    entries: []
  };
}

function loadState() {
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey));
    if (saved && weekdays.includes(saved.promo?.day) && Array.isArray(saved.entries)) return saved;
  } catch {
    // The demonstration remains usable with storage blocked.
  }
  return initialState();
}

let state = loadState();

function saveState() {
  try {
    localStorage.setItem(storageKey, JSON.stringify(state));
  } catch {
    // Changes remain in memory until the page is closed.
  }
  render();
}

function render() {
  const { promo, stamps, goal, entries, redeems } = state;
  const promoUses = entries.filter((entry) => entry.campaign).length;
  const slots = Math.max(0, (promo.limit ?? 12) - promoUses);
  const promoStatus = promo.active ? (slots ? "Activa en la demo" : "Cupo completado en la demo") : "En pausa en la demo";
  setText("promo-state", promoStatus);
  setText("promo-capacity", promo.active && slots ? slots + (slots === 1 ? " plaza de prueba disponible" : " plazas de prueba disponibles") : "");
  setText("promo-title", promo.title);
  setText("promo-info", promo.active ? promo.day + " · Una visita validada suma un sello al Club Neón." : "El equipo puede activarla desde el panel.");
  byId("show-code").hidden = !promo.active || slots === 0;
  byId("edit-title").value = promo.title;
  byId("edit-day").value = promo.day;
  byId("edit-active").checked = promo.active;
  byId("edit-goal").value = goal;
  byId("edit-limit").value = promo.limit ?? 12;

  const stampNodes = Array.from({ length: goal }, (_, index) => {
    const stamp = document.createElement("span");
    stamp.className = index < stamps ? "stamp earned" : "stamp";
    stamp.textContent = index < stamps ? "✓" : index + 1;
    return stamp;
  });
  byId("stamps").replaceChildren(...stampNodes);
  setText("stamp-count", stamps + " de " + goal + " sellos" + (stamps >= goal ? " · Canje disponible" : ""));
  byId("redeem").disabled = stamps < goal;

  const tickets = entries.filter((entry) => entry.ticket !== null);
  const total = tickets.reduce((sum, entry) => sum + entry.ticket, 0);
  const margin = tickets.reduce((sum, entry) => sum + entry.ticket - entry.cost, 0);
  setText("metric-visits", entries.length);
  setText("metric-promo", promoUses);
  setText("metric-redeems", redeems);
  setText("metric-sales", tickets.length ? money.format(total / 100) : "—");
  setText("metric-margin", tickets.length ? money.format(margin / 100) : "—");
  const counts = channels.map((channel) => entries.filter((entry) => entry.channel === channel).length);
  const max = Math.max(1, ...counts);
  const rows = channels.map((channel, index) => {
    const row = document.createElement("div");
    row.className = "chart-row";
    const label = document.createElement("span");
    label.textContent = channel;
    const bar = document.createElement("meter");
    bar.max = max;
    bar.value = counts[index];
    bar.setAttribute("aria-label", channel + ": " + counts[index] + " visitas");
    const count = document.createElement("span");
    count.textContent = counts[index];
    row.append(label, bar, count);
    return row;
  });
  byId("source-chart").replaceChildren(...rows);
}

byId("promo-form").addEventListener("submit", (event) => {
  event.preventDefault();
  const data = new FormData(event.currentTarget);
  const title = data.get("title").trim();
  if (!title) {
    setText("promo-feedback", "Escribe un nombre para la campaña.");
    return;
  }
  state.promo = { title, day: data.get("day"), active: data.has("active"), limit: Number(data.get("limit")) };
  state.goal = Number(data.get("goal"));
  state.stamps = Math.min(state.stamps, state.goal);
  saveState();
  setText("promo-feedback", "Cambios guardados en la maqueta.");
});

const codeDialog = byId("code-dialog");
byId("show-code").addEventListener("click", () => {
  setText("coupon", couponCode);
  setText("coupon-note", state.promo.day + " de demostración. En un piloto, el equipo validaría el código al llegar al pub.");
  codeDialog.showModal();
});
byId("try-code").addEventListener("click", () => {
  codeDialog.close();
  byId("visit-code").value = couponCode;
  byId("channel").value = source;
  byId("visit-code").focus();
});

byId("visit-form").addEventListener("submit", (event) => {
  event.preventDefault();
  const form = event.currentTarget;
  const data = new FormData(form);
  const code = data.get("code").toUpperCase().trim();
  const ticket = data.get("ticket");
  const cost = data.get("cost");
  const campaign = sourceCodes.has(code);
  if (!campaign && code !== "CLUB-DEMO") {
    setText("visit-feedback", "Código desconocido. Prueba con CLUB-DEMO o copia el código de campaña.");
    return;
  }
  if (campaign && !state.promo.active) {
    setText("visit-feedback", "La campaña está en pausa. Actívala para simular una validación.");
    return;
  }
  if (campaign && state.entries.filter((entry) => entry.campaign).length >= (state.promo.limit ?? 12)) {
    setText("visit-feedback", "El cupo de la campaña de prueba está completo.");
    return;
  }
  if ((ticket === "") !== (cost === "")) {
    setText("visit-feedback", "Introduce ambos importes o deja los dos en blanco.");
    return;
  }
  const inferredChannel = sourceCodes.get(code);
  const chosenChannel = data.get("channel");
  const channel = chosenChannel === channels[0] ? inferredChannel ?? chosenChannel : chosenChannel;
  const hadFullCard = state.stamps >= state.goal;
  state.entries.push({
    campaign,
    channel,
    ticket: ticket === "" ? null : Math.round(Number(ticket) * 100),
    cost: cost === "" ? null : Math.round(Number(cost) * 100)
  });
  if (!hadFullCard) state.stamps += 1;
  saveState();
  form.reset();
  setText("visit-feedback", hadFullCard ? "Visita registrada. Simula el canje para empezar otra tarjeta." : "Visita registrada y sello añadido a la tarjeta.");
});

byId("redeem").addEventListener("click", () => {
  if (state.stamps < state.goal) return;
  state.stamps = 0;
  state.redeems += 1;
  saveState();
  setText("visit-feedback", "Canje de prueba registrado. La tarjeta vuelve a cero.");
});

byId("reset").addEventListener("click", () => {
  state = initialState();
  byId("visit-form").reset();
  saveState();
  setText("promo-feedback", "");
  setText("visit-feedback", "La demo se ha restablecido.");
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

render();
