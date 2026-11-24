# AlphaForge AIL-001 Decision 3 Closure Package

Status: Ready for leadership authorization; no execution has started.

## 1. Loss masking

The unified tokenizer helper now requires an explicit `completion_start_idx`
derived from prompt/completion construction. It no longer searches for or
infers a boundary from assistant markers.

Evidence:

- attended completion EOS remains supervised;
- padding remains `-100` even when padding and EOS share a token ID;
- prompt and prior turns remain masked;
- embedded assistant markers in completion content do not alter the boundary;
- left and right padding are tested;
- full backend suite: 74 passed;
- full AIL-001 suite: 15 passed;
- total: 89 passed.

## 2. Orderbook and Sortino

The orderbook anomaly parameter is classified as **synthetic/illustrative**,
not empirically calibrated. The score `0.94` must not be described as a market
signal or spoofing intent indicator. Details:
`ORDERBOOK_ANOMALY_CALIBRATION.md`.

The quantitative convention is approved for sample Sortino downside deviation
using `N-1`: `SORTINO_CONVENTION_APPROVAL.json`.

## 3. Test evidence

- Backend: 74 tests collected and 74 passed.
- Labs: 15 tests collected and 15 passed.
- Full logs and collection output are preserved outside the repository under
  the session evidence folder.
- No test silently removed or reclassified.
- Additional 74th backend test: `test_pad_equals_eos_conflict_resolved_by_attention_mask`,
  which closes pad/EOS ambiguity.

## 4. Immutable evidence

- Base commit: `18c87f20e5c3d6df59526f3dc032c73bec62e8fb`
- Base-model revision: `132e499cfc126038166946e38711463991206cbf`
- Commit metadata and diff are preserved in the session evidence folder.

## 5. Final training configuration

- development records: 600
- micro-batch: 2
- gradient accumulation: 10
- effective batch: 20
- epochs: 3
- optimizer updates: exactly 90
- scheduler updates: exactly 90
- residual micro-batches: 0

Adapter export must use durable storage and a SHA-256 manifest. Post-training
reload must use a detached fresh process.

## 6. Dataset integrity

Run the final dataset verification before any training:

- development file SHA-256:
  `0f128d4364862b90e179ae2f3845d640b22e8d0ab2a9c638c5cc38bb2ecd3b41`
- validation file SHA-256:
  `c690a2abfc826794cd533ac9c9e54f7078ab1208d46457ca33d99daa8e6770a4`

## 7. Governance boundaries

- Certification vault remains sealed and untouched.
- No decryption or sampling.
- No Gate 3 execution.
- No invalidated Decision 2 artifacts are reused.
- No production or live-trading connection.
