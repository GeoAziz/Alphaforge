"""
Unit tests for Model Harness structures and hardware discovery.
"""

from model_harness import discover_hardware, HardwareProfile

def test_hardware_discovery():
    profile = discover_hardware()
    assert isinstance(profile, HardwareProfile)
    assert isinstance(profile.cuda_available, bool)
    assert isinstance(profile.total_memory_mb, float)
    assert isinstance(profile.device_name, str)
