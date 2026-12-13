# Learning / interview notes

## One-minute explanation
"An XDM payload has to satisfy five contracts at once: schema class, identity, time/idempotency, consent/governance, and mapping. If any one breaks, ingestion can look successful while profile, AJO, and CJA each fail differently. I validate field-by-field with JSON paths, then prove with ingestion diagnostics, profile lookup, AJO test, and CJA reconciliation."

## Deep points
- ExperienceEvent vs Individual Profile is a dataset/schema decision, not a payload formatting choice.
- ECID is device identity; known namespaces anchor person activation. Exactly-one-primary is this project's contract rule to force an explicit anchor decision.
- `authenticatedState` drift breaks anonymous-vs-known logic even when ids are present.
- Future/stale timestamps and duplicate `_id` are idempotency/ordering defects: AJO re-entry and CJA double-counting.
- Missing consent is unknown permission, never yes. `idSpecific` consent must be checked against the activated identity/fragment set.
- DULE/governance is modelled as a concept: PII placement + labels + policy before activation/export.
- Datastream/source mapping gaps and tenant-field typos are silent: payload contains the data, downstream schema does not.
- Partial ingestion/quarantine thinking: one bad field should produce a diagnosable record-level outcome, not silent downstream absence.

## Honesty boundary
Synthetic validator, not Adobe tooling. Exact XDM classes/field groups, namespace behavior, consent structure, governance labels, and diagnostics must be verified against current Experience League documentation and a sandbox.
