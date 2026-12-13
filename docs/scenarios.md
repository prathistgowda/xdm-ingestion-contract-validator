# Scenarios

| Preset | Breakpoint | Downstream story |
|---|---|---|
| Clean ExperienceEvent | None | Profile attaches, AJO can trigger, CJA counts once |
| Missing identityMap | No identity | Event cannot become person intent; suppression/attribution fail |
| ECID only anonymous | Device identity only | Caps/suppression per device; CJA device-as-person |
| Wrong timestamp | Naive + future | Ordering, waits, and time buckets untrustworthy |
| Type/enum drift | String price, `usd`, consent `yes`, `gold-plus` | Conditions/metrics split or drop |
| Consent idSpecific mismatch | Opt-out on Email, activation on CRMID | Suppression miss despite recorded opt-out |
| PII leakage | Email/phone/card-like in page/URL | PII spreads to profile, personalization, reporting |
| Profile/event class mismatch | eventType/timestamp on profile | No event trigger/fallout row; profile pollution |
| Duplicate `_id`/replay | Seen event id | Re-entry/re-send and double-count risk |
| Tenant field typo | `journeyIntnet` via datastream | Mapping gap; AJO condition never matches |

Each preset is editable in the payload editor. Changing controls (class, mode, profile-enabled, strictness, unknown fields, tolerance) revalidates deterministically.
