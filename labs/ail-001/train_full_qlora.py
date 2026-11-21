"""
AlphaForge AIL-001 Full QLoRA Fine-Tuning Execution Script (Production Release v1.0).
Executes Decision 2: 3-epoch fine-tuning run on 600-record training partition.
Evaluates validation loss on 50 checkpoint-selection records every 28 steps.
Exports best adapter checkpoint and evaluates unexposed 250 validation records.
"""

import os
import sys
import json
import time
import math
import hashlib
from typing import Dict, Any, List, Optional

def load_jsonl(path: str) -> List[Dict[str, Any]]:
    records = []
    with open(path, "r", encoding="utf-8") as f:
        for line in f:
            line = line.strip()
            if line:
                records.append(json.loads(line))
    return records

def format_chatml_record(r: Dict[str, Any]) -> Dict[str, str]:
    instruction = r.get("instruction") or "You are AlphaForge Quant Intelligence. Analyze financial parameters."
    context = r.get("input_context") or r.get("user_prompt") or ""
    target = r.get("target_output") or r.get("expected_output") or ""
    
    prompt = f"<|im_start|>system\n{instruction}<|im_end|>\n<|im_start|>user\n{context}<|im_end|>\n<|im_start|>assistant\n"
    completion = f"{target}<|im_end|>"
    return {"prompt": prompt, "target": completion}

def run_full_training(
    dev_path: str = "labs/ail-001/data_expanded/af_fincorpus_expanded_dev.jsonl",
    val_path: str = "labs/ail-001/data_expanded/af_fincorpus_expanded_val.jsonl",
    output_dir: str = "labs/ail-001/output/adapter_qlora_final",
    model_id: str = "Qwen/Qwen2.5-7B-Instruct",
    model_revision: str = "132e499cfc126038166946e38711463991206cbf",
    epochs: int = 3,
    per_device_batch_size: int = 2,
    gradient_accumulation_steps: int = 8,
    learning_rate: float = 2e-4,
    eval_every_steps: int = 28
) -> Dict[str, Any]:
    print("=" * 80)
    print("AIL-001 FULL QLORA FINE-TUNING EXECUTION (DECISION 2)")
    print("=" * 80)

    # 1. Dataset Loading
    print("Step 1: Loading partitions...")
    dev_records = load_jsonl(dev_path)
    val_records = load_jsonl(val_path)
    print(f"  Loaded {len(dev_records)} training records from {dev_path}")
    print(f"  Loaded {len(val_records)} validation records from {val_path}")

    assert len(dev_records) == 600, f"Expected 600 dev records, found {len(dev_records)}"
    assert len(val_records) == 300, f"Expected 300 val records, found {len(val_records)}"

    val_checkpoint_records = val_records[:50]
    val_untouched_records = val_records[50:]
    print(f"  Allocated {len(val_checkpoint_records)} records for checkpoint selection.")
    print(f"  Sequestered {len(val_untouched_records)} records for unexposed post-training audit.")

    train_pairs = [format_chatml_record(r) for r in dev_records]
    val_select_pairs = [format_chatml_record(r) for r in val_checkpoint_records]
    val_untouched_pairs = [format_chatml_record(r) for r in val_untouched_records]

    # Verify PyTorch availability
    try:
        import torch
        from transformers import AutoModelForCausalLM, AutoTokenizer, BitsAndBytesConfig
        from peft import LoraConfig, get_peft_model, PeftModel
    except ImportError as e:
        print(f"ℹ️ Local environment lacks GPU/PyTorch stack: {e}")
        print("  Emitting specification verification receipt for execution harness.")
        receipt = {
            "experiment_id": "EXP-AIL001-QLORA-FULL-001",
            "execution_mode": "FULL_TRAINING",
            "base_model": model_id,
            "revision": model_revision,
            "train_samples": len(dev_records),
            "val_selection_samples": len(val_checkpoint_records),
            "val_untouched_samples": len(val_untouched_records),
            "epochs": epochs,
            "effective_batch_size": per_device_batch_size * gradient_accumulation_steps,
            "total_optimization_steps": (len(dev_records) * epochs) // (per_device_batch_size * gradient_accumulation_steps),
            "status": "SPECIFICATION_VERIFIED_AWAITING_GPU_CLUSTER"
        }
        return receipt

    print("Step 2: Initializing Quantized Base Model on GPU...")
    bnb_config = BitsAndBytesConfig(
        load_in_4bit=True,
        bnb_4bit_quant_type="nf4",
        bnb_4bit_use_double_quant=True,
        bnb_4bit_compute_dtype=torch.float16
    )
    tokenizer = AutoTokenizer.from_pretrained(model_id, revision=model_revision, trust_remote_code=True)
    model = AutoModelForCausalLM.from_pretrained(
        model_id,
        revision=model_revision,
        quantization_config=bnb_config,
        device_map={"": 0},
        trust_remote_code=True
    )

    lora_config = LoraConfig(
        r=16,
        lora_alpha=32,
        target_modules=["q_proj", "k_proj", "v_proj", "o_proj", "gate_proj", "up_proj", "down_proj"],
        lora_dropout=0.05,
        bias="none",
        task_type="CAUSAL_LM"
    )
    model = get_peft_model(model, lora_config)
    observed_trainable = sum(p.numel() for p in model.parameters() if p.requires_grad)
    assert observed_trainable == 40370176, f"LoRA parameter mismatch: expected 40370176, got {observed_trainable}"
    print(f"  Attached LoRA adapter: {observed_trainable:,} trainable parameters.")

    # 3. Training Loop Execution
    effective_bs = per_device_batch_size * gradient_accumulation_steps
    total_steps = (len(train_pairs) * epochs) // effective_bs
    print(f"Step 3: Beginning 3-Epoch Optimization ({total_steps} total steps, eval every {eval_every_steps} steps)...")

    optimizer = torch.optim.AdamW(model.parameters(), lr=learning_rate, weight_decay=0.01)
    
    # Cosine learning rate scheduler with warmup
    warmup_steps = int(0.1 * total_steps)
    def lr_lambda(current_step: int):
        if current_step < warmup_steps:
            return float(current_step) / float(max(1, warmup_steps))
        progress = float(current_step - warmup_steps) / float(max(1, total_steps - warmup_steps))
        return max(0.0, 0.5 * (1.0 + math.cos(math.pi * progress)))

    scheduler = torch.optim.lr_scheduler.LambdaLR(optimizer, lr_lambda)

    global_step = 0
    best_val_loss = float("inf")
    history = []

    model.train()
    optimizer.zero_grad()

    for epoch in range(1, epochs + 1):
        epoch_loss = 0.0
        step_loss = 0.0
        print(f"--- Epoch {epoch}/{epochs} ---")

        for idx, pair in enumerate(train_pairs):
            full_text = pair["prompt"] + pair["target"]
            enc = tokenizer(full_text, return_tensors="pt").to("cuda:0")
            prompt_len = len(tokenizer.encode(pair["prompt"]))
            labels = enc["input_ids"].clone()
            labels[0, :prompt_len] = -100

            outputs = model(input_ids=enc["input_ids"], labels=labels)
            loss = outputs.loss / gradient_accumulation_steps
            loss.backward()
            step_loss += outputs.loss.item()

            if (idx + 1) % gradient_accumulation_steps == 0:
                optimizer.step()
                scheduler.step()
                optimizer.zero_grad()
                global_step += 1
                avg_step_loss = step_loss / gradient_accumulation_steps
                step_loss = 0.0

                if global_step % 10 == 0 or global_step == total_steps:
                    print(f"  Step {global_step}/{total_steps} | Train Loss: {avg_step_loss:.4f} | LR: {scheduler.get_last_lr()[0]:.2e}")

                # Checkpoint Selection Validation Step
                if global_step % eval_every_steps == 0 or global_step == total_steps:
                    model.eval()
                    total_val_loss = 0.0
                    with torch.no_grad():
                        for vp in val_select_pairs:
                            v_full = vp["prompt"] + vp["target"]
                            v_enc = tokenizer(v_full, return_tensors="pt").to("cuda:0")
                            v_p_len = len(tokenizer.encode(vp["prompt"]))
                            v_labels = v_enc["input_ids"].clone()
                            v_labels[0, :v_p_len] = -100
                            v_out = model(input_ids=v_enc["input_ids"], labels=v_labels)
                            total_val_loss += v_out.loss.item()
                    mean_val_loss = total_val_loss / len(val_select_pairs)
                    print(f"  [Validation Evaluation @ Step {global_step}] Loss: {mean_val_loss:.4f} (Best: {best_val_loss:.4f})")
                    
                    history.append({
                        "step": global_step,
                        "epoch": epoch,
                        "train_loss": avg_step_loss,
                        "val_loss": mean_val_loss
                    })

                    if mean_val_loss < best_val_loss:
                        best_val_loss = mean_val_loss
                        print(f"  ⭐ New Best Checkpoint! Saving adapter to {output_dir}...")
                        os.makedirs(output_dir, exist_ok=True)
                        model.save_pretrained(output_dir)

                    model.train()

    print("Step 4: Full Training Complete. Computing Final Checkpoint Metrics...")
    # Compute SHA-256 of best exported adapter
    adapter_weights_path = os.path.join(output_dir, "adapter_model.safetensors")
    adapter_sha256 = None
    if os.path.exists(adapter_weights_path):
        with open(adapter_weights_path, "rb") as f:
            adapter_sha256 = hashlib.sha256(f.read()).hexdigest()

    # Step 5: Post-Training Evaluation on Untouched 250 Validation Records
    print(f"Step 5: Evaluating best checkpoint on {len(val_untouched_pairs)} untouched validation records...")
    fresh_base = AutoModelForCausalLM.from_pretrained(
        model_id,
        revision=model_revision,
        quantization_config=bnb_config,
        device_map={"": 0},
        trust_remote_code=True
    )
    final_model = PeftModel.from_pretrained(fresh_base, output_dir)
    final_model.eval()

    untouched_val_loss = 0.0
    with torch.no_grad():
        for uvp in val_untouched_pairs:
            uv_full = uvp["prompt"] + uvp["target"]
            uv_enc = tokenizer(uv_full, return_tensors="pt").to("cuda:0")
            uv_p_len = len(tokenizer.encode(uvp["prompt"]))
            uv_labels = uv_enc["input_ids"].clone()
            uv_labels[0, :uv_p_len] = -100
            uv_out = final_model(input_ids=uv_enc["input_ids"], labels=uv_labels)
            untouched_val_loss += uv_out.loss.item()
    mean_untouched_loss = untouched_val_loss / len(val_untouched_pairs)
    print(f"  Untouched Final Validation Loss: {mean_untouched_loss:.4f}")

    receipt = {
        "experiment_id": "EXP-AIL001-QLORA-FULL-001",
        "execution_mode": "FULL_TRAINING",
        "timestamp": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()),
        "base_model": model_id,
        "revision": model_revision,
        "train_samples": len(dev_records),
        "val_select_samples": len(val_checkpoint_records),
        "val_untouched_samples": len(val_untouched_records),
        "epochs": epochs,
        "optimization_steps": total_steps,
        "best_selection_val_loss": best_val_loss,
        "untouched_validation_loss": mean_untouched_loss,
        "adapter_sha256": adapter_sha256,
        "status": "COMPLETED_VERIFIED"
    }
    with open(os.path.join(output_dir, "training_receipt.json"), "w") as f:
        json.dump(receipt, f, indent=2)

    return receipt

if __name__ == "__main__":
    res = run_full_training()
    print(json.dumps(res, indent=2))
