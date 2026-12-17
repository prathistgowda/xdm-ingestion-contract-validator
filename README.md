![XDM Ingestion Contract Validator](assets/banner.svg)

# XDM Ingestion Contract Validator

**Project context:** Credit One Bank · Aug 2024–Nov 2026. Company named as project context only. Patterns from that project work, rebuilt here as a synthetic system — the simulator itself was not used in the project; no client data/official endorsement.

[![CI](https://github.com/prathistgowda/xdm-ingestion-contract-validator/actions/workflows/ci.yml/badge.svg)](https://github.com/prathistgowda/xdm-ingestion-contract-validator/actions/workflows/ci.yml)
[![Live Demo](https://img.shields.io/badge/Live%20Demo-Open-0ea5e9?style=flat-square)](https://prathistgowda.github.io/xdm-ingestion-contract-validator/)
[![Release](https://img.shields.io/badge/Release-v1.0.0-a78bfa?style=flat-square)](https://github.com/prathistgowda/xdm-ingestion-contract-validator/releases/tag/v1.0.0)
[![License: MIT](https://img.shields.io/badge/License-MIT-22c55e?style=flat-square)](LICENSE)
[![JavaScript](https://img.shields.io/badge/JavaScript-No%20dependencies-f7df1e?style=flat-square&logo=javascript&logoColor=111827)](package.json)
[![Synthetic](https://img.shields.io/badge/Data-Synthetic%20only-a78bfa?style=flat-square)](#limitations--boundaries)

| Live demo | Repository | Tests | Docs |
|---|---|---|---|
| [Open simulator](https://prathistgowda.github.io/xdm-ingestion-contract-validator/) | [GitHub](https://github.com/prathistgowda/xdm-ingestion-contract-validator) | 13 tests · `npm test` | [Architecture](docs/architecture.md) · [Scenarios](docs/scenarios.md) · [Learning notes](docs/learning-notes.md) |

![XDM Ingestion Contract Validator social preview](assets/social-preview.jpg)

## Demo

![XDM Ingestion Contract Validator animated demo: problem, engine checks, verdict and evidence](assets/demo.gif)

## What it proves

- Schema-class, identityMap, timestamp, eventType, and duplicate `_id` contracts
- Consent, PII placement, and DULE/governance readiness
- Type/enum drift, tenant-field typos, unknown fields, and mapping gaps
- Profile attachment, AJO trigger readiness, and CJA reporting readiness as separate outcomes
- Field-by-field fixes with JSON paths and normalized payload suggestions

> Synthetic educational model only. No Adobe org, client code, customer data, fake metrics, or claimed production execution.

> The payload parsed. That does not mean the profile attached, AJO triggered, consent held, or CJA counted it once.

An interactive, synthetic validator for Adobe Experience Platform (AEP) XDM ingestion contracts. Paste a synthetic payload or choose a preset, set schema class and ingestion mode, and get a contract score, pass/warn/fail verdict, field-by-field findings with JSON paths, downstream Profile/AJO/CJA impact, a normalized payload suggestion, and an evidence table.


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

## Companion projects

- [AJO Journey Failure Simulator](https://github.com/prathistgowda/ajo-journey-failure-simulator) · [Live demo](https://prathistgowda.github.io/ajo-journey-failure-simulator/)
- [Identity Graph Breakpoint Simulator](https://github.com/prathistgowda/identity-graph-breakpoint-simulator) · [Live demo](https://prathistgowda.github.io/identity-graph-breakpoint-simulator/)
- [Consent Propagation & Suppression Proof Engine](https://github.com/prathistgowda/consent-propagation-suppression-proof-engine) · [Live demo](https://prathistgowda.github.io/consent-propagation-suppression-proof-engine/)
- [Portfolio](https://github.com/prathistgowda/prathistgowda.github.io) · [Live site](https://prathistgowda.github.io/)
- [Project board](https://github.com/users/prathistgowda/projects/1) — flagship status + roadmap

## Author

**Prathist Gowda Ashwath Narayana** — AJO/CJA/AEP Developer, Adobe Certified Expert (AJO & CJA).  
[GitHub](https://github.com/prathistgowda) · [LinkedIn](https://www.linkedin.com/in/prathist) · [Medium](https://medium.com/@prathist) · [Substack](https://prathist.substack.com/)

## License

MIT. Synthetic examples only; no client code or customer data.


## Expert decision brief

- **Decision:** Accept, warn, or quarantine — parsing is not attaching.
- **Failure seam:** Payload parses, but identityMap, timestamp, consent, or DULE drift means profile does not attach, AJO does not trigger, or CJA double-counts.
- **Proof to demand:** Primary identity in identityMap; eventType/timestamp origin confirmed; dataset profile-enablement checked; consent + DULE labels present; duplicate _id and PII leakage scanned at JSON-path level.
- **Hold / rollback trigger:** PII leakage, duplicate _id, or missing primary identity. Quarantine the batch — never normalize away consent or identity meaning.

Synthetic, deterministic proof only — verify product behaviour against current Adobe Experience League documentation and sandbox evidence before applying to a live org.

## Resume skill mapping

XDM field groups, datasets, batch/streaming ingestion, Web SDK/datastreams, DULE/consent governance, and Query Service-style validation — the resume's ingestion and profile-attachment work, modelled synthetically.

Credit One Bank is named as project context only; no client data is published here, examples are synthetic and labelled.
