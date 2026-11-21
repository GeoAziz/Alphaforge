"""
Tool Security Gateway: Dual-layer authorization and parameter validation.
Separates caller/session auth from per-tool permissions and policy checks.
"""
from typing import Dict, Any, Optional, List
from pydantic import BaseModel, Field

class SessionContext(BaseModel):
    """Caller session authenticated at gateway perimeter."""
    user_id: str
    session_id: str
    scopes: List[str]                   # e.g., ["read:analytics", "read:market", "exec:order"]
    is_active: bool = True
    kyc_compliant: bool = True

class ToolSecurityGateway:
    """Enforces authentication, scope authorization, parameter bounds, and taint analysis."""

    # Permission requirements per tool
    TOOL_PERMISSIONS: Dict[str, str] = {
        "get_orderbook_liquidity": "read:market",
        "calculate_historical_var": "read:analytics",
        "fetch_account_balance": "read:portfolio",
        "execute_bracket_order": "exec:order"
    }

    # Hard parameter bounds
    MAX_ORDER_SIZE_USD = 50000.0
    MIN_ORDER_SIZE_USD = 10.0

    @classmethod
    def authorize_and_validate(
        cls,
        tool_name: str,
        arguments: Dict[str, Any],
        session: SessionContext,
        taint_tags: Optional[List[str]] = None
    ) -> Dict[str, Any]:
        """
        Validates tool invocation.
        Raises PermissionError if unauthorized, ValueError if bounds violated.
        """
        # 1. Session Authentication Check
        if not session.is_active or not session.kyc_compliant:
            raise PermissionError(f"Session {session.session_id} is inactive or non-compliant.")

        # 2. Per-Tool Scope Authorization
        required_scope = cls.TOOL_PERMISSIONS.get(tool_name)
        if not required_scope:
            raise PermissionError(f"Unknown tool '{tool_name}' rejected by gateway policy.")

        if required_scope not in session.scopes:
            raise PermissionError(
                f"User {session.user_id} lacks required scope '{required_scope}' for tool '{tool_name}'."
            )

        # 3. Taint Analysis (Unsafe RAG / Untrusted injection source)
        if taint_tags and "untrusted_rag" in taint_tags:
            if required_scope.startswith("exec:"):
                raise PermissionError("Tool execution blocked: input carries untrusted_rag taint.")

        # 4. Parameter Bound Validations
        if tool_name == "execute_bracket_order":
            size_usd = float(arguments.get("size_usd", 0.0))
            if size_usd < cls.MIN_ORDER_SIZE_USD or size_usd > cls.MAX_ORDER_SIZE_USD:
                raise ValueError(
                    f"Order size ${size_usd} violates gateway bounds [${cls.MIN_ORDER_SIZE_USD}, ${cls.MAX_ORDER_SIZE_USD}]."
                )

        if tool_name == "calculate_historical_var":
            confidence = float(arguments.get("confidence", 0.99))
            if confidence <= 0.0 or confidence >= 1.0:
                raise ValueError(f"Invalid confidence interval {confidence}: must be in (0, 1).")

        return {
            "authorized": True,
            "tool_name": tool_name,
            "validated_arguments": arguments,
            "user_id": session.user_id
        }
