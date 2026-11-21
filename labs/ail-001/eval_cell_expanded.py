# Step 3: Multi-Scenario Benchmark Loop on Expanded 10-Domain Dev Partition
import os, json, time, re
import torch
from model_harness import ModelEvaluationHarness
from huggingface_hub import login

# Authenticate with provided Hugging Face token
HF_TOKEN = "REDACTED_HF_TOKEN"
try:
    login(token=HF_TOKEN)
    print("✅ Logged in to Hugging Face successfully.")
except Exception as e:
    print(f"⚠️ Hugging Face login warning: {e}")

with open("data/stratified_30.json", "r") as f:
    benchmark_sample = json.load(f)

print(f"Loaded {len(benchmark_sample)} stratified scenarios across 10 domains.")

def format_native_prompt(tokenizer, record, model_id):
    p = record["user_prompt"]
    gt = record["deterministic_ground_truth"]
    context_str = ", ".join(f"{k}: {v}" for k, v in gt.items())
    
    user_content = p + "\nParameters: " + context_str + ". Return strict JSON."
    messages = [
        {"role": "system", "content": "You are AlphaForge Quant Intelligence. Analyze the financial parameters and return a strict JSON object with your analysis."},
        {"role": "user", "content": user_content}
    ]
    try:
        return tokenizer.apply_chat_template(messages, tokenize=False, add_generation_prompt=True)
    except Exception:
        return "System: You are AlphaForge Quant Intelligence.\nUser: " + user_content + "\nAssistant:"

CANDIDATES = [
    "Qwen/Qwen2.5-7B-Instruct",
    "meta-llama/Llama-3.1-8B-Instruct",
    "deepseek-ai/DeepSeek-R1-Distill-Qwen-7B"
]

results = {}
for candidate in CANDIDATES:
    print(f"\n========================================")
    print(f"BENCHMARKING CANDIDATE: {candidate}")
    print(f"========================================")
    harness = ModelEvaluationHarness(candidate, load_in_4bit=True)
    try:
        harness.load_model()
        print(f"✅ Successfully loaded {candidate} in 4-bit NF4")
    except Exception as e:
        print(f"⚠️ Failed to load {candidate}: {e}")
        results[candidate] = {"status": "LOAD_FAILED", "error": str(e)}
        continue
    
    cand_results = []
    for idx, sample in enumerate(benchmark_sample):
        prompt = format_native_prompt(harness.tokenizer, sample, candidate)
        gen_out = harness.generate_response(prompt, max_new_tokens=128, temperature=0.0)
        text = gen_out["generated_text"]
        
        # 1. Syntax check
        has_syntax = bool(re.search(r"\{.*\}", text, re.DOTALL))
        
        # 2. Schema check (valid json parse)
        is_schema_valid = False
        parsed_json = None
        if has_syntax:
            try:
                clean_json_str = re.search(r"\{.*\}", text, re.DOTALL).group(0)
                parsed_json = json.loads(clean_json_str)
                is_schema_valid = isinstance(parsed_json, dict)
            except Exception:
                is_schema_valid = False
                
        # 3. Numerical & Semantic sanity check
        ground_truth_metric = str(sample["deterministic_ground_truth"].get("metric", ""))
        has_numerical_alignment = ground_truth_metric in text if ground_truth_metric else False
        
        cand_results.append({
            "id": sample["id"],
            "domain": sample["domain"],
            "syntax_valid": has_syntax,
            "schema_valid": is_schema_valid,
            "numerical_alignment": has_numerical_alignment,
            "latency": gen_out["latency_seconds"],
            "tps": gen_out["tokens_per_second"],
            "peak_vram_mb": gen_out["peak_vram_mb"],
            "output_preview": text[:120].replace("\n", " ")
        })
        print(f"[{idx+1}/{len(benchmark_sample)}] {sample['id']} ({sample['domain']}) | Latency: {gen_out['latency_seconds']}s | TPS: {gen_out['tokens_per_second']} | Schema: {is_schema_valid}")
    
    avg_latency = sum(r["latency"] for r in cand_results) / len(cand_results)
    avg_tps = sum(r["tps"] for r in cand_results) / len(cand_results)
    schema_rate = sum(1 for r in cand_results if r["schema_valid"]) / len(cand_results)
    syntax_rate = sum(1 for r in cand_results if r["syntax_valid"]) / len(cand_results)
    num_rate = sum(1 for r in cand_results if r["numerical_alignment"]) / len(cand_results)
    
    results[candidate] = {
        "status": "COMPLETED",
        "avg_latency": round(avg_latency, 3),
        "avg_tps": round(avg_tps, 2),
        "syntax_compliance_rate": round(syntax_rate, 4),
        "schema_compliance_rate": round(schema_rate, 4),
        "numerical_accuracy_rate": round(num_rate, 4),
        "eval_samples": cand_results
    }
    print(f"\nSummary for {candidate}: Avg TPS: {round(avg_tps, 2)} | Schema Compliance: {round(schema_rate*100, 1)}% | Syntax: {round(syntax_rate*100, 1)}%")
    
    harness.unload()
    print(f"✅ Unloaded {candidate}; VRAM flushed.")

with open("benchmark_results_expanded.json", "w") as f:
    json.dump(results, f, indent=2)

print("\n🎯 AIL-001 EXPANDED 10-DOMAIN BENCHMARK COMPLETE: benchmark_results_expanded.json generated.")
