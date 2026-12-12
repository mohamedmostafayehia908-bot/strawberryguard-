import { api, $, esc } from "./api.js?v=20261209";
import { renderDashboard } from "./pages/dashboard.js?v=20261209";
import { renderExperiments } from "./pages/experiments.js?v=20261209";
import { renderNewSession } from "./pages/new_session.js?v=20261209";
import { renderResultsPage } from "./pages/results.js?v=20261209";
import { renderInfoPage } from "./pages/io_info.js?v=20261209";

// ── Theme system (light / dark / system) ────────────────────────────────────
function getTheme() {
  return localStorage.getItem("sg_theme") || "system";
}

function applyTheme(mode) {
  localStorage.setItem("sg_theme", mode);
  const prefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
  const dark = mode === "dark" || (mode === "system" && prefersDark);
  document.documentElement.dataset.theme = dark ? "dark" : "light";
  const btn = $("#theme-btn");
  if (btn) {
    if (mode === "light")  btn.textContent = "☀ Light";
    else if (mode === "dark")  btn.textContent = "☾ Dark";
    else btn.textContent = "⬡ System";
  }
}

function cycleTheme() {
  const order = ["system", "light", "dark"];
  const cur = getTheme();
  const next = order[(order.indexOf(cur) + 1) % order.length];
  applyTheme(next);
}

applyTheme(getTheme());
window.matchMedia("(prefers-color-scheme: dark)").addEventListener("change", () => {
  if (getTheme() === "system") applyTheme("system");
});

// ── 5 Clean Navigation Pages ────────────────────────────────────────────────
const NAV_ITEMS = [
  ["dashboard",   "Dashboard"],
  ["new",         "Live Arduino & Session"],
  ["experiments", "Experiments & Edit"],
  ["results",     "Results & Bar Charts"],
  ["info",        "Project Info"],
];

let activeExpId = localStorage.getItem("sg_active_exp") || "";

function updateArduinoBadge(connected, label = "") {
  const pill = $("#arduino-pill");
  const txt  = $("#arduino-text");
  if (!pill || !txt) return;
  pill.classList.toggle("connected", !!connected);
  txt.textContent = connected ? (label || "Arduino: Connected") : "Arduino: Disconnected";
}

async function refreshGlobalShell() {
  const [exps, dash] = await Promise.all([api("/experiments"), api("/dashboard")]);
  if (!activeExpId || !exps.some((e) => e.id === activeExpId)) {
    const preferred = exps.find((e) => e.status === "Active") || exps[0];
    activeExpId = preferred ? preferred.id : "";
    localStorage.setItem("sg_active_exp", activeExpId);
  }
  const picker = $("#global-exp");
  picker.innerHTML = exps.map((e) => `<option value="${e.id}" ${e.id === activeExpId ? "selected" : ""}>${esc(e.name)}</option>`).join("") ||
    `<option value="">No Experiments</option>`;
  picker.onchange = () => {
    activeExpId = picker.value;
    localStorage.setItem("sg_active_exp", activeExpId);
    route();
  };

  const overduePill = $("#overdue-pill");
  if (dash.overdue_count > 0) {
    overduePill.style.display = "inline-flex";
    $("#overdue-text").textContent = `${dash.overdue_count} Overdue`;
  } else {
    overduePill.style.display = "none";
  }

  return dash;
}

async function route() {
  const hash = (location.hash || "#dashboard").slice(1);
  const page = NAV_ITEMS.some(([id]) => id === hash) ? hash : "dashboard";

  const navEl = $("#nav-links");
  navEl.innerHTML = NAV_ITEMS.map(([id, label]) =>
    `<a href="#${id}" class="${id === page ? "active" : ""}">${label}</a>`
  ).join("");

  const currentNav = NAV_ITEMS.find(([id]) => id === page);
  $("#breadcrumbs").innerHTML = `<span>StrawberryGuard</span> / <strong>${currentNav[1]}</strong>`;
  applyTheme(getTheme());

  const view = $("#view");
  view.innerHTML = `<div class="card"><div class="skeleton" style="width:45%;margin-bottom:12px"></div><div class="skeleton" style="width:85%"></div></div>`;

  try {
    await refreshGlobalShell();
    if (page === "dashboard")         await renderDashboard(view, activeExpId);
    else if (page === "new")          await renderNewSession(view, activeExpId, updateArduinoBadge);
    else if (page === "experiments")  await renderExperiments(view, refreshGlobalShell);
    else if (page === "results")      await renderResultsPage(view, activeExpId);
    else if (page === "info")         await renderInfoPage(view);
  } catch (err) {
    view.innerHTML = `<div class="msg err"><strong>Error:</strong> ${esc(err.message)}</div>`;
  }

  $("#sidebar").classList.remove("open");
}

const menuBtn = $("#menu-btn");
if (menuBtn) menuBtn.onclick = () => $("#sidebar")?.classList.toggle("open");
const themeBtn = $("#theme-btn");
if (themeBtn) themeBtn.onclick = cycleTheme;
window.addEventListener("hashchange", route);
route();
