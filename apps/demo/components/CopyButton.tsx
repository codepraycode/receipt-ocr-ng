"use client";

import { useState } from "react";

interface CopyButtonProps {
    text: string;
    id?: string;
}

export default function CopyButton({ text, id }: CopyButtonProps) {
    const [copied, setCopied] = useState(false);

    const handleCopy = () => {
        // Support dynamic text swapping from the install tab switcher
        const el = id ? document.getElementById(id) : null;
        const toCopy = el?.getAttribute("data-text") ?? text;

        navigator.clipboard.writeText(toCopy).then(() => {
            setCopied(true);
            setTimeout(() => setCopied(false), 2000);
        });
    };

    return (
        <button
            id={id}
            data-text={text}
            onClick={handleCopy}
            aria-label="Copy to clipboard"
            className="flex items-center gap-1.5 font-mono text-[10px] font-bold text-zinc-600 hover:text-emerald-400 transition-colors duration-150 px-2 py-1.5 rounded-lg hover:bg-zinc-800 flex-shrink-0"
        >
            {copied ? (
                <>
                    <svg
                        width="12"
                        height="12"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2.5"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                    >
                        <polyline points="20 6 9 17 4 12" />
                    </svg>
                    <span className="text-emerald-400">copied!</span>
                </>
            ) : (
                <>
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
                        <rect
                            x="9"
                            y="9"
                            width="13"
                            height="13"
                            rx="2"
                            ry="2"
                        />
                        <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
                    </svg>
                    <span>copy</span>
                </>
            )}
        </button>
    );
}
