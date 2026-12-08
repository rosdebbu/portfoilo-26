import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ArrowUpRight, FileText, Sparkles } from 'lucide-react';
import { ACHIEVEMENTS, PROFILE, SKILLS_GROUPS } from '../data/portfolioData';
import { CountUpNumber } from './CountUpNumber';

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

export function EditorialAbout() {
  const sectionRef = useRef<HTMLElement>(null);
  const [layerIdx, setLayerIdx] = useState(0);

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

            {/* Clean Portrait Card (no circular overlay — click to cycle portrait) */}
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
                <div className="liquid-glass pointer-events-none absolute top-3 left-3 inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 font-mono text-[10px] text-white/90">
                  <Sparkles className="h-3 w-3 text-[#60A5FA]" />
                  <span>{currentLayer.tag} · Tap to switch</span>
                </div>
              </div>
              <div className="flex items-center justify-between px-4 py-3 text-xs text-white/65">
                <span className="font-medium text-white">{PROFILE.university}</span>
                <span className="font-mono text-[#60A5FA]">
                  CGPA <CountUpNumber value={PROFILE.cgpa} />
                </span>
              </div>
            </div>

            {/* Engineering Spec-Sheet Card (howsillyistoosilly.lol inspired) */}
            <div className="mt-5 rounded-2xl border border-white/10 bg-[#0D0F16] p-4 font-mono text-xs">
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

          {/* Right Column: Achievements + Technical Matrix */}
          <div className="flex flex-col gap-12 md:col-span-7">
            <div>
              <h3 className="mb-6 font-mono text-xs tracking-[0.18em] text-white/50 uppercase">
                Recognition &amp; Research
              </h3>
              <div className="divide-y divide-white/10 border-y border-white/10">
                {ACHIEVEMENTS.map((item) => (
                  <div key={item.title} className="grid grid-cols-1 gap-2 py-5 sm:grid-cols-12">
                    <span className="font-mono text-xs text-[#60A5FA] sm:col-span-2">{item.year}</span>
                    <div className="sm:col-span-10">
                      <div className="font-display text-lg font-medium text-white">{item.title}</div>
                      <p className="mt-1 text-sm text-white/60">{item.detail}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div>
              <h3 className="mb-6 font-mono text-xs tracking-[0.18em] text-white/50 uppercase">
                Technical Stack
              </h3>
              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                {SKILLS_GROUPS.map((group) => (
                  <div key={group.label} className="rounded-2xl border border-white/10 bg-[#0D0F16] p-5">
                    <div className="mb-3 font-display text-sm font-semibold text-white">{group.label}</div>
                    <div className="flex flex-wrap gap-1.5">
                      {group.items.map((skill) => (
                        <span
                          key={skill}
                          className="rounded-full border border-white/10 bg-white/5 px-2.5 py-1 font-mono text-[11px] text-white/80"
                        >
                          {skill}
                        </span>
                      ))}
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
