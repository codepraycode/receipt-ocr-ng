# receipt-ocr-ng evaluation plan

> **Status:** Phase 0 is done (`model` option and token usage are in the package). The tooling for phases 1 and 2 is built (see [README.md](README.md) and [LABELLING.md](LABELLING.md)); the scorer in phase 3 is a skeleton with tests, left for you to implement. Collecting and labelling receipts has not started.

Goal: measure how accurately `receipt-ocr-ng` reads Nigerian bank and fintech receipts, find out why it fails, improve it with evidence, and publish the results.

## What the code tells us

Findings from reading `src/extractor.ts` and `src/types.ts`, which shape the plan:

- **The model is hard-coded** (`qwen/qwen3.6-27b`); the old Llama 4 Scout line is commented out. Comparing models needs a way to pick one without editing source.
- **Token usage and timing are thrown away.** `chatCompletion.usage` exists, but `ExtractResult` doesn't return it, so cost can't be measured yet.
- **API failures throw; parse failures return `error`.** The eval must tell them apart: a Groq 429 or timeout is infrastructure, not the model being wrong.
- **The parsed JSON is spread in without validation.** If the model returns `platform: "opay digital"` or an extra key, it passes straight through. The eval should count *invalid* outputs, not just wrong ones.
- **Not all 18 fields are equal.** `currency` is always `"NGN"` (not worth scoring). `amount`, `reference`, `recipient_account`, `status` and `transaction_date` are what decide whether a payment is verified correctly.
- **Housekeeping:** local `package.json` says 1.4.3, but npm has 1.4.4 and a commit says "Bump version from 1.4.3 to 1.4.4". Check which is right before the next release. The README still names the wrong model (Llama 4 Scout).

## Phase 0: prepare the package (1 evening)

Two small, non-breaking changes, released as a minor version (1.5.0):

1. Add an optional `model?: string` to `ExtractorConfig`, defaulting to the current Qwen model.
2. Add optional `usage` (prompt and completion tokens) and `model` to `ExtractResult`.

Fix the README's model name in the same release.

*Why:* the eval should test the exact code that ships, and every result must say which model produced it.

## Phase 1: build the dataset (1–2 weeks, the real work)

**Target: 100 receipts**, spread on purpose. Don't just collect whatever is easiest to get.

- **By bank:** at least 8–10 each for OPay, PalmPay, Kuda and Moniepoint, about 5 each for GTB, Access, Zenith, UBA and FirstBank, and the rest from smaller banks.
- **By kind:** app screenshots, *photos* of screens, POS paper slips, light and dark mode.
- **Hard cases (about 20%):** cropped, blurry, rotated or low-light images, and failed, reversed or pending transactions, plus credit alerts (not the same as debit receipts).

### Privacy (non-negotiable)

Real receipts contain names and account numbers.

- Get consent from anyone who gives you receipts, and tell them the images go to Groq.
- Keep the dataset **out of the public repo**, in a private repo or a git-ignored folder backed up privately.
- Commit only aggregate results. Error reports name fields and receipt IDs, never values.

### Split

- **Dev (70):** look at these and tune the prompt against them.
- **Test (30):** run only at the end.

*Why:* tweaking the prompt while watching the same receipts makes the score go up without the package getting better. The held-out set keeps it honest.

### Labelling

- Write a one-page **labelling guide** first. For example: which value is the "reference" when a receipt shows both a Session ID and a Ref ID? Dates are written exactly as shown. Masked account numbers (`******1234`) are labelled as shown. Null means not visible.
- Label in the package's own schema (`TransactionRecord`), one JSON file per receipt.
- Shortcut: pre-fill each label with the model's output, then correct it against the image. Pre-filled answers tempt you to agree with them, so check every field against the image.
- Re-label 10 receipts a week later and compare. Where you disagree with yourself, fix the guide.

## Phase 2: the runner, in TypeScript (1 evening)

`evals/src/run.ts` runs the real package on every image and writes `runs/<date>-<model>/predictions.jsonl` with the parsed output, raw response, error type, latency and token usage.

- **Caching:** skip receipts that already have a prediction, so a crash or rate limit doesn't cost a full re-run.
- **Rate limits:** one or two at a time; back off and retry on 429.
- **Secrets:** `GROQ_API_KEY` comes from a git-ignored `.env`.

## Phase 3: the scorer, in Python (2–3 evenings)

`evals/score.py` (standard library first, pandas for aggregation) to compare predictions with labels. This is where the Python learning happens.

### Scoring rules per field type

| Field type | Rule |
|---|---|
| Enums (status, platform, direction, type) | Exact match, lowercase |
| Money (amount, fee) | Equal to within ₦0.01 |
| IDs (accounts, reference) | Exact after removing spaces and dashes |
| Names, banks, narration | Exact after collapsing case and whitespace, plus a separate fuzzy score (≥ 0.9 similarity) |
| Date | Exact raw text after normalising whitespace, plus "same moment" if both parse |

### Five outcomes per field

- **Correct:** the value matches.
- **Wrong:** a different value.
- **Missed:** it said null, but the value is on the receipt.
- **Hallucinated:** it invented a value that isn't on the receipt.
- **Correct-null:** both are null.

Report hallucinations separately. For a money product they're the most dangerous error: a confident wrong account number is worse than a null.

### Report (`results/report.md`, committed)

- **Headline:** the share of receipts where *all five critical fields* are right.
- Accuracy per field and per bank, **always with counts** ("OPay 9/10", not "90%"). With small samples one receipt swings a lot, so add a confidence interval (Wilson interval) once learned.
- Parse failures, invalid enum values, API errors.
- Latency (median and 95th percentile) and cost per 1,000 receipts, from tokens × Groq's current price.
- Run-to-run consistency: run 20 receipts three times. Temperature 0 doesn't guarantee identical answers.

## Phase 4: baseline and error analysis (1 evening)

Run on the dev set, then read every failure and sort it into a category: blurry image, wrong reference picked, date format, bank confused with platform, and so on. Usually two or three categories cause most errors, and they say what to fix.

## Phase 5: improve and compare (ongoing)

- Fix the top categories with prompt changes and post-processing, such as validating enums and checking that an account number has 10 digits. Measure on **dev** only.
- Compare models: Qwen 3.6 against Llama 4 Scout and anything new on Groq.
- **Decide in advance:** switch only if the headline score improves by at least 3 points with **no increase in hallucinations**, and cost and latency stay acceptable.
- At the end, run **test** once and report that number.

## Phase 6: publish (1–2 evenings)

- Add an **Accuracy** section to the README: headline number, per-field table, model, date, dataset size, and an honest caveats line ("100 receipts, mostly from X").
- Write the blog post: *How accurately does an LLM read Nigerian bank receipts?* Cover the method, results, failure categories and what changed. Post it on the site and cross-post to dev.to.
- Re-run the eval before every release. Keep it out of CI: it costs money and the data is private. A tiny CI smoke test with 3–5 synthetic receipts can come later.

## Repo layout

```
evals/
  PLAN.md              this file
  README.md            how to run
  LABELLING.md         the labelling guide
  src/                 the tools: init, check, split, run (TypeScript, Node 22)
  test/                tests for the tools (pnpm test)
  score.py             scorer skeleton (Python, standard library for now)
  tests/test_score.py  the scorer's spec (pnpm test:py)
  data/                ← git-ignored: images/, labels/, split.json, source-map.json
  runs/                ← git-ignored: raw predictions
  results/             committed: report.md, per-field.csv (no personal data) — not created yet
```

## Done means

- [ ] At least 100 labelled receipts, with a written guide and a dev/test split.
- [ ] One command each to run and to score.
- [ ] The README shows the held-out accuracy, with model and date.
- [ ] At least one improvement measured on dev and confirmed on test.
- [ ] The post is published.

## Open decisions

1. **Where do receipts come from?** Your own, friends', Dispacc users' (that needs explicit consent)?
2. **Which fields matter most to Dispacc?** The five critical fields above are an assumption. If Dispacc matches payments differently, change the headline metric to fit.
3. **Private repo or local folder** for the data?

## Timeline

About **3–4 weeks part-time**, and most of it is collecting and labelling.

| Week | Work |
|---|---|
| 1 | Phase 0, labelling guide, start collecting |
| 2 | Finish collecting and labelling, dev/test split |
| 3 | Runner, scorer, baseline, error analysis |
| 4 | Improvements, final test run, README and blog post |
