import { useEffect, useRef, useState } from 'react';

const reducedMotion = () =>
    typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

// Counts smoothly from the previous number to the new one
export function useCountUp(target, duration = 900) {
    const [value, setValue] = useState(0);
    const shown = useRef(0);

    useEffect(() => {
        const from = shown.current;
        if (reducedMotion()) {
            shown.current = target;
            setValue(target);
            return;
        }
        let raf;
        const start = performance.now();
        const tick = (now) => {
            const t = Math.min(1, (now - start) / duration);
            const v = Math.round(from + (target - from) * (1 - (1 - t) ** 3)); // ease-out
            shown.current = v;
            setValue(v);
            if (t < 1) raf = requestAnimationFrame(tick);
        };
        raf = requestAnimationFrame(tick);
        return () => cancelAnimationFrame(raf);
    }, [target, duration]);

    return value;
}

export default function ProgressRing({ percent, label, detail, colorClass = 'text-primary-500' }) {
    const value = useCountUp(percent);
    const radius = 45.5;
    const circumference = 2 * Math.PI * radius;

    return (
        <div className="flex flex-col items-center text-center">
            <div className="relative aspect-square w-full max-w-[6.5rem]" role="img" aria-label={`${label}: ${percent}%`}>
                <svg viewBox="0 0 100 100" className="h-full w-full -rotate-90">
                    <circle cx="50" cy="50" r={radius} fill="none" stroke="currentColor" strokeWidth="9" className="text-white/80" />
                    {value > 0 && (
                        <circle
                            cx="50"
                            cy="50"
                            r={radius}
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="9"
                            strokeLinecap="round"
                            strokeDasharray={circumference}
                            strokeDashoffset={circumference - (value / 100) * circumference}
                            className={colorClass}
                        />
                    )}
                </svg>
                <span className="absolute inset-0 flex items-center justify-center text-base font-bold text-slate-800 sm:text-xl">
                    {value}%
                </span>
            </div>
            <p className="mt-2 text-sm font-semibold text-slate-800">{label}</p>
            {detail && <p className="text-[11px] text-slate-500 sm:text-xs">{detail}</p>}
        </div>
    );
}