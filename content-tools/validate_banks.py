"""Validate every question bank against the Pydantic schemas.

    python3 content-tools/validate_banks.py
"""
from __future__ import annotations

import json
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))
from aviyans_content.models import QuestionBank  # noqa: E402

BANKS = Path(__file__).resolve().parent.parent / "src" / "content" / "banks"


def main() -> int:
    failed = 0
    for f in sorted(BANKS.glob("*.json")):
        try:
            bank = QuestionBank.model_validate(json.loads(f.read_text()))
            approved = sum(q.status == "approved" for q in bank.questions)
            print(f"✓ {f.name}: {len(bank.questions)} questions ({approved} approved)")
        except Exception as e:  # noqa: BLE001
            failed += 1
            print(f"✗ {f.name}: {e}")
    return 1 if failed else 0


if __name__ == "__main__":
    raise SystemExit(main())
