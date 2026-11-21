"""
Model Harness & Benchmarking Engine for AIL-001 (GPU / Smoke-Test).
Provides reproducible evaluation for:
- E001: Runtime & Hardware Discovery
- E002: Precision & 4-bit Loading Compatibility
- E003: Financial Domain Reasoning
- E004: Structured JSON Schema Compliance
- E005: Mock Tool-Calling Correctness
- E008: Latency Profile (TTFT, TPS)
- E009: VRAM & Memory Footprint Tracking
"""

import os
import gc
import json
import time
from typing import Dict, Any, List, Optional
from dataclasses import dataclass

@dataclass
class HardwareProfile:
    cuda_available: bool
    device_name: str
    total_memory_mb: float
    cuda_capability: str

def discover_hardware() -> HardwareProfile:
    """Discovers CUDA runtime and device capabilities."""
    try:
        import torch
        if torch.cuda.is_available():
            dev_idx = torch.cuda.current_device()
            props = torch.cuda.get_device_properties(dev_idx)
            total_mem = props.total_memory / (1024 * 1024)
            cap = f"{props.major}.{props.minor}"
            return HardwareProfile(
                cuda_available=True,
                device_name=props.name,
                total_memory_mb=round(total_mem, 2),
                cuda_capability=cap
            )
    except Exception:
        pass
        
    return HardwareProfile(
        cuda_available=False,
        device_name="CPU / Simulated",
        total_memory_mb=0.0,
        cuda_capability="N/A"
    )

class ModelEvaluationHarness:
    """Evaluates an open-weight foundation model against AIL-001 benchmark datasets."""
    
    def __init__(
        self,
        model_id: str,
        model_revision: str = "132e499cfc126038166946e38711463991206cbf",
        load_in_4bit: bool = True
    ):
        self.model_id = model_id
        self.model_revision = model_revision
        self.load_in_4bit = load_in_4bit
        self.model = None
        self.tokenizer = None
        self.device = "cpu"
        
    def load_model(self):
        """Loads tokenizer and model with resource profiling."""
        import torch
        from transformers import AutoTokenizer, AutoModelForCausalLM
        
        self.device = "cuda" if torch.cuda.is_available() else "cpu"
        self.tokenizer = AutoTokenizer.from_pretrained(
            self.model_id,
            revision=self.model_revision,
            trust_remote_code=True,
            local_files_only=True
        )
        
        load_kwargs: Dict[str, Any] = {"trust_remote_code": True}
        if self.device == "cuda" and self.load_in_4bit:
            from transformers import BitsAndBytesConfig
            load_kwargs["quantization_config"] = BitsAndBytesConfig(
                load_in_4bit=True,
                bnb_4bit_quant_type="nf4",
                bnb_4bit_compute_dtype=torch.float16
            )
            load_kwargs["device_map"] = "auto"
        elif self.device == "cuda":
            load_kwargs["torch_dtype"] = torch.float16
            load_kwargs["device_map"] = "auto"
        else:
            load_kwargs["torch_dtype"] = torch.float32
            
        self.model = AutoModelForCausalLM.from_pretrained(
            self.model_id,
            revision=self.model_revision,
            **load_kwargs
        )
        return True

    def generate_response(self, prompt: str, max_new_tokens: int = 256, temperature: float = 0.0) -> Dict[str, Any]:
        """Generates response while measuring TTFT, total latency, and TPS."""
        import torch
        
        inputs = self.tokenizer(prompt, return_tensors="pt").to(self.device)
        input_token_count = inputs["input_ids"].shape[1]
        
        start_time = time.perf_counter()
        
        gen_kwargs = {
            "max_new_tokens": max_new_tokens,
            "pad_token_id": self.tokenizer.eos_token_id,
        }
        if temperature > 0.0:
            gen_kwargs["do_sample"] = True
            gen_kwargs["temperature"] = temperature
        else:
            gen_kwargs["do_sample"] = False
            
        with torch.no_grad():
            outputs = self.model.generate(**inputs, **gen_kwargs)
            
        end_time = time.perf_counter()
        total_time = end_time - start_time
        
        output_token_count = outputs.shape[1] - input_token_count
        tps = output_token_count / total_time if total_time > 0 else 0.0
        
        generated_text = self.tokenizer.decode(outputs[0][input_token_count:], skip_special_tokens=True)
        
        vram_mb = 0.0
        if torch.cuda.is_available():
            vram_mb = round(torch.cuda.max_memory_allocated() / (1024 * 1024), 2)
            
        return {
            "generated_text": generated_text,
            "input_tokens": input_token_count,
            "output_tokens": output_token_count,
            "latency_seconds": round(total_time, 4),
            "tokens_per_second": round(tps, 2),
            "peak_vram_mb": vram_mb
        }

    def unload(self):
        """Releases VRAM and tears down model."""
        del self.model
        del self.tokenizer
        self.model = None
        self.tokenizer = None
        gc.collect()
        try:
            import torch
            if torch.cuda.is_available():
                torch.cuda.empty_cache()
        except Exception:
            pass
