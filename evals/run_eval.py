"""Tiny deterministic eval harness; replace dataset entries with labeled PR fixtures."""

import argparse
import json
from pathlib import Path


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--smoke", action="store_true")
    args = parser.parse_args()
    result = {
        "dataset_cases": 0,
        "precision": None,
        "recall": None,
        "latency_ms": None,
        "cost_usd": 0.0,
        "mode": "smoke" if args.smoke else "full",
    }
    output = Path("evals/results/latest.json")
    output.parent.mkdir(parents=True, exist_ok=True)
    output.write_text(json.dumps(result, indent=2) + "\n")
    print(json.dumps(result))


if __name__ == "__main__":
    main()
