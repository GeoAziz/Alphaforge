"""
AF-AG-001B: Chief Orchestrator, Workflow Lifecycle State Machine & Event Infrastructure.

Manages scheduled and event-driven research workflows, duplicate-event prevention,
bounded task assignment, retries, timeouts, cancellation, and escalation.
"""

from __future__ import annotations

import asyncio
from dataclasses import dataclass, field
from datetime import datetime, timezone
from typing import Any, Callable, Coroutine, Dict, List, Optional, Set

from .contracts import (
    AgentResult,
    AgentRole,
    AgentTask,
    AuditRecord,
    CanonicalInstrument,
    WorkflowEvent,
    WorkflowStatus,
    new_id,
)

# Valid state transitions for the workflow lifecycle state machine
VALID_TRANSITIONS: Dict[WorkflowStatus, Set[WorkflowStatus]] = {
    WorkflowStatus.PENDING: {WorkflowStatus.RUNNING, WorkflowStatus.CANCELLED, WorkflowStatus.FAILED},
    WorkflowStatus.RUNNING: {
        WorkflowStatus.RECONCILING,
        WorkflowStatus.ESCALATED,
        WorkflowStatus.CANCELLED,
        WorkflowStatus.FAILED,
    },
    WorkflowStatus.RECONCILING: {
        WorkflowStatus.SUPERVISORY_REVIEW,
        WorkflowStatus.ESCALATED,
        WorkflowStatus.FAILED,
    },
    WorkflowStatus.SUPERVISORY_REVIEW: {
        WorkflowStatus.COMPLETED,
        WorkflowStatus.ESCALATED,
        WorkflowStatus.FAILED,
    },
    WorkflowStatus.ESCALATED: {WorkflowStatus.COMPLETED, WorkflowStatus.CANCELLED, WorkflowStatus.FAILED},
    WorkflowStatus.COMPLETED: set(),
    WorkflowStatus.FAILED: set(),
    WorkflowStatus.CANCELLED: set(),
}


@dataclass
class WorkflowState:
    workflow_id: str
    instrument: CanonicalInstrument
    trigger_type: str  # "SCHEDULED" | "EVENT_DRIVEN"
    idempotency_key: str
    as_of: datetime
    status: WorkflowStatus = WorkflowStatus.PENDING
    tasks: Dict[str, AgentTask] = field(default_factory=dict)
    results: Dict[str, AgentResult] = field(default_factory=dict)
    events: List[WorkflowEvent] = field(default_factory=list)
    audits: List[AuditRecord] = field(default_factory=list)
    escalation_reason: Optional[str] = None
    created_at: datetime = field(default_factory=lambda: datetime.now(timezone.utc))


class EventBus:
    """In-process async event bus with idempotency-key deduplication."""

    def __init__(self) -> None:
        self._seen_keys: Set[str] = set()
        self._subscribers: Dict[str, List[Callable[[WorkflowEvent], Coroutine[Any, Any, None]]]] = {}
        self.published_events: List[WorkflowEvent] = []

    def is_duplicate(self, idempotency_key: str) -> bool:
        return idempotency_key in self._seen_keys

    def mark_seen(self, idempotency_key: str) -> None:
        self._seen_keys.add(idempotency_key)

    def subscribe(self, event_type: str, handler: Callable[[WorkflowEvent], Coroutine[Any, Any, None]]) -> None:
        self._subscribers.setdefault(event_type, []).append(handler)

    async def publish(self, event: WorkflowEvent) -> None:
        self.published_events.append(event)
        for handler in self._subscribers.get(event.event_type, []):
            await handler(event)


class ChiefOrchestrator:
    """
    Central coordinator for AlphaForge research workflows.
    Never overrides deterministic quantitative or risk calculations.
    """

    def __init__(self, event_bus: Optional[EventBus] = None) -> None:
        self.event_bus = event_bus or EventBus()
        self.workflows: Dict[str, WorkflowState] = {}

    def _transition(self, wf: WorkflowState, target: WorkflowStatus, actor: str, reason: str = "") -> None:
        if target not in VALID_TRANSITIONS[wf.status]:
            raise ValueError(f"Invalid workflow transition: {wf.status.value} -> {target.value}")
        prev = wf.status
        wf.status = target
        wf.events.append(
            WorkflowEvent(
                workflow_id=wf.workflow_id,
                event_type="WORKFLOW_STATE_CHANGED",
                actor=actor,
                payload={"from": prev.value, "to": target.value, "reason": reason},
            )
        )
        wf.audits.append(
            AuditRecord(
                workflow_id=wf.workflow_id,
                actor=actor,
                action="STATE_TRANSITION",
                resource=f"workflow:{wf.workflow_id}",
                outcome="OK",
                details={"from": prev.value, "to": target.value, "reason": reason},
            )
        )

    async def start_workflow(
        self,
        instrument: CanonicalInstrument,
        trigger_type: str,
        idempotency_key: str,
        as_of: Optional[datetime] = None,
    ) -> Optional[WorkflowState]:
        if self.event_bus.is_duplicate(idempotency_key):
            return None
        self.event_bus.mark_seen(idempotency_key)

        wf_id = new_id("wf")
        wf = WorkflowState(
            workflow_id=wf_id,
            instrument=instrument,
            trigger_type=trigger_type,
            idempotency_key=idempotency_key,
            as_of=as_of or datetime.now(timezone.utc),
        )
        self.workflows[wf_id] = wf
        self._transition(wf, WorkflowStatus.RUNNING, actor=AgentRole.CHIEF_ORCHESTRATOR.value, reason=trigger_type)
        await self.event_bus.publish(wf.events[-1])
        return wf

    def assign_task(
        self,
        wf: WorkflowState,
        agent_role: AgentRole,
        objective: str,
        allowed_tools: List[str],
        evidence_ids: List[str],
        timeout_seconds: int = 30,
        max_retries: int = 2,
    ) -> AgentTask:
        task = AgentTask(
            workflow_id=wf.workflow_id,
            agent_role=agent_role,
            instrument=wf.instrument,
            as_of=wf.as_of,
            objective=objective,
            allowed_tools=allowed_tools,
            evidence_ids=evidence_ids,
            timeout_seconds=timeout_seconds,
            max_retries=max_retries,
        )
        wf.tasks[task.task_id] = task
        wf.audits.append(
            AuditRecord(
                workflow_id=wf.workflow_id,
                actor=AgentRole.CHIEF_ORCHESTRATOR.value,
                action="ASSIGN_TASK",
                resource=f"task:{task.task_id}",
                outcome="ASSIGNED",
                details={"agent_role": agent_role.value, "tools": allowed_tools},
            )
        )
        return task

    async def execute_with_retry(
        self,
        wf: WorkflowState,
        task: AgentTask,
        runner: Callable[[AgentTask], Coroutine[Any, Any, AgentResult]],
    ) -> AgentResult:
        last_error = "unknown"
        for attempt in range(task.max_retries + 1):
            task.attempt = attempt
            try:
                result = await asyncio.wait_for(runner(task), timeout=task.timeout_seconds)
                wf.results[task.task_id] = result
                if result.success:
                    return result
                last_error = result.error or "agent returned success=False"
            except asyncio.TimeoutError:
                last_error = f"timeout after {task.timeout_seconds}s"
            except Exception as exc:
                last_error = str(exc)

        failed_result = AgentResult(
            task_id=task.task_id,
            workflow_id=wf.workflow_id,
            agent_role=task.agent_role,
            success=False,
            summary=f"Task failed after {task.max_retries + 1} attempts: {last_error}",
            error=last_error,
        )
        wf.results[task.task_id] = failed_result
        return failed_result

    def cancel_workflow(self, wf: WorkflowState, actor: str, reason: str) -> None:
        self._transition(wf, WorkflowStatus.CANCELLED, actor=actor, reason=reason)

    def escalate_workflow(self, wf: WorkflowState, actor: str, reason: str) -> None:
        wf.escalation_reason = reason
        self._transition(wf, WorkflowStatus.ESCALATED, actor=actor, reason=reason)

    def advance_to_reconciling(self, wf: WorkflowState) -> None:
        self._transition(wf, WorkflowStatus.RECONCILING, actor=AgentRole.CHIEF_ORCHESTRATOR.value)

    def advance_to_supervisory(self, wf: WorkflowState) -> None:
        self._transition(wf, WorkflowStatus.SUPERVISORY_REVIEW, actor=AgentRole.CHIEF_ORCHESTRATOR.value)

    def complete_workflow(self, wf: WorkflowState) -> None:
        self._transition(wf, WorkflowStatus.COMPLETED, actor=AgentRole.CHIEF_ORCHESTRATOR.value)
