// "Medi": a capsule-shaped bot with a medical cross on its cap.
// Plain SVG, so it stays sharp at any size.
export default function MedBot({ size = 64, className = '' }) {
    return (
        <svg
            width={size}
            height={size}
            viewBox="0 0 64 64"
            className={className}
            role="img"
            aria-label="Medi, the MedSure assistant"
        >
            <ellipse cx="32" cy="60.5" rx="12" ry="2.5" fill="#0c4a6e" opacity=".12" />

            {/* body: white lower half, blue cap */}
            <rect x="17" y="5" width="30" height="52" rx="15" fill="#ffffff" stroke="#0369a1" strokeWidth="2.5" />
            <path
                d="M17 32V20a15 15 0 0 1 30 0v12H17z"
                fill="#0ea5e9"
                stroke="#0369a1"
                strokeWidth="2.5"
                strokeLinejoin="round"
            />
            <path d="M32 15v10M27 20h10" stroke="#ffffff" strokeWidth="2.6" strokeLinecap="round" />
            <path d="M22 23q0-7 6-10" stroke="#ffffff" strokeWidth="2" strokeLinecap="round" fill="none" opacity=".55" />

            {/* little hands */}
            <circle cx="13.5" cy="42" r="3.6" fill="#ffffff" stroke="#0369a1" strokeWidth="2.2" />
            <circle cx="50.5" cy="42" r="3.6" fill="#ffffff" stroke="#0369a1" strokeWidth="2.2" />

            {/* face */}
            <g className="animate-blink origin-center [transform-box:fill-box]">
                <circle cx="26.5" cy="40" r="2.8" fill="#0f172a" />
                <circle cx="27.4" cy="39" r="0.9" fill="#ffffff" />
            </g>
            <g className="animate-blink origin-center [transform-box:fill-box]">
                <circle cx="37.5" cy="40" r="2.8" fill="#0f172a" />
                <circle cx="38.4" cy="39" r="0.9" fill="#ffffff" />
            </g>
            <ellipse cx="22" cy="45.5" rx="2.6" ry="1.7" fill="#fda4af" opacity=".85" />
            <ellipse cx="42" cy="45.5" rx="2.6" ry="1.7" fill="#fda4af" opacity=".85" />
            <path d="M28.5 45.5q3.5 3.8 7 0" stroke="#0f172a" strokeWidth="2" strokeLinecap="round" fill="none" />
        </svg>
    );
}