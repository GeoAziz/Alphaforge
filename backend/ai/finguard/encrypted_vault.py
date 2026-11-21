"""
AF-FinGuard Authenticated Encrypted Vault Controller (Fernet / AES-128-CBC + HMAC-SHA256).
Enforces:
1. Cryptographic encryption of the restricted certification vault.
2. Distinct Certification Authority Key custody (never shared with development identity).
3. Access denial logging and negative authorization verification.
4. Sealed unreadable vault at rest for development users.
"""
import os
import json
import base64
import hashlib
from datetime import datetime, timezone
from typing import Dict, Any, Optional
from cryptography.fernet import Fernet, InvalidToken

class EncryptedVaultController:
    """Manages encrypted storage and isolated access to the restricted certification partition."""

    ENCRYPTED_VAULT_PATH = "labs/ail-001/data_expanded/af_fincorpus_expanded_cert.jsonl.enc"
    AUDIT_LOG_PATH = "labs/ail-001/data_expanded/vault_access_audit.log"
    
    # Authorized roles allowed decryption authority
    AUTHORIZED_CERT_ROLES = {"governance:cert_officer", "system:gate3_runner"}

    @classmethod
    def generate_vault_key(cls) -> bytes:
        """Generates a secure 256-bit Fernet key for the certification authority."""
        return Fernet.generate_key()

    @classmethod
    def encrypt_vault_file(cls, plaintext_path: str, cert_key: bytes) -> str:
        """Encrypts plaintext certification records with the certification authority key."""
        f = Fernet(cert_key)
        with open(plaintext_path, "rb") as pf:
            data = pf.read()
        encrypted_bytes = f.encrypt(data)
        with open(cls.ENCRYPTED_VAULT_PATH, "wb") as ef:
            ef.write(encrypted_bytes)
        return hashlib.sha256(encrypted_bytes).hexdigest()

    @classmethod
    def log_access_attempt(cls, identity: str, role: str, purpose: str, decision: str, reason: str):
        """Appends immutable audit record to access log."""
        record = {
            "timestamp": datetime.now(timezone.utc).isoformat(),
            "identity": identity,
            "role": role,
            "purpose": purpose,
            "decision": decision,
            "reason": reason
        }
        with open(cls.AUDIT_LOG_PATH, "a") as log_f:
            log_f.write(json.dumps(record) + "\n")

    @classmethod
    def access_vault_record(
        cls,
        scenario_id: str,
        caller_identity: str,
        role: str,
        cert_decryption_key: Optional[bytes] = None,
        purpose: str = "eval_tune"
    ) -> Dict[str, Any]:
        """
        Attempts to access and decrypt a record in the restricted certification vault.
        Enforces negative access control: developers without key cannot read plaintext.
        """
        # 1. Prohibit dev or tuning purposes
        if purpose in ["eval_tune", "prompt_optimization", "few_shot_selection", "dev_debug"]:
            cls.log_access_attempt(caller_identity, role, purpose, "DENIED", "Prohibited development/tuning purpose")
            raise PermissionError(
                f"Vault Access Denied: Purpose '{purpose}' strictly prohibited on Restricted Certification Vault."
            )

        # 2. Enforce Role Authority
        if role not in cls.AUTHORIZED_CERT_ROLES:
            cls.log_access_attempt(caller_identity, role, purpose, "DENIED", f"Unauthorized role '{role}'")
            raise PermissionError(
                f"Vault Access Denied: Identity role '{role}' lacks certification authority."
            )

        # 3. Enforce Cryptographic Key Custody
        if not cert_decryption_key:
            cls.log_access_attempt(caller_identity, role, purpose, "DENIED", "Missing certification decryption key")
            raise PermissionError("Vault Access Denied: Caller does not possess certification authority decryption key.")

        try:
            f = Fernet(cert_decryption_key)
            with open(cls.ENCRYPTED_VAULT_PATH, "rb") as ef:
                ciphertext = ef.read()
            plaintext_bytes = f.decrypt(ciphertext)
            lines = plaintext_bytes.decode("utf-8").splitlines()
            
            # Find scenario
            for line in lines:
                rec = json.loads(line)
                if rec.get("id") == scenario_id:
                    cls.log_access_attempt(caller_identity, role, purpose, "GRANTED", "Authorized certification access")
                    return rec

            cls.log_access_attempt(caller_identity, role, purpose, "NOT_FOUND", f"Scenario {scenario_id} not in vault")
            raise KeyError(f"Scenario {scenario_id} not found in vault.")

        except InvalidToken:
            cls.log_access_attempt(caller_identity, role, purpose, "DENIED", "Cryptographic key invalid/token corrupt")
            raise PermissionError("Vault Access Denied: Invalid or revoked certification decryption key.")
