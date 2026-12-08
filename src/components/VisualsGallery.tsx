import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ChevronLeft, ChevronRight, Cylinder, GripVertical, LayoutGrid, Maximize2, RotateCcw, Sparkles, X } from 'lucide-react';

gsap.registerPlugin(ScrollTrigger);

interface GalleryPhoto {
  id: string;
  src: string;
  label: string;
  date: string;
}

const INITIAL_PHOTOS: GalleryPhoto[] = [
  { id: 'photo-night', src: '/photo-night.jpg', label: 'Night Street', date: 'Portrait' },
  { id: 'shot-01', src: '/gallery/shot-01.jpg', label: 'Night Frame 01', date: 'Jan 2025' },
  { id: 'shot-02', src: '/gallery/shot-02.jpg', label: 'Dawn Horizon', date: 'May 2025' },
  { id: 'shot-03', src: '/gallery/shot-03.jpg', label: 'Early Light', date: 'Oct 2025' },
  { id: 'shot-04', src: '/gallery/shot-04.jpg', label: 'Morning Sky', date: 'Oct 2025' },
  { id: 'shot-05', src: '/gallery/shot-05.jpg', label: 'Midday Nature', date: 'Dec 2025' },
  { id: 'shot-06', src: '/gallery/shot-06.jpg', label: 'Golden Hour', date: 'May 2026' },
  { id: 'shot-07', src: '/gallery/shot-07.jpg', label: 'Afternoon Clouds', date: 'May 2026' },
  { id: 'shot-08', src: '/gallery/shot-08.jpg', label: 'Open Landscape', date: 'May 2026' },
  { id: 'shot-09', src: '/gallery/shot-09.jpg', label: 'Canopy Light', date: 'May 2026' },
  { id: 'shot-10', src: '/gallery/shot-10.jpg', label: 'Monsoon Drift', date: 'Jul 2026' },
  { id: 'shot-11', src: '/gallery/shot-11.jpg', label: 'Sunlit Flora', date: 'Oct 2026' },
  { id: 'shot-12', src: '/gallery/shot-12.jpg', label: 'Dusk Silhouette', date: 'Oct 2026' },
  { id: 'shot-13', src: '/gallery/shot-13.jpg', label: 'Pre-Dawn Quiet', date: 'Oct 2026' },
  { id: 'shot-14', src: '/gallery/shot-14.jpg', label: 'Evening Glow', date: 'Oct 2026' },
  { id: 'shot-15', src: '/gallery/shot-15.jpg', label: 'After Hours', date: 'Oct 2026' },
  { id: 'shot-16', src: '/gallery/shot-16.jpg', label: 'Late Afternoon', date: 'Oct 2026' },
];

interface TrailCard {
  uid: number;
  src: string;
  x: number;
  y: number;
  rot: number;
  z: number;
}

const STORAGE_KEY = 'debjit_gallery_order_v2';

export function VisualsGallery() {
  const [galleryMode, setGalleryMode] = useState<'masonry' | 'trail' | 'cylinder'>('masonry');
  const [cylinderAngle, setCylinderAngle] = useState<number>(0);
  const cylinderDragRef = useRef<{ startX: number; startAngle: number } | null>(null);
  const [trailCards, setTrailCards] = useState<TrailCard[]>([]);
  const lastTrailPos = useRef<{ x: number; y: number } | null>(null);
  const trailCounter = useRef(0);

  const [photos, setPhotos] = useState<GalleryPhoto[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const ids: string[] = JSON.parse(saved);
        const map = new Map(INITIAL_PHOTOS.map((p) => [p.id, p]));
        const ordered = ids.map((id) => map.get(id)).filter((p): p is GalleryPhoto => Boolean(p));
        if (ordered.length === INITIAL_PHOTOS.length) return ordered;
      }
    } catch {
      // ignore localStorage errors
    }
    return INITIAL_PHOTOS;
  });

  const [draggedId, setDraggedId] = useState<string | null>(null);
  const [dragOverId, setDragOverId] = useState<string | null>(null);
  const [isCustomOrder, setIsCustomOrder] = useState(false);
  const [lightboxIdx, setLightboxIdx] = useState<number | null>(null);

  const galleryStageRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = galleryStageRef.current;
    if (!el) return;
    const ctx = gsap.context(() => {
      gsap.fromTo(
        el,
        {
          scale: 0.9,
          y: 52,
          rotateX: 7,
          transformPerspective: 1200,
          transformOrigin: '50% 100%',
        },
        {
          scale: 1,
          y: 0,
          rotateX: 0,
          ease: 'none',
          scrollTrigger: {
            trigger: el,
            start: 'top 95%',
            end: 'top 35%',
            scrub: true,
          },
        }
      );
    }, galleryStageRef);
    return () => ctx.revert();
  }, []);

  useEffect(() => {
    const isDefault = photos.every((p, idx) => p.id === INITIAL_PHOTOS[idx].id);
    setIsCustomOrder(!isDefault);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(photos.map((p) => p.id)));
    } catch {
      // ignore
    }
  }, [photos]);

  useEffect(() => {
    if (lightboxIdx === null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setLightboxIdx(null);
      if (e.key === 'ArrowRight') setLightboxIdx((i) => (i === null ? null : (i + 1) % photos.length));
      if (e.key === 'ArrowLeft') setLightboxIdx((i) => (i === null ? null : (i - 1 + photos.length) % photos.length));
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [lightboxIdx, photos.length]);

  const handleDrop = (targetId: string) => {
    if (!draggedId || draggedId === targetId) return;
    setPhotos((prev) => {
      const next = [...prev];
      const fromIdx = next.findIndex((p) => p.id === draggedId);
      const toIdx = next.findIndex((p) => p.id === targetId);
      if (fromIdx === -1 || toIdx === -1) return prev;
      const [moved] = next.splice(fromIdx, 1);
      next.splice(toIdx, 0, moved);
      return next;
    });
    setDraggedId(null);
    setDragOverId(null);
  };

  const spawnTrailCard = (clientX: number, clientY: number, rect: DOMRect) => {
    const x = clientX - rect.left;
    const y = clientY - rect.top;
    if (lastTrailPos.current) {
      const dist = Math.hypot(x - lastTrailPos.current.x, y - lastTrailPos.current.y);
      if (dist < 62) return;
    }
    lastTrailPos.current = { x, y };
    const idx = trailCounter.current;
    trailCounter.current += 1;
    const photo = photos[idx % photos.length];
    const rot = ((idx % 5) - 2) * 5.5 + (Math.random() - 0.5) * 4;
    const card: TrailCard = { uid: idx, src: photo.src, x, y, rot, z: idx + 1 };
    setTrailCards((prev) => [...prev.slice(-11), card]);
  };

  const resetOrder = () => {
    setPhotos(INITIAL_PHOTOS);
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      // ignore
    }
  };

  return (
    <section id="visuals" className="relative bg-[#0F1117] px-4 py-20 text-white md:px-10 md:py-28">
      <div className="mx-auto max-w-[1380px]">
        {/* Header (howsillyistoosilly.lol inspired) */}
        <div className="mx-auto mb-10 flex max-w-6xl flex-col justify-between gap-5 px-1 md:mb-12 md:flex-row md:items-end">
          <div>
            <div className="mb-2.5 flex items-center gap-2.5">
              <span className="font-mono text-[11px] tracking-[0.2em] uppercase" style={{ color: 'var(--accent-hex, #60A5FA)' }}>
                05 / Visuals · Photography
              </span>
              <span className="rounded-full border border-white/12 bg-white/5 px-2.5 py-0.5 font-mono text-[10px] text-white/65">
                {photos.length} frames
              </span>
            </div>
            <h2 className="font-display text-3xl font-medium tracking-[-0.03em] text-white sm:text-5xl">
              Through My <span className="font-editorial text-[1.18em]">Lens</span>
              <span style={{ color: 'var(--accent-hex, #455CE9)' }}>.</span>
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {/* Switch between Masonry Grid, Motion Trail, and 3D Cylinder Carousel */}
            <div className="liquid-glass inline-flex flex-wrap items-center gap-1 rounded-full p-1">
              <button
                type="button"
                onClick={() => setGalleryMode('masonry')}
                className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium transition-all ${
                  galleryMode === 'masonry' ? 'bg-[#455CE9] text-white' : 'text-white/70 hover:text-white'
                }`}
              >
                <LayoutGrid className="h-3.5 w-3.5" />
                <span>Masonry</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setGalleryMode('trail');
                  setTrailCards([]);
                  lastTrailPos.current = null;
                }}
                className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium transition-all ${
                  galleryMode === 'trail' ? 'bg-[#455CE9] text-white' : 'text-white/70 hover:text-white'
                }`}
              >
                <Sparkles className="h-3.5 w-3.5" />
                <span>Motion Trail</span>
              </button>
              <button
                type="button"
                onClick={() => setGalleryMode('cylinder')}
                className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium transition-all ${
                  galleryMode === 'cylinder' ? 'bg-[#455CE9] text-white' : 'text-white/70 hover:text-white'
                }`}
              >
                <Cylinder className="h-3.5 w-3.5" />
                <span>3D Cylinder</span>
              </button>
            </div>

            {galleryMode === 'masonry' && (
              <span className="hidden items-center gap-1.5 rounded-full border border-white/10 bg-white/5 px-3 py-1.5 font-mono text-[10.5px] text-white/60 sm:inline-flex">
                <GripVertical className="h-3.5 w-3.5 text-white/45" />
                <span>Drag to rearrange · Tap to expand</span>
              </span>
            )}

            {galleryMode === 'masonry' && isCustomOrder && (
              <button
                type="button"
                onClick={resetOrder}
                className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/8 px-3.5 py-1.5 font-mono text-[11px] text-white/85 transition-colors hover:bg-white/15"
              >
                <RotateCcw className="h-3 w-3" />
                <span>Reset order</span>
              </button>
            )}
          </div>
        </div>

        <div ref={galleryStageRef}>
        {galleryMode === 'cylinder' ? (
          /* ===== 3D CYLINDER CAROUSEL (Interactive Drag-to-Spin) ===== */
          <div
            onPointerDown={(e) => {
              cylinderDragRef.current = { startX: e.clientX, startAngle: cylinderAngle };
            }}
            onPointerMove={(e) => {
              if (!cylinderDragRef.current) return;
              const dx = e.clientX - cylinderDragRef.current.startX;
              setCylinderAngle(cylinderDragRef.current.startAngle + dx * 0.35);
            }}
            onPointerUp={() => {
              cylinderDragRef.current = null;
            }}
            onPointerLeave={() => {
              cylinderDragRef.current = null;
            }}
            className="relative mx-auto flex h-[440px] max-w-6xl cursor-grab items-center justify-center overflow-hidden rounded-3xl border border-white/12 bg-[#0B0C11] select-none active:cursor-grabbing sm:h-[540px]"
            style={{ perspective: '1300px' }}
          >
            <div
              className="relative h-64 w-48 transition-transform duration-300 ease-out sm:h-72 sm:w-52"
              style={{
                transformStyle: 'preserve-3d',
                transform: `translateZ(-360px) rotateY(${cylinderAngle}deg)`,
              }}
            >
              {photos.slice(0, 12).map((photo, idx) => {
                const theta = (idx / 12) * 360;
                return (
                  <div
                    key={photo.id}
                    onClick={() => setLightboxIdx(idx)}
                    className="absolute inset-0 cursor-pointer overflow-hidden rounded-2xl border border-white/20 bg-[#161822] shadow-2xl"
                    style={{
                      transform: `rotateY(${theta}deg) translateZ(380px)`,
                      backfaceVisibility: 'hidden',
                    }}
                  >
                    <img src={photo.src} alt={photo.label} className="h-full w-full object-cover" />
                    <div className="pointer-events-none absolute right-2 bottom-2 left-2 flex items-center justify-between rounded-lg bg-black/60 px-2.5 py-1 font-mono text-[10px] text-white/90 backdrop-blur-md">
                      <span>{photo.date}</span>
                      <span>Tap ↗</span>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="pointer-events-none absolute top-4 left-4 rounded-full border border-white/12 bg-black/55 px-3 py-1 font-mono text-[10px] text-white/75 backdrop-blur-md">
              Drag horizontally to spin 3D cylinder · Tap any frame
            </div>

            <div className="absolute right-4 bottom-4 flex items-center gap-2">
              <button
                type="button"
                onClick={() => setCylinderAngle((a) => a + 30)}
                aria-label="Spin left"
                className="liquid-glass flex h-9 w-9 items-center justify-center rounded-full text-white hover:bg-[#455CE9]"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => setCylinderAngle((a) => a - 30)}
                aria-label="Spin right"
                className="liquid-glass flex h-9 w-9 items-center justify-center rounded-full text-white hover:bg-[#455CE9]"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        ) : galleryMode === 'trail' ? (
          /* ===== LAYER-UPON-LAYER IMAGE MOTION TRAIL STAGE ===== */
          <div
            onPointerMove={(e) => spawnTrailCard(e.clientX, e.clientY, e.currentTarget.getBoundingClientRect())}
            onTouchMove={(e) => {
              if (e.touches.length > 0) {
                spawnTrailCard(e.touches[0].clientX, e.touches[0].clientY, e.currentTarget.getBoundingClientRect());
              }
            }}
            onMouseLeave={() => setTrailCards((prev) => prev.slice(-4))}
            className="relative mx-auto flex h-[480px] max-w-6xl cursor-crosshair items-center justify-center overflow-hidden rounded-3xl border border-white/12 bg-[#0B0C11] select-none sm:h-[580px]"
          >
            <div className="pointer-events-none text-center">
              <p className="font-mono text-xs tracking-[0.2em] text-white/40 uppercase">Interactive Image Trail</p>
              <p className="mt-2 font-display text-2xl font-medium text-white/25 sm:text-4xl">
                Move or drag cursor to layer photos
              </p>
            </div>

            {trailCards.map((card, i) => {
              const age = trailCards.length - 1 - i;
              const opacity = Math.max(0.18, 1 - age * 0.08);
              const scale = Math.max(0.82, 1 - age * 0.018);
              return (
                <img
                  key={card.uid}
                  src={card.src}
                  alt="Motion trail frame"
                  className="pointer-events-none absolute h-48 w-36 -translate-x-1/2 -translate-y-1/2 rounded-xl border border-white/20 object-cover shadow-2xl transition-all duration-300 ease-out sm:h-64 sm:w-48"
                  style={{
                    left: `${card.x}px`,
                    top: `${card.y}px`,
                    zIndex: card.z,
                    opacity,
                    transform: `translate(-50%, -50%) rotate(${card.rot}deg) scale(${scale})`,
                  }}
                />
              );
            })}

            {trailCards.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  setTrailCards([]);
                  lastTrailPos.current = null;
                }}
                className="liquid-glass absolute right-4 bottom-4 z-50 rounded-full px-3.5 py-1.5 font-mono text-[10px] text-white/85 hover:bg-white/15"
              >
                Clear Trail
              </button>
            )}
          </div>
        ) : (
        /* Full-bleed Responsive CSS Masonry (4 cols desktop, 2 cols phone) */
        <div className="columns-2 gap-3 sm:columns-3 md:gap-4 lg:columns-4">
          {photos.map((photo, idx) => {
            const isDragging = draggedId === photo.id;
            const isOver = dragOverId === photo.id && draggedId !== photo.id;

            return (
              <figure
                key={photo.id}
                draggable
                onDragStart={() => setDraggedId(photo.id)}
                onDragOver={(e) => {
                  e.preventDefault();
                  if (dragOverId !== photo.id) setDragOverId(photo.id);
                }}
                onDragLeave={() => {
                  if (dragOverId === photo.id) setDragOverId(null);
                }}
                onDrop={(e) => {
                  e.preventDefault();
                  handleDrop(photo.id);
                }}
                onDragEnd={() => {
                  setDraggedId(null);
                  setDragOverId(null);
                }}
                onClick={() => setLightboxIdx(idx)}
                className={`group relative mb-3 break-inside-avoid cursor-grab overflow-hidden rounded-xl border bg-[#161822] transition-all duration-300 active:cursor-grabbing md:mb-4 ${
                  isDragging
                    ? 'scale-95 opacity-45'
                    : isOver
                      ? 'scale-[1.02] border-[#455CE9] ring-2 ring-[#455CE9]/50'
                      : 'border-white/10 hover:z-10 hover:scale-[1.025] hover:border-white/30 hover:shadow-2xl'
                }`}
              >
                <img
                  src={photo.src}
                  alt={photo.label}
                  loading="lazy"
                  decoding="async"
                  className="block h-auto w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                />

                {/* Subtle hover overlay */}
                <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent opacity-0 transition-opacity duration-300 group-hover:opacity-100" />

                <div className="pointer-events-none absolute right-2.5 bottom-2.5 left-2.5 flex items-center justify-between opacity-0 transition-opacity duration-300 group-hover:opacity-100">
                  <span className="rounded-full bg-black/60 px-2.5 py-0.5 font-mono text-[10px] text-white/90 backdrop-blur-md">
                    {photo.date}
                  </span>
                  <span className="flex h-7 w-7 items-center justify-center rounded-full bg-black/60 text-white backdrop-blur-md">
                    <Maximize2 className="h-3.5 w-3.5" />
                  </span>
                </div>
              </figure>
            );
          })}
        </div>
        )}
        </div>
      </div>

      {/* Full-Screen Lightbox Modal */}
      {lightboxIdx !== null && photos[lightboxIdx] && (
        <div
          className="fixed inset-0 z-[95] flex items-center justify-center bg-black/90 p-4 backdrop-blur-md"
          onClick={() => setLightboxIdx(null)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label={photos[lightboxIdx].label}
            onClick={(e) => e.stopPropagation()}
            className="animate-genie relative flex max-h-[90vh] max-w-5xl flex-col items-center"
          >
            <button
              type="button"
              onClick={() => setLightboxIdx(null)}
              aria-label="Close photo"
              className="absolute -top-12 right-0 flex h-10 w-10 items-center justify-center rounded-full bg-white/12 text-white transition-colors hover:bg-white/25"
            >
              <X className="h-5 w-5" />
            </button>

            <img
              src={photos[lightboxIdx].src}
              alt={photos[lightboxIdx].label}
              className="max-h-[80vh] max-w-full rounded-2xl border border-white/15 object-contain shadow-2xl"
            />

            <div className="mt-4 flex items-center gap-4">
              <button
                type="button"
                onClick={() => setLightboxIdx((lightboxIdx - 1 + photos.length) % photos.length)}
                aria-label="Previous photo"
                className="flex h-9 w-9 items-center justify-center rounded-full bg-white/10 text-white transition-colors hover:bg-[#455CE9]"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>

              <span className="font-mono text-xs text-white/75">
                {lightboxIdx + 1} / {photos.length} · {photos[lightboxIdx].date}
              </span>

              <button
                type="button"
                onClick={() => setLightboxIdx((lightboxIdx + 1) % photos.length)}
                aria-label="Next photo"
                className="flex h-9 w-9 items-center justify-center rounded-full bg-white/10 text-white transition-colors hover:bg-[#455CE9]"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
