/**
 * StrawberryGuard Offline Scientific Grouped Bar Chart Engine (HTML5 Canvas)
 * - Renders Grouped Bar Charts comparing Control vs StrawberryGuard Prototype
 * - Displays numeric values directly above each bar
 * - Theme-aware (light / dark) with automatic redraw on theme change
 * - Interactive hover tooltips, PNG download, and CSV export
 */

const PALETTE = ["#1b4834", "#c8313f", "#2563eb", "#d97706", "#7c3aed", "#0d9488"];

function getThemeColors() {
  const isDark = document.documentElement.dataset.theme === "dark";
  const cs = getComputedStyle(document.documentElement);
  return {
    isDark,
    bg:      cs.getPropertyValue("--surface").trim() || (isDark ? "#182619" : "#ffffff"),
    grid:    cs.getPropertyValue("--line").trim()    || (isDark ? "#253d2c" : "#e6ece4"),
    muted:   cs.getPropertyValue("--muted").trim()   || (isDark ? "#7fa88f" : "#5a6961"),
    ink:     cs.getPropertyValue("--ink").trim()     || (isDark ? "#ddeee3" : "#17211c"),
    proto:   isDark ? "#f87171" : "#c8313f",
    ctrl:    isDark ? "#4ade80" : "#1b4834",
    custom:  isDark ? "#a78bfa" : "#6c4bb6",
  };
}

function ensureTooltip() {
  let tip = document.getElementById("sg-chart-tooltip");
  if (!tip) {
    tip = document.createElement("div");
    tip.id = "sg-chart-tooltip";
    tip.className = "chart-tooltip";
    document.body.appendChild(tip);
  }
  return tip;
}

export function renderBarChart(container, {
  title,
  subtitle = "",
  yLabel,
  xLabel = "Elapsed Time (hours)",
  xLabels = null,
  unit = "",
  series = [],
  referenceLine = null,
  emptyText = "No saved measurements for this metric.",
}) {
  if (!container) return;
  container.innerHTML = "";
  const validSeries = series.filter((s) => s.points && s.points.some((p) => p.y !== null && p.y !== undefined));
  if (!validSeries.length) {
    container.innerHTML = `
      <div style="margin-bottom:8px"><strong style="font-size:14px;color:var(--green-900)">${title}</strong></div>
      <div class="empty-state" style="padding:24px">${emptyText}</div>`;
    return;
  }

  const header = document.createElement("div");
  header.style.cssText = "display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:8px";
  header.innerHTML = `<div>
      <strong style="font-size:14px;color:var(--green-900)">${title}</strong>
      ${subtitle ? `<div style="font-size:11.5px;color:var(--muted);margin-top:2px">${subtitle}</div>` : ""}
    </div>
    <div style="display:flex;gap:6px">
      <button type="button" class="ghost sm" data-dl-png>PNG</button>
      <button type="button" class="ghost sm" data-dl-csv>CSV</button>
    </div>`;
  container.appendChild(header);

  const legend = document.createElement("div");
  legend.style.cssText = "display:flex;gap:14px;flex-wrap:wrap;font-size:12px;margin-bottom:6px;color:var(--muted)";
  container.appendChild(legend);

  const box = document.createElement("div");
  box.className = "chart-box";
  const canvas = document.createElement("canvas");
  box.appendChild(canvas);
  container.appendChild(box);

  // Collect sorted unique X categories
  const xSet = new Set();
  validSeries.forEach((s) => {
    s.points.forEach((p) => {
      if (p.y !== null && p.y !== undefined) xSet.add(Number(p.x));
    });
  });
  const xCats = Array.from(xSet).sort((a, b) => a - b);
  const allYs = validSeries.flatMap((s) => s.points.filter((p) => p.y !== null && p.y !== undefined).map((p) => Number(p.y)));
  if (referenceLine && referenceLine.value !== undefined) allYs.push(Number(referenceLine.value));

  let minY = Math.min(0, ...allYs);
  let maxY = Math.max(...allYs);
  if (minY === maxY) maxY = minY + 1;
  const rangeY = maxY - minY;
  maxY = maxY + rangeY * 0.16; // headroom for value labels above bars
  if (minY < 0) minY = minY - rangeY * 0.1;

  const draw = () => {
    const tc = getThemeColors();
    const seriesColors = { Prototype: tc.proto, Control: tc.ctrl, Custom: tc.custom };

    legend.innerHTML = "";
    validSeries.forEach((s, idx) => {
      const color = s.color || seriesColors[s.group] || PALETTE[idx % PALETTE.length];
      s._color = color;
      const item = document.createElement("span");
      item.style.cssText = "display:inline-flex;align-items:center;gap:6px";
      item.innerHTML = `<span style="width:12px;height:12px;border-radius:3px;background:${color};display:inline-block"></span>${s.label}`;
      legend.appendChild(item);
    });

    const dpr = window.devicePixelRatio || 1;
    const w = Math.max(320, box.clientWidth || container.clientWidth || 540);
    const h = 280;
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    canvas.style.width = w + "px";
    canvas.style.height = h + "px";
    const ctx = canvas.getContext("2d");
    ctx.scale(dpr, dpr);

    ctx.fillStyle = tc.bg;
    ctx.fillRect(0, 0, w, h);

    const pad = { l: 56, r: 18, t: 24, b: 40 };
    const pw = w - pad.l - pad.r;
    const ph = h - pad.t - pad.b;
    const mapY = (y) => pad.t + ph - ((y - minY) / (maxY - minY)) * ph;
    const zeroY = mapY(0);

    // Horizontal gridlines
    ctx.strokeStyle = tc.grid;
    ctx.lineWidth = 1;
    ctx.font = "11px system-ui, sans-serif";
    ctx.fillStyle = tc.muted;
    for (let i = 0; i <= 4; i++) {
      const yVal = minY + (i / 4) * (maxY - minY);
      const py = mapY(yVal);
      ctx.beginPath();
      ctx.moveTo(pad.l, py);
      ctx.lineTo(w - pad.r, py);
      ctx.stroke();
      ctx.textAlign = "right";
      ctx.fillText(yVal.toFixed(1), pad.l - 7, py + 4);
    }

    // Baseline at y=0
    ctx.strokeStyle = tc.muted;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(pad.l, zeroY);
    ctx.lineTo(w - pad.r, zeroY);
    ctx.stroke();

    // Axis labels
    ctx.save();
    ctx.translate(14, pad.t + ph / 2);
    ctx.rotate(-Math.PI / 2);
    ctx.textAlign = "center";
    ctx.fillStyle = tc.ink;
    ctx.font = "600 11px system-ui, sans-serif";
    ctx.fillText(yLabel + (unit ? ` (${unit})` : ""), 0, 0);
    ctx.restore();

    ctx.textAlign = "center";
    ctx.fillStyle = tc.ink;
    ctx.fillText(xLabel, pad.l + pw / 2, h - 6);

    // Optional horizontal reference line (e.g., Initial m0 = 100.0 g)
    if (referenceLine && referenceLine.value !== undefined) {
      const refY = mapY(Number(referenceLine.value));
      ctx.save();
      ctx.setLineDash([5, 4]);
      ctx.strokeStyle = referenceLine.color || "#2563eb";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(pad.l, refY);
      ctx.lineTo(w - pad.r, refY);
      ctx.stroke();
      ctx.setLineDash([]);
      if (referenceLine.label) {
        ctx.fillStyle = referenceLine.color || "#2563eb";
        ctx.font = "700 10.5px system-ui, sans-serif";
        ctx.textAlign = "right";
        ctx.fillText(referenceLine.label, w - pad.r - 4, refY - 5);
      }
      ctx.restore();
    }

    // Draw grouped bars
    const nCats = xCats.length;
    const nSer = validSeries.length;
    const catW = pw / Math.max(1, nCats);
    const groupPad = Math.max(8, catW * 0.18);
    const availW = Math.max(12, catW - groupPad);
    const barGap = nSer > 1 ? 3 : 0;
    const barW = Math.max(6, Math.min(34, (availW - barGap * (nSer - 1)) / nSer));
    const totalGroupW = nSer * barW + (nSer - 1) * barGap;

    const hitBars = [];
    xCats.forEach((xVal, cIdx) => {
      const catCenter = pad.l + catW * (cIdx + 0.5);
      const startX = catCenter - totalGroupW / 2;

      // X tick label
      ctx.fillStyle = tc.muted;
      ctx.font = "600 11px system-ui, sans-serif";
      ctx.textAlign = "center";
      const tickText = xLabels && xLabels[xVal] !== undefined ? String(xLabels[xVal]) : `${xVal}h`;
      ctx.fillText(tickText, catCenter, h - pad.b + 16);

      validSeries.forEach((s, sIdx) => {
        const pt = s.points.find((p) => Number(p.x) === xVal && p.y !== null && p.y !== undefined);
        if (!pt) return;
        const val = Number(pt.y);
        const bx = startX + sIdx * (barW + barGap);
        const by = val >= 0 ? mapY(val) : zeroY;
        const bh = Math.max(2, Math.abs(mapY(val) - zeroY));

        // Rounded top bar
        ctx.fillStyle = s._color;
        ctx.beginPath();
        const r = Math.min(4, barW / 3, bh / 2);
        ctx.moveTo(bx, by + bh);
        ctx.lineTo(bx, by + r);
        ctx.quadraticCurveTo(bx, by, bx + r, by);
        ctx.lineTo(bx + barW - r, by);
        ctx.quadraticCurveTo(bx + barW, by, bx + barW, by + r);
        ctx.lineTo(bx + barW, by + bh);
        ctx.closePath();
        ctx.fill();

        // Numeric value above bar
        ctx.fillStyle = tc.ink;
        ctx.font = nCats > 7 || barW < 18 ? "600 9px system-ui, sans-serif" : "600 10px system-ui, sans-serif";
        ctx.textAlign = "center";
        const labelY = val >= 0 ? Math.max(pad.t - 4, by - 4) : by + bh + 11;
        ctx.fillText(Number.isInteger(val) ? String(val) : val.toFixed(1), bx + barW / 2, labelY);

        hitBars.push({
          bx, by, bw: barW, bh,
          x: xVal, y: val, label: s.label, meta: pt.meta || "",
        });
      });
    });

    canvas._hitBars = hitBars;
  };

  draw();
  requestAnimationFrame(() => {
    if (document.body.contains(box)) draw();
  });
  const ro = new ResizeObserver(() => {
    if (!document.body.contains(box)) { ro.disconnect(); return; }
    draw();
  });
  ro.observe(box);

  const mo = new MutationObserver(() => {
    if (!document.body.contains(container)) { mo.disconnect(); return; }
    draw();
  });
  mo.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });

  const tip = ensureTooltip();
  canvas.onmousemove = (e) => {
    const rect = canvas.getBoundingClientRect();
    const mx = e.clientX - rect.left;
    const my = e.clientY - rect.top;
    const hit = (canvas._hitBars || []).find(
      (b) => mx >= b.bx && mx <= b.bx + b.bw && my >= b.by && my <= b.by + b.bh
    );
    if (hit) {
      tip.style.display = "block";
      tip.style.left = e.clientX + 12 + "px";
      tip.style.top = e.clientY - 12 + "px";
      tip.innerHTML = `<b>${hit.label}</b><br>Time: ${hit.x} h<br>Value: ${hit.y} ${unit}${hit.meta ? "<br>" + hit.meta : ""}`;
    } else {
      tip.style.display = "none";
    }
  };
  canvas.onmouseleave = () => { tip.style.display = "none"; };

  header.querySelector("[data-dl-png]").onclick = () => {
    const a = document.createElement("a");
    a.href = canvas.toDataURL("image/png");
    a.download = `${title.toLowerCase().replace(/[^a-z0-9]+/g, "_")}.png`;
    a.click();
  };
  header.querySelector("[data-dl-csv]").onclick = () => {
    const lines = ["series,elapsed_hours,value,unit"];
    validSeries.forEach((s) => {
      s.points.forEach((p) => {
        if (p.y !== null && p.y !== undefined) {
          lines.push(`"${s.label.replace(/"/g, '""')}",${p.x},${p.y},"${unit}"`);
        }
      });
    });
    const blob = new Blob([lines.join("\n")], { type: "text/csv;charset=utf-8" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `${title.toLowerCase().replace(/[^a-z0-9]+/g, "_")}.csv`;
    a.click();
  };
}

// Backward-compatible alias so any remaining imports render as Grouped Bar Charts
export const renderLineChart = renderBarChart;
