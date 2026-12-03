"""
AlphaForge Fine-Tuning Execution Script for af_fincorpus_v2.
Retrains the Qwen2.5-7B LoRA adapter to eliminate the mode collapse discovered in AF-NA-004.
Key Hyperparameters:
- Base Model: Qwen/Qwen2.5-7B-Instruct (NF4 4-bit quantization)
- Dataset: af_fincorpus_v2 (400 Dev, 100 Val)
- LoRA: r=16, lora_alpha=32, target_modules=["q_proj", "v_proj", "k_proj", "o_proj"]
- Optimizer: paged_adamw_8bit, lr=2e-4, cosine schedule with 10% warmup
- Batch Size: 2 per device, grad_accum=8 (effective batch size = 16)
- Epochs: 3
- Output: adapter_v2_clean
"""

import os
import json
import torch
from datasets import Dataset
from transformers import (
    AutoTokenizer,
    AutoModelForCausalLM,
    BitsAndBytesConfig,
    TrainingArguments,
    Trainer,
    DataCollatorForSeq2Seq
)
from peft import LoraConfig, get_peft_model, prepare_model_for_kbit_training

MODEL_ID = "Qwen/Qwen2.5-7B-Instruct"
DEV_PATH = "labs/ail-001/data_v2/af_fincorpus_v2_dev.jsonl"
VAL_PATH = "labs/ail-001/data_v2/af_fincorpus_v2_val.jsonl"
OUTPUT_DIR = "labs/ail-001/output/adapter_v2_clean"

def load_dataset_records(path: str):
    records = []
    with open(path, "r", encoding="utf-8") as f:
        for line in f:
            r = json.loads(line)
            # Format ChatML prompt and target
            instruction = r.get("instruction", "You are AlphaForge Financial Intelligence.")
            user_prompt = r.get("user_prompt", "")
            target_str = r.get("target_output", "")
            
            prompt = f"<|im_start|>system\n{instruction}<|im_end|>\n<|im_start|>user\n{user_prompt}<|im_end|>\n<|im_start|>assistant\n"
            completion = f"{target_str}<|im_end|>"
            
            records.append({"prompt": prompt, "completion": completion})
    return Dataset.from_list(records)

def main():
    print(f"=== INITIALIZING RETRAINING ON af_fincorpus_v2 ===")
    os.makedirs(OUTPUT_DIR, exist_ok=True)
    
    tokenizer = AutoTokenizer.from_pretrained(MODEL_ID, trust_remote_code=True)
    if tokenizer.pad_token is None:
        tokenizer.pad_token = tokenizer.eos_token
        
    print(f"Loading Dev & Val datasets...")
    train_ds = load_dataset_records(DEV_PATH)
    val_ds = load_dataset_records(VAL_PATH)
    
    def tokenize_fn(example):
        full_text = example["prompt"] + example["completion"]
        tokenized_full = tokenizer(full_text, truncation=True, max_length=512)
        tokenized_prompt = tokenizer(example["prompt"], truncation=True, max_length=512)
        
        prompt_len = len(tokenized_prompt["input_ids"])
        labels = list(tokenized_full["input_ids"])
        
        # Mask out prompt tokens so loss is only computed on the assistant target output
        for i in range(min(prompt_len, len(labels))):
            labels[i] = -100
            
        tokenized_full["labels"] = labels
        return tokenized_full

    tokenized_train = train_ds.map(tokenize_fn, remove_columns=["prompt", "completion"])
    tokenized_val = val_ds.map(tokenize_fn, remove_columns=["prompt", "completion"])
    
    bnb_config = BitsAndBytesConfig(
        load_in_4bit=True,
        bnb_4bit_quant_type="nf4",
        bnb_4bit_compute_dtype=torch.bfloat16,
        bnb_4bit_use_double_quant=True
    )
    
    print(f"Loading base model {MODEL_ID} in NF4...")
    model = AutoModelForCausalLM.from_pretrained(
        MODEL_ID,
        quantization_config=bnb_config,
        device_map="auto",
        trust_remote_code=True
    )
    model = prepare_model_for_kbit_training(model)
    
    peft_config = LoraConfig(
        r=16,
        lora_alpha=32,
        target_modules=["q_proj", "k_proj", "v_proj", "o_proj"],
        lora_dropout=0.05,
        bias="none",
        task_type="CAUSAL_LM"
    )
    model = get_peft_model(model, peft_config)
    model.print_trainable_parameters()
    
    training_args = TrainingArguments(
        output_dir=OUTPUT_DIR,
        per_device_train_batch_size=2,
        gradient_accumulation_steps=8,
        num_train_epochs=3,
        learning_rate=2e-4,
        warmup_ratio=0.1,
        lr_scheduler_type="cosine",
        fp16=True,
        logging_steps=5,
        evaluation_strategy="steps",
        eval_steps=20,
        save_strategy="steps",
        save_steps=20,
        save_total_limit=2,
        load_best_model_at_end=True,
        report_to="none"
    )
    
    trainer = Trainer(
        model=model,
        args=training_args,
        train_dataset=tokenized_train,
        eval_dataset=tokenized_val,
        data_collator=DataCollatorForSeq2Seq(tokenizer, pad_to_multiple_of=8, return_tensors="pt")
    )
    
    print("Starting training loop...")
    trainer.train()
    
    print(f"Saving retrained clean adapter to {OUTPUT_DIR}...")
    trainer.model.save_pretrained(OUTPUT_DIR)
    tokenizer.save_pretrained(OUTPUT_DIR)
    print("Retraining completed successfully!")

if __name__ == "__main__":
    main()
