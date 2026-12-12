# Labelling guide

Write labels the same way every time. If you cannot decide how to label something, decide **once**, write it
here, and use it from then on. Items marked **DECIDE** are open: settle them before you label receipt number 1.

A label is one JSON file per receipt, `data/labels/r-NNN.json`, created for you by `eval:init`.
Fill in `tags`, fill in `expected`, then set `"verified": true`. Unverified labels are never scored.

## The rule that matters most

**Label what the receipt shows, not what is plausible.** `null` means "not visible or not readable". Never
guess, never write `"N/A"` or `""`, and never fill a field in from your own knowledge of the payment.

If a label was pre-filled from the model, it is a starting point from the very thing being tested. Check every
field against the image before you verify it. Agreeing by default inflates the score.

## Fields

| Field | Write |
|---|---|
| `amount_raw` | Exactly as printed, symbol and commas included: `"₦5,000.00"` |
| `amount` | The transfer amount as a plain number in naira: `5000`. If the receipt shows a total (amount + fee), `amount` is the part that was sent, and `fee` is the rest |
| `fee` | Separate charge, VAT or stamp duty as a number. `null` if none is shown |
| `currency` | `"NGN"` (not scored) |
| `direction` | `debit` if the receipt says Debit / You sent / Transfer out. `credit` if Credit / You received / Transfer in. `unknown` if it does not say |
| `sender_*`, `recipient_*` | As printed. Case does not matter when scoring. Masked values are written as shown: `0123******` |
| `reference` | **DECIDE** which one when a receipt shows several (Session ID, Ref ID, Transaction no.). Suggested: the Session ID when present, because it is the same on both banks' records of one transfer; otherwise the Ref ID. Check against how Dispacc matches payments |
| `transaction_date` | Exactly as printed, including seconds and any timezone text. Do **not** convert formats |
| `transaction_type` | One of: `transfer`, `payment`, `airtime`, `data`, `bill`, `cashout`, `withdrawal`, `deposit`, `other` |
| `status` | One of: `successful`, `failed`, `pending`, `reversed`. A receipt that says "Processing" is `pending` |
| `platform` | The app or bank that produced the receipt, lowercase: `opay`, `palmpay`, `kuda`, `moniepoint`, `gtb`, `access`, `zenith`, `uba`, `wema`, `firstbank`, `fidelity`, `stanbic`, `polaris`, `sterling`, `carbon`, `vfd`, `fairmoney`, or `other` |
| `platform_raw` | The name exactly as printed |
| `narration` | The remark or memo as printed |

Open questions to settle, then record the answer here:

- **DECIDE** A receipt shows both a sender's and a recipient's view of the same transfer. Which `direction` is right? (Suggested: from the point of view of whoever the receipt was issued to.)
- **DECIDE** Account numbers printed with spaces: write them as printed. The scorer ignores spaces and dashes.
- **DECIDE** A date with no year. Write it as printed.

## Tags

```json
"tags": { "bank": "opay", "kind": "screenshot", "hard": ["blurry"] }
```

- `bank`: the same lowercase id as `platform`. The split and the per-bank report group by this.
- `kind`: `screenshot`, `screen-photo` (a photo of a screen), `pos-slip`, or `other`.
- `hard`: any of `cropped`, `blurry`, `rotated`, `low-light`, `failed`, `reversed`, `pending`, `credit-alert`. Aim for about 20% of the dataset to have at least one.

## Process

1. `pnpm eval:init <folder>` imports images under anonymous ids (`r-001`...). Names never appear in ids or reports.
2. Label, then set `"verified": true`.
3. `pnpm eval:check` shows progress against the targets and lists problems.
4. When all receipts are labelled, `pnpm eval:split` makes the dev/test split. Do this once.
5. A week later, re-label 10 receipts without looking at your first answers and compare. Where you disagree
   with yourself, the guide is unclear: fix the guide, then fix the labels.

## Privacy

- Get consent from anyone whose receipts you use, and tell them the images are sent to Groq.
- The images and labels contain names and account numbers. `data/` and `runs/` are git-ignored and the
  tools refuse to run if they are not. Keep a private backup somewhere that is not this repository.
- Only aggregate numbers go in the published report. Never receipt values, names or account numbers.
