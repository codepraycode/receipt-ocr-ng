import type { Metadata } from "next";
import Demo from "@/components/Demo";
import CopyButton from "@/components/CopyButton";
import { ImagePrepSection, UseCasesSection } from "@/components/PageSections";
import Image from "next/image";

export const metadata: Metadata = {
    title: "Dispacc Receipt OCR — Verify Manual Transfers",
    description:
        "Automate manual bank transfer verification. Extract structured transaction data from uploaded proof of payments instantly using Groq.",
};

const INSTALL_SNIPPET = `npm install receipt-ocr-ng`;

const CODE_LINES: {
    text: string;
    type: "import" | "key" | "call" | "comment" | "blank";
}[] = [
    {
        text: `import { createExtractor } from "receipt-ocr-ng";`,
        type: "import",
    },
    { text: ``, type: "blank" },
    { text: `const extractor = createExtractor({`, type: "call" },
    { text: `  groqApiKey: process.env.GROQ_API_KEY,`, type: "key" },
    { text: `});`, type: "call" },
    { text: ``, type: "blank" },
    { text: `// 1. User uploads proof of payment`, type: "comment" },
    {
        text: `const { transaction } = await extractor.extractFromBase64(`,
        type: "call",
    },
    { text: `  base64Image, "image/jpeg"`, type: "call" },
    { text: `);`, type: "call" },
    { text: ``, type: "blank" },
    { text: `// 2. Programmatically verify the transfer`, type: "comment" },
    { text: `if (`, type: "call" },
    { text: `  transaction.status === "successful" &&`, type: "call" },
    { text: `  transaction.amount === expectedAmount`, type: "call" },
    { text: `) {`, type: "call" },
    { text: `  await fulfillOrder();`, type: "call" },
    { text: `}`, type: "call" },
];

// Light theme syntax highlighting
const LINE_COLORS: Record<string, string> = {
    import: "text-emerald-600 font-bold",
    key: "text-amber-600 font-semibold",
    call: "text-zinc-800",
    comment: "text-zinc-400 italic",
    blank: "text-transparent",
};

const FEATURES = [
    {
        n: "01",
        title: "Verify Proof of Payments",
        body: "Stop manually checking WhatsApp or dashboards. Let users upload receipts and automatically extract the exact sent amount, date, and status.",
    },
    {
        n: "02",
        title: "Fight Fake Receipts",
        body: "Parse the exact sender, recipient, and transaction references to cross-check against expected data and block forged screenshots.",
    },
    {
        n: "03",
        title: "Built for Nigerian Banks",
        body: "Trained to recognize standard transfer receipts from OPay, PalmPay, Kuda, Moniepoint, GTBank, Access, Zenith, and more local platforms.",
    },
    {
        n: "04",
        title: "Near-Instant Decisions",
        body: "Powered by Groq's incredibly fast inference API. Process customer uploads in milliseconds so they aren't left waiting at checkout.",
    },
    {
        n: "05",
        title: "Strictly Typed Results",
        body: "Returns a predictable ExtractResult object. Safely write logic like `if (tx.amount >= orderTotal)` without guessing data shapes.",
    },
    {
        n: "06",
        title: "Plug & Play",
        body: "No AI model tuning or prompt engineering required. Just provide your API key and pass the user's uploaded base64 image.",
    },
];

const CONTRIB_STEPS = [
    {
        cmd: "git clone https://github.com/codepraycode/dispacc-receipt-ocr",
        label: "clone",
    },
    { cmd: "pnpm install", label: "install" },
    { cmd: "cp .env.example .env.local", label: "configure" },
    { cmd: "pnpm dev", label: "run" },
];

function SectionEyebrow({ children }: { children: React.ReactNode }) {
    return (
        <p className="font-mono text-[11px] font-bold text-emerald-600 uppercase tracking-[0.2em] mb-4">
            {children}
        </p>
    );
}

const FULL_WIDTH_PADDING = "px-6 md:px-12 lg:px-16 2xl:px-24";

export default function Page() {
    return (
        <main className="min-h-screen bg-zinc-50 text-zinc-900 overflow-x-hidden w-full relative">
            {/* ── BACKGROUND PATTERN ── */}
            <div
                aria-hidden
                className="pointer-events-none fixed inset-0 z-0 w-full opacity-60"
                style={{
                    backgroundImage: `radial-gradient(#e4e4e7 1px, transparent 1px)`,
                    backgroundSize: "32px 32px",
                }}
            />

            {/* ── HERO DRAMATIC GLOW ── */}
            <div
                aria-hidden
                className="pointer-events-none fixed top-0 left-1/2 -translate-x-1/2 w-full max-w-[1200px] h-[600px] z-0 animate-glow-pulse"
                style={{
                    background:
                        "radial-gradient(ellipse at 50% 0%, rgba(16, 185, 129, 0.15) 0%, transparent 60%)",
                }}
            />

            <div className="relative z-10 w-full">
                {/* ── NAV ── */}
                <header
                    className={`border-b border-zinc-200/80 py-4 flex items-center justify-between animate-fade-in backdrop-blur-xl sticky top-0 z-50 bg-white/70 w-full ${FULL_WIDTH_PADDING} shadow-sm`}
                >
                    <div className="flex items-center gap-3">
                        <Image
                            src="/logo.svg"
                            alt="Dispacc Logo"
                            className="hover:opacity-90 transition-opacity"
                            width={170}
                            height={70}
                        />
                    </div>

                    <nav className="hidden sm:flex items-center gap-8">
                        {[
                            { label: "demo", href: "#demo" },
                            { label: "contribute", href: "#contribute" },
                            {
                                label: "npm ↗",
                                href: "https://npmjs.com/package/receipt-ocr-ng",
                                external: true,
                            },
                            {
                                label: "github ↗",
                                href: "https://github.com/codepraycode/dispacc-receipt-ocr",
                                external: true,
                            },
                        ].map((link) => (
                            <a
                                key={link.label}
                                href={link.href}
                                {...(link.external
                                    ? {
                                          target: "_blank",
                                          rel: "noopener noreferrer",
                                      }
                                    : {})}
                                className="font-mono text-[12px] font-bold text-zinc-500 hover:text-zinc-900 transition-colors duration-200 tracking-wider"
                            >
                                {link.label}
                            </a>
                        ))}
                    </nav>
                </header>

                {/* ── HERO ── */}
                <section
                    className={`${FULL_WIDTH_PADDING} pt-20 pb-24 grid grid-cols-1 lg:grid-cols-2 gap-16 lg:gap-20 xl:gap-24 items-center min-h-[85vh] w-full`}
                >
                    <div>
                        {/* Live Pill */}
                        <div className="animate-fade-up mb-8 inline-flex items-center gap-2.5 rounded-full border border-emerald-200 bg-emerald-50 shadow-sm px-4 py-1.5">
                            <span
                                className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse shadow-[0_0_8px_rgba(16,185,129,0.8)]"
                                aria-hidden
                            />
                            <span className="font-mono text-[10px] font-bold text-emerald-700 tracking-[0.15em] uppercase">
                                Available on npm
                            </span>
                        </div>

                        <h1
                            className="animate-fade-up [animation-delay:0.1s] font-sans font-black leading-[1.05] tracking-tighter mb-6 text-zinc-900"
                            style={{ fontSize: "clamp(48px, 6vw, 84px)" }}
                        >
                            Automate manual
                            <br />
                            <span className="text-transparent bg-clip-text bg-linear-to-r from-emerald-500 to-teal-500 drop-shadow-sm">
                                bank transfer
                            </span>
                            <br />
                            verification.
                        </h1>

                        <p className="animate-fade-up[animation-delay:0.2s] text-[16px] md:text-[18px] text-zinc-500 leading-relaxed mb-10 max-w-xl font-medium">
                            Stop manually checking bank receipts. Extract
                            structured transaction data from uploaded proof of
                            payments instantly to prevent fraud and speed up
                            order fulfillment.
                        </p>

                        {/* Install Box */}
                        <div className="animate-fade-up[animation-delay:0.3s] mb-8 inline-flex items-center gap-4 rounded-xl border border-zinc-200 bg-white shadow-[0_8px_30px_rgb(0,0,0,0.04)] pl-5 pr-3 py-3">
                            <span className="text-zinc-400 font-mono text-[13px]">
                                $
                            </span>
                            <code className="font-mono text-[14px] font-bold text-zinc-800 tracking-wide">
                                {INSTALL_SNIPPET}
                            </code>
                            <CopyButton text={INSTALL_SNIPPET} />
                        </div>

                        <div className="animate-fade-up [animation-delay:0.45s] flex flex-wrap items-center gap-4">
                            <a
                                href="#demo"
                                className="bg-emerald-500 text-white shadow-[0_8px_24px_rgba(16,185,129,0.3)] font-sans font-bold text-[14px] px-8 py-4 rounded-xl hover:bg-emerald-400 hover:-translate-y-0.5 active:translate-y-0 transition-all tracking-wide"
                            >
                                Verify a receipt →
                            </a>
                            <a
                                href="https://github.com/codepraycode/dispacc-receipt-ocr"
                                target="_blank"
                                rel="noopener noreferrer"
                                className="bg-white border border-zinc-200 text-zinc-700 font-sans font-bold text-[14px] px-8 py-4 rounded-xl hover:border-zinc-300 hover:bg-zinc-50 hover:-translate-y-0.5 active:translate-y-0 shadow-sm transition-all"
                            >
                                ☆ Star on GitHub
                            </a>
                        </div>
                    </div>

                    {/* Code Window */}
                    <div className="animate-fade-up[animation-delay:0.3s] relative w-full perspective-1000">
                        {/* Dramatic drop shadow */}
                        <div className="absolute -inset-4 bg-emerald-500/10 blur-3xl rounded-full z-0" />

                        <div className="relative z-10 rounded-2xl border border-zinc-200/80 bg-white/80 backdrop-blur-xl shadow-2xl overflow-hidden animate-border-glow w-full transform md:-rotate-y-2 md:rotate-x-2 transition-transform duration-700 hover:rotate-0">
                            {/* Window header */}
                            <div className="bg-zinc-50/80 border-b border-zinc-200 px-5 py-3.5 flex items-center justify-between">
                                <div className="flex items-center gap-2">
                                    <span className="w-3 h-3 rounded-full bg-red-400 shadow-sm" />
                                    <span className="w-3 h-3 rounded-full bg-amber-400 shadow-sm" />
                                    <span className="w-3 h-3 rounded-full bg-emerald-400 shadow-sm" />
                                </div>
                                <span className="font-mono text-[11px] font-bold text-zinc-400 tracking-widest">
                                    verifyTransfer.ts
                                </span>
                                <div className="flex items-center gap-1.5">
                                    <span className="font-mono text-[10px] font-bold text-zinc-400 bg-zinc-200/50 px-2 py-0.5 rounded">
                                        TS
                                    </span>
                                </div>
                            </div>

                            {/* Code body */}
                            <pre className="px-6 py-8 overflow-x-auto w-full custom-scrollbar bg-white">
                                <code className="font-mono text-[13px] leading-loose block min-w-max">
                                    {CODE_LINES.map((line, i) => (
                                        <span
                                            key={i}
                                            className={`block ${LINE_COLORS[line.type]}`}
                                        >
                                            {line.text || " "}
                                        </span>
                                    ))}
                                    <span className="block text-zinc-800 after:content-['▋'] after:animate-cursor-blink after:text-emerald-500 mt-1">
                                        {" "}
                                    </span>
                                </code>
                            </pre>
                        </div>
                    </div>
                </section>

                {/* ── FLOATING GLOBAL PASTE HINT ── */}
                <div className="w-full text-center py-6 animate-fade-in[animation-delay:1s]">
                    <div className="inline-flex items-center gap-3 bg-white/80 backdrop-blur-md border border-zinc-200 shadow-lg px-6 py-3 rounded-full">
                        <span className="relative flex h-3 w-3">
                            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                            <span className="relative inline-flex rounded-full h-3 w-3 bg-emerald-500"></span>
                        </span>
                        <span className="font-mono text-[12px] font-bold text-zinc-600">
                            Pro tip: Press{" "}
                            <kbd className="bg-zinc-100 border border-zinc-200 px-1.5 rounded text-zinc-800">
                                Ctrl+V
                            </kbd>{" "}
                            anywhere to instantly verify a screenshot
                        </span>
                    </div>
                </div>

                {/* ── LIVE DEMO ── */}
                <section
                    id="demo"
                    className={`py-24 ${FULL_WIDTH_PADDING} w-full relative`}
                >
                    <div className="mb-12 text-center max-w-2xl mx-auto">
                        <SectionEyebrow>
                            live verification playground
                        </SectionEyebrow>
                        <h2 className="font-sans text-3xl lg:text-4xl font-black text-zinc-900 tracking-tight mb-4">
                            Test your customers&apos; receipts.
                        </h2>
                        <p className="text-[16px] text-zinc-500 font-medium">
                            Drag a file, click to upload, or paste a proof of
                            payment screenshot. The entire page is a dropzone.
                        </p>
                    </div>
                    <div className="w-full max-w-6xl mx-auto">
                        <Demo />
                    </div>
                </section>

                {/* ── FEATURES ── */}
                <section
                    className={`border-t border-zinc-200 bg-white py-24 ${FULL_WIDTH_PADDING} w-full`}
                >
                    <div className="mb-16">
                        <SectionEyebrow>why build with this</SectionEyebrow>
                        <h2 className="font-sans text-3xl lg:text-4xl font-black text-zinc-900 tracking-tight">
                            Replace manual checks with code.
                        </h2>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 w-full">
                        {FEATURES.map((f) => (
                            <div
                                key={f.n}
                                className="group bg-zinc-50 rounded-2xl border border-zinc-200 p-8 lg:p-10 transition-all duration-300 hover:bg-white hover:shadow-xl hover:border-emerald-200"
                            >
                                <span className="group-hover:text-emerald-500 font-mono text-[12px] text-zinc-400 font-black tracking-widest block mb-5 transition-colors">
                                    {f.n}
                                </span>
                                <h3 className="font-sans text-[18px] font-black text-zinc-900 mb-3 tracking-wide">
                                    {f.title}
                                </h3>
                                <p className="text-[14px] text-zinc-600 leading-relaxed font-medium">
                                    {f.body}
                                </p>
                            </div>
                        ))}
                    </div>
                </section>

                <UseCasesSection FULL_WIDTH_PADDING={FULL_WIDTH_PADDING} />
                <ImagePrepSection FULL_WIDTH_PADDING={FULL_WIDTH_PADDING} />

                {/* ── CONTRIBUTE ── */}
                <section
                    id="contribute"
                    className={`border-t border-zinc-200 bg-zinc-50 py-24 ${FULL_WIDTH_PADDING} w-full`}
                >
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-16 xl:gap-24 items-start w-full">
                        <div>
                            <SectionEyebrow>open source</SectionEyebrow>
                            <h2 className="font-sans text-4xl lg:text-5xl font-black text-zinc-900 tracking-tighter leading-[1.1] mb-6">
                                Built in the open.
                                <br />
                                <span className="text-transparent bg-clip-text bg-linear-to-r from-emerald-500 to-teal-500">
                                    Contributions welcome.
                                </span>
                            </h2>
                            <p className="text-[16px] text-zinc-500 font-medium leading-relaxed mb-10 max-w-2xl">
                                Dispacc is an open-source tool built to help
                                Nigerian developers safely process manual
                                payments without the operational headache. Want
                                to add support for a new bank or improve
                                accuracy? Pull requests are highly encouraged.
                            </p>

                            <div className="flex flex-wrap gap-4">
                                <a
                                    href="https://github.com/codepraycode/dispacc-receipt-ocr/fork"
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="bg-zinc-900 text-white font-sans font-bold text-[13px] px-6 py-3.5 rounded-xl hover:bg-zinc-800 hover:-translate-y-0.5 transition-all tracking-wide shadow-md"
                                >
                                    Fork on GitHub →
                                </a>
                                <a
                                    href="https://github.com/codepraycode/dispacc-receipt-ocr/issues/new"
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="bg-white border border-zinc-200 text-zinc-700 font-sans font-bold text-[13px] px-6 py-3.5 rounded-xl hover:bg-zinc-50 hover:border-zinc-300 hover:-translate-y-0.5 transition-all shadow-sm"
                                >
                                    Open an issue
                                </a>
                            </div>
                        </div>

                        <div className="w-full bg-white rounded-3xl p-8 border border-zinc-200 shadow-xl shadow-zinc-200/50">
                            <p className="font-mono text-[11px] font-bold text-zinc-400 uppercase tracking-widest mb-6">
                                get started locally
                            </p>
                            <div className="flex flex-col gap-2 w-full">
                                {CONTRIB_STEPS.map((step, i) => (
                                    <div
                                        key={step.label}
                                        className="flex items-center gap-4 bg-zinc-50 border border-zinc-100 rounded-xl px-5 py-4"
                                    >
                                        <span className="font-mono text-[11px] font-black text-emerald-500 w-5 shrink-0">
                                            {String(i + 1).padStart(2, "0")}
                                        </span>
                                        <span className="font-mono text-[10px] font-bold text-zinc-400 uppercase tracking-widest w-24 shrink-0">
                                            {step.label}
                                        </span>
                                        <code className="font-mono text-[13px] font-bold text-zinc-800 min-w-0 truncate">
                                            {step.cmd}
                                        </code>
                                    </div>
                                ))}
                            </div>

                            <div className="mt-8 pt-6 border-t border-zinc-100">
                                <p className="text-[13px] text-zinc-600 font-medium">
                                    Need a{" "}
                                    <code className="text-zinc-800 font-bold bg-zinc-100 border border-zinc-200 px-1.5 py-0.5 rounded">
                                        GROQ_API_KEY
                                    </code>
                                    ?{" "}
                                    <a
                                        href="https://console.groq.com"
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="text-emerald-600 font-bold hover:text-emerald-700 underline underline-offset-4 transition-colors"
                                    >
                                        Get one free at console.groq.com ↗
                                    </a>
                                </p>
                            </div>
                        </div>
                    </div>
                </section>

                {/* ── FOOTER ── */}
                <footer
                    className={`border-t border-zinc-200 bg-white py-12 ${FULL_WIDTH_PADDING} w-full`}
                >
                    <div className="flex flex-col lg:flex-row items-center justify-between gap-6 w-full">
                        <div className="flex items-center gap-3">
                            <Image
                                src="/logo.svg"
                                alt="Dispacc Logo"
                                className="hover:opacity-90 transition-opacity"
                                width={140}
                                height={60}
                            />
                        </div>

                        <p className="font-mono text-[12px] text-zinc-500 font-medium text-center">
                            Built with ❤ by{" "}
                            <a
                                href="https://github.com/codepraycode"
                                target="_blank"
                                rel="noopener noreferrer"
                                className="text-zinc-800 font-bold hover:text-emerald-600 transition-colors underline underline-offset-4"
                            >
                                @codepraycode
                            </a>
                        </p>

                        <div className="flex items-center gap-6">
                            {[
                                {
                                    label: "npm",
                                    href: "https://npmjs.com/package/receipt-ocr-ng",
                                },
                                {
                                    label: "github",
                                    href: "https://github.com/codepraycode/dispacc-receipt-ocr",
                                },
                            ].map((l) => (
                                <a
                                    key={l.label}
                                    href={l.href}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="font-mono text-[11px] font-bold text-zinc-400 hover:text-zinc-900 transition-colors tracking-widest uppercase"
                                >
                                    {l.label}
                                </a>
                            ))}
                        </div>
                    </div>
                </footer>
            </div>
        </main>
    );
}
