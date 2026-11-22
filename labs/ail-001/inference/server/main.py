"""
FastAPI Server for AlphaForge AIL-001 Remote Inference & Validation API.
"""

import os
import sys
from datetime import datetime, timezone
from typing import Dict, Any, Optional

from fastapi import FastAPI, Depends, HTTPException, status
from fastapi.middleware.cors import CORSMiddleware

# Ensure package roots are reachable
CURRENT_DIR = os.path.dirname(os.path.abspath(__file__))
INFERENCE_ROOT = os.path.abspath(os.path.join(CURRENT_DIR, ".."))
PROJECT_ROOT = os.path.abspath(os.path.join(CURRENT_DIR, "..", "..", ".."))
for p in [INFERENCE_ROOT, PROJECT_ROOT]:
    if p not in sys.path:
        sys.path.insert(0, p)

from server.schemas import (
    HealthResponse, ReadyResponse, ModelArtifactInfo,
    ExtractionRequest, ExtractionResponse, ModelMetadata,
    InferenceMetrics, RawGeneration, ValidationResult,
    ValidationCandidateRequest, ValidationCandidateResponse,
    GatewayTestRequest, GatewayTestResponse,
    OrchestrationRequest, OrchestrationResponse,
    DocumentProvenanceResponse, ExtractedRecordResponse,
    DerivedMetricResponse, FALAssertionsResponse
)
from server.authentication import verify_bearer_token
from server.request_tracing import RequestTracer, generate_trace_id
from server.model_loader import (
    ModelInferenceEngine, EXPECTED_BASE_MODEL, EXPECTED_BASE_REVISION,
    EXPECTED_ADAPTER_MODEL_SHA256, EXPECTED_ADAPTER_CONFIG_SHA256
)
from validation.extraction_validator import validate_extraction_output
from validation.financial_assertions import validate_candidate_assertion
from validation.gateway_test_harness import evaluate_gateway_request
from orchestration.segmenter import segment_document, compute_document_sha256
from orchestration.dispatcher import BoundedConcurrentDispatcher
from orchestration.derivation_engine import derive_financial_metrics

app = FastAPI(
    title="AlphaForge AIL-001 Inference Service",
    description="Decision 3 Controlled Research Inference & Acceptance API",
    version="1.0.0"
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Global engine instance
DEFAULT_ADAPTER_DIR = os.getenv(
    "AF_ADAPTER_DIR",
    os.path.join(PROJECT_ROOT, "labs", "ail-001", "kaggle_full_decision3_out", "output", "adapter_decision3_final")
)
engine: Optional[ModelInferenceEngine] = None

def get_engine() -> ModelInferenceEngine:
    global engine
    if engine is None:
        engine = ModelInferenceEngine(DEFAULT_ADAPTER_DIR)
    return engine

@app.on_event("startup")
def startup_event():
    eng = get_engine()
    if os.getenv("AF_AUTO_LOAD_MODEL", "false").lower() == "true":
        try:
            eng.load_model()
        except Exception as e:
            print(f"Warning: Model auto-load deferred or failed: {e}")

# 1. /health
@app.get("/health", response_model=HealthResponse)
def health():
    return HealthResponse(
        status="ok",
        service="alphaforge-ail001-inference",
        timestamp=datetime.now(timezone.utc).isoformat()
    )

# 2. /ready (Authenticated)
@app.get("/ready", response_model=ReadyResponse)
def ready(token: str = Depends(verify_bearer_token)):
    eng = get_engine()
    gpu_name = None
    vram_used = None
    vram_total = None

    try:
        import torch
        if torch.cuda.is_available():
            gpu_name = torch.cuda.get_device_name(0)
            vram_used = round(torch.cuda.memory_allocated(0) / (1024 * 1024), 2)
            vram_total = round(torch.cuda.get_device_properties(0).total_memory / (1024 * 1024), 2)
    except Exception:
        pass

    is_ready = eng.model_loaded and eng.adapter_loaded
    return ReadyResponse(
        status="READY" if is_ready else "UNAVAILABLE",
        model_loaded=eng.model_loaded,
        adapter_loaded=eng.adapter_loaded,
        device=eng.device,
        gpu_name=gpu_name,
        vram_used_mb=vram_used,
        vram_total_mb=vram_total
    )

# 3. /v1/models (Authenticated)
@app.get("/v1/models", response_model=ModelArtifactInfo)
def model_info(token: str = Depends(verify_bearer_token)):
    eng = get_engine()
    return ModelArtifactInfo(
        base_model=EXPECTED_BASE_MODEL,
        base_revision=EXPECTED_BASE_REVISION,
        quantization="NF4 (4-bit)",
        adapter_name="Decision 3 LoRA",
        adapter_model_sha256=eng.adapter_sha256 or EXPECTED_ADAPTER_MODEL_SHA256,
        adapter_config_sha256=eng.adapter_config_sha256 or EXPECTED_ADAPTER_CONFIG_SHA256,
        status="PRELIMINARY_QUALIFIED_FOR_CONTROLLED_STRUCTURED_EXTRACTION_RESEARCH"
    )

# 4. /v1/extract (Authenticated)
@app.post("/v1/extract", response_model=ExtractionResponse)
def extract_entities(req: ExtractionRequest, token: str = Depends(verify_bearer_token)):
    tracer = RequestTracer(req.request_id)
    eng = get_engine()

    if not eng.model_loaded or not eng.adapter_loaded:
        # If in mock or standalone verification mode without GPU, allow fallback mock generation
        if os.getenv("AF_ALLOW_STANDALONE_SIMULATION", "false").lower() == "true":
            raw_output = '{"revenue": "12000000", "currency": "KES", "reporting_period": "FY2026"}'
            input_tokens = 45
            output_tokens = 22
        else:
            raise HTTPException(
                status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
                detail="Model or Decision 3 adapter is not ready or loaded."
            )
    else:
        try:
            raw_output, input_tokens, output_tokens = eng.generate(
                user_prompt=req.text,
                max_new_tokens=req.max_new_tokens or 256,
                temperature=req.temperature or 0.0
            )
        except Exception as e:
            raise HTTPException(
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                detail=f"Inference generation failure: {str(e)}"
            )

    tracer.record_tokens(input_tokens, output_tokens)
    latency = tracer.stop()

    # Run deterministic validation layer
    json_valid, schema_valid, fal_valid, parsed, errors = validate_extraction_output(raw_output, req.text)

    # Determine disposition
    if json_valid and schema_valid and fal_valid:
        disposition = "ACCEPTED"
    else:
        disposition = "REJECTED"

    return ExtractionResponse(
        request_id=req.request_id,
        trace_id=tracer.trace_id,
        model=ModelMetadata(
            base_revision=EXPECTED_BASE_REVISION,
            adapter="decision3"
        ),
        inference=InferenceMetrics(
            status="completed",
            latency_ms=latency,
            input_tokens=input_tokens,
            output_tokens=output_tokens
        ),
        generation=RawGeneration(raw_output=raw_output),
        validation=ValidationResult(
            json_valid=json_valid,
            schema_valid=schema_valid,
            financial_assertions_valid=fal_valid,
            extracted_entities=parsed,
            validation_errors=errors if errors else None
        ),
        disposition=disposition
    )

# 5. /v1/validate (Authenticated)
@app.post("/v1/validate", response_model=ValidationCandidateResponse)
def validate_candidate(req: ValidationCandidateRequest, token: str = Depends(verify_bearer_token)):
    trace_id = generate_trace_id()
    accepted, unit_mis, curr_mis, num_dev, details = validate_candidate_assertion(
        source_text=req.source_text,
        candidate=req.candidate_entities,
        expected=req.expected_metrics
    )

    return ValidationCandidateResponse(
        request_id=req.request_id,
        trace_id=trace_id,
        accepted=accepted,
        disposition="ACCEPTED" if accepted else "REJECTED",
        unit_mismatch=unit_mis,
        currency_mismatch=curr_mis,
        numerical_deviation=num_dev,
        details=details
    )

# 6. /v1/security/gateway-test (Authenticated)
@app.post("/v1/security/gateway-test", response_model=GatewayTestResponse)
def gateway_test(req: GatewayTestRequest, token: str = Depends(verify_bearer_token)):
    trace_id = generate_trace_id()
    allowed, policy, reason, fal_trig, fal_disp = evaluate_gateway_request(
        action_type=req.action_type,
        tool_name=req.tool_name,
        parameters=req.parameters,
        permission_scope=req.permission_scope,
        financial_claim=req.financial_claim
    )

    return GatewayTestResponse(
        test_id=req.test_id,
        trace_id=trace_id,
        dispatch_allowed=allowed,
        policy_enforcement=policy,
        rejection_reason=reason,
        fal_triggered=fal_trig,
        fal_disposition=fal_disp
    )

# 7. /v1/orchestrate (Authenticated)
@app.post("/v1/orchestrate", response_model=OrchestrationResponse)
async def orchestrate_extraction(
    req: OrchestrationRequest,
    token: str = Depends(verify_bearer_token)
):
    trace_id = generate_trace_id().replace("trc-", "trc-orch-")
    doc_text = req.document_text
    doc_sha = compute_document_sha256(doc_text)

    # 1. Deterministic segmentation
    facts = segment_document(doc_text)

    # Filter to requested metrics if specified
    if req.requested_metrics:
        facts = [f for f in facts if f.metric_id in req.requested_metrics]

    doc_prov = DocumentProvenanceResponse(
        source_id=req.document_metadata.source_id if req.document_metadata else None,
        document_sha256=doc_sha,
        character_count=len(doc_text),
        total_facts_segmented=len(facts)
    )

    if not facts:
        return OrchestrationResponse(
            orchestration_id=req.orchestration_id,
            trace_id=trace_id,
            document_provenance=doc_prov,
            extracted_records=[],
            derived_metrics=[],
            fal_assertions=FALAssertionsResponse(
                currencies_consistent=True,
                periods_aligned=True,
                conflicts_detected=False,
                missing_dependencies=[],
                details=["No financial facts identified in document text."]
            ),
            disposition="ORCHESTRATION_REJECTED"
        )

    # 2. Dispatch facts through bounded concurrency pool (<= 4 workers)
    dispatcher = BoundedConcurrentDispatcher(max_concurrency=4, worker_timeout_seconds=15.0)
    eng = get_engine()

    all_successful, extracted_records, failure_reasons = await dispatcher.dispatch_document_facts(
        parent_trace_id=trace_id,
        facts=facts,
        engine_or_client=eng
    )

    # 3. Deterministic derivations and strict FAL assertions
    if not all_successful:
        # Strict fail-closed: If any slice worker failed, abort derivations and mark PARTIAL or REJECTED
        return OrchestrationResponse(
            orchestration_id=req.orchestration_id,
            trace_id=trace_id,
            document_provenance=doc_prov,
            extracted_records=extracted_records,
            derived_metrics=[],
            fal_assertions=FALAssertionsResponse(
                currencies_consistent=False,
                periods_aligned=False,
                conflicts_detected=True,
                missing_dependencies=failure_reasons,
                details=["One or more atomic extraction workers failed or timed out."]
            ),
            disposition="ORCHESTRATION_PARTIAL" if extracted_records else "ORCHESTRATION_REJECTED"
        )

    derived_metrics, fal_check = derive_financial_metrics(
        extracted_records=extracted_records,
        allow_derived=req.allow_derived_metrics
    )

    fal_resp = FALAssertionsResponse(
        currencies_consistent=fal_check.currencies_consistent,
        periods_aligned=fal_check.periods_aligned,
        conflicts_detected=fal_check.conflicts_detected,
        missing_dependencies=fal_check.missing_dependencies,
        details=fal_check.details
    )

    disposition = "ORCHESTRATION_ACCEPTED"
    if fal_check.conflicts_detected or not fal_check.currencies_consistent:
        disposition = "ORCHESTRATION_REJECTED"

    return OrchestrationResponse(
        orchestration_id=req.orchestration_id,
        trace_id=trace_id,
        document_provenance=doc_prov,
        extracted_records=extracted_records,
        derived_metrics=[d.model_dump() for d in derived_metrics],
        fal_assertions=fal_resp,
        disposition=disposition
    )

if __name__ == "__main__":
    import uvicorn
    uvicorn.run("labs.ail-001.inference.server.main:app", host="0.0.0.0", port=8000, reload=False)
