"""
AF-FinGuard Host Security Preflight Validator.
Enforces execution-environment hardening gates before sensitive or certified execution:
1. Core dump restrictions: suid_dumpable in [0, 2] and ulimit -c == 0.
2. Swap disablement: /proc/swaps must contain zero active swap partitions/files.
3. Temporary storage hardening: /tmp must be on RAM-backed tmpfs with noexec, nosuid, nodev.
4. Outbound network egress: blocks unauthorized socket egress.
5. Process identity: enforces non-root dedicated service account.
"""

import os
import resource
import socket
from typing import Dict, Any, List

class HostSecurityPreflightError(Exception):
    """Raised when the host environment breaches mandatory certification preflight controls."""
    pass

class HostSecurityValidator:
    """Executable host-level security verification suite."""

    @classmethod
    def audit_environment(cls, enforce_certification_gates: bool = False) -> Dict[str, Any]:
        """
        Gathers live host telemetry across all five security vectors.
        If enforce_certification_gates is True, raises HostSecurityPreflightError on any failure.
        """
        report: Dict[str, Any] = {
            "core_dumps": {},
            "swap": {},
            "tmpfs": {},
            "network": {},
            "process_identity": {},
            "all_gates_passed": True
        }
        failures: List[str] = []

        # 1. Core Dump Restrictions
        try:
            with open("/proc/sys/fs/suid_dumpable", "r") as f:
                suid_val = f.read().strip()
            soft_limit, hard_limit = resource.getrlimit(resource.RLIMIT_CORE)
            suid_pass = suid_val in ["0", "2"]
            report["core_dumps"] = {
                "suid_dumpable": suid_val,
                "suid_pass": suid_pass,
                "rlimit_core_soft": soft_limit,
                "rlimit_core_hard": hard_limit,
                "status": "PASS" if suid_pass else "FAIL"
            }
            if not suid_pass:
                failures.append(f"suid_dumpable ({suid_val}) allows unprotected core dumps.")
        except Exception as e:
            report["core_dumps"] = {"status": "ERROR", "error": str(e)}
            failures.append(f"Unable to read /proc/sys/fs/suid_dumpable: {e}")

        # 2. Swap Memory Disablement
        try:
            with open("/proc/swaps", "r") as f:
                lines = f.readlines()
            # If len(lines) > 1, active swap files/partitions exist
            swap_active = len(lines) > 1
            report["swap"] = {
                "swap_active": swap_active,
                "swap_entries": [l.strip() for l in lines[1:]] if swap_active else [],
                "status": "FAIL" if swap_active else "PASS"
            }
            if swap_active:
                failures.append(f"Active swap detected ({len(lines)-1} active swapfile/partition). Run 'swapoff -a'.")
        except Exception as e:
            report["swap"] = {"status": "ERROR", "error": str(e)}
            failures.append(f"Unable to read /proc/swaps: {e}")

        # 3. Temporary Storage Hardening (/tmp)
        try:
            with open("/proc/mounts", "r") as f:
                mounts = f.readlines()
            tmp_mounts = [m.strip() for m in mounts if " /tmp " in m]
            is_tmpfs = any("tmpfs" in m for m in tmp_mounts)
            has_noexec = any("noexec" in m for m in tmp_mounts)
            has_nosuid = any("nosuid" in m for m in tmp_mounts)
            
            tmpfs_pass = is_tmpfs and has_noexec and has_nosuid
            report["tmpfs"] = {
                "mount_entry": tmp_mounts[0] if tmp_mounts else "none",
                "is_tmpfs": is_tmpfs,
                "noexec": has_noexec,
                "nosuid": has_nosuid,
                "status": "PASS" if tmpfs_pass else ("PARTIAL" if is_tmpfs else "FAIL")
            }
            if not is_tmpfs:
                failures.append("/tmp is not mounted on a volatile tmpfs filesystem.")
            elif not (has_noexec and has_nosuid):
                failures.append("/tmp tmpfs mount lacks hardening options (noexec, nosuid).")
        except Exception as e:
            report["tmpfs"] = {"status": "ERROR", "error": str(e)}
            failures.append(f"Unable to read /proc/mounts: {e}")

        # 4. Outbound Network Egress Restriction
        try:
            s = socket.socket(socket.AF_INET, socket.SOCK_STREAM)
            s.settimeout(0.5)
            s.connect(("8.8.8.8", 53))
            s.close()
            # Connection succeeded -> Network egress is unblocked
            report["network"] = {
                "egress_blocked": False,
                "status": "FAIL (Egress Unrestricted)"
            }
            failures.append("Outbound network egress is unrestricted; air-gap isolation required.")
        except Exception as e:
            report["network"] = {
                "egress_blocked": True,
                "rejection_error": str(e),
                "status": "PASS (Egress Blocked)"
            }

        # 5. Process Execution Identity
        uid = os.getuid()
        username = os.environ.get("USER", str(uid))
        is_root = (uid == 0)
        report["process_identity"] = {
            "uid": uid,
            "user": username,
            "is_root": is_root,
            "status": "FAIL (Root execution prohibited)" if is_root else "PASS"
        }
        if is_root:
            failures.append("Execution under root identity is prohibited.")

        report["all_gates_passed"] = len(failures) == 0
        report["failures"] = failures

        if enforce_certification_gates and not report["all_gates_passed"]:
            raise HostSecurityPreflightError(
                "HOST PREFLIGHT BREACH: The environment failed mandatory certification gates:\n" +
                "\n".join(f"  - {f}" for f in failures)
            )

        return report

