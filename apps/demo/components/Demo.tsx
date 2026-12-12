"use client";

import { useState, useCallback, useRef, useEffect } from "react";
import type {
    Transaction,
    Verification,
    Verdict,
    VerificationCheck,
} from "@/lib/extraction";

type State = "idle" | "loading" | "success" | "error";

interface ExtractResponse {
    transaction: Transaction;
    verification: Verification;
    meta: { latencyMs: number; model: string };
    rawResponse: string;
}

const MAX_FILE_SIZE = 4 * 1024 * 1024; // 4MB

const VERDICT_THEME: Record<
    Verdict,
    { label: string; color: string; bg: string; border: string; ring: string }
> = {
    verified: {
        label: "Verified",
        color: "#059669",
        bg: "#ecfdf5",
        border: "#a7f3d0",
        ring: "#10b981",
    },
    review: {
        label: "Needs Review",
        color: "#b45309",
        bg: "#fffbeb",
        border: "#fde68a",
        ring: "#f59e0b",
    },
    rejected: {
        label: "Rejected",
        color: "#dc2626",
        bg: "#fef2f2",
        border: "#fecaca",
        ring: "#ef4444",
    },
};

const DIRECTION_LABEL: Record<Transaction["direction"], string> = {
    debit: "Money Out",
    credit: "Money In",
    unknown: "Direction Unknown",
};

export default function Demo() {
    const [state, setState] = useState<State>("idle");
    const [preview, setPreview] = useState<string | null>(null);
    const [data, setData] = useState<ExtractResponse | null>(null);
    const [error, setError] = useState<string | null>(null);
    const [showRaw, setShowRaw] = useState(false);

    const [globalDrag, setGlobalDrag] = useState(false);
    const inputRef = useRef<HTMLInputElement>(null);
    const demoSectionRef = useRef<HTMLDivElement>(null);

    const processImage = useCallback(async (imageData: Blob | File) => {
        demoSectionRef.current?.scrollIntoView({
            behavior: "smooth",
            block: "center",
        });

        if (!imageData.type.startsWith("image/")) {
            setError("Only image files (JPG, PNG, WEBP) are supported.");
            setState("error");
            return;
        }

        if (imageData.size > MAX_FILE_SIZE) {
            setError(
                "Image is too large. Please upload a file smaller than 4MB.",
            );
            setState("error");
            return;
        }

        setError(null);
        setData(null);
        setShowRaw(false);
        setState("loading");

        const reader = new FileReader();
        reader.onload = (e) => setPreview(e.target?.result as string);
        reader.readAsDataURL(imageData);

        try {
            const arrayBuffer = await imageData.arrayBuffer();
            // Chunked base64 encoding — avoids "Maximum call stack" on big images.
            const bytes = new Uint8Array(arrayBuffer);
            let binary = "";
            const chunk = 0x8000;
            for (let i = 0; i < bytes.length; i += chunk) {
                binary += String.fromCharCode(...bytes.subarray(i, i + chunk));
            }
            const base64Image = btoa(binary);

            const res = await fetch("/api/extract", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ base64Image, mimeType: imageData.type }),
            });

            const payload = await res.json();

            if (!res.ok) {
                throw new Error(payload.error || "Extraction failed");
            }

            setData(payload as ExtractResponse);
            setState("success");
        } catch (err: unknown) {
            setError(
                err instanceof Error
                    ? err.message
                    : "An unknown error occurred",
            );
            setState("error");
        }
    }, []);

    const handleFile = useCallback(
        (file: File) => processImage(file),
        [processImage],
    );

    // ─── GLOBAL DRAG & DROP & PASTE LOGIC ───
    useEffect(() => {
        let dragCounter = 0;

        const handleDragEnter = (e: DragEvent) => {
            e.preventDefault();
            dragCounter++;
            if (e.dataTransfer?.items && e.dataTransfer.items.length > 0) {
                setGlobalDrag(true);
            }
        };

        const handleDragLeave = (e: DragEvent) => {
            e.preventDefault();
            dragCounter--;
            if (dragCounter === 0) setGlobalDrag(false);
        };

        const handleDragOver = (e: DragEvent) => {
            e.preventDefault();
        };

        const handleDrop = (e: DragEvent) => {
            e.preventDefault();
            dragCounter = 0;
            setGlobalDrag(false);
            const file = e.dataTransfer?.files[0];
            if (file) handleFile(file);
        };

        const handlePaste = async (e: ClipboardEvent) => {
            const items = e.clipboardData?.items;
            if (!items) return;
            for (let i = 0; i < items.length; i++) {
                if (items[i].type.startsWith("image/")) {
                    const blob = items[i].getAsFile();
                    if (blob) {
                        e.preventDefault();
                        await processImage(blob);
                        break;
                    }
                }
            }
        };

        window.addEventListener("dragenter", handleDragEnter);
        window.addEventListener("dragleave", handleDragLeave);
        window.addEventListener("dragover", handleDragOver);
        window.addEventListener("drop", handleDrop);
        window.addEventListener("paste", handlePaste);

        return () => {
            window.removeEventListener("dragenter", handleDragEnter);
            window.removeEventListener("dragleave", handleDragLeave);
            window.removeEventListener("dragover", handleDragOver);
            window.removeEventListener("drop", handleDrop);
            window.removeEventListener("paste", handlePaste);
        };
    }, [handleFile, processImage]);

    const reset = () => {
        setState("idle");
        setPreview(null);
        setData(null);
        setError(null);
        setShowRaw(false);
        if (inputRef.current) inputRef.current.value = "";
    };

    const tx = data?.transaction;
    const verification = data?.verification;

    return (
        <div ref={demoSectionRef} className="relative">
            {/* ── DRAMATIC FULLSCREEN DROPZONE OVERLAY ── */}
            {globalDrag && (
                <div className="fixed inset-0 z-[100] bg-white/80 backdrop-blur-xl flex flex-col items-center justify-center m-4 rounded-[2rem] border-4 border-dashed border-emerald-500 shadow-2xl animate-fade-up transition-all">
                    <div className="w-32 h-32 bg-emerald-100 text-emerald-500 rounded-full flex items-center justify-center mb-8 shadow-[0_0_40px_rgba(16,185,129,0.3)]">
                        <svg
                            width="48"
                            height="48"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="2"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                        >
                            <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                            <polyline points="17 8 12 3 7 8" />
                            <line x1="12" y1="3" x2="12" y2="15" />
                        </svg>
                    </div>
                    <h2 className="text-5xl font-black text-zinc-900 tracking-tight mb-4">
                        Drop proof of payment here
                    </h2>
                    <p className="text-xl text-zinc-500 font-mono tracking-wide">
                        Release to instantly verify receipt data
                    </p>
                </div>
            )}

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 min-h-[550px]">
                {/* ── LEFT: Upload / Preview ── */}
                <div className="flex flex-col gap-3">
                    {state === "idle" || state === "error" ? (
                        <div
                            role="button"
                            tabIndex={0}
                            aria-label="Upload proof of payment"
                            className="relative flex-1 min-h-[500px] flex flex-col items-center justify-center gap-5 rounded-2xl border-2 border-dashed border-zinc-200 bg-white hover:border-emerald-400 hover:bg-emerald-50/50 cursor-pointer transition-all duration-300 focus:outline-none focus:ring-4 focus:ring-emerald-500/20 shadow-sm hover:shadow-md group"
                            onClick={() => inputRef.current?.click()}
                            onKeyDown={(e) => {
                                if (e.key === "Enter" || e.key === " ") {
                                    e.preventDefault();
                                    inputRef.current?.click();
                                }
                            }}
                        >
                            <input
                                ref={inputRef}
                                type="file"
                                accept="image/jpeg, image/png, image/webp"
                                className="hidden"
                                onChange={(e) => {
                                    const f = e.target.files?.[0];
                                    if (f) handleFile(f);
                                }}
                            />

                            <div className="w-16 h-16 rounded-full bg-zinc-100 text-zinc-400 flex items-center justify-center group-hover:bg-emerald-100 group-hover:text-emerald-500 group-hover:scale-110 transition-all duration-300">
                                <svg
                                    width="28"
                                    height="28"
                                    viewBox="0 0 24 24"
                                    fill="none"
                                    stroke="currentColor"
                                    strokeWidth="2"
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                >
                                    <rect
                                        x="3"
                                        y="3"
                                        width="18"
                                        height="18"
                                        rx="2"
                                        ry="2"
                                    />
                                    <circle cx="8.5" cy="8.5" r="1.5" />
                                    <polyline points="21 15 16 10 5 21" />
                                </svg>
                            </div>

                            <div className="text-center px-6">
                                <p className="font-mono text-[14px] font-bold text-zinc-900 mb-2">
                                    Upload Proof of Payment
                                </p>
                                <p className="font-mono text-[12px] text-zinc-500 leading-relaxed max-w-[250px] mx-auto">
                                    Click, drag, or paste a bank receipt to
                                    extract verification data.
                                </p>
                            </div>

                            <div className="mt-4 px-3 py-1.5 rounded-md bg-zinc-100 text-zinc-500 font-mono text-[11px] font-bold border border-zinc-200">
                                <kbd>Ctrl</kbd> + <kbd>V</kbd> anywhere
                            </div>
                        </div>
                    ) : (
                        <div className="relative flex-1 min-h-[500px] rounded-2xl overflow-hidden border border-zinc-200 bg-zinc-100 flex items-center justify-center shadow-inner">
                            {preview && (
                                <img
                                    src={preview}
                                    alt="Uploaded proof of payment"
                                    className="w-full h-full object-contain max-h-[600px] block opacity-50 transition-opacity duration-500"
                                    onLoad={(e) =>
                                        (e.currentTarget.style.opacity = "1")
                                    }
                                />
                            )}

                            {state === "loading" && (
                                <div className="absolute inset-0 bg-white/70 backdrop-blur-md flex flex-col items-center justify-center gap-5 z-10">
                                    <div className="relative w-12 h-12">
                                        <div className="absolute inset-0 border-4 border-zinc-200 rounded-full" />
                                        <div className="absolute inset-0 border-4 border-transparent border-t-emerald-500 rounded-full animate-spin" />
                                    </div>
                                    <div className="flex flex-col items-center gap-1">
                                        <p className="font-mono text-[14px] font-bold text-zinc-900 tracking-wide">
                                            Extracting verification data...
                                        </p>
                                        <p className="font-mono text-[11px] text-zinc-500">
                                            Groq inference engine engaged
                                        </p>
                                    </div>
                                </div>
                            )}

                            {state === "success" && (
                                <button
                                    onClick={reset}
                                    className="absolute bottom-5 right-5 z-10 flex items-center gap-2 bg-white/90 backdrop-blur-md border border-zinc-200 text-zinc-700 font-mono text-[12px] font-bold px-4 py-2.5 rounded-xl hover:border-zinc-300 hover:text-zinc-900 hover:bg-white active:scale-95 transition-all shadow-lg hover:shadow-xl"
                                >
                                    ↩ Verify another
                                </button>
                            )}
                        </div>
                    )}

                    {state === "error" && (
                        <div className="bg-red-50 border border-red-200 rounded-xl p-4 text-center shadow-sm animate-fade-up">
                            <button
                                onClick={reset}
                                className="text-[12px] text-red-600 font-mono font-bold hover:underline"
                            >
                                ↩ Click to reset and try another image
                            </button>
                        </div>
                    )}
                </div>

                {/* ── RIGHT: Results ── */}
                <div className="rounded-2xl border border-zinc-200 bg-white shadow-xl overflow-hidden min-h-[500px] flex flex-col relative">
                    <div className="h-1.5 w-full bg-gradient-to-r from-emerald-400 to-teal-400 absolute top-0 left-0 z-30" />

                    {state === "idle" && (
                        <div className="h-full flex-1 flex flex-col items-center justify-center p-10 gap-4">
                            <div className="w-12 h-12 rounded-2xl bg-zinc-50 border border-zinc-100 flex items-center justify-center shadow-inner text-zinc-300">
                                <svg
                                    width="24"
                                    height="24"
                                    viewBox="0 0 24 24"
                                    fill="none"
                                    stroke="currentColor"
                                    strokeWidth="2"
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                >
                                    <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                                    <polyline points="14 2 14 8 20 8" />
                                    <line x1="16" y1="13" x2="8" y2="13" />
                                    <line x1="16" y1="17" x2="8" y2="17" />
                                    <polyline points="10 9 9 9 8 9" />
                                </svg>
                            </div>
                            <p className="font-mono text-[13px] text-zinc-400 text-center font-medium">
                                Awaiting structured data to verify...
                            </p>
                        </div>
                    )}

                    {state === "loading" && (
                        <div className="h-full flex-1 flex items-center justify-center p-10">
                            <div className="flex flex-col gap-3 w-full max-w-sm">
                                <div className="h-20 bg-zinc-100 rounded-xl animate-pulse" />
                                <div className="h-8 bg-zinc-100 rounded-lg animate-pulse w-3/4" />
                                <div className="h-8 bg-zinc-100 rounded-lg animate-pulse w-1/2" />
                                <div className="h-8 bg-zinc-100 rounded-lg animate-pulse w-5/6" />
                            </div>
                        </div>
                    )}

                    {/* HARD-FAIL: nothing parseable came back */}
                    {state === "error" && (
                        <div className="h-full flex-1 flex flex-col items-center justify-center p-10 gap-4 animate-fade-up">
                            <div className="w-16 h-16 rounded-full bg-red-50 text-red-500 flex items-center justify-center border-4 border-red-100">
                                <svg
                                    width="28"
                                    height="28"
                                    viewBox="0 0 24 24"
                                    fill="none"
                                    stroke="currentColor"
                                    strokeWidth="2.5"
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                >
                                    <circle cx="12" cy="12" r="10" />
                                    <line x1="12" y1="8" x2="12" y2="12" />
                                    <line x1="12" y1="16" x2="12.01" y2="16" />
                                </svg>
                            </div>
                            <p className="font-mono text-[13px] text-red-600 text-center font-bold max-w-[320px] leading-relaxed">
                                {error ||
                                    "Extraction failed. Check your API key and try again."}
                            </p>
                        </div>
                    )}

                    {/* SUCCESS STATE UI */}
                    {state === "success" && tx && verification && (
                        <div className="p-8 flex flex-col h-full bg-zinc-50/50 relative animate-fade-up overflow-y-auto max-h-[600px] custom-scrollbar">
                            {/* Sticky header: title + Receipt/JSON toggle */}
                            <div className="flex items-center justify-between mb-6 sticky top-0 z-20 bg-zinc-50/90 backdrop-blur-md -mx-2 px-2 -mt-4 pt-4 pb-2 border-b border-zinc-200">
                                <div className="flex items-center gap-2">
                                    <h4 className="font-sans text-[13px] font-bold text-zinc-900">
                                        Extraction Result
                                    </h4>
                                    {data?.meta && (
                                        <span className="font-mono text-[10px] text-zinc-400">
                                            · {data.meta.latencyMs}ms
                                        </span>
                                    )}
                                </div>

                                <div className="bg-white p-1 rounded-lg border border-zinc-200 inline-flex shadow-sm">
                                    <button
                                        onClick={() => setShowRaw(false)}
                                        className={`px-3 py-1 text-xs font-mono font-bold rounded-md transition-all ${
                                            !showRaw
                                                ? "bg-emerald-50 text-emerald-700 shadow-sm"
                                                : "text-zinc-500 hover:text-zinc-700 hover:bg-zinc-100"
                                        }`}
                                    >
                                        Receipt
                                    </button>
                                    <button
                                        onClick={() => setShowRaw(true)}
                                        className={`px-3 py-1 text-xs font-mono font-bold rounded-md transition-all ${
                                            showRaw
                                                ? "bg-zinc-900 text-emerald-400 shadow-sm"
                                                : "text-zinc-500 hover:text-zinc-700 hover:bg-zinc-100"
                                        }`}
                                    >
                                        JSON
                                    </button>
                                </div>
                            </div>

                            {!showRaw ? (
                                <div className="flex flex-col gap-6 animate-fade-up">
                                    <VerdictPanel verification={verification} />
                                    <AmountCard tx={tx} />
                                    <DataTable tx={tx} />
                                    <ChecksList checks={verification.checks} />
                                </div>
                            ) : (
                                <JsonView payload={data} />
                            )}
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}

// ─────────────────────────────────────────────────────────────────────────
// Verdict + confidence panel
// ─────────────────────────────────────────────────────────────────────────
function VerdictPanel({ verification }: { verification: Verification }) {
    const theme = VERDICT_THEME[verification.verdict];
    return (
        <div
            className="rounded-[1.25rem] p-5 border shadow-sm animate-fade-up"
            style={{ background: theme.bg, borderColor: theme.border }}
        >
            <div className="flex items-center gap-4">
                <ScoreRing score={verification.score} color={theme.ring} />
                <div className="flex flex-col">
                    <span
                        className="font-mono text-[10px] uppercase tracking-[0.15em] font-bold mb-0.5"
                        style={{ color: theme.color }}
                    >
                        {theme.label}
                    </span>
                    <p
                        className="font-sans text-[13px] font-semibold leading-snug"
                        style={{ color: theme.color }}
                    >
                        {verification.summary}
                    </p>
                </div>
            </div>
            {verification.missing.length > 0 && (
                <div className="mt-4 pt-3 border-t flex flex-wrap gap-1.5" style={{ borderColor: theme.border }}>
                    <span className="font-mono text-[10px] uppercase tracking-widest font-bold text-zinc-400 mr-1 self-center">
                        Missing
                    </span>
                    {verification.missing.map((m) => (
                        <span
                            key={m}
                            className="font-mono text-[10px] font-bold px-2 py-1 rounded-md bg-white/70 border border-zinc-200 text-zinc-500"
                        >
                            {m}
                        </span>
                    ))}
                </div>
            )}
        </div>
    );
}

function ScoreRing({ score, color }: { score: number; color: string }) {
    const r = 22;
    const c = 2 * Math.PI * r;
    const offset = c - (score / 100) * c;
    return (
        <div className="relative w-[58px] h-[58px] shrink-0">
            <svg width="58" height="58" viewBox="0 0 58 58" className="-rotate-90">
                <circle cx="29" cy="29" r={r} fill="none" stroke="#e4e4e7" strokeWidth="5" />
                <circle
                    cx="29"
                    cy="29"
                    r={r}
                    fill="none"
                    stroke={color}
                    strokeWidth="5"
                    strokeLinecap="round"
                    strokeDasharray={c}
                    strokeDashoffset={offset}
                    style={{ transition: "stroke-dashoffset 0.8s cubic-bezier(0.16,1,0.3,1)" }}
                />
            </svg>
            <div className="absolute inset-0 flex items-center justify-center">
                <span className="font-sans text-[15px] font-black text-zinc-900">
                    {score}
                </span>
            </div>
        </div>
    );
}

// ─────────────────────────────────────────────────────────────────────────
// Amount hero card
// ─────────────────────────────────────────────────────────────────────────
function AmountCard({ tx }: { tx: Transaction }) {
    const statusColor =
        tx.status === "successful"
            ? "#10b981"
            : tx.status === "failed" || tx.status === "reversed"
              ? "#ef4444"
              : "#f59e0b";

    return (
        <div className="rounded-[1.25rem] p-6 border border-zinc-200 bg-white shadow-[0_2px_12px_-5px_rgba(0,0,0,0.05)] relative overflow-hidden flex flex-col">
            <div
                className="absolute top-0 left-0 w-full h-1"
                style={{ background: statusColor }}
            />
            <div className="flex items-start justify-between gap-4">
                <div className="flex flex-col">
                    <span className="font-mono text-[10px] uppercase tracking-widest text-zinc-500 font-bold mb-1">
                        {DIRECTION_LABEL[tx.direction]}
                    </span>
                    <div className="flex items-baseline gap-1.5">
                        <span className="font-sans text-2xl text-zinc-400 font-bold">
                            {tx.currency === "NGN" ? "₦" : tx.currency}
                        </span>
                        <span className="font-sans text-5xl font-black text-zinc-900 tracking-tighter">
                            {tx.amount !== null
                                ? tx.amount.toLocaleString("en-NG")
                                : tx.amountRaw || "—"}
                        </span>
                    </div>
                    {tx.fee !== null && tx.fee > 0 && (
                        <span className="font-mono text-[11px] text-zinc-400 mt-1">
                            + ₦{tx.fee.toLocaleString("en-NG")} fee
                        </span>
                    )}
                </div>
                {tx.status && (
                    <span
                        className="font-mono text-[10px] uppercase tracking-[0.15em] font-bold px-3 py-1.5 rounded-full border shadow-sm"
                        style={{
                            color: statusColor,
                            borderColor: `${statusColor}40`,
                            background: `${statusColor}10`,
                        }}
                    >
                        {tx.status}
                    </span>
                )}
            </div>

            {(tx.platform || tx.type) && (
                <div className="flex items-center gap-2 mt-6 pt-5 border-t border-zinc-100">
                    {tx.platform && (
                        <span className="font-mono text-[11px] uppercase tracking-widest px-3 py-1.5 rounded-full bg-zinc-50 border border-zinc-200 text-zinc-700 font-bold shadow-sm">
                            {tx.platformRaw || tx.platform}
                        </span>
                    )}
                    {tx.type && (
                        <span className="font-mono text-[12px] text-zinc-500 font-medium capitalize">
                            • {tx.type}
                        </span>
                    )}
                </div>
            )}
        </div>
    );
}

// ─────────────────────────────────────────────────────────────────────────
// Field data table
// ─────────────────────────────────────────────────────────────────────────
function DataTable({ tx }: { tx: Transaction }) {
    const rows: [string, string | null][] = [
        ["Sender", tx.sender],
        ["Sender Account", tx.senderAccount],
        ["Sender Bank", tx.senderBank],
        ["Recipient", tx.recipient],
        ["Recipient Account", tx.recipientAccount],
        ["Recipient Bank", tx.recipientBank],
        ["Reference", tx.reference],
        [
            "Date",
            tx.date
                ? (() => {
                      const d = new Date(tx.date as string);
                      return isNaN(d.getTime())
                          ? tx.date
                          : d.toLocaleString("en-NG", {
                                dateStyle: "medium",
                                timeStyle: "short",
                            });
                  })()
                : null,
        ],
        ["Narration", tx.narration],
    ];
    const visible = rows.filter(([, v]) => Boolean(v));

    if (visible.length === 0) {
        return (
            <div className="rounded-[1.25rem] border border-dashed border-zinc-200 bg-white p-6 text-center">
                <p className="font-mono text-[12px] text-zinc-400">
                    No additional fields could be read from this receipt.
                </p>
            </div>
        );
    }

    return (
        <div className="rounded-[1.25rem] border border-zinc-200 bg-white overflow-hidden shadow-[0_2px_12px_-5px_rgba(0,0,0,0.05)]">
            {visible.map(([label, value], i) => (
                <div
                    key={label}
                    className="flex flex-col sm:flex-row sm:items-center gap-1 sm:gap-4 px-6 py-4 hover:bg-zinc-50/80 transition-colors"
                    style={{
                        borderBottom:
                            i < visible.length - 1
                                ? "1px solid #f4f4f5"
                                : "none",
                    }}
                >
                    <span className="font-mono text-[10px] text-zinc-400 font-bold uppercase tracking-widest w-36 shrink-0">
                        {label}
                    </span>
                    <span className="font-sans text-[14px] text-zinc-800 font-semibold break-all leading-tight">
                        {value}
                    </span>
                </div>
            ))}
        </div>
    );
}

// ─────────────────────────────────────────────────────────────────────────
// Per-check feedback list
// ─────────────────────────────────────────────────────────────────────────
function ChecksList({ checks }: { checks: VerificationCheck[] }) {
    return (
        <div className="rounded-[1.25rem] border border-zinc-200 bg-white overflow-hidden shadow-[0_2px_12px_-5px_rgba(0,0,0,0.05)]">
            <div className="px-6 py-3 border-b border-zinc-100">
                <span className="font-mono text-[10px] uppercase tracking-widest text-zinc-400 font-bold">
                    Verification Checks
                </span>
            </div>
            {checks.map((c, i) => (
                <div
                    key={c.id}
                    className="flex items-start gap-3 px-6 py-3.5"
                    style={{
                        borderBottom:
                            i < checks.length - 1 ? "1px solid #f4f4f5" : "none",
                    }}
                >
                    <span
                        className={`mt-0.5 w-5 h-5 rounded-full flex items-center justify-center shrink-0 ${
                            c.passed
                                ? "bg-emerald-100 text-emerald-600"
                                : c.severity === "critical"
                                  ? "bg-red-100 text-red-600"
                                  : "bg-amber-100 text-amber-600"
                        }`}
                    >
                        <svg
                            width="11"
                            height="11"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="3.5"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                        >
                            {c.passed ? (
                                <polyline points="20 6 9 17 4 12" />
                            ) : (
                                <>
                                    <line x1="18" y1="6" x2="6" y2="18" />
                                    <line x1="6" y1="6" x2="18" y2="18" />
                                </>
                            )}
                        </svg>
                    </span>
                    <div className="flex flex-col gap-0.5">
                        <div className="flex items-center gap-2">
                            <span className="font-sans text-[13px] font-bold text-zinc-800">
                                {c.label}
                            </span>
                            {!c.passed && c.severity === "recommended" && (
                                <span className="font-mono text-[9px] uppercase tracking-wider font-bold text-amber-600 bg-amber-50 px-1.5 py-0.5 rounded">
                                    optional
                                </span>
                            )}
                        </div>
                        <span className="font-mono text-[11px] text-zinc-500 leading-relaxed">
                            {c.detail}
                        </span>
                    </div>
                </div>
            ))}
        </div>
    );
}

// ─────────────────────────────────────────────────────────────────────────
// Raw JSON view
// ─────────────────────────────────────────────────────────────────────────
function JsonView({ payload }: { payload: ExtractResponse | null }) {
    const [copied, setCopied] = useState(false);
    const json = JSON.stringify(
        { transaction: payload?.transaction, verification: payload?.verification },
        null,
        2,
    );

    const highlighted = json.replace(
        /("(\\.|[^"\\])*?"(\s*:)?|null|true|false|-?\d+(\.\d+)?)/g,
        (match) => {
            if (match.startsWith('"')) {
                if (match.trimEnd().endsWith(":"))
                    return `<span class="text-zinc-300">${match}</span>`;
                return `<span class="text-emerald-400">${match}</span>`;
            }
            if (match === "null")
                return `<span class="text-zinc-500 italic">${match}</span>`;
            if (match === "true" || match === "false")
                return `<span class="text-amber-400">${match}</span>`;
            return `<span class="text-purple-400">${match}</span>`;
        },
    );

    return (
        <div className="flex flex-col gap-4 animate-fade-up flex-1">
            <div className="relative group rounded-[1.25rem] border border-zinc-200 shadow-[0_2px_12px_-5px_rgba(0,0,0,0.05)] overflow-hidden flex-1 flex flex-col bg-zinc-950">
                <div className="flex items-center justify-between px-4 py-3 border-b border-zinc-800 bg-zinc-900/50">
                    <div className="flex items-center gap-2">
                        <div className="flex gap-1.5">
                            <div className="w-3 h-3 rounded-full bg-red-500/80" />
                            <div className="w-3 h-3 rounded-full bg-amber-500/80" />
                            <div className="w-3 h-3 rounded-full bg-emerald-500/80" />
                        </div>
                        <span className="ml-2 font-mono text-[10px] text-zinc-500 tracking-widest uppercase">
                            response.json
                        </span>
                    </div>
                    <button
                        onClick={() => {
                            navigator.clipboard.writeText(json);
                            setCopied(true);
                            setTimeout(() => setCopied(false), 1500);
                        }}
                        className="flex items-center gap-1.5 text-zinc-400 hover:text-white bg-zinc-800 hover:bg-zinc-700 px-2.5 py-1 rounded text-[11px] font-mono transition-colors"
                        title="Copy JSON"
                    >
                        <svg
                            width="12"
                            height="12"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="2"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                        >
                            <rect x="9" y="9" width="13" height="13" rx="2" ry="2" />
                            <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
                        </svg>
                        {copied ? "Copied!" : "Copy"}
                    </button>
                </div>
                <div className="p-5 overflow-auto custom-scrollbar flex-1">
                    <pre className="font-mono text-[12px] leading-7 bg-transparent border-none p-0 inline-block w-full">
                        <code
                            dangerouslySetInnerHTML={{ __html: highlighted }}
                        />
                    </pre>
                </div>
            </div>
        </div>
    );
}
