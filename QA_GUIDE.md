# GRAVORA — QA Guide

## Run Full Automated QA Suite (One Command)
```bash
python run_qa.py
```
This runs all 9 verification suites covering:
- Asset integrity, WebP links, and WhatsApp contact consistency (`test_suite.py`)
- V3 configurator, cart price confirmation, `.pdp-gallery-col`, and DIY placeholder (`test_v3_architecture.js`)
- Security, XSS escaping, delivery PIN accuracy, and checkout privacy (`test_production_audit.js`)
- E-commerce flows, security RLS checks, variant/delivery, homepage reviews, mobile drawer, and cleanup checks

## Regenerate Static Storefront After Catalog/Template Edits
```bash
python generate_site.py
python swap_webp.py
python run_qa.py
```

## CI Automation
`.github/workflows/qa.yml` automatically executes `python run_qa.py` on every push or pull request to `main`.
