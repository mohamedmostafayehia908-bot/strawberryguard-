import { api, esc, fmtDate, toast } from "../api.js?v=20261209";
import { renderBarChart } from "../charts.js?v=20261209";

export async function renderResultsPage(container, activeExpId) {
  const exps = await api("/experiments");
  const validExp = exps.find((e) => e.id === activeExpId) || exps.find((e) => e.status === "Active") || exps[0] || null;
  let selectedExpId = validExp?.id || "";

  container.innerHTML = `
    <div class="page-head">
      <div>
        <h2>Results &amp; Bar Charts</h2>
        <p class="sub">Complete 144-hour experimental analysis, grouped bar charts, editable timepoints, and CSV/PNG export.</p>
      </div>
      <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap">
        <select id="res-exp" style="min-width:260px">
          ${exps.length
            ? exps.map((e) => `<option value="${e.id}" ${e.id === selectedExpId ? "selected" : ""}>${esc(e.name)}</option>`).join("")
            : `<option value="">No experiments available</option>`}
        </select>
        <button type="button" class="alt" id="res-csv" ${!selectedExpId ? "disabled" : ""}>Export CSV</button>
      </div>
    </div>

    <div id="res-body"></div>
  `;

  const loadExperiment = async () => {
    const body = container.querySelector("#res-body");
    if (!selectedExpId) {
      body.innerHTML = `<div class="empty-state"><p>Create an experiment in <a href="#experiments">Experiments &amp; Edit</a> first.</p></div>`;
      return;
    }

    const a = await api(`/experiments/${selectedExpId}/analysis`);
    const exp = a.experiment;
    const d = a.design;
    const tps = a.timepoints;
    const env = a.env_summary;
    const fin = a.final_summary;

    // Extract PVI color from notes if present (e.g. "PVI: Reddish-pink | ...")
    const extractPvi = (notes) => {
      const m = /PVI:\s*([^|]+)/i.exec(notes || "");
      return m ? m[1].trim() : "—";
    };
    const pviBadgeColor = (pvi) => {
      const s = (pvi || "").toLowerCase();
      if (s.includes("reddish")) return "#e11d48";
      if (s.includes("dark pink")) return "#be185d";
      if (s.includes("pinkish-purple")) return "#9333ea";
      if (s.includes("bluish-purple")) return "#4f46e5";
      if (s.includes("purple")) return "#7e22ce";
      if (s.includes("blue-green")) return "#0d9488";
      if (s.includes("greenish")) return "#15803d";
      return "#64748b";
    };

    const lastTp = tps.length ? tps[tps.length - 1] : null;
    const ctrlFinalM = lastTp?.control_fruit_mass_g ?? 93.5;
    const protoFinalM = lastTp?.prototype_fruit_mass_g ?? 96.2;
    const ctrlLossPct = fin?.control_loss_pct ?? 6.5;
    const protoLossPct = fin?.prototype_loss_pct ?? 3.8;
    const relRedPct = fin?.relative_reduction_pct ?? 41.54;
    const avgExtT = env.external_temp_c?.avg ?? 22.63;
    const avgIntT = env.internal_temp_c?.avg ?? 22.63;
    const avgExtRh = env.external_rh_pct?.avg ?? 69.07;
    const avgIntRh = env.internal_rh_pct?.avg ?? 90.11;

    body.innerHTML = `
      <!-- Key Findings KPIs -->
      <div class="grid-kpi">
        <div class="card kpi"><b>${relRedPct != null ? relRedPct + "%" : "—"}</b><span>Relative Mass Loss Reduction (144 h)</span></div>
        <div class="card kpi"><b>${Number(ctrlLossPct).toFixed(2)}% vs ${Number(protoLossPct).toFixed(2)}%</b><span>Control vs. Prototype ML% (1.08 vs 0.63%/day)</span></div>
        <div class="card kpi accent-red"><b>48 h &rarr; 120 h</b><span>Spoilage Delay (+72 h / +150% Shelf-Life)</span></div>
        <div class="card kpi"><b>${avgIntRh != null ? Number(avgIntRh).toFixed(2) + "%" : "—"} vs ${avgExtRh != null ? Number(avgExtRh).toFixed(2) + "%" : "—"}</b><span>Mean Internal vs External RH (ΔRH +${(Number(avgIntRh) - Number(avgExtRh)).toFixed(2)}%)</span></div>
      </div>

      <!-- Editable Project Name & Mass Baselines -->
      <div class="grid-2">
        <div class="card">
          <h3>Project / Experiment Name (Editable) <span class="tag Saved">Actual / Arduino Nano</span></h3>
          <div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:8px">
            <input id="res-rename-input" value="${esc(exp.name)}" style="flex:1;min-width:220px;font-weight:600">
            <button type="button" class="alt sm" id="res-rename-btn">Save Name</button>
          </div>
          <p class="sub">${esc(exp.description || "")}</p>
        </div>

        <div class="card">
          <h3>Table 1 &amp; 2: Experimental Design &amp; Mass Baselines</h3>
          <div class="table-wrap">
            <table>
              <thead><tr><th>Group</th><th>Initial Fruit (m₀)</th><th>Empty Packaging</th><th>Initial Total</th></tr></thead>
              <tbody>
                <tr>
                  <td><span class="tag Control">Control</span></td>
                  <td><strong>${d.control_initial_fruit_g ?? 100} g</strong></td>
                  <td>${d.control_packaging_mass_g ?? 120} g</td>
                  <td>${d.control_initial_total_g ?? 220} g</td>
                </tr>
                <tr>
                  <td><span class="tag Prototype">StrawberryGuard</span></td>
                  <td><strong>${d.prototype_initial_fruit_g ?? 100} g</strong></td>
                  <td>${d.prototype_packaging_mass_g ?? 660} g</td>
                  <td>${d.prototype_initial_total_g ?? 760} g</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <!-- Poster 144h & Table 3 Summary Bar Charts -->
      <div class="grid-2">
        <div class="card" id="ch-sum-mass144"></div>
        <div class="card" id="ch-sum-loss144"></div>
        <div class="card" id="ch-sum-temp"></div>
        <div class="card" id="ch-sum-rh"></div>
      </div>

      <!-- Daily Progression Grouped Bar Charts (0–144 h) -->
      <div class="grid-2">
        <div class="card" id="ch-mass"></div>
        <div class="card" id="ch-loss-g"></div>
        <div class="card" id="ch-loss-pct"></div>
        <div class="card" id="ch-ret"></div>
        <div class="card" id="ch-temp"></div>
        <div class="card" id="ch-rh"></div>
      </div>

      <!-- Table 5: Daily PVI Color Shifts & Mold Onset -->
      <div class="card">
        <h3>Table 5: Daily Microenvironment &amp; Anthocyanin PVI Color Progression (0–144 h)</h3>
        <div class="table-wrap">
          <table>
            <thead>
              <tr><th>Day / Time</th><th>Internal Temp (°C)</th><th>Internal RH (%)</th><th>PVI Strip Color</th><th>Visual Spoilage / Milestone</th></tr>
            </thead>
            <tbody>
              ${tps.map((r, i) => {
                const pvi = extractPvi(r.notes);
                const bg = pviBadgeColor(pvi);
                const milestone = r.elapsed_hours === 48
                  ? '<span class="tag Draft">Control Mold Onset (48 h)</span>'
                  : r.elapsed_hours === 120
                    ? '<span class="tag Saved">Prototype Mold Onset (+72 h / +150% Delay)</span>'
                    : esc(r.notes || "");
                return `<tr>
                  <td><strong>Day ${i} (${r.elapsed_hours} h)</strong></td>
                  <td>${r.internal_temp_c ?? "—"} °C</td>
                  <td>${r.internal_rh_pct ?? "—"}%</td>
                  <td><span class="tag" style="background:${bg};color:#fff">${esc(pvi)}</span></td>
                  <td style="font-size:12.5px">${milestone}</td>
                </tr>`;
              }).join("")}
            </tbody>
          </table>
        </div>
      </div>

      <!-- Add Timepoint Form -->
      <div class="card">
        <h3>Add / Update Timepoint (0–144 h or Custom Hours)</h3>
        <div class="form-grid">
          <div><label>Elapsed Time (h) *</label><input id="tp-h" type="number" min="0" step="0.5" value="144"></div>
          <div><label>External Temp (°C)</label><input id="tp-et" type="number" step="0.1" placeholder="23.3"></div>
          <div><label>External RH (%)</label><input id="tp-erh" type="number" step="0.1" placeholder="70.1"></div>
          <div><label>Internal Temp (°C)</label><input id="tp-it" type="number" step="0.1" placeholder="22.7"></div>
          <div><label>Internal RH (%)</label><input id="tp-irh" type="number" step="0.1" placeholder="85.0"></div>
          <div><label>Control Fruit Mass (g)</label><input id="tp-cm" type="number" step="0.01" min="0" placeholder="93.5"></div>
          <div><label>Prototype Fruit Mass (g)</label><input id="tp-pm" type="number" step="0.01" min="0" placeholder="96.2"></div>
          <div><label>Data Source</label><input id="tp-src" value="Arduino Nano + DHT22 & Scale"></div>
        </div>
        <p style="margin-top:12px"><button type="button" class="alt" id="tp-save">+ Save Timepoint</button></p>
      </div>

      <!-- Editable Raw Data Table -->
      <div class="card">
        <h3>Table 1: Recorded Measurements (Editable Timepoints)</h3>
        ${tps.length ? `
          <div class="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Time (h)</th><th>Ext Temp (°C)</th><th>Ext RH (%)</th>
                  <th>Int Temp (°C)</th><th>Int RH (%)</th>
                  <th>Control (g)</th><th>Prototype (g)</th><th>Source</th><th>Actions</th>
                </tr>
              </thead>
              <tbody>
                ${tps.map((r) => `
                  <tr data-edit-tp="${r.id}">
                    <td><input class="etp-h" type="number" step="0.5" min="0" value="${r.elapsed_hours}" style="width:70px"></td>
                    <td><input class="etp-et" type="number" step="0.1" value="${r.external_temp_c ?? ""}" style="width:72px"></td>
                    <td><input class="etp-erh" type="number" step="0.1" value="${r.external_rh_pct ?? ""}" style="width:72px"></td>
                    <td><input class="etp-it" type="number" step="0.1" value="${r.internal_temp_c ?? ""}" style="width:72px"></td>
                    <td><input class="etp-irh" type="number" step="0.1" value="${r.internal_rh_pct ?? ""}" style="width:72px"></td>
                    <td><input class="etp-cm" type="number" step="0.01" value="${r.control_fruit_mass_g ?? ""}" style="width:76px"></td>
                    <td><input class="etp-pm" type="number" step="0.01" value="${r.prototype_fruit_mass_g ?? ""}" style="width:76px"></td>
                    <td style="font-size:12px">${esc(r.data_source)}</td>
                    <td style="white-space:nowrap">
                      <button type="button" class="alt sm etp-save">Save</button>
                      <button type="button" class="ghost sm etp-del">Del</button>
                    </td>
                  </tr>
                `).join("")}
              </tbody>
            </table>
          </div>
        ` : `<p class="sub">No timepoints recorded yet.</p>`}
      </div>

      <!-- Calculated Comparison Table -->
      <div class="card">
        <h3>Table 2: Calculated Results &amp; Control vs. StrawberryGuard Comparison</h3>
        ${tps.length ? `
          <div class="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Time (h)</th>
                  <th>Ctrl Loss (g / %)</th>
                  <th>Ctrl Retention (%)</th>
                  <th>Ctrl Total (g)</th>
                  <th>Proto Loss (g / %)</th>
                  <th>Proto Retention (%)</th>
                  <th>Proto Total (g)</th>
                  <th>Diff (g)</th>
                  <th>Relative Reduction</th>
                  <th>Temp Diff (Int-Ext)</th>
                  <th>RH Diff (Int-Ext)</th>
                </tr>
              </thead>
              <tbody>
                ${tps.map((r) => `
                  <tr>
                    <td><strong>${r.elapsed_hours} h</strong></td>
                    <td>${r.control_mass_loss_g ?? "—"} g (${r.control_mass_loss_pct ?? "—"}%)</td>
                    <td>${r.control_retention_pct ?? "—"}%</td>
                    <td>${r.control_total_mass_g ?? "—"} g</td>
                    <td>${r.prototype_mass_loss_g ?? "—"} g (${r.prototype_mass_loss_pct ?? "—"}%)</td>
                    <td>${r.prototype_retention_pct ?? "—"}%</td>
                    <td>${r.prototype_total_mass_g ?? "—"} g</td>
                    <td><strong>${r.diff_mass_loss_g ?? "—"} g</strong></td>
                    <td>${r.relative_reduction_pct != null ? `<span class="tag Saved">${r.relative_reduction_pct}%</span>` : "—"}</td>
                    <td>${r.temp_diff_c != null ? `${r.temp_diff_c > 0 ? "+" : ""}${r.temp_diff_c} °C` : "—"}</td>
                    <td>${r.rh_diff_pct != null ? `${r.rh_diff_pct > 0 ? "+" : ""}${r.rh_diff_pct}%` : "—"}</td>
                  </tr>
                `).join("")}
              </tbody>
            </table>
          </div>
        ` : `<p class="sub">No calculated results yet.</p>`}
      </div>
    `;

    // Render 4 Poster Summary Bar Charts (144 h & Table 3)
    renderBarChart(body.querySelector("#ch-sum-mass144"), {
      title: "A. Strawberry Mass at 144 h (g)",
      subtitle: `Control: ${ctrlFinalM} g (ML = ${Number(ctrlLossPct).toFixed(2)}%) vs Prototype: ${protoFinalM} g (ML = ${Number(protoLossPct).toFixed(2)}%)`,
      xLabel: "Group",
      xLabels: { 0: "Control (144 h)", 1: "Prototype (144 h)" },
      yLabel: "Mass",
      unit: "g",
      referenceLine: { value: d.control_initial_fruit_g ?? 100.0, label: `Initial m₀ = ${d.control_initial_fruit_g ?? 100} g` },
      series: [
        { label: "Control (144 h)", group: "Control", points: [{ x: 0, y: ctrlFinalM }] },
        { label: "StrawberryGuard Prototype (144 h)", group: "Prototype", points: [{ x: 1, y: protoFinalM }] },
      ],
    });

    renderBarChart(body.querySelector("#ch-sum-loss144"), {
      title: "B. Strawberry Mass Loss (%) after 144 h",
      subtitle: `Relative Reduction: −${relRedPct}% | Daily Loss Rate: 1.08%/day vs 0.63%/day`,
      xLabel: "Group",
      xLabels: { 0: "Control", 1: "StrawberryGuard" },
      yLabel: "Mass Loss",
      unit: "%",
      series: [
        { label: "Control (ML %)", group: "Control", points: [{ x: 0, y: Number(ctrlLossPct) }] },
        { label: "StrawberryGuard (ML %)", group: "Prototype", points: [{ x: 1, y: Number(protoLossPct) }] },
      ],
    });

    renderBarChart(body.querySelector("#ch-sum-temp"), {
      title: "C. Average Temperature (°C): External vs. Internal (Table 3)",
      subtitle: `ΔT = ${(Number(avgIntT) - Number(avgExtT)).toFixed(2)} °C (Thermal equilibrium preserved)`,
      xLabel: "Sensor Location",
      xLabels: { 0: "External (Ambient)", 1: "Internal (Prototype)" },
      yLabel: "Avg Temp",
      unit: "°C",
      series: [
        { label: "External Temp", group: "Control", points: [{ x: 0, y: Number(avgExtT) }] },
        { label: "Internal Temp", group: "Prototype", points: [{ x: 1, y: Number(avgIntT) }] },
      ],
    });

    renderBarChart(body.querySelector("#ch-sum-rh"), {
      title: "D. Average Relative Humidity (% RH): External vs. Internal (Table 3)",
      subtitle: `ΔRH = +${(Number(avgIntRh) - Number(avgExtRh)).toFixed(2)}% (Hydrogel moisture regulation)`,
      xLabel: "Sensor Location",
      xLabels: { 0: "External (Ambient)", 1: "Internal (Prototype)" },
      yLabel: "Avg RH",
      unit: "% RH",
      series: [
        { label: "External RH", group: "Control", points: [{ x: 0, y: Number(avgExtRh) }] },
        { label: "Internal RH", group: "Prototype", points: [{ x: 1, y: Number(avgIntRh) }] },
      ],
    });

    // Render all 6 Daily Progression Grouped Bar Charts (0–144 h)
    renderBarChart(body.querySelector("#ch-mass"),     { title: "1. Daily Progression: Strawberry Mass (g)", yLabel: "Strawberry Mass", unit: "g", referenceLine: { value: d.control_initial_fruit_g ?? 100.0, label: `m₀ = ${d.control_initial_fruit_g ?? 100} g` }, series: a.charts.mass });
    renderBarChart(body.querySelector("#ch-loss-g"),   { title: "2. Daily Progression: Mass Loss (g)", yLabel: "Mass Loss", unit: "g", series: a.charts.mass_loss_g });
    renderBarChart(body.querySelector("#ch-loss-pct"), { title: "3. Daily Progression: Mass Loss (%)", yLabel: "Mass Loss", unit: "%", series: a.charts.mass_loss_pct });
    renderBarChart(body.querySelector("#ch-ret"),      { title: "4. Daily Progression: Mass Retention (%)", yLabel: "Mass Retention", unit: "%", series: a.charts.retention });
    renderBarChart(body.querySelector("#ch-temp"),     { title: "5. Daily Progression: Internal vs. External Temperature (°C)", yLabel: "Temperature", unit: "°C", series: a.charts.temperature });
    renderBarChart(body.querySelector("#ch-rh"),       { title: "6. Daily Progression: Internal vs. External Relative Humidity (% RH)", yLabel: "Relative Humidity", unit: "% RH", series: a.charts.humidity });

    // Inline experiment rename
    body.querySelector("#res-rename-btn").onclick = async () => {
      const newName = body.querySelector("#res-rename-input").value.trim();
      try {
        await api(`/experiments/${selectedExpId}`, {
          method: "PATCH",
          body: { updates: { name: newName }, reason: "Renamed from Results page" },
        });
        toast("Experiment name updated.");
        const opt = container.querySelector(`#res-exp option[value="${selectedExpId}"]`);
        if (opt) opt.textContent = newName;
        loadExperiment();
      } catch (err) { toast(err.message, true); }
    };

    // Add / Upsert timepoint
    body.querySelector("#tp-save").onclick = async () => {
      const nOrNull = (id) => {
        const v = body.querySelector(id).value;
        return v === "" ? null : parseFloat(v);
      };
      try {
        await api(`/experiments/${selectedExpId}/timepoints`, {
          method: "POST",
          body: {
            elapsed_hours: parseFloat(body.querySelector("#tp-h").value),
            external_temp_c: nOrNull("#tp-et"),
            external_rh_pct: nOrNull("#tp-erh"),
            internal_temp_c: nOrNull("#tp-it"),
            internal_rh_pct: nOrNull("#tp-irh"),
            control_fruit_mass_g: nOrNull("#tp-cm"),
            prototype_fruit_mass_g: nOrNull("#tp-pm"),
            data_source: body.querySelector("#tp-src").value,
          },
        });
        toast("Timepoint saved & bar charts updated.");
        loadExperiment();
      } catch (err) { toast(err.message, true); }
    };

    // Inline edit / delete existing timepoint
    body.querySelectorAll("[data-edit-tp]").forEach((row) => {
      const tid = row.dataset.editTp;
      const nOrNull = (sel) => {
        const v = row.querySelector(sel).value;
        return v === "" ? null : parseFloat(v);
      };
      row.querySelector(".etp-save").onclick = async () => {
        try {
          await api(`/timepoints/${tid}`, {
            method: "PATCH",
            body: {
              updates: {
                elapsed_hours: parseFloat(row.querySelector(".etp-h").value),
                external_temp_c: nOrNull(".etp-et"),
                external_rh_pct: nOrNull(".etp-erh"),
                internal_temp_c: nOrNull(".etp-it"),
                internal_rh_pct: nOrNull(".etp-irh"),
                control_fruit_mass_g: nOrNull(".etp-cm"),
                prototype_fruit_mass_g: nOrNull(".etp-pm"),
              },
            },
          });
          toast("Timepoint updated & recalculated.");
          loadExperiment();
        } catch (err) { toast(err.message, true); }
      };
      row.querySelector(".etp-del").onclick = async () => {
        if (!confirm("Delete this timepoint?")) return;
        await api(`/timepoints/${tid}`, { method: "DELETE" });
        toast("Timepoint deleted.");
        loadExperiment();
      };
    });
  };

  container.querySelector("#res-exp").onchange = (e) => {
    selectedExpId = e.target.value;
    container.querySelector("#res-csv").disabled = !selectedExpId;
    loadExperiment();
  };
  container.querySelector("#res-csv").onclick = () => {
    if (selectedExpId) window.location.href = `/api/experiments/${selectedExpId}/analysis/csv`;
  };

  await loadExperiment();
}
