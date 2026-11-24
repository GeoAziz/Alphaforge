import pytest
from cryptography.fernet import Fernet
from backend.ai.finguard.encrypted_vault import EncryptedVaultController

@pytest.fixture(autouse=True)
def ensure_test_vault_and_key(monkeypatch, tmp_path):
    """
    Autouse fixture that provides an isolated synthetic encrypted vault and key
    for tests requiring vault decryption, ensuring the restricted production
    certification vault remains sealed and isolated.
    """
    test_key = Fernet.generate_key()
    fernet = Fernet(test_key)
    
    # Synthetic vault record matching test expectations
    records = [
        {
            "id": "af-market-cert-0001",
            "domain": "af-market",
            "deterministic_ground_truth": {"metric": "1.5"}
        }
    ]
    import json
    payload = "\n".join(json.dumps(r) for r in records).encode("utf-8")
    encrypted_bytes = fernet.encrypt(payload)

    vault_file = tmp_path / "test_isolated_vault.enc"
    with open(vault_file, "wb") as f:
        f.write(encrypted_bytes)

    key_file = "/tmp/test_cert_authority.key"
    with open(key_file, "wb") as f:
        f.write(test_key)

    # Monkeypatch vault path for tests
    monkeypatch.setattr(EncryptedVaultController, "ENCRYPTED_VAULT_PATH", str(vault_file))
