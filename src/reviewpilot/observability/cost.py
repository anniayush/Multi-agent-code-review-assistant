"""Per-run token and estimated cost accumulator."""

from dataclasses import dataclass


@dataclass
class RunCost:
    input_tokens: int = 0
    output_tokens: int = 0
    estimated_usd: float = 0.0

    def add(self, input_tokens: int, output_tokens: int, usd_per_million: float = 0.0) -> None:
        self.input_tokens += input_tokens
        self.output_tokens += output_tokens
        self.estimated_usd += (input_tokens + output_tokens) * usd_per_million / 1_000_000
