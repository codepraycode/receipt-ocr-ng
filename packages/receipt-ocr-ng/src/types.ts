export type TransactionStatus = 'successful' | 'failed' | 'pending' | 'reversed';
export type TransactionDirection = 'debit' | 'credit' | 'unknown';

/**
 * The structured object the extractor returns. Keys map one-to-one to the
 * JSON schema requested in `ReceiptExtractor.getPrompt()` — this type is the
 * source of truth for that prompt's output. Any field may be null when the
 * receipt is partial, cropped, or illegible.
 */
export interface TransactionRecord {
    amount_raw: string | null;
    amount: number | null;
    fee: number | null;
    currency: string;
    direction: TransactionDirection;
    sender_name: string | null;
    sender_account: string | null;
    sender_bank: string | null;
    recipient_name: string | null;
    recipient_account: string | null;
    recipient_bank: string | null;
    reference: string | null;
    transaction_date: string | null;
    transaction_type: string | null;
    status: TransactionStatus | null;
    platform: string | null;
    platform_raw: string | null;
    narration: string | null;
}

export interface ExtractorConfig {
    groqApiKey: string;
    /**
     * Groq model id to use. Defaults to `DEFAULT_MODEL`. Blank means the default.
     * Lets you compare models without editing the package.
     */
    model?: string;
}

/** Token counts for one extraction call, as reported by Groq. Use them to estimate cost. */
export interface TokenUsage {
    promptTokens: number;
    completionTokens: number;
    totalTokens: number;
}

export interface ExtractResult {
    transaction: TransactionRecord | null;
    rawResponse: string;
    error?: string;
    /** The model that produced this result. */
    model?: string;
    /** Token usage for the call. Absent if the API did not report it. */
    usage?: TokenUsage;
}
