import pytest
from backend.ai.finguard.host_preflight import HostSecurityValidator, HostSecurityPreflightError

def test_host_security_audit_structure():
    """Validates that audit gathers all five required security vectors."""
    report = HostSecurityValidator.audit_environment(enforce_certification_gates=False)
    assert "core_dumps" in report
    assert "swap" in report
    assert "tmpfs" in report
    assert "network" in report
    assert "process_identity" in report
    assert isinstance(report["failures"], list)

def test_host_security_enforcement_raises_on_staging_gaps():
    """
    On staging host (where active swap exists), enforce_certification_gates=True
    must fail closed and raise HostSecurityPreflightError.
    """
    report = HostSecurityValidator.audit_environment(enforce_certification_gates=False)
    if not report["all_gates_passed"]:
        with pytest.raises(HostSecurityPreflightError) as exc_info:
            HostSecurityValidator.audit_environment(enforce_certification_gates=True)
        assert "HOST PREFLIGHT BREACH" in str(exc_info.value)
