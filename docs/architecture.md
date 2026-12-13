# Architecture

Deterministic, dependency-free static app. `src/engine.js` exports `PRESETS`, `DEFAULT_CONFIG`, `normalizeConfig`, `validatePayload`, and `buildReport`; `src/app.js` only renders state.

Validation pipeline: JSON parse → schema-class/required fields → `_id` replay → timestamp → `eventType` taxonomy → `identityMap` namespaces/primary/authenticatedState → consent value/scope → type/enum rules → unknown/tenant fields → datastream/source mapping gaps → PII leakage + DULE concept → score/verdict/readiness/evidence → normalized suggestion.

Scoring is a synthetic teaching device: critical −25, high −15, medium −8, low −3; strict mode escalates medium to high. Any critical finding fails the contract. Readiness is computed separately for Profile, AJO, and CJA because an ingested event can still be unusable downstream.

Normalization performs only mechanical fixes (trim, ISO timestamp rendering, numeric coercion, enum casing/mapping, single-primary repair, known typo rename) and records notes. It deliberately does not invent consent, identity meaning, timezone origin, or PII removal.

Reference time is fixed in config (`2026-12-13T22:00:00.000Z`) so presets and tests are deterministic. In production design, reference time, stale windows, taxonomy, namespaces, and tenant fields are org contract decisions to verify in Experience League/sandbox.
