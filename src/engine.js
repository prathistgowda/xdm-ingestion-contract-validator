// XDM Ingestion Contract Validator — deterministic synthetic engine.
// Educational model only: not an Adobe validator and not connected to AEP.

export const DEFAULT_CONFIG = {
  schemaClass: "experience-event", // experience-event | profile
  ingestionMode: "streaming", // streaming | batch | datastream
  profileEnabled: true,
  identityRequired: true,
  consentRequired: true,
  strictMode: false,
  allowUnknownFields: false,
  governanceLabelsApplied: true,
  timestampToleranceMinutes: 15,
  referenceNow: "2026-12-13T22:00:00.000Z",
  seenEventIds: [],
};

const KNOWN_EVENT_TYPES = new Set([
  "web.webpagedetails.pageviews",
  "commerce.productviews",
  "commerce.purchases",
  "commerce.checkouts",
  "application.launches",
  "directmarketing.emailopened",
  "directmarketing.emailclicked",
  "loyalty.pointsaccrued",
]);
const KNOWN_NAMESPACES = new Set(["ECID", "CRMID", "Email", "Phone", "LoyaltyID"]);
const AUTH_STATES = new Set(["ambiguous", "authenticated", "loggedOut"]);
const CONSENT_VALUES = new Set(["y", "n", "p"]);
const CURRENCIES = new Set(["USD", "EUR", "GBP", "INR", "AUD", "CAD", "JPY"]);
const LOYALTY_TIERS = new Set(["bronze", "silver", "gold", "platinum"]);
const EVENT_TOP = new Set(["_id", "timestamp", "eventType", "identityMap", "consents", "web", "commerce", "productListItems", "person", "_prathistdemo", "dataGovernance"]);
const PROFILE_TOP = new Set(["_id", "identityMap", "consents", "person", "homeAddress", "mobilePhone", "personalEmail", "_prathistdemo", "dataGovernance"]);
const TENANT_FIELDS = new Set(["loyaltyTier", "journeyIntent", "consentSource", "campaignCode"]);
const TYPE_RULES = [
  ["timestamp", "string"], ["eventType", "string"], ["_id", "string"],
  ["commerce.order.priceTotal", "number"], ["commerce.order.currencyCode", "string"],
  ["web.webPageDetails.name", "string"], ["web.webPageDetails.URL", "string"],
  ["person.name.firstName", "string"], ["person.name.lastName", "string"],
  ["personalEmail.address", "string"], ["mobilePhone.number", "string"],
  ["_prathistdemo.loyaltyTier", "string"], ["_prathistdemo.journeyIntent", "string"],
];
const EMAIL_RE = /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i;
const PHONE_RE = /(?:\+?1[\s.-]?)?(?:\(?\d{3}\)?[\s.-])\d{3}[\s.-]\d{4}\b/;
const SSN_RE = /\b\d{3}-\d{2}-\d{4}\b/;
const CARD_RE = /\b(?:\d[ -]?){13,16}\b/;

const clone = (v) => JSON.parse(JSON.stringify(v));
const isObj = (v) => v !== null && typeof v === "object" && !Array.isArray(v);
const get = (obj, path) => path.split(".").reduce((a, k) => (isObj(a) || Array.isArray(a) ? a?.[k] : undefined), obj);
const typeOf = (v) => Array.isArray(v) ? "array" : v === null ? "null" : typeof v;
function hash(str) { let h = 2166136261; for (const c of str) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return (h >>> 0).toString(16).padStart(8, "0"); }
function walk(value, path, out) {
  if (Array.isArray(value)) value.forEach((v, i) => walk(v, `${path}[${i}]`, out));
  else if (isObj(value)) Object.entries(value).forEach(([k, v]) => walk(v, path ? `${path}.${k}` : k, out));
  else out.push({ path, value });
}

export function normalizeConfig(input = {}) {
  const c = { ...DEFAULT_CONFIG, ...input };
  if (!["experience-event", "profile"].includes(c.schemaClass)) c.schemaClass = DEFAULT_CONFIG.schemaClass;
  if (!["streaming", "batch", "datastream"].includes(c.ingestionMode)) c.ingestionMode = DEFAULT_CONFIG.ingestionMode;
  for (const k of ["profileEnabled", "identityRequired", "consentRequired", "strictMode", "allowUnknownFields", "governanceLabelsApplied"]) c[k] = Boolean(c[k]);
  c.timestampToleranceMinutes = Math.max(0, Math.min(10080, Number(c.timestampToleranceMinutes) || 0));
  if (!Array.isArray(c.seenEventIds)) c.seenEventIds = [];
  if (Number.isNaN(Date.parse(c.referenceNow))) c.referenceNow = DEFAULT_CONFIG.referenceNow;
  return c;
}

function cleanEvent() {
  return {
    _id: "evt-20261213-0001",
    timestamp: "2026-12-13T21:58:00.000Z",
    eventType: "commerce.purchases",
    identityMap: {
      ECID: [{ id: "ecid-maya-browser-01", primary: false, authenticatedState: "ambiguous" }],
      CRMID: [{ id: "crm-maya-1001", primary: true, authenticatedState: "authenticated" }],
    },
    consents: { marketing: { email: { val: "y" } } },
    web: { webPageDetails: { name: "checkout-confirmation", URL: "https://example.test/checkout/confirmation" } },
    commerce: { order: { priceTotal: 129.5, currencyCode: "USD", purchaseID: "order-synthetic-9001" } },
    productListItems: [{ SKU: "synthetic-shoe-001", quantity: 1, priceTotal: 129.5 }],
    _prathistdemo: { loyaltyTier: "gold", journeyIntent: "post-purchase", consentSource: "web-preference-center" },
  };
}
const variant = (fn) => { const p = cleanEvent(); fn(p); return p; };

export const PRESETS = [
  { id: "clean-event", label: "Clean ExperienceEvent", description: "Known identity, consent, timestamp, commerce types, and tenant fields all satisfy the synthetic contract.", config: {}, payload: cleanEvent() },
  { id: "missing-identity", label: "Missing identityMap", description: "A purchase event with no identity cannot attach to a profile, qualify a person journey, or reconcile in CJA.", config: {}, payload: variant((p) => delete p.identityMap) },
  { id: "ecid-only", label: "ECID only anonymous", description: "Device identity only: useful anonymous intent, weak person activation and suppression.", config: {}, payload: variant((p) => { p.identityMap = { ECID: [{ id: "ecid-maya-browser-01", primary: true, authenticatedState: "ambiguous" }] }; }) },
  { id: "wrong-timestamp", label: "Wrong timestamp", description: "Naive local timestamp in the future: ordering, journey waits, and CJA time buckets become untrustworthy.", config: {}, payload: variant((p) => { p.timestamp = "2026-12-14 09:30:00"; }) },
  { id: "type-enum-drift", label: "Type / enum drift", description: "Price as string, lowercase currency, consent 'yes', and an unknown loyalty tier.", config: {}, payload: variant((p) => { p.commerce.order.priceTotal = "129.50"; p.commerce.order.currencyCode = "usd"; p.consents.marketing.email.val = "yes"; p._prathistdemo.loyaltyTier = "gold-plus"; }) },
  { id: "consent-mismatch", label: "Consent idSpecific mismatch", description: "Opt-out is tied to an email identity while the primary activated identity is CRMID.", config: {}, payload: variant((p) => { p.consents = { marketing: { email: { val: "n", idSpecific: { namespace: "Email", id: "maya@example.test" } } } }; }) },
  { id: "pii-leakage", label: "PII leakage", description: "Email, phone, and card-like data appear in free-text/page fields instead of governed identity/contact fields.", config: { governanceLabelsApplied: false }, payload: variant((p) => { p.web.webPageDetails.name = "checkout maya@example.test 469-612-3123"; p.web.webPageDetails.URL = "https://example.test/checkout?card=4111-1111-1111-1111"; }) },
  { id: "class-mismatch", label: "Profile/event class mismatch", description: "An Individual Profile payload carrying eventType/timestamp, validated as profile class.", config: { schemaClass: "profile", ingestionMode: "batch" }, payload: { _id: "profile-maya-1001", timestamp: "2026-12-13T21:58:00.000Z", eventType: "commerce.purchases", identityMap: { CRMID: [{ id: "crm-maya-1001", primary: true, authenticatedState: "authenticated" }] }, consents: { marketing: { email: { val: "y" } } }, person: { name: { firstName: "Maya", lastName: "Synthetic" } }, personalEmail: { address: "Maya@Example.test" }, _prathistdemo: { loyaltyTier: "gold" } } },
  { id: "duplicate-replay", label: "Duplicate _id / replay", description: "Same event _id already seen: replay can double-count purchases and re-trigger journeys without idempotency.", config: { seenEventIds: ["evt-20261213-0001"] }, payload: cleanEvent() },
  { id: "tenant-typo", label: "Custom tenant field typo", description: "journeyIntnet instead of journeyIntent: data lands unknown/unmapped and AJO conditions never see it.", config: { ingestionMode: "datastream" }, payload: variant((p) => { p._prathistdemo = { loyaltyTier: "gold", journeyIntnet: "post-purchase" }; }) },
];

export function validatePayload(input, rawConfig = {}) {
  const config = normalizeConfig(rawConfig);
  const findings = [];
  const add = (severity, area, path, title, expected, actual, fix, impact) => {
    let sev = severity;
    if (config.strictMode && sev === "medium") sev = "high";
    findings.push({ severity: sev, area, path, title, expected, actual: actual === undefined ? "(missing)" : String(actual), fix, impact: { profile: impact?.profile || "—", ajo: impact?.ajo || "—", cja: impact?.cja || "—" } });
  };
  let payload = input;
  if (typeof input === "string") {
    try { payload = JSON.parse(input); }
    catch (e) {
      add("critical", "JSON", "$", "Payload is not valid JSON", "Parseable JSON object", e.message, "Fix JSON syntax; validate in the source/datastream mapping before sending.", { profile: "Nothing ingests.", ajo: "No trigger.", cja: "No event." });
      return finish(payload, config, findings, null);
    }
  }
  if (!isObj(payload)) {
    add("critical", "JSON", "$", "Payload must be a JSON object", "Object", typeOf(payload), "Send one XDM object per synthetic record.", { profile: "Nothing ingests.", ajo: "No trigger.", cja: "No event." });
    return finish(payload, config, findings, null);
  }

  const isEvent = config.schemaClass === "experience-event";
  const knownTop = isEvent ? EVENT_TOP : PROFILE_TOP;
  // Class + required fields
  if (isEvent) {
    for (const f of ["_id", "timestamp", "eventType"]) if (payload[f] === undefined || payload[f] === "") add("critical", "Schema class", f, `ExperienceEvent requires ${f}`, "Non-empty value", payload[f], `Populate ${f} in the source contract.`, { profile: "Event may quarantine.", ajo: "Journey trigger unreliable.", cja: "Event cannot be bucketed/counted cleanly." });
    if (payload.person || payload.personalEmail || payload.mobilePhone) add("medium", "Schema class", "person/personalEmail/mobilePhone", "Profile attributes on an event payload", "Event fields; profile attributes in Individual Profile dataset", "Profile fields present", "Split event vs profile datasets or confirm the field group is intended on the event schema.", { profile: "Attribute freshness/merge confusion.", ajo: "Conditions may read stale event copies.", cja: "Dimensions may fragment." });
  } else {
    if (payload.eventType !== undefined || payload.timestamp !== undefined) add("high", "Schema class", "eventType/timestamp", "Event fields on Individual Profile payload", "Profile attributes only; events in ExperienceEvent dataset", `eventType=${payload.eventType}, timestamp=${payload.timestamp}`, "Move event data to an ExperienceEvent schema/dataset; keep profile record attribute-focused.", { profile: "Profile record polluted; merge confusion.", ajo: "No event trigger from profile record.", cja: "No event row for fallout." });
    if (!payload.person && !payload.personalEmail && !payload.mobilePhone && !payload._prathistdemo) add("medium", "Schema class", "$", "Profile payload has no profile attributes", "At least one governed profile attribute/field group", "Identity/consent only", "Confirm this is not an event accidentally routed to a profile dataset.", { profile: "Empty profile fragment.", ajo: "Audience attributes missing.", cja: "Person dimensions missing." });
  }
  if (!config.profileEnabled) add("high", "Dataset", "$dataset.profileEnabled", "Dataset is not profile-enabled (assumption)", "Profile-enabled for profile/AJO use", "false", "Enable for profile only after identity/consent contract passes; otherwise label analytics-only.", { profile: "No Real-Time Customer Profile update.", ajo: "Audience/journey qualification misses.", cja: "May still report if event dataset is connected." });

  // _id duplicate
  if (payload._id && config.seenEventIds.includes(payload._id)) add("critical", "Idempotency", "_id", "Duplicate _id / replay detected", "Globally unique _id per event", payload._id, "Generate a new UUID per event; make downstream custom actions idempotent; dedupe replays.", { profile: "Duplicate event fragments.", ajo: "Journey may re-enter/re-send.", cja: "Purchase/event double-count." });

  // Timestamp
  let tsAgeMinutes = null;
  if (isEvent && payload.timestamp) {
    const ts = String(payload.timestamp);
    const hasTz = /(Z|[+-]\d{2}:?\d{2})$/i.test(ts.trim());
    const parsed = Date.parse(ts.replace(" ", "T") + (hasTz ? "" : "Z"));
    if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.test(ts)) add("high", "Timestamp", "timestamp", "Timestamp is not ISO-8601-like", "2026-12-13T21:58:00.000Z", ts, "Emit ISO-8601 UTC with timezone at source; never local naive time.", { profile: "Event ordering unreliable.", ajo: "Waits/qualification windows shift.", cja: "Time buckets wrong." });
    if (!hasTz) add("high", "Timestamp", "timestamp", "Timestamp has no timezone", "UTC Z or explicit offset", ts, "Append timezone from the originating system; convert to UTC before ingestion.", { profile: "Merge/order ambiguity.", ajo: "Send timing can shift hours.", cja: "Day/hour reporting shifts." });
    if (Number.isNaN(parsed)) add("critical", "Timestamp", "timestamp", "Timestamp cannot be parsed", "Parseable ISO-8601", ts, "Fix source clock/format; quarantine until valid.", { profile: "Event may quarantine.", ajo: "No reliable trigger.", cja: "Excluded/mis-bucketed." });
    else {
      tsAgeMinutes = Math.round((Date.parse(config.referenceNow) - parsed) / 60000);
      if (tsAgeMinutes < -config.timestampToleranceMinutes) add("high", "Timestamp", "timestamp", "Timestamp is in the future beyond tolerance", `≤ ${config.timestampToleranceMinutes} min ahead of reference`, `${-tsAgeMinutes} min ahead`, "Fix device/source clock skew; hold or clamp only with an explicit contract rule.", { profile: "Future event wins ordering.", ajo: "Journey may wait/qualify incorrectly.", cja: "Future-dated reporting." });
      const staleLimit = config.ingestionMode === "batch" ? 60 * 24 * 30 : 60 * 24;
      if (tsAgeMinutes > staleLimit) add(config.ingestionMode === "batch" ? "medium" : "high", "Timestamp", "timestamp", "Timestamp is stale for ingestion mode", config.ingestionMode === "batch" ? "Within synthetic 30-day batch window" : "Within synthetic 24-hour streaming window", `${Math.round(tsAgeMinutes / 60)} hours old`, "Replay with original timestamp only for backfill; label late data and reconcile CJA.", { profile: "Late fragment/merge surprise.", ajo: "Trigger too late to act.", cja: "Restated historical buckets." });
    }
  }

  // eventType
  if (isEvent && payload.eventType) {
    const et = String(payload.eventType);
    if (!/^[a-z][a-z0-9]*(\.[a-z][a-z0-9]*)+$/.test(et)) add("medium", "eventType", "eventType", "eventType naming is not canonical", "lowercase dot-separated, e.g. commerce.purchases", et, "Standardize eventType taxonomy across Web SDK, mobile, and source connectors.", { profile: "—", ajo: "Event conditions miss variants.", cja: "Metrics split across eventTypes." });
    else if (!KNOWN_EVENT_TYPES.has(et)) add("medium", "eventType", "eventType", "eventType is not in the synthetic taxonomy", [...KNOWN_EVENT_TYPES].join(", "), et, "Add to taxonomy deliberately or map to an existing eventType in datastream/source mapping.", { profile: "—", ajo: "Journey event not recognized.", cja: "Unmapped event in data view." });
  }

  // Identity
  const identityMap = payload.identityMap;
  let namespaces = [], primary = null;
  if (!isObj(identityMap) || Object.keys(identityMap).length === 0) {
    if (config.identityRequired) add("critical", "Identity", "identityMap", "Missing identityMap", "At least one namespace with id/primary/authenticatedState", identityMap, "Map ECID plus a known namespace (CRMID/Email/Phone/LoyaltyID) when authenticated.", { profile: "Cannot attach to a person profile.", ajo: "No person qualification/suppression.", cja: "Anonymous/unattributed event." });
  } else {
    namespaces = Object.keys(identityMap);
    let primaryCount = 0;
    for (const [ns, arr] of Object.entries(identityMap)) {
      if (!KNOWN_NAMESPACES.has(ns)) add("high", "Identity", `identityMap.${ns}`, "Unknown identity namespace", [...KNOWN_NAMESPACES].join(", "), ns, "Use an approved namespace code; custom namespaces need governance and priority design.", { profile: "Fragment may not link.", ajo: "Audience identity mismatch.", cja: "Person key mismatch." });
      if (!Array.isArray(arr) || arr.length === 0) { add("high", "Identity", `identityMap.${ns}`, "Namespace value must be a non-empty array", "[{id, primary, authenticatedState}]", typeOf(arr), "Emit identityMap as namespace → array of identity objects.", { profile: "Identity ignored.", ajo: "Qualification miss.", cja: "Attribution miss." }); continue; }
      arr.forEach((item, i) => {
        const path = `identityMap.${ns}[${i}]`;
        if (!isObj(item) || !item.id || typeof item.id !== "string") add("critical", "Identity", `${path}.id`, "Identity id missing/not a string", "Non-empty string id", item?.id, "Populate canonical identity value; hash/normalize consistently.", { profile: "No link.", ajo: "No qualification.", cja: "No person attribution." });
        if (item?.primary === true) { primaryCount++; primary = { namespace: ns, id: item.id }; }
        if (item?.authenticatedState !== undefined && !AUTH_STATES.has(item.authenticatedState)) add("medium", "Identity", `${path}.authenticatedState`, "authenticatedState enum drift", [...AUTH_STATES].join(" | "), item.authenticatedState, "Map source auth state to the contract enum.", { profile: "Anonymous/known handling ambiguous.", ajo: "Entry/exit logic risk.", cja: "Known vs anonymous split wrong." });
        if (ns === "Email" && item?.id && item.id !== item.id.trim().toLowerCase()) add("medium", "Identity", `${path}.id`, "Email identity not normalized", "trim + lowercase before use/hash", item.id, "Canonicalize email before hashing/identity use across every source.", { profile: "Split profile.", ajo: "Duplicate qualification.", cja: "Person inflation." });
      });
    }
    if (primaryCount !== 1) add("high", "Identity", "identityMap.*.primary", "Exactly one primary identity is required by this contract", "1 primary", `${primaryCount} primary`, "Mark the person-anchor namespace primary; device ECID usually secondary when known identity exists.", { profile: "Primary profile identity ambiguous.", ajo: "Audience identity ambiguity.", cja: "Person key ambiguity." });
    if (namespaces.length === 1 && namespaces[0] === "ECID") add("high", "Identity", "identityMap.ECID", "ECID-only anonymous identity", "ECID + known namespace after authentication", "ECID only", "Link ECID to CRMID/Email/Phone/LoyaltyID on login; keep anonymous intent labelled anonymous.", { profile: "Device fragment, not person.", ajo: "Suppression/caps per device.", cja: "Device counted as person." });
    if (primary?.namespace === "ECID" && namespaces.length > 1) add("medium", "Identity", "identityMap.ECID.primary", "ECID is primary despite known identity present", "Known namespace primary", "ECID primary", "Prefer CRMID/loyalty as person anchor when present.", { profile: "Device-centric profile.", ajo: "Person journeys fragment.", cja: "Person inflation." });
  }

  // Consent
  const consentVal = get(payload, "consents.marketing.email.val");
  const idSpecific = get(payload, "consents.marketing.email.idSpecific");
  if (config.consentRequired && consentVal === undefined) add("high", "Consent", "consents.marketing.email.val", "Marketing email consent missing", "y | n | p (synthetic contract)", consentVal, "Capture consent with source/timestamp; never default missing consent to yes.", { profile: "Permission unknown.", ajo: "Pre-send gate must hold/suppress.", cja: "Suppression proof gap." });
  if (consentVal !== undefined && !CONSENT_VALUES.has(consentVal)) add("high", "Consent", "consents.marketing.email.val", "Consent value enum drift", "y | n | p", consentVal, "Map yes/no/true/false at source to the consent contract.", { profile: "Consent may be ignored.", ajo: "Gate may fail open/closed unpredictably.", cja: "Consent reporting split." });
  if (consentVal === "n") add("medium", "Consent", "consents.marketing.email.val", "Consent is opt-out", "AJO gate honors n before send", "n", "Ensure pre-send consent gate after waits/branches; prove suppression in CJA.", { profile: "Opt-out must win merge.", ajo: "Must suppress email.", cja: "Expect suppression, no send." });
  if (idSpecific && primary && idSpecific.namespace && idSpecific.namespace !== primary.namespace) add("critical", "Consent", "consents.marketing.email.idSpecific.namespace", "idSpecific consent identity does not match primary activated identity", primary.namespace, idSpecific.namespace, "Check consent for the exact activated identity or use profile-scope consent with an all-fragment gate.", { profile: "Opt-out on wrong fragment.", ajo: "Suppression miss / unlawful send risk.", cja: "Send appears despite opt-out." });

  // Types + enums
  for (const [path, expected] of TYPE_RULES) {
    const v = get(payload, path);
    if (v !== undefined && typeOf(v) !== expected) add("high", "Data type", path, "Field type mismatch", expected, `${typeOf(v)}: ${JSON.stringify(v)}`, `Emit ${expected} at source; do not rely on downstream coercion.`, { profile: "Field may quarantine/drop.", ajo: "Condition comparison fails.", cja: "Metric/dimension excluded or split." });
  }
  const currency = get(payload, "commerce.order.currencyCode");
  if (currency !== undefined && !CURRENCIES.has(currency)) add("medium", "Enum", "commerce.order.currencyCode", "Currency code enum drift", [...CURRENCIES].join(", "), currency, "Emit uppercase ISO currency code.", { profile: "—", ajo: "Offer/price logic risk.", cja: "Revenue currency split." });
  const tier = get(payload, "_prathistdemo.loyaltyTier");
  if (tier !== undefined && !LOYALTY_TIERS.has(tier)) add("medium", "Enum", "_prathistdemo.loyaltyTier", "Loyalty tier enum drift", [...LOYALTY_TIERS].join(", "), tier, "Map source tiers to the governed enum before ingestion.", { profile: "Tier attribute unusable.", ajo: "Tier conditions miss.", cja: "Tier dimension fragments." });
  if (Array.isArray(payload.productListItems)) payload.productListItems.forEach((item, i) => {
    if (!item?.SKU) add("medium", "Commerce", `productListItems[${i}].SKU`, "Product SKU missing", "Stable SKU string", item?.SKU, "Populate SKU from commerce source.", { profile: "—", ajo: "Product conditions miss.", cja: "Product reporting incomplete." });
    if (item?.quantity !== undefined && typeof item.quantity !== "number") add("high", "Data type", `productListItems[${i}].quantity`, "Quantity type mismatch", "number", typeOf(item.quantity), "Emit numeric quantity.", { profile: "—", ajo: "Basket logic risk.", cja: "Units metric wrong." });
  });

  // Unknown / tenant fields
  for (const key of Object.keys(payload)) {
    if (!knownTop.has(key) && !config.allowUnknownFields) add("medium", "Unknown field", key, "Unknown top-level field", [...knownTop].join(", "), key, "Add to schema/field group deliberately or remove/map in datastream/source connector.", { profile: "Field may drop/quarantine.", ajo: "Condition cannot use it.", cja: "Dimension unavailable." });
  }
  if (isObj(payload._prathistdemo)) for (const key of Object.keys(payload._prathistdemo)) {
    if (!TENANT_FIELDS.has(key)) add("high", "Tenant field", `_prathistdemo.${key}`, "Unknown tenant custom field (possible typo)", [...TENANT_FIELDS].join(", "), key, "Fix field name or extend the tenant field group + mapping together.", { profile: "Custom attribute missing.", ajo: "Journey condition never matches.", cja: "Custom dimension empty." });
  }
  if (config.ingestionMode === "datastream" && findings.some((f) => f.area === "Unknown field" || f.area === "Tenant field")) add("high", "Datastream mapping", "$datastream", "Datastream/Web SDK mapping gap", "Every sent field mapped to XDM path", "Unmapped/unknown field present", "Update datastream data prep/mapping and retest with Assurance-style payload inspection (synthetic advice).", { profile: "Mapped profile fields missing.", ajo: "Trigger attributes missing.", cja: "Reporting fields missing." });
  if (config.ingestionMode === "batch" && isEvent && consentVal === undefined && config.consentRequired) add("medium", "Source connector", "consents", "Batch source mapping omits consent", "Consent mapped in source connector", "missing", "Fix source connector mapping; backfill consent with provenance, not defaults.", { profile: "Permission unknown.", ajo: "Gate holds.", cja: "Suppression proof gap." });

  // PII leakage + governance
  const leaves = []; walk(payload, "", leaves);
  let piiFound = false;
  for (const { path, value } of leaves) {
    if (typeof value !== "string") continue;
    const governedPath = /^(identityMap|personalEmail|mobilePhone|person\.name)/.test(path);
    const hits = [];
    if (EMAIL_RE.test(value)) hits.push("email");
    if (PHONE_RE.test(value)) hits.push("phone");
    if (SSN_RE.test(value)) hits.push("SSN-like");
    if (CARD_RE.test(value.replace(/\D/g, "")) && /\d{4}[- ]\d{4}/.test(value)) hits.push("card-like");
    if (hits.length && !governedPath) {
      piiFound = true;
      add("critical", "PII / governance", path, `PII leakage in non-governed field (${hits.join(", ")})`, "PII only in governed identity/contact fields", value.slice(0, 80), "Strip PII from URLs/free text at edge/source; route contact data to governed fields with DULE labels.", { profile: "Sensitive data spreads to profile/event copies.", ajo: "Personalization may expose PII.", cja: "PII in reporting dimensions." });
    }
  }
  const hasContactPii = Boolean(payload.personalEmail || payload.mobilePhone || namespaces.includes("Email") || namespaces.includes("Phone") || piiFound);
  if (hasContactPii && !config.governanceLabelsApplied) add("high", "DULE / governance", "$governance.labels", "PII present without governance labels (concept)", "DULE/data-governance labels applied to PII fields/dataset", "labels not applied", "Apply data governance labels and policy checks before activation/export.", { profile: "Policy enforcement gap.", ajo: "Activation may violate policy.", cja: "Sensitive dimension exposure." });

  return finish(payload, config, findings, { namespaces, primary, tsAgeMinutes });
}

function normalizedSuggestion(payload, config) {
  if (!isObj(payload)) return null;
  const p = clone(payload);
  const notes = [];
  const trimWalk = (v) => { if (Array.isArray(v)) v.forEach(trimWalk); else if (isObj(v)) Object.entries(v).forEach(([k, val]) => { if (typeof val === "string") v[k] = val.trim(); else trimWalk(val); }); };
  trimWalk(p);
  if (!p._id) { p._id = `generated-${hash(JSON.stringify(p))}`; notes.push("Generated deterministic placeholder _id — replace with source UUID."); }
  if (config.seenEventIds.includes(p._id)) { p._id = `${p._id}-replay-${hash(JSON.stringify(p))}`; notes.push("Changed duplicate _id placeholder — source must mint a fresh UUID."); }
  if (typeof p.timestamp === "string") {
    const hasTz = /(Z|[+-]\d{2}:?\d{2})$/i.test(p.timestamp);
    const parsed = Date.parse(p.timestamp.replace(" ", "T") + (hasTz ? "" : "Z"));
    if (!Number.isNaN(parsed)) { const iso = new Date(parsed).toISOString(); if (iso !== p.timestamp) { p.timestamp = iso; notes.push("Normalized timestamp to ISO UTC (verify source timezone first)."); } }
  }
  if (typeof p.eventType === "string") p.eventType = p.eventType.trim().toLowerCase().replace(/\s+/g, "");
  const price = get(p, "commerce.order.priceTotal");
  if (typeof price === "string" && !Number.isNaN(Number(price))) { p.commerce.order.priceTotal = Number(price); notes.push("Coerced priceTotal string to number."); }
  const cur = get(p, "commerce.order.currencyCode");
  if (typeof cur === "string") p.commerce.order.currencyCode = cur.toUpperCase();
  const consent = get(p, "consents.marketing.email.val");
  if (typeof consent === "string" && ["yes", "true"].includes(consent.toLowerCase())) { p.consents.marketing.email.val = "y"; notes.push("Mapped consent yes→y (only if source meaning is certain)."); }
  if (typeof consent === "string" && ["no", "false"].includes(consent.toLowerCase())) { p.consents.marketing.email.val = "n"; notes.push("Mapped consent no→n."); }
  if (get(p, "personalEmail.address")) p.personalEmail.address = String(p.personalEmail.address).toLowerCase();
  if (isObj(p.identityMap)) {
    let primaries = [];
    for (const [ns, arr] of Object.entries(p.identityMap)) if (Array.isArray(arr)) arr.forEach((i) => { if (i?.primary) primaries.push(i); if (ns === "Email" && i?.id) i.id = String(i.id).trim().toLowerCase(); });
    if (primaries.length !== 1) {
      const preferred = ["CRMID", "LoyaltyID", "Email", "Phone", "ECID"].find((ns) => Array.isArray(p.identityMap[ns]) && p.identityMap[ns][0]);
      for (const arr of Object.values(p.identityMap)) if (Array.isArray(arr)) arr.forEach((i) => { if (isObj(i)) i.primary = false; });
      if (preferred) { p.identityMap[preferred][0].primary = true; notes.push(`Set ${preferred} as the single primary identity.`); }
    }
  }
  if (isObj(p._prathistdemo) && p._prathistdemo.journeyIntnet && !p._prathistdemo.journeyIntent) { p._prathistdemo.journeyIntent = p._prathistdemo.journeyIntnet; delete p._prathistdemo.journeyIntnet; notes.push("Renamed journeyIntnet→journeyIntent (confirm typo)."); }
  return { payload: p, notes };
}

function finish(payload, config, findings, meta) {
  const order = { critical: 0, high: 1, medium: 2, low: 3 };
  findings.sort((a, b) => order[a.severity] - order[b.severity] || a.path.localeCompare(b.path));
  const deduction = findings.reduce((s, f) => s + ({ critical: 25, high: 15, medium: 8, low: 3 }[f.severity] || 0), 0);
  const score = Math.max(0, 100 - deduction);
  const hasCritical = findings.some((f) => f.severity === "critical");
  const verdict = hasCritical || score < 70 ? "FAIL — do not ingest" : score < 90 || findings.some((f) => f.severity === "high") ? "WARN — fix before production" : "PASS — contract satisfied";
  const areaBad = (...areas) => findings.some((f) => areas.includes(f.area) && ["critical", "high"].includes(f.severity));
  const readiness = {
    profile: !config.profileEnabled || areaBad("Identity", "Schema class", "Dataset") ? "Not ready" : findings.length ? "Ready with warnings" : "Ready",
    ajo: areaBad("Identity", "Consent", "Timestamp", "eventType", "Idempotency") || !config.profileEnabled ? "Not ready" : findings.length ? "Ready with warnings" : "Ready",
    cja: areaBad("Timestamp", "eventType", "Data type", "Identity") ? "Not ready" : findings.length ? "Ready with warnings" : "Ready",
  };
  const ingestionOutcome = hasCritical ? "Quarantine / reject (synthetic)" : findings.some((f) => f.severity === "high") ? "Partial ingestion risk" : "Accept (synthetic)";
  const evidence = [
    ["Schema validation", "Class, required fields, types, enums", "Identity meaning, consent scope, downstream use", areaBad("Schema class", "Data type", "Enum", "JSON") ? "fail" : findings.length ? "warn" : "pass"],
    ["Ingestion diagnostics", "Quarantine/partial-failure reasons per record", "Whether AJO/CJA semantics are correct", hasCritical ? "fail" : findings.some((f) => f.severity === "high") ? "warn" : "pass"],
    ["Profile lookup", "Identity attachment + merged attributes", "Event ordering and consent at send time", readiness.profile === "Not ready" ? "fail" : readiness.profile === "Ready" ? "pass" : "warn"],
    ["AJO test", "Trigger, qualification, consent gate, suppression", "CJA counting and long-term identity drift", readiness.ajo === "Not ready" ? "fail" : readiness.ajo === "Ready" ? "pass" : "warn"],
    ["CJA reconciliation", "Event/person/revenue counts vs source", "Profile merge and send-time consent", readiness.cja === "Not ready" ? "fail" : readiness.cja === "Ready" ? "pass" : "warn"],
  ].map(([method, proves, misses, status]) => ({ method, proves, misses, status }));
  const normalized = normalizedSuggestion(payload, config);
  const result = {
    config, score, verdict, ingestionOutcome, readiness, findings, evidence,
    metrics: {
      critical: findings.filter((f) => f.severity === "critical").length,
      high: findings.filter((f) => f.severity === "high").length,
      medium: findings.filter((f) => f.severity === "medium").length,
      namespaces: meta?.namespaces || [], primaryIdentity: meta?.primary || null,
      eventType: isObj(payload) ? payload.eventType || null : null,
      timestampAgeMinutes: meta?.tsAgeMinutes ?? null,
    },
    normalized,
  };
  result.report = buildReport(result);
  return result;
}

export function buildReport(r) {
  const lines = [
    "XDM Ingestion Contract Validator — synthetic evidence report",
    `Score: ${r.score}/100 · Verdict: ${r.verdict} · Ingestion: ${r.ingestionOutcome}`,
    `Class: ${r.config.schemaClass} · Mode: ${r.config.ingestionMode} · Profile-enabled: ${r.config.profileEnabled}`,
    `Readiness — Profile: ${r.readiness.profile} · AJO: ${r.readiness.ajo} · CJA: ${r.readiness.cja}`,
    "", "Findings:",
  ];
  if (!r.findings.length) lines.push("- None. Contract satisfied under synthetic assumptions.");
  for (const f of r.findings) lines.push(`- [${f.severity.toUpperCase()}] ${f.path} — ${f.title}. Expected: ${f.expected}. Actual: ${f.actual}. Fix: ${f.fix} Impact AJO: ${f.impact.ajo} CJA: ${f.impact.cja}`);
  lines.push("", "Evidence:", ...r.evidence.map((e) => `- ${e.method}: ${e.status.toUpperCase()} — proves ${e.proves}; misses ${e.misses}.`));
  if (r.normalized?.notes?.length) lines.push("", "Normalization notes:", ...r.normalized.notes.map((n) => `- ${n}`));
  lines.push("", "Synthetic educational model only. Verify schema, namespaces, consent, governance, and ingestion behavior against current Adobe Experience League documentation.");
  return lines.join("\n");
}
