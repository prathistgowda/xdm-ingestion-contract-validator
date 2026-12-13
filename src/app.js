import { PRESETS, DEFAULT_CONFIG, validatePayload } from "./engine.js";

const $ = (s) => document.querySelector(s);
const esc = (v) => String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
let activePreset = PRESETS[0];
let current = null;
let seenEventIds = [];

function readConfig() {
  const f = new FormData($("#controls"));
  return {
    schemaClass: f.get("schemaClass"), ingestionMode: f.get("ingestionMode"),
    profileEnabled: f.has("profileEnabled"), identityRequired: f.has("identityRequired"),
    consentRequired: f.has("consentRequired"), governanceLabelsApplied: f.has("governanceLabelsApplied"),
    strictMode: f.has("strictMode"), allowUnknownFields: f.has("allowUnknownFields"),
    timestampToleranceMinutes: Number(f.get("timestampToleranceMinutes")),
    referenceNow: DEFAULT_CONFIG.referenceNow, seenEventIds,
  };
}
function setConfig(cfg) {
  const merged = { ...DEFAULT_CONFIG, ...cfg };
  const form = $("#controls");
  for (const [k, v] of Object.entries(merged)) {
    const el = form.elements.namedItem(k);
    if (!el) continue;
    if (el.type === "checkbox") el.checked = Boolean(v); else el.value = v;
  }
  seenEventIds = merged.seenEventIds || [];
}
function render() {
  current = validatePayload($("#payload").value, readConfig());
  $("#score").textContent = current.score;
  $("#scoreBar").style.width = `${current.score}%`;
  $("#verdict").textContent = current.verdict;
  const parseFinding = current.findings.find((f) => f.area === "JSON");
  $("#parseStatus").textContent = parseFinding ? `JSON error: ${parseFinding.actual}` : "JSON parses. Contract findings below.";
  const m = current.metrics;
  const cards = [
    ["Ingestion outcome", current.ingestionOutcome], ["Profile", current.readiness.profile],
    ["AJO trigger", current.readiness.ajo], ["CJA reporting", current.readiness.cja],
    ["Critical / High / Medium", `${m.critical} / ${m.high} / ${m.medium}`],
    ["Primary identity", m.primaryIdentity ? `${m.primaryIdentity.namespace}` : "—"],
    ["Namespaces", m.namespaces.join(", ") || "—"],
    ["Timestamp age", m.timestampAgeMinutes === null ? "—" : `${m.timestampAgeMinutes} min`],
  ];
  $("#metrics").innerHTML = cards.map(([k, v]) => `<div class="metric"><span>${esc(k)}</span><strong class="metric-text">${esc(v)}</strong></div>`).join("");
  $("#findings").innerHTML = current.findings.length ? current.findings.map((f) => `
    <article class="finding ${esc(f.severity)}">
      <p class="area">${esc(f.area)}</p>
      <h3><span class="badge">${esc(f.severity)}</span><code>${esc(f.path)}</code> — ${esc(f.title)}</h3>
      <p><b>Expected:</b> ${esc(f.expected)}<br><b>Actual:</b> <code>${esc(f.actual)}</code><br><b>Fix:</b> ${esc(f.fix)}</p>
      <p><b>Profile:</b> ${esc(f.impact.profile)}<br><b>AJO:</b> ${esc(f.impact.ajo)}<br><b>CJA:</b> ${esc(f.impact.cja)}</p>
    </article>`).join("") : `<p class="empty">No findings. Contract satisfied under synthetic assumptions — still prove with ingestion diagnostics, profile lookup, AJO test, and CJA reconciliation.</p>`;
  $("#normalizedNotes").innerHTML = current.normalized?.notes?.length ? `<ul>${current.normalized.notes.map((n) => `<li>${esc(n)}</li>`).join("")}</ul>` : `<p class="note">No mechanical normalization suggested.</p>`;
  $("#normalized").textContent = current.normalized ? JSON.stringify(current.normalized.payload, null, 2) : "—";
  $("#evidence").innerHTML = current.evidence.map((e) => `<tr><td><b>${esc(e.method)}</b></td><td>${esc(e.proves)}</td><td>${esc(e.misses)}</td><td class="status ${esc(e.status)}">${esc(e.status)}</td></tr>`).join("");
}
function loadPreset(preset) {
  activePreset = preset;
  document.querySelectorAll("#presetButtons button").forEach((b) => b.classList.toggle("active", b.dataset.id === preset.id));
  $("#presetDescription").textContent = preset.description;
  setConfig(preset.config || {});
  $("#payload").value = JSON.stringify(preset.payload, null, 2);
  render();
}
$("#presetButtons").innerHTML = PRESETS.map((p) => `<button type="button" data-id="${esc(p.id)}">${esc(p.label)}</button>`).join("");
document.querySelectorAll("#presetButtons button").forEach((b) => b.addEventListener("click", () => loadPreset(PRESETS.find((p) => p.id === b.dataset.id))));
$("#controls").addEventListener("input", render);
$("#payload").addEventListener("input", render);
$("#formatJson").addEventListener("click", () => { try { $("#payload").value = JSON.stringify(JSON.parse($("#payload").value), null, 2); } catch {} render(); });
$("#applyNormalized").addEventListener("click", () => { if (current?.normalized) { $("#payload").value = JSON.stringify(current.normalized.payload, null, 2); seenEventIds = []; render(); } });
$("#copyReport").addEventListener("click", async () => {
  try { await navigator.clipboard.writeText(current.report); $("#copyStatus").textContent = "Evidence report copied."; }
  catch { $("#copyStatus").textContent = "Copy blocked by browser; download JSON instead."; }
});
$("#downloadJson").addEventListener("click", () => {
  const blob = new Blob([JSON.stringify({ preset: activePreset.id, result: current }, null, 2)], { type: "application/json" });
  const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = "xdm-contract-validation.json"; a.click(); URL.revokeObjectURL(a.href);
});
loadPreset(PRESETS[0]);
