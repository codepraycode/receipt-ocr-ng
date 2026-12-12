import { NextResponse } from "next/server";
import { createExtractor } from "receipt-ocr-ng";
import { env } from "@/config/env";
import {
    normalizeTransaction,
    verifyTransaction,
    type RawTransaction,
} from "@/lib/extraction";

const extractor = createExtractor({
    groqApiKey: env.GROQ_API_KEY,
});

const ALLOWED_MIME = ["image/jpeg", "image/png", "image/webp"] as const;
type AllowedMime = (typeof ALLOWED_MIME)[number];

export async function POST(req: Request) {
    try {
        const body = await req.json();
        const { base64Image, mimeType } = body as {
            base64Image?: string;
            mimeType?: string;
        };

        if (!base64Image || !mimeType) {
            return NextResponse.json(
                { error: "Missing receipt image data." },
                { status: 400 },
            );
        }

        if (!ALLOWED_MIME.includes(mimeType as AllowedMime)) {
            return NextResponse.json(
                {
                    error: `Unsupported image type "${mimeType}". Use JPG, PNG, or WEBP.`,
                },
                { status: 400 },
            );
        }

        const started = Date.now();

        // 1. Core AI extraction via receipt-ocr-ng.
        const result = await extractor.extractFromBase64(
            base64Image,
            mimeType as AllowedMime,
        );

        const latencyMs = Date.now() - started;

        // 2. The package can return `transaction: null` (e.g. the model replied
        //    with un-parseable JSON). Surface that clearly instead of crashing.
        if (!result.transaction) {
            return NextResponse.json(
                {
                    error:
                        result.error ??
                        "Couldn't read any structured data from this image. Make sure it's a clear, full bank or fintech receipt.",
                    rawResponse: result.rawResponse,
                },
                { status: 422 },
            );
        }

        // 3. Normalize the loosely-typed runtime output into our canonical shape
        //    (fixes the package's documented-vs-actual field mismatch) and run
        //    the smart, non-destructive verification engine.
        const transaction = normalizeTransaction(
            result.transaction as unknown as RawTransaction,
        );
        const verification = verifyTransaction(transaction);

        // 4. Always return the extraction + feedback. The playground decides how
        //    to present a "rejected"/"review" verdict — we never hide the data.
        return NextResponse.json({
            transaction,
            verification,
            meta: {
                latencyMs,
                model: "llama-4-scout-17b-16e-instruct",
            },
            rawResponse: result.rawResponse,
        });
    } catch (err: unknown) {
        console.error("[OCR Verification Error]:", err);
        return NextResponse.json(
            {
                error:
                    err instanceof Error ? err.message : "AI Processing Error",
            },
            { status: 500 },
        );
    }
}
