"""
Request tracing, correlation, and timing utilities for AlphaForge AIL-001.
"""

import time
import uuid
from typing import Dict, Any

def generate_trace_id() -> str:
    """Generates a UUID4 trace identifier."""
    return f"trc-{uuid.uuid4().hex[:16]}"

class RequestTracer:
    def __init__(self, request_id: str, trace_id: str = None):
        self.request_id = request_id
        self.trace_id = trace_id or generate_trace_id()
        self.start_time = time.perf_counter()
        self.end_time = None
        self.input_tokens = 0
        self.output_tokens = 0

    def record_tokens(self, input_count: int, output_count: int):
        self.input_tokens = input_count
        self.output_tokens = output_count

    def stop(self) -> float:
        self.end_time = time.perf_counter()
        return round((self.end_time - self.start_time) * 1000.0, 2)
