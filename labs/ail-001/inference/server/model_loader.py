"""
Model loader and inference runtime wrapper for Qwen2.5-7B-Instruct + Decision 3 LoRA adapter.
Supports NF4 4-bit loading via BitsAndBytes and Hugging Face Transformers.
"""

import os
import sys
import hashlib
from typing import Dict, Any, Tuple, Optional

# Constants matching immutable baseline
EXPECTED_BASE_MODEL = "Qwen/Qwen2.5-7B-Instruct"
EXPECTED_BASE_REVISION = "a09a35458c702b33eeacc393d103063234e8bc28"
EXPECTED_ADAPTER_MODEL_SHA256 = "b62b9b55487d99fda21ccad9d8bf7136695a4266ef1c4106d8f4e40989072186"
EXPECTED_ADAPTER_CONFIG_SHA256 = "338100d18745d42eca9b3e42f75d0873edbe11730a03c2ea005ebcb9da7ff043"

def compute_file_sha256(filepath: str) -> str:
    hasher = hashlib.sha256()
    with open(filepath, "rb") as f:
        while chunk := f.read(8192 * 1024):
            hasher.update(chunk)
    return hasher.hexdigest()

class ModelInferenceEngine:
    def __init__(self, adapter_dir: str):
        self.adapter_dir = adapter_dir
        self.model = None
        self.tokenizer = None
        self.device = "cpu"
        self.model_loaded = False
        self.adapter_loaded = False
        self.adapter_sha256 = ""
        self.adapter_config_sha256 = ""

    def verify_adapter_integrity(self) -> Tuple[bool, str]:
        config_path = os.path.join(self.adapter_dir, "adapter_config.json")
        model_path = os.path.join(self.adapter_dir, "adapter_model.safetensors")

        if not os.path.exists(config_path):
            return False, f"Missing adapter_config.json at {config_path}"
        if not os.path.exists(model_path):
            return False, f"Missing adapter_model.safetensors at {model_path}"

        self.adapter_config_sha256 = compute_file_sha256(config_path)
        self.adapter_sha256 = compute_file_sha256(model_path)

        if self.adapter_config_sha256 != EXPECTED_ADAPTER_CONFIG_SHA256:
            return False, f"Config hash mismatch: expected {EXPECTED_ADAPTER_CONFIG_SHA256}, got {self.adapter_config_sha256}"
        if self.adapter_sha256 != EXPECTED_ADAPTER_MODEL_SHA256:
            return False, f"Weights hash mismatch: expected {EXPECTED_ADAPTER_MODEL_SHA256}, got {self.adapter_sha256}"

        return True, "Adapter integrity verified."

    def load_model(self):
        """Loads base model in NF4 4-bit and applies Decision 3 PEFT LoRA adapter."""
        ok, msg = self.verify_adapter_integrity()
        if not ok:
            raise RuntimeError(f"CANNOT LOAD MODEL: {msg}")

        import ctypes
        import torch
        from transformers import AutoModelForCausalLM, AutoTokenizer, BitsAndBytesConfig
        import peft
        from peft import PeftModel, LoraConfig
        from peft.tuners.lora.layer import LoraLayer
        import json, inspect

        self.device = "cuda" if torch.cuda.is_available() else "cpu"

        # Patch bitsandbytes CUDA linkage if on CUDA
        if self.device == "cuda":
            try:
                import bitsandbytes.functional as bnb_f
                import bitsandbytes.cextension as bnb_c
                import glob
                bnb_dir = os.path.dirname(bnb_f.__file__)
                so_candidates = glob.glob(f"{bnb_dir}/libbitsandbytes_cuda*.so")
                if so_candidates:
                    chosen_so = sorted(so_candidates)[-1]
                    cuda_lib = ctypes.CDLL(chosen_so)
                    bnb_f.lib = cuda_lib
                    bnb_c.lib = cuda_lib
            except Exception as e:
                print(f"Notice: BnB CUDA direct patch: {e}")

        bnb_config = BitsAndBytesConfig(
            load_in_4bit=True,
            bnb_4bit_quant_type="nf4",
            bnb_4bit_use_double_quant=True,
            bnb_4bit_compute_dtype=torch.float16,
        )

        print(f"Loading base model {EXPECTED_BASE_MODEL} (rev {EXPECTED_BASE_REVISION[:12]})...")
        self.tokenizer = AutoTokenizer.from_pretrained(
            EXPECTED_BASE_MODEL,
            revision=EXPECTED_BASE_REVISION,
            trust_remote_code=True
        )

        base_model = AutoModelForCausalLM.from_pretrained(
            EXPECTED_BASE_MODEL,
            revision=EXPECTED_BASE_REVISION,
            quantization_config=bnb_config if self.device == "cuda" else None,
            device_map="auto" if self.device == "cuda" else None,
            torch_dtype=torch.float16 if self.device == "cuda" else torch.float32,
            trust_remote_code=True
        )
        self.model_loaded = True

        print(f"Applying Decision 3 LoRA adapter from {self.adapter_dir}...")
        # Patch LoraLayer.update_layer to safely accept extra kwargs like lora_bias
        orig_update_layer = LoraLayer.update_layer
        def safe_update_layer(layer_self, adapter_name, r, lora_alpha=1, lora_dropout=0.0, init_lora_weights=True, use_rslora=False, use_dora=False, **kwargs):
            return orig_update_layer(layer_self, adapter_name, r, lora_alpha=lora_alpha, lora_dropout=lora_dropout, init_lora_weights=init_lora_weights, use_rslora=use_rslora, use_dora=use_dora)
        LoraLayer.update_layer = safe_update_layer

        # Build clean config from frozen adapter_config.json
        config_path = os.path.join(self.adapter_dir, "adapter_config.json")
        with open(config_path, "r", encoding="utf-8") as f:
            raw_cfg = json.load(f)
        sig = inspect.signature(LoraConfig.__init__)
        valid_keys = set(sig.parameters.keys())
        clean_cfg = {k: v for k, v in raw_cfg.items() if k in valid_keys and v is not None}
        lora_config = LoraConfig(**clean_cfg)

        self.model = PeftModel.from_pretrained(base_model, self.adapter_dir, config=lora_config)
        self.model.eval()
        self.adapter_loaded = True
        print("Model and Decision 3 adapter loaded successfully.")

    def generate(self, user_prompt: str, max_new_tokens: int = 128, temperature: float = 0.0) -> Tuple[str, int, int]:
        """
        Executes ChatML formatted inference matching training convention.
        Returns: (raw_output_text, input_token_count, output_token_count)
        """
        if not self.model or not self.tokenizer:
            raise RuntimeError("Model is not initialized.")

        import torch

        # System prompt aligning with extraction task and training domain
        instruction = "You are an expert financial extraction assistant. Extract financial entities from the user text and output ONLY a valid JSON object."
        formatted_prompt = f"<|im_start|>system\n{instruction}<|im_end|>\n<|im_start|>user\n{user_prompt}\nExtract all stated metrics, currencies, and reporting periods.<|im_end|>\n<|im_start|>assistant\n"

        inputs = self.tokenizer(formatted_prompt, return_tensors="pt").to(self.device)
        input_tokens = inputs["input_ids"].shape[1]

        with torch.no_grad():
            outputs = self.model.generate(
                **inputs,
                max_new_tokens=max_new_tokens,
                do_sample=temperature > 0.0,
                temperature=temperature if temperature > 0.0 else None,
                pad_token_id=self.tokenizer.eos_token_id,
                eos_token_id=self.tokenizer.eos_token_id
            )

        output_tokens = outputs.shape[1] - input_tokens
        completion_ids = outputs[0][input_tokens:]
        raw_output = self.tokenizer.decode(completion_ids, skip_special_tokens=True).strip()

        return raw_output, input_tokens, output_tokens
