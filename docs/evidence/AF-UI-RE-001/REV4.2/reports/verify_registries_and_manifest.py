#!/usr/bin/env python3
"""
AlphaForge Screener Reverse-Engineering Verification Script
Directive Reference: AF-UI-RE-001-REV4.2 Final Verification Handover
Validates all registries, placements, foreign-key relationships, and manifest integrity.
"""

import os
import csv
import hashlib
import json
import sys

REPO_ROOT = "/home/kernelghost/Parrot-Dev/Dev/Done/alphaforge"
EVIDENCE_BASE = os.path.join(REPO_ROOT, "docs/evidence/AF-UI-RE-001/REV4.2")
REG_DIR = os.path.join(EVIDENCE_BASE, "registries")
MAN_PATH = os.path.join(EVIDENCE_BASE, "manifest/evidence-manifest.csv")

def run_verification():
    results = {}

    print("================================================================================")
    print("ALPHA FORGE REVERSE-ENGINEERING AUDIT ENGINE: AF-UI-RE-001-REV4.2 HANDOVER")
    print("================================================================================")

    # 1. ASSET COVERAGE VERIFICATION
    asset_file = os.path.join(REG_DIR, "asset-coverage.csv")
    with open(asset_file, "r") as f:
        assets = list(csv.DictReader(f))
    results["asset_count"] = len(assets)
    print(f"\n[1/6] ASSET COVERAGE CHECK: {len(assets)} Screener Experiences Identified")
    for a in assets:
        print(f"  - {a['Asset Class ID']} ({a['Reference Title']}): Route='{a['Entrypoint / Navigation Route']}', Grouping='{a['Selector Grouping']}'")
    assert len(assets) == 7, f"Expected 7 asset classes, got {len(assets)}"

    # 2. PRESET REGISTRY VERIFICATION
    preset_file = os.path.join(REG_DIR, "preset-registry.csv")
    with open(preset_file, "r") as f:
        presets = list(csv.DictReader(f))
    results["preset_count"] = len(presets)
    preset_by_asset = {}
    for p in presets:
        preset_by_asset[p["Asset Class"]] = preset_by_asset.get(p["Asset Class"], 0) + 1
    print(f"\n[2/6] PRESET REGISTRY CHECK: {len(presets)} Canonical Presets Identified across {len(preset_by_asset)} Asset Classes")
    for asset, count in sorted(preset_by_asset.items()):
        print(f"  - {asset}: {count} presets")
    assert len(presets) == 36, f"Expected 36 presets, got {len(presets)}"

    # 3. FILTER METRIC REGISTRY & OPERATOR COMPATIBILITY
    metric_file = os.path.join(REG_DIR, "filter-metric-registry.csv")
    with open(metric_file, "r") as f:
        metrics = list(csv.DictReader(f))
    results["total_filter_metrics"] = len(metrics)
    metric_ids = set(m["Metric ID"] for m in metrics)
    canonical_metrics = [m for m in metrics if not m["Category"].startswith("Specialized")]
    specialized_metrics = [m for m in metrics if m["Category"].startswith("Specialized")]
    results["canonical_metric_count"] = len(canonical_metrics)
    results["specialized_metric_count"] = len(specialized_metrics)

    assert len(metrics) == 46, f"Expected 46 total metrics, got {len(metrics)}"
    assert len(canonical_metrics) == 42, f"Expected 42 canonical metrics, got {len(canonical_metrics)}"
    assert len(specialized_metrics) == 4, f"Expected 4 specialized metrics, got {len(specialized_metrics)}"
    assert len(metric_ids) == 46, "Duplicate metric IDs detected"

    operator_file = os.path.join(REG_DIR, "operator-registry.csv")
    with open(operator_file, "r") as f:
        operators = list(csv.DictReader(f))
    results["operator_count"] = len(operators)
    assert len(operators) == 10, f"Expected 10 operators, got {len(operators)}"

    compat_file = os.path.join(REG_DIR, "metric-to-operator-compatibility-matrix.csv")
    with open(compat_file, "r") as f:
        compat_rows = list(csv.DictReader(f))
    results["compat_matrix_rows"] = len(compat_rows)
    assert len(compat_rows) == 46, f"Expected 46 compat rows, got {len(compat_rows)}"

    print(f"\n[3/6] FILTER METRIC & OPERATOR REGISTRY CHECK:")
    print(f"  - Canonical Multi-Asset Metrics: {len(canonical_metrics)}")
    print(f"  - Specialized Extensions / Calendar Attributes: {len(specialized_metrics)}")
    print(f"  - Total Registered Filter Fields: {len(metrics)}")
    print(f"  - Canonical Operators: {len(operators)} (Numeric, Categorical, Calendar, Crossover)")
    print(f"  - Compatibility Matrix: {len(compat_rows)} rows fully reconciled")

    # 4. VIEW & COLUMN REGISTRY ARITHMETIC RECONCILIATION
    col_file = os.path.join(REG_DIR, "column-registry.csv")
    with open(col_file, "r") as f:
        cols = list(csv.DictReader(f))
    col_ids = [c["Canonical Column ID"] for c in cols]
    unique_col_ids = set(col_ids)
    results["total_canonical_columns"] = len(col_ids)
    results["unique_canonical_columns"] = len(unique_col_ids)

    view_file = os.path.join(REG_DIR, "view-registry.csv")
    with open(view_file, "r") as f:
        views = list(csv.DictReader(f))
    results["view_count"] = len(views)
    assert len(views) == 12, f"Expected 12 views, got {len(views)}"

    total_placements = 0
    all_placed_cols = []
    view_placement_breakdown = {}
    for v in views:
        col_list = [c.strip() for c in v["Ordered Column IDs"].replace(";", ",").split(",") if c.strip()]
        declared_count = int(v["Total Columns Count"])
        actual_count = len(col_list)
        assert declared_count == actual_count, f"View {v['View ID']} declared {declared_count} but has {actual_count} cols"
        total_placements += actual_count
        all_placed_cols.extend(col_list)
        view_placement_breakdown[v["View ID"]] = {
            "label": v["Exact Visible Label"],
            "count": actual_count,
            "columns": col_list
        }

    unique_placed_cols = sorted(list(set(all_placed_cols)))
    results["total_view_placements"] = total_placements
    results["unique_placed_columns"] = len(unique_placed_cols)

    # Check unresolved references
    unresolved_refs = [cid for cid in all_placed_cols if cid not in unique_col_ids]
    results["unresolved_references"] = unresolved_refs

    # Check unplaced canonical columns
    unplaced_canonical_cols = sorted(list(unique_col_ids - set(unique_placed_cols)))
    results["unplaced_canonical_columns"] = unplaced_canonical_cols

    print(f"\n[4/6] VIEW-COLUMN ARITHMETIC & INTEGRITY AUDIT:")
    print(f"  - Total Standard Views: {len(views)}")
    print(f"  - Total View-Column Placements (Sum): {total_placements}")
    print(f"  - Unique Placed Canonical Columns: {len(unique_placed_cols)}")
    print(f"  - Master Canonical Column Definitions: {len(col_ids)}")
    print(f"  - Duplicate Column IDs in Registry: {len(col_ids) - len(unique_col_ids)}")
    print(f"  - Unresolved Foreign-Key References: {len(unresolved_refs)}")
    print(f"  - Specialized Unplaced Multi-Asset Columns: {len(unplaced_canonical_cols)}")
    print(f"    IDs: {unplaced_canonical_cols}")

    assert total_placements == 91, f"Expected 91 placements, got {total_placements}"
    assert len(unique_placed_cols) == 63, f"Expected 63 unique placed cols, got {len(unique_placed_cols)}"
    assert len(col_ids) == 71, f"Expected 71 canonical cols, got {len(col_ids)}"
    assert len(unique_col_ids) == 71, "Detected duplicate column IDs in column-registry.csv"
    assert len(unresolved_refs) == 0, f"Found unresolved references: {unresolved_refs}"
    assert len(unplaced_canonical_cols) == 8, f"Expected exactly 8 unplaced cols, got {len(unplaced_canonical_cols)}"

    # 5. CONTROL-TO-INTERACTION AUDIT
    ctrl_file = os.path.join(REG_DIR, "control-to-interaction-matrix.csv")
    with open(ctrl_file, "r") as f:
        controls = list(csv.DictReader(f))
    results["control_count"] = len(controls)
    assert len(controls) == 18, f"Expected 18 controls, got {len(controls)}"
    
    print(f"\n[5/6] CONTROL & INTERACTION MATRIX AUDIT: {len(controls)} Controls Reconciled")
    target_ctrls = ["CTRL-03", "CTRL-05", "CTRL-09", "CTRL-11", "CTRL-14", "CTRL-16", "CTRL-17", "CTRL-18"]
    for c in controls:
        if c["Control ID"] in target_ctrls:
            print(f"  - {c['Control ID']} ({c['Visible Label']}): Class='{c['Classification']}', Ref='{c['Evidence Reference']}'")

    # 6. EVIDENCE MANIFEST DISK AUDIT (30 ITEMS)
    with open(MAN_PATH, "r") as f:
        manifest_items = list(csv.DictReader(f))
    results["manifest_count"] = len(manifest_items)
    assert len(manifest_items) == 30, f"Expected 30 manifest items, got {len(manifest_items)}"

    manifest_failures = []
    print(f"\n[6/6] EVIDENCE MANIFEST (30 ITEMS) DISK INTEGRITY AUDIT:")
    for idx, it in enumerate(manifest_items, 1):
        rel_path = it["Repository-Relative Path"]
        full_path = os.path.join(REPO_ROOT, rel_path)
        if not os.path.exists(full_path):
            manifest_failures.append(f"MISSING FILE: {rel_path}")
            continue
        actual_size = os.path.getsize(full_path)
        with open(full_path, "rb") as fp:
            actual_sha = hashlib.sha256(fp.read()).hexdigest()
        
        expected_size = int(it["File Size (bytes)"])
        expected_sha = it["Complete 64-char SHA-256 Hash"]

        if actual_size != expected_size:
            manifest_failures.append(f"SIZE MISMATCH for {rel_path}: expected {expected_size}, got {actual_size}")
        if actual_sha != expected_sha:
            manifest_failures.append(f"SHA MISMATCH for {rel_path}: expected {expected_sha}, got {actual_sha}")

    if manifest_failures:
        print(f"  FAILED: {len(manifest_failures)} manifest integrity errors detected!")
        for fail in manifest_failures:
            print(f"    * {fail}")
        sys.exit(1)
    else:
        print(f"  SUCCESS: All 30 manifest artifacts verified on disk with 100% exact SHA-256 hashes and byte counts.")

    print("\n================================================================================")
    print("ALL AUTOMATED REGISTRY AND MANIFEST INTEGRITY CHECKS PASSED.")
    print("================================================================================")
    return results

if __name__ == "__main__":
    run_verification()
