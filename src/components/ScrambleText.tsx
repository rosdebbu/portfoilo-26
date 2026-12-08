import { useCallback, useRef, useState } from 'react';

const CHARS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789/+-_#';

interface ScrambleTextProps {
  text: string;
  className?: string;
}

export function ScrambleText({ text, className = '' }: ScrambleTextProps) {
  const [display, setDisplay] = useState(text);
  const rafRef = useRef<number | null>(null);

  const trigger = useCallback(() => {
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    let frame = 0;
    const totalFrames = Math.max(12, text.length * 2);

    const step = () => {
      const revealCount = Math.floor((frame / totalFrames) * text.length);
      const next = text
        .split('')
        .map((ch, idx) => {
          if (ch === ' ') return ' ';
          if (idx < revealCount) return ch;
          return CHARS[Math.floor(Math.random() * CHARS.length)];
        })
        .join('');

      setDisplay(next);
      frame += 1;

      if (frame <= totalFrames) {
        rafRef.current = requestAnimationFrame(step);
      } else {
        setDisplay(text);
        rafRef.current = null;
      }
    };

    rafRef.current = requestAnimationFrame(step);
  }, [text]);

  return (
    <span onMouseEnter={trigger} className={`inline-block ${className}`}>
      {display}
    </span>
  );
}
