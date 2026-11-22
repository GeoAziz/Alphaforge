"""
Deterministic Fact Segmenter and Provenance Span Locator for AlphaForge AIL-001.
Conforms strictly to AF-AIL001-EXTRACTION-ORCHESTRATION-001-FINAL Section 2.1 & 2.2.
Uses Unicode scalar value character indices [start_char, end_char) and document SHA-256.
"""

import re
import hashlib
from decimal import Decimal, InvalidOperation
from typing import List, Dict, Any, Optional
from pydantic import BaseModel, Field

# Supported ontological metrics
SUPPORTED_METRIC_KEYWORDS = {
    "revenue": [r"\brevenues?\b", r"\btotal revenues?\b", r"\btop[- ]line\b", r"\bsales\b"],
    "operating_expenses": [r"\boperating expenses?\b", r"\bopex\b", r"\btotal operating expenses?\b", r"\bexpenses?\b"],
    "operating_income": [r"\boperating income\b", r"\boperating profit\b", r"\bebit\b"],
    "raroc": [r"\braroc\b", r"\brisk[- ]adjusted return on capital\b"],
    "sortino": [r"\bsortino\b", r"\bsortino ratio\b"],
    "cash_flow": [r"\bcash flows?\b", r"\boperating cash flow\b"],
    "capital": [r"\btier 1 capital\b", r"\btotal capital\b", r"\bregulatory capital\b"],
}

# Multiplier mapping to Decimal
SCALE_MULTIPLIERS = {
    "trillion": Decimal("1000000000000"),
    "billion": Decimal("1000000000"),
    "million": Decimal("1000000"),
    "thousand": Decimal("1000"),
    "k": Decimal("1000"),
    "m": Decimal("1000000"),
    "b": Decimal("1000000000"),
    "t": Decimal("1000000000000"),
}

ISO_CURRENCIES = ["USD", "EUR", "GBP", "JPY", "CHF", "CAD", "AUD", "KES", "ZAR", "NGN", "INR", "SGD", "HKD"]
CURRENCY_SYMBOLS = {
    "$": "USD",
    "€": "EUR",
    "£": "GBP",
    "¥": "JPY",
    "₹": "INR",
}

class ProvenanceSpan(BaseModel):
    span_text: str
    start_char: int
    end_char: int
    start_byte: int
    end_byte: int

class SegmentedFact(BaseModel):
    fact_id: str
    metric_id: str
    currency: Optional[str] = None
    raw_scalar: Optional[str] = None
    scale_multiplier: str = "1"
    unit_classification: str = "MONETARY_CURRENCY"
    reporting_period: Optional[str] = None
    source_provenance: ProvenanceSpan
    candidate_prompt: str  # ChatML single-metric prompt tailored for Decision 3

def compute_document_sha256(text: str) -> str:
    """Calculates SHA-256 of UTF-8 encoded text."""
    return hashlib.sha256(text.encode("utf-8")).hexdigest()

def detect_currency(span_text: str, document_text: str) -> Optional[str]:
    """Detects ISO-4217 currency or maps symbols."""
    for curr in ISO_CURRENCIES:
        if re.search(rf"\b{curr}\b", span_text, re.IGNORECASE):
            return curr.upper()
    for sym, curr in CURRENCY_SYMBOLS.items():
        if sym in span_text:
            return curr

    for curr in ISO_CURRENCIES:
        if re.search(rf"\b{curr}\b", document_text, re.IGNORECASE):
            return curr.upper()
    for sym, curr in CURRENCY_SYMBOLS.items():
        if sym in document_text:
            return curr

    return None

def detect_multiplier(span_text: str) -> Decimal:
    """Detects scale multiplier words in span text."""
    lower = span_text.lower()
    for word, mult in SCALE_MULTIPLIERS.items():
        if re.search(rf"\b{word}\b", lower):
            return mult
    return Decimal("1")

def detect_period(span_text: str, document_text: str) -> Optional[str]:
    """Detects fiscal year or period e.g. FY2026, FY 2026, Q3 2025, or year following in/of/for."""
    # Check explicit FY / Q patterns in span first
    patterns_explicit = [
        r"\bFY\s*\d{4}\b",
        r"\bQ[1-4]\s*(?:FY)?\s*\d{4}\b",
    ]
    for pat in patterns_explicit:
        m = re.search(pat, span_text, re.IGNORECASE)
        if m:
            return m.group(0).replace(" ", "").upper()

    # Check contextual year in span: "in 2025", "for 2026", "of 2024"
    contextual_pat = r"\b(?:in|for|of|during|ended)\s+((?:19|20)\d{2})\b"
    m_ctx = re.search(contextual_pat, span_text, re.IGNORECASE)
    if m_ctx:
        return m_ctx.group(1).upper()

    # Check document-level explicit patterns
    for pat in patterns_explicit:
        m = re.search(pat, document_text, re.IGNORECASE)
        if m:
            return m.group(0).replace(" ", "").upper()

    # Check document-level contextual year
    m_doc_ctx = re.search(contextual_pat, document_text, re.IGNORECASE)
    if m_doc_ctx:
        return m_doc_ctx.group(1).upper()

    return None

def segment_document(document_text: str) -> List[SegmentedFact]:
    """
    Deterministically segments document into atomic single-metric facts.
    Asserts exact Unicode half-open span slicing:
      document_text[start_char:end_char] == span_text
    """
    facts: List[SegmentedFact] = []

    # 1. Identify clauses / sentences
    clause_splits = re.split(r"(?<=[.;\n])\s+", document_text)

    working_clauses = []
    for c in clause_splits:
        # Check if multiple metrics exist in single sentence
        detected_metrics_in_clause = []
        for metric_id, patterns in SUPPORTED_METRIC_KEYWORDS.items():
            for pat in patterns:
                if re.search(pat, c, re.IGNORECASE):
                    detected_metrics_in_clause.append(metric_id)
                    break
        if len(detected_metrics_in_clause) > 1:
            # Sub-split on coordinating conjunctions and prepositions:
            # ", and", " and ", ", with", " with ", " while ", " against ", " compared to ", ", alongside", " alongside "
            sub_clauses = re.split(
                r"(?:,\s*(?:and|with|while|alongside)|;\s*|\s+(?:and|with|while|against|compared to|alongside)\s+)",
                c,
                flags=re.IGNORECASE
            )
            for sc in sub_clauses:
                sc_str = sc.strip()
                if sc_str:
                    working_clauses.append(sc_str)
        else:
            c_str = c.strip()
            if c_str:
                working_clauses.append(c_str)

    # 2. Match each clause to metric and locate exact span in document_text
    last_found_idx = 0
    fact_counter = 1

    for clause in working_clauses:
        found_metric = None
        for metric_id, patterns in SUPPORTED_METRIC_KEYWORDS.items():
            for pat in patterns:
                if re.search(pat, clause, re.IGNORECASE):
                    found_metric = metric_id
                    break
            if found_metric:
                break

        if not found_metric:
            continue

        has_num = re.search(r"\b\d+(?:\.\d+)?\b", clause)
        if not has_num:
            continue

        start_char = document_text.find(clause, last_found_idx)
        if start_char == -1:
            start_char = document_text.find(clause)
        if start_char == -1:
            continue

        end_char = start_char + len(clause)
        span_text = document_text[start_char:end_char]
        assert span_text == clause, f"Span mismatch: '{span_text}' != '{clause}'"

        last_found_idx = end_char

        encoded_pre = document_text[:start_char].encode("utf-8")
        encoded_span = span_text.encode("utf-8")
        start_byte = len(encoded_pre)
        end_byte = start_byte + len(encoded_span)

        prov = ProvenanceSpan(
            span_text=span_text,
            start_char=start_char,
            end_char=end_char,
            start_byte=start_byte,
            end_byte=end_byte
        )

        curr = detect_currency(span_text, document_text)
        mult = detect_multiplier(span_text)
        period = detect_period(span_text, document_text)

        num_m = re.search(r"\b\d+(?:\.\d+)?\b", span_text)
        raw_scalar = num_m.group(0) if num_m else None

        candidate_prompt = (
            f"Extract the {found_metric.replace('_', ' ')} from the following financial disclosure:\n"
            f"\"{span_text}\""
        )

        unit_class = "MONETARY_CURRENCY"
        if found_metric in ["raroc", "sortino"]:
            unit_class = "FINANCIAL_RATIO"

        fact = SegmentedFact(
            fact_id=f"fact-{fact_counter:03d}",
            metric_id=found_metric,
            currency=curr,
            raw_scalar=raw_scalar,
            scale_multiplier=str(mult),
            unit_classification=unit_class,
            reporting_period=period,
            source_provenance=prov,
            candidate_prompt=candidate_prompt
        )
        facts.append(fact)
        fact_counter += 1

    return facts
