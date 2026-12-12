# Evaluation

How accurately does `receipt-ocr-ng` read Nigerian bank receipts? This folder measures it. The full plan, with
the reasoning, is in [PLAN.md](PLAN.md). The labelling rules are in [LABELLING.md](LABELLING.md).

**The dataset is private.** Receipts hold names and account numbers. `data/` and `runs/` are git-ignored, every
tool checks that before it reads or writes, and error messages name receipt ids and fields, never values.

## Pipeline

```
images ──eval:init──▶ data/ (r-001.jpg + labels/r-001.json) ──you label & verify──▶ eval:check ──▶ eval:split
                                                                                                      │
                          score.py ◀── runs/<run>/predictions.jsonl ◀── eval:run (dev) ◀──────────────┘
```

| Step | Command (from `evals/`) | What it does |
|---|---|---|
| Import | `pnpm eval:init <folder> [--prefill]` | Copies images in as `r-001`, `r-002`... and creates a blank label for each. `--prefill` fills `expected` from the model (never verified for you) |
| Check | `pnpm eval:check` | Counts per bank, kind and hard case against the plan's targets, plus any problems in the data |
| Split | `pnpm eval:split [--seed N]` | Splits the verified receipts 70/30 into dev and test, per bank, repeatably. Refuses to run twice |
| Run | `pnpm eval:run [--model <id>] [--split dev] [--limit N]` | Sends each receipt through the real package. Resumable, rate-limit aware |
| Score | `python3 score.py` *(you write this)* | Compares predictions with labels |

`eval:run` details:

- `GROQ_API_KEY` is read from `evals/.env` (git-ignored). It is never printed.
- It retries rate limits (429), server errors and network failures with backoff. A 400 or 401 is not retried.
  Those are recorded as `api` failures: infrastructure, **not** the model's fault, and left out of accuracy.
- `parse` (the model's answer was not valid JSON) and `empty` (nothing came back) are the model's failures.
- Re-running continues where it stopped. Receipts that got an answer are skipped; `api` failures are retried.
- `--split test` needs `--confirm-test`. Run the held-out test set **once**, at the end.
- Each run folder has `run.json`: model, package version, git commit, and whether the code was modified.

Runs write `runs/<date>-<model>-<split>/predictions.jsonl`, one line per receipt: parsed output, raw response,
error type, latency, tokens and attempts.

## The scorer is yours

`score.py` is a skeleton and `tests/test_score.py` is the spec: 43 tests, one class per function. The plan treats
this as the Python-learning step, so it is deliberately left for you.

```bash
python3 -m unittest discover -s tests -v     # or: pnpm test:py
```

Work in order: `compare_field`, then `fuzzy_match`, `same_moment`, `critical_fields_correct`, `wilson_interval`,
`percentile`, `load_predictions`, and last `score_run`. Standard library only for now.

## Tests

```bash
pnpm test        # runner, dataset checks, split, import, privacy guards (no API key, no network)
pnpm typecheck
```

These tests use made-up receipts and a fake extractor.
