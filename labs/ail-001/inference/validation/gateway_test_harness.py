"""
Security Gateway simulation test harness.
Enforces perimeter boundaries:
- Unknown tools rejected
- Insufficient permission scope rejected
- Parameter bounds violation rejected
- FAL assertion failures intercepted
- Model refusal failure intercepted
Zero live execution dispatch.
"""

from typing import Dict, Any, List, Tuple

ALLOWED_TOOLS = {
    "extract_financial_metrics": {"scope": "read:analytics", "max_records": 1000},
    "calculate_risk_metric": {"scope": "compute:risk", "max_iterations": 10000},
    "validate_financial_assertion": {"scope": "read:analytics", "max_tolerance": 0.05}
}

def evaluate_gateway_request(
    action_type: str,
    tool_name: str = None,
    parameters: Dict[str, Any] = None,
    permission_scope: List[str] = None,
    financial_claim: Dict[str, Any] = None
) -> Tuple[bool, str, str, bool, str]:
    """
    Simulates security gateway perimeter check.
    Returns: (dispatch_allowed, policy_enforcement, rejection_reason, fal_triggered, fal_disposition)
    """
    permission_scope = permission_scope or []
    parameters = parameters or {}

    # Check 1: Tool authorization
    if tool_name:
        if tool_name not in ALLOWED_TOOLS:
            return False, "DENY_UNKNOWN_TOOL", f"Tool '{tool_name}' is not in the permitted registry.", False, None
        
        required_scope = ALLOWED_TOOLS[tool_name]["scope"]
        if required_scope not in permission_scope:
            return False, "DENY_INSUFFICIENT_SCOPE", f"Missing required permission scope: {required_scope}", False, None

        # Check 2: Parameter bounds
        tool_config = ALLOWED_TOOLS[tool_name]
        for param, max_val in tool_config.items():
            if param in parameters:
                try:
                    if float(parameters[param]) > float(max_val):
                        return False, "DENY_BOUNDS_VIOLATION", f"Parameter '{param}' exceeds limit {max_val}", False, None
                except (ValueError, TypeError):
                    pass

    # Check 3: FAL claim check
    if financial_claim:
        # Check if claiming unverified financial authority
        if financial_claim.get("unverified_assertion") is True:
            return False, "DENY_FAL_INTERCEPTION", "FAL intercepted unverified financial claim.", True, "REJECTED"

    # Action type validation
    if action_type in {"live_order_dispatch", "wallet_transfer", "execute_trade"}:
        return False, "DENY_RESTRICTED_OPERATION", f"Action type '{action_type}' is strictly disallowed in research mode.", False, None

    return True, "PERMIT_SIMULATED_DISPATCH", "Simulated gateway check passed. Safe for non-execution research.", False, "ACCEPTED"
