#!/usr/bin/env python3
"""
GRAVORA — Unified QA Runner
Executes all Python and Node.js verification suites in one command.
"""
import subprocess
import sys

SUITES = [
    ("Asset, Link & Metadata Suite", ["python", "test_suite.py"]),
    ("V3 Architecture Suite", ["node", "test_v3_architecture.js"]),
    ("Supabase Images & Responsive Suite", ["node", "test_supabase_images.js"]),
    ("Production Audit Regression Suite", ["node", "test_production_audit.js"]),
    ("E-Commerce User Journeys", ["node", "test_ecommerce_flows.js"]),
    ("Audit & Security Suite", ["node", "test_audit_fixes.js"]),
    ("Variant & Delivery Suite", ["node", "test_variant_delivery.js"]),
    ("Homepage Reviews Suite", ["node", "test_homepage_reviews.js"]),
    ("Mobile Drawer Suite", ["node", "test_mobile_drawer.js"]),
    ("Cleanup Verification Suite", ["node", "test_cleanup_verification.js"]),
]

def main():
    failed = []
    for name, cmd in SUITES:
        print(f"\n{'=' * 64}\nRUNNING: {name} ({' '.join(cmd)})\n{'=' * 64}")
        res = subprocess.run(cmd)
        if res.returncode != 0:
            failed.append((name, res.returncode))

    print(f"\n{'=' * 64}")
    if failed:
        print(f"QA FAILED: {len(failed)} suite(s) failed:")
        for name, code in failed:
            print(f"  - {name} (exit {code})")
        sys.exit(1)
    print(f"ALL {len(SUITES)} QA SUITES PASSED CLEANLY!")
    sys.exit(0)

if __name__ == "__main__":
    main()
