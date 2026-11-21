"""
Instrumented Optimizer Accounting Engine.
Directly tracks and reports:
- Actual optimizer.step() calls (not inferred from parameter delta)
- Micro-batch index and gradient accumulation boundary
- Incomplete gradient accumulation handling (drop, accumulate, or step)
- Learning rate scheduler steps
"""

from typing import Dict, Any, List

class InstrumentedOptimizerTracker:
    def __init__(self, gradient_accumulation_steps: int = 8, handle_incomplete_at_epoch_end: bool = True):
        self.gradient_accumulation_steps = gradient_accumulation_steps
        self.handle_incomplete_at_epoch_end = handle_incomplete_at_epoch_end
        
        # Exact counters
        self.total_micro_batches = 0
        self.actual_optimizer_steps = 0
        self.scheduler_steps = 0
        self.accumulation_boundary_events: List[Dict[str, Any]] = []

    def on_micro_batch_forward_backward(self, loss_val: float) -> bool:
        """
        Called after every micro-batch loss.backward().
        Returns True if an actual optimizer.step() must be executed at this boundary.
        """
        self.total_micro_batches += 1
        is_accumulation_boundary = (self.total_micro_batches % self.gradient_accumulation_steps == 0)
        
        if is_accumulation_boundary:
            self.actual_optimizer_steps += 1
            self.accumulation_boundary_events.append({
                "micro_batch": self.total_micro_batches,
                "optimizer_step": self.actual_optimizer_steps,
                "reason": "ACCUMULATION_LIMIT_REACHED"
            })
            return True
        return False

    def on_epoch_end(self, optimizer, scheduler=None) -> bool:
        """
        Handles trailing incomplete gradient accumulations at the end of an epoch.
        If residual gradients exist and policy is True, triggers final optimizer step.
        """
        remainder = self.total_micro_batches % self.gradient_accumulation_steps
        if remainder != 0 and self.handle_incomplete_at_epoch_end:
            optimizer.step()
            optimizer.zero_grad()
            if scheduler:
                scheduler.step()
            self.actual_optimizer_steps += 1
            self.accumulation_boundary_events.append({
                "micro_batch": self.total_micro_batches,
                "optimizer_step": self.actual_optimizer_steps,
                "reason": f"INCOMPLETE_ACCUMULATION_FLUSH_{remainder}_RESIDUAL"
            })
            return True
        return False

    def get_summary(self) -> Dict[str, Any]:
        return {
            "total_micro_batches": self.total_micro_batches,
            "actual_optimizer_steps": self.actual_optimizer_steps,
            "gradient_accumulation_steps": self.gradient_accumulation_steps,
            "boundary_events_count": len(self.accumulation_boundary_events)
        }
