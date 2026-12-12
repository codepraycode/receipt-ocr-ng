"""Scorer for the receipt-ocr-ng evaluation (PLAN.md, phase 3).

This file is YOURS to implement. The tests in tests/test_score.py are the spec:
run them, read the first failure, make it pass, repeat.

    python3 -m unittest discover -s tests -v      (or: pnpm test:py)

Standard library only for now. pandas can come later, when you aggregate real runs.

Vocabulary (from PLAN.md):
  expected   what a human wrote in data/labels/<id>.json  ("expected" object)
  predicted  what the package returned                    ("transaction" in predictions.jsonl)
  null       "not on the receipt" (expected) or "the model said null" (predicted)
"""

from __future__ import annotations

# The five outcomes for one field of one receipt.
CORRECT = "correct"
WRONG = "wrong"
MISSED = "missed"  # expected has a value, the model said null
HALLUCINATED = "hallucinated"  # expected is null (not on the receipt), the model invented a value
CORRECT_NULL = "correct_null"  # both null
OUTCOMES = (CORRECT, WRONG, MISSED, HALLUCINATED, CORRECT_NULL)

# Which comparison rule each field uses (the table in PLAN.md).
FIELD_KINDS = {
    "status": "enum",
    "platform": "enum",
    "direction": "enum",
    "transaction_type": "enum",
    "amount": "money",
    "fee": "money",
    "sender_account": "id",
    "recipient_account": "id",
    "reference": "id",
    "sender_name": "text",
    "recipient_name": "text",
    "sender_bank": "text",
    "recipient_bank": "text",
    "platform_raw": "text",
    "narration": "text",
    "amount_raw": "text",
    "transaction_date": "date",
}
# `currency` is always "NGN", so it is not worth scoring.

# If all five are right, the receipt counts as correct: the headline metric.
CRITICAL_FIELDS = ("amount", "reference", "recipient_account", "status", "transaction_date")


def compare_field(field: str, expected, predicted) -> str:
    """Return one of OUTCOMES for a single field.

    1. Decide null-ness first. None, and a string that is empty or only spaces, count as null.
         both null              -> CORRECT_NULL
         expected null only     -> HALLUCINATED
         predicted null only    -> MISSED
    2. Otherwise compare with the rule for the field's kind (FIELD_KINDS):
         enum   equal after strip() and lower()
         money  within 0.01 of each other, boundary included. If the predicted value is
                not a number at all, it is WRONG (do not crash).
         id     equal after removing every space and dash (case matters)
         text   equal after collapsing runs of whitespace and ignoring case
         date   equal after collapsing runs of whitespace (case and format matter)
         -> CORRECT or WRONG
    3. A field that is not scored (currency, or unknown) raises ValueError.
    """
    raise NotImplementedError("TODO: compare_field")


def fuzzy_match(a: str | None, b: str | None, threshold: float = 0.9) -> bool:
    """True when two strings are at least `threshold` similar, ignoring case and extra
    whitespace. Hint: difflib.SequenceMatcher(...).ratio(). Either side None -> False.
    PLAN.md reports this separately from exact match, for names, banks and narration."""
    raise NotImplementedError("TODO: fuzzy_match")


def same_moment(a: str, b: str) -> bool:
    """True when both strings parse as dates and are the same date-time.
    Anything that does not parse -> False (exact text equality is compare_field's job).

    Formats to accept (slashes are DAY first, this is Nigeria):
      2026-06-15 08:01:00   2026-06-15 08:01   2026-06-15   2026-06-15T08:01:00
      15/06/2026 08:01      15/06/2026 08:01:00   15/06/2026
    A date with no time is midnight, so "2026-06-15" and "2026-06-15 08:01" are NOT the same moment.
    """
    raise NotImplementedError("TODO: same_moment")


def critical_fields_correct(expected: dict, predicted: dict | None) -> bool:
    """True when every field in CRITICAL_FIELDS came out CORRECT or CORRECT_NULL.
    predicted is None when the model produced no usable answer -> False."""
    raise NotImplementedError("TODO: critical_fields_correct")


def wilson_interval(k: int, n: int, z: float = 1.96) -> tuple[float, float]:
    """Wilson score interval for k successes out of n (95% by default).
    With n=100, "90%" really means "somewhere between 83% and 94%": say so in the report.
    n == 0 -> (0.0, 1.0): we know nothing.

        p      = k / n
        centre = (p + z*z/(2n)) / (1 + z*z/n)
        half   = z * sqrt(p(1-p)/n + z*z/(4n*n)) / (1 + z*z/n)
        interval = (centre - half, centre + half), clipped to [0, 1]
    """
    raise NotImplementedError("TODO: wilson_interval")


def percentile(values: list[float], q: float) -> float:
    """Nearest-rank percentile: sort, take rank = ceil(q/100 * n), return the value at that
    rank (1-based). Used for median (q=50) and p95 latency. Empty list -> ValueError."""
    raise NotImplementedError("TODO: percentile")


def load_predictions(path: str) -> dict[str, dict]:
    """Read predictions.jsonl into {id: record}. One JSON object per line; blank lines are
    ignored. If an id appears more than once, the LAST line wins (a retried receipt
    supersedes its earlier failure)."""
    raise NotImplementedError("TODO: load_predictions")


def score_run(labels: dict[str, dict], predictions: dict[str, dict]) -> dict:
    """Score one run. The capstone: use everything above.

    labels       {id: {"tags": {"bank": ...}, "expected": {...}}}   verified labels only
    predictions  {id: {"errorType": "none"|"parse"|"empty"|"api", "transaction": {...}|None}}

    Rules:
      * errorType "api" is infrastructure, not the model: leave those receipts out of every
        count and list their ids in "api_failures".
      * "parse" and "empty" are the model failing. They count in the headline as NOT correct,
        and are tallied in "model_failures". They are left out of "per_field" (there is
        nothing to compare field by field).
      * A label with no prediction at all is listed in "not_run" and otherwise ignored.

    Return:
      {
        "n": receipts that got a model response (ok + parse + empty),
        "headline": {"correct": k, "n": n, "ci": wilson_interval(k, n)},
        "per_field": {field: {outcome: count, ...}, ...},   scored fields only, receipts with a parsed transaction
        "by_bank": {bank: {"correct": k, "n": n}},          bank from tags; None -> "unknown"
        "model_failures": {"parse": count, "empty": count},
        "api_failures": [ids, sorted],
        "not_run": [ids, sorted],
      }
    """
    raise NotImplementedError("TODO: score_run")
