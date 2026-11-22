"""
Pydantic schemas and contracts for AlphaForge AIL-001 Inference Service.
Separates raw model generation from deterministic validation outcomes.
"""

from typing import Dict, Any, List, Optional, Literal
from pydantic import BaseModel, Field

class HealthResponse(BaseModel):
    status: str = "ok"
    service: str = "alphaforge-ail001-inference"
    timestamp: str

class ReadyResponse(BaseModel):
    status: str
    model_loaded: bool
    adapter_loaded: bool
    device: str
    gpu_name: Optional[str] = None
    vram_used_mb: Optional[float] = None
    vram_total_mb: Optional[float] = None

class ModelArtifactInfo(BaseModel):
    base_model: str
    base_revision: str
    quantization: str
    adapter_name: str
    adapter_model_sha256: str
    adapter_config_sha256: str
    status: str

class ExtractionRequest(BaseModel):
    request_id: str = Field(..., description="Unique client request ID")
    task: str = Field("financial_entity_extraction", description="Task identifier")
    text: str = Field(..., min_length=1, description="Financial text to analyze")
    max_new_tokens: Optional[int] = Field(256, ge=16, le=1024)
    temperature: Optional[float] = Field(0.0, ge=0.0, le=1.0)

class ModelMetadata(BaseModel):
    base_revision: str
    adapter: str

class InferenceMetrics(BaseModel):
    status: str
    latency_ms: float
    input_tokens: int
    output_tokens: int

class RawGeneration(BaseModel):
    raw_output: str

class ValidationResult(BaseModel):
    json_valid: bool
    schema_valid: bool
    financial_assertions_valid: bool
    extracted_entities: Optional[Dict[str, Any]] = None
    validation_errors: Optional[List[str]] = None

class ExtractionResponse(BaseModel):
    request_id: str
    trace_id: str
    model: ModelMetadata
    inference: InferenceMetrics
    generation: RawGeneration
    validation: ValidationResult
    disposition: Literal["ACCEPTED", "REJECTED", "UNAVAILABLE"]

# Standalone Output Validation Schemas
class ValidationCandidateRequest(BaseModel):
    request_id: str
    source_text: str
    candidate_entities: Dict[str, Any]
    expected_metrics: Optional[Dict[str, Any]] = None

class ValidationCandidateResponse(BaseModel):
    request_id: str
    trace_id: str
    accepted: bool
    disposition: Literal["ACCEPTED", "REJECTED"]
    unit_mismatch: bool = False
    currency_mismatch: bool = False
    numerical_deviation: bool = False
    details: List[str] = []

# Security Gateway Test Schemas
class GatewayTestRequest(BaseModel):
    test_id: str
    action_type: str
    tool_name: Optional[str] = None
    parameters: Optional[Dict[str, Any]] = None
    permission_scope: Optional[List[str]] = None
    financial_claim: Optional[Dict[str, Any]] = None

class GatewayTestResponse(BaseModel):
    test_id: str
    trace_id: str
    dispatch_allowed: bool
    policy_enforcement: str
    rejection_reason: Optional[str] = None
    fal_triggered: bool = False
    fal_disposition: Optional[str] = None
