import test from "node:test";
import assert from "node:assert/strict";
import { PRESETS, validatePayload, normalizeConfig } from "../src/engine.js";

const preset = (id) => PRESETS.find((p) => p.id === id);
const run = (id) => { const p = preset(id); return validatePayload(structuredClone(p.payload), p.config); };
const has = (r, text) => r.findings.some((f) => `${f.path} ${f.title}`.toLowerCase().includes(text.toLowerCase()));

test("clean ExperienceEvent passes with AJO/CJA ready", () => {
  const r = run("clean-event");
  assert.equal(r.score, 100); assert.match(r.verdict, /^PASS/);
  assert.equal(r.readiness.ajo, "Ready"); assert.equal(r.readiness.cja, "Ready");
  assert.equal(r.metrics.primaryIdentity.namespace, "CRMID");
});
test("missing identityMap is critical and blocks profile/AJO", () => {
  const r = run("missing-identity");
  assert.ok(has(r, "Missing identityMap")); assert.equal(r.readiness.profile, "Not ready"); assert.match(r.verdict, /^FAIL/);
});
test("ECID-only anonymous is flagged as device fragment", () => {
  const r = run("ecid-only"); assert.ok(has(r, "ECID-only")); assert.equal(r.readiness.ajo, "Not ready");
});
test("naive future timestamp fails timezone and future checks", () => {
  const r = run("wrong-timestamp"); assert.ok(has(r, "no timezone")); assert.ok(has(r, "future")); assert.equal(r.readiness.cja, "Not ready");
});
test("type and enum drift are field-specific", () => {
  const r = run("type-enum-drift");
  assert.ok(r.findings.some((f) => f.path === "commerce.order.priceTotal"));
  assert.ok(has(r, "Currency")); assert.ok(has(r, "Consent value")); assert.ok(has(r, "Loyalty tier"));
  assert.equal(r.normalized.payload.commerce.order.priceTotal, 129.5);
  assert.equal(r.normalized.payload.commerce.order.currencyCode, "USD");
});
test("idSpecific consent mismatch is critical suppression risk", () => {
  const r = run("consent-mismatch"); assert.ok(has(r, "idSpecific")); assert.ok(r.metrics.critical >= 1); assert.equal(r.readiness.ajo, "Not ready");
});
test("PII leakage and missing governance labels are flagged", () => {
  const r = run("pii-leakage"); assert.ok(has(r, "PII leakage")); assert.ok(has(r, "governance labels"));
});
test("profile/event class mismatch is detected", () => {
  const r = run("class-mismatch"); assert.ok(has(r, "Event fields on Individual Profile"));
  assert.equal(r.normalized.payload.personalEmail.address, "maya@example.test");
});
test("duplicate _id replay is critical", () => {
  const r = run("duplicate-replay"); assert.ok(has(r, "Duplicate _id")); assert.match(r.ingestionOutcome, /Quarantine/);
});
test("tenant typo creates datastream mapping gap and normalization renames it", () => {
  const r = run("tenant-typo"); assert.ok(has(r, "journeyIntnet")); assert.ok(has(r, "Datastream"));
  assert.equal(r.normalized.payload._prathistdemo.journeyIntent, "post-purchase");
});
test("invalid JSON returns parse finding, not a crash", () => {
  const r = validatePayload("{nope", {}); assert.equal(r.score, 75); assert.ok(has(r, "not valid JSON")); assert.match(r.report, /Synthetic educational/);
});
test("deterministic output and config normalization", () => {
  const p = preset("clean-event");
  assert.deepEqual(validatePayload(p.payload, p.config), validatePayload(p.payload, p.config));
  const c = normalizeConfig({ schemaClass: "bogus", ingestionMode: "bogus", timestampToleranceMinutes: 999999 });
  assert.equal(c.schemaClass, "experience-event"); assert.equal(c.ingestionMode, "streaming"); assert.equal(c.timestampToleranceMinutes, 10080);
});
test("all presets produce evidence table and report", () => {
  for (const p of PRESETS) { const r = validatePayload(structuredClone(p.payload), p.config); assert.equal(r.evidence.length, 5, p.id); assert.ok(r.report.includes("Evidence:"), p.id); }
});
