import { api, esc, fmtDate, toast } from "../api.js?v=20261209";
import { ArduinoSessionReader, isWebSerialSupported } from "../serial.js?v=20261209";

const reader = new ArduinoSessionReader();

export async function renderNewSession(container, activeExpId, onArduinoStatus) {
  const exps = await api("/experiments?status=Active");
  const defaultExpId = activeExpId || exps[0]?.id || "";
  const serialOk = isWebSerialSupported();
  let liveReadings = [];

  container.innerHTML = `
    <div class="page-head">
      <div>
        <h2>Live Arduino &amp; Session Entry</h2>
        <p class="sub">Single-step workflow: connect Arduino Nano + DHT22 via USB Serial, capture live readings, enter strawberry masses &amp; timepoint (0–144 h), and save directly.</p>
      </div>
    </div>

    ${!exps.length ? `
      <div class="empty-state">
        <p>Create an Active experiment first in <a href="#experiments">Experiments &amp; Edit</a>.</p>
      </div>
    ` : `
      <div class="grid-2">
        <!-- Arduino Live USB Connection -->
        <div class="card">
          <h3>1. Arduino Nano + DHT22 (USB Web Serial)</h3>
          ${!serialOk ? `<div class="msg err">Web Serial API is not supported in this browser. Use Chrome or Edge, or enter readings manually on the right.</div>` : ""}
          <div class="form-grid">
            <div><label>Baud Rate</label><select id="ser-baud"><option value="9600" selected>9600 (Default)</option><option value="115200">115200</option></select></div>
            <div><label>Target Sensor Role</label>
              <select id="ser-role">
                <option value="internal">Internal DHT22 (Inside Prototype)</option>
                <option value="external">External DHT22 (Ambient)</option>
              </select>
            </div>
          </div>
          <div style="margin-top:10px"><label>Custom Format Regex (optional, default: T=23.4,H=61.2)</label><input id="ser-regex" placeholder="Leave blank for T=...,H=..."></div>
          <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:14px">
            <button type="button" id="ser-conn" ${!serialOk ? "disabled" : ""}>Connect Arduino USB</button>
            <button type="button" class="ghost" id="ser-disc" disabled>Disconnect</button>
          </div>
          <div id="ser-status" style="margin-top:10px;font-size:13px;color:var(--muted)">Status: Ready (waiting for USB connection)</div>

          <div style="margin-top:14px">
            <strong style="font-size:13px;color:var(--green-900)">Live Serial Buffer (<span id="buf-count">0</span>)</strong>
            <div class="table-wrap" style="max-height:180px;overflow-y:auto;margin-top:6px">
              <table>
                <thead><tr><th>#</th><th>Role</th><th>Temp (°C)</th><th>RH (%)</th><th>Time</th></tr></thead>
                <tbody id="buf-rows"><tr><td colspan="5" style="color:var(--muted)">No live readings received yet.</td></tr></tbody>
              </table>
            </div>
          </div>
        </div>

        <!-- Single-Step Timepoint & Mass Entry -->
        <div class="card">
          <h3>2. Record Timepoint &amp; Mass Measurements</h3>
          <div class="form-grid">
            <div>
              <label>Experiment *</label>
              <select id="ls-exp">${exps.map((e) => `<option value="${e.id}" ${e.id === defaultExpId ? "selected" : ""}>${esc(e.name)}</option>`).join("")}</select>
            </div>
            <div>
              <label>Timepoint (hours) *</label>
              <input id="ls-hrs" type="number" min="0" step="0.5" value="24" placeholder="0, 24, 48, 72, 96, 120, 144">
            </div>
            <div><label>Internal Temp (°C)</label><input id="ls-it" type="number" step="0.1" min="-40" max="80" placeholder="e.g. 22.6"></div>
            <div><label>Internal RH (%)</label><input id="ls-ih" type="number" step="0.1" min="0" max="100" placeholder="e.g. 85.0"></div>
            <div><label>External Temp (°C)</label><input id="ls-et" type="number" step="0.1" min="-40" max="80" placeholder="e.g. 23.1"></div>
            <div><label>External RH (%)</label><input id="ls-eh" type="number" step="0.1" min="0" max="100" placeholder="e.g. 70.6"></div>
            <div><label>Control Fruit Mass (g)</label><input id="ls-cm" type="number" step="0.01" min="0" placeholder="e.g. 98.9"></div>
            <div><label>Prototype Fruit Mass (g)</label><input id="ls-pm" type="number" step="0.01" min="0" placeholder="e.g. 99.4"></div>
          </div>

          <div id="ls-calc" class="mass-calc-display" style="display:none"></div>

          <div style="margin-top:10px">
            <label>Notes / Visual Spoilage Observation</label>
            <input id="ls-notes" placeholder="e.g. Recorded via Arduino Nano; no visible mold">
          </div>
          <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:14px">
            <button type="button" class="alt" id="ls-save">&#x2714; Save Timepoint &amp; Update Charts</button>
            <a class="btn ghost" href="#results">View Results &amp; Bar Charts &rarr;</a>
          </div>
        </div>
      </div>
    `}
  `;

  if (!exps.length) return;

  const updateLiveCalc = () => {
    const cm = parseFloat(container.querySelector("#ls-cm").value);
    const pm = parseFloat(container.querySelector("#ls-pm").value);
    const box = container.querySelector("#ls-calc");
    if (Number.isNaN(cm) && Number.isNaN(pm)) {
      box.style.display = "none";
      return;
    }
    box.style.display = "block";
    const parts = [];
    if (!Number.isNaN(cm)) {
      const loss = (100.0 - cm).toFixed(2);
      parts.push(`Control Loss: <strong>${loss} g (${loss}%)</strong>`);
    }
    if (!Number.isNaN(pm)) {
      const loss = (100.0 - pm).toFixed(2);
      parts.push(`Prototype Loss: <strong>${loss} g (${loss}%)</strong>`);
    }
    box.innerHTML = parts.join(" &nbsp;|&nbsp; ");
  };

  container.querySelector("#ls-cm").oninput = updateLiveCalc;
  container.querySelector("#ls-pm").oninput = updateLiveCalc;

  const refreshBufferUI = () => {
    container.querySelector("#buf-count").textContent = liveReadings.length;
    container.querySelector("#buf-rows").innerHTML = liveReadings.length
      ? liveReadings.slice(-10).reverse().map((r, i) => `
          <tr>
            <td>${liveReadings.length - i}</td>
            <td>${esc(r.role)}</td>
            <td><strong>${r.temperature_c}</strong></td>
            <td><strong>${r.humidity_pct}</strong></td>
            <td>${fmtDate(r.recorded_at)}</td>
          </tr>
        `).join("")
      : `<tr><td colspan="5" style="color:var(--muted)">No live readings received yet.</td></tr>`;
  };

  container.querySelector("#ser-conn").onclick = async () => {
    try {
      await reader.connect({
        baudRate: container.querySelector("#ser-baud").value,
        customRegex: container.querySelector("#ser-regex").value.trim() || null,
        onReading: (r) => {
          const role = container.querySelector("#ser-role").value;
          liveReadings.push({ ...r, role });
          if (role === "internal") {
            container.querySelector("#ls-it").value = r.temperature_c;
            container.querySelector("#ls-ih").value = r.humidity_pct;
          } else {
            container.querySelector("#ls-et").value = r.temperature_c;
            container.querySelector("#ls-eh").value = r.humidity_pct;
          }
          refreshBufferUI();
        },
        onStatus: (st, msg) => {
          container.querySelector("#ser-status").textContent = `Status: ${msg}`;
          onArduinoStatus?.(st === "connected", msg);
        },
        onError: (err) => toast(err, true),
      });
      container.querySelector("#ser-conn").disabled = true;
      container.querySelector("#ser-disc").disabled = false;
    } catch (err) {
      toast(err.message, true);
    }
  };

  container.querySelector("#ser-disc").onclick = async () => {
    await reader.disconnect();
    container.querySelector("#ser-conn").disabled = false;
    container.querySelector("#ser-disc").disabled = true;
    onArduinoStatus?.(false);
  };

  container.querySelector("#ls-save").onclick = async () => {
    const eid = container.querySelector("#ls-exp").value;
    const hrs = parseFloat(container.querySelector("#ls-hrs").value);
    const nOrNull = (sel) => {
      const v = container.querySelector(sel).value;
      return v === "" ? null : parseFloat(v);
    };
    if (Number.isNaN(hrs) || hrs < 0) {
      toast("Enter a valid elapsed time (>= 0 hours).", true);
      return;
    }
    try {
      await api(`/experiments/${eid}/timepoints`, {
        method: "POST",
        body: {
          elapsed_hours: hrs,
          external_temp_c: nOrNull("#ls-et"),
          external_rh_pct: nOrNull("#ls-eh"),
          internal_temp_c: nOrNull("#ls-it"),
          internal_rh_pct: nOrNull("#ls-ih"),
          control_fruit_mass_g: nOrNull("#ls-cm"),
          prototype_fruit_mass_g: nOrNull("#ls-pm"),
          data_source: liveReadings.length ? "Arduino Nano USB + Scale" : "Manual Entry",
          notes: container.querySelector("#ls-notes").value,
        },
      });
      toast(`Timepoint ${hrs} h saved! Charts updated.`);
    } catch (err) {
      toast(err.message, true);
    }
  };
}
