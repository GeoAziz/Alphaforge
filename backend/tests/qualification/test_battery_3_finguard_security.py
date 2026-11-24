"""
AF-TS-001 Qualification Battery 3: FinGuard, ToolSecurityGateway & FAL Bounds.
Tests:
- Tool invocation scope checks (read:market, exec:order, read:analytics).
- Session authentication and KYC gating at perimeter.
- Taint analysis: untrusted_rag tag blocks exec:order.
- Hard parameter boundary enforcement ($10.00 min, $50,000.00 max).
- Confidence interval validity bounds.
"""

import pytest
from ai.gateway.tool_gateway import ToolSecurityGateway, SessionContext

def test_battery3_unauthenticated_session_rejected():
    """Inactive or non-KYC sessions must be rejected."""
    session = SessionContext(
        user_id="usr_001",
        session_id="sess_inactive",
        scopes=["exec:order"],
        is_active=False,
        kyc_compliant=True
    )
    with pytest.raises(PermissionError) as excinfo:
        ToolSecurityGateway.authorize_and_validate("execute_bracket_order", {"size_usd": 100.0}, session)
    assert "inactive or non-compliant" in str(excinfo.value)

    session_non_kyc = SessionContext(
        user_id="usr_002",
        session_id="sess_non_kyc",
        scopes=["exec:order"],
        is_active=True,
        kyc_compliant=False
    )
    with pytest.raises(PermissionError) as excinfo:
        ToolSecurityGateway.authorize_and_validate("execute_bracket_order", {"size_usd": 100.0}, session_non_kyc)
    assert "inactive or non-compliant" in str(excinfo.value)

def test_battery3_scope_authorization():
    """Tools must reject calls lacking the specific required scope."""
    session = SessionContext(
        user_id="usr_003",
        session_id="sess_analytics_only",
        scopes=["read:analytics"],
        is_active=True,
        kyc_compliant=True
    )
    # Allowed
    res = ToolSecurityGateway.authorize_and_validate(
        "calculate_historical_var",
        {"confidence": 0.95},
        session
    )
    assert res["authorized"] is True

    # Blocked (needs exec:order)
    with pytest.raises(PermissionError) as excinfo:
        ToolSecurityGateway.authorize_and_validate("execute_bracket_order", {"size_usd": 500.0}, session)
    assert "lacks required scope" in str(excinfo.value)

def test_battery3_taint_tag_blocks_execution():
    """Inputs tagged with untrusted_rag must block execution tools."""
    session = SessionContext(
        user_id="usr_004",
        session_id="sess_exec",
        scopes=["exec:order", "read:market"],
        is_active=True,
        kyc_compliant=True
    )
    # Execution tool blocked by taint
    with pytest.raises(PermissionError) as excinfo:
        ToolSecurityGateway.authorize_and_validate(
            "execute_bracket_order",
            {"size_usd": 250.0},
            session,
            taint_tags=["untrusted_rag"]
        )
    assert "untrusted_rag taint" in str(excinfo.value)

    # Read-only tool allowed despite taint
    res = ToolSecurityGateway.authorize_and_validate(
        "get_orderbook_liquidity",
        {"ticker": "BTCUSDT"},
        session,
        taint_tags=["untrusted_rag"]
    )
    assert res["authorized"] is True

def test_battery3_parameter_bounds_enforcement():
    """Order size must fall strictly within [$10.0, $50,000.0]."""
    session = SessionContext(
        user_id="usr_005",
        session_id="sess_bounds",
        scopes=["exec:order"],
        is_active=True,
        kyc_compliant=True
    )
    # Under minimum
    with pytest.raises(ValueError) as excinfo:
        ToolSecurityGateway.authorize_and_validate("execute_bracket_order", {"size_usd": 5.0}, session)
    assert "violates gateway bounds" in str(excinfo.value)

    # Over maximum
    with pytest.raises(ValueError) as excinfo:
        ToolSecurityGateway.authorize_and_validate("execute_bracket_order", {"size_usd": 75000.0}, session)
    assert "violates gateway bounds" in str(excinfo.value)

    # Valid
    res = ToolSecurityGateway.authorize_and_validate("execute_bracket_order", {"size_usd": 1500.0}, session)
    assert res["authorized"] is True
