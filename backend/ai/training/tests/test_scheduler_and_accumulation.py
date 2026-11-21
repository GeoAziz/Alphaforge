"""
Unit tests for Gradient Accumulation and Scheduler Step Boundaries.
Validates:
- Precise optimizer update count per epoch with micro-batch accumulation.
- Correct handling of residual micro-batches at epoch boundaries.
- Precise alignment between total optimizer steps and scheduler steps.
- Learning rate decay and warmup behavior matching declared schedule.
"""

import math
import pytest

class MockOptimizer:
    def __init__(self, lr=2e-4):
        self.lr = lr
        self.step_count = 0
        self.param_groups = [{"lr": lr}]

    def step(self):
        self.step_count += 1

    def zero_grad(self):
        pass

class MockScheduler:
    def __init__(self, optimizer, total_steps, warmup_ratio=0.1):
        self.optimizer = optimizer
        self.total_steps = total_steps
        self.warmup_steps = int(warmup_ratio * total_steps)
        self.current_step = 0
        self.base_lr = optimizer.lr

    def step(self):
        self.current_step += 1
        lr = self.get_lr()
        for pg in self.optimizer.param_groups:
            pg["lr"] = lr

    def get_lr(self):
        if self.current_step < self.warmup_steps:
            return self.base_lr * (float(self.current_step) / float(max(1, self.warmup_steps)))
        progress = float(self.current_step - self.warmup_steps) / float(max(1, self.total_steps - self.warmup_steps))
        return self.base_lr * max(0.0, 0.5 * (1.0 + math.cos(math.pi * progress)))

def simulate_training_loop(
    dataset_size: int,
    micro_batch_size: int,
    grad_accum_steps: int,
    epochs: int,
    flush_residual_at_epoch_end: bool = True
):
    """
    Simulates training loop execution and tracks exact micro-batch,
    accumulation, and optimizer step progression.
    """
    # Number of micro-batches per epoch
    micro_batches_per_epoch = dataset_size // micro_batch_size
    if dataset_size % micro_batch_size != 0:
        micro_batches_per_epoch += 1

    full_windows_per_epoch = micro_batches_per_epoch // grad_accum_steps
    residual = micro_batches_per_epoch % grad_accum_steps

    updates_per_epoch = full_windows_per_epoch + (1 if residual > 0 and flush_residual_at_epoch_end else 0)
    total_optimizer_steps = updates_per_epoch * epochs

    optimizer = MockOptimizer(lr=2e-4)
    scheduler = MockScheduler(optimizer, total_steps=total_optimizer_steps)

    step_log = []
    global_opt_step = 0

    for epoch in range(1, epochs + 1):
        accumulated_micro_batches = 0
        for mb_idx in range(1, micro_batches_per_epoch + 1):
            accumulated_micro_batches += 1
            if accumulated_micro_batches == grad_accum_steps:
                optimizer.step()
                scheduler.step()
                optimizer.zero_grad()
                global_opt_step += 1
                step_log.append({
                    "epoch": epoch,
                    "global_step": global_opt_step,
                    "accumulated": accumulated_micro_batches,
                    "lr": scheduler.get_lr()
                })
                accumulated_micro_batches = 0

        # Epoch boundary residual flush
        if accumulated_micro_batches > 0:
            if flush_residual_at_epoch_end:
                optimizer.step()
                scheduler.step()
                optimizer.zero_grad()
                global_opt_step += 1
                step_log.append({
                    "epoch": epoch,
                    "global_step": global_opt_step,
                    "accumulated": accumulated_micro_batches,
                    "residual": True,
                    "lr": scheduler.get_lr()
                })
                accumulated_micro_batches = 0
            else:
                # Discard residual gradients across epoch boundary
                optimizer.zero_grad()
                accumulated_micro_batches = 0

    return {
        "micro_batches_per_epoch": micro_batches_per_epoch,
        "full_windows_per_epoch": full_windows_per_epoch,
        "residual_micro_batches": residual,
        "total_optimizer_steps": global_opt_step,
        "declared_total_steps": total_optimizer_steps,
        "step_log": step_log,
        "final_lr": scheduler.get_lr()
    }

def test_accumulation_math_clean_division():
    # 600 records, batch_size=2 -> 300 micro-batches
    # grad_accum=10 -> 30 full windows, 0 residual
    # 3 epochs -> 90 steps
    res = simulate_training_loop(
        dataset_size=600,
        micro_batch_size=2,
        grad_accum_steps=10,
        epochs=3,
        flush_residual_at_epoch_end=True
    )
    assert res["micro_batches_per_epoch"] == 300
    assert res["full_windows_per_epoch"] == 30
    assert res["residual_micro_batches"] == 0
    assert res["total_optimizer_steps"] == 90
    assert res["declared_total_steps"] == 90
    assert len(res["step_log"]) == 90
    assert res["final_lr"] == 0.0

def test_accumulation_math_with_residual_flushed():
    # 600 records, batch_size=2 -> 300 micro-batches
    # grad_accum=8 -> 37 full windows, 4 residual micro-batches
    # with flush: 38 updates per epoch -> 114 total steps
    res = simulate_training_loop(
        dataset_size=600,
        micro_batch_size=2,
        grad_accum_steps=8,
        epochs=3,
        flush_residual_at_epoch_end=True
    )
    assert res["micro_batches_per_epoch"] == 300
    assert res["full_windows_per_epoch"] == 37
    assert res["residual_micro_batches"] == 4
    assert res["total_optimizer_steps"] == 114
    assert res["declared_total_steps"] == 114
    assert len(res["step_log"]) == 114

def test_accumulation_math_with_residual_discarded():
    # 600 records, batch_size=2 -> 300 micro-batches
    # grad_accum=8 -> 37 full windows, 4 residual micro-batches discarded
    # without flush: 37 updates per epoch -> 111 total steps
    res = simulate_training_loop(
        dataset_size=600,
        micro_batch_size=2,
        grad_accum_steps=8,
        epochs=3,
        flush_residual_at_epoch_end=False
    )
    assert res["micro_batches_per_epoch"] == 300
    assert res["full_windows_per_epoch"] == 37
    assert res["residual_micro_batches"] == 4
    assert res["total_optimizer_steps"] == 111
    assert res["declared_total_steps"] == 111
    assert len(res["step_log"]) == 111

def test_scheduler_step_alignment():
    # Verify that scheduler and optimizer step counts are strictly identical
    res = simulate_training_loop(
        dataset_size=600,
        micro_batch_size=2,
        grad_accum_steps=10,
        epochs=3
    )
    assert res["total_optimizer_steps"] == res["declared_total_steps"]
    # Check that warmup increases LR
    log = res["step_log"]
    assert log[5]["lr"] > log[1]["lr"]
    # Check that final step approaches 0.0
    assert log[-1]["lr"] == pytest.approx(0.0, abs=1e-6)
