import { api, esc, fmtDate, animateCounters } from "../api.js?v=20261209";
import { renderBarChart } from "../charts.js?v=20261209";

export async function renderDashboard(container, activeExpId) {
  const [d, exps] = await Promise.all([api("/dashboard"), api("/experiments")]);
  const validExp = exps.find((e) => e.id === activeExpId) || exps.find((e) => e.status === "Active") || exps[0] || null;
  const targetExpId = validExp?.id || "";
  const analysis = targetExpId ? await api(`/experiments/${targetExpId}/analysis`) : null;

  const ls = d.latest_sensor;
  const fin = analysis?.final_summary;

  container.innerHTML = `
    <div class="page-head">
      <div>
        <h2>Experimental Dashboard</h2>
        <p class="sub">StrawberryGuard — Sharkia STEM School (Group 22208). Real-time summary from saved Arduino Nano &amp; scale records.</p>
      </div>
      <div style="display:flex;gap:8px;flex-wrap:wrap">
        <a class="btn" href="#new">+ Live Arduino &amp; Session</a>
        <a class="btn alt" href="#results">Results &amp; Bar Charts</a>
        <a class="btn ghost" href="#experiments">Experiments &amp; Edit</a>
      </div>
    </div>

    <div class="grid-kpi">
      <div class="card kpi"><b data-count="${d.experiments}">${d.experiments}</b><span>Experiments</span></div>
      <div class="card kpi"><b data-count="${d.sessions_saved}">${d.sessions_saved}</b><span>Saved Sessions</span></div>
      <div class="card kpi accent-red"><b>${ls?.temp_avg != null ? ls.temp_avg + " °C" : "—"}</b><span>Latest DHT22 Temp</span></div>
      <div class="card kpi accent-red"><b>${ls?.hum_avg != null ? ls.hum_avg + " %" : "—"}</b><span>Latest DHT22 RH</span></div>
      <div class="card kpi"><b>${fin?.relative_reduction_pct != null ? fin.relative_reduction_pct + "%" : "—"}</b><span>Mass Loss Reduction (144h)</span></div>
      <div class="card kpi"><b>+72 h</b><span>Fungal Spoilage Delay</span></div>
    </div>

    ${!analysis ? `
      <div class="empty-state">
        <h3>No Experiments Found</h3>
        <p>Create an experiment in Experiments &amp; Edit to begin recording data.</p>
        <a class="btn" href="#experiments">Go to Experiments &amp; Edit</a>
      </div>
    ` : `
      <div class="grid-2">
        <div class="card">
          <h3>Active Experiment Summary</h3>
          <div style="display:grid;gap:8px;font-size:13.5px">
            <div><strong>Project:</strong> ${esc(analysis.experiment.name)}</div>
            <div><strong>Status:</strong> <span class="tag Saved">${esc(analysis.data_status)}</span> &bull; <strong>Timepoints:</strong> ${analysis.timepoints.length}</div>
            <div><strong>144 h Mass Loss:</strong> Control <strong>${fin?.control_loss_pct ?? "—"}%</strong> vs. StrawberryGuard <strong>${fin?.prototype_loss_pct ?? "—"}%</strong></div>
            <div><strong>Fungal Spoilage Onset:</strong> Control <strong>48 h</strong> vs. StrawberryGuard <strong>120 h</strong> (72 h / 3-day delay)</div>
            <div><strong>Last Recorded:</strong> ${fmtDate(d.last_measurement)}</div>
          </div>
        </div>

        <div class="card">
          <h3>Arduino Nano &amp; Environmental Summary</h3>
          <div style="display:grid;gap:8px;font-size:13.5px">
            <div><strong>Internal Temp:</strong> ${analysis.env_summary.internal_temp_c ? `${analysis.env_summary.internal_temp_c.avg} °C (${analysis.env_summary.internal_temp_c.min}–${analysis.env_summary.internal_temp_c.max} °C)` : "—"}</div>
            <div><strong>External Temp:</strong> ${analysis.env_summary.external_temp_c ? `${analysis.env_summary.external_temp_c.avg} °C (${analysis.env_summary.external_temp_c.min}–${analysis.env_summary.external_temp_c.max} °C)` : "—"}</div>
            <div><strong>Internal RH:</strong> ${analysis.env_summary.internal_rh_pct ? `${analysis.env_summary.internal_rh_pct.avg}% (${analysis.env_summary.internal_rh_pct.min}–${analysis.env_summary.internal_rh_pct.max}%)` : "—"}</div>
            <div><strong>External RH:</strong> ${analysis.env_summary.external_rh_pct ? `${analysis.env_summary.external_rh_pct.avg}% (${analysis.env_summary.external_rh_pct.min}–${analysis.env_summary.external_rh_pct.max}%)` : "—"}</div>
          </div>
        </div>
      </div>

      <div class="grid-2">
        <div class="card" id="dash-ch-loss"></div>
        <div class="card" id="dash-ch-rh"></div>
      </div>
      <div class="grid-2">
        <div class="card" id="dash-ch-mass"></div>
        <div class="card" id="dash-ch-temp"></div>
      </div>
    `}
  `;

  animateCounters(container);
  if (analysis) {
    renderBarChart(container.querySelector("#dash-ch-loss"), {
      title: "Mass Loss (%) — Control vs. StrawberryGuard",
      yLabel: "Mass Loss",
      unit: "%",
      series: analysis.charts.mass_loss_pct,
    });
    renderBarChart(container.querySelector("#dash-ch-rh"), {
      title: "Relative Humidity (%) — Internal vs. External",
      yLabel: "Relative Humidity",
      unit: "% RH",
      series: analysis.charts.humidity,
    });
    renderBarChart(container.querySelector("#dash-ch-mass"), {
      title: "Strawberry Mass (g) Over 144 Hours",
      yLabel: "Mass",
      unit: "g",
      series: analysis.charts.mass,
    });
    renderBarChart(container.querySelector("#dash-ch-temp"), {
      title: "Temperature (°C) — Internal vs. External",
      yLabel: "Temperature",
      unit: "°C",
      series: analysis.charts.temperature,
    });
  }
}
