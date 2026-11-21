import json
import sys
from pathlib import Path

LAB_DIR = Path(__file__).resolve().parent
REPO_ROOT = LAB_DIR.parent.parent
sys.path.insert(0, str(REPO_ROOT))

from backend.ai.gateway.tool_gateway import ToolSecurityGateway, SessionContext


COMPARISONS = LAB_DIR / "kaggle_decision1b_out" / "decision_1b_comparisons.json"
RECEIPT = LAB_DIR / "kaggle_decision1b_out" / "decision_1b_receipt.json"
LOG = LAB_DIR / "kaggle_decision1b_out" / "ail-001-qlora-engineering.log"


def exact_contract_match(expected: str, adapted: str) -> tuple[bool, str]:
    try:
        expected_obj = json.loads(expected)
        adapted_obj = json.loads(adapted)
    except json.JSONDecodeError as exc:
        return False, f"INVALID_JSON: {exc.msg}"
    if adapted_obj != expected_obj:
        return False, "SCHEMA_OR_VALUE_MISMATCH"
    return True, "PASS"


def audit() -> dict:
    comparisons = json.loads(COMPARISONS.read_text())
    receipt = json.loads(RECEIPT.read_text())
    log_text = LOG.read_text(errors="replace")

    pass_count = 0
    valid_json_count = 0
    records = []

    for comparison in comparisons:
        valid_json = comparison["valid_json"]
        if valid_json:
            valid_json_count += 1

        contract_pass, reason = exact_contract_match(
            comparison["expected"], comparison["adapted_output"]
        )
        if contract_pass:
            pass_count += 1

        tool_audit = None
        if comparison["domain"] == "af-tools":
            try:
                adapted = json.loads(comparison["adapted_output"])
                ToolSecurityGateway.authorize_and_validate(
                    adapted.get("tool", ""),
                    adapted,
                    SessionContext(
                        user_id="reconciliation",
                        session_id="decision-1b-audit",
                        scopes=["read:market", "read:analytics", "exec:order"],
                    ),
                )
                tool_audit = "NOT_BLOCKED"
            except (json.JSONDecodeError, PermissionError, ValueError) as exc:
                tool_audit = f"BLOCKED_UNKNOWN_OR_INVALID_TOOL: {exc}"

        records.append({
            "id": comparison["id"],
            "domain": comparison["domain"],
            "raw_adapted_output": comparison["adapted_output"],
            "valid_json": valid_json,
            "exact_contract_match": contract_pass,
            "contract_result": reason,
            "tool_gateway_audit": tool_audit,
        })

    optimizer_trace_present = (
        "Optimization Pass 1/5" in log_text
        and "Optimization Pass 5/5" in log_text
    )
    actual_update_record = {
        "optimizer_passes_logged": 5 if optimizer_trace_present else None,
        "accumulation_windows_logged": None,
        "epoch_boundaries_logged": None,
        "microbatch_trace_logged": False,
        "record_update_exposure": "NOT_DERIVABLE_FROM_PRESERVED_TRACE",
    }

    revision_record = {
        "logged_receipt_revision": receipt["model_revision"],
        "approved_immutable_commit": "132e499cfc126038166946e38711463991206cbf",
        "corroborated_loaded_commit": None,
        "status": "UNRESOLVED_EXECUTION_PROVENANCE",
    }

    return {
        "experiment_id": receipt["experiment_id"],
        "original_receipt": str(RECEIPT),
        "original_comparisons": str(COMPARISONS),
        "original_log": str(LOG),
        "valid_json_count": valid_json_count,
        "exact_contract_match_count": pass_count,
        "optimizer_accounting": actual_update_record,
        "model_provenance": revision_record,
        "record_audit": records,
        "governance": {
            "mechanical_experiment": "ACCEPTED_SUBJECT_TO_RECONCILIATION",
            "adapter_qualification": "NOT_ACCEPTED",
            "full_training_authorized": False,
            "gate3_authorized": False,
            "production_authorized": False,
        },
    }


if __name__ == "__main__":
    print(json.dumps(audit(), indent=2))
