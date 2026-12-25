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
import { soundEngine } from './utils/soundEngine';

const BOARD_W = 1344;
const BOARD_H = 756;

export function App() {
  const [active, setActive] = useState<ComponentId | null>(null);
  const [pendingTarget, setPendingTarget] = useState<ComponentId | null>(null);
  const [unlockingTarget, setUnlockingTarget] = useState<ComponentId | null>(null);
  const [unlockStage, setUnlockStage] = useState<number>(0);
  const [hovered, setHovered] = useState<ComponentId | null>(null);
  const [lang, setLang] = useState<Language>('tr');
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [fanRpmMode, setFanRpmMode] = useState<'idle' | 'boost' | 'turbo'>('idle');
  const [bootPhase, setBootPhase] = useState<'booting' | 'ready'>('booting');
  const [bootCycle, setBootCycle] = useState(0);
  const [isShaking, setIsShaking] = useState(false);
  const [scale, setScale] = useState(1);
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
  const data = PORTFOLIO_BY_LANG[lang];

  const mouseX = useMotionValue(0);
  const mouseY = useMotionValue(0);
  const smoothX = useSpring(mouseX, { stiffness: 120, damping: 24 });
  const smoothY = useSpring(mouseY, { stiffness: 120, damping: 24 });
  const rotateY = useTransform(smoothX, [-0.5, 0.5], [-1.5, 1.5]);
  const rotateX = useTransform(smoothY, [-0.5, 0.5], [1.5, -1.5]);

  useEffect(() => {
    const computeScale = () => {
      const padX = window.innerWidth < 768 ? 10 : 28;
      const padY = window.innerHeight < 640 ? 12 : 24;
      const availW = Math.max(320, window.innerWidth - padX * 2);
      const availH = Math.max(220, window.innerHeight - padY * 2);
      const nextScale = Math.min(availW / BOARD_W, availH / BOARD_H, 1.32);
      setScale(nextScale);
    };

    computeScale();
    window.addEventListener('resize', computeScale);
    return () => window.removeEventListener('resize', computeScale);
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => setBootPhase('ready'), 950);
    return () => window.clearTimeout(timer);
  }, [bootCycle]);

  useEffect(() => {
    soundEngine.enabled = soundEnabled;
  }, [soundEnabled]);

  const handleClose = useCallback(() => {
    setPendingTarget(null);
    setUnlockingTarget(null);
    setUnlockStage(0);
    setActive((prev) => {
      if (prev) soundEngine.playSnapBack(prev);
      return null;
    });
  }, []);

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
        setActive(null);
        setPendingTarget(null);
        setUnlockingTarget(null);
        setUnlockStage(0);
        return;
      }
      if (active !== null) {
        soundEngine.playSnapBack(active);
        soundEngine.playEject(id);
        setActive(id);
        return;
      }
      setUnlockingTarget(null);
      setUnlockStage(0);
      setPendingTarget(id);
    },
    [active]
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

  const handleToggleSound = useCallback(() => {
    setSoundEnabled((prev) => {
      const next = !prev;
      soundEngine.enabled = next;
      if (next) soundEngine.playDipSwitch();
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
    if (active) {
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
      className="relative w-screen h-screen overflow-hidden flex items-center justify-center select-none bg-[#090c0b]"
      style={{ perspective: '1800px' }}
    >
      {/* Discreet 3D Robot Studio Switcher */}
      <button
        type="button"
        onClick={openStudio}
        className="fixed top-3.5 right-4 z-50 px-3 py-1.5 rounded-md bg-[#141916]/90 border border-[#2a352f] text-[12px] text-[#cfd6d1] hover:border-[#c8a85b] hover:text-[#f0d58c] transition-colors cursor-pointer font-mono-tech"
      >
        3D Robot Atölyesi
      </button>
      {/* Clean Studio Workbench Ambient Lighting */}
      <div
        className="pointer-events-none fixed inset-0"
        style={{
          background:
            'radial-gradient(ellipse 70% 62% at 50% 48%, rgba(36, 122, 78, 0.15) 0%, rgba(5, 8, 7, 0.94) 76%)',
        }}
      />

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
            rotateX: active ? 0 : rotateX,
            rotateY: active ? 0 : rotateY,
          }}
          className="relative shrink-0 overflow-visible bg-transparent"
        >
          {/* Base Approved Semi-Realistic Green FR-4 Motherboard (Transparent PNG edges) */}
          <img
            src="/assets/motherboard-base.png?v=20261225d"
            alt="Interactive 2.5D Green FR-4 Motherboard"
            draggable={false}
            className="absolute inset-0 w-full h-full object-contain pointer-events-none select-none"
            style={{ filter: 'drop-shadow(0 30px 60px rgba(0, 0, 0, 0.92))' }}
          />

          {/* Clean Matching PCB Silkscreen Labels */}
          <PcbSilkscreenLabels lang={lang} />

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

      {/* Active Hardware Component Detail Sheet — ALWAYS on RIGHT & strictly <= Motherboard Height */}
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
      />
    </div>
  );
}

export default App;
