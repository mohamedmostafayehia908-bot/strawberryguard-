import { esc } from "../api.js?v=20261209";

export async function renderInfoPage(container) {
  container.innerHTML = `
    <div class="page-head">
      <div>
        <h2>Project Info — StrawberryGuard (Group 22208)</h2>
        <p class="sub">Integrated Smart Packaging System for Postharvest Strawberry Preservation and Quality Monitoring</p>
      </div>
    </div>

    <div class="grid-2">
      <div class="card">
        <h3>Team &amp; School Affiliation</h3>
        <div style="display:grid;gap:8px;font-size:13.5px">
          <div><strong>School:</strong> Sharkia STEM School</div>
          <div><strong>Academic Level:</strong> Grade 11 &bull; Semester 1 &bull; Group 22208 (2026/2027)</div>
          <div><strong>Team Members &amp; Official Emails:</strong>
            <ul style="margin:6px 0 0;padding-inline-start:20px;line-height:1.7">
              <li><strong>Kareem Ehab Sobhy Ragab</strong> &mdash; <a href="mailto:kareem.2225037@stemsharkya.moe.edu.eg">kareem.2225037@stemsharkya.moe.edu.eg</a></li>
              <li><strong>Mohamed Mostafa Yehia Ahmed</strong> &mdash; <a href="mailto:mohamed.2225048@stemsharkya.moe.edu.eg">mohamed.2225048@stemsharkya.moe.edu.eg</a></li>
              <li><strong>Zeyad Mohammed Elsayed Elsayed</strong> &mdash; <a href="mailto:zeyad.2225023@stemsharkya.moe.edu.eg">zeyad.2225023@stemsharkya.moe.edu.eg</a></li>
            </ul>
          </div>
          <div><strong>Keywords:</strong> Strawberry Preservation &bull; Smart Packaging &bull; Anthocyanin PVI &bull; Activated Charcoal &bull; Gelatin/Starch Hydrogel</div>
        </div>
      </div>

      <div class="card">
        <h3>Key Experimental Outcomes (144-Hour Trial &mdash; Tables 2, 3 &amp; 5)</h3>
        <div style="display:grid;gap:8px;font-size:13.5px">
          <div><strong>Initial Fruit Mass (m₀):</strong> 100.0 g in both groups (total 200 g fresh strawberries)</div>
          <div><strong>144 h Mass &amp; Loss (Table 2):</strong> Control: <strong>93.5 g</strong> (&Delta;m = 6.5 g, ML = <strong>6.50%</strong>, MR = <strong>93.50%</strong>, ~1.08%/day) vs. Prototype: <strong>96.2 g</strong> (&Delta;m = 3.8 g, ML = <strong>3.80%</strong>, MR = <strong>96.20%</strong>, ~0.63%/day)</div>
          <div><strong>Relative Mass Loss Reduction:</strong> <strong>41.54%</strong> lower mass loss in StrawberryGuard</div>
          <div><strong>Mean Temp &amp; RH (Table 3):</strong> Internal Temp = <strong>22.63 &deg;C</strong> vs. External Temp = <strong>22.63 &deg;C</strong> (&Delta;T = 0.00 &deg;C) | Internal RH = <strong>90.11%</strong> vs. External RH = <strong>69.07%</strong> (&Delta;RH = +21.04%)</div>
          <div><strong>Fungal Spoilage Delay (Table 5):</strong> Visible mold at <strong>48 h</strong> (Control) vs. <strong>120 h</strong> (Prototype) &rarr; <strong>&Delta;t = 72 h / +150% shelf-life extension</strong></div>
        </div>
      </div>
    </div>

    <div class="card">
      <h3>Table 1: Materials, Exact Quantities &amp; Active Packaging Subsystems</h3>
      <div class="table-wrap">
        <table>
          <thead><tr><th>Subsystem / Material</th><th>Exact Quantity &amp; Specification</th><th>Scientific Role in Prototype</th></tr></thead>
          <tbody>
            <tr>
              <td><strong>PP5 Food-Grade Containers</strong></td>
              <td>2 &times; PP5 food-grade containers (<strong>1.7 L</strong>). Prepared smart packaging mass = <strong>660.0 g</strong> (vs. Control empty container = <strong>120.0 g</strong>)</td>
              <td>Sealed storage chamber isolating internal headspace and blocking external light</td>
            </tr>
            <tr>
              <td><strong>Fresh Strawberries</strong></td>
              <td><strong>200 g</strong> total (<strong>100.0 g</strong> Control + <strong>100.0 g</strong> StrawberryGuard Prototype)</td>
              <td>Standardized postharvest test samples (m₀ = 100.0 g per group)</td>
            </tr>
            <tr>
              <td><strong>Activated Charcoal Sachet</strong></td>
              <td><strong>2.0 g</strong> Activated charcoal</td>
              <td>Adsorbs ethylene gas and volatile off-odors to slow senescence</td>
            </tr>
            <tr>
              <td><strong>Oxygen Scavenger Sachet</strong></td>
              <td><strong>1.4 g</strong> Iron filings (Fe) + <strong>0.3 g</strong> Sodium Chloride (NaCl)</td>
              <td>Reduces headspace O₂ concentration via controlled Fe oxidation</td>
            </tr>
            <tr>
              <td><strong>Moisture-Regulating Hydrogel</strong></td>
              <td><strong>12 g</strong> Gelatin + <strong>14 g</strong> Corn starch + <strong>NaCl</strong> in <strong>120 mL</strong> distilled water</td>
              <td>Absorbs excess water vapor: container air holds only <strong>0.029 g</strong>, while hydrogel &amp; surfaces absorb the remainder of the <strong>3.8 g</strong> lost moisture</td>
            </tr>
            <tr>
              <td><strong>Anthocyanin PVI Strip &amp; Cradle</strong></td>
              <td>Red cabbage anthocyanin strip on <strong>filter paper</strong>, <strong>wax-sealed</strong>, with perforated <strong>wooden rack/cradle</strong></td>
              <td>Elevates strawberries off the hydrogel and shifts color with pH/spoilage (<em>Reddish-pink</em> &rarr; <em>Dark pink</em> &rarr; <em>Pinkish-purple</em> &rarr; <em>Purple</em> &rarr; <em>Bluish-purple</em> &rarr; <em>Blue-green</em> &rarr; <em>Greenish</em>)</td>
            </tr>
            <tr>
              <td><strong>Arduino Nano + DHT22</strong></td>
              <td>Arduino Nano + 2&times; DHT22 sensors (Internal &amp; External) + 9600 baud USB Serial</td>
              <td>Logs 24-hour temperature and relative humidity directly into StrawberryGuard</td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <div class="card">
      <h3>Scientific Equations &amp; Evaluation Formulas</h3>
      <div class="table-wrap">
        <table>
          <thead><tr><th>Metric</th><th>Formula</th><th>Poster Value (144 h)</th></tr></thead>
          <tbody>
            <tr><td><strong>Mass Loss (&Delta;m &amp; ML %)</strong></td><td><code>&Delta;m = m₀ &minus; mₜ</code> &nbsp;|&nbsp; <code>ML (%) = ((m₀ &minus; mₜ) / m₀) &times; 100</code></td><td>Control: 6.50% &bull; Prototype: 3.80%</td></tr>
            <tr><td><strong>Mass Retention (MR %)</strong></td><td><code>MR (%) = (mₜ / m₀) &times; 100 = 100 &minus; ML (%)</code></td><td>Control: 93.50% &bull; Prototype: 96.20%</td></tr>
            <tr><td><strong>Relative Mass Loss Reduction</strong></td><td><code>((ML_ctrl &minus; ML_proto) / ML_ctrl) &times; 100</code></td><td><strong>41.54%</strong></td></tr>
            <tr><td><strong>Daily Loss Rate</strong></td><td><code>ML (%) / 6 days</code></td><td>Control: ~1.08%/day &bull; Prototype: ~0.63%/day</td></tr>
            <tr><td><strong>Shelf-Life Extension (&Delta;t &amp; %)</strong></td><td><code>&Delta;t = t_proto &minus; t_ctrl</code> &nbsp;|&nbsp; <code>((t_proto &minus; t_ctrl) / t_ctrl) &times; 100</code></td><td>120 h &minus; 48 h = <strong>+72 h (+150%)</strong></td></tr>
          </tbody>
        </table>
      </div>
    </div>

    <div class="card">
      <h3>Arduino Nano + DHT22 Wiring</h3>
      <p style="font-size:13.5px;margin:0">
        Sketch: <code>arduino/strawberryguard_dht22/strawberryguard_dht22.ino</code> (<code>9600 baud</code>, serial format <code>T=23.4,H=61.2</code>).<br>
        <strong>Pinout:</strong> DHT22 VCC &rarr; 5V &bull; DHT22 GND &rarr; GND &bull; DHT22 DATA &rarr; D2 (with 10 k&Omega; pull-up resistor to 5V).
      </p>
    </div>
  `;
}

// Keep unused export stub only if referenced
export async function renderIoPage(container) {
  return renderInfoPage(container);
}
