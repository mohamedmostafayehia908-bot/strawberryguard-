export const $ = (s, root = document) => root.querySelector(s);
export const $$ = (s, root = document) => Array.from(root.querySelectorAll(s));

export const esc = (s) =>
  String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

export const fmtDate = (iso) => (iso ? new Date(iso).toLocaleString() : "—");

let _staticCache = null;
const isStaticHost = () =>
  location.hostname.endsWith("github.io") ||
  location.hostname.endsWith("pages.dev") ||
  location.hostname.endsWith("netlify.app") ||
  location.protocol === "file:";

async function loadStaticApi() {
  if (!_staticCache) {
    const res = await fetch("./data/static_api.json?v=20261213");
    if (!res.ok) throw new Error("Static dataset unavailable.");
    _staticCache = await res.json();
  }
  return _staticCache;
}

async function resolveStaticGet(path) {
  const s = await loadStaticApi();
  const clean = path.split("?")[0];
  if (clean === "/experiments") return s.experiments;
  if (clean === "/dashboard") return s.dashboard;
  if (/^\/experiments\/[^/]+\/analysis$/.test(clean)) return s.analysis;
  if (/^\/experiments\/[^/]+\/timepoints$/.test(clean)) return s.analysis?.timepoints || [];
  if (/^\/experiments\/[^/]+$/.test(clean)) return s.experiments?.[0] || null;
  if (clean === "/sessions") return s.dashboard?.recent_sessions || [];
  if (clean === "/samples") return [];
  return {};
}

export async function api(path, { method = "GET", body = null, isForm = false } = {}) {
  if (isStaticHost()) {
    if (method !== "GET") {
      throw new Error("Static exhibition preview (read-only). Run locally for live editing.");
    }
    return resolveStaticGet(path);
  }
  const opts = { method };
  if (body !== null) {
    if (isForm) {
      opts.body = body;
    } else {
      opts.headers = { "Content-Type": "application/json" };
      opts.body = JSON.stringify(body);
    }
  }
  try {
    const res = await fetch("/api" + path, opts);
    if (method === "GET" && res.status === 404 && !path.startsWith("/experiments/exp_")) {
      return resolveStaticGet(path);
    }
    const ct = res.headers.get("content-type") || "";
    const data = ct.includes("application/json") ? await res.json() : await res.text();
    if (!res.ok) {
      const msg = typeof data?.detail === "string" ? data.detail : JSON.stringify(data?.detail || data) || "Request failed";
      throw new Error(msg);
    }
    return data;
  } catch (err) {
    if (method === "GET" && (err instanceof TypeError || String(err.message).includes("Failed to fetch"))) {
      return resolveStaticGet(path);
    }
    throw err;
  }
}

export function toast(message, isErr = false) {
  const wrap = $("#toast-wrap");
  if (!wrap) return;
  const el = document.createElement("div");
  el.className = "toast" + (isErr ? " err" : "");
  el.textContent = message;
  wrap.appendChild(el);
  setTimeout(() => el.remove(), 4200);
}

export function openModal(html) {
  const bd = $("#modal-backdrop");
  const card = $("#modal-card");
  card.innerHTML = html;
  bd.classList.add("open");
  bd.onclick = (e) => { if (e.target === bd) closeModal(); };
  return card;
}

export function closeModal() {
  const bd = $("#modal-backdrop");
  if (bd) bd.classList.remove("open");
}

export function animateCounters(root = document) {
  root.querySelectorAll("[data-count]").forEach((el) => {
    const target = Number(el.dataset.count);
    if (Number.isNaN(target)) return;
    const start = 0;
    const dur = 350;
    const t0 = performance.now();
    const step = (now) => {
      const p = Math.min(1, (now - t0) / dur);
      el.textContent = Math.round(start + (target - start) * p);
      if (p < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  });
}
