import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ArrowUpRight, FileText, Grid, Sparkles } from 'lucide-react';
import { ACHIEVEMENTS, PROFILE, SKILLS_GROUPS } from '../data/portfolioData';
import { CountUpNumber } from './CountUpNumber';
import { ScrambleText } from './ScrambleText';

gsap.registerPlugin(ScrollTrigger);

const PORTRAIT_LAYERS = [
  { src: PROFILE.photo, pos: 'object-[center_22%]', tag: 'Day · Studio' },
  { src: '/photo-night.jpg', pos: 'object-[center_42%]', tag: 'Night · Street' },
  { src: '/gallery/shot-06.jpg', pos: 'object-center', tag: 'Lens · Nature' },
];

const SPEC_ROWS = [
  { k: 'name', v: PROFILE.name },
  { k: 'university', v: `${PROFILE.university} (${PROFILE.gradYear})` },
  { k: 'cgpa', v: PROFILE.cgpa },
  { k: 'focus', v: 'Full-Stack · AI · CFD (OpenFOAM)' },
  { k: 'award', v: 'Global Nominee · NASA Space Apps 2026' },
  { k: 'status', v: 'open to internships', live: true },
];

function DotMatrixPortrait({ src, active }: { src: string; active: boolean }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (!active) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    const pointer = { x: -999, y: -999 };
    let dots: { x: number; y: number; r: number; lum: number }[] = [];

    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.src = src;

    const buildDots = () => {
      const w = canvas.clientWidth;
      const h = canvas.clientHeight;
      if (!w || !h || !img.complete || !img.naturalWidth) return;

      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      // Sample image onto an offscreen canvas with cover-fit
      const off = document.createElement('canvas');
      off.width = w;
      off.height = h;
      const octx = off.getContext('2d');
      if (!octx) return;

      const scale = Math.max(w / img.naturalWidth, h / img.naturalHeight);
      const dw = img.naturalWidth * scale;
      const dh = img.naturalHeight * scale;
      const dx = (w - dw) * 0.5;
      const dy = (h - dh) * 0.25;
      octx.drawImage(img, dx, dy, dw, dh);

      const data = octx.getImageData(0, 0, w, h).data;
      const step = 8;
      dots = [];
      for (let y = step / 2; y < h; y += step) {
        for (let x = step / 2; x < w; x += step) {
          const idx = (Math.floor(y) * w + Math.floor(x)) * 4;
          const lum = (0.299 * data[idx] + 0.587 * data[idx + 1] + 0.114 * data[idx + 2]) / 255;
          if (lum > 0.08) {
            dots.push({ x, y, r: 0.7 + lum * 2.6, lum });
          }
        }
      }
    };

    img.onload = buildDots;
    if (img.complete) buildDots();

    const onMove = (e: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      pointer.x = e.clientX - rect.left;
      pointer.y = e.clientY - rect.top;
    };
    const onLeave = () => {
      pointer.x = -999;
      pointer.y = -999;
    };

    canvas.addEventListener('pointermove', onMove, { passive: true });
    canvas.addEventListener('pointerleave', onLeave);
    window.addEventListener('resize', buildDots);

    const draw = () => {
      rafId = requestAnimationFrame(draw);
      const w = canvas.clientWidth;
      const h = canvas.clientHeight;
      ctx.fillStyle = '#0B0D14';
      ctx.fillRect(0, 0, w, h);

      const accent =
        getComputedStyle(document.documentElement).getPropertyValue('--accent-hex').trim() || '#60A5FA';

      for (const d of dots) {
        const dx = d.x - pointer.x;
        const dy = d.y - pointer.y;
        const dist = Math.hypot(dx, dy);
        let px = d.x;
        let py = d.y;
        let radius = d.r;
        let isNear = false;

        if (dist < 68 && dist > 1) {
          const force = (1 - dist / 68) * 10;
          px += (dx / dist) * force;
          py += (dy / dist) * force;
          radius *= 1 + (1 - dist / 68) * 0.45;
          isNear = true;
        }

        ctx.beginPath();
        ctx.arc(px, py, radius, 0, Math.PI * 2);
        ctx.fillStyle = isNear ? accent : `rgba(255, 255, 255, ${0.22 + d.lum * 0.75})`;
        ctx.fill();
      }
    };
    draw();

    return () => {
      cancelAnimationFrame(rafId);
      canvas.removeEventListener('pointermove', onMove);
      canvas.removeEventListener('pointerleave', onLeave);
      window.removeEventListener('resize', buildDots);
    };
  }, [src, active]);

  if (!active) return null;
  return <canvas ref={canvasRef} className="absolute inset-0 z-10 h-full w-full cursor-crosshair" />;
}

export function EditorialAbout() {
  const sectionRef = useRef<HTMLElement>(null);
  const [layerIdx, setLayerIdx] = useState(0);
  const [dotMatrix, setDotMatrix] = useState(true);
  const [activeSkill, setActiveSkill] = useState<string | null>(null);

  const currentLayer = PORTRAIT_LAYERS[layerIdx];

  useEffect(() => {
    const ctx = gsap.context(() => {
      gsap.fromTo(
        '.about-portrait-clip',
        { clipPath: 'inset(18% 0% 18% 0% round 16px)' },
        {
          clipPath: 'inset(0% 0% 0% 0% round 16px)',
          duration: 1.0,
          ease: 'power3.out',
          scrollTrigger: {
            trigger: '.about-portrait-clip',
            start: 'top 82%',
            once: true,
          },
        }
      );
    }, sectionRef);
    return () => ctx.revert();
  }, []);

  const handleCardTilt = (e: React.MouseEvent<HTMLDivElement>) => {
    const card = e.currentTarget;
    const rect = card.getBoundingClientRect();
    const rx = ((e.clientY - rect.top) / rect.height - 0.5) * -8;
    const ry = ((e.clientX - rect.left) / rect.width - 0.5) * 8;
    card.style.transform = `perspective(900px) rotateX(${rx}deg) rotateY(${ry}deg) translateY(-2px)`;
  };

  const resetCardTilt = (e: React.MouseEvent<HTMLDivElement>) => {
    e.currentTarget.style.transform = 'perspective(900px) rotateX(0deg) rotateY(0deg) translateY(0px)';
  };

  const kickSkillPill = (e: React.MouseEvent<HTMLButtonElement>, skill: string) => {
    setActiveSkill((prev) => (prev === skill ? null : skill));
    gsap.fromTo(
      e.currentTarget,
      { scale: 1.22, y: -4 },
      { scale: 1, y: 0, duration: 0.55, ease: 'elastic.out(1, 0.35)' }
    );
  };

  return (
    <section id="about" ref={sectionRef} className="relative bg-[#13151E] px-5 py-20 text-white md:px-16 md:py-28">
      <div className="mx-auto max-w-6xl">
        <div className="grid grid-cols-1 gap-12 md:grid-cols-12">
          <div className="md:col-span-5">
            <p className="mb-3 font-mono text-xs tracking-[0.2em] uppercase" style={{ color: 'var(--accent-hex, #60A5FA)' }}>
              06 / Research &amp; Craft
            </p>
            <h2 className="font-display text-4xl font-medium tracking-[-0.03em] text-white sm:text-5xl">
              Built on rigor,
              <br />
              <span className="font-editorial text-[1.18em] text-white/80">shipped with craft.</span>
            </h2>

            {/* Portrait Card with Interactive Dot-Matrix Reveal + Tap-to-Switch */}
            <div className="about-portrait-clip mt-8 overflow-hidden rounded-2xl border border-white/12 bg-[#0D0F16]">
              <div
                onClick={() => setLayerIdx((i) => (i + 1) % PORTRAIT_LAYERS.length)}
                className="group relative aspect-[4/3] w-full cursor-pointer overflow-hidden select-none"
              >
                <img
                  src={currentLayer.src}
                  alt={`${PROFILE.name} — ${currentLayer.tag}`}
                  className={`h-full w-full object-cover ${currentLayer.pos} grayscale transition-all duration-700 group-hover:scale-105 group-hover:grayscale-0`}
                />

                <DotMatrixPortrait src={currentLayer.src} active={dotMatrix} />

                <div className="liquid-glass pointer-events-none absolute top-3 left-3 z-20 inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 font-mono text-[10px] text-white/90">
                  <Sparkles className="h-3 w-3 text-[#60A5FA]" />
                  <span>{currentLayer.tag} · Tap photo</span>
                </div>

                {/* Toggle Dot-Matrix / Clean Photo */}
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setDotMatrix((v) => !v);
                  }}
                  className={`liquid-glass absolute top-3 right-3 z-20 inline-flex items-center gap-1 rounded-full px-2.5 py-1 font-mono text-[10px] transition-colors ${
                    dotMatrix ? 'bg-[#455CE9]/80 text-white' : 'text-white/85 hover:bg-white/15'
                  }`}
                >
                  <Grid className="h-3 w-3" />
                  <span>{dotMatrix ? 'Dot Matrix' : 'Photo'}</span>
                </button>
              </div>
              <div className="flex items-center justify-between px-4 py-3 text-xs text-white/65">
                <span className="font-medium text-white">{PROFILE.university}</span>
                <span className="font-mono text-[#60A5FA]">
                  CGPA <CountUpNumber value={PROFILE.cgpa} />
                </span>
              </div>
            </div>

            {/* Engineering Spec-Sheet Card */}
            <div className="liquid-glass mt-5 rounded-2xl p-4 font-mono text-xs">
              <div className="mb-2.5 flex items-center justify-between border-b border-white/10 pb-2 text-[10px] tracking-widest text-white/45 uppercase">
                <span>spec.sheet</span>
                <span>chennai · IN</span>
              </div>
              <div className="space-y-2">
                {SPEC_ROWS.map((row) => (
                  <div key={row.k} className="flex items-baseline justify-between gap-4">
                    <span className="text-white/45">{row.k}</span>
                    <span className="text-right text-white/90">
                      {row.live ? (
                        <span className="inline-flex items-center gap-1.5 text-emerald-400">
                          <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />
                          {row.v}
                        </span>
                      ) : (
                        row.v
                      )}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <a
              href={PROFILE.resumePdf}
              target="_blank"
              rel="noreferrer"
              className="light-sweep mt-5 inline-flex items-center gap-2 rounded-full border border-white/25 bg-white/5 px-5 py-2.5 text-xs font-medium text-white transition-colors hover:border-[#455CE9] hover:bg-[#455CE9]"
            >
              <FileText className="h-3.5 w-3.5" />
              <span>Download Full Resume PDF</span>
              <ArrowUpRight className="h-3.5 w-3.5" />
            </a>
          </div>

          {/* Right Column: Spotlight Recognition Rows + 3D Tilt Skill Matrix */}
          <div className="flex flex-col gap-12 md:col-span-7">
            <div>
              <h3 className="mb-6 font-mono text-xs tracking-[0.18em] text-white/50 uppercase">
                Recognition &amp; Research
              </h3>
              <div className="divide-y divide-white/10 border-y border-white/10">
                {ACHIEVEMENTS.map((item) => (
                  <div
                    key={item.title}
                    className="group relative grid grid-cols-1 gap-2 overflow-hidden px-2 py-5 transition-colors hover:bg-white/[0.03] sm:grid-cols-12"
                  >
                    <span className="font-mono text-xs text-[#60A5FA] sm:col-span-2">{item.year}</span>
                    <div className="sm:col-span-10">
                      <div className="font-display text-lg font-medium text-white transition-transform duration-300 group-hover:translate-x-1">
                        <ScrambleText text={item.title} />
                      </div>
                      <p className="mt-1 text-sm text-white/60">{item.detail}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div>
              <div className="mb-6 flex items-center justify-between gap-4">
                <h3 className="font-mono text-xs tracking-[0.18em] text-white/50 uppercase">
                  Technical Stack
                </h3>
                {activeSkill && (
                  <span className="font-mono text-[11px] text-[#60A5FA]">
                    Selected: {activeSkill}
                  </span>
                )}
              </div>
              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                {SKILLS_GROUPS.map((group) => (
                  <div
                    key={group.label}
                    onMouseMove={handleCardTilt}
                    onMouseLeave={resetCardTilt}
                    className="rounded-2xl border border-white/10 bg-[#0D0F16] p-5 transition-[transform,border-color] duration-200 ease-out hover:border-white/25"
                  >
                    <div className="mb-3 font-display text-sm font-semibold text-white">{group.label}</div>
                    <div className="flex flex-wrap gap-1.5">
                      {group.items.map((skill) => {
                        const selected = activeSkill === skill;
                        return (
                          <button
                            key={skill}
                            type="button"
                            onClick={(e) => kickSkillPill(e, skill)}
                            className={`cursor-pointer rounded-full border px-2.5 py-1 font-mono text-[11px] transition-colors ${
                              selected
                                ? 'border-[#455CE9] bg-[#455CE9] text-white shadow-md shadow-[#455CE9]/35'
                                : 'border-white/10 bg-white/5 text-white/80 hover:border-white/25 hover:bg-white/10 hover:text-white'
                            }`}
                          >
                            {skill}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
