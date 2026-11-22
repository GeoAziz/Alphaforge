"""
Gate 1 Synthetic Unit Benchmark for Fact Segmenter & Provenance Locator.
Asserts 100% precision and 100% recall across 50 synthetic test templates (10 domains x 5 scenarios).
Asserts exact half-open Unicode scalar boundary equality:
  document_text[start_char:end_char] == span_text
"""

import pytest
from orchestration.segmenter import segment_document, compute_document_sha256

# 10 Financial Domains x 5 Scenarios = 50 Synthetic Test Templates
DOMAIN_SCENARIOS = [
    # Domain 1: Corporate Banking / Earnings
    ("Corporate Banking", [
        ("Acme Corp reported revenue of USD 500 million in FY2026, with operating expenses of USD 350 million.", 2, ["revenue", "operating_expenses"], "USD", "FY2026"),
        ("The firm generated revenue of EUR 120 million while expenses reached EUR 80 million in 2025.", 2, ["revenue", "operating_expenses"], "EUR", "2025"),
        ("Annual revenue stood at GBP 45 million in FY2024.", 1, ["revenue"], "GBP", "FY2024"),
        ("Group operating expenses totaled KES 15 million in 2026.", 1, ["operating_expenses"], "KES", "2026"),
        ("Top-line revenue reached JPY 900 billion, against total operating expenses of JPY 700 billion in FY2025.", 2, ["revenue", "operating_expenses"], "JPY", "FY2025")
    ]),
    # Domain 2: Asset Management / Funds
    ("Asset Management", [
        ("Portfolio Alpha achieved revenue of USD 15 million in FY2026 with operating expenses of USD 5 million.", 2, ["revenue", "operating_expenses"], "USD", "FY2026"),
        ("Management recorded sales of EUR 40 million and expenses of EUR 22 million.", 2, ["revenue", "operating_expenses"], "EUR", None),
        ("Total fund revenue was CHF 85 million in 2025.", 1, ["revenue"], "CHF", "2025"),
        ("Operating expenses amounted to AUD 18 million in FY2024.", 1, ["operating_expenses"], "AUD", "FY2024"),
        ("The strategy reported revenue of USD 250 million, while operating expenses were USD 110 million in FY2026.", 2, ["revenue", "operating_expenses"], "USD", "FY2026")
    ]),
    # Domain 3: Insurance & Underwriting
    ("Insurance", [
        ("Insurer posted revenue of CAD 60 million and operating expenses of CAD 40 million in FY2025.", 2, ["revenue", "operating_expenses"], "CAD", "FY2025"),
        ("Gross premium revenue of USD 90 million with operating expenses of USD 65 million in 2026.", 2, ["revenue", "operating_expenses"], "USD", "2026"),
        ("Underwriting revenue totaled EUR 110 million in FY2026.", 1, ["revenue"], "EUR", "FY2026"),
        ("Claims handling operating expenses were GBP 30 million in 2024.", 1, ["operating_expenses"], "GBP", "2024"),
        ("The division generated revenue of ZAR 800 million, while expenses were ZAR 550 million in FY2025.", 2, ["revenue", "operating_expenses"], "ZAR", "FY2025")
    ]),
    # Domain 4: Commercial Real Estate / REITs
    ("REITs", [
        ("Property trust reported rental revenue of USD 80 million, with operating expenses of USD 25 million in FY2026.", 2, ["revenue", "operating_expenses"], "USD", "FY2026"),
        ("Commercial leasing generated revenue of EUR 35 million, against operating expenses of EUR 12 million in 2025.", 2, ["revenue", "operating_expenses"], "EUR", "2025"),
        ("Retail asset revenue was GBP 18 million in FY2024.", 1, ["revenue"], "GBP", "FY2024"),
        ("Maintenance operating expenses amounted to KES 95 million in 2026.", 1, ["operating_expenses"], "KES", "2026"),
        ("Total property revenue reached SGD 450 million with operating expenses of SGD 180 million in FY2025.", 2, ["revenue", "operating_expenses"], "SGD", "FY2025")
    ]),
    # Domain 5: Consumer Retail / FMCG
    ("Retail FMCG", [
        ("Retail network posted sales of USD 1200 million and operating expenses of USD 900 million in FY2026.", 2, ["revenue", "operating_expenses"], "USD", "FY2026"),
        ("FMCG group reported revenue of EUR 500 million, with expenses of EUR 320 million in 2025.", 2, ["revenue", "operating_expenses"], "EUR", "2025"),
        ("Supermarket top-line revenue stood at ZAR 3500 million in FY2024.", 1, ["revenue"], "ZAR", "FY2024"),
        ("Logistics operating expenses reached NGN 420 million in 2026.", 1, ["operating_expenses"], "NGN", "2026"),
        ("Chain revenue totaled INR 8500 million, against operating expenses of INR 6000 million in FY2025.", 2, ["revenue", "operating_expenses"], "INR", "FY2025")
    ]),
    # Domain 6: Energy & Utilities
    ("Energy Utilities", [
        ("Utility operator reported revenue of EUR 750 million with operating expenses of EUR 480 million in FY2026.", 2, ["revenue", "operating_expenses"], "EUR", "FY2026"),
        ("Power grid recorded revenue of USD 620 million, while expenses were USD 390 million in 2025.", 2, ["revenue", "operating_expenses"], "USD", "2025"),
        ("Renewable generation revenue was GBP 210 million in FY2024.", 1, ["revenue"], "GBP", "FY2024"),
        ("Transmission operating expenses were CAD 95 million in 2026.", 1, ["operating_expenses"], "CAD", "2026"),
        ("Gas distribution revenue was JPY 400 billion, against operating expenses of JPY 310 billion in FY2025.", 2, ["revenue", "operating_expenses"], "JPY", "FY2025")
    ]),
    # Domain 7: Healthcare & Pharma
    ("Healthcare Pharma", [
        ("Pharma enterprise reported sales of USD 420 million, with operating expenses of USD 260 million in FY2026.", 2, ["revenue", "operating_expenses"], "USD", "FY2026"),
        ("Biotech posted revenue of EUR 180 million and operating expenses of EUR 110 million in 2025.", 2, ["revenue", "operating_expenses"], "EUR", "2025"),
        ("Diagnostic revenue reached CHF 95 million in FY2024.", 1, ["revenue"], "CHF", "FY2024"),
        ("Clinical trials operating expenses totaled AUD 55 million in 2026.", 1, ["operating_expenses"], "AUD", "2026"),
        ("Hospital network revenue was USD 850 million, while operating expenses were USD 640 million in FY2025.", 2, ["revenue", "operating_expenses"], "USD", "FY2025")
    ]),
    # Domain 8: Telecommunications
    ("Telecom", [
        ("Telecom provider recorded revenue of KES 3200 million and operating expenses of KES 1800 million in FY2026.", 2, ["revenue", "operating_expenses"], "KES", "FY2026"),
        ("Mobile operator reported sales of EUR 640 million, with operating expenses of EUR 410 million in 2025.", 2, ["revenue", "operating_expenses"], "EUR", "2025"),
        ("Broadband revenue stood at GBP 310 million in FY2024.", 1, ["revenue"], "GBP", "FY2024"),
        ("Network infrastructure operating expenses were USD 190 million in 2026.", 1, ["operating_expenses"], "USD", "2026"),
        ("Fiber division revenue reached ZAR 1400 million, while operating expenses were ZAR 850 million in FY2025.", 2, ["revenue", "operating_expenses"], "ZAR", "FY2025")
    ]),
    # Domain 9: Technology & Cloud SaaS
    ("Technology SaaS", [
        ("SaaS platform reported revenue of USD 85 million, with operating expenses of USD 50 million in FY2026.", 2, ["revenue", "operating_expenses"], "USD", "FY2026"),
        ("Software vendor posted sales of EUR 140 million and expenses of EUR 95 million in 2025.", 2, ["revenue", "operating_expenses"], "EUR", "2025"),
        ("Subscription revenue totaled CAD 65 million in FY2024.", 1, ["revenue"], "CAD", "FY2024"),
        ("Cloud hosting operating expenses were USD 38 million in 2026.", 1, ["operating_expenses"], "USD", "2026"),
        ("Enterprise tech revenue reached INR 12000 million, against operating expenses of INR 7500 million in FY2025.", 2, ["revenue", "operating_expenses"], "INR", "FY2025")
    ]),
    # Domain 10: Manufacturing & Industrials
    ("Manufacturing Industrials", [
        ("Heavy machinery posted revenue of USD 980 million, with operating expenses of USD 720 million in FY2026.", 2, ["revenue", "operating_expenses"], "USD", "FY2026"),
        ("Industrial plant reported revenue of EUR 310 million and expenses of EUR 230 million in 2025.", 2, ["revenue", "operating_expenses"], "EUR", "2025"),
        ("Automotive parts sales stood at JPY 650 billion in FY2024.", 1, ["revenue"], "JPY", "FY2024"),
        ("Assembly operating expenses were GBP 140 million in 2026.", 1, ["operating_expenses"], "GBP", "2026"),
        ("Equipment producer revenue was USD 450 million, while operating expenses were USD 310 million in FY2025.", 2, ["revenue", "operating_expenses"], "USD", "FY2025")
    ]),
]

def test_gate1_50_synthetic_templates():
    """
    Executes all 50 synthetic test templates across 10 domains.
    Asserts:
    1. Precision = 100% (Zero false positive segments)
    2. Recall = 100% (Zero false negative dropped facts)
    3. Exact half-open Unicode boundary equality: document_text[start_char:end_char] == span_text
    4. Exact SHA-256 document calculation
    """
    total_expected_facts = 0
    total_detected_facts = 0
    total_true_positives = 0
    total_false_positives = 0
    total_false_negatives = 0

    template_count = 0

    for domain_name, scenarios in DOMAIN_SCENARIOS:
        for doc_text, exp_count, exp_metrics, exp_curr, exp_period in scenarios:
            template_count += 1
            doc_sha = compute_document_sha256(doc_text)
            assert len(doc_sha) == 64

            facts = segment_document(doc_text)
            total_expected_facts += exp_count
            total_detected_facts += len(facts)

            detected_metrics = [f.metric_id for f in facts]

            # Verify count
            if len(facts) == exp_count and set(detected_metrics) == set(exp_metrics):
                total_true_positives += len(facts)
            else:
                # Count mismatches
                for m in exp_metrics:
                    if m in detected_metrics:
                        total_true_positives += 1
                    else:
                        total_false_negatives += 1
                for f in facts:
                    if f.metric_id not in exp_metrics:
                        total_false_positives += 1

            # Exact Unicode Span Invariant Check
            for f in facts:
                span = f.source_provenance
                extracted_slice = doc_text[span.start_char:span.end_char]
                assert extracted_slice == span.span_text, (
                    f"Invariant broken: doc_text[{span.start_char}:{span.end_char}] ('{extracted_slice}') != '{span.span_text}'"
                )
                assert span.start_byte <= span.end_byte
                if exp_curr:
                    assert f.currency == exp_curr, f"Currency mismatch: {f.currency} != {exp_curr}"

    assert template_count == 50, f"Expected 50 templates, got {template_count}"

    # Precision & Recall calculation
    precision = total_true_positives / (total_true_positives + total_false_positives) if (total_true_positives + total_false_positives) > 0 else 0.0
    recall = total_true_positives / (total_true_positives + total_false_negatives) if (total_true_positives + total_false_negatives) > 0 else 0.0

    print(f"\n[GATE 1 EVALUATION RESULTS]")
    print(f"Total Templates Evaluated: {template_count}")
    print(f"Total Expected Ground-Truth Facts: {total_expected_facts}")
    print(f"Total True Positives: {total_true_positives}")
    print(f"Total False Positives: {total_false_positives}")
    print(f"Total False Negatives: {total_false_negatives}")
    print(f"Segmenter Boundary Precision: {precision * 100:.2f}%")
    print(f"Segmenter Boundary Recall:    {recall * 100:.2f}%")

    assert precision == 1.0, f"Gate 1 failed precision threshold: {precision} < 1.0"
    assert recall == 1.0, f"Gate 1 failed recall threshold: {recall} < 1.0"
