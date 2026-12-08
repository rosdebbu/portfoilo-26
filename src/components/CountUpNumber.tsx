import { useEffect, useRef, useState } from 'react';

interface CountUpNumberProps {
  value: string;
  durationMs?: number;
  className?: string;
}

export function CountUpNumber({ value, durationMs = 1100, className = '' }: CountUpNumberProps) {
  const ref = useRef<HTMLSpanElement>(null);
  const [rendered, setRendered] = useState(value);
  const hasAnimated = useRef(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    // Extract first numeric token (e.g., "250+" -> prefix="", num=250, suffix="+")
    const match = value.match(/^([^0-9.-]*)(-?\d+(?:\.\d+)?)(.*)$/);
    if (!match) {
      setRendered(value);
      return;
    }

    const [, prefix, numStr, suffix] = match;
    const target = parseFloat(numStr);
    const decimals = numStr.includes('.') ? numStr.split('.')[1].length : 0;

    const observer = new IntersectionObserver(
      (entries) => {
        if (!entries[0]?.isIntersecting || hasAnimated.current) return;
        hasAnimated.current = true;

        const start = performance.now();
        const tick = (now: number) => {
          const t = Math.min(1, (now - start) / durationMs);
          // Ease-out cubic
          const eased = 1 - Math.pow(1 - t, 3);
          const current = target * eased;
          const formatted = decimals > 0 ? current.toFixed(decimals) : Math.round(current).toString();
          setRendered(`${prefix}${formatted}${suffix}`);
          if (t < 1) requestAnimationFrame(tick);
          else setRendered(value);
        };
        requestAnimationFrame(tick);
        observer.disconnect();
      },
      { threshold: 0.3 }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [value, durationMs]);

  return (
    <span ref={ref} className={`tabular-nums ${className}`}>
      {rendered}
    </span>
  );
}
