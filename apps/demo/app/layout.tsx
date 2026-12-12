import type { Metadata } from "next";
import "./globals.css";
import "@/config/env"; // Validate environment variables on startup / build time

export const metadata: Metadata = {
    title: "Dispacc Receipt OCR — receipt-ocr-ng",
    description:
        "Extract structured transaction data from Nigerian bank receipts using a lightweight OCR pipeline powered by Groq.",
    openGraph: {
        title: "Dispacc Receipt OCR",
        description:
            "Instant Nigerian Bank Transfer Verification & Data Extraction",
        url: "https://dispacc-ocr.vercel.app", // Adjust to your actual domain
        siteName: "Dispacc",
        images: [
            {
                url: "/api/og", // Points to your newly created OG route
                width: 1200,
                height: 630,
            },
        ],
        locale: "en_NG",
        type: "website",
    },
    twitter: {
        card: "summary_large_image",
        title: "Dispacc Receipt OCR",
        description:
            "Instant Nigerian Bank Transfer Verification & Data Extraction",
        images: ["/api/og"], // Reuse the same endpoint for Twitter cards
    },
};

export default function RootLayout({
    children,
}: {
    children: React.ReactNode;
}) {
    return (
        <html lang="en" className="scroll-smooth">
            {/* 
              1. Removed max-w-[960px] and p-6 wrapper
              2. Removed duplicate footer (page.tsx has a better one)
              3. Matched base background color to your page design
              4. Added antialiased for crisper font rendering
            */}
            <body className="bg-[#070707] text-white font-sans antialiased min-h-screen flex flex-col">
                {children}
            </body>
        </html>
    );
}
