import { api, esc, fmtDate, toast, openModal, closeModal } from "../api.js?v=20261209";

export async function renderExperiments(container, onExperimentsChanged) {
  container.innerHTML = `
    <div class="page-head">
      <div>
        <h2>Experiments &amp; Edit</h2>
        <p class="sub">Manage experiments, rename your project freely, configure packaging/fruit mass baselines, and edit timepoint measurements (0–144 h).</p>
      </div>
      <button type="button" id="btn-new-exp">+ Create Experiment</button>
    </div>

    <div class="card" style="display:flex;gap:12px;flex-wrap:wrap;align-items:center">
      <input id="exp-search" placeholder="Search experiments by title or description..." style="flex:1;min-width:220px">
      <select id="exp-filter" style="width:auto;min-width:150px">
        <option value="All">All Statuses</option>
        <option value="Active">Active</option>
        <option value="Completed">Completed</option>
        <option value="Archived">Archived</option>
      </select>
    </div>

    <div id="exp-list"></div>
  `;

  const renderList = async () => {
    const q = container.querySelector("#exp-search").value.trim();
    const st = container.querySelector("#exp-filter").value;
    const filtered = await api(`/experiments?status=${encodeURIComponent(st)}&search=${encodeURIComponent(q)}`);
    const listEl = container.querySelector("#exp-list");
    if (!filtered.length) {
      listEl.innerHTML = `<div class="empty-state"><p>No matching experiments found.</p></div>`;
      return;
    }

    listEl.innerHTML = filtered.map((e) => `
      <div class="card" data-exp-card="${e.id}">
        <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:12px;flex-wrap:wrap">
          <div style="flex:1;min-width:260px">
            <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-bottom:6px">
              <input class="exp-inline-name" data-eid="${e.id}" value="${esc(e.name)}" style="font-weight:700;font-size:15px;flex:1;min-width:240px">
              <button type="button" class="alt sm" data-rename-exp="${e.id}">Save Name</button>
              <span class="tag ${e.status}">${e.status}</span>
            </div>
            <p class="sub">${esc(e.description) || "No description"} &bull; Interval: ${e.interval_hours} h</p>
            <p style="font-size:12px;color:var(--muted);margin:6px 0 0">
              Control: ${e.control_initial_fruit_g ?? 100} g fruit + ${e.control_packaging_mass_g ?? 120} g box &bull;
              Prototype: ${e.prototype_initial_fruit_g ?? 100} g fruit + ${e.prototype_packaging_mass_g ?? 560} g pkg &bull;
              Created: ${fmtDate(e.created_at)}
            </p>
          </div>
          <div style="display:flex;gap:6px;flex-wrap:wrap">
            <button type="button" class="ghost sm" data-edit-exp="${e.id}">Edit Details</button>
            <button type="button" class="ghost sm" data-dup-exp="${e.id}">Duplicate</button>
            <button type="button" class="ghost sm" data-arch-exp="${e.id}" data-status="${e.status}">${e.status === "Archived" ? "Restore" : "Archive"}</button>
            <button type="button" class="sm danger" data-del-exp="${e.id}" data-exp-name="${esc(e.name)}">Delete</button>
          </div>
        </div>

        <div style="margin-top:14px;padding-top:12px;border-top:1px solid var(--line)">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px">
            <strong style="font-size:13.5px;color:var(--green-900)">Timepoints &amp; Measurements (Editable Hours)</strong>
            <a class="btn ghost sm" href="#results">Open Full Bar Charts &rarr;</a>
          </div>
          <div id="tp-list-${e.id}" class="table-wrap"><span style="font-size:13px;color:var(--muted)">Loading timepoints...</span></div>
        </div>
      </div>
    `).join("");

    for (const e of filtered) {
      loadTimepointsTable(e.id, listEl.querySelector(`#tp-list-${e.id}`));
    }

    listEl.querySelectorAll("[data-rename-exp]").forEach((btn) => {
      btn.onclick = async () => {
        const eid = btn.dataset.renameExp;
        const input = listEl.querySelector(`.exp-inline-name[data-eid="${eid}"]`);
        try {
          await api(`/experiments/${eid}`, {
            method: "PATCH",
            body: { updates: { name: input.value.trim() }, reason: "Renamed experiment" },
          });
          toast("Project / experiment name saved.");
          renderList();
          onExperimentsChanged?.();
        } catch (err) { toast(err.message, true); }
      };
    });

    listEl.querySelectorAll("[data-edit-exp]").forEach((btn) => {
      const exp = filtered.find((x) => x.id === btn.dataset.editExp);
      btn.onclick = () => openExperimentModal(exp, () => { renderList(); onExperimentsChanged?.(); });
    });

    listEl.querySelectorAll("[data-dup-exp]").forEach((btn) => {
      btn.onclick = async () => {
        try {
          await api(`/experiments/${btn.dataset.dupExp}/duplicate`, { method: "POST" });
          toast("Experiment duplicated.");
          renderList();
          onExperimentsChanged?.();
        } catch (err) { toast(err.message, true); }
      };
    });

    listEl.querySelectorAll("[data-arch-exp]").forEach((btn) => {
      btn.onclick = async () => {
        const next = btn.dataset.status === "Archived" ? "Active" : "Archived";
        try {
          await api(`/experiments/${btn.dataset.archExp}`, {
            method: "PATCH",
            body: { updates: { status: next }, reason: `Status changed to ${next}` },
          });
          toast(`Experiment ${next.toLowerCase()}.`);
          renderList();
          onExperimentsChanged?.();
        } catch (err) { toast(err.message, true); }
      };
    });

    listEl.querySelectorAll("[data-del-exp]").forEach((btn) => {
      btn.onclick = () => openDeleteExperimentModal(
        btn.dataset.delExp,
        btn.dataset.expName,
        () => { renderList(); onExperimentsChanged?.(); }
      );
    });
  };

  container.querySelector("#btn-new-exp").onclick = () =>
    openExperimentModal(null, () => { renderList(); onExperimentsChanged?.(); });
  container.querySelector("#exp-search").oninput = renderList;
  container.querySelector("#exp-filter").onchange = renderList;

  await renderList();
}

async function loadTimepointsTable(eid, el) {
  const tps = await api(`/experiments/${eid}/timepoints`);
  if (!tps.length) {
    el.innerHTML = `<p class="sub">No timepoints recorded yet. Add readings in <a href="#new">Live Arduino &amp; Session</a> or <a href="#results">Results &amp; Bar Charts</a>.</p>`;
    return;
  }
  el.innerHTML = `
    <table>
      <thead>
        <tr>
          <th>Time (h)</th><th>Ext Temp (°C)</th><th>Ext RH (%)</th>
          <th>Int Temp (°C)</th><th>Int RH (%)</th>
          <th>Control (g)</th><th>Prototype (g)</th><th>Actions</th>
        </tr>
      </thead>
      <tbody>
        ${tps.map((tp) => `
          <tr data-tp-row="${tp.id}">
            <td><input class="tp-h" type="number" step="0.5" min="0" value="${tp.elapsed_hours}" style="width:76px"></td>
            <td><input class="tp-et" type="number" step="0.1" value="${tp.external_temp_c ?? ""}" style="width:78px"></td>
            <td><input class="tp-erh" type="number" step="0.1" value="${tp.external_rh_pct ?? ""}" style="width:78px"></td>
            <td><input class="tp-it" type="number" step="0.1" value="${tp.internal_temp_c ?? ""}" style="width:78px"></td>
            <td><input class="tp-irh" type="number" step="0.1" value="${tp.internal_rh_pct ?? ""}" style="width:78px"></td>
            <td><input class="tp-cm" type="number" step="0.01" value="${tp.control_fruit_mass_g ?? ""}" style="width:82px"></td>
            <td><input class="tp-pm" type="number" step="0.01" value="${tp.prototype_fruit_mass_g ?? ""}" style="width:82px"></td>
            <td style="white-space:nowrap">
              <button type="button" class="alt sm tp-save">Save</button>
              <button type="button" class="ghost sm tp-del">Del</button>
            </td>
          </tr>
        `).join("")}
      </tbody>
    </table>
  `;

  el.querySelectorAll("[data-tp-row]").forEach((row) => {
    const tid = row.dataset.tpRow;
    const nOrNull = (sel) => {
      const v = row.querySelector(sel).value;
      return v === "" ? null : parseFloat(v);
    };
    row.querySelector(".tp-save").onclick = async () => {
      try {
        await api(`/timepoints/${tid}`, {
          method: "PATCH",
          body: {
            updates: {
              elapsed_hours: parseFloat(row.querySelector(".tp-h").value),
              external_temp_c: nOrNull(".tp-et"),
              external_rh_pct: nOrNull(".tp-erh"),
              internal_temp_c: nOrNull(".tp-it"),
              internal_rh_pct: nOrNull(".tp-irh"),
              control_fruit_mass_g: nOrNull(".tp-cm"),
              prototype_fruit_mass_g: nOrNull(".tp-pm"),
            },
          },
        });
        toast("Timepoint updated & recalculated.");
        loadTimepointsTable(eid, el);
      } catch (err) { toast(err.message, true); }
    };
    row.querySelector(".tp-del").onclick = async () => {
      if (!confirm("Delete this timepoint?")) return;
      await api(`/timepoints/${tid}`, { method: "DELETE" });
      toast("Timepoint deleted.");
      loadTimepointsTable(eid, el);
    };
  });
}

async function openDeleteExperimentModal(eid, expName, onDone) {
  let preview;
  try {
    preview = await api(`/experiments/${eid}/delete-preview`);
  } catch (err) {
    toast(`Could not load deletion preview: ${err.message}`, true);
    return;
  }

  const card = openModal(`
    <h3 style="color:var(--red-700)">Permanently Delete Experiment</h3>
    <p style="font-size:14px;margin:0 0 12px">
      You are about to permanently delete <strong>${esc(expName)}</strong>. This cannot be undone.
    </p>
    <div class="card" style="margin-bottom:12px;background:var(--red-100);border-color:#f5c2c7">
      <div class="del-preview-item"><span>Samples</span><strong>${preview.samples_count ?? 0}</strong></div>
      <div class="del-preview-item"><span>Saved sessions</span><strong>${preview.saved_sessions_count ?? 0}</strong></div>
      <div class="del-preview-item"><span>Sensor readings</span><strong>${preview.sensor_readings_count ?? 0}</strong></div>
    </div>
    <p style="font-size:13px;margin:12px 0 6px">Type the experiment name to confirm deletion:</p>
    <input id="del-confirm-name" placeholder="${esc(expName)}" style="font-weight:600">
    <div id="del-err" style="margin-top:8px"></div>
    <div style="display:flex;gap:8px;justify-content:flex-end;margin-top:16px">
      <button type="button" class="ghost" id="del-cancel">Cancel</button>
      <button type="button" class="danger" id="del-confirm" disabled>Delete Permanently</button>
    </div>
  `);

  const nameInput = card.querySelector("#del-confirm-name");
  const confirmBtn = card.querySelector("#del-confirm");
  nameInput.oninput = () => { confirmBtn.disabled = nameInput.value.trim() !== expName; };
  card.querySelector("#del-cancel").onclick = closeModal;
  confirmBtn.onclick = async () => {
    try {
      await api(`/experiments/${eid}?force=true`, { method: "DELETE" });
      toast(`Experiment "${expName}" deleted.`);
      closeModal();
      onDone?.();
    } catch (err) {
      card.querySelector("#del-err").innerHTML = `<div class="msg err">${esc(err.message)}</div>`;
    }
  };
}

function openExperimentModal(existing, onDone) {
  const isEdit = !!existing;
  const card = openModal(`
    <h3>${isEdit ? "Edit Experiment" : "Create New Experiment"}</h3>
    <div class="form-grid">
      <div><label>Experiment / Project Title *</label><input id="m-name" value="${esc(existing?.name || "")}" placeholder="e.g. StrawberryGuard: Group 22208 Trial"></div>
      <div><label>Food Type</label><input id="m-food" value="${esc(existing?.food_type || "Fresh Strawberries")}"></div>
      <div><label>Measurement Interval (hours)</label><input id="m-int" type="number" step="0.5" min="0.5" value="${existing?.interval_hours ?? 24}"></div>
      <div><label>Control Initial Fruit (g)</label><input id="m-cf" type="number" step="0.1" min="0.1" value="${existing?.control_initial_fruit_g ?? 100.0}"></div>
      <div><label>Control Empty Box (g)</label><input id="m-cp" type="number" step="0.1" min="0" value="${existing?.control_packaging_mass_g ?? 120.0}"></div>
      <div><label>Prototype Initial Fruit (g)</label><input id="m-pf" type="number" step="0.1" min="0.1" value="${existing?.prototype_initial_fruit_g ?? 100.0}"></div>
      <div><label>Prototype Packaging Mass (g)</label><input id="m-pp" type="number" step="0.1" min="0" value="${existing?.prototype_packaging_mass_g ?? 560.0}"></div>
    </div>
    <div style="margin-top:12px"><label>Scientific Objective</label><textarea id="m-obj" rows="2">${esc(existing?.objective || "")}</textarea></div>
    <div style="margin-top:10px"><label>Description &amp; Conditions</label><textarea id="m-desc" rows="2">${esc(existing?.description || "")}</textarea></div>
    <div id="m-err"></div>
    <div style="display:flex;gap:8px;justify-content:flex-end;margin-top:16px">
      <button type="button" class="ghost" id="m-cancel">Cancel</button>
      <button type="button" id="m-save">${isEdit ? "Save Changes" : "Create Experiment"}</button>
    </div>
  `);
  card.querySelector("#m-cancel").onclick = closeModal;
  card.querySelector("#m-save").onclick = async () => {
    const payload = {
      name: card.querySelector("#m-name").value,
      experiment_type: "Real Experiment",
      food_type: card.querySelector("#m-food").value,
      interval_hours: parseFloat(card.querySelector("#m-int").value) || 24,
      control_initial_fruit_g: parseFloat(card.querySelector("#m-cf").value) || 100.0,
      control_packaging_mass_g: parseFloat(card.querySelector("#m-cp").value) || 120.0,
      prototype_initial_fruit_g: parseFloat(card.querySelector("#m-pf").value) || 100.0,
      prototype_packaging_mass_g: parseFloat(card.querySelector("#m-pp").value) || 560.0,
      objective: card.querySelector("#m-obj").value,
      description: card.querySelector("#m-desc").value,
    };
    try {
      if (isEdit) {
        await api(`/experiments/${existing.id}`, { method: "PATCH", body: { updates: payload, reason: "Updated experiment" } });
        toast("Experiment updated.");
      } else {
        await api("/experiments", { method: "POST", body: payload });
        toast("Experiment created.");
      }
      closeModal();
      onDone?.();
    } catch (err) {
      card.querySelector("#m-err").innerHTML = `<div class="msg err">${esc(err.message)}</div>`;
    }
  };
}
