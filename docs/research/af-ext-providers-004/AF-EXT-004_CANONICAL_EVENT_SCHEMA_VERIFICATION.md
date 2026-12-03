# AF-EXT-PROVIDERS-004 — Canonical Event Schema Verification

**Status:** `PARTIALLY_VERIFIED` — documentation examples validate; cross-field and lifecycle semantics need explicit enforcement/decision.  
**Baseline:** AF-EXT-PROVIDERS-002 remains closed and unchanged.  
**Scope:** Read-only examination of the Gate 002 schema and its two documented examples. No application code, data, or endpoints were modified or exercised.

## Result

The actual artifact exists at [canonical_event.schema.json](../af-ext-providers-002/canonical_event.schema.json). Both examples in the accepted [Gate 002 consolidated report](../af-ext-providers-002/AF-EXT-PROVIDERS-002_CONSOLIDATED_REPORT.md) pass validation with JSON Schema Draft 2020-12 and an explicit date-time format checker.

Reproducible command, run from the repository root:

```sh
python docs/research/af-ext-providers-004/verify_canonical_event_examples.py
```

Verified environment: Python 3.13.5; `jsonschema` 4.19.2. The validator reads the actual schema and extracts the labeled JSON examples directly from the Gate 002 report. Observed output:

```text
Canonical Signal Event: PASS
Platform Governance Event: PASS
Probe invalid enum: REJECTED
Probe unknown property: REJECTED
Probe invalid date-time: REJECTED
Probe null source ID with native identity method: ACCEPTED
Runtime: Python 3.13.5; jsonschema 4.19.2
Schema: PASS (Draft 2020-12)
```

## Verified Contract Properties

- Both top-level alternatives require `schemaVersion: "2.0.0"` and distinct `eventType` constants.
- Both event variants enumerate their required properties and use `additionalProperties: false`.
- Signal event scalar types, enumerations, minimum string lengths, positive `eventVersion`, and lowercase `sha256:` digest pattern are declared in the schema.
- Governance actor/disposition values are constrained; signal and governance example objects each match exactly one `oneOf` branch.
- The two documented examples pass, including date-time checks when the validator's `FormatChecker` is enabled. JSON Schema `format` checks are not assumed to be active in every validator configuration.

## Discrepancies and Limits

| Finding | Evidence/source | Verification / confidence | Impact | Owner / dependencies | Recommended resolution | Blocks future implementation? |
|---|---|---|---|---|---|---|
| `sourceEventId: null` is accepted with native identity method/confidence; identity fields have no conditional relationship. | Script probe against the schema; Gate 002 signal example supplies native identity values. | `VERIFIED`; high (reproduced) | May encode a source-identity claim contradicted by the payload. | Architecture + Research; define allowed identity combinations. | Add semantic validation or schema conditionals for approved native/fallback combinations. | Yes, for reliable identity and deduplication. |
| `revisionType`, `eventVersion`, `supersedesEventId`, `providerRevision`, and identity fields are not cross-constrained. | Schema signal branch properties; no cross-field conditions are present. | `VERIFIED`; high (schema inspection) | Invalid or ambiguous lineage may validate structurally. | Architecture; requires lineage transition policy. | Define legal transitions and validate against journal state, not just JSON Schema. | Yes, for revision/idempotency guarantees. |
| No event-time ordering constraints are declared; target/supersession references cannot be checked for existence by this standalone schema. | Both schema branches' properties; temporal and cross-record checks are absent. | `VERIFIED`; high (schema inspection) | Stale/future-dated or orphan events need semantic handling. | Architecture + Quant/Risk; requires clock-skew/staleness policy and journal state. | Specify clock-skew policy and stateful reference checks; quarantine ambiguous chronology. | Yes, for safe lifecycle behavior. |
| Several identities/references are only non-empty strings; UUID syntax, `rawEvidenceRef` URI semantics, and canonical provider-ID format are unspecified. | Schema signal/governance properties; corresponding fields use `minLength` only. | `VERIFIED`; high (schema inspection) | Interoperability and provenance consistency remain policy-dependent. | Architecture; requires format decisions. | Decide whether formats are invariant requirements; avoid adding constraints absent from the accepted contract. | Decision required before implementation hardening. |
| `format: date-time` is declared, but enforcement depends on validator configuration. This run explicitly enabled `FormatChecker`; Gate 002 does not name validator/version/settings. | Schema date-time properties and this report's reproducible run. | `PARTIALLY_VERIFIED`; high | Different validator configurations may accept malformed dates. | Engineering; pin validator dependency/configuration. | Pin validator/version/configuration in implementation tests and require format checking. | Yes, for reproducible validation. |

These are controlled discrepancies against the documented contract, not a reopening of Gate 002. They do not invalidate the examples' successful structural validation.

## Identity, Revision, Idempotency, and Quarantine

The report documents `(providerId, sourceEventId)` as the primary source identity, a separate `providerSignalId` lineage, AlphaForge `eventVersion`/`supersedesEventId`, and uncertain fallback fingerprints that should be quarantined rather than silently merged. Those are contract-level semantics, not all schema-level guarantees. The artifact has no rules that itself prove uniqueness, detect duplicates across records, verify a supersession target, or require fallback identity to be uncertain. These require stateful validation and quarantine behavior beyond isolated JSON Schema validation.

## Validation Evidence Register

| Evidence | Status | Confidence | Owner / dependency |
|---|---|---|---|
| Located actual schema at the Gate 002 path; parsed and checked schema validity as Draft 2020-12. | `VERIFIED` | High | Architecture; none |
| Signal and governance examples extracted from Gate 002 report and validated against that schema with format checking. | `VERIFIED` | High | Architecture; `jsonschema` 4.19.2 available in this environment |
| Malformed enum, unexpected property, and invalid date-time rejected. | `VERIFIED` | High | Engineering; format checker explicitly enabled |
| Contradictory identity combination accepted. | `VERIFIED` | High | Architecture; requires policy decision and semantic test |
| Original Gate 002 validation command, validator version, configuration, and machine-readable result artifact are not identified in the consolidated report. | `UNVERIFIED` | High (report inspection) | Architecture/Engineering; supply archived evidence if it exists |
| Application behavior for rejection/quarantine and journal-level lineage. | `UNVERIFIED` | N/A | Engineering; no runtime/endpoint testing authorized in this task |

