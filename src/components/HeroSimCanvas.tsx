import { useEffect, useRef } from 'react';
import * as THREE from 'three';

export type HeroSimMode = 'liquid' | 'dither' | 'fluid';

interface HeroSimCanvasProps {
  mode: HeroSimMode;
  imageSrc: string;
  revealImageSrc: string;
}

const MODE_INDEX: Record<HeroSimMode, number> = {
  liquid: 4,
  dither: 0,
  fluid: 1,
};

const TRAIL_COUNT = 12;

const VERTEX_SHADER = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position, 1.0);
  }
`;

const FRAGMENT_SHADER = /* glsl */ `
  precision highp float;

  uniform sampler2D uTexture;
  uniform sampler2D uRevealTexture;
  uniform vec2 uResolution;
  uniform vec2 uImageRes;
  uniform vec2 uRevealRes;
  uniform vec2 uMouse;
  uniform vec3 uTrail[12];
  uniform float uVelocity;
  uniform float uTime;
  uniform float uMode;
  uniform float uHasTexture;
  uniform float uHasReveal;

  varying vec2 vUv;

  vec2 getCoverUv(vec2 uv, vec2 res, vec2 imgRes, float yBias) {
    float screenAspect = res.x / max(res.y, 1.0);
    float imgAspect = imgRes.x / max(imgRes.y, 1.0);
    vec2 scaled = uv;
    if (screenAspect > imgAspect) {
      float scale = imgAspect / screenAspect;
      scaled.y = (uv.y - 0.5) * scale + yBias;
    } else {
      float scale = screenAspect / imgAspect;
      scaled.x = (uv.x - 0.5) * scale + 0.5;
    }
    return clamp(scaled, 0.001, 0.999);
  }

  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
  }

  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(hash(i + vec2(0.0, 0.0)), hash(i + vec2(1.0, 0.0)), u.x),
      mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
      u.y
    );
  }

  float fbm(vec2 p) {
    float v = 0.0;
    float a = 0.5;
    for (int i = 0; i < 4; i++) {
      v += a * noise(p);
      p = p * 2.05 + vec2(13.7, 29.3);
      a *= 0.5;
    }
    return v;
  }

  float bayer4(vec2 pos) {
    int x = int(mod(pos.x, 4.0));
    int y = int(mod(pos.y, 4.0));
    int idx = y * 4 + x;
    if (idx == 0) return 0.0 / 16.0;
    if (idx == 1) return 8.0 / 16.0;
    if (idx == 2) return 2.0 / 16.0;
    if (idx == 3) return 10.0 / 16.0;
    if (idx == 4) return 12.0 / 16.0;
    if (idx == 5) return 4.0 / 16.0;
    if (idx == 6) return 14.0 / 16.0;
    if (idx == 7) return 6.0 / 16.0;
    if (idx == 8) return 3.0 / 16.0;
    if (idx == 9) return 11.0 / 16.0;
    if (idx == 10) return 1.0 / 16.0;
    if (idx == 11) return 9.0 / 16.0;
    if (idx == 12) return 15.0 / 16.0;
    if (idx == 13) return 7.0 / 16.0;
    if (idx == 14) return 13.0 / 16.0;
    return 5.0 / 16.0;
  }

  void main() {
    vec2 aspect = vec2(uResolution.x / max(uResolution.y, 1.0), 1.0);
    vec2 uv = getCoverUv(vUv, uResolution, uImageRes, 0.56);
    vec2 revUv = getCoverUv(vUv, uResolution, uRevealRes, 0.50);

    vec2 mouseOffset = (uMouse - 0.5) * 0.022;
    vec2 pUv = clamp(uv - mouseOffset, 0.002, 0.998);
    vec2 pRevUv = clamp(revUv - mouseOffset * 1.15, 0.002, 0.998);

    float dist = length((vUv - uMouse) * aspect);
    float cursorField = smoothstep(0.42, 0.0, dist);

    vec3 baseColor = vec3(0.14, 0.15, 0.19);
    if (uHasTexture > 0.5) {
      baseColor = texture2D(uTexture, pUv).rgb;
    }

    vec3 finalColor = baseColor;

    // MODE 4: LANDO NORRIS–STYLE ORGANIC LIQUID METABALL CURSOR REVEAL
    if (uMode > 3.5) {
      // Base portrait styled with crisp moody editorial contrast
      float luma = dot(baseColor, vec3(0.299, 0.587, 0.114));
      vec3 topLayer = mix(vec3(luma), baseColor, 0.48) * 0.86;

      // Compute organic multi-point liquid metaball trail (NOT a plain circle!)
      float warpX = fbm(vUv * 5.2 + vec2(uTime * 0.35, -uTime * 0.25)) - 0.5;
      float warpY = fbm(vUv * 5.2 + vec2(-uTime * 0.28, uTime * 0.38) + 7.1) - 0.5;
      vec2 warpedPos = vUv + vec2(warpX, warpY) * 0.11;

      float metaball = 0.0;
      for (int i = 0; i < 12; i++) {
        vec3 pt = uTrail[i];
        if (pt.z > 0.01) {
          vec2 delta = (warpedPos - pt.xy) * aspect;
          float d = length(delta);
          // Organic stretched liquid blob contribution
          metaball += (pt.z * 0.0145) / (d * d + 0.0075);
        }
      }

      // Add high-frequency fluid edge ripples for authentic liquid-ink boundary
      float edgeNoise = (fbm(vUv * 12.0 - vec2(uTime * 0.5, uTime * 0.35)) - 0.5) * 0.35;
      float liquidField = metaball + edgeNoise;

      // Crisp yet fluid reveal mask
      float mask = smoothstep(0.88, 1.12, liquidField);
      // Subtle refractive liquid meniscus rim right on the melting edge
      float rim = smoothstep(0.76, 0.96, liquidField) * (1.0 - smoothstep(0.98, 1.22, liquidField));

      vec2 refractedRevUv = clamp(pRevUv + vec2(warpX, warpY) * rim * 0.045, 0.002, 0.998);
      vec3 underLayer = uHasReveal > 0.5
        ? texture2D(uRevealTexture, refractedRevUv).rgb * 1.08
        : baseColor * 1.15;

      finalColor = mix(topLayer, underLayer, mask);
      // Subtle electric-cyan/blue liquid refraction highlight along the edge
      finalColor += vec3(0.32, 0.58, 1.0) * rim * 0.32;
    }
    // MODE 0: ASTRO DITHER
    else if (uMode < 0.5) {
      float glitchShift = (cursorField * 0.016 + uVelocity * 0.012);
      float scanGlitch = step(0.985, sin(vUv.y * 80.0 + uTime * 3.5)) * 0.008;

      float r = texture2D(uTexture, clamp(pUv + vec2(glitchShift + scanGlitch, 0.0), 0.002, 0.998)).r;
      float g = texture2D(uTexture, pUv).g;
      float b = texture2D(uTexture, clamp(pUv - vec2(glitchShift, 0.0), 0.002, 0.998)).b;

      float luma = dot(vec3(r, g, b), vec3(0.299, 0.587, 0.114));
      luma = smoothstep(0.08, 0.88, luma);

      float pixelScale = mix(3.2, 2.0, cursorField);
      float threshold = bayer4(gl_FragCoord.xy / pixelScale);
      float bit = step(threshold, luma + cursorField * 0.14);

      vec3 bgDark = vec3(0.04, 0.045, 0.075);
      vec3 neonA = vec3(0.27, 0.36, 0.91);
      vec3 neonB = vec3(0.95, 0.18, 0.62);
      vec3 neonC = vec3(0.08, 0.92, 0.96);

      float grad = clamp(vUv.x * 0.65 + sin(uTime * 0.45 + vUv.y * 2.5) * 0.25 + cursorField * 0.45, 0.0, 1.0);
      vec3 ink = mix(mix(neonA, neonB, grad), neonC, cursorField * 0.75);

      float star = step(0.9975, hash(floor(gl_FragCoord.xy / 2.0) + floor(uTime * 0.8)));
      finalColor = mix(bgDark + star * 0.35, ink, bit);
    }
    // MODE 1: FLUID SIMULATION
    else if (uMode < 1.5) {
      float n1 = noise(vUv * 6.0 + vec2(uTime * 0.35, -uTime * 0.2));
      float n2 = noise(vUv * 12.0 - vec2(uTime * 0.25, uTime * 0.4));
      vec2 flow = vec2(n1 - 0.5, n2 - 0.5) * (0.022 + cursorField * 0.065 + uVelocity * 0.05);

      float ripple = sin(dist * 34.0 - uTime * 5.0) * cursorField * 0.015;
      vec2 fUv = clamp(pUv + flow + vec2(ripple), 0.002, 0.998);

      float r = texture2D(uTexture, clamp(fUv + vec2(0.004 * cursorField, 0.0), 0.002, 0.998)).r;
      float g = texture2D(uTexture, fUv).g;
      float b = texture2D(uTexture, clamp(fUv - vec2(0.004 * cursorField, 0.0), 0.002, 0.998)).b;
      vec3 sampled = vec3(r, g, b);

      vec3 cfdColor = mix(vec3(0.08, 0.35, 0.95), vec3(0.0, 0.95, 0.85), n1);
      finalColor = mix(sampled * 0.82, cfdColor, cursorField * 0.34 + abs(ripple) * 8.0);
    }
    // MODE 2: EDITORIAL HALFTONE
    else if (uMode < 2.5) {
      float luma = dot(baseColor, vec3(0.299, 0.587, 0.114));
      float angle = 0.55;
      mat2 rot = mat2(cos(angle), -sin(angle), sin(angle), cos(angle));
      float freq = mix(6.5, 4.5, cursorField);
      vec2 cell = fract((rot * gl_FragCoord.xy) / freq) - 0.5;
      float radius = sqrt(clamp(luma, 0.0, 1.0)) * 0.58;
      float dotMask = smoothstep(radius + 0.05, radius - 0.05, length(cell));

      vec3 paper = vec3(0.11, 0.115, 0.13);
      vec3 ink = mix(vec3(0.92, 0.93, 0.95), vec3(0.27, 0.36, 0.91), cursorField * 0.85);
      finalColor = mix(paper, ink, dotMask);
    }
    // MODE 3: EDITORIAL CLEAN
    else {
      float luma = dot(baseColor, vec3(0.299, 0.587, 0.114));
      vec3 desaturated = mix(vec3(luma), baseColor, 0.42);
      finalColor = mix(vec3(0.56, 0.58, 0.59), desaturated, 0.78);
    }

    float vig = smoothstep(1.25, 0.32, length(vUv - 0.5));
    finalColor *= mix(0.68, 1.0, vig);

    float bottomScrim = smoothstep(0.0, 0.36, vUv.y);
    finalColor *= mix(0.55, 1.0, bottomScrim);

    gl_FragColor = vec4(finalColor, 1.0);
  }
`;

export function HeroSimCanvas({ mode, imageSrc, revealImageSrc }: HeroSimCanvasProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const modeRef = useRef<number>(MODE_INDEX[mode]);

  useEffect(() => {
    modeRef.current = MODE_INDEX[mode];
  }, [mode]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, powerPreference: 'high-performance' });
    } catch {
      return;
    }

    const isMobile = window.innerWidth < 768;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, isMobile ? 1.5 : 2));
    renderer.setSize(container.clientWidth, container.clientHeight);
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

    const trailVecs = Array.from({ length: TRAIL_COUNT }, () => new THREE.Vector3(0.5, 0.5, 0));

    const uniforms = {
      uTexture: { value: null as THREE.Texture | null },
      uRevealTexture: { value: null as THREE.Texture | null },
      uResolution: { value: new THREE.Vector2(container.clientWidth, container.clientHeight) },
      uImageRes: { value: new THREE.Vector2(1000, 1200) },
      uRevealRes: { value: new THREE.Vector2(576, 1024) },
      uMouse: { value: new THREE.Vector2(0.5, 0.5) },
      uTrail: { value: trailVecs },
      uVelocity: { value: 0 },
      uTime: { value: 0 },
      uMode: { value: modeRef.current },
      uHasTexture: { value: 0 },
      uHasReveal: { value: 0 },
    };

    const loader = new THREE.TextureLoader();
    loader.load(imageSrc, (tex) => {
      tex.minFilter = THREE.LinearFilter;
      tex.magFilter = THREE.LinearFilter;
      uniforms.uTexture.value = tex;
      uniforms.uHasTexture.value = 1;
      if (tex.image) {
        uniforms.uImageRes.value.set(tex.image.width || 1000, tex.image.height || 1200);
      }
    });

    loader.load(revealImageSrc, (tex) => {
      tex.minFilter = THREE.LinearFilter;
      tex.magFilter = THREE.LinearFilter;
      uniforms.uRevealTexture.value = tex;
      uniforms.uHasReveal.value = 1;
      if (tex.image) {
        uniforms.uRevealRes.value.set(tex.image.width || 576, tex.image.height || 1024);
      }
    });

    const geometry = new THREE.PlaneGeometry(2, 2);
    const material = new THREE.ShaderMaterial({
      vertexShader: VERTEX_SHADER,
      fragmentShader: FRAGMENT_SHADER,
      uniforms,
    });
    scene.add(new THREE.Mesh(geometry, material));

    const targetMouse = { x: 0.5, y: 0.5 };
    const currentMouse = { x: 0.5, y: 0.5 };
    let velocity = 0;
    let lastInteractionAt = 0;
    let trailHead = 0;
    let lastSpawnPos = { x: 0.5, y: 0.5 };

    const pushTrailPoint = (nx: number, ny: number, strength = 1.0) => {
      const dist = Math.hypot(nx - lastSpawnPos.x, ny - lastSpawnPos.y);
      if (dist < 0.018 && trailVecs[trailHead].z > 0.75) {
        trailVecs[trailHead].z = Math.min(1.2, trailVecs[trailHead].z + 0.08);
        return;
      }
      trailHead = (trailHead + 1) % TRAIL_COUNT;
      trailVecs[trailHead].set(nx, ny, strength);
      lastSpawnPos = { x: nx, y: ny };
    };

    const updateFromCoords = (clientX: number, clientY: number) => {
      const rect = container.getBoundingClientRect();
      if (clientY < rect.top || clientY > rect.bottom) return;
      const nx = (clientX - rect.left) / Math.max(rect.width, 1);
      const ny = 1.0 - (clientY - rect.top) / Math.max(rect.height, 1);
      const dx = nx - targetMouse.x;
      const dy = ny - targetMouse.y;
      velocity = Math.min(1.5, velocity + Math.hypot(dx, dy) * 3.5);
      targetMouse.x = Math.max(0, Math.min(1, nx));
      targetMouse.y = Math.max(0, Math.min(1, ny));
      lastInteractionAt = performance.now();
      pushTrailPoint(targetMouse.x, targetMouse.y, 1.15);
    };

    const handlePointerMove = (e: PointerEvent) => {
      if (e.pointerType === 'mouse' || e.buttons > 0) {
        updateFromCoords(e.clientX, e.clientY);
      }
    };
    const handlePointerDown = (e: PointerEvent) => {
      const rect = container.getBoundingClientRect();
      if (e.clientY < rect.top || e.clientY > rect.bottom) return;
      const nx = Math.max(0, Math.min(1, (e.clientX - rect.left) / Math.max(rect.width, 1)));
      const ny = Math.max(0, Math.min(1, 1.0 - (e.clientY - rect.top) / Math.max(rect.height, 1)));
      targetMouse.x = nx;
      targetMouse.y = ny;
      lastInteractionAt = performance.now();
      // Force a rich liquid splash on click/tap
      trailHead = (trailHead + 1) % TRAIL_COUNT;
      trailVecs[trailHead].set(nx, ny, 1.35);
      lastSpawnPos = { x: nx, y: ny };
    };
    const handleTouchStart = (e: TouchEvent) => {
      if (e.touches.length > 0) updateFromCoords(e.touches[0].clientX, e.touches[0].clientY);
    };
    const handleTouchMove = (e: TouchEvent) => {
      if (e.touches.length > 0) updateFromCoords(e.touches[0].clientX, e.touches[0].clientY);
    };

    const handleResize = () => {
      if (!container) return;
      const w = container.clientWidth;
      const h = container.clientHeight;
      renderer.setSize(w, h);
      uniforms.uResolution.value.set(w, h);
    };

    window.addEventListener('pointermove', handlePointerMove, { passive: true });
    window.addEventListener('pointerdown', handlePointerDown, { passive: true });
    window.addEventListener('touchstart', handleTouchStart, { passive: true });
    window.addEventListener('touchmove', handleTouchMove, { passive: true });
    window.addEventListener('resize', handleResize);

    let rafId = 0;
    const clock = new THREE.Clock();

    const animate = () => {
      rafId = requestAnimationFrame(animate);
      const elapsed = clock.getElapsedTime();

      // Gentle parallax drift only for non-liquid shaders; Liquid Reveal stays pure until clicked/touched
      if (performance.now() - lastInteractionAt > 2600 && modeRef.current < 3.5) {
        targetMouse.x = 0.5 + Math.sin(elapsed * 0.55) * 0.14;
        targetMouse.y = 0.54 + Math.cos(elapsed * 0.42) * 0.1;
      }

      currentMouse.x += (targetMouse.x - currentMouse.x) * 0.1;
      currentMouse.y += (targetMouse.y - currentMouse.y) * 0.1;
      velocity *= 0.92;

      // Smoothly melt/decay liquid trail points back into the base image
      for (let i = 0; i < TRAIL_COUNT; i++) {
        trailVecs[i].z *= 0.968;
        if (trailVecs[i].z < 0.005) trailVecs[i].z = 0;
      }

      uniforms.uTime.value = elapsed;
      uniforms.uMouse.value.set(currentMouse.x, currentMouse.y);
      uniforms.uVelocity.value = velocity;
      uniforms.uMode.value = modeRef.current;

      renderer.render(scene, camera);
    };
    animate();

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerdown', handlePointerDown);
      window.removeEventListener('touchstart', handleTouchStart);
      window.removeEventListener('touchmove', handleTouchMove);
      window.removeEventListener('resize', handleResize);
      geometry.dispose();
      material.dispose();
      if (uniforms.uTexture.value) uniforms.uTexture.value.dispose();
      if (uniforms.uRevealTexture.value) uniforms.uRevealTexture.value.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [imageSrc, revealImageSrc]);

  return (
    <div
      ref={containerRef}
      className="absolute inset-0 h-full w-full overflow-hidden bg-[#1C1D20]"
      aria-hidden="true"
    />
  );
}
