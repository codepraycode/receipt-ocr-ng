export default function Logo({
    className = "w-8 h-8",
}: {
    className?: string;
}) {
    return (
        <svg
            xmlns="http://www.w3.org/2000/svg"
            viewBox="0 0 100 100"
            className={className}
            fill="none"
        >
            <defs>
                <linearGradient
                    id="emeraldGradient"
                    x1="0%"
                    y1="0%"
                    x2="100%"
                    y2="100%"
                >
                    <stop offset="0%" stopColor="#10b981" /> {/* emerald-500 */}
                    <stop offset="100%" stopColor="#0f766e" /> {/* teal-700 */}
                </linearGradient>
                <linearGradient
                    id="scannerGlow"
                    x1="0%"
                    y1="0%"
                    x2="100%"
                    y2="0%"
                >
                    <stop offset="0%" stopColor="#34d399" stopOpacity="0" />
                    <stop offset="50%" stopColor="#34d399" stopOpacity="1" />
                    <stop offset="100%" stopColor="#34d399" stopOpacity="0" />
                </linearGradient>
            </defs>

            {/* Background Hexagon */}
            <path
                d="M50 5L90 27.5V72.5L50 95L10 72.5V27.5L50 5Z"
                fill="url(#emeraldGradient)"
            />

            {/* Inner Document/Receipt */}
            <rect x="30" y="25" width="40" height="50" rx="4" fill="#ffffff" />

            {/* Receipt Lines */}
            <path
                d="M40 38H60"
                stroke="#d4d4d8"
                strokeWidth="4"
                strokeLinecap="round"
            />
            <path
                d="M40 48H55"
                stroke="#d4d4d8"
                strokeWidth="4"
                strokeLinecap="round"
            />
            <path
                d="M40 58H60"
                stroke="#d4d4d8"
                strokeWidth="4"
                strokeLinecap="round"
            />

            {/* Glowing Scanner Line */}
            <rect
                x="25"
                y="50"
                width="50"
                height="3"
                fill="url(#scannerGlow)"
            />

            {/* Scanner Dots */}
            <circle cx="25" cy="51.5" r="3" fill="#a7f3d0" />
            <circle cx="75" cy="51.5" r="3" fill="#a7f3d0" />
        </svg>
    );
}
