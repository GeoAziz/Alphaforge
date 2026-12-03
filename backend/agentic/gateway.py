"""
AF-AG-001C: Model Gateway & Provider Abstraction.

Handles model routing, provider health checks, timeout/fallback policies,
token/cost tracking, and model/prompt version tracking.
"""

from __future__ import annotations

import time
from dataclasses import dataclass, field
from typing import Any, Dict, List, Optional, Protocol


class ModelProvider(Protocol):
    provider_id: str
    model_id: str

    def health_check(self) -> bool: ...
    def generate(self, prompt: str, *, timeout_seconds: int = 30) -> Dict[str, Any]: ...


@dataclass
class DeterministicMockProvider:
    provider_id: str = "deterministic-mock"
    model_id: str = "af-mock-v1"
    healthy: bool = True
    canned_response: Optional[Dict[str, Any]] = None

    def health_check(self) -> bool:
        return self.healthy

    def generate(self, prompt: str, *, timeout_seconds: int = 30) -> Dict[str, Any]:
        if not self.healthy:
            raise RuntimeError(f"Provider {self.provider_id} is unhealthy")
        return {
            "text": "OK",
            "structured": self.canned_response or {"status": "OK"},
            "tokens_used": max(1, len(prompt.split())),
        }


@dataclass
class QwenColabProvider:
    """Live Qwen2.5-7B + Decision 3 provider wrapping ProspectiveWireListener (fail-closed)."""

    colab_url: str
    bearer_token: str = ""
    provider_id: str = "qwen-colab"
    model_id: str = "qwen2.5-7b-decision3"

    def health_check(self) -> bool:
        return bool(self.colab_url.strip())

    def generate(self, prompt: str, *, timeout_seconds: int = 30) -> Dict[str, Any]:
        if not self.health_check():
            raise RuntimeError("COLAB_QWEN_URL is not configured")
        from services.prospective_wire_listener import ProspectiveWireListener

        listener = ProspectiveWireListener(
            colab_base_url=self.colab_url,
            bearer_token=self.bearer_token,
            timeout_seconds=timeout_seconds,
        )
        sentiment, conf = listener.extract_macro_sentiment("MARKET", prompt)
        return {
            "text": sentiment.value,
            "structured": {"sentiment": sentiment.value, "confidence": conf},
            "tokens_used": max(1, len(prompt.split())),
        }


@dataclass
class UsageMetrics:
    total_calls: int = 0
    total_tokens: int = 0
    total_cost_usd: float = 0.0
    failures: int = 0
    by_model: Dict[str, int] = field(default_factory=dict)


class ModelGateway:
    """Controlled internal model gateway with routing, fallback, and cost tracking."""

    COST_PER_1K_TOKENS: Dict[str, float] = {
        "af-mock-v1": 0.0,
        "qwen2.5-7b-decision3": 0.0002,
        "gemini-2.5-pro": 0.0035,
    }

    def __init__(self) -> None:
        self._providers: Dict[str, ModelProvider] = {}
        self._routes: Dict[str, List[str]] = {}
        self.metrics = UsageMetrics()

    def register_provider(self, provider: ModelProvider) -> None:
        self._providers[provider.provider_id] = provider

    def set_route(self, role_or_task: str, provider_ids: List[str]) -> None:
        self._routes[role_or_task] = provider_ids

    def invoke(
        self,
        route_key: str,
        prompt: str,
        *,
        prompt_version: str = "1.0.0",
        timeout_seconds: int = 30,
    ) -> Dict[str, Any]:
        candidates = self._routes.get(route_key) or list(self._providers.keys())
        last_err: Optional[str] = None

        for pid in candidates:
            provider = self._providers.get(pid)
            if provider is None or not provider.health_check():
                continue
            t0 = time.perf_counter()
            try:
                resp = provider.generate(prompt, timeout_seconds=timeout_seconds)
                latency_ms = (time.perf_counter() - t0) * 1000.0
                tokens = int(resp.get("tokens_used", 0))
                cost = (tokens / 1000.0) * self.COST_PER_1K_TOKENS.get(provider.model_id, 0.001)

                self.metrics.total_calls += 1
                self.metrics.total_tokens += tokens
                self.metrics.total_cost_usd += cost
                self.metrics.by_model[provider.model_id] = self.metrics.by_model.get(provider.model_id, 0) + 1

                return {
                    "provider_id": pid,
                    "model_id": provider.model_id,
                    "prompt_version": prompt_version,
                    "tokens_used": tokens,
                    "latency_ms": latency_ms,
                    "structured": resp.get("structured", {}),
                    "text": resp.get("text", ""),
                }
            except Exception as exc:
                self.metrics.failures += 1
                last_err = str(exc)

        raise RuntimeError(f"All providers failed for route '{route_key}': {last_err or 'no healthy providers'}")
