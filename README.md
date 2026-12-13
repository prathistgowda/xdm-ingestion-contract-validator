# XDM Ingestion Contract Validator

> The payload parsed. That does not mean the profile attached, AJO triggered, consent held, or CJA counted it once.

An interactive, synthetic validator for Adobe Experience Platform (AEP) XDM ingestion contracts. Paste a synthetic payload or choose a preset, set schema class and ingestion mode, and get a contract score, pass/warn/fail verdict, field-by-field findings with JSON paths, downstream Profile/AJO/CJA impact, a normalized payload suggestion, and an evidence table.

**Live demo:** https://prathistgowda.github.io/xdm-ingestion-contract-validator/  
**Companions:** [AJO Journey Failure Simulator](https://prathistgowda.github.io/ajo-journey-failure-simulator/) · [Identity Graph Breakpoint Simulator](https://prathistgowda.github.io/identity-graph-breakpoint-simulator/)

## Contract layers this project teaches

| Layer | Question | Failure when wrong |
|---|---|---|
| Schema class | ExperienceEvent or Individual Profile? | Event fields on profile record; profile attributes copied onto events |
| Identity contract | `identityMap` namespaces, one primary, `authenticatedState` | Anonymous fragment, split profile, wrong person key |
| Time contract | ISO timestamp, timezone, future/stale, `_id` uniqueness | Journey waits shift, CJA buckets wrong, replay double-counts |
| Consent + governance | Consent value/scope, PII placement, DULE labels concept | Suppression miss, PII in URLs/free text, policy gap |
| Mapping contract | Datastream/Web SDK or source-connector field mapping, tenant fields | Typo field drops; AJO condition never matches |
| Downstream readiness | Profile-enabled assumption, AJO trigger, CJA reporting | Ingested but unusable where it matters |

## Presets

Clean ExperienceEvent · Missing identityMap · ECID only anonymous · Wrong timestamp · Type/enum drift · Consent idSpecific mismatch · PII leakage · Profile/event class mismatch · Duplicate `_id`/replay · Custom tenant field typo.

Controls: schema class, streaming/batch/datastream mode, profile-enabled assumption, identity/consent required, governance labels, strict mode, unknown-field policy, future-timestamp tolerance. The payload editor reports JSON parse errors live; never paste real customer/client payloads into a public demo.

## Run locally

```bash
npm test
npm start
```

Open <http://localhost:4173>. No dependencies; deterministic engine tested with Node's built-in runner (13 tests).

## Architecture

```text
index.html       Accessible single-page interface + payload editor
src/app.js       UI state, presets, rendering, report/JSON export
src/engine.js    Deterministic contract validator (findings, score, evidence)
src/styles.css   Responsive dark UI
tests/           Node test-runner coverage
docs/            Architecture, scenarios, learning/interview notes
```

See [docs/architecture.md](docs/architecture.md), [docs/scenarios.md](docs/scenarios.md), [docs/learning-notes.md](docs/learning-notes.md).

## Interview talking points

- Ingestion success is not downstream readiness: profile attachment, AJO qualification/consent, and CJA counting are separate contracts.
- `identityMap` design (namespace, primary, authenticated state) decides whether an event becomes person intent or device noise.
- Timestamp timezone/clock skew and `_id` replay are journey and measurement defects, not cosmetic data issues.
- Consent missing must never default to yes; `idSpecific` scope must match the activated identity or be checked across fragments.
- PII belongs in governed identity/contact fields with DULE labels — not URLs, page names, or free text.
- Tenant custom-field typos and datastream mapping gaps fail silently: the field exists in the payload and nowhere downstream.
- Evidence = schema validation + ingestion diagnostics + profile lookup + AJO test + CJA reconciliation. No single green check proves the contract.

## Limitations / boundaries

Educational synthetic model only. **Not an Adobe official validator**, not connected to AEP, no customer/client data, and no claim to reproduce Adobe schema validation, identity, consent, governance, quarantine, audience, or reporting semantics. Namespace codes, tenant namespace (`_prathistdemo`), taxonomy, stale windows, and scoring are labelled synthetic assumptions. Verify exact XDM field groups, identity namespaces/priorities, consent structure, DULE labels, datastream mapping, dataset/profile enablement, and ingestion diagnostics against current Adobe Experience League documentation for the org/version in use.

## Author

**Prathist Gowda Ashwath Narayana** — AJO/CJA/AEP Developer, Adobe Certified Expert (AJO & CJA).  
[GitHub](https://github.com/prathistgowda) · [LinkedIn](https://www.linkedin.com/in/prathist) · [Medium](https://medium.com/@prathist) · [Substack](https://prathist.substack.com/)

## License

MIT. Synthetic examples only; no client code or customer data.
