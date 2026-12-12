import type { TransactionRecord } from 'receipt-ocr-ng';

/** Every field of a TransactionRecord. The compile-time check below fails if one is missing. */
export const FIELDS = [
    'amount_raw',
    'amount',
    'fee',
    'currency',
    'direction',
    'sender_name',
    'sender_account',
    'sender_bank',
    'recipient_name',
    'recipient_account',
    'recipient_bank',
    'reference',
    'transaction_date',
    'transaction_type',
    'status',
    'platform',
    'platform_raw',
    'narration',
] as const satisfies readonly (keyof TransactionRecord)[];

export type Field = (typeof FIELDS)[number];

type MissingFields = Exclude<keyof TransactionRecord, Field>;
const _allFieldsListed: [MissingFields] extends [never] ? true : never = true;
void _allFieldsListed;

/** The fields that decide whether a payment is verified (see PLAN.md). The headline metric. */
export const CRITICAL_FIELDS = [
    'amount',
    'reference',
    'recipient_account',
    'status',
    'transaction_date',
] as const satisfies readonly Field[];

export const KINDS = ['screenshot', 'screen-photo', 'pos-slip', 'other'] as const;
export const HARD_CASES = [
    'cropped',
    'blurry',
    'rotated',
    'low-light',
    'failed',
    'reversed',
    'pending',
    'credit-alert',
] as const;

export type Value = string | number | null;

export interface Label {
    /** Set to true by a human after checking every field against the image. Only verified labels are scored. */
    verified: boolean;
    /** True when the expected values were pre-filled from a model and not yet checked. */
    prefilled?: boolean;
    tags: { bank: string | null; kind: string | null; hard: string[] };
    expected: Record<Field, Value>;
}

export type ErrorType = 'none' | 'parse' | 'empty' | 'api';

export interface Usage {
    promptTokens: number;
    completionTokens: number;
    totalTokens: number;
}

/** One line of predictions.jsonl. */
export interface Prediction {
    id: string;
    model: string;
    ok: boolean;
    /** none = fine. parse = model answered but not valid JSON. empty = model returned nothing.
     *  api = infrastructure failure (rate limit, network, server): not the model's fault. */
    errorType: ErrorType;
    error?: string;
    httpStatus?: number;
    transaction: Record<string, Value> | null;
    rawResponse: string | null;
    latencyMs: number;
    usage?: Usage;
    attempts: number;
    at: string;
}
