// ============================================================================
// Normalization + verification layer for receipt-ocr-ng output.
//
// ⚠️ Why this file exists:
// The published `TransactionRecord` type (and README) for receipt-ocr-ng@1.4.0
// document fields like `sender`, `recipient`, `bank`. But the actual v1.4.0
// extraction prompt asks the model for a *richer, differently-named* schema
// (`sender_name`, `recipient_name`, `sender_bank`, `recipient_bank`,
// `direction`, `fee`, `amount_raw`, `sender_account`, `platform_raw`, ...) and
// `parseResponse` simply spreads the raw JSON. So at runtime `tx.sender` etc.
// are `undefined`, and the documented type lies.
//
// This module is the single source of truth for the *real* runtime shape and
// maps it (with legacy fallbacks) into one canonical `Transaction` the UI can
// trust — so the playground showcases everything the package actually reads.
// ============================================================================

export type TxStatus = "successful" | "failed" | "pending" | "reversed";
export type TxDirection = "debit" | "credit" | "unknown";

/** The raw object receipt-ocr-ng actually returns at runtime (prompt schema). */
export interface RawTransaction {
    amount_raw?: string | null;
    amount?: number | string | null;
    fee?: number | string | null;
    currency?: string | null;
    direction?: string | null;
    sender_name?: string | null;
    sender_account?: string | null;
    sender_bank?: string | null;
    recipient_name?: string | null;
    recipient_account?: string | null;
    recipient_bank?: string | null;
    reference?: string | null;
    transaction_date?: string | null;
    transaction_type?: string | null;
    status?: string | null;
    platform?: string | null;
    platform_raw?: string | null;
    narration?: string | null;

    // Legacy / documented-schema fallbacks (older package versions).
    sender?: string | null;
    recipient?: string | null;
    bank?: string | null;
}

/** Canonical, UI-friendly transaction shape — every field the package can read. */
export interface Transaction {
    amount: number | null;
    amountRaw: string | null;
    fee: number | null;
    currency: string;
    direction: TxDirection;
    sender: string | null;
    senderAccount: string | null;
    senderBank: string | null;
    recipient: string | null;
    recipientAccount: string | null;
    recipientBank: string | null;
    reference: string | null;
    date: string | null;
    type: string | null;
    status: TxStatus | null;
    platform: string | null;
    platformRaw: string | null;
    narration: string | null;
}

export type CheckSeverity = "critical" | "recommended";

export interface VerificationCheck {
    id: string;
    label: string;
    passed: boolean;
    severity: CheckSeverity;
    detail: string;
}

export type Verdict = "verified" | "review" | "rejected";

export interface Verification {
    verdict: Verdict;
    /** 0–100 completeness/quality score across the key fields. */
    score: number;
    /** Canonical field keys that were successfully read. */
    present: string[];
    /** Canonical field keys we expected but couldn't read. */
    missing: string[];
    checks: VerificationCheck[];
    /** Human-readable, specific summary of the verdict. */
    summary: string;
}

const KNOWN_STATUSES: TxStatus[] = [
    "successful",
    "failed",
    "pending",
    "reversed",
];
const KNOWN_DIRECTIONS: TxDirection[] = ["debit", "credit", "unknown"];

/** Trim a string-ish value; collapse empties / "null"-ish noise to null. */
function str(value: unknown): string | null {
    if (value === null || value === undefined) return null;
    const s = String(value).trim();
    if (!s || s.toLowerCase() === "null" || s.toLowerCase() === "n/a") {
        return null;
    }
    return s;
}

/** Coerce a value to a finite number, or null. */
function num(value: unknown): number | null {
    if (value === null || value === undefined || value === "") return null;
    const n = typeof value === "number" ? value : Number(String(value).replace(/[,₦\s]/g, ""));
    return Number.isFinite(n) ? n : null;
}

function pick<T>(...values: (T | null | undefined)[]): T | null {
    for (const v of values) {
        if (v !== null && v !== undefined) return v;
    }
    return null;
}

/**
 * Map the raw, loosely-typed package output into the canonical `Transaction`.
 * Tolerates both the current (v1.4.0) prompt schema and the older documented one.
 */
export function normalizeTransaction(raw: RawTransaction | null | undefined): Transaction {
    const r = raw ?? {};

    const rawStatus = str(r.status)?.toLowerCase() ?? null;
    const status = (KNOWN_STATUSES as string[]).includes(rawStatus ?? "")
        ? (rawStatus as TxStatus)
        : null;

    const rawDirection = str(r.direction)?.toLowerCase() ?? "unknown";
    const direction = (KNOWN_DIRECTIONS as string[]).includes(rawDirection)
        ? (rawDirection as TxDirection)
        : "unknown";

    return {
        amount: num(r.amount),
        amountRaw: str(r.amount_raw),
        fee: num(r.fee),
        currency: str(r.currency) ?? "NGN",
        direction,
        sender: pick(str(r.sender_name), str(r.sender)),
        senderAccount: str(r.sender_account),
        senderBank: str(r.sender_bank),
        recipient: pick(str(r.recipient_name), str(r.recipient)),
        recipientAccount: str(r.recipient_account),
        recipientBank: pick(str(r.recipient_bank), str(r.bank)),
        reference: str(r.reference),
        date: str(r.transaction_date),
        type: str(r.transaction_type)?.toLowerCase() ?? null,
        status,
        platform: str(r.platform)?.toLowerCase() ?? null,
        platformRaw: str(r.platform_raw),
        narration: str(r.narration),
    };
}

// Key fields used to compute the completeness score. Weighted by importance:
// the things that make a receipt a usable proof-of-payment count for more.
const SCORED_FIELDS: { key: keyof Transaction; label: string; weight: number }[] = [
    { key: "amount", label: "Amount", weight: 3 },
    { key: "status", label: "Status", weight: 2 },
    { key: "sender", label: "Sender", weight: 2 },
    { key: "recipient", label: "Recipient", weight: 2 },
    { key: "recipientAccount", label: "Recipient account", weight: 2 },
    { key: "reference", label: "Reference", weight: 2 },
    { key: "date", label: "Date", weight: 1 },
    { key: "platform", label: "Platform", weight: 1 },
    { key: "recipientBank", label: "Bank", weight: 1 },
];

function hasValue(t: Transaction, key: keyof Transaction): boolean {
    const v = t[key];
    if (v === null || v === undefined) return false;
    if (typeof v === "number") return v > 0;
    if (typeof v === "string") return v.length > 0 && v !== "unknown";
    return true;
}

/**
 * Evaluate a normalized transaction as a Nigerian "proof of payment".
 *
 * Non-destructive by design: we never throw away the extraction. Critical
 * checks (status, amount) drive a "rejected" verdict; recommended checks
 * (traceability data) downgrade to "review". A clean receipt is "verified".
 */
export function verifyTransaction(t: Transaction): Verification {
    const checks: VerificationCheck[] = [
        {
            id: "status",
            label: "Marked successful",
            severity: "critical",
            passed: t.status === "successful",
            detail:
                t.status === "successful"
                    ? "Transaction status reads as successful."
                    : t.status
                      ? `Status reads as "${t.status}" — not a completed payment.`
                      : "No transaction status could be read from the receipt.",
        },
        {
            id: "amount",
            label: "Has a valid amount",
            severity: "critical",
            passed: t.amount !== null && t.amount > 0,
            detail:
                t.amount !== null && t.amount > 0
                    ? `Captured ${t.currency} ${t.amount.toLocaleString("en-NG")}.`
                    : "Could not read a positive transaction amount.",
        },
        {
            id: "sender",
            label: "Identifies a sender",
            severity: "recommended",
            passed: hasValue(t, "sender"),
            detail: hasValue(t, "sender")
                ? `Sender: ${t.sender}.`
                : "No sender name was visible — common on heavily cropped or partial receipts.",
        },
        {
            id: "traceability",
            label: "Traceable (reference or account)",
            severity: "recommended",
            passed: hasValue(t, "reference") || hasValue(t, "recipientAccount"),
            detail:
                hasValue(t, "reference") || hasValue(t, "recipientAccount")
                    ? "Has a reference / session ID or recipient account for reconciliation."
                    : "No reference or recipient account — hard to reconcile against bank records.",
        },
        {
            id: "date",
            label: "Has a transaction date",
            severity: "recommended",
            passed: hasValue(t, "date"),
            detail: hasValue(t, "date")
                ? `Dated ${t.date}.`
                : "No transaction date was found.",
        },
    ];

    const present: string[] = [];
    const missing: string[] = [];
    let earned = 0;
    let total = 0;
    for (const f of SCORED_FIELDS) {
        total += f.weight;
        if (hasValue(t, f.key)) {
            earned += f.weight;
            present.push(f.label);
        } else {
            missing.push(f.label);
        }
    }
    const score = total > 0 ? Math.round((earned / total) * 100) : 0;

    const criticalFailed = checks.filter((c) => c.severity === "critical" && !c.passed);
    const recommendedFailed = checks.filter((c) => c.severity === "recommended" && !c.passed);

    let verdict: Verdict;
    let summary: string;
    if (criticalFailed.length > 0) {
        verdict = "rejected";
        summary = `Not a valid proof of payment: ${criticalFailed
            .map((c) => c.detail)
            .join(" ")}`;
    } else if (recommendedFailed.length > 0) {
        verdict = "review";
        summary = `Looks like a successful payment, but ${recommendedFailed.length} quality check${
            recommendedFailed.length > 1 ? "s" : ""
        } need a second look — ${recommendedFailed.map((c) => c.label.toLowerCase()).join(", ")}.`;
    } else {
        verdict = "verified";
        summary = "All checks passed — this is a complete, verifiable proof of payment.";
    }

    return { verdict, score, present, missing, checks, summary };
}
