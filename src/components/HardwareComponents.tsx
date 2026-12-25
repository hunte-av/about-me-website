import React from 'react';
import { motion } from 'motion/react';
import type { ComponentId, IoComponentId, Language } from '../data/portfolioData';
import { soundEngine } from '../utils/soundEngine';

interface SharedModuleProps {
  active: ComponentId | null;
  unlocking: ComponentId | null;
  unlockStage?: number;
  hovered: ComponentId | null;
  onSelect: (id: ComponentId) => void;
  onHover: (id: ComponentId | null) => void;
  lang: Language;
}

const ASSET_VER = '20261225d';

// Smooth, deliberate cinematic physics (not too fast — lets user watch each part come toward screen!)
const SPRING_EJECT = {
  type: 'spring' as const,
  stiffness: 88,
  damping: 17,
  mass: 1.35,
};

const SPRING_SNAP = {
  type: 'spring' as const,
  stiffness: 108,
  damping: 19,
  mass: 1.25,
};

const SPRING_LATCH = {
  type: 'spring' as const,
  stiffness: 135,
  damping: 18,
  mass: 1.0,
};

// Clean minimal hover name tag centered on the component — ZERO green border boxes!
const HoverNameBadge: React.FC<{ label: string; visible: boolean }> = ({ label, visible }) => (
  <div
    className={`absolute inset-0 z-35 flex items-center justify-center pointer-events-none transition-opacity duration-150 ${
      visible ? 'opacity-100' : 'opacity-0'
    }`}
  >
    <span
      className="font-harvard px-2.5 py-0.5 rounded-[3px] bg-[#121513]/92 border border-[#c8a85b]/55 text-[#f4f5f2] text-[13px] tracking-[0.04em] whitespace-nowrap shadow-[0_6px_18px_rgba(0,0,0,0.75)]"
      style={{ fontFamily: "'EB Garamond', Georgia, 'Times New Roman', serif" }}
    >
      {label}
    </span>
  </div>
);

/* ============================================================================
   7-SEGMENT LED DIGIT RENDERER
   ============================================================================ */
const SEGMENTS_MAP: Record<string, string[]> = {
  '0': ['a', 'b', 'c', 'd', 'e', 'f'],
  '1': ['b', 'c'],
  '2': ['a', 'b', 'g', 'e', 'd'],
  '3': ['a', 'b', 'g', 'c', 'd'],
  '4': ['f', 'g', 'b', 'c'],
  '5': ['a', 'f', 'g', 'c', 'd'],
  '6': ['a', 'f', 'e', 'd', 'c', 'g'],
  '7': ['a', 'b', 'c'],
  '8': ['a', 'b', 'c', 'd', 'e', 'f', 'g'],
  '9': ['a', 'b', 'c', 'd', 'f', 'g'],
  A: ['a', 'b', 'c', 'e', 'f', 'g'],
  B: ['f', 'e', 'd', 'c', 'g'],
  C: ['a', 'f', 'e', 'd'],
  d: ['b', 'c', 'd', 'e', 'g'],
  E: ['a', 'f', 'g', 'e', 'd'],
  F: ['a', 'f', 'g', 'e'],
  n: ['e', 'g', 'c'],
  P: ['a', 'b', 'f', 'g', 'e'],
  r: ['e', 'g'],
  t: ['f', 'e', 'd', 'g'],
  v: ['e', 'd', 'c'],
};

const SevenSegDigit: React.FC<{ char: string; offsetX: number }> = ({ char, offsetX }) => {
  const lit = new Set(SEGMENTS_MAP[char] ?? []);
  const seg = (id: string, d: string) => {
    const on = lit.has(id);
    return (
      <path
        key={id}
        d={d}
        fill={on ? '#ff6a3d' : '#2c1814'}
        style={on ? { filter: 'drop-shadow(0 0 4px rgba(255, 102, 51, 0.9))' } : undefined}
      />
    );
  };

  return (
    <g transform={`translate(${offsetX}, 7) skewX(-6)`}>
      {seg('a', 'M 5 1 L 21 1 L 18 5 L 8 5 Z')}
      {seg('b', 'M 22 2 L 25 5 L 23 19 L 19 16 L 20 6 Z')}
      {seg('c', 'M 21 22 L 24 25 L 22 39 L 18 35 L 19 25 Z')}
      {seg('d', 'M 4 40 L 7 36 L 17 36 L 20 40 Z')}
      {seg('e', 'M 3 22 L 7 25 L 6 35 L 2 39 L 1 25 Z')}
      {seg('f', 'M 4 2 L 8 6 L 7 16 L 3 19 L 2 5 Z')}
      {seg('g', 'M 5 20 L 8 18 L 18 18 L 21 20 L 18 22 L 8 22 Z')}
    </g>
  );
};

/* ============================================================================
   PCB SILKSCREEN HEADING OVERLAYS (Matching photo's "RAM // SKILLS" style)
   ============================================================================ */
export const PcbSilkscreenLabels: React.FC<{ lang: Language }> = ({ lang }) => {
  const isTr = lang === 'tr';
  return (
    <div className="absolute inset-0 pointer-events-none select-none z-15">
      {/* CPU / ABOUT ME */}
      <div
        className="absolute silkscreen text-[13.5px] font-bold tracking-[0.13em]"
        style={{ left: 616, top: 214 }}
      >
        {isTr ? 'CPU / HAKKIMDA' : 'CPU / ABOUT ME'}
      </div>

      {/* FAN / NOW */}
      <div
        className="absolute silkscreen text-[13.5px] font-bold tracking-[0.13em]"
        style={{ left: 236, top: 396 }}
      >
        {isTr ? 'FAN / ŞU AN' : 'FAN / NOW'}
      </div>

      {/* RAM / LEARNING & HOBBIES */}
      <div
        className="absolute silkscreen text-[13.5px] font-bold tracking-[0.13em]"
        style={{ left: 882, top: 180 }}
      >
        {isTr ? 'RAM / BİRİKİM & HOBİ' : 'RAM / LEARNING & HOBBIES'}
      </div>

      {/* SSD / PROJECTS */}
      <div
        className="absolute silkscreen text-[13.5px] font-bold tracking-[0.13em]"
        style={{ left: 912, top: 568 }}
      >
        {isTr ? 'SSD / PROJELERİM' : 'SSD / PROJECTS'}
      </div>

      {/* BIOS / EXPERIENCE */}
      <div
        className="absolute silkscreen text-[13.5px] font-bold tracking-[0.13em]"
        style={{ left: 252, top: 500 }}
      >
        {isTr ? 'BIOS / DENEYİM' : 'BIOS / EXPERIENCE'}
      </div>

      {/* CMOS / CERTS */}
      <div
        className="absolute silkscreen text-[11.5px] font-bold tracking-[0.12em]"
        style={{ left: 468, top: 710 }}
      >
        {isTr ? 'CMOS / SERTİFİKA' : 'CMOS / CERTS'}
      </div>

      {/* POWER / STATUS */}
      <div
        className="absolute silkscreen text-[11.5px] font-bold tracking-[0.12em]"
        style={{ left: 696, top: 632 }}
      >
        {isTr ? 'GÜÇ / DURUM' : 'POWER / STATUS'}
      </div>
    </div>
  );
};

/* ============================================================================
   1. FULL BLOWER COOLING FAN ASSEMBLY (Housing + Spinning Rotor Lift Together!)
   Exact position: x: 102, y: 76, w: 240, h: 222
   ============================================================================ */
export const BlowerFanModule: React.FC<
  SharedModuleProps & {
    fanRpmMode: 'idle' | 'boost' | 'turbo';
    fanSpeedRef?: React.MutableRefObject<number>;
  }
> = ({ active, hovered, onSelect, onHover, fanRpmMode, lang, fanSpeedRef }) => {
  const isEjected = active === 'fan';
  const isHovered = hovered === 'fan';
  const rotorImgRef = React.useRef<HTMLImageElement>(null);
  const blurRingRef = React.useRef<HTMLDivElement>(null);
  const angleRef = React.useRef(0);
  const omegaRef = React.useRef(15);
  const reattachStartRef = React.useRef<number | null>(null);
  const isEjectedRef = React.useRef(isEjected);
  const rpmModeRef = React.useRef(fanRpmMode);
  const speedOutRef = React.useRef(fanSpeedRef);

  React.useEffect(() => {
    speedOutRef.current = fanSpeedRef;
  }, [fanSpeedRef]);

  React.useEffect(() => {
    rpmModeRef.current = fanRpmMode;
  }, [fanRpmMode]);

  React.useEffect(() => {
    if (isEjected && !isEjectedRef.current) {
      // Unplugging the fan cuts power — arrives spinning from momentum, then coasts down smoothly to 0!
      omegaRef.current = Math.max(omegaRef.current, 15);
      reattachStartRef.current = null;
    } else if (!isEjected && isEjectedRef.current) {
      // Wait for fan to fly back and seat onto the motherboard before spooling up again
      reattachStartRef.current = performance.now();
    }
    isEjectedRef.current = isEjected;
  }, [isEjected]);

  React.useEffect(() => {
    let rafId = 0;
    let prev = performance.now();

    const tick = (now: number) => {
      rafId = requestAnimationFrame(tick);
      const dt = Math.min(0.05, (now - prev) / 1000);
      prev = now;

      if (isEjectedRef.current) {
        // Longer realistic bearing-friction coast-down to a complete dead stop (~5.7s)
        omegaRef.current = Math.max(0, omegaRef.current * Math.exp(-0.55 * dt) - 0.35 * dt);
      } else if (reattachStartRef.current !== null && now - reattachStartRef.current < 720) {
        // Still flying back to seat onto the motherboard header — keep coasting/stopped until seated
        omegaRef.current = Math.max(0, omegaRef.current * Math.exp(-0.55 * dt) - 0.35 * dt);
      } else {
        // Seated back on board — gently spool up over ~4.5–5.5s
        const target = rpmModeRef.current === 'turbo' ? 22 : 14;
        omegaRef.current += (target - omegaRef.current) * Math.min(1, dt * 0.62);
        if (Math.abs(target - omegaRef.current) < 0.05) {
          omegaRef.current = target;
          reattachStartRef.current = null;
        }
      }

      angleRef.current = (angleRef.current + omegaRef.current * dt) % (Math.PI * 200);
      if (speedOutRef.current) {
        speedOutRef.current.current = isEjectedRef.current ? 0 : Math.min(1.4, omegaRef.current / 14);
      }
      if (rotorImgRef.current) {
        rotorImgRef.current.style.transform = `rotate(${-angleRef.current.toFixed(4)}rad)`;
      }
      if (blurRingRef.current) {
        const blurOpacity = Math.max(0, Math.min(0.42, (omegaRef.current - 9) / 22));
        blurRingRef.current.style.opacity = blurOpacity.toFixed(3);
        blurRingRef.current.style.transform = `rotate(${(-angleRef.current * 0.4).toFixed(4)}rad)`;
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, []);

  return (
    <button
      type="button"
      aria-label={lang === 'tr' ? 'Soğutma Fanını Çıkar (Sistem Ayarları)' : 'Eject Blower Fan (System Controls)'}
      onClick={() => onSelect('fan')}
      onMouseEnter={() => onHover('fan')}
      onMouseLeave={() => onHover(null)}
      className="absolute cursor-pointer focus:outline-none p-0 border-0 bg-transparent text-left"
      style={{
        left: 162,
        top: 108,
        width: 290,
        height: 278,
        zIndex: isEjected ? 46 : 26,
      }}
    >
      {/* DETAILED CHARCOAL-SLATE THERMAL FAN BAY matching the blower housing color */}
      <div
        className="absolute inset-[6px] rounded-[14px] border border-zinc-500/25 bg-[#161c19] pointer-events-none overflow-hidden"
        style={{
          opacity: isEjected ? 1 : 0,
          filter: isEjected ? 'brightness(0.66)' : 'none',
          transition: 'opacity 180ms ease, filter 420ms ease',
          boxShadow: 'inset 0 6px 18px rgba(0,0,0,0.68)',
        }}
      >
        {/* Subtle Brushed-Steel Trace Wiring Diagram: 4-Pin PWM header -> central brushless stator pad */}
        <svg viewBox="0 0 278 266" className="absolute inset-0 w-full h-full pointer-events-none" aria-hidden="true">
          <g fill="none" stroke="#6b757d" strokeWidth="1.25" strokeOpacity="0.34" strokeLinecap="round" strokeLinejoin="round">
            <path d="M 123 135 L 154 135 L 228 214 L 244 214" />
            <path d="M 123 141 L 150 141 L 224 220 L 244 220" />
            <path d="M 123 147 L 146 147 L 220 226 L 244 226" />
            <path d="M 123 153 L 142 153 L 216 232 L 244 232" />
          </g>
          {/* Tiny SMD capacitors/resistors C41 / R18 / R19 along traces */}
          <rect x="190" y="182" width="7" height="3.5" rx="0.6" fill="#4e555c" stroke="#9ca3af" strokeWidth="0.6" />
          <rect x="184" y="191" width="7" height="3.5" rx="0.6" fill="#2c3136" stroke="#9ca3af" strokeWidth="0.6" />
          <rect x="196" y="198" width="7" height="3.5" rx="0.6" fill="#2c3136" stroke="#9ca3af" strokeWidth="0.6" />
          <text x="199" y="180" fill="#a3aba7" fontSize="6" fontFamily="monospace" opacity="0.65">C41</text>
          <text x="167" y="194" fill="#a3aba7" fontSize="6" fontFamily="monospace" opacity="0.65">R18</text>
          <text x="180" y="206" fill="#a3aba7" fontSize="6" fontFamily="monospace" opacity="0.65">R19</text>
        </svg>

        {/* Machined Dark-Charcoal Aluminum Stator Recess (aligned to exact 176×176 rotor center!) */}
        <div
          className="absolute rounded-full border border-zinc-500/30 bg-gradient-to-br from-[#272b30] via-[#1a1d21] to-[#121417] flex items-center justify-center shadow-[inset_0_5px_14px_rgba(0,0,0,0.75)]"
          style={{ left: 35, top: 47, width: 176, height: 176 }}
        >
          <div className="w-[144px] h-[144px] rounded-full border border-dashed border-zinc-400/18 flex items-center justify-center">
            <div className="relative w-[62px] h-[62px] rounded-full border border-zinc-500/40 bg-[#15181c] flex items-center justify-center shadow-inner">
              {/* 4 Radial Dark-Titanium Brushless Motor Stator Windings */}
              {[0, 90, 180, 270].map((deg) => (
                <span
                  key={deg}
                  className="absolute w-[14px] h-[10px] rounded-[2px] border border-zinc-500/40"
                  style={{
                    background: 'repeating-linear-gradient(90deg, #32373d 0px, #4b525a 1.8px, #272b30 3.2px)',
                    transform: `rotate(${deg}deg) translateY(-19px)`,
                  }}
                />
              ))}
              {/* Central Brushed-Steel Bearing Ring */}
              <span className="w-[18px] h-[18px] rounded-full bg-[#101316] border-[3px] border-zinc-400/50 shadow-inner" />
            </div>
          </div>
        </div>

        {/* 3 Recessed Dark-Gunmetal Threaded M2 Mounting Bosses (zero yellow rings or dots) */}
        {[
          { left: 20, top: 20 },
          { left: 192, top: 34 },
          { left: 176, top: 184 },
        ].map((pos, idx) => (
          <span
            key={idx}
            className="absolute w-[13px] h-[13px] rounded-full bg-[#0d1012] border-[1.5px] border-zinc-500/45 shadow-inner"
            style={{ left: pos.left, top: pos.top }}
          />
        ))}

        {/* Micro-Silkscreen Label */}
        <span className="absolute left-[14px] bottom-[12px] font-mono-tech text-[7.5px] tracking-[0.14em] text-zinc-300/55">
          FAN1 // 5V PWM
        </span>

        {/* Crisp 4-Pin Micro-JST Wafer Header (J_FAN1) */}
        <div className="absolute right-[14px] bottom-[22px] flex flex-col items-end gap-1">
          <span className="font-mono-tech text-[7.5px] tracking-[0.14em] text-zinc-300/65">J_FAN1</span>
          <div className="flex items-center gap-[4px] px-[5px] py-[3px] rounded-[2px] bg-[#cfd4da] border border-zinc-600 shadow">
            {[0, 1, 2, 3].map((p) => (
              <span
                key={p}
                className="w-[2.5px] h-[7px] rounded-[0.5px] bg-gradient-to-b from-zinc-300 via-zinc-100 to-zinc-500 border border-zinc-700/60"
              />
            ))}
          </div>
        </div>
      </div>

      {/* EJECTABLE FULL BLOWER HOUSING + SPINNING ROTOR — glides to LEFT showcase (x=270)! */}
      <motion.div
        animate={{
          x: isEjected ? -37 : 0,
          y: isEjected ? 131 : 0,
          rotate: isEjected ? -3 : 0,
          scale: isEjected ? 1.18 : 1,
        }}
        transition={isEjected ? SPRING_EJECT : SPRING_SNAP}
        className="relative w-full h-full pointer-events-none"
        style={{
          filter: isEjected ? 'drop-shadow(0 46px 42px rgba(0,0,0,0.96))' : 'none',
        }}
      >
        {/* Full Black Blower Housing Cutout */}
        <img
          src={`./assets/fan-assembly.png?v=${ASSET_VER}`}
          alt="Blower Fan Assembly"
          draggable={false}
          className="absolute inset-0 w-full h-full object-cover"
        />

        {/* Seamless Unified Spinning Centrifugal Impeller Mounted Inside Housing (exact center 129, 141) */}
        <div
          className="absolute rounded-full overflow-hidden"
          style={{
            left: 41,
            top: 53,
            width: 176,
            height: 176,
          }}
        >
          <img
            ref={rotorImgRef}
            src={`./assets/fan-rotor.png?v=${ASSET_VER}`}
            alt=""
            draggable={false}
            className="w-full h-full object-cover will-change-transform"
          />
          {/* Subtle radial motion-blur sheen that fades in proportionally as RPM climbs */}
          <div
            ref={blurRingRef}
            className="absolute inset-[10px] rounded-full pointer-events-none"
            style={{
              opacity: 0,
              background:
                'repeating-conic-gradient(from 0deg, rgba(226,232,240,0.22) 0deg 6deg, rgba(15,23,42,0.0) 14deg 24deg)',
              WebkitMaskImage:
                'radial-gradient(circle, transparent 0%, transparent 42%, black 52%, black 92%, transparent 100%)',
              maskImage:
                'radial-gradient(circle, transparent 0%, transparent 42%, black 52%, black 92%, transparent 100%)',
            }}
          />
          {/* Stationary overhead softbox highlight + housing edge shadow so light NEVER spins! */}
          <div
            className="absolute inset-0 rounded-full pointer-events-none"
            style={{
              background:
                'radial-gradient(circle at 36% 28%, rgba(255,255,255,0.14) 0%, rgba(255,255,255,0.03) 38%, rgba(0,0,0,0.34) 100%)',
              boxShadow: 'inset 0 8px 18px rgba(0,0,0,0.68), inset 0 -2px 6px rgba(255,255,255,0.06)',
            }}
          />
        </div>
        <HoverNameBadge label={lang === 'tr' ? 'Şu An' : 'Now'} visible={isHovered && !isEjected} />
      </motion.div>
    </button>
  );
};

/* ============================================================================
   2. PHYSICAL RED DIP SWITCH (TR/EN + SFX) & 7-SEGMENT POST DEBUG LED
   ============================================================================ */
interface DipAndPostProps {
  lang: Language;
  soundEnabled: boolean;
  displayCode: string;
  onToggleLang: () => void;
  onToggleSound: () => void;
  onReplayBoot: () => void;
}

export const DipAndPostModule: React.FC<DipAndPostProps> = ({
  lang,
  soundEnabled,
  displayCode,
  onToggleLang,
  onToggleSound,
  onReplayBoot,
}) => {
  const c0 = displayCode[0] ?? 't';
  const c1 = displayCode[1] ?? 'r';

  return (
    <>
      <div
        className="absolute rounded-[4px] p-[4px] flex flex-col justify-between z-30 shadow-lg"
        style={{
          left: 846,
          top: 52,
          width: 46,
          height: 48,
          background: 'linear-gradient(180deg, #cb474c 0%, #a5282e 100%)',
          border: '1px solid rgba(255, 195, 195, 0.35)',
          boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.28), 0 4px 10px rgba(0,0,0,0.55)',
        }}
      >
        <div className="flex justify-between px-[3px] font-mono-tech text-[7px] font-bold text-white/90 leading-none">
          <span>TR</span>
          <span>ON</span>
        </div>

        <div className="flex justify-around items-center my-[1px]">
          <button
            type="button"
            onClick={onToggleLang}
            title={lang === 'tr' ? 'Dili Değiştir (TR / EN)' : 'Switch Language (TR / EN)'}
            aria-label="Dil Anahtarı TR EN"
            className="w-[14px] h-[24px] rounded-[2px] bg-[#4c1216] border border-black/70 p-[1.5px] cursor-pointer focus:outline-none hover:ring-1 hover:ring-emerald-300"
          >
            <motion.div
              animate={{ y: lang === 'tr' ? 0 : 10 }}
              transition={{ type: 'spring', stiffness: 520, damping: 28 }}
              className="w-full h-[10px] rounded-[1px] bg-gradient-to-b from-white to-zinc-300 shadow"
            />
          </button>

          <button
            type="button"
            onClick={onToggleSound}
            title={soundEnabled ? 'Sesleri Kapat (SFX)' : 'Sesleri Aç (SFX)'}
            aria-label="Ses Anahtarı SFX"
            className="w-[14px] h-[24px] rounded-[2px] bg-[#4c1216] border border-black/70 p-[1.5px] cursor-pointer focus:outline-none hover:ring-1 hover:ring-emerald-300"
          >
            <motion.div
              animate={{ y: soundEnabled ? 0 : 10 }}
              transition={{ type: 'spring', stiffness: 520, damping: 28 }}
              className="w-full h-[10px] rounded-[1px] bg-gradient-to-b from-white to-zinc-300 shadow"
            />
          </button>
        </div>

        <div className="flex justify-between px-[2px] font-mono-tech text-[6.5px] font-bold text-white/85 leading-none">
          <span>EN</span>
          <span>SFX</span>
        </div>
      </div>

      <button
        type="button"
        onClick={onReplayBoot}
        title={lang === 'tr' ? 'BIOS POST Animasyonunu Tekrarla' : 'Replay BIOS POST Animation'}
        aria-label="POST Debug LED"
        className="absolute rounded-[5px] overflow-hidden cursor-pointer focus:outline-none z-30"
        style={{
          left: 902,
          top: 48,
          width: 72,
          height: 56,
          background: 'linear-gradient(180deg, #1b1817 0%, #110f0e 100%)',
          border: '1.5px solid rgba(110, 118, 122, 0.5)',
          boxShadow: 'inset 0 2px 10px rgba(0,0,0,0.9), 0 4px 10px rgba(0,0,0,0.55)',
        }}
      >
        <svg viewBox="0 0 74 56" className="w-full h-full">
          <SevenSegDigit char={c0} offsetX={8} />
          <SevenSegDigit char={c1} offsetX={41} />
          <circle
            cx="68"
            cy="45"
            r="2.2"
            fill="#ff6a3d"
            className="animate-pulse"
            style={{ filter: 'drop-shadow(0 0 4px #ff6a3d)' }}
          />
        </svg>
      </button>

      <div
        className="absolute silkscreen text-[9px] font-semibold tracking-[0.14em] pointer-events-none select-none z-25"
        style={{ left: 851, top: 105 }}
      >
        LANG
      </div>
      <div
        className="absolute silkscreen text-[9px] font-semibold tracking-[0.14em] pointer-events-none select-none z-25"
        style={{ left: 922, top: 108 }}
      >
        POST
      </div>
    </>
  );
};

/* ============================================================================
   3. CPU / LGA-1700 PROCESSOR (Real ILM Retention Lever + Load Plate Unlock -> CPU Eject!)
   ============================================================================ */
export const CpuModule: React.FC<SharedModuleProps> = ({
  active,
  unlocking,
  hovered,
  onSelect,
  onHover,
  lang,
}) => {
  const isEjected = active === 'cpu';
  const isUnlocked = isEjected || unlocking === 'cpu';
  const isHovered = hovered === 'cpu';
  const [socketOpen, setSocketOpen] = React.useState(false);

  React.useEffect(() => {
    if (isUnlocked) {
      setSocketOpen(true);
      return;
    }
    // Keep open socket interior & real hinged lid mounted through the full reverse closing choreography!
    const timer = window.setTimeout(() => setSocketOpen(false), 1120);
    return () => window.clearTimeout(timer);
  }, [isUnlocked]);

  return (
    <button
      type="button"
      aria-label={lang === 'tr' ? 'CPU İşlemciyi Çıkar (Hakkımda)' : 'Eject CPU (About Me)'}
      onClick={() => onSelect('cpu')}
      onMouseEnter={() => onHover('cpu')}
      onMouseLeave={() => onHover(null)}
      className="absolute cursor-pointer focus:outline-none text-left p-0 border-0 bg-transparent"
      style={{
        left: 606,
        top: 316,
        width: 128,
        height: 142,
        zIndex: isEjected ? 46 : 26,
        perspective: '900px',
      }}
    >
      {/* STAGE 1: REAL PHOTO SILVER LGA-1700 RETENTION LEVER — Unlocks first on open, locks last on close! */}
      <motion.div
        animate={
          isUnlocked
            ? {
                x: [0, 14, 16],
                rotateZ: [0, -10, -16],
                rotateX: [0, 12, 122],
              }
            : {
                x: 0,
                rotateZ: 0,
                rotateX: 0,
              }
        }
        transition={
          isUnlocked
            ? {
                duration: 0.44,
                times: [0, 0.28, 1],
                ease: [0.22, 1, 0.36, 1],
                delay: 0,
              }
            : {
                duration: 0.38,
                ease: [0.22, 1, 0.36, 1],
                delay: 0.72,
              }
        }
        style={{
          left: 152,
          top: -66,
          width: 50,
          height: 282,
          transformOrigin: '8px 14px',
          filter: isEjected
            ? 'brightness(0.28)'
            : isUnlocked || socketOpen
              ? 'drop-shadow(0 18px 16px rgba(0,0,0,0.85))'
              : 'none',
          transition: 'filter 420ms ease',
        }}
        className="absolute pointer-events-none z-30"
      >
        <img
          src={`./assets/cpu-lever.png?v=${ASSET_VER}`}
          alt=""
          draggable={false}
          className="w-full h-full object-contain"
        />
      </motion.div>

      {/* STAGE 2: ACTUAL REAL-PHOTO STAINLESS-STEEL ILM LOAD PLATE — Always mounted at opacity 1, swings smoothly up & shut! */}
      <motion.div
        initial={false}
        animate={{
          rotateX: isUnlocked ? 124 : 0,
          y: isUnlocked ? -6 : 0,
        }}
        transition={{
          duration: 0.46,
          ease: [0.22, 1, 0.36, 1],
          delay: isUnlocked ? 0.24 : 0.42,
        }}
        style={{
          left: -28,
          top: -46,
          width: 184,
          height: 226,
          transformOrigin: '50% 8px',
          filter: isEjected
            ? 'brightness(0.28)'
            : isUnlocked || socketOpen
              ? 'drop-shadow(0 18px 22px rgba(0,0,0,0.82))'
              : 'none',
          transition: 'filter 420ms ease',
        }}
        className="absolute pointer-events-none z-25"
      >
        <img
          src={`./assets/cpu-lid.png?v=${ASSET_VER}`}
          alt=""
          draggable={false}
          className="w-full h-full object-fill"
        />
      </motion.div>

      {/* STAGE 3: STANDALONE LGA-1700 CPU (zero socket lid pieces attached!) */}
      <motion.div
        animate={{
          x: isEjected ? [0, 0, -400] : 0,
          y: isEjected ? [0, 12, -9] : 0,
          rotate: isEjected ? [0, 0, -2] : 0,
          scale: isEjected ? [1, 1.14, 1.78] : 1,
        }}
        transition={
          isEjected
            ? {
                duration: 1.05,
                delay: 0.12,
                times: [0, 0.3, 1],
                ease: [0.22, 1, 0.36, 1],
              }
            : SPRING_SNAP
        }
        className={`relative w-full h-full rounded-[8px] pointer-events-none ${isEjected ? 'z-35' : 'z-20'}`}
        style={{
          filter: isEjected ? 'drop-shadow(0 48px 42px rgba(0,0,0,0.96))' : 'none',
        }}
      >
        <img
          src={`./assets/cpu.png?v=${ASSET_VER}`}
          alt="LGA-1700 CPU"
          draggable={false}
          className="w-full h-full object-cover rounded-[8px]"
        />
        <HoverNameBadge label={lang === 'tr' ? 'Hakkımda' : 'About'} visible={isHovered && !isEjected} />
      </motion.div>
    </button>
  );
};

/* ============================================================================
   4. SO-DIMM DDR5 RAM MODULES (Authentic 3-Stage Laptop SO-DIMM Eject Physics!)
      1. Latches swing open -> 2. RAM pops UP 34° on socket hinge ->
      3. Slides straight OUT along slot exposing gold 262-pins -> 4. Glides to LEFT showcase!
   ============================================================================ */
interface RamModuleProps extends SharedModuleProps {
  slotId: 'ram-1' | 'ram-2';
}

export const RamModule: React.FC<RamModuleProps> = ({
  slotId,
  active,
  unlocking,
  unlockStage = 0,
  hovered,
  onSelect,
  onHover,
  lang,
}) => {
  const isTop = slotId === 'ram-1';
  const isEjected = active === slotId;
  const isUnlocking = unlocking === slotId;
  const isLeftClipOpen = isEjected || (isUnlocking && unlockStage >= 1);
  const isRightClipOpen = isEjected || (isUnlocking && unlockStage >= 2);
  const isBothClipsOpen = isEjected || (isUnlocking && unlockStage >= 2);
  const isHovered = hovered === slotId;

  const box = isTop
    ? { left: 890, top: 210, width: 310, height: 126, img: `./assets/ram1.png?v=${ASSET_VER}` }
    : { left: 890, top: 426, width: 310, height: 126, img: `./assets/ram2.png?v=${ASSET_VER}` };

  return (
    <button
      type="button"
      aria-label={
        isTop
          ? lang === 'tr'
            ? 'RAM A1 Frontend Modülünü Çıkar'
            : 'Eject RAM A1 Frontend Module'
          : lang === 'tr'
            ? 'RAM B1 Backend Modülünü Çıkar'
            : 'Eject RAM B1 Backend Module'
      }
      onClick={() => onSelect(slotId)}
      onMouseEnter={() => onHover(slotId)}
      onMouseLeave={() => onHover(null)}
      className="absolute cursor-pointer focus:outline-none text-left p-0 border-0 bg-transparent"
      style={{
        left: box.left,
        top: box.top,
        width: box.width,
        height: box.height,
        zIndex: isEjected ? 46 : 26,
        perspective: '900px',
      }}
    >
      {/* REALISTIC MULTI-LAYER 262-PIN DDR5 SO-DIMM SOCKET & PCB BAY */}
      <div
        className="absolute inset-0 rounded-[5px] border border-emerald-300/35 bg-[#113c24] flex flex-col items-center justify-center pointer-events-none overflow-hidden z-0"
        style={{
          opacity: isBothClipsOpen ? 1 : 0,
          filter: isEjected ? 'brightness(0.55)' : 'none',
          transition: 'opacity 180ms ease, filter 420ms ease',
          boxShadow: 'inset 0 8px 22px rgba(0,0,0,0.78)',
        }}
      >
        {/* Differential PCB trace fan-out under the RAM module */}
        <div
          className="absolute inset-0 opacity-32"
          style={{
            backgroundImage:
              'repeating-linear-gradient(90deg, rgba(74,222,128,0.28) 0px, rgba(74,222,128,0.28) 1px, transparent 1px, transparent 6px)',
          }}
        />
        <div
          className="absolute inset-0 opacity-18"
          style={{
            backgroundImage:
              'repeating-linear-gradient(135deg, rgba(167,243,208,0.22) 0px, rgba(167,243,208,0.22) 1px, transparent 1px, transparent 11px)',
          }}
        />
        {/* Dual rows of gold-tinned SMD MLCC decoupling capacitors */}
        <div className={`absolute inset-x-8 flex justify-between opacity-85 ${isTop ? 'top-[12px]' : 'bottom-[12px]'}`}>
          {Array.from({ length: 12 }).map((_, idx) => (
            <div key={idx} className="flex items-center gap-[1.5px]">
              <span className="w-[3px] h-[5px] rounded-[0.5px] bg-amber-300/80" />
              <span className="w-[5px] h-[4px] rounded-[0.5px] bg-[#785a3e]" />
              <span className="w-[3px] h-[5px] rounded-[0.5px] bg-amber-300/80" />
            </div>
          ))}
        </div>
        {/* PCB Alignment Mounting Bosses */}
        <div className="absolute left-[10px] top-1/2 -translate-y-1/2 w-[9px] h-[9px] rounded-full bg-zinc-950 border-[1.5px] border-amber-300/75" />
        <div className="absolute right-[10px] top-1/2 -translate-y-1/2 w-[9px] h-[9px] rounded-full bg-zinc-950 border-[1.5px] border-amber-300/75" />

        {/* Crisp bare PCB silkscreen marking */}
        <div
          className={`relative flex flex-col items-center gap-0.5 transition-opacity duration-200 ${isTop ? '-mt-4' : 'mt-4'}`}
          style={{ opacity: isEjected ? 1 : 0 }}
        >
          <span className="font-mono-tech text-[9px] font-semibold tracking-[0.18em] text-emerald-100/75">
            {isTop ? 'JDIMM1 // DDR5 SO-DIMM 262P 1.1V' : 'JDIMM2 // DDR5 SO-DIMM 262P 1.1V'}
          </span>
        </div>

        {/* DUAL-TIER MOLDED LCP 262-PIN SO-DIMM CONNECTOR HOUSING WITH STAGGERED DUAL-ROW GOLD PINS */}
        <div
          className={`absolute inset-x-[-2px] h-[28px] bg-gradient-to-b from-[#2b2f33] via-[#17191c] to-[#0a0b0d] border-y border-zinc-500/75 shadow-[0_6px_14px_rgba(0,0,0,0.92)] flex items-center px-[6px] ${
            isTop ? 'bottom-0 rounded-t-[3px]' : 'top-0 rounded-b-[3px]'
          }`}
        >
          {/* Left chamfered guide tower + stainless-steel hold-down bracket & solder tail */}
          <div className="relative flex items-center shrink-0 mr-1.5">
            <span className="w-[10px] h-[18px] rounded-[1.5px] bg-gradient-to-b from-slate-200 via-zinc-400 to-zinc-600 border border-zinc-800 shadow-inner" />
            <span className="w-[4px] h-[24px] -ml-[2px] bg-[#1e2124] border-y border-zinc-600" />
          </div>
          {/* Deep recessed dual-row staggered gold contact cavity + offset DDR5 polarizing key bridge */}
          <div className="relative flex-1 h-[15px] rounded-[2px] bg-[#050607] border border-zinc-600/80 px-[3px] flex flex-col justify-between py-[1.5px] overflow-hidden shadow-inner">
            <div className="flex items-center justify-between">
              {Array.from({ length: 42 }).map((_, i) =>
                i === 18 ? (
                  <span key={`u-${i}`} className="w-[8px] h-[4.5px] bg-gradient-to-b from-zinc-600 to-zinc-800 border-x border-zinc-500/70 shrink-0" />
                ) : (
                  <span key={`u-${i}`} className="w-[2.2px] h-[4.5px] rounded-[0.5px] bg-gradient-to-b from-[#fae29c] via-[#d7a43d] to-[#8a6219]" />
                )
              )}
            </div>
            <div className="flex items-center justify-between pl-[2px]">
              {Array.from({ length: 42 }).map((_, i) =>
                i === 18 ? (
                  <span key={`l-${i}`} className="w-[8px] h-[4.5px] bg-gradient-to-b from-zinc-700 to-zinc-900 border-x border-zinc-500/70 shrink-0" />
                ) : (
                  <span key={`l-${i}`} className="w-[2.2px] h-[4.5px] rounded-[0.5px] bg-gradient-to-b from-[#d7a43d] via-[#f7dc88] to-[#7c5716]" />
                )
              )}
            </div>
          </div>
          {/* Right chamfered guide tower + stainless-steel hold-down bracket & solder tail */}
          <div className="relative flex items-center shrink-0 ml-1.5">
            <span className="w-[4px] h-[24px] -mr-[2px] bg-[#1e2124] border-y border-zinc-600" />
            <span className="w-[10px] h-[18px] rounded-[1.5px] bg-gradient-to-b from-slate-200 via-zinc-400 to-zinc-600 border border-zinc-800 shadow-inner" />
          </div>
        </div>
      </div>

      {/* STAGE 1A: REALISTIC STAMPED STAINLESS-STEEL LEFT RETENTION LATCH (Robot pops THIS one FIRST!) */}
      <motion.div
        animate={{
          rotate: isLeftClipOpen ? (isTop ? -28 : 28) : 0,
          x: isLeftClipOpen ? -9 : 0,
        }}
        transition={{
          ...SPRING_LATCH,
          delay: isLeftClipOpen ? 0 : 0.78,
        }}
        style={{
          transformOrigin: isTop ? '70% 94%' : '70% 6%',
          filter: isEjected ? 'brightness(0.22)' : 'none',
          transition: 'filter 420ms ease',
        }}
        className="absolute -left-[14px] top-[6px] bottom-[6px] w-[18px] z-30 pointer-events-none"
      >
        <svg viewBox="0 0 18 98" className="w-full h-full overflow-visible drop-shadow-[0_3px_5px_rgba(0,0,0,0.85)]">
          <defs>
            <linearGradient id={`clipMetalL-${slotId}`} x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#94a3b8" />
              <stop offset="45%" stopColor="#f8fafc" />
              <stop offset="100%" stopColor="#64748b" />
            </linearGradient>
          </defs>
          {/* Stamped steel spring arm, flared finger release ear, locking notch lug & PCB base foot */}
          <path
            d={
              isTop
                ? 'M 2 5 L 11 5 L 13 13 L 17 16 L 17 24 L 12 27 L 12 86 L 16 89 L 16 96 L 6 96 L 6 24 L 2 14 Z'
                : 'M 6 2 L 16 2 L 16 9 L 12 12 L 12 71 L 17 74 L 17 82 L 13 85 L 11 93 L 2 93 L 2 84 L 6 74 Z'
            }
            fill={`url(#clipMetalL-${slotId})`}
            stroke="#334155"
            strokeWidth="0.9"
          />
          {/* Stamped grip ribs on the release ear */}
          <line x1="4" y1={isTop ? 9 : 89} x2="10" y2={isTop ? 9 : 89} stroke="#475569" strokeWidth="1" />
          <line x1="5" y1={isTop ? 12 : 86} x2="10" y2={isTop ? 12 : 86} stroke="#475569" strokeWidth="1" />
          {/* Steel pivot rivet */}
          <circle cx="10" cy={isTop ? 91 : 7} r="2.2" fill="#cbd5e1" stroke="#1e293b" strokeWidth="0.8" />
        </svg>
      </motion.div>

      {/* STAGE 1B: REALISTIC STAMPED STAINLESS-STEEL RIGHT RETENTION LATCH (Robot dashes over & pops THIS SECOND!) */}
      <motion.div
        animate={{
          rotate: isRightClipOpen ? (isTop ? 28 : -28) : 0,
          x: isRightClipOpen ? 9 : 0,
        }}
        transition={{
          ...SPRING_LATCH,
          delay: isRightClipOpen ? 0 : 0.78,
        }}
        style={{
          transformOrigin: isTop ? '30% 94%' : '30% 6%',
          filter: isEjected ? 'brightness(0.22)' : 'none',
          transition: 'filter 420ms ease',
        }}
        className="absolute -right-[14px] top-[6px] bottom-[6px] w-[18px] z-30 pointer-events-none"
      >
        <svg viewBox="0 0 18 98" className="w-full h-full overflow-visible drop-shadow-[0_3px_5px_rgba(0,0,0,0.85)]">
          <defs>
            <linearGradient id={`clipMetalR-${slotId}`} x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#64748b" />
              <stop offset="55%" stopColor="#f8fafc" />
              <stop offset="100%" stopColor="#94a3b8" />
            </linearGradient>
          </defs>
          <path
            d={
              isTop
                ? 'M 16 5 L 7 5 L 5 13 L 1 16 L 1 24 L 6 27 L 6 86 L 2 89 L 2 96 L 12 96 L 12 24 L 16 14 Z'
                : 'M 12 2 L 2 2 L 2 9 L 6 12 L 6 71 L 1 74 L 1 82 L 5 85 L 7 93 L 16 93 L 16 84 L 12 74 Z'
            }
            fill={`url(#clipMetalR-${slotId})`}
            stroke="#334155"
            strokeWidth="0.9"
          />
          <line x1="8" y1={isTop ? 9 : 89} x2="14" y2={isTop ? 9 : 89} stroke="#475569" strokeWidth="1" />
          <line x1="8" y1={isTop ? 12 : 86} x2="13" y2={isTop ? 12 : 86} stroke="#475569" strokeWidth="1" />
          <circle cx="8" cy={isTop ? 91 : 7} r="2.2" fill="#cbd5e1" stroke="#1e293b" strokeWidth="0.8" />
        </svg>
      </motion.div>

      {/* STAGE 2 (Both latches open): Springs UPWARD (+Z) 34° toward viewer -> STAGE 3 (Ejected): Pulls straight out + rotates VERTICAL (-90°) to LEFT showcase! */}
      <motion.div
        animate={
          isEjected
            ? {
                rotateX: [isTop ? 34 : -34, isTop ? 28 : -28, 0],
                z: [22, 30, 0],
                y: [0, isTop ? -56 : 56, isTop ? 105 : -111],
                x: [0, -60, -775],
                rotate: [0, -26, -90],
                scale: [1.05, 1.15, 1.45],
              }
            : isBothClipsOpen
              ? {
                  // Realistic spring-assist UPWARD (+Z) pop toward the viewer (NEVER sinking behind the board!)
                  rotateX: [0, isTop ? 38 : -38, isTop ? 31 : -31, isTop ? 34 : -34],
                  z: [0, 22, 18, 20],
                  y: [0, 0, isTop ? -8 : 8, isTop ? -12 : 12],
                  x: 0,
                  rotate: 0,
                  scale: 1.05,
                }
              : {
                  rotateX: [null, isTop ? 32 : -32, isTop ? 32 : -32, 0],
                  z: [null, 18, 12, 0],
                  x: [null, 0, 0, 0],
                  y: [null, isTop ? -58 : 58, 0, 0],
                  rotate: [null, 0, 0, 0],
                  scale: [null, 1.07, 1.03, 1],
                }
        }
        transition={
          isEjected
            ? {
                duration: 1.2,
                times: [0, 0.36, 1],
                ease: [0.22, 1, 0.36, 1],
              }
            : isBothClipsOpen
              ? {
                  duration: 0.72,
                  times: [0, 0.35, 0.7, 1],
                  ease: [0.22, 1, 0.36, 1],
                }
              : {
                  duration: 0.85,
                  times: [0, 0.48, 0.78, 1],
                  ease: [0.22, 1, 0.36, 1],
                }
        }
        style={{
          transformOrigin: isTop ? 'bottom center' : 'top center',
          filter: isBothClipsOpen ? 'drop-shadow(0 38px 34px rgba(0,0,0,0.92))' : 'none',
        }}
        className="relative z-20 w-full h-full rounded-[4px] overflow-visible pointer-events-none"
      >
        <img
          src={box.img}
          alt={slotId}
          draggable={false}
          className="w-full h-full object-cover rounded-[4px] relative z-10"
        />

        {/* GOLD 262-PIN CONTACTS — REVEALED ONLY WHEN PULLED FREE! */}
        <motion.div
          initial={false}
          animate={{
            opacity: isEjected ? 1 : 0,
            scaleY: isEjected ? 1 : 0.1,
          }}
          transition={{ duration: 0.22, delay: isEjected ? 0.14 : 0.18 }}
          style={{ transformOrigin: isTop ? 'top center' : 'bottom center' }}
          className={`absolute inset-x-[4px] h-[13px] bg-[#141718] px-1.5 flex items-center justify-around z-0 pointer-events-none ${
            isTop ? '-bottom-[11px] rounded-b-[3px]' : '-top-[11px] rounded-t-[3px]'
          }`}
        >
          {Array.from({ length: 38 }).map((_, i) => (
            <span
              key={i}
              className={`h-[10px] rounded-[1px] ${
                i === 17
                  ? 'w-[7px] bg-transparent'
                  : 'w-[3.2px] bg-gradient-to-b from-[#f3d47c] via-[#d7a948] to-[#9c7424]'
              }`}
            />
          ))}
        </motion.div>

        <HoverNameBadge
          label={isTop ? (lang === 'tr' ? 'Birikimim' : 'What I Know') : lang === 'tr' ? 'Hobilerim' : 'Hobbies'}
          visible={isHovered && !isEjected}
        />
      </motion.div>
    </button>
  );
};

/* ============================================================================
   5. M.2 2280 NVMe SSD (ZERO Hover Movement; Screw Unscrews FIRST, Then SSD Ejects!)
   ============================================================================ */
export const SsdModule: React.FC<SharedModuleProps> = ({
  active,
  unlocking,
  hovered,
  onSelect,
  onHover,
  lang,
}) => {
  const isEjected = active === 'ssd';
  const isScrewLoose = isEjected || unlocking === 'ssd';
  const isHovered = hovered === 'ssd';

  return (
    <button
      type="button"
      aria-label={lang === 'tr' ? 'M.2 NVMe SSD Projeler Modülünü Çıkar' : 'Eject M.2 NVMe SSD (Projects)'}
      onClick={() => onSelect('ssd')}
      onMouseEnter={() => onHover('ssd')}
      onMouseLeave={() => onHover(null)}
      className="absolute cursor-pointer focus:outline-none text-left p-0 border-0 bg-transparent"
      style={{
        left: 901,
        top: 594,
        width: 322,
        height: 102,
        zIndex: isEjected ? 46 : 26,
      }}
    >
      {/* AUTHENTIC BARE M.2 2280 FR-4 PCB FOOTPRINT — dims cleanly with motherboard once ejected! */}
      <div
        className="absolute inset-0 rounded-[4px] border border-dashed border-white/25 bg-[#0f3420] flex items-center justify-center pointer-events-none overflow-hidden"
        style={{
          opacity: isEjected ? 1 : 0,
          filter: isEjected ? 'brightness(0.22)' : 'none',
          transition: 'opacity 140ms ease, filter 420ms ease',
          boxShadow: 'inset 0 4px 14px rgba(0,0,0,0.68)',
        }}
      >
        <div
          className="absolute inset-0 opacity-20"
          style={{
            backgroundImage:
              'repeating-linear-gradient(90deg, rgba(110,231,183,0.2) 0px, rgba(110,231,183,0.2) 1px, transparent 1px, transparent 8px)',
          }}
        />
        {/* Left dark molded M.2 M-Key connector lip */}
        <div className="absolute left-0 inset-y-[4px] w-[14px] bg-[#16181a] border-r border-zinc-600/70 flex flex-col justify-around py-1 px-[2px]">
          {Array.from({ length: 10 }).map((_, i) => (
            <span key={i} className="w-full h-[2.5px] bg-amber-300/70 rounded-[0.5px]" />
          ))}
        </div>
        {/* Right brass threaded standoff nut */}
        <span className="absolute right-[2px] top-1/2 -translate-y-1/2 w-[16px] h-[16px] rounded-full bg-[#18181b] border-[3px] border-[#c8a24c] shadow-inner" />
        <span className="font-mono-tech text-[9px] font-medium tracking-[0.18em] text-white/55">
          M2_1 // 2280 PCIe 5.0
        </span>
      </div>

      {/* SSD DRIVE: Pops up slightly once robot finishes unscrewing, then slides out & rotates VERTICAL (-90°) to LEFT showcase! */}
      <motion.div
        animate={
          isEjected
            ? {
                rotateY: [0, -26, -20, 0],
                x: [0, 0, 36, -631],
                y: [0, -14, -22, -45],
                rotate: [0, -10, -14, -90],
                scale: [1, 1.05, 1.09, 1.38],
              }
            : {
                rotateY: [null, -24, 0],
                x: [null, 36, 0],
                y: [null, -14, 0],
                rotate: [null, -10, 0],
                scale: [null, 1.05, 1],
              }
        }
        transition={
          isEjected
            ? {
                duration: 1.25,
                delay: 0.08,
                times: [0, 0.24, 0.5, 1],
                ease: [0.22, 1, 0.36, 1],
              }
            : {
                duration: 0.78,
                times: [0, 0.52, 1],
                ease: [0.22, 1, 0.36, 1],
              }
        }
        style={{
          transformOrigin: 'left center',
          filter: isEjected ? 'drop-shadow(0 48px 42px rgba(0,0,0,0.96))' : 'none',
        }}
        className="relative w-full h-full rounded-[5px] overflow-visible pointer-events-none"
      >
        {/* FLUSH M.2 M-KEY GOLD EDGE CONNECTOR (edge-to-edge y=4..100 with authentic U-shaped M-key physical slot!) */}
        <motion.div
          initial={false}
          animate={{
            opacity: isEjected ? 1 : 0,
            scaleX: isEjected ? 1 : 0.1,
          }}
          transition={{ duration: 0.2, delay: isEjected ? 0.2 : 0 }}
          style={{ transformOrigin: 'right center' }}
          className="absolute -left-[11px] top-[4px] bottom-[2px] w-[13px] flex flex-col z-0 pointer-events-none"
        >
          {/* Upper main 60-pin M.2 gold finger tab */}
          <div className="flex-1 rounded-tl-[2.5px] rounded-bl-[2px] bg-[#171a1d] border-l border-t border-zinc-700/65 py-[2.5px] flex flex-col justify-between items-end pr-[1px]">
            {Array.from({ length: 14 }).map((_, i) => (
              <span
                key={`u-${i}`}
                className="w-[10.5px] h-[2.4px] rounded-l-[0.5px] bg-gradient-to-r from-[#b58732] via-[#f4d581] to-[#c7993c]"
              />
            ))}
          </div>
          {/* Authentic U-shaped M-Key physical notch carved into the PCB edge (solid inner bridge on right) */}
          <div className="h-[6px] w-full flex justify-end">
            <div className="w-[4.5px] h-full bg-[#171a1d] border-l border-zinc-700/75 rounded-l-full" />
          </div>
          {/* Lower 5-pin M-key gold finger tab (flush to outer edge!) */}
          <div className="h-[22px] rounded-tl-[2px] rounded-bl-[2.5px] bg-[#171a1d] border-l border-b border-zinc-700/65 py-[2.5px] flex flex-col justify-between items-end pr-[1px]">
            {Array.from({ length: 4 }).map((_, i) => (
              <span
                key={`l-${i}`}
                className="w-[10.5px] h-[2.4px] rounded-l-[0.5px] bg-gradient-to-r from-[#b58732] via-[#f4d581] to-[#c7993c]"
              />
            ))}
          </div>
        </motion.div>

        <img
          src={`./assets/ssd.png?v=${ASSET_VER}`}
          alt="M.2 2280 NVMe SSD"
          draggable={false}
          className="w-full h-full object-cover rounded-[3px] relative z-10"
        />

        <HoverNameBadge label={lang === 'tr' ? 'Projelerim' : 'Projects'} visible={isHovered && !isEjected} />
      </motion.div>

      {/* STANDOFF SCREW: Spins & unscrews vertically LIVE while robot turns his 3D screwdriver inside the slot! */}
      <motion.div
        animate={{
          rotate: isScrewLoose ? -1080 : 0,
          x: isScrewLoose ? 2 : 0,
          y: isScrewLoose ? -16 : 0,
          scale: isScrewLoose ? 1.22 : 1,
        }}
        transition={{
          duration: 0.88,
          ease: 'linear',
          delay: isScrewLoose ? 0 : 0.34,
        }}
        className="absolute left-[309px] top-[42px] w-[24px] h-[24px] rounded-full z-30 pointer-events-none flex items-center justify-center border border-zinc-200/80"
        style={{
          background: 'radial-gradient(circle at 35% 30%, #f1f5f9 0%, #94a3b8 55%, #475569 100%)',
          boxShadow: '0 3px 8px rgba(0,0,0,0.8)',
          filter: isEjected ? 'brightness(0.22)' : 'none',
          transition: 'filter 420ms ease',
        }}
      >
        <div className="w-[8px] h-[1.8px] bg-zinc-700 rounded-full" />
        <div className="w-[1.8px] h-[8px] bg-zinc-700 rounded-full absolute" />
      </motion.div>
    </button>
  );
};

/* ============================================================================
   6. BIOS / EC QFP-64 CHIP (Stationary on Hover, Lifts Only on Click!)
   ============================================================================ */
export const BiosModule: React.FC<SharedModuleProps> = ({
  active,
  hovered,
  onSelect,
  onHover,
  lang,
}) => {
  const isEjected = active === 'bios';
  const isHovered = hovered === 'bios';

  return (
    <button
      type="button"
      aria-label={lang === 'tr' ? 'BIOS Deneyim Çipini Çıkar' : 'Eject BIOS Chip (Experience)'}
      onClick={() => onSelect('bios')}
      onMouseEnter={() => onHover('bios')}
      onMouseLeave={() => onHover(null)}
      className="absolute cursor-pointer focus:outline-none text-left p-0 border-0 bg-transparent"
      style={{
        left: 262,
        top: 540,
        width: 116,
        height: 116,
        zIndex: isEjected ? 46 : 26,
      }}
    >
      {/* REALISTIC BARE FR-4 QFP-64 PCB FOOTPRINT (64 ENIG gold pads + thermal EPAD + 9 thermal vias!) */}
      <div
        className="absolute inset-0 rounded-[6px] bg-[#113d25] border border-emerald-300/35 flex flex-col items-center justify-center pointer-events-none overflow-hidden"
        style={{
          opacity: isEjected ? 1 : 0,
          filter: isEjected ? 'brightness(0.55)' : 'none',
          transition: 'opacity 140ms ease, filter 420ms ease',
          boxShadow: 'inset 0 4px 12px rgba(0,0,0,0.68)',
        }}
      >
        {/* 16 ENIG gold gull-wing solder pads along each of the 4 sides (64 total) */}
        {Array.from({ length: 16 }).map((_, i) => {
          const pos = 13 + i * 5.6;
          return (
            <React.Fragment key={i}>
              <span className="absolute h-[8px] w-[2.8px] rounded-[0.5px] bg-gradient-to-b from-[#f6dd8d] to-[#b5872f]" style={{ left: pos, top: 3 }} />
              <span className="absolute h-[8px] w-[2.8px] rounded-[0.5px] bg-gradient-to-t from-[#f6dd8d] to-[#b5872f]" style={{ left: pos, bottom: 3 }} />
              <span className="absolute w-[8px] h-[2.8px] rounded-[0.5px] bg-gradient-to-r from-[#f6dd8d] to-[#b5872f]" style={{ top: pos, left: 3 }} />
              <span className="absolute w-[8px] h-[2.8px] rounded-[0.5px] bg-gradient-to-l from-[#f6dd8d] to-[#b5872f]" style={{ top: pos, right: 3 }} />
            </React.Fragment>
          );
        })}
        {/* Pin-1 Corner Triangle Silkscreen Marker */}
        <span className="absolute left-[13px] top-[13px] w-0 h-0 border-t-[6px] border-t-amber-200/90 border-r-[6px] border-r-transparent" />
        {/* Brushed ENIG Gold Exposed Thermal Ground Pad (EPAD) with 3x3 Thermal Vias */}
        <div className="relative w-[46px] h-[46px] rounded-[3px] bg-gradient-to-br from-[#d9b25f] via-[#b78c36] to-[#87621b] border border-amber-200/40 shadow-inner grid grid-cols-3 grid-rows-3 place-items-center p-1">
          {Array.from({ length: 9 }).map((_, v) => (
            <span key={v} className="w-[6px] h-[6px] rounded-full bg-[#121614] border border-amber-100/70" />
          ))}
        </div>
        <span className="absolute bottom-[14px] font-mono-tech text-[6px] font-semibold text-emerald-100/80 tracking-wider">
          U1 // W25Q128
        </span>
      </div>

      <motion.div
        animate={{
          y: isEjected ? -220 : 0,
          x: isEjected ? -50 : 0,
          rotate: isEjected ? 4 : 0,
          scale: isEjected ? 2.05 : 1,
        }}
        transition={isEjected ? SPRING_EJECT : SPRING_SNAP}
        className="relative w-full h-full rounded-[6px] pointer-events-none"
        style={{
          filter: isEjected ? 'drop-shadow(0 46px 38px rgba(0,0,0,0.96))' : 'none',
        }}
      >
        <img
          src={`./assets/bios.png?v=${ASSET_VER}`}
          alt="BIOS QFP-64 IC"
          draggable={false}
          className="w-full h-full object-cover rounded-[6px]"
        />
        <HoverNameBadge label={lang === 'tr' ? 'Deneyim' : 'Experience'} visible={isHovered && !isEjected} />
      </motion.div>
    </button>
  );
};

/* ============================================================================
   7. CR2032 3V CMOS COIN BATTERY (Stationary on Hover, Pops Out Only on Click!)
   ============================================================================ */
export const CmosBatteryModule: React.FC<SharedModuleProps> = ({
  active,
  hovered,
  onSelect,
  onHover,
  lang,
}) => {
  const isEjected = active === 'cmos';
  const isHovered = hovered === 'cmos';

  return (
    <button
      type="button"
      aria-label={lang === 'tr' ? 'CR2032 CMOS Pilini Çıkar (Sertifikalar)' : 'Eject CR2032 CMOS Cell (Timeline)'}
      onClick={() => onSelect('cmos')}
      onMouseEnter={() => onHover('cmos')}
      onMouseLeave={() => onHover(null)}
      className="absolute rounded-full cursor-pointer focus:outline-none text-left p-0 border-0 bg-transparent"
      style={{
        left: 480,
        top: 600,
        width: 104,
        height: 104,
        zIndex: isEjected ? 46 : 26,
      }}
    >
      <div
        className="absolute inset-0 rounded-full bg-[#141719] border-2 border-zinc-700/90 flex items-center justify-center shadow-inner pointer-events-none"
        style={{
          opacity: isEjected ? 1 : 0,
          filter: isEjected ? 'brightness(0.22)' : 'none',
          transition: 'opacity 140ms ease, filter 420ms ease',
        }}
      >
        {/* Realistic metallic negative spring leaf contact inside empty CR2032 holder */}
        <div className="w-[38px] h-[16px] rounded-full bg-gradient-to-r from-zinc-500 via-zinc-200 to-zinc-500 border border-zinc-600/80 opacity-85 shadow-sm" />
        <span className="absolute right-[7px] top-1/2 -translate-y-1/2 w-[8px] h-[22px] rounded-l bg-gradient-to-b from-zinc-300 via-white to-zinc-400 border border-zinc-600" />
        <span className="absolute bottom-[10px] font-mono-tech text-[7px] text-white/55">BT1 // 3V</span>
      </div>

      <motion.div
        animate={{
          y: isEjected ? -274 : 0,
          x: isEjected ? -262 : 0,
          rotate: isEjected ? -10 : 0,
          scale: isEjected ? 2.0 : 1,
        }}
        transition={isEjected ? SPRING_EJECT : SPRING_SNAP}
        className="relative w-full h-full rounded-full pointer-events-none"
        style={{
          filter: isEjected ? 'drop-shadow(0 46px 38px rgba(0,0,0,0.96))' : 'none',
        }}
      >
        <img
          src={`./assets/cmos.png?v=${ASSET_VER}`}
          alt="CR2032 3V CMOS Battery"
          draggable={false}
          className="w-full h-full object-cover rounded-full"
        />
        <HoverNameBadge label={lang === 'tr' ? 'Sertifikalar' : 'Certificates'} visible={isHovered && !isEjected} />
      </motion.div>
    </button>
  );
};

/* ============================================================================
   8. BATT_CONN // 15.4V POWER HEADER (Stationary on Hover, Plugs In on Click!)
   ============================================================================ */
export const BattConnModule: React.FC<SharedModuleProps> = ({
  active,
  hovered,
  onSelect,
  onHover,
  lang,
}) => {
  const isEjected = active === 'battery';
  const isHovered = hovered === 'battery';

  return (
    <button
      type="button"
      aria-label={lang === 'tr' ? 'Güç Bağlantısı ve Müsaitlik Durumu' : 'Battery Power Connector & Status'}
      onClick={() => onSelect('battery')}
      onMouseEnter={() => onHover('battery')}
      onMouseLeave={() => onHover(null)}
      className="absolute cursor-pointer focus:outline-none p-0 border-0 bg-transparent text-left"
      style={{
        left: 690,
        top: 656,
        width: 128,
        height: 60,
        zIndex: isEjected ? 46 : 26,
      }}
    >
      {/* Live Pulsing Green PWR_OK LED */}
      <span
        className="absolute w-[10px] h-[10px] rounded-full bg-emerald-400 pointer-events-none animate-pulse"
        style={{
          left: 107,
          top: 30,
          boxShadow: '0 0 12px 3px rgba(74, 222, 128, 0.85)',
        }}
      />

      <div className="relative w-[104px] h-[52px] rounded-md pointer-events-none">
        <HoverNameBadge label={lang === 'tr' ? 'Durum' : 'Status'} visible={isHovered && !isEjected} />
      </div>

      {/* Animated 8-Pin Power Plug Connecting when Clicked */}
      <motion.div
        initial={false}
        animate={{
          opacity: isEjected ? 1 : 0,
          y: isEjected ? 0 : 22,
        }}
        transition={SPRING_EJECT}
        className="absolute left-[10px] top-[34px] w-[84px] h-[30px] rounded-b-md bg-gradient-to-b from-zinc-800 to-zinc-950 border border-emerald-400/60 shadow-2xl flex flex-col items-center justify-center pointer-events-none"
      >
        <span className="font-mono-tech text-[7.5px] font-bold text-emerald-300 tracking-wider">
          15.4V LIVE
        </span>
        <div className="flex gap-1 mt-0.5">
          {['bg-red-500', 'bg-red-500', 'bg-amber-400', 'bg-zinc-600', 'bg-zinc-600', 'bg-zinc-900'].map(
            (c, i) => (
              <span key={i} className={`w-1.5 h-2 rounded-full ${c}`} />
            )
          )}
        </div>
      </motion.div>
    </button>
  );
};

/* ============================================================================
   9. INDIVIDUAL I/O PORTS (5 Separate Clickable Ports: Mail, GitHub, LinkedIn, CV, Instagram!)
   Each port has its own stationary hitbox, its own LED, and its own plug-in cable animation!
   ============================================================================ */
const INDIVIDUAL_IO_PORTS: {
  id: IoComponentId;
  side?: 'left' | 'right';
  left?: number;
  top: number;
  height: number;
  width: number;
  plugLabelTr: string;
  plugLabelEn: string;
  trAria: string;
  enAria: string;
}[] = [
  {
    id: 'io-anon',
    side: 'left',
    left: 12,
    top: 162,
    height: 62,
    width: 176,
    plugLabelTr: 'MESAJ',
    plugLabelEn: 'MESSAGE',
    trAria: 'Anonim Mesaj Bırak (USB-A Sol Üst)',
    enAria: 'Leave Anonymous Note (Top-Left USB-A)',
  },
  {
    id: 'io-email',
    side: 'left',
    left: 12,
    top: 262,
    height: 52,
    width: 158,
    plugLabelTr: 'MAIL',
    plugLabelEn: 'MAIL',
    trAria: 'E-Posta Gönder (USB-C 1)',
    enAria: 'Send Email (USB-C 1)',
  },
  {
    id: 'io-github',
    side: 'left',
    left: 12,
    top: 348,
    height: 52,
    width: 164,
    plugLabelTr: 'GITHUB',
    plugLabelEn: 'GITHUB',
    trAria: 'GitHub Profiline Git (USB-C 2)',
    enAria: 'Open GitHub Profile (USB-C 2)',
  },
  {
    id: 'io-linkedin',
    side: 'left',
    left: 12,
    top: 436,
    height: 52,
    width: 172,
    plugLabelTr: 'LINKEDIN',
    plugLabelEn: 'LINKEDIN',
    trAria: 'LinkedIn Profiline Git (USB-C 3)',
    enAria: 'Open LinkedIn Profile (USB-C 3)',
  },
  {
    id: 'io-resume',
    side: 'left',
    left: 12,
    top: 536,
    height: 64,
    width: 184,
    plugLabelTr: 'INSTAGRAM',
    plugLabelEn: 'INSTAGRAM',
    trAria: 'Instagram Profiline Git (@mahmut.avci)',
    enAria: 'Open Instagram (@mahmut.avci)',
  },
];

export const IoPortsModule: React.FC<
  SharedModuleProps & {
    isWinter?: boolean;
    onToggleTheme?: () => void;
  }
> = ({
  active,
  hovered,
  onSelect,
  onHover,
  lang,
  isWinter = true,
  onToggleTheme,
}) => {
  return (
    <>
      {INDIVIDUAL_IO_PORTS.map((port) => {
        const isHovered = hovered === port.id && active === null;
        const isRight = port.side === 'right';

        return (
          <button
            key={port.id}
            type="button"
            aria-label={lang === 'tr' ? port.trAria : port.enAria}
            onClick={() => onSelect(port.id)}
            onMouseEnter={() => onHover(port.id)}
            onMouseLeave={() => onHover(null)}
            className="absolute rounded-lg cursor-pointer focus:outline-none p-0 border-0 bg-transparent text-left group"
            style={{
              left: port.left ?? 12,
              top: port.top,
              width: port.width,
              height: port.height,
              zIndex: 27,
            }}
          >
            {/* Compact Silkscreen Micro-Label Right Next to Each Physical Port */}
            <span
              className={`absolute ${
                isRight ? 'right-[96px]' : 'left-[96px]'
              } top-1/2 -translate-y-1/2 font-mono-tech text-[11px] font-bold tracking-[0.13em] transition-colors pointer-events-none select-none ${
                isHovered ? 'text-[#f5d88a]' : 'text-[#f2f6f3]'
              }`}
              style={{ textShadow: '0 1px 3px rgba(0,0,0,0.98), 0 0 8px rgba(0,0,0,0.9)' }}
            >
              {lang === 'tr' ? port.plugLabelTr : port.plugLabelEn}
            </span>

            {/* Individual Port Activity LED */}
            <span
              className={`absolute ${
                isRight ? 'right-[84px]' : 'left-[84px]'
              } top-1/2 -translate-y-1/2 w-[7px] h-[7px] rounded-full transition-all duration-150 pointer-events-none ${
                isHovered
                  ? 'bg-emerald-400 shadow-[0_0_8px_#4ade80] opacity-100'
                  : 'bg-emerald-400/25 opacity-55'
              }`}
            />

            {/* No green border box around I/O port — micro-label turns warm gold cleanly on hover! */}
            <div className="w-[68px] h-full rounded-md pointer-events-none" />
          </button>
        );
      })}

      {/* Right-Side USB-A Theme Switcher Port (TEMA: Yılbaşı ↔ Klasik) */}
      {onToggleTheme && (
        <button
          type="button"
          aria-label={
            lang === 'tr'
              ? isWinter
                ? 'Tema Değiştir — Klasik Temaya Geç'
                : 'Tema Değiştir — Yılbaşı Temasına Geç'
              : isWinter
                ? 'Switch Theme — Classic Mode'
                : 'Switch Theme — Winter Holiday Mode'
          }
          onClick={() => {
            soundEngine.playDipSwitch();
            onToggleTheme();
          }}
          className="absolute rounded-lg cursor-pointer focus:outline-none p-0 border-0 bg-transparent text-right group"
          style={{
            left: 1178,
            top: 162,
            width: 154,
            height: 62,
            zIndex: 27,
          }}
        >
          <span
            className={`absolute right-[96px] top-1/2 -translate-y-1/2 font-mono-tech text-[11px] font-bold tracking-[0.13em] transition-colors pointer-events-none select-none ${
              isWinter ? 'text-[#f5d88a]' : 'text-[#f2f6f3]'
            } group-hover:text-[#f5d88a]`}
            style={{ textShadow: '0 1px 3px rgba(0,0,0,0.98), 0 0 8px rgba(0,0,0,0.9)' }}
          >
            {lang === 'tr' ? 'TEMA' : 'THEME'}
          </span>
          <span
            className={`absolute right-[84px] top-1/2 -translate-y-1/2 w-[7px] h-[7px] rounded-full transition-all duration-150 pointer-events-none ${
              isWinter
                ? 'bg-sky-300 shadow-[0_0_8px_#7dd3fc] opacity-100'
                : 'bg-emerald-400 shadow-[0_0_8px_#4ade80] opacity-85'
            }`}
          />
        </button>
      )}
    </>
  );
};
