#!/usr/bin/env python3
"""Revalidate the Gate 002 JSON examples against its canonical event schema."""

import json
import re
import sys
from importlib.metadata import version
from pathlib import Path

from jsonschema import Draft202012Validator, FormatChecker


ROOT = Path(__file__).resolve().parents[3]
REPORT = ROOT / "docs/research/af-ext-providers-002/AF-EXT-PROVIDERS-002_CONSOLIDATED_REPORT.md"
SCHEMA = ROOT / "docs/research/af-ext-providers-002/canonical_event.schema.json"


def example_after(report_text: str, heading: str) -> dict:
    try:
        section = report_text.split(f"### {heading}", 1)[1]
    except IndexError as exc:
        raise ValueError(f"Missing example heading: {heading}") from exc
    match = re.search(r"```json\s*(.*?)\s*```", section, re.DOTALL)
    if match is None:
        raise ValueError(f"Missing JSON code block after: {heading}")
    return json.loads(match.group(1))


def main() -> int:
    report_text = REPORT.read_text(encoding="utf-8")
    schema = json.loads(SCHEMA.read_text(encoding="utf-8"))
    Draft202012Validator.check_schema(schema)
    validator = Draft202012Validator(schema, format_checker=FormatChecker())

    examples = (
        ("Canonical Signal Event", example_after(report_text, "Canonical Signal Event")),
        ("Platform Governance Event", example_after(report_text, "Platform Governance Event")),
    )
    for label, payload in examples:
        if not validator.is_valid(payload):
            errors = sorted(validator.iter_errors(payload), key=lambda error: str(error.absolute_path))
            for error in errors:
                print(f"{label}: {list(error.absolute_path)}: {error.message}", file=sys.stderr)
            return 1
        print(f"{label}: PASS")

    signal = dict(examples[0][1])
    probes = (
        ("invalid enum", {**signal, "direction": "UP"}, False),
        ("unknown property", {**signal, "unexpected": True}, False),
        ("invalid date-time", {**signal, "generatedAt": "not-a-time"}, False),
        # This mismatch is currently accepted; see the report's controlled discrepancy.
        ("null source ID with native identity method", {**signal, "sourceEventId": None}, True),
    )
    for label, payload, expected_valid in probes:
        actual_valid = validator.is_valid(payload)
        if actual_valid != expected_valid:
            print(f"Probe {label}: unexpected result", file=sys.stderr)
            return 1
        print(f"Probe {label}: {'ACCEPTED' if actual_valid else 'REJECTED'}")

    print(f"Runtime: Python {sys.version.split()[0]}; jsonschema {version('jsonschema')}")
    print("Schema: PASS (Draft 2020-12)")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
