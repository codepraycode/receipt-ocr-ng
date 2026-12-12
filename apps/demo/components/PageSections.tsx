/**
 * Drop these two sections into page.tsx
 *
 * 1. <ImagePrepSection />  — replaces or supplements your existing "preparation" section
 * 2. <UseCasesSection />   — new section on the problem/solution narrative
 *
 * Both use the same FULL_WIDTH_PADDING constant from your page.tsx.
 * Import SectionEyebrow from the same file or copy the definition below.
 */

// ─────────────────────────────────────────────
// SECTION 1: Image preparation guide
// ─────────────────────────────────────────────

const PREP_STEPS = [
    {
        n: "01",
        icon: (
            <svg
                width="20"
                height="20"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
            >
                <rect x="3" y="3" width="18" height="18" rx="2" ry="2" />
                <circle cx="8.5" cy="8.5" r="1.5" />
                <polyline points="21 15 16 10 5 21" />
            </svg>
        ),
        title: "Use a clear screenshot",
        body: "The entire receipt should be visible — crop out unrelated UI like notification bars or browser chrome. Make sure amount, bank name, and date are all legible.",
    },
    {
        n: "02",
        icon: (
            <svg
                width="20"
                height="20"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
            >
                <polyline points="22 12 18 12 15 21 9 3 6 12 2 12" />
            </svg>
        ),
        title: "Keep it under 6MB",
        body: "Most phone screenshots are well below this limit. If you're resizing before upload, aim for at least 800px in the shorter dimension to preserve OCR accuracy.",
    },
    {
        n: "03",
        icon: (
            <svg
                width="20"
                height="20"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
            >
                <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                <polyline points="14 2 14 8 20 8" />
            </svg>
        ),
        title: "Supported formats",
        body: "JPG, PNG, or WEBP only. Screenshots from all major Nigerian banking apps export as JPG or PNG by default — no conversion needed.",
    },
    {
        n: "04",
        icon: (
            <svg
                width="20"
                height="20"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
            >
                <rect x="2" y="3" width="20" height="14" rx="2" ry="2" />
                <line x1="8" y1="21" x2="16" y2="21" />
                <line x1="12" y1="17" x2="12" y2="21" />
            </svg>
        ),
        title: "Convert to base64 before sending",
        body: "The library accepts base64-encoded strings, not raw File objects. Use the snippet below on the client side before calling the extractor.",
    },
];

export function ImagePrepSection({
    FULL_WIDTH_PADDING,
}: {
    FULL_WIDTH_PADDING: string;
}) {
    return (
        <section
            className={`border-t border-zinc-200 bg-white py-24 ${FULL_WIDTH_PADDING} w-full`}
        >
            <div className="mb-14">
                <p className="font-mono text-[11px] font-bold text-emerald-600 uppercase tracking-[0.2em] mb-4">
                    image preparation
                </p>
                <h2 className="font-sans text-3xl lg:text-4xl font-black text-zinc-900 tracking-tight mb-4">
                    Get the best extraction results.
                </h2>
                <p className="text-[16px] text-zinc-500 font-medium max-w-xl">
                    A few simple rules to make sure OCR can reliably read the
                    receipt before you send it to the engine.
                </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-16 w-full">
                {PREP_STEPS.map((step) => (
                    <div
                        key={step.n}
                        className="group flex gap-5 bg-zinc-50 rounded-2xl border border-zinc-200 p-7 hover:bg-white hover:shadow-xl hover:border-emerald-200 transition-all duration-300"
                    >
                        <div className="shrink-0 w-10 h-10 rounded-xl bg-white border border-zinc-200 flex items-center justify-center text-zinc-500 group-hover:text-emerald-500 group-hover:border-emerald-200 transition-colors shadow-sm">
                            {step.icon}
                        </div>
                        <div>
                            <span className="font-mono text-[10px] font-black text-zinc-400 group-hover:text-emerald-500 uppercase tracking-widest block mb-2 transition-colors">
                                {step.n}
                            </span>
                            <h3 className="font-sans text-[16px] font-black text-zinc-900 mb-2">
                                {step.title}
                            </h3>
                            <p className="text-[13px] text-zinc-600 leading-relaxed font-medium">
                                {step.body}
                            </p>
                        </div>
                    </div>
                ))}
            </div>

            {/* Code snippet for base64 conversion */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-10 items-start">
                <div>
                    <p className="font-mono text-[11px] font-bold text-zinc-400 uppercase tracking-widest mb-3">
                        client-side — file input → base64
                    </p>
                    <div className="rounded-2xl border border-zinc-200 overflow-hidden shadow-md">
                        <div className="bg-zinc-900 px-5 py-3 border-b border-zinc-800 flex items-center gap-2">
                            <div className="w-3 h-3 rounded-full bg-red-500/70" />
                            <div className="w-3 h-3 rounded-full bg-amber-500/70" />
                            <div className="w-3 h-3 rounded-full bg-emerald-500/70" />
                            <span className="ml-3 font-mono text-[10px] text-zinc-500 tracking-widest uppercase">
                                prepareImage.ts
                            </span>
                        </div>
                        <pre className="bg-zinc-950 text-zinc-300 px-6 py-6 overflow-x-auto text-[12.5px] font-mono leading-[1.9] custom-scrollbar">
                            {`// File comes from an <input type="file"> or drag-drop
const file: File = e.target.files[0];

// 1. Read the raw bytes
const arrayBuffer = await file.arrayBuffer();

// 2. Encode to base64 (works in all modern browsers)
const base64Image = btoa(
  String.fromCharCode(
    ...new Uint8Array(arrayBuffer)
  )
);

// 3. Pass to the extractor
const { transaction } = await extractor
  .extractFromBase64(base64Image, file.type);`}
                        </pre>
                    </div>
                </div>

                <div>
                    <p className="font-mono text-[11px] font-bold text-zinc-400 uppercase tracking-widest mb-3">
                        server-side — multer / formdata upload
                    </p>
                    <div className="rounded-2xl border border-zinc-200 overflow-hidden shadow-md">
                        <div className="bg-zinc-900 px-5 py-3 border-b border-zinc-800 flex items-center gap-2">
                            <div className="w-3 h-3 rounded-full bg-red-500/70" />
                            <div className="w-3 h-3 rounded-full bg-amber-500/70" />
                            <div className="w-3 h-3 rounded-full bg-emerald-500/70" />
                            <span className="ml-3 font-mono text-[10px] text-zinc-500 tracking-widest uppercase">
                                uploadHandler.ts
                            </span>
                        </div>
                        <pre className="bg-zinc-950 text-zinc-300 px-6 py-6 overflow-x-auto text-[12.5px] font-mono leading-[1.9] custom-scrollbar">
                            {`// If you receive a Buffer from multer / fs.readFile:
const fileBuffer: Buffer = req.file.buffer;

// Convert Node.js Buffer → base64 string
const base64Image = fileBuffer.toString("base64");
const mimeType    = req.file.mimetype; // e.g. "image/jpeg"

// Extract
const { transaction } = await extractor
  .extractFromBase64(base64Image, mimeType);

// Cross-check against your order
if (
  transaction.status === "successful" &&
  transaction.amount >= order.total
) {
  await fulfillOrder(order.id);
}`}
                        </pre>
                    </div>
                </div>
            </div>
        </section>
    );
}

// ─────────────────────────────────────────────
// SECTION 2: Use cases — the problem narrative
// ─────────────────────────────────────────────

const USE_CASES = [
    {
        tag: "E-commerce & marketplaces",
        icon: (
            <svg
                width="22"
                height="22"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
            >
                <circle cx="9" cy="21" r="1" />
                <circle cx="20" cy="21" r="1" />
                <path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6" />
            </svg>
        ),
        problem:
            "Customers send WhatsApp screenshots as proof of payment. Staff manually check a bank dashboard before releasing orders — slow, error-prone, and impossible to scale.",
        solution:
            "Upload the screenshot, extract structured data in milliseconds, and auto-approve orders where the amount and recipient match. No human in the loop for clear cases.",
        stat: "Eliminate manual review",
    },
    {
        tag: "Ticket & event sales",
        icon: (
            <svg
                width="22"
                height="22"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
            >
                <path d="M2 9a3 3 0 0 1 0 6v2a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-2a3 3 0 0 1 0-6V7a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2v2z" />
                <line x1="9" y1="9" x2="9.01" y2="9" />
                <line x1="15" y1="15" x2="15.01" y2="15" />
                <line x1="9" y1="15" x2="15" y2="9" />
            </svg>
        ),
        problem:
            "At gate check-in or during high-volume pre-sales, operators receive hundreds of transfer receipts and cannot verify each one before doors open.",
        solution:
            "Programmatically validate reference numbers, amounts, and timestamps against your order database. Flag duplicates or mismatched amounts before seats are issued.",
        stat: "Block duplicate submissions",
    },
    {
        tag: "Freelancer & service platforms",
        icon: (
            <svg
                width="22"
                height="22"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
            >
                <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
                <circle cx="9" cy="7" r="4" />
                <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
                <path d="M16 3.13a4 4 0 0 1 0 7.75" />
            </svg>
        ),
        problem:
            "Platforms that release funds or unlock features on payment confirmation rely on users self-reporting. A forged or reused screenshot bypasses the whole system.",
        solution:
            "Extract sender name, recipient account, and reference number to cross-check against the expected payer and transaction. Reject screenshots that don't pass all three checks.",
        stat: "Detect forged receipts",
    },
    {
        tag: "Logistics & delivery",
        icon: (
            <svg
                width="22"
                height="22"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
            >
                <rect x="1" y="3" width="15" height="13" />
                <polygon points="16 8 20 8 23 11 23 16 16 16 16 8" />
                <circle cx="5.5" cy="18.5" r="2.5" />
                <circle cx="18.5" cy="18.5" r="2.5" />
            </svg>
        ),
        problem:
            "Cash-on-delivery alternatives require dispatchers to confirm transfers at the door. Network issues or rushed checks mean fraudulent payments slip through.",
        solution:
            "Drivers or dispatch apps can scan uploaded receipts on-device or via API, confirming payment before handing over the package without calling HQ.",
        stat: "Confirm payment at handoff",
    },
    {
        tag: "SaaS & subscription apps",
        icon: (
            <svg
                width="22"
                height="22"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
            >
                <polyline points="22 12 18 12 15 21 9 3 6 12 2 12" />
            </svg>
        ),
        problem:
            "Apps that accept manual bank transfer as a billing option require support staff to match reference codes to user accounts — hours of manual reconciliation daily.",
        solution:
            "When a user uploads their receipt, automatically extract the reference number, match it to their pending invoice, and activate their subscription without human intervention.",
        stat: "Automate reconciliation",
    },
    {
        tag: "Escrow & lending",
        icon: (
            <svg
                width="22"
                height="22"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
            >
                <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
                <path d="M7 11V7a5 5 0 0 1 10 0v4" />
            </svg>
        ),
        problem:
            "Trust-sensitive workflows like escrow and short-term lending require auditable proof that funds were actually transferred — not just a screenshot that anyone could stage.",
        solution:
            "Extract and store structured transaction records (amount, timestamp, reference) as a verifiable audit trail. Surface warnings when data is inconsistent or fields are missing.",
        stat: "Build an audit trail",
    },
];

export function UseCasesSection({
    FULL_WIDTH_PADDING,
}: {
    FULL_WIDTH_PADDING: string;
}) {
    return (
        <section
            className={`border-t border-zinc-200 bg-zinc-50 py-24 ${FULL_WIDTH_PADDING} w-full`}
        >
            {/* Intro */}
            <div className="mb-16 max-w-3xl">
                <p className="font-mono text-[11px] font-bold text-emerald-600 uppercase tracking-[0.2em] mb-4">
                    the real problem
                </p>
                <h2 className="font-sans text-3xl lg:text-5xl font-black text-zinc-900 tracking-tight mb-6 leading-[1.1]">
                    Every Nigerian business <br className="hidden lg:block" />
                    is solving this{" "}
                    <span className="text-transparent bg-clip-text bg-gradient-to-r from-emerald-500 to-teal-500">
                        manually.
                    </span>
                </h2>
                <p className="text-[16px] md:text-[18px] text-zinc-500 font-medium leading-relaxed">
                    Bank transfer is the dominant payment method in Nigeria —
                    but there is no programmatic way to verify a receipt.
                    Businesses currently trust screenshots, rely on staff to
                    check dashboards, or risk fraud.{" "}
                    <span className="text-zinc-800 font-bold">
                        receipt-ocr-ng
                    </span>{" "}
                    turns proof of payment into structured, verifiable data your
                    code can act on.
                </p>
            </div>

            {/* Use case grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 w-full">
                {USE_CASES.map((uc) => (
                    <div
                        key={uc.tag}
                        className="group bg-white rounded-2xl border border-zinc-200 p-7 flex flex-col gap-5 hover:shadow-xl hover:border-emerald-200 transition-all duration-300"
                    >
                        {/* Tag + Icon */}
                        <div className="flex items-center justify-between">
                            <span className="font-mono text-[10px] font-black text-emerald-600 uppercase tracking-widest bg-emerald-50 border border-emerald-100 px-3 py-1 rounded-full">
                                {uc.tag}
                            </span>
                            <div className="w-9 h-9 rounded-xl bg-zinc-50 border border-zinc-200 flex items-center justify-center text-zinc-400 group-hover:text-emerald-500 group-hover:border-emerald-200 transition-colors shrink-0">
                                {uc.icon}
                            </div>
                        </div>

                        {/* Problem */}
                        <div>
                            <p className="font-mono text-[10px] font-bold text-red-400 uppercase tracking-wider mb-2">
                                The problem
                            </p>
                            <p className="text-[13px] text-zinc-600 leading-relaxed font-medium">
                                {uc.problem}
                            </p>
                        </div>

                        {/* Divider */}
                        <div className="border-t border-zinc-100" />

                        {/* Solution */}
                        <div>
                            <p className="font-mono text-[10px] font-bold text-emerald-500 uppercase tracking-wider mb-2">
                                With receipt-ocr-ng
                            </p>
                            <p className="text-[13px] text-zinc-700 leading-relaxed font-medium">
                                {uc.solution}
                            </p>
                        </div>

                        {/* Outcome chip */}
                        <div className="mt-auto pt-2">
                            <span className="inline-flex items-center gap-1.5 font-mono text-[11px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-3 py-1.5 rounded-full">
                                <span className="text-emerald-500">✓</span>
                                {uc.stat}
                            </span>
                        </div>
                    </div>
                ))}
            </div>

            {/* Bottom call-to-action strip */}
            <div className="mt-14 rounded-3xl bg-zinc-900 px-10 py-10 flex flex-col lg:flex-row items-center justify-between gap-8 w-full">
                <div>
                    <p className="font-mono text-[11px] font-bold text-zinc-400 uppercase tracking-widest mb-3">
                        ready to integrate?
                    </p>
                    <h3 className="font-sans text-2xl lg:text-3xl font-black text-white tracking-tight">
                        Two function calls. Zero dashboards.
                    </h3>
                    <p className="text-[14px] text-zinc-400 font-medium mt-2 max-w-md">
                        Install the package, provide your Groq API key, and
                        start verifying receipts in minutes.
                    </p>
                </div>
                <div className="flex flex-wrap gap-4 shrink-0">
                    <a
                        href="#demo"
                        className="bg-emerald-500 text-white shadow-[0_8px_24px_rgba(16,185,129,0.25)] font-sans font-bold text-[14px] px-8 py-4 rounded-xl hover:bg-emerald-400 hover:-translate-y-0.5 active:translate-y-0 transition-all tracking-wide"
                    >
                        Try the demo →
                    </a>
                    <a
                        href="https://npmjs.com/package/receipt-ocr-ng"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="bg-zinc-800 border border-zinc-700 text-zinc-100 font-sans font-bold text-[14px] px-8 py-4 rounded-xl hover:bg-zinc-700 hover:-translate-y-0.5 active:translate-y-0 transition-all shadow-sm"
                    >
                        npm install ↗
                    </a>
                </div>
            </div>
        </section>
    );
}
