import React, { useEffect, useRef } from 'react';
import type { ComponentId } from '../data/portfolioData';

const WINTER_ASSET_VER = '20261225w2';

export interface SnowComponentState {
  status: 'intact' | 'blowing' | 'cleared';
  dx: number;
  dy: number;
}

export interface SnowBox {
  left: number;
  top: number;
  width: number;
  height: number;
  src: string;
  cx: number;
  cy: number;
}

export const COMPONENT_SNOW_BOXES: Record<ComponentId, SnowBox> = {
  cpu: {
    left: 578,
    top: 270,
    width: 184,
    height: 226,
    src: `./assets/snow/cpu.png?v=${WINTER_ASSET_VER}`,
    cx: 670,
    cy: 383,
  },
  'ram-1': {
    left: 870,
    top: 198,
    width: 348,
    height: 148,
    src: `./assets/snow/ram-1.png?v=${WINTER_ASSET_VER}`,
    cx: 1044,
    cy: 272,
  },
  'ram-2': {
    left: 870,
    top: 414,
    width: 348,
    height: 148,
    src: `./assets/snow/ram-2.png?v=${WINTER_ASSET_VER}`,
    cx: 1044,
    cy: 488,
  },
  ssd: {
    left: 901,
    top: 594,
    width: 322,
    height: 102,
    src: `./assets/snow/ssd.png?v=${WINTER_ASSET_VER}`,
    cx: 1062,
    cy: 645,
  },
  bios: {
    left: 262,
    top: 540,
    width: 116,
    height: 116,
    src: `./assets/snow/bios.png?v=${WINTER_ASSET_VER}`,
    cx: 320,
    cy: 598,
  },
  cmos: {
    left: 480,
    top: 600,
    width: 104,
    height: 104,
    src: `./assets/snow/cmos.png?v=${WINTER_ASSET_VER}`,
    cx: 532,
    cy: 652,
  },
  fan: {
    left: 162,
    top: 28,
    width: 290,
    height: 358,
    src: `./assets/snow/fan.png?v=${WINTER_ASSET_VER}`,
    cx: 307,
    cy: 112,
  },
  battery: {
    left: 690,
    top: 656,
    width: 128,
    height: 60,
    src: `./assets/snow/battery.png?v=${WINTER_ASSET_VER}`,
    cx: 754,
    cy: 686,
  },
  'io-anon': {
    left: 10,
    top: 152,
    width: 86,
    height: 42,
    src: `./assets/snow/io-anon.png?v=${WINTER_ASSET_VER}`,
    cx: 53,
    cy: 173,
  },
  'io-email': {
    left: 10,
    top: 250,
    width: 86,
    height: 42,
    src: `./assets/snow/io-email.png?v=${WINTER_ASSET_VER}`,
    cx: 53,
    cy: 271,
  },
  'io-github': {
    left: 10,
    top: 336,
    width: 86,
    height: 42,
    src: `./assets/snow/io-github.png?v=${WINTER_ASSET_VER}`,
    cx: 53,
    cy: 357,
  },
  'io-linkedin': {
    left: 10,
    top: 424,
    width: 86,
    height: 42,
    src: `./assets/snow/io-linkedin.png?v=${WINTER_ASSET_VER}`,
    cx: 53,
    cy: 445,
  },
  'io-resume': {
    left: 10,
    top: 524,
    width: 86,
    height: 42,
    src: `./assets/snow/io-resume.png?v=${WINTER_ASSET_VER}`,
    cx: 53,
    cy: 545,
  },
  'io-instagram': {
    left: 10,
    top: 524,
    width: 86,
    height: 42,
    src: `./assets/snow/io-resume.png?v=${WINTER_ASSET_VER}`,
    cx: 53,
    cy: 545,
  },
};

const RENDERABLE_SNOW_IDS: ComponentId[] = [
  'cpu',
  'ram-1',
  'ram-2',
  'ssd',
  'bios',
  'cmos',
  'fan',
  'battery',
  'io-anon',
  'io-email',
  'io-github',
  'io-linkedin',
  'io-resume',
];

/* ============================================================================
   1. FULL-VIEWPORT FINE MULTI-DEPTH PARALLAX SNOWFALL (60 FPS Canvas)
   ============================================================================ */
interface Snowflake {
  x: number;
  y: number;
  r: number;
  speedY: number;
  driftAmp: number;
  driftFreq: number;
  phase: number;
  alpha: number;
  layer: number;
}

export const ViewportSnowfall: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;

    let w = (canvas.width = window.innerWidth);
    let h = (canvas.height = window.innerHeight);

    const onResize = () => {
      w = canvas.width = window.innerWidth;
      h = canvas.height = window.innerHeight;
    };
    window.addEventListener('resize', onResize);

    const isMobile = window.innerWidth < 768;
    const count = isMobile ? 120 : 260;
    const l0End = Math.floor(count * 0.5);
    const l1End = Math.floor(count * 0.86);
    const flakes: Snowflake[] = Array.from({ length: count }, (_, i) => {
      const layer = i < l0End ? 0 : i < l1End ? 1 : 2;
      const r =
        layer === 0
          ? 0.65 + Math.random() * 0.5
          : layer === 1
            ? 1.1 + Math.random() * 0.65
            : 1.65 + Math.random() * 0.65;
      return {
        x: Math.random() * w,
        y: Math.random() * h,
        r,
        speedY:
          layer === 0
            ? 16 + Math.random() * 12
            : layer === 1
              ? 26 + Math.random() * 16
              : 38 + Math.random() * 16,
        driftAmp:
          layer === 0
            ? 8 + Math.random() * 6
            : layer === 1
              ? 14 + Math.random() * 10
              : 20 + Math.random() * 12,
        driftFreq: 0.4 + Math.random() * 0.7,
        phase: Math.random() * Math.PI * 2,
        alpha:
          layer === 0
            ? 0.28 + Math.random() * 0.2
            : layer === 1
              ? 0.42 + Math.random() * 0.24
              : 0.52 + Math.random() * 0.24,
        layer,
      };
    });

    let rafId = 0;
    let prev = performance.now();
    let t = 0;

    const tick = (now: number) => {
      rafId = requestAnimationFrame(tick);
      const dt = Math.min(0.05, (now - prev) / 1000);
      prev = now;
      t += dt;

      ctx.clearRect(0, 0, w, h);

      for (let i = 0; i < flakes.length; i++) {
        const f = flakes[i];
        f.y += f.speedY * dt;
        const xDraw = (f.x + Math.sin(t * f.driftFreq + f.phase) * f.driftAmp + w * 2) % w;

        if (f.y > h + 8) {
          f.y = -8;
          f.x = Math.random() * w;
        }

        const drawR = f.r * 1.25;
        const grad = ctx.createRadialGradient(xDraw, f.y, 0, xDraw, f.y, drawR);
        grad.addColorStop(0, `rgba(248, 252, 255, ${f.alpha})`);
        grad.addColorStop(0.55, `rgba(220, 238, 252, ${f.alpha * 0.55})`);
        grad.addColorStop(1, 'rgba(220, 238, 252, 0)');

        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(xDraw, f.y, drawR, 0, Math.PI * 2);
        ctx.fill();
      }
    };

    rafId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', onResize);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="fixed inset-0 z-30 pointer-events-none select-none"
    />
  );
};

/* ============================================================================
   2. BLOWABLE PER-COMPONENT SNOW LAYERS (Board Snow is baked in winter base!)
   ============================================================================ */
export const BoardSnowLayer: React.FC<{
  active: ComponentId | null;
  snowState: Partial<Record<ComponentId, SnowComponentState>>;
}> = ({ active, snowState }) => {
  return (
    <>
      {/* Per-component removable photo-extracted snow sprites (blown away before removal!) */}
      {RENDERABLE_SNOW_IDS.map((id) => {
        if (active === id) return null;
        const box = COMPONENT_SNOW_BOXES[id];
        const st = snowState[id];
        const isBlown = st?.status === 'blowing' || st?.status === 'cleared';
        const tx = isBlown ? (st?.dx ?? 0) * 28 : 0;
        const ty = isBlown ? (st?.dy ?? 0) * 28 - 10 : 0;

        return (
          <img
            key={id}
            src={box.src}
            alt=""
            draggable={false}
            aria-hidden="true"
            className="absolute pointer-events-none select-none"
            style={{
              left: box.left,
              top: box.top,
              width: box.width,
              height: box.height,
              zIndex: 28,
              opacity: isBlown ? 0 : 1,
              transform: `translate(${tx.toFixed(1)}px, ${ty.toFixed(1)}px) scale(${isBlown ? 1.08 : 1})`,
              transition: isBlown
                ? 'opacity 580ms ease-out, transform 580ms ease-out'
                : 'opacity 12000ms ease-in, transform 1000ms ease-out',
            }}
          />
        );
      })}
    </>
  );
};

/* ============================================================================
   3. ON-DEMAND BLOW-AWAY SNOW BURST CANVAS (0% Idle CPU Cost!)
   ============================================================================ */
interface BurstParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  age: number;
  life: number;
  alpha: number;
  phase: number;
  freq: number;
  kind: 'grain' | 'clump' | 'mist';
}

export const SnowBurstLayer: React.FC<{
  triggerBurstRef: React.MutableRefObject<((id: ComponentId, dirX: number, dirY: number) => void) | null>;
}> = ({ triggerBurstRef }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const particles: BurstParticle[] = [];
    let rafId = 0;
    let prev = performance.now();

    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - prev) / 1000);
      prev = now;

      ctx.clearRect(0, 0, 1344, 756);

      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.age += dt;
        if (p.age >= p.life) {
          particles.splice(i, 1);
          continue;
        }
        const drag = Math.exp(-(p.kind === 'mist' ? 2.4 : 1.9) * dt);
        p.vx *= drag;
        p.vy *= drag;
        if (p.kind !== 'mist') {
          p.vy += 88 * dt;
        } else {
          p.vy -= 18 * dt;
        }
        const curl = Math.sin(p.age * p.freq + p.phase) * (p.kind === 'mist' ? 14 : 36);
        p.x += (p.vx + curl * 0.28) * dt;
        p.y += p.vy * dt;

        const u = p.age / p.life;
        const fade = u < 0.12 ? u / 0.12 : Math.pow(1 - (u - 0.12) / 0.88, 1.25);
        const a = p.alpha * fade;
        const drawR = p.kind === 'mist' ? p.r * (0.85 + u * 1.15) : p.r * (1 - u * 0.25);

        if (p.kind === 'grain') {
          ctx.fillStyle = `rgba(250, 253, 255, ${a})`;
          ctx.beginPath();
          ctx.arc(p.x, p.y, drawR, 0, Math.PI * 2);
          ctx.fill();
        } else {
          const grad = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, drawR);
          grad.addColorStop(0, `rgba(250, 254, 255, ${a})`);
          grad.addColorStop(0.55, `rgba(220, 238, 252, ${a * 0.5})`);
          grad.addColorStop(1, 'rgba(220, 238, 252, 0)');
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.arc(p.x, p.y, drawR, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      if (particles.length > 0) {
        rafId = requestAnimationFrame(tick);
      } else {
        rafId = 0;
      }
    };

    triggerBurstRef.current = (id: ComponentId, rawDx: number, rawDy: number) => {
      const box = COMPONENT_SNOW_BOXES[id];
      const mag = Math.hypot(rawDx, rawDy) || 1;
      const baseAngle = Math.atan2(rawDy / mag, rawDx / mag);

      const isMobileBurst = window.innerWidth < 768;
      const totalBurst = isMobileBurst ? 65 : 115;
      const grainCut = Math.floor(totalBurst * 0.74);
      const clumpCut = Math.floor(totalBurst * 0.95);
      // Spawn layered snow particles (grains, clumps, frost-mist puffs)
      for (let i = 0; i < totalBurst; i++) {
        const kind: BurstParticle['kind'] = i < grainCut ? 'grain' : i < clumpCut ? 'clump' : 'mist';
        const spread = (Math.random() - 0.5) * (Math.PI * 64 / 180); // ±32° cone
        const ang = baseAngle + spread;
        const speed =
          kind === 'grain'
            ? 170 + Math.random() * 190
            : kind === 'clump'
              ? 140 + Math.random() * 145
              : 110 + Math.random() * 90;

        const spawnX =
          id === 'fan'
            ? box.left + 20 + Math.random() * 245
            : box.left + box.width * (0.14 + Math.random() * 0.72);
        const spawnY =
          id === 'fan'
            ? box.top + 14 + Math.random() * 134
            : box.top + box.height * (0.1 + Math.random() * 0.72);

        particles.push({
          x: spawnX,
          y: spawnY,
          vx: Math.cos(ang) * speed,
          vy: Math.sin(ang) * speed - (45 + Math.random() * 70),
          r:
            kind === 'grain'
              ? 1.3 + Math.random() * 2.1
              : kind === 'clump'
                ? 3.6 + Math.random() * 3.2
                : 14 + Math.random() * 12,
          age: 0,
          life: kind === 'mist' ? 0.95 + Math.random() * 0.45 : 1.3 + Math.random() * 0.9,
          alpha: kind === 'grain' ? 0.85 + Math.random() * 0.15 : kind === 'clump' ? 0.78 + Math.random() * 0.18 : 0.46,
          phase: Math.random() * Math.PI * 2,
          freq: 3.5 + Math.random() * 3.5,
          kind,
        });
      }

      if (!rafId) {
        prev = performance.now();
        rafId = requestAnimationFrame(tick);
      }
    };

    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      triggerBurstRef.current = null;
    };
  }, [triggerBurstRef]);

  return (
    <canvas
      ref={canvasRef}
      width={1344}
      height={756}
      aria-hidden="true"
      className="absolute inset-0 w-full h-full pointer-events-none select-none"
      style={{ zIndex: 35 }}
    />
  );
};

/* ============================================================================
   4. SPINNING BLOWER FAN SNOW BLIZZARD TORNADO (Counter-Clockwise Vortex)
      Anchored directly at board (291, 249) -> canvas (129, 225)
   ============================================================================ */
interface VortexParticle {
  angle: number;
  h: number;
  speedA: number;
  speedH: number;
  rOffset: number;
  size: number;
  alpha: number;
  streak: boolean;
}

export const FanSnowTornado: React.FC<{
  active: boolean;
  fanSpeedRef?: React.MutableRefObject<number>;
}> = ({ active, fanSpeedRef }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const activeRef = useRef(active);
  const speedRef = useRef(fanSpeedRef);

  useEffect(() => {
    activeRef.current = active;
  }, [active]);

  useEffect(() => {
    speedRef.current = fanSpeedRef;
  }, [fanSpeedRef]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;

    const W = 290;
    const H = 340;
    const CX = 129; // 162 + 129 = 291
    const CY = 225; // 24 + 225 = 249
    const FUNNEL_H = 168;

    const particles: VortexParticle[] = Array.from({ length: 70 }, (_, i) => ({
      angle: Math.random() * Math.PI * 2,
      h: Math.random(),
      speedA: 6.5 + Math.random() * 6.0,
      speedH: 0.42 + Math.random() * 0.48,
      rOffset: (Math.random() - 0.5) * 16,
      size: i % 3 === 0 ? 1.5 + Math.random() * 1.4 : 2.1 + Math.random() * 1.9,
      alpha: 0.45 + Math.random() * 0.5,
      streak: i % 4 === 0,
    }));

    let rafId = 0;
    let prev = performance.now();
    let t = 0;

    const funnelRadius = (hNorm: number) => {
      return 34 + 54 * Math.pow(hNorm, 0.85) + Math.sin(hNorm * Math.PI) * 10;
    };

    const tick = (now: number) => {
      rafId = requestAnimationFrame(tick);
      const dt = Math.min(0.05, (now - prev) / 1000);
      prev = now;

      const rawSpeed = activeRef.current ? (speedRef.current?.current ?? 1) : 0;
      const power = Math.max(0, Math.min(1, (rawSpeed - 0.16) / 0.78));
      const eased = power * power * (3 - 2 * power);

      ctx.clearRect(0, 0, W, H);
      if (eased <= 0.01) return;

      t += dt * (0.28 + 0.72 * eased);
      const curFunnelH = FUNNEL_H * (0.22 + 0.78 * eased);

      const haloGrad = ctx.createRadialGradient(CX, CY, 44, CX, CY, 88);
      haloGrad.addColorStop(0, 'rgba(186, 230, 253, 0)');
      haloGrad.addColorStop(0.7, `rgba(205, 238, 255, ${(0.16 * eased).toFixed(3)})`);
      haloGrad.addColorStop(1, 'rgba(205, 238, 255, 0)');
      ctx.fillStyle = haloGrad;
      ctx.beginPath();
      ctx.ellipse(CX, CY, 86, 78, 0, 0, Math.PI * 2);
      ctx.fill();

      const bandCount = Math.ceil(10 * eased);
      for (let b = 0; b < bandCount; b++) {
        const hNorm = (b / 10 + t * 0.36) % 1;
        const y = CY - hNorm * curFunnelH;
        const rx = funnelRadius(hNorm) + Math.sin(t * 4.2 + b) * 4;
        const ry = rx * 0.32;
        const env = Math.sin(hNorm * Math.PI) * eased;
        const startA = -t * (5.2 + b * 0.35) + b * 1.1;
        const span = Math.PI * (0.95 + 0.35 * (b % 2));

        ctx.save();
        ctx.strokeStyle = b % 2 === 0
          ? `rgba(240, 249, 255, ${(0.34 * env).toFixed(3)})`
          : `rgba(186, 230, 253, ${(0.28 * env).toFixed(3)})`;
        ctx.lineWidth = 2.0 + 3.2 * (1 - Math.abs(hNorm - 0.45));
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.ellipse(CX + Math.sin(t * 3.1 + hNorm * 5) * 4, y, rx, ry, 0, startA, startA + span);
        ctx.stroke();
        ctx.restore();
      }

      const visibleCount = Math.floor(particles.length * eased);
      for (let i = 0; i < visibleCount; i++) {
        const p = particles[i];
        p.angle -= p.speedA * dt * (0.28 + 0.72 * eased) * (1.25 - p.h * 0.35);
        p.h += p.speedH * dt * (0.3 + 0.7 * eased);
        if (p.h > 1) {
          p.h = 0;
          p.angle = Math.random() * Math.PI * 2;
        }

        const rx = funnelRadius(p.h) + p.rOffset;
        const ry = rx * 0.32;
        const wobbleX = Math.sin(t * 3.1 + p.h * 5) * 4;
        const px = CX + wobbleX + Math.cos(p.angle) * rx;
        const py = CY - p.h * curFunnelH + Math.sin(p.angle) * ry;
        const depthAlpha = 0.55 + 0.45 * Math.sin(p.angle);
        const env = Math.sin(p.h * Math.PI);
        const a = p.alpha * depthAlpha * env * eased;

        if (p.streak) {
          const prevA = p.angle + 0.24;
          const ppx = CX + wobbleX + Math.cos(prevA) * rx;
          const ppy = CY - p.h * curFunnelH + Math.sin(prevA) * ry;
          ctx.strokeStyle = `rgba(224, 242, 254, ${(a * 0.85).toFixed(3)})`;
          ctx.lineWidth = 1.4;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(ppx, ppy);
          ctx.lineTo(px, py);
          ctx.stroke();
        } else {
          ctx.fillStyle = `rgba(248, 252, 255, ${a.toFixed(3)})`;
          ctx.beginPath();
          ctx.arc(px, py, p.size, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, []);

  return (
    <div
      aria-hidden="true"
      className="absolute pointer-events-none select-none"
      style={{
        left: 162,
        top: 24,
        width: 290,
        height: 340,
        zIndex: 32,
        opacity: 1,
      }}
    >
      <canvas ref={canvasRef} width={290} height={340} className="w-full h-full" />
    </div>
  );
};

/* ============================================================================
   5. PHOTO-ALIGNED TWINKLING BOKEH SHIMMER OVER REAL FAIRY LEDs
   ============================================================================ */
const TOP_LED_COLORS = ['#ffd65a', '#ff334b', '#2ff57a', '#36d6ff'] as const;
const BOT_LED_COLORS = ['#2ff57a', '#36d6ff', '#ffd65a', '#ff334b'] as const;
const LED_COLORS = TOP_LED_COLORS;

interface FairyBulb {
  x: number;
  y: number;
  color: string;
  colorIdx: number;
  dur: number;
  delay: number;
}

const TOP_BULBS: FairyBulb[] = Array.from({ length: 20 }, (_, i) => ({
  x: 31 + i * 67.37,
  y: 35 + Math.sin(i * 1.1) * 4.5,
  color: TOP_LED_COLORS[i % TOP_LED_COLORS.length],
  colorIdx: i % TOP_LED_COLORS.length,
  dur: 1.9 + ((i * 37) % 10) * 0.16,
  delay: ((i * 29) % 12) * 0.22,
}));

const BOT_BULBS: FairyBulb[] = Array.from({ length: 20 }, (_, i) => ({
  x: 31 + i * 67.37,
  y: 717 + Math.cos(i * 1.05) * 3.5,
  color: BOT_LED_COLORS[i % BOT_LED_COLORS.length],
  colorIdx: (i + 2) % LED_COLORS.length,
  dur: 2.0 + ((i * 41) % 10) * 0.15,
  delay: ((i * 31) % 12) * 0.21,
}));

export const BoardFairyLights: React.FC = () => {
  return (
    <svg
      viewBox="0 0 1344 756"
      className="absolute inset-0 w-full h-full pointer-events-none select-none overflow-visible"
      style={{ zIndex: 29 }}
      aria-hidden="true"
    >
      <defs>
        {LED_COLORS.map((color, idx) => (
          <radialGradient key={`bokeh-wide-${idx}`} id={`ledBokehWide-${idx}`} cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor={color} stopOpacity="0.62" />
            <stop offset="38%" stopColor={color} stopOpacity="0.28" />
            <stop offset="100%" stopColor={color} stopOpacity="0" />
          </radialGradient>
        ))}
        {LED_COLORS.map((color, idx) => (
          <radialGradient key={`bokeh-core-${idx}`} id={`ledBokehCore-${idx}`} cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#ffffff" stopOpacity="0.92" />
            <stop offset="48%" stopColor={color} stopOpacity="0.72" />
            <stop offset="100%" stopColor={color} stopOpacity="0" />
          </radialGradient>
        ))}
      </defs>

      {/* Pure screen-blended twinkle halos aligned onto the photo's own 40 fairy LEDs */}
      <g style={{ mixBlendMode: 'screen' }}>
        {[...TOP_BULBS, ...BOT_BULBS].map((b, i) => (
          <g
            key={`bk-${i}`}
            className="holiday-led"
            style={{
              animationDuration: `${b.dur.toFixed(2)}s`,
              animationDelay: `-${b.delay.toFixed(2)}s`,
            }}
          >
            <circle cx={b.x} cy={b.y} r={28} fill={`url(#ledBokehWide-${b.colorIdx})`} />
            <circle cx={b.x} cy={b.y} r={10} fill={`url(#ledBokehCore-${b.colorIdx})`} />
            <circle cx={b.x} cy={b.y} r={2.2} fill="#ffffff" opacity="0.88" />
          </g>
        ))}
      </g>
    </svg>
  );
};

/* ============================================================================
   6. IMPERATIVE FADING BOOT FOOTPRINTS (Zero React Re-Renders)
   ============================================================================ */
interface FootprintStamp {
  x: number;
  y: number;
  yaw: number;
  isLeft: boolean;
  born: number;
}

const FOOTPRINT_LIFE = 5.5;
const FAN_SKIP_CX = 291;
const FAN_SKIP_CY = 249;
const FAN_SKIP_R = 90;

export const BoardFootprints: React.FC<{
  addStepRef: React.MutableRefObject<((x: number, y: number, yaw: number, isLeft: boolean) => void) | null>;
}> = ({ addStepRef }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const stamps: FootprintStamp[] = [];
    let rafId = 0;

    addStepRef.current = (x: number, y: number, yaw: number, isLeft: boolean) => {
      if (Math.hypot(x - FAN_SKIP_CX, y - FAN_SKIP_CY) <= FAN_SKIP_R) return;
      const side = isLeft ? -1 : 1;
      const offX = Math.cos(yaw) * 6 * side;
      const offY = -Math.sin(yaw) * 6 * side;
      stamps.push({
        x: x + offX,
        y: y + offY,
        yaw,
        isLeft,
        born: performance.now() / 1000,
      });
      if (stamps.length > 48) stamps.shift();
    };

    const tick = () => {
      rafId = requestAnimationFrame(tick);
      const now = performance.now() / 1000;
      ctx.clearRect(0, 0, 1344, 756);

      for (let i = stamps.length - 1; i >= 0; i--) {
        const s = stamps[i];
        const age = now - s.born;
        if (age >= FOOTPRINT_LIFE) {
          stamps.splice(i, 1);
          continue;
        }
        const alpha = (1 - age / FOOTPRINT_LIFE) * 0.42;
        ctx.save();
        ctx.translate(s.x, s.y);
        ctx.rotate(-s.yaw);

        ctx.fillStyle = `rgba(6, 18, 22, ${alpha})`;
        ctx.beginPath();
        ctx.ellipse(0, 0, 5, 7.5, 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = `rgba(218, 238, 250, ${alpha * 0.55})`;
        ctx.lineWidth = 0.8;
        ctx.beginPath();
        ctx.moveTo(-3.2, -2);
        ctx.lineTo(3.2, -2);
        ctx.moveTo(-3.2, 2.2);
        ctx.lineTo(3.2, 2.2);
        ctx.stroke();

        ctx.restore();
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(rafId);
      addStepRef.current = null;
    };
  }, [addStepRef]);

  return (
    <canvas
      ref={canvasRef}
      width={1344}
      height={756}
      aria-hidden="true"
      className="absolute inset-0 w-full h-full pointer-events-none select-none"
      style={{ zIndex: 19 }}
    />
  );
};
