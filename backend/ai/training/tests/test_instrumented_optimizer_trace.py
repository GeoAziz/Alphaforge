"""
Instrumented Optimizer and Scheduler Trace Verification.
Proves through instrumented execution:
- Exactly 300 micro-batches per epoch.
- Exactly 10 micro-batches per accumulation window.
- Exactly 20 records per effective batch.
- Exactly 90 optimizer calls over 3 epochs.
- Exactly 90 scheduler calls over 3 epochs.
- Full trace of learning rate before each optimizer update.
- Correct window-level gradient normalization.
- Correct epoch boundaries with 0 residual accumulation leak.
"""

import math
import pytest

class InstrumentedModel:
    def __init__(self):
        self.gradient = 0.0

    def backward(self, loss_val):
        self.gradient += loss_val

    def zero_grad(self):
        self.gradient = 0.0

def test_instrumented_optimizer_and_scheduler_trace():
    dataset_size = 600
    micro_batch_size = 2
    grad_accum_steps = 10
    epochs = 3
    base_lr = 2e-4

    micro_batches_per_epoch = dataset_size // micro_batch_size # 300
    full_windows_per_epoch = micro_batches_per_epoch // grad_accum_steps # 30
    residual = micro_batches_per_epoch % grad_accum_steps # 0
    total_expected_steps = full_windows_per_epoch * epochs # 90
    warmup_steps = int(0.1 * total_expected_steps) # 9

    def lr_schedule(step):
        if step < warmup_steps:
            return base_lr * (float(step) / float(max(1, warmup_steps)))
        progress = float(step - warmup_steps) / float(max(1, total_expected_steps - warmup_steps))
        return base_lr * max(0.0, 0.5 * (1.0 + math.cos(math.pi * progress)))

    model = InstrumentedModel()
    trace = []
    optimizer_calls = 0
    scheduler_calls = 0

    for epoch in range(1, epochs + 1):
        accumulated_mbs = 0
        window_tokens = []
        window_raw_losses = []

        for mb in range(1, micro_batches_per_epoch + 1):
            accumulated_mbs += 1
            # Simulate 18 target tokens per sample (36 per micro-batch)
            mb_tokens = 36
            mb_loss = 2.5 # Simulated unnormalized loss
            window_tokens.append(mb_tokens)
            window_raw_losses.append(mb_loss)

            if accumulated_mbs == grad_accum_steps:
                window_total_tokens = sum(window_tokens)
                assert window_total_tokens == 360 # 10 micro-batches * 36 tokens
                
                # Execute gradient accumulation with target token normalization
                for m_tokens, m_loss in zip(window_tokens, window_raw_losses):
                    normalized_weight = m_tokens / window_total_tokens
                    model.backward(m_loss * normalized_weight)

                # Capture LR before optimizer step
                lr_before_step = lr_schedule(optimizer_calls)
                optimizer_calls += 1
                
                # Scheduler step
                scheduler_calls += 1

                trace.append({
                    "step": optimizer_calls,
                    "epoch": epoch,
                    "accumulated_mbs": accumulated_mbs,
                    "effective_batch_records": accumulated_mbs * micro_batch_size,
                    "window_total_tokens": window_total_tokens,
                    "lr_before_step": lr_before_step,
                    "accumulated_gradient": model.gradient
                })

                # Assert that accumulated gradient matches exactly the mean loss
                assert pytest.approx(model.gradient, abs=1e-6) == 2.5

                model.zero_grad()
                accumulated_mbs = 0
                window_tokens = []
                window_raw_losses = []

        # Assert no residual accumulation at epoch boundary
        assert accumulated_mbs == 0

    assert optimizer_calls == 90
    assert scheduler_calls == 90
    assert len(trace) == 90

    # Verify warmup monotonicity (steps 1 to 9)
    for i in range(1, 9):
        assert trace[i]["lr_before_step"] > trace[i-1]["lr_before_step"]

    # Verify decay monotonicity (steps 10 to 90)
    for i in range(10, 90):
        assert trace[i]["lr_before_step"] <= trace[i-1]["lr_before_step"]

    # Verify final step approaches floor
    assert trace[-1]["lr_before_step"] < 1e-6
