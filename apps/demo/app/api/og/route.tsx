import { ImageResponse } from "next/og";

export async function GET() {
    return new ImageResponse(
        <div
            style={{
                display: "flex",
                width: "100%",
                height: "100%",
                background: "linear-gradient(135deg, #0f172a 0%, #1e2937 100%)",
                flexDirection: "row",
                alignItems: "center",
                justifyContent: "center",
                padding: "80px",
            }}
        >
            <div
                style={{
                    display: "flex",
                    width: "100%",
                    height: "100%",
                    alignItems: "center",
                    gap: "60px",
                }}
            >
                {/* Left Icon */}
                <div
                    style={{
                        display: "flex",
                        flexDirection: "column",
                        justifyContent: "center",
                        alignItems: "center",
                        width: "280px",
                        height: "280px",
                        borderRadius: "50px",
                        background: "#0f172a",
                        border: "16px solid #10b981",
                        position: "relative",
                        flexShrink: 0,
                        boxShadow: "0 25px 50px -12px rgba(16, 185, 129, 0.25)",
                    }}
                >
                    {/* Hex shape approximation using absolute squares and transforms if needed, or simple elements */}
                    {/* We'll just draw a nice receipt-like symbol using divs */}
                    <div
                        style={{
                            display: "flex",
                            flexDirection: "column",
                            gap: "20px",
                            alignItems: "center",
                        }}
                    >
                        <div
                            style={{
                                width: "120px",
                                height: "120px",
                                display: "flex",
                                alignItems: "center",
                                justifyContent: "center",
                            }}
                        >
                            <svg
                                width="100"
                                height="100"
                                viewBox="0 0 24 24"
                                fill="none"
                                stroke="#10b981"
                                strokeWidth="2"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                            >
                                <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                                <polyline points="17 8 12 3 7 8" />
                                <line x1="12" y1="3" x2="12" y2="15" />
                            </svg>
                        </div>
                        <div
                            style={{
                                display: "flex",
                                flexDirection: "column",
                                gap: "12px",
                                width: "100px",
                            }}
                        >
                            <div
                                style={{
                                    height: "10px",
                                    width: "100px",
                                    background: "#e2e8f0",
                                    borderRadius: "4px",
                                }}
                            />
                            <div
                                style={{
                                    height: "10px",
                                    width: "80px",
                                    background: "#e2e8f0",
                                    borderRadius: "4px",
                                }}
                            />
                            <div
                                style={{
                                    height: "10px",
                                    width: "60px",
                                    background: "#e2e8f0",
                                    borderRadius: "4px",
                                }}
                            />
                        </div>
                    </div>
                </div>

                {/* Right Text Content */}
                <div
                    style={{
                        display: "flex",
                        flexDirection: "column",
                        justifyContent: "center",
                    }}
                >
                    <div
                        style={{
                            fontSize: "100px",
                            fontWeight: 900,
                            color: "white",
                            letterSpacing: "-4px",
                            lineHeight: 1,
                        }}
                    >
                        Dispacc
                    </div>
                    <div
                        style={{
                            fontSize: "65px",
                            fontWeight: 700,
                            color: "#10b981",
                            letterSpacing: "-2px",
                            marginTop: "10px",
                        }}
                    >
                        Receipt OCR
                    </div>

                    <div
                        style={{
                            fontSize: "36px",
                            fontWeight: 500,
                            color: "#94a3b8",
                            marginTop: "30px",
                        }}
                    >
                        Instant Nigerian Bank Transfer Verification
                    </div>

                    <div
                        style={{
                            display: "flex",
                            width: "650px",
                            height: "6px",
                            background:
                                "linear-gradient(90deg, #10b981 0%, #14b8a6 100%)",
                            borderRadius: "4px",
                            marginTop: "40px",
                        }}
                    />

                    <div
                        style={{
                            fontSize: "24px",
                            fontWeight: 600,
                            color: "#64748b",
                            letterSpacing: "3px",
                            fontFamily: "monospace",
                            marginTop: "25px",
                        }}
                    >
                        BUILT FOR NIGERIAN BUSINESSES
                    </div>
                </div>
            </div>
        </div>,
        {
            width: 1200,
            height: 630,
        },
    );
}
