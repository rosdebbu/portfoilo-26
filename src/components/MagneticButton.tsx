import { useRef, useState, type ReactNode } from 'react';
import gsap from 'gsap';

interface MagneticButtonProps {
  children: ReactNode;
  className?: string;
  fillClassName?: string;
  strength?: number;
  textStrength?: number;
  href?: string;
  target?: string;
  rel?: string;
  onClick?: () => void;
  ariaLabel?: string;
}

export function MagneticButton({
  children,
  className = '',
  fillClassName = 'bg-[#455CE9]',
  strength = 0.35,
  textStrength = 0.18,
  href,
  target,
  rel,
  onClick,
  ariaLabel,
}: MagneticButtonProps) {
  const outerRef = useRef<HTMLDivElement>(null);
  const innerRef = useRef<HTMLSpanElement>(null);
  const [touchActive, setTouchActive] = useState(false);

  const pullTo = (clientX: number, clientY: number) => {
    const el = outerRef.current;
    const inner = innerRef.current;
    if (!el || !inner) return;
    const rect = el.getBoundingClientRect();
    const relX = clientX - (rect.left + rect.width / 2);
    const relY = clientY - (rect.top + rect.height / 2);

    gsap.to(el, {
      x: Math.max(-28, Math.min(28, relX * strength)),
      y: Math.max(-28, Math.min(28, relY * strength)),
      duration: 0.45,
      ease: 'power3.out',
    });
    gsap.to(inner, {
      x: Math.max(-16, Math.min(16, relX * textStrength)),
      y: Math.max(-16, Math.min(16, relY * textStrength)),
      duration: 0.45,
      ease: 'power3.out',
    });
  };

  const snapBack = () => {
    setTouchActive(false);
    const el = outerRef.current;
    const inner = innerRef.current;
    if (!el || !inner) return;
    gsap.to(el, { x: 0, y: 0, duration: 0.78, ease: 'elastic.out(1, 0.36)' });
    gsap.to(inner, { x: 0, y: 0, duration: 0.78, ease: 'elastic.out(1, 0.36)' });
  };

  const handleTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    setTouchActive(true);
    const t = e.touches[0];
    if (t) {
      // Give an immediate subtle magnetic kick even on a quick tap
      const el = outerRef.current;
      if (el) {
        const rect = el.getBoundingClientRect();
        const dx = t.clientX - (rect.left + rect.width / 2);
        const dy = t.clientY - (rect.top + rect.height / 2);
        const kickX = Math.abs(dx) < 4 ? 8 : dx;
        const kickY = Math.abs(dy) < 4 ? -8 : dy;
        pullTo(rect.left + rect.width / 2 + kickX, rect.top + rect.height / 2 + kickY);
      }
    }
  };

  const handleTouchMove = (e: React.TouchEvent<HTMLDivElement>) => {
    const t = e.touches[0];
    if (t) pullTo(t.clientX, t.clientY);
  };

  const content = (
    <div
      ref={outerRef}
      onMouseMove={(e) => pullTo(e.clientX, e.clientY)}
      onMouseLeave={snapBack}
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={snapBack}
      onTouchCancel={snapBack}
      className={`magnetic-btn relative inline-flex cursor-pointer items-center justify-center overflow-hidden select-none ${
        touchActive ? 'is-touched' : ''
      } ${className}`}
    >
      <span className={`magnetic-fill ${fillClassName}`} aria-hidden="true" />
      <span ref={innerRef} className="relative z-10 inline-flex items-center justify-center gap-2">
        {children}
      </span>
    </div>
  );

  const wrapperClass = className.includes('w-full') ? 'block w-full sm:inline-block sm:w-auto' : 'inline-block';

  if (href) {
    return (
      <a href={href} target={target} rel={rel} aria-label={ariaLabel} onClick={onClick} className={wrapperClass}>
        {content}
      </a>
    );
  }

  return (
    <button type="button" onClick={onClick} aria-label={ariaLabel} className={`${wrapperClass} bg-transparent p-0 border-0`}>
      {content}
    </button>
  );
}
