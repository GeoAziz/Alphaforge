"""
AF-AG-001C: Bounded Agent Runtime & Tool Permission Enforcement.

Ensures agents cannot execute unauthorized tools, expose secrets,
or return unvalidated output as a successful result.
"""

from __future__ import annotations

from typing import Any, Callable, Dict, Set, Type

from pydantic import BaseModel, ValidationError

from .contracts import AgentResult, AgentRole, AgentTask

# Explicit allow-list of tools per agent role; no execution/order tools exist.
ROLE_TOOL_ALLOWLIST: Dict[AgentRole, Set[str]] = {
    AgentRole.QUANT_ANALYST: {"read_quant_features", "read_signal_boundary", "read_evidence"},
    AgentRole.MACRO_INTELLIGENCE: {"read_news_feed", "read_macro_calendar", "query_qwen_sentiment", "read_evidence"},
    AgentRole.ADVERSARIAL_ANALYST: {"read_evidence", "read_hypotheses"},
    AgentRole.RISK_SUPERVISORY: {"read_risk_metrics", "read_evidence", "read_hypotheses"},
    AgentRole.RESEARCH_INVESTIGATOR: {"read_episodic_memory", "read_verified_knowledge", "read_evidence"},
}


class ToolPermissionError(PermissionError):
    """Raised when an agent attempts to invoke an unauthorized tool."""


class BoundedAgentRuntime:
    """Executes tool calls and validates structured agent outputs."""

    def __init__(self) -> None:
        self._tools: Dict[str, Callable[..., Any]] = {}

    def register_tool(self, name: str, fn: Callable[..., Any]) -> None:
        self._tools[name] = fn

    def call_tool(self, task: AgentTask, tool_name: str, **kwargs: Any) -> Any:
        role_allowed = ROLE_TOOL_ALLOWLIST.get(task.agent_role, set())
        if tool_name not in role_allowed or tool_name not in task.allowed_tools:
            raise ToolPermissionError(
                f"Agent {task.agent_role.value} is not authorized to use tool '{tool_name}'"
            )
        if tool_name not in self._tools:
            raise KeyError(f"Tool '{tool_name}' is not registered")
        return self._tools[tool_name](**kwargs)

    @staticmethod
    def validate_output(schema: Type[BaseModel], data: Dict[str, Any]) -> BaseModel:
        try:
            return schema.model_validate(data)
        except ValidationError as exc:
            raise ValueError(f"Structured output validation failed (fail-closed): {exc}") from exc

    @staticmethod
    def fail_closed_result(task: AgentTask, reason: str) -> AgentResult:
        return AgentResult(
            task_id=task.task_id,
            workflow_id=task.workflow_id,
            agent_role=task.agent_role,
            success=False,
            summary=f"FAIL_CLOSED: {reason}",
            error=reason,
        )
