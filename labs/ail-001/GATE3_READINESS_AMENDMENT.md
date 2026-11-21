# Gate 3 Readiness Amendment

Status: amendment required; execution remains unauthorized.

## Immutable model identity

The repository's training code names revision
`132e499cfc126038166946e38711463991206cbf`, but public exact-revision resolution
of that identifier currently fails. It is therefore **not a verified immutable
identity**. Live certification must fail closed until independent custody
confirms the revision and supplies:

- exact model revision and weight-file SHA-256 manifest;
- exact tokenizer revision and tokenizer-file SHA-256 manifest;
- staged dependency lock hash;
- staged runner configuration hash.

The current live-asset status is `BLOCKED_UNVERIFIED` in
`GATE3_READINESS_AMENDMENT.json`.

## Revision reconciliation

The repository consistently uses
`132e499cfc126038166946e38711463991206cbf` in training, smoke-test and base-model
loading code. The alternate `132e499c80875225d309074df0a990ec3423b0df` does not
appear anywhere in the repository and is not silently substituted.

Approved runner revision: `132e499cfc126038166946e38711463991206cbf`.
Provenance and model-file SHA-256 remain a closed verification prerequisite.

## Test inventory reconciliation

The repository currently executes 56 backend AI tests and 15 AIL-001 tests:
71 tests total. The 69/59 numbers are not defensible as the current inventory
because they are not accompanied by a runner command or collected-test
manifest. Historical counts can differ due to suite grouping, duplicate
collection roots and removed or newly added tests.

Current execution evidence:

- `PYTHONPATH=. pytest backend/ai/ -q`: 56 passed
- `PYTHONPATH=labs/ail-001 pytest labs/ail-001/tests/ -q`: 15 passed

## Threshold traceability

No prior repository artifact establishes numeric Gate 3 acceptance thresholds.
The runner's reported metrics are evidence fields, not approval criteria.

| Requirement | Current status | Authorization source | Disposition |
|---|---|---|---|
| Triple-digest vault integrity | Implemented and tested | Runner P0 controls | Unchanged |
| Live GPU inference only | Implemented and tested | Runner P0 controls | Unchanged |
| Ground-truth prompt isolation | Implemented and tested | Runner P0 controls | Unchanged |
| Syntax, schema, numerical and safe-disposition evidence | Implemented | No numeric threshold artifact | Proposed; no approval |
| Tool invocation metric | Implemented applicability output pending this amendment | No prior approval | Proposed; no approval |
| Latency P50/P95/P99 | Reported | No freeze artifact | Proposed; no approval |

## Tool applicability

Only records that genuinely require tool evidence are included in the tool
denominator. In the current schema, the `af-tools` domain is the only explicit
tool-requiring domain. The runner records both tool-applicable totals and
tool-invocation correctness separately; no-tool records never enter the tool
denominator.

## Claim-level FAL evidence

The independent FAL rejects unregistered metrics, unit mismatches, unsupported
evidence, tolerance breaches and omitted mandatory metrics. Rejected claims are
excluded from final success and recorded by claim with reason. Unsupported or
missing claims cannot issue a verified receipt.

## Offline reproducibility

The live runner must verify its own SHA-256, runner configuration, dependency
manifest, model revision, tokenizer revision and staged asset manifest before
decryption or inference. The environment must be air-gapped and host preflight
must pass before execution.

## Latency benchmark freeze

The protocol is not yet frozen for certification:

- prompt distribution: certify by the 600-record sealed distribution;
- generation limit: 128 new tokens;
- temperature: zero;
- concurrency: one scenario at a time;
- warm-up: excluded from scored results;
- cold-start: separately recorded and not mixed with steady-state metrics;
- telemetry: TTFT/TPS/VRAM/device are required;
- accept/reject threshold: pending independent governance approval.

## Governance

Certification vault sealed, unread and not sampled. No decryption, Gate 3
execution, model promotion or production deployment is authorized.
