# Decision 1B Post-Execution Reconciliation

## Status

Decision 1B is accepted only as a mechanical smoke-training experiment.
The resulting adapter is not qualified for AlphaForge use. Full 600-record
training, Gate 3 and production promotion remain unauthorized.

## 1. Optimizer accounting

The preserved log contains five optimization passes:

- Pass 1: mean supervised loss `3.4267`
- Pass 2: mean supervised loss `2.5536`
- Pass 3: mean supervised loss `1.7639`
- Pass 4: mean supervised loss `1.3301`
- Pass 5: mean supervised loss `1.0336`

It does not contain a micro-batch, gradient accumulation-window or epoch-boundary
trace. Therefore:

- five passes are confirmed;
- accumulation-window count is unconfirmed;
- crossing epoch boundaries is unconfirmed;
- the exact per-record/per-concept gradient-update exposure is not derivable;
- the claim that each concept received only one update is not supported.

The original artifacts are not rewritten. Any later corrected implementation
must emit every optimizer step, micro-batch membership, accumulation boundary
and epoch index.

## 2. Model provenance

The original receipt and log report `model_revision: "main"`. The approved
immutable revision is:

`132e499cfc126038166946e38711463991206cbf`

The preserved receipt does not corroborate that the loaded checkpoint used that
commit. No corrected receipt should claim otherwise. The immutable commit must
be proven by runner logs and loaded model/tokenizer configuration before any
future execution.

## 3. Evaluation consistency

The earlier 9/10 result is JSON syntax validity, not contract correctness:

- valid JSON: 9/10;
- exact expected-object contract matches: 0/10.

This is not a contradiction. The original raw output, base output, adapted
output and JSON-valid classification are preserved in
`kaggle_decision1b_out/decision_1b_comparisons.json`. Exact-contract validation
is additive and stricter.

## 4. FAL/tool boundary

The reconciliation audit routes the tool result through `ToolSecurityGateway`
and rejects `historical_vargen` as unknown. The numerical and financial results
must remain blocked by independent FAL or exact-contract validation; the model
output must never be emitted as a final authorized result or used for execution.

The smoke comparison artifact contains no claim-level FAL receipt or execution
audit. That gap is now explicit: future evaluations must preserve:

- raw model output;
- JSON/schema validation;
- exact contract validation;
- claim-level FAL result;
- gateway authorization result;
- final streaming/emission decision.

## 5. Next-stage design

The next request must separate authoritative deterministic computation from
LLM tasks:

- deterministic engine: RAROC, Sortino, portfolio ratios, VaR and other
  calculations;
- model: interpretation, structured orchestration, tool selection and
  evidence-grounded explanation;
- FAL: validates every emitted numerical claim against deterministic evidence;
- gateway: validates tool name, parameters and caller scope before execution.

The next evaluation will require:

- multiple examples per domain;
- frozen held-out partitions;
- exact JSON schema validation;
- exact tool-contract validation;
- refusal-contract validation;
- base-versus-adapter comparison;
- raw-output and FAL audit retention;
- no full 600-record training;
- no Gate 3 vault access;
- no production promotion or live-trading authorization.
