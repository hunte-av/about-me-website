import React, { useCallback, useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence, useMotionValue, useSpring, useTransform } from 'motion/react';
import {
  PORTFOLIO_BY_LANG,
  type ComponentId,
  type Language,
} from './data/portfolioData';
import {
  PcbSilkscreenLabels,
  BlowerFanModule,
  DipAndPostModule,
  CpuModule,
  RamModule,
  SsdModule,
  BiosModule,
  CmosBatteryModule,
  BattConnModule,
  IoPortsModule,
} from './components/HardwareComponents';
import { AstroMascot } from './components/AstroMascot';
import { RobotStudio } from './components/RobotStudio';
import { ComponentModal } from './components/ComponentModal';
import {
  ViewportSnowfall,
  BoardSnowLayer,
  SnowBurstLayer,
  FanSnowTornado,
  BoardFairyLights,
  BoardFootprints,
  type SnowComponentState,
} from './components/WinterOverlay';
import { soundEngine } from './utils/soundEngine';

const BOARD_W = 1344;
const BOARD_H = 756;
const BOARD_VIS_W = 1315;
const BOARD_VIS_H = 734;

export function App() {
  const [active, setActive] = useState<ComponentId | null>(null);
  const [pendingTarget, setPendingTarget] = useState<ComponentId | null>(null);
  const [unlockingTarget, setUnlockingTarget] = useState<ComponentId | null>(null);
  const [unlockStage, setUnlockStage] = useState<number>(0);
  const [hovered, setHovered] = useState<ComponentId | null>(null);
  const [lang, setLang] = useState<Language>('tr');
  const [theme, setTheme] = useState<'winter' | 'classic'>(() => {
    try {
      const saved = window.localStorage.getItem('pcb_portfolio_theme');
      if (saved === 'classic' || saved === 'winter') return saved;
    } catch {
      // ignore storage errors
    }
    return 'winter';
  });
  const isWinter = theme === 'winter';
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [fanRpmMode, setFanRpmMode] = useState<'idle' | 'boost' | 'turbo'>('idle');
  const [bootPhase, setBootPhase] = useState<'booting' | 'ready'>('booting');
  const [bootCycle, setBootCycle] = useState(0);
  const [isShaking, setIsShaking] = useState(false);
  const [scale, setScale] = useState(1);
  const [isMobilePortrait, setIsMobilePortrait] = useState(false);
  const [studioMode, setStudioMode] = useState<boolean>(() => {
    const params = new URLSearchParams(window.location.search);
    return params.get('studio') === '1' || window.location.hash === '#studio';
  });

  const openStudio = useCallback(() => {
    setStudioMode(true);
    window.history.replaceState(null, '', '?studio=1');
  }, []);

  const closeStudio = useCallback(() => {
    setStudioMode(false);
    window.history.replaceState(null, '', window.location.pathname);
  }, []);

  const stageRef = useRef<HTMLDivElement>(null);
  const addFootprintRef = useRef<((x: number, y: number, yaw: number, isLeft: boolean) => void) | null>(null);
  const triggerSnowBurstRef = useRef<((id: ComponentId, dirX: number, dirY: number) => void) | null>(null);
  const clearedSnowRef = useRef<Set<ComponentId>>(new Set());
  const refrostTimersRef = useRef<Partial<Record<ComponentId, number>>>({});
  const fanSpeedRef = useRef<number>(1);
  const [snowState, setSnowState] = useState<Partial<Record<ComponentId, SnowComponentState>>>({});
  const data = PORTFOLIO_BY_LANG[lang];

  const mouseX = useMotionValue(0);
  const mouseY = useMotionValue(0);
  const smoothX = useSpring(mouseX, { stiffness: 120, damping: 24 });
  const smoothY = useSpring(mouseY, { stiffness: 120, damping: 24 });
  const rotateY = useTransform(smoothX, [-0.5, 0.5], [-0.8, 0.8]);
  const rotateX = useTransform(smoothY, [-0.5, 0.5], [0.8, -0.8]);

  useEffect(() => {
    const computeScale = () => {
      const vw = window.visualViewport?.width ?? window.innerWidth;
      const vh = window.visualViewport?.height ?? window.innerHeight;
      const portrait = vw < 768 && vh > vw * 1.05;
      setIsMobilePortrait(portrait);
      if (portrait) {
        const availW = Math.max(280, vw - 10);
        const availH = Math.max(180, vh - 222);
        setScale(Math.min(availW / BOARD_VIS_W, availH / BOARD_VIS_H, 1.0));
      } else {
        setScale(Math.min(vw / BOARD_VIS_W, vh / BOARD_VIS_H, 2.6));
      }
    };

    computeScale();
    window.addEventListener('resize', computeScale);
    window.addEventListener('orientationchange', computeScale);
    window.visualViewport?.addEventListener('resize', computeScale);
    return () => {
      window.removeEventListener('resize', computeScale);
      window.removeEventListener('orientationchange', computeScale);
      window.visualViewport?.removeEventListener('resize', computeScale);
    };
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => setBootPhase('ready'), 950);
    return () => window.clearTimeout(timer);
  }, [bootCycle]);

  useEffect(() => {
    soundEngine.setEnabled(soundEnabled && isWinter);
    if (!isWinter) {
      soundEngine.enabled = soundEnabled;
    }
  }, [soundEnabled, isWinter]);

  // Start subtle winter breeze ambience on the first user gesture (winter theme only)
  useEffect(() => {
    if (!isWinter) return;
    const unlock = () => {
      if (soundEnabled) soundEngine.startWinterAmbience();
      window.removeEventListener('pointerdown', unlock);
      window.removeEventListener('keydown', unlock);
    };
    window.addEventListener('pointerdown', unlock, { passive: true });
    window.addEventListener('keydown', unlock);
    return () => {
      window.removeEventListener('pointerdown', unlock);
      window.removeEventListener('keydown', unlock);
    };
  }, [isWinter, soundEnabled]);

  useEffect(() => {
    return () => {
      Object.values(refrostTimersRef.current).forEach((t) => {
        if (t !== undefined) window.clearTimeout(t);
      });
    };
  }, []);

  const scheduleRefrost = useCallback((id: ComponentId) => {
    const existing = refrostTimersRef.current[id];
    if (existing !== undefined) window.clearTimeout(existing);
    refrostTimersRef.current[id] = window.setTimeout(() => {
      clearedSnowRef.current.delete(id);
      setSnowState((prev) => ({
        ...prev,
        [id]: { status: 'intact', dx: 0, dy: 0 },
      }));
      delete refrostTimersRef.current[id];
    }, 2500);
  }, []);

  const handleBlowSnow = useCallback((id: ComponentId, dirX: number, dirY: number) => {
    const existing = refrostTimersRef.current[id];
    if (existing !== undefined) {
      window.clearTimeout(existing);
      delete refrostTimersRef.current[id];
    }
    clearedSnowRef.current.add(id);
    setSnowState((prev) => ({
      ...prev,
      [id]: { status: 'blowing', dx: dirX, dy: dirY },
    }));
    triggerSnowBurstRef.current?.(id, dirX, dirY);
  }, []);

  const handleClose = useCallback(() => {
    setPendingTarget(null);
    setUnlockingTarget(null);
    setUnlockStage(0);
    setActive((prev) => {
      if (prev) {
        soundEngine.playSnapBack(prev);
        scheduleRefrost(prev);
      }
      return null;
    });
  }, [scheduleRefrost]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && (active || pendingTarget || unlockingTarget)) {
        handleClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [active, pendingTarget, unlockingTarget, handleClose]);

  const handleSelect = useCallback(
    (id: ComponentId) => {
      if (active === id) {
        soundEngine.playSnapBack(id);
        scheduleRefrost(id);
        setActive(null);
        setPendingTarget(null);
        setUnlockingTarget(null);
        setUnlockStage(0);
        return;
      }
      if (active !== null) {
        soundEngine.playSnapBack(active);
        scheduleRefrost(active);
        soundEngine.playEject(id);
        setActive(id);
        return;
      }
      setUnlockingTarget(null);
      setUnlockStage(0);
      setPendingTarget(id);
    },
    [active, scheduleRefrost]
  );

  // Triggered LIVE while the robot is turning the screwdriver / opening RAM clip 1 -> clip 2 / lifting CPU lever!
  const handleUnlockStarted = useCallback((id: ComponentId, stage = 2) => {
    setUnlockingTarget(id);
    setUnlockStage(stage);
  }, []);

  // Triggered right when the robot finishes prying the component free!
  const handlePartPriedLoose = useCallback((id: ComponentId) => {
    setPendingTarget(null);
    setUnlockingTarget(null);
    setUnlockStage(0);
    soundEngine.playEject(id);
    setActive(id);
  }, []);

  const handleWallShake = useCallback(() => {
    setIsShaking(true);
    window.setTimeout(() => setIsShaking(false), 260);
  }, []);

  const handleHover = useCallback((id: ComponentId | null) => {
    setHovered((prev) => {
      if (id && id !== prev) soundEngine.playHoverTick();
      return id;
    });
  }, []);

  const handleToggleLang = useCallback(() => {
    soundEngine.playDipSwitch();
    setLang((l) => (l === 'tr' ? 'en' : 'tr'));
  }, []);

  const handleToggleTheme = useCallback(() => {
    setTheme((prev) => {
      const next = prev === 'winter' ? 'classic' : 'winter';
      try {
        window.localStorage.setItem('pcb_portfolio_theme', next);
      } catch {
        // ignore storage errors
      }
      return next;
    });
  }, []);

  const handleToggleSound = useCallback(() => {
    setSoundEnabled((prev) => {
      const next = !prev;
      soundEngine.setEnabled(next);
      if (next) {
        soundEngine.playDipSwitch();
        soundEngine.startWinterAmbience();
      }
      return next;
    });
  }, []);

  const handleReplayBoot = useCallback(() => {
    soundEngine.playBootChime();
    setActive(null);
    setPendingTarget(null);
    setUnlockingTarget(null);
    setUnlockStage(0);
    setBootPhase('booting');
    setBootCycle((c) => c + 1);
  }, []);

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === 'touch' || active) {
      mouseX.set(0);
      mouseY.set(0);
      return;
    }
    const rect = stageRef.current?.getBoundingClientRect();
    if (!rect) return;
    mouseX.set((e.clientX - rect.left) / rect.width - 0.5);
    mouseY.set((e.clientY - rect.top) / rect.height - 0.5);
  };

  const handlePointerLeave = () => {
    mouseX.set(0);
    mouseY.set(0);
  };

  const effectiveFanMode =
    fanRpmMode === 'turbo' ? 'turbo' : active !== null ? 'boost' : fanRpmMode;

  const postDisplayCode =
    bootPhase === 'booting'
      ? '88'
      : active
        ? data.ui.postCodes[active]
        : pendingTarget
          ? data.ui.postCodes[pendingTarget]
          : hovered
            ? data.ui.postCodes[hovered]
            : lang === 'tr'
              ? 'tr'
              : 'En';

  if (studioMode) {
    return <RobotStudio onBack={closeStudio} />;
  }

  return (
    <div
      ref={stageRef}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      className="relative w-full h-[100dvh] overflow-hidden flex flex-col items-center justify-center select-none bg-[#091712]"
      style={{ perspective: '1800px' }}
    >
      {/* Discreet 3D Robot Studio Switcher (Safe-Area Aware) */}
      <button
        type="button"
        onClick={openStudio}
        className="fixed z-50 px-2.5 sm:px-3 py-1.5 rounded-md bg-[#141916]/90 border border-[#2a352f] text-[11px] sm:text-[12px] text-[#cfd6d1] hover:border-[#c8a85b] hover:text-[#f0d58c] transition-colors cursor-pointer font-mono-tech"
        style={{
          top: 'max(12px, env(safe-area-inset-top))',
          right: 'max(12px, env(safe-area-inset-right))',
        }}
      >
        3D Robot Atölyesi
      </button>
      {/* Cohesive Ambient Desk Lighting (Winter Pine vs Classic Studio) */}
      <div
        className="pointer-events-none fixed inset-0 transition-all duration-500"
        style={{
          background: isWinter
            ? 'radial-gradient(ellipse 78% 68% at 50% 48%, rgba(38, 128, 86, 0.24) 0%, rgba(11, 27, 22, 0.94) 56%, rgba(7, 17, 23, 0.99) 100%)'
            : 'radial-gradient(circle at 50% 35%, #19221d 0%, #0b0f0d 68%, #060807 100%)',
        }}
      />

      {/* Full-Viewport Multi-Depth Parallax Snowfall (Winter Theme Only) */}
      {isWinter && <ViewportSnowfall />}

      {/* Centered upper stage wrapper (reserves clean area above portrait mobile dock!) */}
      <div className={`relative z-10 w-full flex items-center justify-center ${isMobilePortrait ? 'flex-1 min-h-0 pt-12 pb-2' : 'h-full'}`}>
      {/* SCALED 1344x756 PURE MOTHERBOARD STAGE WITH REAL WALL-IMPACT SHAKE (NO REMOUNT!) */}
      <motion.div
        animate={isShaking ? { x: [0, -8, 7, -5, 3, 0], y: [0, 4, -4, 2, 0] } : { x: 0, y: 0 }}
        transition={{ duration: 0.24 }}
        className="relative flex items-center justify-center"
        style={{
          width: BOARD_W * scale,
          height: BOARD_H * scale,
        }}
      >
        <motion.div
          style={{
            width: BOARD_W,
            height: BOARD_H,
            minWidth: BOARD_W,
            minHeight: BOARD_H,
            flexShrink: 0,
            scale,
            y: -11 * scale,
            rotateX: active ? 0 : rotateX,
            rotateY: active ? 0 : rotateY,
          }}
          className="relative shrink-0 overflow-visible bg-transparent"
        >
          {/* FR-4 Motherboard Base (Winter Holiday vs Classic) */}
          <img
            src={
              isWinter
                ? './assets/motherboard-winter-base.png?v=20261225w2'
                : './assets/motherboard-base.png?v=20261225d'
            }
            alt="Interactive 2.5D Green FR-4 Motherboard"
            draggable={false}
            className="absolute inset-0 w-full h-full object-contain pointer-events-none select-none"
            style={{ filter: 'drop-shadow(0 30px 60px rgba(0, 0, 0, 0.92))' }}
          />

          {/* Clean Matching PCB Silkscreen Labels */}
          <PcbSilkscreenLabels lang={lang} />

          {isWinter && (
            <>
              {/* Blowable Per-Component Photo Snow */}
              <BoardSnowLayer active={active} snowState={snowState} />

              {/* Imperative Fading Mascot Boot Footprints */}
              <BoardFootprints addStepRef={addFootprintRef} />

              {/* On-Demand Blow-Away Flying Snow Particles */}
              <SnowBurstLayer triggerBurstRef={triggerSnowBurstRef} />

              {/* Cinematic Bokeh Holiday Fairy LED Lights along top & bottom rims */}
              <BoardFairyLights />

              {/* Spinning Blower Fan Snow Blizzard Vortex (ramps smoothly with real fan speed!) */}
              <FanSnowTornado active={active !== 'fan'} fanSpeedRef={fanSpeedRef} />
            </>
          )}

          {/* Deep Focus Curtain: covers entire visible viewport behind active showcase (no bright USB ports sticking out!) */}
          <div
            className="absolute inset-[-200px] bg-[#060908]/84 pointer-events-none transition-opacity duration-500 z-40"
            style={{
              opacity: active ? 1 : 0,
              transitionDelay: active ? '220ms' : '0ms',
            }}
          />

          {/* === ALL INTERACTIVE HARDWARE MODULES === */}
          <BlowerFanModule
            active={active}
            unlocking={unlockingTarget}
            hovered={hovered}
            onSelect={handleSelect}
            onHover={handleHover}
            lang={lang}
            fanRpmMode={effectiveFanMode}
            fanSpeedRef={fanSpeedRef}
          />

          <DipAndPostModule
            lang={lang}
            soundEnabled={soundEnabled}
            displayCode={postDisplayCode}
            onToggleLang={handleToggleLang}
            onToggleSound={handleToggleSound}
            onReplayBoot={handleReplayBoot}
          />

          <CpuModule
            active={active}
            unlocking={unlockingTarget}
            hovered={hovered}
            onSelect={handleSelect}
            onHover={handleHover}
            lang={lang}
          />

          <RamModule
            slotId="ram-1"
            active={active}
            unlocking={unlockingTarget}
            unlockStage={unlockStage}
            hovered={hovered}
            onSelect={handleSelect}
            onHover={handleHover}
            lang={lang}
          />

          <RamModule
            slotId="ram-2"
            active={active}
            unlocking={unlockingTarget}
            unlockStage={unlockStage}
            hovered={hovered}
            onSelect={handleSelect}
            onHover={handleHover}
            lang={lang}
          />

          <SsdModule
            active={active}
            unlocking={unlockingTarget}
            hovered={hovered}
            onSelect={handleSelect}
            onHover={handleHover}
            lang={lang}
          />

          <BiosModule
            active={active}
            unlocking={unlockingTarget}
            hovered={hovered}
            onSelect={handleSelect}
            onHover={handleHover}
            lang={lang}
          />

          <CmosBatteryModule
            active={active}
            unlocking={unlockingTarget}
            hovered={hovered}
            onSelect={handleSelect}
            onHover={handleHover}
            lang={lang}
          />

          <BattConnModule
            active={active}
            unlocking={unlockingTarget}
            hovered={hovered}
            onSelect={handleSelect}
            onHover={handleHover}
            lang={lang}
          />

          <IoPortsModule
            active={active}
            unlocking={unlockingTarget}
            hovered={hovered}
            onSelect={handleSelect}
            onHover={handleHover}
            lang={lang}
            isWinter={isWinter}
            onToggleTheme={handleToggleTheme}
          />

          {/* UNCLIPPED 3D ASTRO ROBOT WITH TOOLS, THROW/WALL-BOUNCE, FLAT SPLAT & PUSH-UP RECOVERY */}
          <AstroMascot
            active={active}
            pendingTarget={pendingTarget}
            onUnlockStarted={handleUnlockStarted}
            onPartPriedLoose={handlePartPriedLoose}
            onWallShake={handleWallShake}
            lang={lang}
            bootCycle={bootCycle}
            boardScale={scale}
            addFootprintRef={addFootprintRef}
            onBlowSnow={handleBlowSnow}
            clearedSnowRef={clearedSnowRef}
            fanSpeedRef={fanSpeedRef}
            isWinter={isWinter}
          />

          {/* BIOS POST Power-On Energy Sweep */}
          <AnimatePresence>
            {bootPhase === 'booting' && (
              <motion.div
                initial={{ opacity: 0.8 }}
                animate={{ opacity: 0 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.9, ease: 'easeOut' }}
                className="absolute inset-0 rounded-[18px] pointer-events-none z-50 overflow-hidden"
                style={{
                  background:
                    'radial-gradient(circle at 50% 50%, rgba(99, 240, 166, 0.18) 0%, rgba(5, 16, 10, 0.55) 72%)',
                }}
              >
                <motion.div
                  initial={{ x: '-115%' }}
                  animate={{ x: '130%' }}
                  transition={{ duration: 0.85, ease: 'easeInOut' }}
                  className="w-[340px] h-full skew-x-[-18deg]"
                  style={{
                    background:
                      'linear-gradient(90deg, transparent 0%, rgba(120, 255, 185, 0.34) 50%, transparent 100%)',
                  }}
                />
              </motion.div>
            )}
          </AnimatePresence>
        </motion.div>
      </motion.div>
      </div>

      {/* Portrait Mobile Quick-Access Hardware Dock (Strictly hidden on desktop & landscape!) */}
      {isMobilePortrait && !active && (
        <nav
          aria-label={lang === 'tr' ? 'Hızlı Donanım Menüsü' : 'Quick Hardware Dock'}
          className="relative z-40 w-full shrink-0 px-3 pt-2 bg-[#0a1712]/90 backdrop-blur-md border-t border-emerald-400/15"
          style={{ paddingBottom: 'max(12px, env(safe-area-inset-bottom))' }}
        >
          <div className="flex items-center justify-between gap-2 mb-2">
            <span className="text-[10.5px] font-mono-tech tracking-[0.06em] text-emerald-200/70">
              {lang === 'tr' ? 'Yatay çevir → Tam ekran anakart' : 'Rotate → Full-screen board'}
            </span>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => {
                  soundEngine.playDipSwitch();
                  handleToggleTheme();
                }}
                className={`px-2 py-0.5 rounded border text-[10.5px] font-mono-tech cursor-pointer ${
                  isWinter
                    ? 'bg-[#1a2930] border-sky-400/45 text-sky-200'
                    : 'bg-[#14231c] border-emerald-500/30 text-[#e6ece8]'
                }`}
              >
                {isWinter ? '❄ Yılbaşı' : 'Klasik'}
              </button>
              <button
                type="button"
                onClick={handleToggleLang}
                className="px-2 py-0.5 rounded bg-[#14231c] border border-emerald-500/30 text-[10.5px] font-mono-tech text-[#e6ece8] cursor-pointer"
              >
                {lang.toUpperCase()}
              </button>
              <button
                type="button"
                onClick={handleToggleSound}
                className={`px-2 py-0.5 rounded border text-[10.5px] font-mono-tech cursor-pointer ${
                  soundEnabled
                    ? 'bg-[#1f2e25] border-emerald-400/50 text-emerald-200'
                    : 'bg-[#181515] border-rose-500/35 text-rose-300'
                }`}
              >
                SFX
              </button>
            </div>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {(
              [
                ['cpu', lang === 'tr' ? 'Hakkımda' : 'About'],
                ['ram-1', lang === 'tr' ? 'Birikimim' : 'Skills'],
                ['ram-2', lang === 'tr' ? 'Hobilerim' : 'Hobbies'],
                ['ssd', lang === 'tr' ? 'Projelerim' : 'Projects'],
                ['bios', lang === 'tr' ? 'Deneyim' : 'Experience'],
                ['cmos', lang === 'tr' ? 'Sertifikalar' : 'Certs'],
                ['fan', lang === 'tr' ? 'Şu An' : 'Now'],
                ['battery', lang === 'tr' ? 'Durum' : 'Status'],
                ['io-anon', lang === 'tr' ? 'Not Bırak' : 'Note'],
                ['io-email', 'Mail'],
                ['io-github', 'GitHub'],
                ['io-linkedin', 'LinkedIn'],
                ['io-resume', 'Instagram'],
              ] as [ComponentId, string][]
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => handleSelect(id)}
                className={`px-2.5 py-1.5 rounded-md text-[11.5px] font-medium border transition-colors cursor-pointer ${
                  pendingTarget === id
                    ? 'bg-[#2a2417] border-[#c8a85b] text-[#f4dd99]'
                    : 'bg-[#122019] border-[#26382e] text-[#dce4df] active:border-[#c8a85b]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </nav>
      )}

      {/* Active Hardware Component Detail Sheet — RIGHT on Desktop, Centered Bottom Sheet on Mobile */}
      <ComponentModal
        active={active}
        onClose={handleClose}
        onSelectComponent={handleSelect}
        lang={lang}
        onToggleLang={handleToggleLang}
        soundEnabled={soundEnabled}
        onToggleSound={handleToggleSound}
        fanRpmMode={fanRpmMode}
        onChangeFanRpmMode={setFanRpmMode}
        boardWidth={BOARD_W * scale}
        boardHeight={BOARD_H * scale}
        isWinter={isWinter}
      />
    </div>
  );
}

export default App;
