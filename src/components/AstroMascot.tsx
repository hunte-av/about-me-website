import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { motion, AnimatePresence } from 'motion/react';
import type { ComponentId, Language } from '../data/portfolioData';
import { soundEngine } from '../utils/soundEngine';
import { COMPONENT_SNOW_BOXES } from './WinterOverlay';
import {
  buildAstroRobot,
  createNeutralStudioEnvMap,
  createSoftShadowTexture,
} from './robotModel';

interface AstroMascotProps {
  active: ComponentId | null;
  pendingTarget: ComponentId | null;
  onUnlockStarted: (target: ComponentId, stage?: number) => void;
  onPartPriedLoose: (target: ComponentId) => void;
  onWallShake?: () => void;
  lang: Language;
  bootCycle: number;
  boardScale: number;
  addFootprintRef?: React.MutableRefObject<((x: number, y: number, yaw: number, isLeft: boolean) => void) | null>;
  onBlowSnow?: (target: ComponentId, dirX: number, dirY: number) => void;
  clearedSnowRef?: React.MutableRefObject<Set<ComponentId>>;
  fanSpeedRef?: React.MutableRefObject<number>;
  isWinter?: boolean;
}

const createBreathTexture = (): THREE.CanvasTexture => {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  const lobes = [
    { x: 64, y: 64, r: 44, a: 0.96 },
    { x: 46, y: 58, r: 30, a: 0.68 },
    { x: 82, y: 60, r: 28, a: 0.64 },
    { x: 62, y: 46, r: 26, a: 0.56 },
    { x: 66, y: 80, r: 24, a: 0.48 },
  ];
  for (const l of lobes) {
    const grad = ctx.createRadialGradient(l.x, l.y, 2, l.x, l.y, l.r);
    grad.addColorStop(0, `rgba(250, 254, 255, ${l.a})`);
    grad.addColorStop(0.45, `rgba(214, 238, 255, ${l.a * 0.55})`);
    grad.addColorStop(1, 'rgba(195, 230, 255, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(l.x, l.y, l.r, 0, Math.PI * 2);
    ctx.fill();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.needsUpdate = true;
  return tex;
};

type RobotPhase =
  | 'intro_fall'
  | 'splat_lying'
  | 'pushup_recover'
  | 'shake_off'
  | 'intro_stunned'
  | 'intro_wave'
  | 'roaming'
  | 'petted'
  | 'auto_wave'
  | 'auto_salute'
  | 'auto_hover'
  | 'auto_think'
  | 'auto_dance'
  | 'auto_clap'
  | 'auto_sleep'
  | 'auto_shy'
  | 'auto_grumpy'
  | 'grabbed'
  | 'thrown_air'
  | 'head_bonk_bounce'
  | 'fan_tornado'
  | 'slap_recoil'
  | 'knockback_slide'
  | 'run_to_part'
  | 'blow_snow'
  | 'ram_clip1'
  | 'ram_run_clip2'
  | 'ram_clip2_pull'
  | 'work_on_part'
  | 'pop_recoil';

type WorkStyle = 'ram_pull' | 'screw_unscrew' | 'cpu_lever' | 'ic_pull' | 'cmos_flick' | 'plug_push';

// Pure navigation waypoints decoupled from autonomous animations (route varies on every load!)
const ROAM_WAYPOINTS: { x: number; y: number }[] = [
  { x: 673, y: 388 },
  { x: 472, y: 260 },
  { x: 460, y: 480 },
  { x: 620, y: 600 },
  { x: 845, y: 535 },
  { x: 845, y: 290 },
  { x: 845, y: 165 },
  { x: 525, y: 340 },
  { x: 148, y: 185 },
  { x: 175, y: 395 },
];

// Exact center & radius of the spinning circular blower rotor on the 1344×756 board
// BlowerFanModule (162, 108) + rotor offset (41, 53) + half of 176px = (291, 249), radius 88px (+8px boot touch)
const FAN_ROTOR_CX = 291;
const FAN_ROTOR_CY = 249;
const FAN_ROTOR_R = 96;

const AUTO_ACTIONS: RobotPhase[] = [
  'auto_wave',
  'auto_salute',
  'auto_hover',
  'auto_think',
  'auto_dance',
  'auto_clap',
];

// Pixel-exact physical work positions so robot's hands/tools ACTUALLY touch each component!
const PRY_CONFIG: Record<
  ComponentId,
  { x: number; y: number; faceYaw: number; style: WorkStyle; duration: number }
> = {
  // CPU: Stands right next to the RIGHT silver retention lever (x: 794, y: 506), facing left toward lever!
  cpu: { x: 816, y: 506, faceYaw: -1.15, style: 'cpu_lever', duration: 0.92 },
  // RAM-1: Step 1 starts at LEFT stainless-steel latch (x: 874, y: 274), then dashes to RIGHT latch (x: 1222, y: 274)!
  'ram-1': { x: 874, y: 274, faceYaw: 1.2, style: 'ram_pull', duration: 0.95 },
  // RAM-2: Step 1 starts at LEFT stainless-steel latch (x: 874, y: 488), then dashes to RIGHT latch (x: 1222, y: 488)!
  'ram-2': { x: 874, y: 488, faceYaw: 1.2, style: 'ram_pull', duration: 0.95 },
  // SSD: Stands right beside the silver standoff screw (cx: 1222, cy: 648), vertical screwdriver tip directly inside screw slot!
  ssd: { x: 1192, y: 646, faceYaw: 0.58, style: 'screw_unscrew', duration: 1.15 },
  // BIOS: Stands right beside BIOS QFP-64 chip with vertical 3D IC Puller!
  bios: { x: 396, y: 598, faceYaw: -1.15, style: 'ic_pull', duration: 0.95 },
  // CMOS: Stands right against the metal side retention clip of CR2032!
  cmos: { x: 604, y: 652, faceYaw: -1.15, style: 'cmos_flick', duration: 0.85 },
  // Fan: Stands at the right-bottom fan screw with vertical 3D screwdriver!
  fan: { x: 434, y: 354, faceYaw: -0.65, style: 'screw_unscrew', duration: 1.05 },
  // Power & I/O: Presses connector directly into socket (visual foot = portCenterY + 28)
  battery: { x: 670, y: 686, faceYaw: 1.0, style: 'plug_push', duration: 0.65 },
  'io-email': { x: 128, y: 316, faceYaw: -1.15, style: 'plug_push', duration: 0.48 },
  'io-github': { x: 128, y: 402, faceYaw: -1.15, style: 'plug_push', duration: 0.48 },
  'io-linkedin': { x: 128, y: 490, faceYaw: -1.15, style: 'plug_push', duration: 0.48 },
  'io-resume': { x: 128, y: 596, faceYaw: -1.15, style: 'plug_push', duration: 0.48 },
  'io-instagram': { x: 128, y: 596, faceYaw: -1.15, style: 'plug_push', duration: 0.48 },
  'io-anon': { x: 128, y: 221, faceYaw: -1.15, style: 'plug_push', duration: 0.48 },
};

export const AstroMascot: React.FC<AstroMascotProps> = ({
  active,
  pendingTarget,
  onUnlockStarted,
  onPartPriedLoose,
  onWallShake,
  lang,
  bootCycle,
  boardScale,
  addFootprintRef,
  onBlowSnow,
  clearedSnowRef,
  fanSpeedRef,
  isWinter = true,
}) => {
  const wrapperRef = useRef<HTMLDivElement>(null);
  const mountRef = useRef<HTMLDivElement>(null);
  const activeRef = useRef<ComponentId | null>(active);
  const onUnlockRef = useRef(onUnlockStarted);
  const onPriedRef = useRef(onPartPriedLoose);
  const onWallShakeRef = useRef(onWallShake);
  const scaleRef = useRef(boardScale);
  const langRef = useRef(lang);
  const footprintRef = useRef(addFootprintRef);
  const onBlowSnowRef = useRef(onBlowSnow);
  const clearedRef = useRef(clearedSnowRef);
  const fanSpeedOutRef = useRef(fanSpeedRef);
  const isWinterRef = useRef(isWinter);
  const setHolidayHatRef = useRef<((v: boolean) => void) | null>(null);
  useEffect(() => {
    footprintRef.current = addFootprintRef;
  }, [addFootprintRef]);
  useEffect(() => {
    onBlowSnowRef.current = onBlowSnow;
  }, [onBlowSnow]);
  useEffect(() => {
    clearedRef.current = clearedSnowRef;
  }, [clearedSnowRef]);
  useEffect(() => {
    fanSpeedOutRef.current = fanSpeedRef;
  }, [fanSpeedRef]);
  useEffect(() => {
    isWinterRef.current = isWinter;
    setHolidayHatRef.current?.(isWinter);
  }, [isWinter]);

  // Petting gesture tracker (hovering back-and-forth over robot's head without pressing mouse!)
  const petTrackerRef = useRef({
    lastX: 0,
    lastDir: 0,
    reversals: 0,
    travel: 0,
    lastMoveAt: 0,
    lastPurrAt: 0,
  });

  const interactionRef = useRef<{
    startGrabAt: (boardX: number, boardY: number) => void;
    moveGrabTo: (boardX: number, boardY: number, vxBoard: number) => void;
    endGrab: (vxBoard: number, vyBoard: number) => void;
    slap: (hitRatio: number) => void;
    pet: () => void;
    startTask: (target: ComponentId) => void;
  } | null>(null);

  const [bubbleText, setBubbleText] = useState<string | null>(null);
  const [isSleeping, setIsSleeping] = useState(false);

  useEffect(() => {
    activeRef.current = active;
  }, [active]);
  useEffect(() => {
    onUnlockRef.current = onUnlockStarted;
  }, [onUnlockStarted]);
  useEffect(() => {
    onPriedRef.current = onPartPriedLoose;
  }, [onPartPriedLoose]);
  useEffect(() => {
    onWallShakeRef.current = onWallShake;
  }, [onWallShake]);
  useEffect(() => {
    scaleRef.current = boardScale;
  }, [boardScale]);
  useEffect(() => {
    langRef.current = lang;
  }, [lang]);

  useEffect(() => {
    if (pendingTarget) {
      interactionRef.current?.startTask(pendingTarget);
    }
  }, [pendingTarget]);

  const isModalOpen = active !== null;

  useEffect(() => {
    const container = mountRef.current;
    const wrapper = wrapperRef.current;
    if (!container || !wrapper) return;

    const width = 300;
    const height = 340;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(36, width / height, 0.1, 100);
    camera.position.set(0, 2.25, 9.6);
    camera.lookAt(0, 1.35, 0);

    const renderer = new THREE.WebGLRenderer({
      alpha: true,
      antialias: true,
      powerPreference: 'high-performance',
    });
    renderer.setSize(width, height);
    renderer.setPixelRatio(
      window.innerWidth < 768
        ? Math.min(window.devicePixelRatio || 1, 2)
        : Math.min(Math.max(window.devicePixelRatio || 2, 2) * 1.5, 3)
    );
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const envTex = createNeutralStudioEnvMap(renderer);
    scene.environment = envTex;

    const hemi = new THREE.HemisphereLight(0xffffff, 0xcbd5e1, 1.15);
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(0xffffff, 1.75);
    keyLight.position.set(3.2, 6.4, 5.2);
    scene.add(keyLight);

    const fillLight = new THREE.DirectionalLight(0xe0f2fe, 0.65);
    fillLight.position.set(-3.5, 2.5, 4.0);
    scene.add(fillLight);

    const robotRig = buildAstroRobot(renderer, 'falling');
    const {
      root,
      bodyGroup,
      headPivot,
      antennaPivot,
      leftArm,
      rightArm,
      leftElbow,
      rightElbow,
      leftLeg,
      rightLeg,
      screwdriver,
      sdSpin,
      icPuller,
      setMood,
      materials: { matGlow },
    } = robotRig;
    scene.add(root);
    setHolidayHatRef.current = robotRig.setHolidayHat;
    robotRig.setHolidayHat(isWinterRef.current);

    const shadowTex = createSoftShadowTexture();
    const shadowMat = new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      opacity: 0.85,
      depthWrite: false,
    });
    const contactShadow = new THREE.Mesh(new THREE.PlaneGeometry(1.75, 1.35), shadowMat);
    contactShadow.rotation.x = -Math.PI / 2;
    contactShadow.position.set(0.05, 0.01, -0.04);
    scene.add(contactShadow);

    const ringMat = new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const shockRing = new THREE.Mesh(new THREE.RingGeometry(0.42, 0.54, 48), ringMat);
    shockRing.rotation.x = -Math.PI / 2;
    shockRing.position.y = 0.03;
    scene.add(shockRing);

    const sparks: { mesh: THREE.Mesh; vx: number; vy: number; vz: number }[] = [];

    // 3D Cold Breath Vapor Puff Pool (15 sprites — disposed cleanly on unmount)
    const breathTex = createBreathTexture();
    const breathPool: {
      sprite: THREE.Sprite;
      mat: THREE.SpriteMaterial;
      age: number;
      life: number;
      active: boolean;
      vx: number;
      vy: number;
      vz: number;
    }[] = Array.from({ length: 15 }, () => {
      const mat = new THREE.SpriteMaterial({
        map: breathTex,
        transparent: true,
        opacity: 0,
        depthWrite: false,
      });
      const sprite = new THREE.Sprite(mat);
      sprite.visible = false;
      scene.add(sprite);
      return { sprite, mat, age: 0, life: 1.7, active: false, vx: 0, vy: 0.58, vz: 0 };
    });
    const breathOrigin = new THREE.Vector3();
    let breathCursor = 0;
    let nextBreathAt = 1.9 + Math.random() * 0.7;
    const sparkGeo = new THREE.SphereGeometry(0.055, 14, 14);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + 0.35;
      const sm = new THREE.Mesh(sparkGeo, matGlow);
      sm.visible = false;
      scene.add(sm);
      sparks.push({
        mesh: sm,
        vx: Math.cos(a) * 2.2,
        vy: 1.8 + (i % 2) * 0.65,
        vz: Math.sin(a) * 1.8,
      });
    }

    // === STATE MACHINE ===
    let phase: RobotPhase = 'intro_fall';
    let phaseTime = 0;
    let totalTime = 0;
    let prevNow = performance.now();
    let rafId = 0;

    let posX = ROAM_WAYPOINTS[0].x;
    let posY = ROAM_WAYPOINTS[0].y;
    let liftY = 0;
    let velX = 0;
    let velYBoard = 0;
    let velZ = 0;
    let skidVelX = 0;
    let skidVelY = 0;

    let isIntroSequence = true;
    let lieFaceDown = false;
    let petExpireAt = 0;
    let landPitch = 0;
    let landYaw = 0;
    let landRoll = 0;
    let hasBouncedHoriz = false;
    let isGentleDrop = false;
    let fromHeadBonk = false;
    let lastGrabTy = 0;
    let dropStartSwing = 0;
    let bonkDirX = 1;
    let bonkSlideX = 0;
    let bonkSlideY = 0;
    let ramClip1Done = false;
    let ramClip2Done = false;
    let grabInertia = 0;

    let wpIndex = 1 + Math.floor(Math.random() * (ROAM_WAYPOINTS.length - 1));
    let landmarkYaw = 0;
    let awakeTime = 0;
    let walkedDist = 0;
    let nextAutoAt = 16.0 + Math.random() * 14.0;
    let lastAutoPhase: RobotPhase | null = null;
    let pauseTimer = 0.4;
    let facingYaw = 0;
    let walkCycle = 0;
    let lastStepHalf = 0;
    let fanLift = 0;
    let tornadoAngle = 0;
    let fanTornadoCooldownUntil = -999;
    let nextBlink = 4.0;
    let bubbleTimer: number | null = null;
    let lastFanTalkAt = -999;
    let lastPetTalkAt = -999;
    let lastSlapTalkAt = -999;
    let nextAmbientTalkAt = 9.0 + Math.random() * 8.0;

    // 7-hit combo with STRICT 5-SECOND COOLDOWN!
    let hitTimestamps: number[] = [];
    let lastKnockbackAt = -99999;
    let slapRatio = 0;
    let knockStartX = 0;
    let knockTargetX = 0;
    let knockStartY = 0;
    let knockTargetY = 0;

    let taskTarget: ComponentId | null = null;
    let unlockNotified = false;
    let partPriedNotified = false;
    let blowTriggered = false;
    let blowBurstTimer = 0;

    const pickLine = <T,>(lines: readonly T[]): T =>
      lines[Math.floor(Math.random() * lines.length)];

    const showBubble = (trText: string, enText: string, ms = 2400, force = false) => {
      if (!force && bubbleTimer !== null) return;
      if (bubbleTimer !== null) {
        window.clearTimeout(bubbleTimer);
        bubbleTimer = null;
      }
      nextAmbientTalkAt = Math.max(nextAmbientTalkAt, totalTime + 12 + Math.random() * 8);
      setBubbleText(langRef.current === 'tr' ? trText : enText);
      bubbleTimer = window.setTimeout(() => {
        setBubbleText(null);
        bubbleTimer = null;
      }, ms);
    };

    // 3D camera projection puts the robot's visual boots ~28px ABOVE posY on the board
    const isVisualFootOnSpinningFan = (x: number, y: number, extraR = 0) =>
      isWinterRef.current &&
      activeRef.current !== 'fan' &&
      (fanSpeedOutRef.current?.current ?? 1) >= 0.55 &&
      Math.hypot(x - FAN_ROTOR_CX, y - 28 - FAN_ROTOR_CY) <= FAN_ROTOR_R + extraR;

    const enterFanTornado = (startX: number, startY: number) => {
      tornadoAngle = Math.atan2(startY - 28 - FAN_ROTOR_CY, startX - FAN_ROTOR_CX);
      velX = 0;
      velYBoard = 0;
      velZ = 0;
      isGentleDrop = false;
      fromHeadBonk = false;
      fanLift = 0;
      pauseTimer = 0;
      setIsSleeping(false);
      const line = pickLine([
        ['Aaa, kar fırtınası!', 'Whoa, snow tornado!'],
        ['Beni döndürüyor!', 'Spinning out!'],
        ['Şapkam uçacak!', 'Hold my Santa hat!'],
      ] as const);
      showBubble(line[0], line[1], 1900, true);
      soundEngine.playTornadoWhoosh();
      setPhase('fan_tornado');
    };

    const shortestAngleDelta = (from: number, to: number) => {
      let diff = ((to - from + Math.PI) % (Math.PI * 2)) - Math.PI;
      if (diff < -Math.PI) diff += Math.PI * 2;
      return diff;
    };

    const setPhase = (next: RobotPhase) => {
      phase = next;
      phaseTime = 0;
      setIsSleeping(next === 'auto_sleep');
      leftElbow.rotation.set(0, 0, 0);
      rightElbow.rotation.set(0, 0, 0);
      leftArm.position.set(-0.465, 0.875, 0);
      rightArm.position.set(0.465, 0.875, 0);
      if (next !== 'work_on_part') {
        screwdriver.visible = false;
        icPuller.visible = false;
      }
      if (next !== 'splat_lying' && next !== 'pushup_recover' && next !== 'knockback_slide' && next !== 'head_bonk_bounce') {
        bodyGroup.position.set(0, 0, 0);
      }
      if (next !== 'roaming' && next !== 'run_to_part') {
        fanLift = 0;
      }
      if (next === 'blow_snow') {
        blowTriggered = false;
        blowBurstTimer = 0;
      }
    };

    const triggerSparks = () => {
      sparks.forEach((s) => {
        s.mesh.visible = true;
        s.mesh.position.set(0, 0.18, 0);
        s.mesh.scale.setScalar(1);
      });
    };

    const updateWrapperTransform = (cx: number, cy: number) => {
      const clampedX = Math.max(54, Math.min(1290, cx));
      const clampedY = Math.max(85, Math.min(698, cy));
      posX = clampedX;
      posY = clampedY;
      const depthScale = 0.82 + ((clampedY - 85) / (698 - 85)) * 0.34;
      wrapper.style.transform = `translate3d(${clampedX - width / 2}px, ${clampedY - 266}px, 0) scale(${depthScale.toFixed(3)})`;
    };
    updateWrapperTransform(posX, posY);

    const updateGrabWrapperTransform = (ankleX: number, ankleY: number) => {
      const ax = Math.max(46, Math.min(1298, ankleX));
      const ay = Math.max(36, Math.min(706, ankleY));
      posX = Math.max(54, Math.min(1290, ax));
      posY = Math.max(85, Math.min(698, ay + 132));
      const depthScale = 0.82 + ((posY - 85) / (698 - 85)) * 0.34;
      const tx = ax - 150 + 8 * depthScale;
      const ty = ay - 170 + 40 * depthScale;
      lastGrabTy = ty;
      wrapper.style.transform = `translate3d(${tx.toFixed(1)}px, ${ty.toFixed(1)}px, 0) scale(${depthScale.toFixed(3)})`;
    };

    const wakeFromSleep = (sayLine = true) => {
      if (phase !== 'auto_sleep') return false;
      awakeTime = 0;
      walkedDist = 0;
      nextAutoAt = totalTime + 18 + Math.random() * 12;
      nextAmbientTalkAt = totalTime + 14 + Math.random() * 8;
      if (sayLine) {
        const line = pickLine([
          ['Ha? Uyuyakalmışım...', 'Huh? I dozed off...'],
          ['Günaydın, buradayım.', 'Morning, I’m up.'],
          ['Tamam tamam, kalktım.', 'Alright, I’m awake.'],
        ] as const);
        showBubble(line[0], line[1], 2200, true);
      }
      return true;
    };

    interactionRef.current = {
      startGrabAt: (boardX: number, boardY: number) => {
        const woke = wakeFromSleep(true);
        taskTarget = null;
        isIntroSequence = false;
        isGentleDrop = false;
        fromHeadBonk = false;
        setPhase('grabbed');
        liftY = 2.08;
        velX = 0;
        velYBoard = 0;
        velZ = 0;
        grabInertia = 0;
        hasBouncedHoriz = false;
        updateGrabWrapperTransform(boardX, boardY);
        soundEngine.playHoverTick();
        if (!woke && Math.random() < 0.55) {
          const line = pickLine([
            ['Bir dakika, başım dönüyor.', 'Hold on, I’m getting dizzy.'],
            ['Ayaktan tutmasan iyiydi.', 'Not the ankle please.'],
            ['Yavaş indir bari.', 'Easy on the way down.'],
          ] as const);
          showBubble(line[0], line[1], 2100);
        }
      },
      moveGrabTo: (boardX: number, boardY: number, vxBoard: number) => {
        if (phase !== 'grabbed') return;
        grabInertia = grabInertia * 0.45 + vxBoard * 0.55;
        updateGrabWrapperTransform(boardX, boardY);
      },
      endGrab: (vxBoard: number, vyBoard: number) => {
        if (phase !== 'grabbed') return;
        hasBouncedHoriz = false;
        updateWrapperTransform(posX, posY);
        // Compute exact screen-matched liftY so release NEVER teleports upward!
        const depthScale = 0.82 + ((posY - 85) / (698 - 85)) * 0.34;
        const normalTy = posY - 266;
        const pxPerUnit = 54.5 * depthScale;
        liftY = Math.max(0.28, 2.08 - (lastGrabTy - normalTy) / pxPerUnit);
        const rawSpeed = Math.hypot(vxBoard, vyBoard);
        if (rawSpeed < 130) {
          isGentleDrop = true;
          dropStartSwing = Math.max(-0.52, Math.min(0.52, -grabInertia * 0.00045));
          velX = Math.max(-110, Math.min(110, vxBoard * 0.38 + grabInertia * 0.1));
          velYBoard = Math.max(-60, Math.min(60, vyBoard * 0.28));
          velZ = 0;
        } else {
          isGentleDrop = false;
          const absVx = Math.abs(vxBoard);
          const smoothVx = Math.sign(vxBoard) * 1380 * (1 - Math.exp(-absVx / 980));
          const maxVy = 1800;
          const clampedVy = Math.max(-maxVy, Math.min(maxVy, vyBoard));
          velX = smoothVx;
          velYBoard = clampedVy;
          const effSpeed = Math.hypot(velX, velYBoard);
          velZ = Math.min(5.2, 0.9 + effSpeed / 360);
        }
        lieFaceDown = false;
        setPhase('thrown_air');
      },
      slap: (hitRatio: number) => {
        if (
          phase === 'grabbed' ||
          phase === 'thrown_air' ||
          phase === 'head_bonk_bounce' ||
          phase === 'fan_tornado' ||
          phase === 'knockback_slide' ||
          phase === 'splat_lying' ||
          phase === 'pushup_recover' ||
          phase === 'shake_off' ||
          phase === 'run_to_part' ||
          phase === 'ram_clip1' ||
          phase === 'ram_run_clip2' ||
          phase === 'ram_clip2_pull' ||
          phase === 'work_on_part'
        )
          return;
        const wokeFromSlap = wakeFromSleep(false);
        if (wokeFromSlap) {
          const line = pickLine([
            ['Ha? Uyuyakalmışım...', 'Huh? I dozed off...'],
            ['Ne oluyor ya, uyuyordum!', 'Hey, I was sleeping!'],
          ] as const);
          showBubble(line[0], line[1], 2200, true);
          lastSlapTalkAt = totalTime;
        }
        const nowMs = performance.now();
        hitTimestamps = hitTimestamps.filter((ts) => nowMs - ts <= 2000);
        hitTimestamps.push(nowMs);
        slapRatio = Math.max(-1, Math.min(1, hitRatio));

        const cooldownReady = nowMs - lastKnockbackAt >= 5000;

        // 7+ HITS IN 2 SECONDS (WITH 5s COOLDOWN) -> REALISTIC BACKWARD STUMBLE (no crazy sideways fling!)
        if (hitTimestamps.length >= 7 && cooldownReady) {
          hitTimestamps = [];
          lastKnockbackAt = nowMs;
          isIntroSequence = false;
          fromHeadBonk = false;
          lieFaceDown = false;
          knockStartX = posX;
          knockStartY = posY;
          const pushDx = -slapRatio * 48;
          const pushDy = -38;
          knockTargetX = Math.max(85, Math.min(1255, posX + pushDx));
          knockTargetY = Math.max(95, Math.min(665, posY + pushDy));
          soundEngine.playRobotKnockback();
          triggerSparks();
          showBubble('Yavaş ol!', 'Easy there!', 1900, true);
          setPhase('knockback_slide');
        } else {
          soundEngine.playRobotSlap(hitTimestamps.length);
          triggerSparks();
          if (!wokeFromSlap && bubbleTimer === null && totalTime - lastSlapTalkAt > 2.6) {
            lastSlapTalkAt = totalTime;
            if (hitTimestamps.length >= 6) {
              const line = pickLine([
                ['Son uyarım!', 'Last warning!'],
                ['Bak düşeceğim!', 'I’m gonna fall!'],
              ] as const);
              showBubble(line[0], line[1], 1800);
            } else if (hitTimestamps.length >= 3) {
              const line = pickLine([
                ['Dur artık!', 'Hey, stop!'],
                ['Kaskım çizilecek!', 'You’ll scratch my visor!'],
                ['Ciddi misin?', 'Seriously?'],
              ] as const);
              showBubble(line[0], line[1], 1800);
            } else {
              const line = pickLine([
                ['Hey!', 'Hey!'],
                ['Vurma ya!', 'Watch it!'],
                ['Ne oldu şimdi?', 'What was that for?'],
              ] as const);
              showBubble(line[0], line[1], 1800);
            }
          }
          updateWrapperTransform(posX - slapRatio * 10, posY - 5);
          setPhase('slap_recoil');
        }
      },
      pet: () => {
        if (
          phase === 'grabbed' ||
          phase === 'thrown_air' ||
          phase === 'head_bonk_bounce' ||
          phase === 'fan_tornado' ||
          phase === 'knockback_slide' ||
          phase === 'splat_lying' ||
          phase === 'pushup_recover' ||
          phase === 'shake_off' ||
          phase === 'run_to_part' ||
          phase === 'ram_clip1' ||
          phase === 'ram_run_clip2' ||
          phase === 'ram_clip2_pull' ||
          phase === 'work_on_part'
        )
          return;
        const wokeFromPet = wakeFromSleep(true);
        petExpireAt = totalTime + 2.8;
        if (phase !== 'petted') {
          setPhase('petted');
          if (!wokeFromPet && totalTime - lastPetTalkAt > 8) {
            lastPetTalkAt = totalTime;
            const line = pickLine([
              ['Gıdıklandım!', 'That tickles!'],
              ['Kaskım parladı!', 'Helmet’s all shiny!'],
              ['Teşekkürler!', 'Thanks!'],
            ] as const);
            showBubble(line[0], line[1], 2200);
          }
        }
      },
      startTask: (target: ComponentId) => {
        wakeFromSleep(true);
        taskTarget = target;
        unlockNotified = false;
        partPriedNotified = false;
        ramClip1Done = false;
        ramClip2Done = false;
        isIntroSequence = false;
        if (target === 'io-email') showBubble('Posta portuna bakayım.', 'Checking the mail port.', 2000, true);
        else if (target === 'io-github') showBubble('GitHub’ı açıyorum.', 'Opening GitHub.', 2000, true);
        else if (target === 'io-linkedin') showBubble('LinkedIn’e geçelim.', 'Heading to LinkedIn.', 2000, true);
        else if (target === 'io-resume' || target === 'io-instagram') showBubble('Instagram’ı açayım.', 'Opening Instagram.', 2000, true);
        else if (target === 'io-anon') showBubble('Mesaj kutusunu açayım.', 'Opening the note box.', 2000, true);
        else if (Math.random() < 0.6) {
          if (target === 'cpu') showBubble('Hemen kilidi açayım.', 'Unlocking the socket.', 2000, true);
          else if (target === 'ram-1' || target === 'ram-2') showBubble('Mandalları açıyorum.', 'Opening the latches.', 2000, true);
          else if (target === 'ssd') showBubble('Vidasını sökeyim.', 'Unscrewing the drive.', 2000, true);
          else if (target === 'fan') showBubble('Fanı çıkarıyorum.', 'Pulling the fan.', 2000, true);
          else if (target === 'bios' || target === 'cmos' || target === 'battery') {
            showBubble('Bakalım altında ne var.', 'Let’s check underneath.', 2000, true);
          }
        }
        setPhase('run_to_part');
      },
    };

    const animate = (now: number) => {
      rafId = requestAnimationFrame(animate);
      const dt = Math.min(0.045, (now - prevNow) / 1000);
      prevNow = now;
      totalTime += dt;
      phaseTime += dt;

      sparks.forEach((s) => {
        if (!s.mesh.visible) return;
        s.mesh.position.x += s.vx * dt * 0.7;
        s.mesh.position.y = Math.max(0.04, s.mesh.position.y + (s.vy - phaseTime * 7) * dt * 0.55);
        s.mesh.position.z += s.vz * dt * 0.7;
        const sc = Math.max(0.01, s.mesh.scale.x - dt * 1.9);
        s.mesh.scale.setScalar(sc);
        if (sc <= 0.02) s.mesh.visible = false;
      });

      switch (phase) {
        /* 1. INITIAL SKY DROP ONTO CPU */
        case 'intro_fall': {
          const p = Math.min(1, phaseTime / 0.62);
          liftY = 4.6 * (1 - p * p);
          root.position.y = liftY;
          bodyGroup.scale.set(0.94, 1.08, 0.94);
          bodyGroup.rotation.set(0.32 * p, 0, Math.sin(totalTime * 11) * 0.07);
          headPivot.rotation.set(-0.2, 0, 0);
          leftArm.rotation.set(-0.25, 0, -2.3 + Math.sin(totalTime * 14) * 0.2);
          rightArm.rotation.set(-0.25, 0, 2.3 - Math.sin(totalTime * 14) * 0.2);
          leftLeg.rotation.set(Math.sin(totalTime * 14) * 0.35, 0, 0);
          rightLeg.rotation.set(-Math.sin(totalTime * 14) * 0.35, 0, 0);
          contactShadow.scale.set(0.4 + 0.6 * p, 0.4 + 0.6 * p, 1);
          shadowMat.opacity = 0.14 + 0.68 * p;
          setMood('falling');
          if (p >= 1) {
            soundEngine.playRobotCrash();
            triggerSparks();
            lieFaceDown = false;
            skidVelX = 0;
            skidVelY = 0;
            landPitch = bodyGroup.rotation.x;
            landYaw = bodyGroup.rotation.y;
            landRoll = bodyGroup.rotation.z;
            setPhase('splat_lying');
          }
          break;
        }

        /* 2. REALISTIC SEAMLESS FLAT-OUT SPLAT (Zero Snap, Weighty Damped Thud + Residual Skid!) */
        case 'splat_lying': {
          const dur = 1.05;
          const p = Math.min(1, phaseTime / dur);
          const sign = lieFaceDown ? 1 : -1;

          // Apply smoothly decaying ground friction skid after a fast throw
          if (Math.hypot(skidVelX, skidVelY) > 6) {
            updateWrapperTransform(posX + skidVelX * dt, posY + skidVelY * dt);
            skidVelX *= Math.pow(0.04, dt);
            skidVelY *= Math.pow(0.04, dt);
          }

          // Smoothly blend from exact touchdown orientation into flat grounded back-lying pose (helmet & backpack flush!)
          const settle = Math.min(1, p / 0.16);
          const settleEase = 1 - Math.pow(1 - settle, 3);
          const targetPitch = fromHeadBonk ? -1.48 : -1.46;
          const targetYaw = fromHeadBonk ? 0 : landYaw * 0.35;
          const targetRoll = fromHeadBonk ? Math.PI : 0.06 * sign;

          const thudHop =
            !fromHeadBonk && p > 0.04 && p < 0.22
              ? Math.sin(((p - 0.04) / 0.18) * Math.PI) * 0.075
              : 0;
          const impactSquash = !fromHeadBonk && p < 0.15 ? Math.sin((p / 0.15) * Math.PI) : 0;

          root.position.y = 0.42 + thudHop;
          bodyGroup.position.z = fromHeadBonk ? -0.36 : 0.56 * settleEase;
          bodyGroup.scale.set(
            1 + 0.16 * impactSquash,
            1 - 0.16 * impactSquash,
            1 + 0.12 * impactSquash
          );
          bodyGroup.rotation.set(
            landPitch + (targetPitch - landPitch) * settleEase,
            landYaw + (targetYaw - landYaw) * settleEase,
            landRoll + (targetRoll - landRoll) * settleEase
          );
          const damp = Math.exp(-phaseTime * 4.5);
          headPivot.rotation.set(
            0.14 * settleEase,
            Math.sin(phaseTime * 16) * 0.12 * damp,
            0.1 * settleEase
          );
          antennaPivot.rotation.z = Math.sin(phaseTime * 22) * 0.48 * damp;
          leftArm.rotation.set(1.02 * settleEase, 0, -0.78);
          rightArm.rotation.set(1.02 * settleEase, 0, 0.78);
          leftLeg.rotation.set(0.82 * settleEase, 0, -0.14);
          rightLeg.rotation.set(0.78 * settleEase, 0, 0.14);

          contactShadow.scale.set(1.32, 1.92, 1);
          shadowMat.opacity = 0.84;
          shockRing.scale.setScalar(0.6 + Math.min(1, p * 2.5) * 2.3);
          ringMat.opacity = Math.max(0, (1 - p * 2.5) * 0.78);
          setMood(p < 0.35 ? 'crashed' : 'shaking');

          if (p >= 1) {
            ringMat.opacity = 0;
            setPhase('pushup_recover');
          }
          break;
        }

        /* 3. BIOMECHANICAL TWO-STAGE SIT-UP -> FORWARD CROUCH ROCK -> STAND */
        case 'pushup_recover': {
          const dur = 0.95;
          const p = Math.min(1, phaseTime / dur);
          bodyGroup.scale.set(1, 1, 1);

          if (fromHeadBonk) {
            // Smooth pure single-axis pitch straight up from head-bonk back-lying pose
            // R_x(-pi) * R_z(pi) === R_y(pi) (upright facing away, zero twist/snap!)
            const ease = p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;
            root.position.y = 0.42 * (1 - ease);
            bodyGroup.position.z = -0.36 * (1 - ease);
            bodyGroup.rotation.set(-1.48 + (-Math.PI + 1.48) * ease, 0, Math.PI);
            headPivot.rotation.set(0.14 * (1 - ease), 0, 0);
            leftArm.rotation.set(0.8 * (1 - ease), 0, -0.8 * (1 - ease) - 0.28 * ease);
            rightArm.rotation.set(0.8 * (1 - ease), 0, 0.8 * (1 - ease) + 0.28 * ease);
            leftLeg.rotation.set(0.35 * (1 - ease), 0, -0.1 * (1 - ease));
            rightLeg.rotation.set(0.3 * (1 - ease), 0, 0.1 * (1 - ease));
            contactShadow.scale.set(1.28 - 0.28 * ease, 1.82 - 0.82 * ease, 1);
            shadowMat.opacity = 0.8;
            setMood('strain');
            if (p >= 1) {
              fromHeadBonk = false;
              bodyGroup.position.z = 0;
              facingYaw = Math.PI;
              setPhase('shake_off');
            }
            break;
          }

          if (p < 0.45) {
            const u = p / 0.45;
            const ease = u < 0.5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2;
            root.position.y = 0.42 + (0.15 - 0.42) * ease;
            bodyGroup.position.z = 0.56 + (0.26 - 0.56) * ease;
            bodyGroup.rotation.set(-1.46 + (-0.55 + 1.46) * ease, 0, 0);
            headPivot.rotation.set(0.32 * ease + 0.14 * (1 - ease), 0, 0);
            leftArm.rotation.set(1.02 + (0.88 - 1.02) * ease, 0, -0.78 + 0.33 * ease);
            rightArm.rotation.set(1.02 + (0.88 - 1.02) * ease, 0, 0.78 - 0.33 * ease);
            leftLeg.rotation.set(0.82 + (0.52 - 0.82) * ease, 0, -0.12);
            rightLeg.rotation.set(0.78 + (0.5 - 0.78) * ease, 0, 0.12);
            contactShadow.scale.set(1.3 - 0.15 * ease, 1.85 - 0.35 * ease, 1);
          } else {
            const u = (p - 0.45) / 0.55;
            if (u < 0.5) {
              const c = u / 0.5;
              const ce = c < 0.5 ? 2 * c * c : 1 - Math.pow(-2 * c + 2, 2) / 2;
              root.position.y = 0.15 * (1 - ce);
              bodyGroup.position.z = 0.26 * (1 - ce);
              bodyGroup.rotation.set(-0.55 + (0.3 + 0.55) * ce, 0, 0);
              headPivot.rotation.set(0.32 * (1 - ce) - 0.14 * ce, 0, 0);
              leftArm.rotation.set(0.88 + (-0.75 - 0.88) * ce, 0, -0.45 + 0.1 * ce);
              rightArm.rotation.set(0.88 + (-0.75 - 0.88) * ce, 0, 0.45 - 0.1 * ce);
              leftLeg.rotation.set(0.52 + (-0.34 - 0.52) * ce, 0, -0.1 * (1 - ce));
              rightLeg.rotation.set(0.5 + (-0.34 - 0.5) * ce, 0, 0.1 * (1 - ce));
            } else {
              const st = (u - 0.5) / 0.5;
              const se = st * st * (3 - 2 * st);
              root.position.y = 0;
              bodyGroup.position.z = 0;
              bodyGroup.rotation.set(0.3 * (1 - se), 0, 0);
              headPivot.rotation.set(-0.14 * (1 - se), 0, 0);
              leftArm.rotation.set(-0.75 * (1 - se), 0, -0.35 + 0.09 * se);
              rightArm.rotation.set(-0.75 * (1 - se), 0, 0.35 - 0.09 * se);
              leftLeg.rotation.set(-0.34 * (1 - se), 0, 0);
              rightLeg.rotation.set(-0.34 * (1 - se), 0, 0);
            }
            contactShadow.scale.set(1.15 - 0.15 * u, 1.5 - 0.5 * u, 1);
          }

          shadowMat.opacity = 0.8;
          setMood('strain');
          if (p >= 1) {
            bodyGroup.position.z = 0;
            setPhase('shake_off');
          }
          break;
        }

        /* 4. NATURAL HEAD SHAKE */
        case 'shake_off': {
          const dur = 0.74;
          const p = Math.min(1, phaseTime / dur);
          root.position.y = 0;
          bodyGroup.scale.set(1, 1, 1);
          facingYaw += shortestAngleDelta(facingYaw, 0) * Math.min(1, dt * 7);
          bodyGroup.rotation.set(0, facingYaw, 0);
          const shake = Math.sin(phaseTime * 34) * 0.52 * (1 - p * 0.3);
          headPivot.rotation.set(0.05 * (1 - p), shake, -shake * 0.24);
          antennaPivot.rotation.z = -shake * 0.85;
          leftArm.rotation.set(0, 0, -0.32);
          rightArm.rotation.set(0, 0, 0.32);
          leftLeg.rotation.set(0, 0, 0);
          rightLeg.rotation.set(0, 0, 0);
          contactShadow.scale.set(1, 1, 1);
          shadowMat.opacity = 0.78;
          setMood('shaking');
          if (p >= 1) {
            if (isIntroSequence) {
              setPhase('intro_stunned');
            } else if (taskTarget !== null) {
              setPhase('run_to_part');
            } else if (totalTime >= fanTornadoCooldownUntil && isVisualFootOnSpinningFan(posX, posY)) {
              enterFanTornado(posX, posY);
            } else {
              pauseTimer = 0.85;
              setPhase('roaming');
            }
          }
          break;
        }

        /* 5. STUNNED DAZED FREEZE */
        case 'intro_stunned': {
          const p = Math.min(1, phaseTime / 1.15);
          const ease = Math.min(1, phaseTime / 0.32);
          root.position.y = 0;
          bodyGroup.rotation.set(0, 0, 0);
          headPivot.rotation.set(-0.08 * ease, 0.08 * ease, 0.18 * ease);
          antennaPivot.rotation.z = 0.1 * Math.sin(totalTime * 4);
          leftArm.rotation.set(0, 0, -0.22);
          rightArm.rotation.set(0, 0, 0.22);
          setMood('stunned');
          if (p >= 1) {
            soundEngine.playRobotWave();
            showBubble('Merhaba!', 'Hello!', 2400);
            setPhase('intro_wave');
          }
          break;
        }

        /* 6. FRIENDLY WAVE */
        case 'intro_wave': {
          const p = Math.min(1, phaseTime / 2.15);
          facingYaw += shortestAngleDelta(facingYaw, 0) * Math.min(1, dt * 8);
          root.position.y = Math.abs(Math.sin(phaseTime * 4.8)) * 0.1;
          bodyGroup.rotation.set(0, facingYaw, Math.sin(phaseTime * 4.8) * 0.04);
          headPivot.rotation.set(-0.06, 0, -0.08 + Math.sin(phaseTime * 5.2) * 0.07);
          antennaPivot.rotation.z = Math.sin(phaseTime * 9) * 0.18;
          leftArm.rotation.set(0, 0, -0.26);
          rightArm.rotation.set(-0.22, 0, 2.28 + Math.sin(phaseTime * 8.5) * 0.18);
          rightElbow.rotation.set(0, 0, 0.38 + Math.sin(phaseTime * 8.5) * 0.34);
          contactShadow.scale.setScalar(1 - root.position.y * 0.7);
          setMood('waving');
          if (p >= 1) {
            isIntroSequence = false;
            awakeTime = 0;
            walkedDist = 0;
            nextAutoAt = totalTime + 16 + Math.random() * 14;
            pauseTimer = 0.6;
            setPhase('roaming');
          }
          break;
        }

        /* 7. PETTED LIKE AN AFFECTIONATE CAT — Glowing Heart Eyes + Very Gentle Side-to-Side Sway! */
        case 'petted': {
          facingYaw += shortestAngleDelta(facingYaw, 0) * Math.min(1, dt * 5);
          const sway = Math.sin(totalTime * 3.8);
          root.position.y = Math.abs(sway) * 0.03;
          bodyGroup.scale.set(1 + 0.025 * Math.abs(sway), 1 - 0.02 * Math.abs(sway), 1);
          bodyGroup.rotation.set(0.04, facingYaw, sway * 0.085);
          headPivot.rotation.set(-0.1, sway * 0.12, sway * 0.13);
          antennaPivot.rotation.z = sway * 0.22;
          leftArm.rotation.set(-0.25, 0, -0.35 + sway * 0.08);
          rightArm.rotation.set(-0.25, 0, 0.35 + sway * 0.08);
          leftLeg.rotation.set(0, 0, 0);
          rightLeg.rotation.set(0, 0, 0);
          contactShadow.scale.set(1, 1, 1);
          shadowMat.opacity = 0.8;
          setMood('hearts');

          if (totalTime > petExpireAt) {
            setPhase('auto_shy');
          }
          break;
        }

        /* 7A. CONTEXTUAL WAVE (CPU Zone) */
        case 'auto_wave': {
          const p = Math.min(1, phaseTime / 4.8);
          facingYaw += shortestAngleDelta(facingYaw, landmarkYaw) * Math.min(1, dt * 7);
          bodyGroup.scale.set(1, 1, 1);
          root.position.y = Math.abs(Math.sin(phaseTime * 4.8)) * 0.08;
          bodyGroup.rotation.set(0, facingYaw, Math.sin(phaseTime * 4.8) * 0.04);
          headPivot.rotation.set(-0.06, 0, -0.08 + Math.sin(phaseTime * 5.2) * 0.06);
          antennaPivot.rotation.z = Math.sin(phaseTime * 8.5) * 0.16;
          leftArm.rotation.set(0, 0, -0.26);
          rightArm.rotation.set(-0.2, 0, 2.28 + Math.sin(phaseTime * 8.5) * 0.16);
          rightElbow.rotation.set(0, 0, 0.36 + Math.sin(phaseTime * 8.5) * 0.34);
          contactShadow.scale.set(1, 1, 1);
          shadowMat.opacity = 0.8;
          setMood('waving');
          if (p >= 1) {
            nextAutoAt = totalTime + 16 + Math.random() * 14;
            pauseTimer = 1.4 + Math.random() * 1.8;
            setPhase('roaming');
          }
          break;
        }

        /* 7B. CRISP BROW SALUTE (Upper VRM Zone) */
        case 'auto_salute': {
          const p = Math.min(1, phaseTime / 4.5);
          facingYaw += shortestAngleDelta(facingYaw, landmarkYaw) * Math.min(1, dt * 7);
          bodyGroup.scale.set(1, 1, 1);
          root.position.y = 0;
          bodyGroup.rotation.set(-0.05, facingYaw, 0);
          const nod = phaseTime >= 1.2 && phaseTime <= 2.0 ? Math.sin(((phaseTime - 1.2) / 0.8) * Math.PI) * 0.14 : 0;
          headPivot.rotation.set(-0.06 + nod, 0, 0);
          antennaPivot.rotation.z = Math.sin(phaseTime * 5) * 0.08;
          leftArm.rotation.set(0, 0, -0.18);
          rightArm.position.set(0.45, 0.945, 0.18);
          rightArm.rotation.set(-0.36, 0, 2.08);
          rightElbow.rotation.set(0.78, 0, 2.15);
          contactShadow.scale.set(1, 1, 1);
          shadowMat.opacity = 0.8;
          setMood('idle');
          if (p >= 1) {
            nextAutoAt = totalTime + 16 + Math.random() * 14;
            pauseTimer = 1.4 + Math.random() * 1.8;
            setPhase('roaming');
          }
          break;
        }

        /* 7C. JETPACK HOVER (Blower Fan Breeze) */
        case 'auto_hover': {
          const p = Math.min(1, phaseTime / 5.6);
          const env = Math.sin(p * Math.PI);
          facingYaw += shortestAngleDelta(facingYaw, landmarkYaw) * Math.min(1, dt * 6);
          const bob = Math.sin(phaseTime * 3.0) * 0.08;
          root.position.y = (0.34 + bob) * env;
          bodyGroup.scale.set(1, 1, 1);
          bodyGroup.rotation.set(0.14 * env, facingYaw, Math.sin(phaseTime * 2.1) * 0.06);
          headPivot.rotation.set(-0.12 * env, 0, 0);
          antennaPivot.rotation.z = Math.sin(phaseTime * 6) * 0.16;
          leftArm.rotation.set(0, 0, -0.26 - 0.34 * env);
          rightArm.rotation.set(0, 0, 0.26 + 0.34 * env);
          leftLeg.rotation.set(0.24 * env + bob, 0, 0);
          rightLeg.rotation.set(0.18 * env - bob, 0, 0);
          contactShadow.scale.setScalar(1 - root.position.y * 0.45);
          shadowMat.opacity = 0.78 - root.position.y * 0.6;
          setMood('waving');
          if (p >= 1) {
            nextAutoAt = totalTime + 16 + Math.random() * 14;
            pauseTimer = 1.4 + Math.random() * 1.8;
            setPhase('roaming');
          }
          break;
        }

        /* 7D. CURIOUS HARDWARE INSPECTION (M.2 SSD Bay) */
        case 'auto_think': {
          const p = Math.min(1, phaseTime / 5.4);
          facingYaw += shortestAngleDelta(facingYaw, landmarkYaw) * Math.min(1, dt * 7);
          root.position.y = 0;
          bodyGroup.scale.set(1, 1, 1);
          bodyGroup.rotation.set(0, facingYaw, 0);
          headPivot.rotation.set(-0.06, -0.18 + Math.sin(phaseTime * 1.8) * 0.08, 0.14);
          antennaPivot.rotation.set(Math.cos(phaseTime * 4.8) * 0.12, 0, Math.sin(phaseTime * 7.2) * 0.22);
          leftArm.rotation.set(-0.16, 0, -0.28);
          rightArm.position.set(0.465, 0.875, 0.08);
          rightArm.rotation.set(-1.62, -0.56, 0.32);
          contactShadow.scale.set(1, 1, 1);
          shadowMat.opacity = 0.8;
          setMood('idle');
          if (p >= 1) {
            nextAutoAt = totalTime + 16 + Math.random() * 14;
            pauseTimer = 1.4 + Math.random() * 1.8;
            setPhase('roaming');
          }
          break;
        }

        /* 7E. HAPPY GROOVE (DDR5 RAM Zone) */
        case 'auto_dance': {
          const p = Math.min(1, phaseTime / 6.2);
          const beat = Math.sin(phaseTime * 6.2);
          const half = Math.sin(phaseTime * 3.1);
          facingYaw += shortestAngleDelta(facingYaw, landmarkYaw) * Math.min(1, dt * 7);
          root.position.y = Math.abs(beat) * 0.09;
          bodyGroup.scale.set(1, 1, 1);
          bodyGroup.rotation.set(0, facingYaw + half * 0.18, half * 0.11);
          headPivot.rotation.set(0, half * 0.14, -half * 0.12);
          antennaPivot.rotation.z = -half * 0.22;
          leftArm.rotation.set(0, 0, -0.85 - beat * 0.82);
          rightArm.rotation.set(0, 0, 0.85 - beat * 0.82);
          leftLeg.rotation.set(0, 0, -half * 0.08);
          rightLeg.rotation.set(0, 0, -half * 0.08);
          contactShadow.scale.setScalar(1 - root.position.y * 0.7);
          shadowMat.opacity = 0.78;
          setMood('waving');
          if (p >= 1) {
            nextAutoAt = totalTime + 16 + Math.random() * 14;
            pauseTimer = 1.4 + Math.random() * 1.8;
            setPhase('roaming');
          }
          break;
        }

        /* 7E2. JOYFUL CHEST CLAP */
        case 'auto_clap': {
          const p = Math.min(1, phaseTime / 4.6);
          const clap = Math.pow((Math.sin(phaseTime * 8.5) + 1) * 0.5, 2.0);
          facingYaw += shortestAngleDelta(facingYaw, landmarkYaw) * Math.min(1, dt * 7);
          root.position.y = Math.abs(Math.sin(phaseTime * 4.25)) * 0.05;
          bodyGroup.scale.set(1, 1, 1);
          bodyGroup.rotation.set(0, facingYaw, 0);
          headPivot.rotation.set(-0.05, 0, 0);
          antennaPivot.rotation.z = clap * 0.14;
          leftArm.position.set(-0.465, 0.875, 0.24);
          rightArm.position.set(0.465, 0.875, 0.24);
          leftArm.rotation.set(-1.48, 0, 0.18 + clap * 0.88);
          rightArm.rotation.set(-1.48, 0, -0.18 - clap * 0.88);
          contactShadow.scale.set(1, 1, 1);
          shadowMat.opacity = 0.8;
          setMood('waving');
          if (p >= 1) {
            nextAutoAt = totalTime + 16 + Math.random() * 14;
            pauseTimer = 1.4 + Math.random() * 1.8;
            setPhase('roaming');
          }
          break;
        }
        /* 7F. BASHFUL SHY REACTION (Post-Petting) */
        case 'auto_shy': {
          const p = Math.min(1, phaseTime / 2.2);
          const wiggle = Math.sin(phaseTime * 4.2);
          facingYaw += shortestAngleDelta(facingYaw, 0) * Math.min(1, dt * 6);
          root.position.y = 0;
          bodyGroup.scale.set(1, 1, 1);
          bodyGroup.rotation.set(0.06, facingYaw + wiggle * 0.12, 0);
          headPivot.rotation.set(0.18, 0, wiggle * 0.15);
          antennaPivot.rotation.z = wiggle * 0.18;
          leftArm.rotation.set(-0.52, 0, -0.18);
          rightArm.rotation.set(-0.52, 0, 0.18);
          leftLeg.rotation.set(0, 0, 0.04 + wiggle * 0.04);
          rightLeg.rotation.set(0, 0, -0.04 + wiggle * 0.04);
          contactShadow.scale.set(1, 1, 1);
          shadowMat.opacity = 0.8;
          setMood('hearts');
          if (p >= 1) {
            pauseTimer = 0.8;
            setPhase('roaming');
          }
          break;
        }

        /* 7G. GRUMPY STOMP (After 2-4 Slaps) */
        case 'auto_grumpy': {
          const p = Math.min(1, phaseTime / 2.6);
          const stomp = Math.sin(phaseTime * 7.5);
          facingYaw += shortestAngleDelta(facingYaw, 0) * Math.min(1, dt * 8);
          root.position.y = Math.abs(stomp) * 0.035;
          bodyGroup.scale.set(1, 1, 1);
          bodyGroup.rotation.set(0, facingYaw, 0);
          headPivot.rotation.set(0.12, Math.sin(phaseTime * 12) * 0.2, 0);
          antennaPivot.rotation.z = Math.sin(phaseTime * 14) * 0.24;
          leftArm.rotation.set(-0.22, 0, -0.95);
          leftElbow.rotation.set(0, 0, -1.25);
          rightArm.rotation.set(-0.22, 0, 0.95);
          rightElbow.rotation.set(0, 0, 1.25);
          leftLeg.rotation.set(Math.max(0, stomp) * 0.3, 0, 0);
          rightLeg.rotation.set(Math.max(0, -stomp) * 0.3, 0, 0);
          contactShadow.scale.set(1, 1, 1);
          shadowMat.opacity = 0.8;
          setMood('strain');
          if (p >= 1) {
            pauseTimer = 0.6;
            setPhase('roaming');
          }
          break;
        }

        /* 7H. AUTONOMOUS DROWSY NAP — Sleeps peacefully until user touches him! */
        case 'auto_sleep': {
          facingYaw += shortestAngleDelta(facingYaw, landmarkYaw) * Math.min(1, dt * 6);
          const breath = Math.sin(phaseTime * 1.15);
          root.position.y = -0.04 + breath * 0.015;
          bodyGroup.scale.set(1 - breath * 0.014, 1 + breath * 0.025, 1 - breath * 0.014);
          bodyGroup.rotation.set(0.06, facingYaw, 0);
          headPivot.rotation.set(0.32 + breath * 0.08, 0, 0.14);
          antennaPivot.rotation.z = -0.18 + breath * 0.06;
          leftArm.rotation.set(0, 0, -0.18);
          rightArm.rotation.set(0, 0, 0.18);
          leftLeg.rotation.set(-0.14, 0, 0);
          rightLeg.rotation.set(-0.14, 0, 0);
          contactShadow.scale.set(1, 1, 1);
          shadowMat.opacity = 0.8;
          setMood('blink');
          break;
        }

        /* 8. UPSIDE-DOWN SINGLE-ANKLE HANG — Locked 1-to-1 Under Cursor with Pendulum Inertia! */
        case 'grabbed': {
          grabInertia *= Math.pow(0.02, dt);
          const swing =
            Math.sin(totalTime * 2.5) * 0.14 +
            Math.max(-0.52, Math.min(0.52, -grabInertia * 0.00045));
          const swingLag = Math.sin(totalTime * 2.5 - 0.55) * 0.18 + Math.max(-0.35, Math.min(0.35, -grabInertia * 0.00028));
          liftY = 2.08;
          root.position.y = liftY;
          bodyGroup.scale.set(1, 1, 1);
          bodyGroup.rotation.set(0.08, 0, Math.PI + swing);
          headPivot.rotation.set(0.12, Math.sin(totalTime * 4.2) * 0.22, -swing * 0.45);
          antennaPivot.rotation.z = -swing * 1.45;
          leftArm.rotation.set(-0.22, 0, -2.72 - swingLag * 0.55);
          rightArm.rotation.set(-0.22, 0, 2.72 - swingLag * 0.55);
          leftLeg.rotation.set(-0.5 + Math.sin(totalTime * 5.0) * 0.25, 0, -0.4);
          rightLeg.rotation.set(0, 0, 0);
          contactShadow.scale.set(1.38, 1.12, 1);
          shadowMat.opacity = 0.24;
          setMood('grabbed');
          break;
        }

        /* 9. REALISTIC GRAVITY DROP (HEAD-FIRST BONK) & VELOCITY-PROPORTIONAL THROW */
        case 'thrown_air': {
          velZ -= (isGentleDrop ? 12.8 : 18.5) * dt;
          liftY += velZ * dt;

          let nextX = posX + velX * dt;
          let nextY = posY + velYBoard * dt;
          let hitHorizontalWall = false;
          let hitVerticalWall = false;

          // Horizontal wall bounce: rebounds smoothly toward the far side but ALWAYS stops before smashing into the opposite wall!
          if (nextX <= 56) {
            nextX = 56;
            velX = Math.min(Math.abs(velX) * 0.54, 680);
            hitHorizontalWall = true;
            hasBouncedHoriz = true;
          } else if (nextX >= 1288) {
            nextX = 1288;
            velX = -Math.min(Math.abs(velX) * 0.54, 680);
            hitHorizontalWall = true;
            hasBouncedHoriz = true;
          }
          // Vertical wall bounce: untouched (user confirmed vertical bounce feels right!)
          if (nextY <= 86) {
            nextY = 86;
            velYBoard = Math.abs(velYBoard) * 0.29;
            hitVerticalWall = true;
          } else if (nextY >= 696) {
            nextY = 696;
            velYBoard = -Math.abs(velYBoard) * 0.29;
            hitVerticalWall = true;
          }

          if (hitHorizontalWall || hitVerticalWall) {
            soundEngine.playWallHit();
            triggerSparks();
            onWallShakeRef.current?.();
            if (hitHorizontalWall && Math.abs(velX) > 220) {
              velZ = Math.max(velZ, Math.min(1.85, 0.65 + Math.abs(velX) / 560));
            } else {
              velZ = Math.min(velZ, 0.35);
            }
            showBubble('BOING! 💥', 'BONK! 💥', 1100, true);
          }

          velX *= Math.pow(hasBouncedHoriz ? 0.8 : 0.94, dt * 4);
          velYBoard *= Math.pow(0.92, dt * 4);
          updateWrapperTransform(nextX, nextY);

          // Catch the mascot in the blizzard snow tornado if dropped onto the spinning blower fan!
          if (
            totalTime >= fanTornadoCooldownUntil &&
            (isVisualFootOnSpinningFan(nextX, nextY, 8) || isVisualFootOnSpinningFan(nextX, nextY - 52, 8)) &&
            liftY <= 1.65 &&
            velZ <= 0.8
          ) {
            enterFanTornado(nextX, nextY);
            break;
          }

          root.position.y = Math.max(0, liftY);
          const airSpeed = Math.hypot(velX, velYBoard);
          if (isGentleDrop) {
            // Stay upside-down head-first on ankle drop (no magical mid-air flip!)
            bodyGroup.rotation.z += (Math.PI + dropStartSwing * 0.7 - bodyGroup.rotation.z) * Math.min(1, dt * 8);
            bodyGroup.rotation.x += (0.18 - bodyGroup.rotation.x) * Math.min(1, dt * 8);
            bodyGroup.rotation.y *= 0.9;
            headPivot.rotation.set(0.14, Math.sin(totalTime * 10) * 0.14, 0);
            leftArm.rotation.set(-0.35, 0, -2.35 + Math.sin(totalTime * 18) * 0.25);
            rightArm.rotation.set(-0.35, 0, 2.35 - Math.sin(totalTime * 18) * 0.25);
            leftLeg.rotation.set(-0.3 + Math.sin(totalTime * 16) * 0.35, 0, -0.18);
            rightLeg.rotation.set(0.3 - Math.sin(totalTime * 16) * 0.35, 0, 0.18);
          } else if (airSpeed < 160) {
            bodyGroup.rotation.x += (1.44 - bodyGroup.rotation.x) * Math.min(1, dt * 9);
            bodyGroup.rotation.y += (0.55 - bodyGroup.rotation.y) * Math.min(1, dt * 5);
            bodyGroup.rotation.z *= 0.88;
            headPivot.rotation.x += (-0.55 - headPivot.rotation.x) * Math.min(1, dt * 8);
            headPivot.rotation.y += (-0.35 - headPivot.rotation.y) * Math.min(1, dt * 8);
            leftArm.rotation.set(-1.32, 0, -0.45);
            rightArm.rotation.set(-1.32, 0, 0.45);
            leftLeg.rotation.set(-0.65 + Math.sin(totalTime * 18) * 0.35, 0, -0.1);
            rightLeg.rotation.set(-0.65 - Math.sin(totalTime * 18) * 0.35, 0, 0.1);
          } else {
            const flightYaw = Math.max(-1.25, Math.min(1.25, Math.atan2(velX, Math.max(90, velYBoard + 180))));
            bodyGroup.rotation.y += (flightYaw - bodyGroup.rotation.y) * Math.min(1, dt * 10);
            bodyGroup.rotation.x += (1.52 - bodyGroup.rotation.x) * Math.min(1, dt * 7);
            bodyGroup.rotation.z = Math.max(-0.48, Math.min(0.48, -velX * 0.00045));
            headPivot.rotation.set(-0.4, 0, 0);
            leftArm.rotation.set(-0.45, 0, -2.15);
            rightArm.rotation.set(-0.45, 0, 2.15);
            leftLeg.rotation.set(0.45, 0, -0.12);
            rightLeg.rotation.set(-0.35, 0, 0.12);
          }
          antennaPivot.rotation.z = Math.sin(totalTime * 16) * 0.35;

          contactShadow.scale.setScalar(1 + Math.max(0, liftY) * 0.22);
          shadowMat.opacity = Math.max(0.18, 0.78 - Math.max(0, liftY) * 0.24);
          setMood('falling');

          if (isGentleDrop && liftY <= 0.05) {
            soundEngine.playRobotCrash();
            triggerSparks();
            const bonkLine = pickLine([
              ['Ayy, kafam...', 'Ow, my head...'],
              ['Kask sağlam neyse ki.', 'Good thing the helmet held.'],
              ['Bunu beklemiyordum.', 'Didn’t see that coming.'],
            ] as const);
            showBubble(bonkLine[0], bonkLine[1], 2300, true);
            bonkDirX = velX >= 0 ? 1 : -1;
            bonkSlideX = velX * 0.35 + bonkDirX * 72;
            bonkSlideY = velYBoard * 0.3 + 22;
            setPhase('head_bonk_bounce');
          } else if (liftY <= 0.02) {
            liftY = 0;
            fromHeadBonk = false;
            soundEngine.playRobotCrash();
            triggerSparks();
            skidVelX = velX * 0.28;
            skidVelY = velYBoard * 0.28;
            lieFaceDown = false;
            landPitch = bodyGroup.rotation.x;
            landYaw = bodyGroup.rotation.y;
            landRoll = bodyGroup.rotation.z;
            setPhase('splat_lying');
          }
          break;
        }

        /* 9B. HELMET BONK -> PURE SINGLE-AXIS BACKWARD TOPPLE (NO CORKSCREW!) */
        case 'head_bonk_bounce': {
          const dur = 0.44;
          const p = Math.min(1, phaseTime / dur);
          if (p < 0.26) {
            const u = p / 0.26;
            const sq = Math.sin(u * Math.PI);
            root.position.y = 0.08;
            bodyGroup.position.z = 0;
            bodyGroup.scale.set(1 + 0.18 * sq, 1 - 0.22 * sq, 1 + 0.18 * sq);
            bodyGroup.rotation.set(0, 0, Math.PI);
            headPivot.rotation.set(0.2 * sq, 0, 0);
            leftArm.rotation.set(-0.35, 0, -2.15);
            rightArm.rotation.set(-0.35, 0, 2.15);
            leftLeg.rotation.set(-0.25, 0, -0.22);
            rightLeg.rotation.set(0.2, 0, 0.22);
            contactShadow.scale.set(1.26, 1.26, 1);
            shadowMat.opacity = 0.85;
            shockRing.scale.setScalar(0.7 + u * 1.4);
            ringMat.opacity = (1 - u) * 0.65;
          } else {
            const u = (p - 0.26) / 0.74;
            const ease = 1 - Math.pow(1 - u, 2.4);
            root.position.y = 0.08 + 0.34 * ease;
            bodyGroup.position.z = -0.36 * ease;
            bodyGroup.scale.set(1, 1, 1);
            // Pure single-axis pitch (rotation.z stays Math.PI, rotation.y stays 0!)
            bodyGroup.rotation.set(-1.48 * ease, 0, Math.PI);
            headPivot.rotation.set(0.14 * ease, Math.sin(u * 12) * 0.12 * (1 - u), 0);
            leftArm.rotation.set(-0.35 + 1.15 * ease, 0, -2.15 + 1.35 * ease);
            rightArm.rotation.set(-0.35 + 1.15 * ease, 0, 2.15 - 1.35 * ease);
            leftLeg.rotation.set(0.35 * ease, 0, -0.1);
            rightLeg.rotation.set(0.3 * ease, 0, 0.1);
            updateWrapperTransform(posX, posY - 26 * dt);
            contactShadow.scale.set(1.24 + 0.04 * ease, 1.24 + 0.58 * ease, 1);
            shadowMat.opacity = 0.82;
            ringMat.opacity = 0;
          }
          setMood('crashed');
          if (p >= 1) {
            isGentleDrop = false;
            fromHeadBonk = true;
            lieFaceDown = false;
            skidVelX = 0;
            skidVelY = 0;
            landPitch = -1.48;
            landYaw = 0;
            landRoll = Math.PI;
            setPhase('splat_lying');
          }
          break;
        }

        /* 9C. BLIZZARD SNOW TORNADO SPIN -> HIGH FLING TOWARD BOARD CENTER-RIGHT! */
        case 'fan_tornado': {
          const dur = 1.65;
          const p = Math.min(1, phaseTime / dur);
          tornadoAngle -= dt * (11.5 + 4.5 * p);
          const radius = 22 + 44 * p;
          const tx = FAN_ROTOR_CX + Math.cos(tornadoAngle) * radius;
          const ty = FAN_ROTOR_CY + 28 + Math.sin(tornadoAngle) * radius * 0.72;
          updateWrapperTransform(tx, ty);

          liftY = 0.25 + 1.95 * Math.pow(p, 0.85);
          root.position.y = liftY;
          bodyGroup.scale.set(1, 1, 1);
          bodyGroup.rotation.y += dt * 16.5;
          bodyGroup.rotation.x = 0.34;
          bodyGroup.rotation.z = 0.52 * Math.sin(phaseTime * 8) + 0.32;
          headPivot.rotation.set(-0.22, Math.sin(phaseTime * 14) * 0.22, 0.14);
          antennaPivot.rotation.z = Math.sin(totalTime * 22) * 0.55;
          leftArm.rotation.set(-0.4, 0, -2.35 + Math.sin(totalTime * 18) * 0.22);
          rightArm.rotation.set(-0.4, 0, 2.35 - Math.sin(totalTime * 18) * 0.22);
          leftLeg.rotation.set(0.42 + Math.sin(totalTime * 16) * 0.32, 0, -0.18);
          rightLeg.rotation.set(-0.36 - Math.sin(totalTime * 16) * 0.32, 0, 0.18);
          contactShadow.scale.setScalar(0.5 + 0.2 * (1 - p));
          shadowMat.opacity = 0.22;
          shockRing.scale.setScalar(0.9 + 0.4 * Math.sin(totalTime * 14));
          ringMat.opacity = 0.32;
          setMood(p < 0.65 ? 'falling' : 'shaking');

          if (p >= 1) {
            fanTornadoCooldownUntil = totalTime + 12.0;
            // Choose a safe right-side waypoint so he doesn't walk straight back into the fan!
            const safeWps = ROAM_WAYPOINTS.map((wp, idx) => ({ wp, idx })).filter(
              ({ wp }) => wp.x >= 560
            );
            if (safeWps.length > 0) {
              wpIndex = safeWps[Math.floor(Math.random() * safeWps.length)].idx;
            }
            velX = 560 + Math.random() * 240;
            velYBoard = 40 + Math.random() * 220;
            velZ = 2.35;
            isGentleDrop = false;
            fromHeadBonk = false;
            hasBouncedHoriz = false;
            ringMat.opacity = 0;
            soundEngine.playRobotKnockback();
            triggerSparks();
            showBubble('Uçuyoruum!', 'Wheee!', 1800, true);
            setPhase('thrown_air');
          }
          break;
        }

        /* 10. SINGLE SLAP RECOIL */
        case 'slap_recoil': {
          const p = Math.min(1, phaseTime / 0.28);
          const recoil = Math.sin(p * Math.PI);
          root.position.y = recoil * 0.12;
          bodyGroup.scale.set(1 + 0.12 * recoil, 1 - 0.12 * recoil, 1);
          bodyGroup.rotation.set(-0.28 * recoil, slapRatio * 0.25 * recoil, -slapRatio * 0.18 * recoil);
          headPivot.rotation.set(-0.18 * recoil, slapRatio * 0.26 * recoil, 0);
          leftArm.rotation.set(0, 0, -0.95 * recoil - 0.25);
          rightArm.rotation.set(0, 0, 0.95 * recoil + 0.25);
          setMood('crashed');
          if (p >= 1) {
            if (hitTimestamps.length >= 2) {
              setPhase('auto_grumpy');
            } else {
              pauseTimer = 0.45;
              setPhase('roaming');
            }
          }
          break;
        }

        /* 11. 7-HIT KNOCKBACK — REALISTIC BACKWARD STUMBLE ONTO HIS BACK! */
        case 'knockback_slide': {
          const dur = 0.48;
          const p = Math.min(1, phaseTime / dur);
          const easeOut = 1 - Math.pow(1 - p, 2.2);
          updateWrapperTransform(
            knockStartX + (knockTargetX - knockStartX) * easeOut,
            knockStartY + (knockTargetY - knockStartY) * easeOut
          );
          const lowHop = Math.sin(p * Math.PI) * 0.14;
          root.position.y = lowHop + 0.42 * p;
          bodyGroup.position.z = 0.56 * p;
          bodyGroup.scale.set(1, 1, 1);
          bodyGroup.rotation.set(-1.46 * p, 0, -slapRatio * 0.14 * (1 - p));
          headPivot.rotation.set(0.14 * p, 0, 0);
          leftArm.rotation.set(1.02 * p, 0, -0.78 * p - 0.28 * (1 - p));
          rightArm.rotation.set(1.02 * p, 0, 0.78 * p + 0.28 * (1 - p));
          leftLeg.rotation.set(0.82 * p, 0, -0.14 * p);
          rightLeg.rotation.set(0.78 * p, 0, 0.14 * p);
          contactShadow.scale.set(1 + 0.28 * p, 1 + 0.75 * p, 1);
          shadowMat.opacity = 0.8;
          setMood('crashed');
          if (p >= 1) {
            soundEngine.playRobotCrash();
            triggerSparks();
            lieFaceDown = false;
            skidVelX = 0;
            skidVelY = 0;
            landPitch = bodyGroup.rotation.x;
            landYaw = bodyGroup.rotation.y;
            landRoll = bodyGroup.rotation.z;
            setPhase('splat_lying');
          }
          break;
        }

        /* 12. SPRINT TO EXACT COMPONENT WORK SPOT */
        case 'blow_snow': {
          if (!taskTarget) {
            setPhase('roaming');
            break;
          }
          const cfg = PRY_CONFIG[taskTarget];
          facingYaw += shortestAngleDelta(facingYaw, cfg.faceYaw) * Math.min(1, dt * 14);
          root.position.y = 0;
          contactShadow.scale.setScalar(1);
          shadowMat.opacity = 0.8;
          ringMat.opacity = 0;

          if (phaseTime < 0.22) {
            // Inhale: lean back, puff chest slightly, pull arms back
            const p = phaseTime / 0.22;
            bodyGroup.scale.set(1 + 0.06 * p, 1 + 0.04 * p, 1 + 0.06 * p);
            bodyGroup.rotation.set(-0.14 * p, facingYaw, 0);
            headPivot.rotation.set(-0.08 * p, 0, 0);
            antennaPivot.rotation.z = 0.14 * p;
            leftArm.rotation.set(0.18 * p, 0, -0.34 * p);
            rightArm.rotation.set(0.18 * p, 0, 0.34 * p);
            leftLeg.rotation.set(0, 0, 0);
            rightLeg.rotation.set(0, 0, 0);
            setMood('idle');
          } else {
            // Exhale gust: lean eagerly forward, blast snow off component!
            const ex = Math.min(1, (phaseTime - 0.22) / 0.14);
            bodyGroup.scale.set(1.06 - 0.06 * ex, 1.04 - 0.04 * ex, 1.06 - 0.06 * ex);
            bodyGroup.rotation.set(0.26 * ex, facingYaw, 0);
            headPivot.rotation.set(0.14 * ex, 0, 0);
            antennaPivot.rotation.z = -0.28 * ex;
            leftArm.rotation.set(-0.22 * ex, 0, -0.44 * ex);
            rightArm.rotation.set(-0.22 * ex, 0, 0.44 * ex);
            leftLeg.rotation.set(0.1 * ex, 0, 0);
            rightLeg.rotation.set(-0.1 * ex, 0, 0);
            setMood('waving');

            if (!blowTriggered) {
              blowTriggered = true;
              const box = COMPONENT_SNOW_BOXES[taskTarget];
              let dx = box ? box.cx - posX : Math.sin(cfg.faceYaw);
              let dy = box ? box.cy - (posY - 28) : 0.15;
              const mag = Math.hypot(dx, dy);
              if (mag > 4) {
                dx /= mag;
                dy /= mag;
              } else {
                dx = Math.sin(cfg.faceYaw) || 1;
                dy = 0.15;
              }
              onBlowSnowRef.current?.(taskTarget, dx, dy);
              soundEngine.playBlowSnow();
              showBubble('Püüff! Karlar gitsin.', 'Phew! Clearing snow.', 1500, true);
            }

            if (phaseTime <= 0.72) {
              blowBurstTimer += dt;
              if (blowBurstTimer >= 0.065) {
                blowBurstTimer -= 0.065;
                const p = breathPool[breathCursor % breathPool.length];
                breathCursor += 1;
                breathOrigin.set(
                  (Math.random() - 0.5) * 0.1,
                  0.31 + (Math.random() - 0.5) * 0.08,
                  0.72
                );
                headPivot.localToWorld(breathOrigin);
                const spd = 1.65;
                p.sprite.position.copy(breathOrigin);
                p.sprite.scale.setScalar(0.22);
                p.mat.opacity = 0;
                p.sprite.visible = true;
                p.age = 0;
                p.life = 0.85;
                p.active = true;
                p.vx = Math.sin(facingYaw) * spd + (Math.random() - 0.5) * 0.2;
                p.vy = 0.08 + (Math.random() - 0.5) * 0.14;
                p.vz = Math.cos(facingYaw) * spd + (Math.random() - 0.5) * 0.2;
              }
            }
          }

          if (phaseTime >= 0.85) {
            bodyGroup.scale.set(1, 1, 1);
            if (cfg.style === 'ram_pull') {
              setPhase('ram_clip1');
            } else {
              if (cfg.style === 'screw_unscrew') {
                soundEngine.playScrewTurn();
              } else {
                soundEngine.playRobotStrain();
              }
              setPhase('work_on_part');
            }
          }
          break;
        }

        case 'run_to_part': {
          if (!taskTarget) {
            setPhase('roaming');
            break;
          }
          const cfg = PRY_CONFIG[taskTarget];
          const dx = cfg.x - posX;
          const dy = cfg.y - posY;
          const dist = Math.hypot(dx, dy);

          if (dist < 14) {
            updateWrapperTransform(cfg.x, cfg.y);
            if (isWinterRef.current && !clearedRef.current?.current?.has(taskTarget)) {
              setPhase('blow_snow');
            } else if (cfg.style === 'ram_pull') {
              // RAM uses authentic 2-stage sequential latch release: Left Clip FIRST -> Dash -> Right Clip SECOND!
              setPhase('ram_clip1');
            } else {
              if (cfg.style === 'screw_unscrew') {
                soundEngine.playScrewTurn();
              } else {
                soundEngine.playRobotStrain();
              }
              setPhase('work_on_part');
            }
            break;
          }

          const onSpinningFan = isVisualFootOnSpinningFan(posX, posY);
          if (taskTarget !== 'fan' && totalTime >= fanTornadoCooldownUntil && onSpinningFan) {
            enterFanTornado(posX, posY);
            break;
          }
          fanLift = 0;

          const sprintSpeed = 420;
          updateWrapperTransform(posX + (dx / dist) * sprintSpeed * dt, posY + (dy / dist) * sprintSpeed * dt);
          const targetYaw = Math.atan2(dx, dy);
          facingYaw += shortestAngleDelta(facingYaw, targetYaw) * Math.min(1, dt * 14);

          walkCycle += dt * 17;
          const runStepHalf = Math.floor(walkCycle / Math.PI);
          if (runStepHalf !== lastStepHalf) {
            lastStepHalf = runStepHalf;
            footprintRef.current?.current?.(posX, posY - 28, facingYaw, runStepHalf % 2 === 0);
          }
          const bounce = Math.abs(Math.sin(walkCycle)) * 0.18;
          const flyY = 1.35 + Math.sin(totalTime * 7.5) * 0.14;
          root.position.y = bounce * (1 - fanLift) + flyY * fanLift;
          bodyGroup.scale.set(1, 1, 1);
          bodyGroup.rotation.set(
            0.28 * (1 - fanLift) + 0.4 * fanLift,
            facingYaw,
            Math.sin(walkCycle) * 0.07 * (1 - fanLift) + Math.sin(totalTime * 5.8) * 0.14 * fanLift
          );
          headPivot.rotation.set(-0.16 * (1 - fanLift) - 0.24 * fanLift, 0, 0);
          antennaPivot.rotation.z =
            (-0.32 + Math.sin(walkCycle) * 0.16) * (1 - fanLift) + Math.sin(totalTime * 16) * 0.34 * fanLift;
          leftLeg.rotation.set(
            Math.sin(walkCycle) * 0.78 * (1 - fanLift) + (0.44 + Math.sin(totalTime * 11) * 0.18) * fanLift,
            0,
            0
          );
          rightLeg.rotation.set(
            -Math.sin(walkCycle) * 0.78 * (1 - fanLift) + (0.28 - Math.sin(totalTime * 11) * 0.18) * fanLift,
            0,
            0
          );
          leftArm.rotation.set(
            -Math.sin(walkCycle) * 0.72 * (1 - fanLift) + 0.22 * fanLift,
            0,
            -0.3 * (1 - fanLift) + (-1.42 + Math.sin(totalTime * 8.5) * 0.16) * fanLift
          );
          rightArm.rotation.set(
            Math.sin(walkCycle) * 0.72 * (1 - fanLift) + 0.22 * fanLift,
            0,
            0.3 * (1 - fanLift) + (1.42 - Math.sin(totalTime * 8.5) * 0.16) * fanLift
          );
          contactShadow.scale.setScalar((1 - bounce * 0.75) * (1 - fanLift) + 0.56 * fanLift);
          shadowMat.opacity = 0.78 * (1 - fanLift) + 0.28 * fanLift;
          if (fanLift > 0.08) {
            shockRing.scale.setScalar(0.85 + 0.35 * Math.sin(totalTime * 9));
            ringMat.opacity = 0.24 * fanLift;
          } else {
            ringMat.opacity = 0;
          }
          setMood(fanLift > 0.25 ? 'waving' : 'idle');
          break;
        }

        /* 12A. RAM STAGE 1 — FLICK OPEN THE LEFT METAL RETENTION CLIP FIRST! */
        case 'ram_clip1': {
          if (!taskTarget) {
            setPhase('roaming');
            break;
          }
          const p = Math.min(1, phaseTime / 0.42);
          facingYaw += shortestAngleDelta(facingYaw, 1.15) * Math.min(1, dt * 15);
          const push = Math.sin(p * Math.PI);
          root.position.y = push * 0.06;
          bodyGroup.scale.set(1, 1, 1);
          bodyGroup.rotation.set(0.22 * push, facingYaw, -0.18 * push);
          headPivot.rotation.set(0.14 * push, 0, 0);
          leftArm.rotation.set(-1.35 * push, 0, -0.35);
          rightArm.rotation.set(-0.6 * push, 0, 0.25);
          leftLeg.rotation.set(-0.2 * push, 0, 0);
          rightLeg.rotation.set(0.2 * push, 0, 0);
          setMood('strain');

          if (p >= 0.48 && !ramClip1Done) {
            ramClip1Done = true;
            soundEngine.playDipSwitch();
            onUnlockRef.current(taskTarget, 1); // Pops ONLY the LEFT clip open!
            triggerSparks();
          }
          if (p >= 1) {
            setPhase('ram_run_clip2');
          }
          break;
        }

        /* 12B. RAM STAGE 2 — DASH ACROSS TO THE RIGHT METAL RETENTION CLIP! */
        case 'ram_run_clip2': {
          if (!taskTarget) {
            setPhase('roaming');
            break;
          }
          const rightClipX = 1222;
          const rightClipY = taskTarget === 'ram-1' ? 274 : 488;
          const dx = rightClipX - posX;
          const dy = rightClipY - posY;
          const dist = Math.hypot(dx, dy);

          if (dist < 14) {
            updateWrapperTransform(rightClipX, rightClipY);
            setPhase('ram_clip2_pull');
            break;
          }

          const dashSpeed = 520;
          updateWrapperTransform(posX + (dx / dist) * dashSpeed * dt, posY + (dy / dist) * dashSpeed * dt);
          const targetYaw = Math.atan2(dx, dy);
          facingYaw += shortestAngleDelta(facingYaw, targetYaw) * Math.min(1, dt * 14);
          walkCycle += dt * 19;
          const bounce = Math.abs(Math.sin(walkCycle)) * 0.16;
          root.position.y = bounce;
          bodyGroup.rotation.set(0.3, facingYaw, Math.sin(walkCycle) * 0.07);
          headPivot.rotation.set(-0.14, 0, 0);
          leftLeg.rotation.set(Math.sin(walkCycle) * 0.8, 0, 0);
          rightLeg.rotation.set(-Math.sin(walkCycle) * 0.8, 0, 0);
          leftArm.rotation.set(-Math.sin(walkCycle) * 0.74, 0, -0.3);
          rightArm.rotation.set(Math.sin(walkCycle) * 0.74, 0, 0.3);
          contactShadow.scale.setScalar(1 - bounce * 0.75);
          setMood('idle');
          break;
        }

        /* 12C. RAM STAGE 3 — FLICK RIGHT CLIP OPEN -> RAM SPRINGS UP 38° -> PULL OUT! */
        case 'ram_clip2_pull': {
          if (!taskTarget) {
            setPhase('roaming');
            break;
          }
          const p = Math.min(1, phaseTime / 0.96);
          facingYaw += shortestAngleDelta(facingYaw, -1.22) * Math.min(1, dt * 15);
          const tremble = Math.sin(totalTime * 36) * 0.04;

          if (p < 0.38) {
            // Flicks right stainless-steel latch outward!
            const fp = p / 0.38;
            const flick = Math.sin(fp * Math.PI);
            root.position.y = flick * 0.06;
            bodyGroup.rotation.set(0.24 * flick, facingYaw, 0.18 * flick);
            headPivot.rotation.set(0.14 * flick, 0, 0);
            rightArm.rotation.set(-1.35 * flick, 0, 0.35);
            leftArm.rotation.set(-0.55 * flick, 0, -0.25);
            setMood('strain');
            if (fp >= 0.52 && !ramClip2Done) {
              ramClip2Done = true;
              soundEngine.playDipSwitch();
              soundEngine.playRobotStrain();
              onUnlockRef.current(taskTarget, 2); // Pops RIGHT clip -> RAM springs UP 38°!
              triggerSparks();
            }
          } else {
            // Grips popped-up RAM edge and leans back pulling it free!
            const pullP = (p - 0.38) / 0.62;
            const heave = Math.sin(pullP * Math.PI);
            root.position.y = 0;
            bodyGroup.scale.set(1 + 0.05 * heave, 0.94, 1);
            bodyGroup.rotation.set(-0.48 * (0.4 + 0.6 * heave) + tremble, facingYaw, tremble);
            headPivot.rotation.set(0.24 * heave, tremble, 0);
            antennaPivot.rotation.z = -0.35 + tremble * 2;
            leftArm.rotation.set(-1.52 + tremble, 0, -0.14);
            rightArm.rotation.set(-1.52 - tremble, 0, 0.14);
            leftLeg.rotation.set(-0.52, 0, -0.1);
            rightLeg.rotation.set(-0.38, 0, 0.1);
            setMood('strain');
          }

          if (p >= 1 && !partPriedNotified) {
            partPriedNotified = true;
            const popped = taskTarget;
            onPriedRef.current(popped);
            triggerSparks();
            setPhase('pop_recoil');
          }
          break;
        }

        /* 13. SYNCHRONIZED COMPONENT-SPECIFIC EXTRACTION WORK! */
        case 'work_on_part': {
          if (!taskTarget) {
            setPhase('roaming');
            break;
          }
          const cfg = PRY_CONFIG[taskTarget];
          const p = Math.min(1, phaseTime / cfg.duration);
          facingYaw += shortestAngleDelta(facingYaw, cfg.faceYaw) * Math.min(1, dt * 14);
          const tremble = Math.sin(totalTime * 38) * 0.045;

          if (p >= 0.18 && !unlockNotified) {
            unlockNotified = true;
            onUnlockRef.current(taskTarget);
          }

          if (cfg.style === 'screw_unscrew') {
            // STRICTLY VERTICAL SCREWDRIVER PLANTED DIRECTLY INTO SCREW HEAD — SPINS 3 FULL TURNS!
            screwdriver.visible = true;
            const turnAngle = p * Math.PI * 6;
            screwdriver.rotation.set(-0.22, 0, 0); // Cancels body lean so shaft stays strictly vertical!
            sdSpin.rotation.y = -turnAngle;
            // Rises vertically in lockstep with the unscrewing standoff screw!
            screwdriver.position.set(0.38, 0.7 + p * 0.16, 0.46);

            root.position.y = 0;
            bodyGroup.rotation.set(0.22, facingYaw, Math.sin(turnAngle) * 0.04);
            headPivot.rotation.set(0.26, 0.14, 0);
            leftArm.rotation.set(-0.7, 0, -0.32);
            // Right hand grips top of vertical screwdriver handle and twists wrist!
            rightArm.rotation.set(-0.95, Math.sin(turnAngle) * 0.42, 0.16);
            leftLeg.rotation.set(-0.18, 0, 0);
            rightLeg.rotation.set(0.18, 0, 0);
            setMood('strain');
          } else if (cfg.style === 'ram_pull') {
            // STANDING RIGHT AGAINST THE RAM STICK — LEANS BACK BRACING FEET & PULLS HARD IN 2 HEAVES!
            const heave = Math.abs(Math.sin(p * Math.PI * 2));
            root.position.y = 0;
            bodyGroup.scale.set(1 + 0.06 * heave, 0.93, 1);
            // Dramatic backward push/lean away from the RAM stick!
            bodyGroup.rotation.set(-0.52 * (0.45 + 0.55 * heave) + tremble, facingYaw, tremble);
            headPivot.rotation.set(0.28 * heave, tremble * 1.6, tremble);
            antennaPivot.rotation.z = -0.4 + tremble * 2;
            // Both arms gripping forward into the RAM stick!
            leftArm.rotation.set(-1.55 + tremble, 0, -0.14);
            rightArm.rotation.set(-1.55 - tremble, 0, 0.14);
            leftLeg.rotation.set(-0.55, 0, -0.1);
            rightLeg.rotation.set(-0.4, 0, 0.1);
            setMood('strain');
          } else if (cfg.style === 'cpu_lever') {
            // SYNCHRONIZED WITH SILVER LEVER: 0..0.68 pushes lever UP -> 0.68..1.0 steps back & watches it finish opening!
            const pushPhase = Math.min(1, p / 0.68);
            const donePushing = p > 0.68;
            root.position.y = 0;
            if (!donePushing) {
              bodyGroup.rotation.set(-0.34 * pushPhase + tremble, facingYaw, tremble);
              headPivot.rotation.set(0.12 - 0.34 * pushPhase, 0, 0);
              leftArm.rotation.set(-1.1 - 1.2 * pushPhase, 0, -0.2);
              rightArm.rotation.set(-1.1 - 1.2 * pushPhase, 0, 0.2);
              setMood('strain');
            } else {
              // Stops pushing once lever is open — stands back ready!
              bodyGroup.rotation.set(0, facingYaw, 0);
              headPivot.rotation.set(-0.15, 0, 0);
              leftArm.rotation.set(0, 0, -0.28);
              rightArm.rotation.set(0, 0, 0.28);
              setMood('idle');
            }
            leftLeg.rotation.set(-0.25 * (1 - (donePushing ? 1 : 0)), 0, 0);
            rightLeg.rotation.set(0.2 * (1 - (donePushing ? 1 : 0)), 0, 0);
          } else if (cfg.style === 'ic_pull') {
            icPuller.visible = true;
            const heave = Math.sin(p * Math.PI * 1.5);
            root.position.y = Math.max(0, heave * 0.1);
            bodyGroup.rotation.set(-0.38 * heave + tremble, facingYaw, tremble);
            headPivot.rotation.set(0.16, tremble, 0);
            leftArm.rotation.set(-1.05 - 0.55 * heave, 0, -0.2);
            rightArm.rotation.set(-1.05 - 0.55 * heave, 0, 0.2);
            setMood('strain');
          } else if (cfg.style === 'cmos_flick') {
            const flick = p > 0.55 ? 1 : p / 0.55;
            root.position.y = 0;
            bodyGroup.rotation.set(0.32 * flick, facingYaw, 0);
            headPivot.rotation.set(0.2, 0, 0);
            leftArm.rotation.set(-0.4, 0, -0.3);
            rightArm.rotation.set(-1.35 * flick, 0, 0.15);
            setMood('strain');
          } else {
            const push = Math.sin(p * Math.PI);
            root.position.y = 0;
            bodyGroup.rotation.set(0.32 * push, facingYaw, 0);
            leftArm.rotation.set(-1.35 * push, 0, -0.15);
            rightArm.rotation.set(-1.35 * push, 0, 0.15);
            setMood('idle');
          }

          contactShadow.scale.set(1.1, 1.05, 1);

          if (p >= 1 && !partPriedNotified) {
            partPriedNotified = true;
            const popped = taskTarget;
            screwdriver.visible = false;
            icPuller.visible = false;
            onPriedRef.current(popped);
            triggerSparks();
            setPhase('pop_recoil');
          }
          break;
        }

        /* 14. RECOIL HOP WHEN PART POPS FREE */
        case 'pop_recoil': {
          const p = Math.min(1, phaseTime / 0.52);
          const hop = Math.sin(p * Math.PI) * 0.38;
          root.position.y = hop;
          bodyGroup.scale.set(1, 1, 1);
          bodyGroup.rotation.set(-0.24 * (1 - p), facingYaw * (1 - p), 0);
          headPivot.rotation.set(-0.08, 0, 0);
          leftArm.rotation.set(0, 0, -2.1 * (1 - p) - 0.25);
          rightArm.rotation.set(0, 0, 2.1 * (1 - p) + 0.25);
          leftLeg.rotation.set(0.25 * (1 - p), 0, 0);
          rightLeg.rotation.set(-0.25 * (1 - p), 0, 0);
          setMood('waving');
          if (p >= 1) {
            taskTarget = null;
            pauseTimer = 1.0;
            setPhase('roaming');
          }
          break;
        }

        /* 15. AUTONOMOUS MOTHERBOARD ROAMING WITH IRREGULAR TIME-BASED ACTIONS */
        case 'roaming': {
          if (!isIntroSequence) {
            awakeTime += dt;
          }

          const onSpinningFan = isVisualFootOnSpinningFan(posX, posY);
          if (totalTime >= fanTornadoCooldownUntil && onSpinningFan) {
            enterFanTornado(posX, posY);
            break;
          }
          fanLift = 0;

          // Calm, grounded ambient observations while roaming (every 15-24s, never mid-air or during modal!)
          if (
            !isIntroSequence &&
            activeRef.current === null &&
            !onSpinningFan &&
            fanLift < 0.05 &&
            bubbleTimer === null &&
            totalTime >= nextAmbientTalkAt
          ) {
            nextAmbientTalkAt = totalTime + 15 + Math.random() * 9;
            if (posX >= 560 && posX <= 790 && posY >= 220 && posY <= 530) {
              showBubble('İşlemci serin çalışıyor.', 'CPU is running cool.', 2600);
            } else if (posX >= 860 && posX <= 1240 && posY >= 180 && posY <= 560) {
              showBubble('Bellek yolları temiz.', 'Memory lanes look clean.', 2600);
            } else if (posX >= 880 && posX <= 1240 && posY >= 560 && posY <= 710) {
              showBubble('SSD tarafı sessiz.', 'SSD bay is quiet.', 2600);
            } else if (posX >= 220 && posX <= 600 && posY >= 490 && posY <= 720) {
              showBubble('BIOS saati yerinde.', 'BIOS clock is steady.', 2600);
            } else {
              const line = pickLine([
                ['Yeni yıl yaklaşıyor!', 'New Year is almost here!'],
                ['Kar yağışı güzelmiş.', 'Nice snowfall today.'],
                ['Şapkam sıcak tutuyor.', 'Santa hat keeps me warm.'],
                ['Devrelerde sorun yok.', 'All traces look good.'],
                ['Bir parça seç, sökeyim.', 'Pick a part and I’ll pull it.'],
              ] as const);
              showBubble(line[0], line[1], 2600);
            }
          }

          // Irregular time-based autonomous action trigger (NOT tied to board zones, NEVER sleeps early or mid-air!)
          if (!isIntroSequence && activeRef.current === null && !onSpinningFan && fanLift < 0.05 && totalTime >= nextAutoAt) {
            const sleepEligible = awakeTime >= 95 && walkedDist >= 1800;
            const sleepChance = sleepEligible ? Math.min(0.8, 0.35 + (awakeTime - 95) * 0.015) : 0;
            let chosen: RobotPhase;
            if (sleepEligible && Math.random() < sleepChance) {
              chosen = 'auto_sleep';
            } else {
              const pool = AUTO_ACTIONS.filter((a) => a !== lastAutoPhase);
              chosen = pool[Math.floor(Math.random() * pool.length)];
            }
            lastAutoPhase = chosen;
            nextAutoAt = totalTime + 16 + Math.random() * 14;
            landmarkYaw = (Math.random() - 0.5) * 0.5;
            if (chosen === 'auto_think' && Math.random() < 0.35) {
              showBubble('Hmm...', 'Hmm...', 2400);
            } else if (chosen === 'auto_wave') {
              soundEngine.playRobotWave();
              if (Math.random() < 0.3) showBubble('Selam!', 'Hey!', 2200);
            }
            setPhase(chosen);
            break;
          }

          const isPaused = pauseTimer > 0;
          if (pauseTimer > 0) pauseTimer -= dt;

          if (!isPaused) {
            const target = ROAM_WAYPOINTS[wpIndex];
            const dx = target.x - posX;
            const dy = target.y - posY;
            const dist = Math.hypot(dx, dy);

            if (dist < 10) {
              // Pick a random next waypoint at least 170px away so every visit takes a fresh route!
              const candidates = ROAM_WAYPOINTS.map((wp, idx) => ({ wp, idx })).filter(
                ({ wp, idx }) =>
                  idx !== wpIndex &&
                  Math.hypot(wp.x - posX, wp.y - posY) >= 170 &&
                  (totalTime >= fanTornadoCooldownUntil || wp.x >= 520)
              );
              const pick = candidates[Math.floor(Math.random() * candidates.length)];
              wpIndex = pick ? pick.idx : (wpIndex + 1) % ROAM_WAYPOINTS.length;
              pauseTimer = 0.8 + Math.random() * 1.4;
            } else {
              const speed = 64 * (1 + 0.42 * fanLift);
              walkedDist += speed * dt;
              updateWrapperTransform(posX + (dx / dist) * speed * dt, posY + (dy / dist) * speed * dt);
              const targetYaw = Math.atan2(dx, dy);
              facingYaw += shortestAngleDelta(facingYaw, targetYaw) * Math.min(1, dt * 7.5);

              walkCycle += dt * 10;
              const roamStepHalf = Math.floor(walkCycle / Math.PI);
              if (roamStepHalf !== lastStepHalf) {
                lastStepHalf = roamStepHalf;
                footprintRef.current?.current?.(posX, posY - 28, facingYaw, roamStepHalf % 2 === 0);
              }
              const walkBounce = Math.abs(Math.sin(walkCycle)) * 0.12;
              const flyY = 1.28 + Math.sin(totalTime * 7.0) * 0.15;
              root.position.y = walkBounce * (1 - fanLift) + flyY * fanLift;
              bodyGroup.scale.set(1, 1, 1);
              bodyGroup.rotation.set(
                0.08 * (1 - fanLift) + 0.34 * fanLift,
                facingYaw,
                Math.sin(walkCycle) * 0.055 * (1 - fanLift) + Math.sin(totalTime * 5.2) * 0.14 * fanLift
              );
              headPivot.rotation.set(
                -0.04 * (1 - fanLift) - 0.22 * fanLift,
                Math.sin(walkCycle * 0.5) * 0.14 * (1 - fanLift),
                0
              );
              antennaPivot.rotation.z =
                Math.sin(walkCycle) * 0.2 * (1 - fanLift) + Math.sin(totalTime * 16) * 0.34 * fanLift;
              leftLeg.rotation.set(
                Math.sin(walkCycle) * 0.54 * (1 - fanLift) + (0.44 + Math.sin(totalTime * 11) * 0.18) * fanLift,
                0,
                0
              );
              rightLeg.rotation.set(
                -Math.sin(walkCycle) * 0.54 * (1 - fanLift) + (0.28 - Math.sin(totalTime * 11) * 0.18) * fanLift,
                0,
                0
              );
              leftArm.rotation.set(
                -Math.sin(walkCycle) * 0.46 * (1 - fanLift) + 0.22 * fanLift,
                0,
                -0.24 * (1 - fanLift) + (-1.42 + Math.sin(totalTime * 8.5) * 0.16) * fanLift
              );
              rightArm.rotation.set(
                Math.sin(walkCycle) * 0.46 * (1 - fanLift) + 0.22 * fanLift,
                0,
                0.24 * (1 - fanLift) + (1.42 - Math.sin(totalTime * 8.5) * 0.16) * fanLift
              );
              contactShadow.scale.setScalar((1 - walkBounce * 0.8) * (1 - fanLift) + 0.56 * fanLift);
              shadowMat.opacity = (0.78 - walkBounce * 1.25) * (1 - fanLift) + 0.28 * fanLift;
            }
          } else {
            const idleY = Math.sin(totalTime * 2.2) * 0.03;
            const flyY = 1.28 + Math.sin(totalTime * 7.0) * 0.15;
            facingYaw += shortestAngleDelta(facingYaw, 0) * Math.min(1, dt * 4.5);
            root.position.y = idleY * (1 - fanLift) + flyY * fanLift;
            bodyGroup.scale.set(1, 1, 1);
            bodyGroup.rotation.set(0.34 * fanLift, facingYaw, Math.sin(totalTime * 5.2) * 0.14 * fanLift);
            headPivot.rotation.set(-0.04 * (1 - fanLift) - 0.22 * fanLift, Math.sin(totalTime * 1.3) * 0.24 * (1 - fanLift), Math.sin(totalTime * 0.85) * 0.05 * (1 - fanLift));
            antennaPivot.rotation.z = Math.sin(totalTime * 2.2) * 0.1 * (1 - fanLift) + Math.sin(totalTime * 16) * 0.34 * fanLift;
            leftLeg.rotation.x *= 0.85;
            rightLeg.rotation.x *= 0.85;
            leftArm.rotation.x *= 0.85;
            rightArm.rotation.x *= 0.85;
            leftArm.rotation.z = -0.22 * (1 - fanLift) + (-1.42 + Math.sin(totalTime * 8.5) * 0.16) * fanLift;
            rightArm.rotation.z = 0.22 * (1 - fanLift) + (1.42 - Math.sin(totalTime * 8.5) * 0.16) * fanLift;
            contactShadow.scale.setScalar((1 - fanLift) + 0.56 * fanLift);
            shadowMat.opacity = 0.8 * (1 - fanLift) + 0.28 * fanLift;
          }

          if (fanLift > 0.08) {
            shockRing.scale.setScalar(0.85 + 0.35 * Math.sin(totalTime * 9));
            ringMat.opacity = 0.24 * fanLift;
          } else {
            ringMat.opacity = 0;
          }

          if (fanLift > 0.25) {
            setMood('waving');
          } else if (totalTime > nextBlink && totalTime < nextBlink + 0.14) {
            setMood('blink');
          } else {
            if (totalTime >= nextBlink + 0.14) nextBlink = totalTime + 2.8 + Math.random() * 2.4;
            setMood('idle');
          }
          break;
        }
      }

      // Update & spawn clearly visible 3-puff 3D cold breath vapor clouds in calm states
      const isCalmBreathPhase =
        phase === 'roaming' ||
        phase === 'auto_sleep' ||
        phase === 'auto_think' ||
        phase === 'auto_wave' ||
        phase === 'auto_salute' ||
        phase === 'auto_shy' ||
        phase === 'auto_grumpy';
      if (isWinterRef.current && isCalmBreathPhase && fanLift < 0.08 && totalTime >= nextBreathAt) {
        nextBreathAt = totalTime + 1.9 + Math.random() * 0.7;
        for (let k = 0; k < 3; k++) {
          const p = breathPool[breathCursor % breathPool.length];
          breathCursor += 1;
          breathOrigin.set(
            (Math.random() - 0.5) * 0.16,
            0.31 + (Math.random() - 0.5) * 0.16,
            0.72 + k * 0.06
          );
          headPivot.localToWorld(breathOrigin);
          const speed = 0.45 + Math.random() * 0.23;
          p.sprite.position.copy(breathOrigin);
          p.sprite.scale.setScalar(0.24);
          p.mat.opacity = 0;
          p.sprite.visible = true;
          p.age = -k * 0.09;
          p.life = 1.6 + Math.random() * 0.25;
          p.active = true;
          p.vx = Math.sin(facingYaw) * speed + (Math.random() - 0.5) * 0.12;
          p.vy = 0.52 + Math.random() * 0.2;
          p.vz = Math.cos(facingYaw) * speed + (Math.random() - 0.5) * 0.12;
        }
      }

      for (let i = 0; i < breathPool.length; i++) {
        const p = breathPool[i];
        if (!p.active) continue;
        p.age += dt;
        if (p.age < 0) continue;
        const u = p.age / p.life;
        if (u >= 1) {
          p.active = false;
          p.sprite.visible = false;
          continue;
        }
        p.sprite.position.x += p.vx * dt;
        p.sprite.position.y += p.vy * dt;
        p.sprite.position.z += p.vz * dt;
        const s = 0.24 + (0.86 - 0.24) * Math.pow(u, 0.85);
        p.sprite.scale.setScalar(s);
        const env = u < 0.14 ? u / 0.14 : Math.pow(1 - (u - 0.14) / 0.86, 1.15);
        p.mat.opacity = env * 0.86;
      }

      renderer.render(scene, camera);
    };

    rafId = requestAnimationFrame(animate);

    return () => {
      if (bubbleTimer !== null) {
        window.clearTimeout(bubbleTimer);
        bubbleTimer = null;
      }
      cancelAnimationFrame(rafId);
      breathPool.forEach((p) => {
        scene.remove(p.sprite);
        p.mat.dispose();
      });
      breathTex.dispose();
      robotRig.dispose();
      renderer.dispose();
      shadowTex.dispose();
      envTex.dispose();
    };
  }, [bootCycle]);

  // Deliberate Hover-Petting Detector (requires genuine back-and-forth strokes over upper body/helmet!)
  const handleHoverPetMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.buttons !== 0) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const relY = (e.clientY - rect.top) / Math.max(1, rect.height);
    if (relY > 0.68) return;

    const nowMs = performance.now();
    const tr = petTrackerRef.current;

    if (nowMs - tr.lastMoveAt > 850) {
      tr.reversals = 0;
      tr.travel = 0;
      tr.lastDir = 0;
      tr.lastX = e.clientX;
      tr.lastMoveAt = nowMs;
      return;
    }

    const dx = e.clientX - tr.lastX;
    if (Math.abs(dx) >= 4) {
      const dir = dx > 0 ? 1 : -1;
      tr.travel += Math.abs(dx);
      if (tr.lastDir !== 0 && dir !== tr.lastDir) {
        tr.reversals += 1;
      }
      tr.lastDir = dir;
      tr.lastX = e.clientX;
      tr.lastMoveAt = nowMs;

      if (tr.reversals >= 2 && tr.travel >= 75) {
        tr.reversals = 0;
        tr.travel = 0;
        interactionRef.current?.pet();
        if (nowMs - tr.lastPurrAt > 1400) {
          tr.lastPurrAt = nowMs;
          soundEngine.playRobotPurr();
        }
      }
    }
  };

  // Deliberate Hold/Drag Grab + Crisp Slap/Combo Handler (quick clicks anywhere ALWAYS slap!)
  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.stopPropagation();
    const tr = petTrackerRef.current;
    tr.reversals = 0;
    tr.travel = 0;
    tr.lastDir = 0;
    const targetEl = e.currentTarget;
    targetEl.setPointerCapture(e.pointerId);

    const toBoardCoords = (cx: number, cy: number) => {
      const boardRect = wrapperRef.current?.parentElement?.getBoundingClientRect();
      const s = scaleRef.current || 1;
      if (!boardRect) return { x: 670, y: 380 };
      return { x: (cx - boardRect.left) / s, y: (cy - boardRect.top) / s };
    };

    const startClientX = e.clientX;
    const startClientY = e.clientY;
    let lastClientX = startClientX;
    let lastClientY = startClientY;
    let lastTimeMs = performance.now();
    let isDragging = false;
    const rect = targetEl.getBoundingClientRect();
    const hitRatio = Math.max(-1, Math.min(1, (e.clientX - (rect.left + rect.width / 2)) / 32));

    const samples: { x: number; y: number; t: number }[] = [
      { x: startClientX, y: startClientY, t: lastTimeMs },
    ];

    const holdTimer = window.setTimeout(() => {
      if (!isDragging) {
        isDragging = true;
        const pt = toBoardCoords(lastClientX, lastClientY);
        interactionRef.current?.startGrabAt(pt.x, pt.y);
      }
    }, 320);

    const onMove = (ev: PointerEvent) => {
      const nowMs = performance.now();
      const totalDist = Math.hypot(ev.clientX - startClientX, ev.clientY - startClientY);
      if (!isDragging && totalDist > 14) {
        window.clearTimeout(holdTimer);
        isDragging = true;
        const pt = toBoardCoords(ev.clientX, ev.clientY);
        interactionRef.current?.startGrabAt(pt.x, pt.y);
      }
      if (isDragging) {
        const s = scaleRef.current || 1;
        const dtSec = Math.max(0.016, (nowMs - lastTimeMs) / 1000);
        const vxBoard = (ev.clientX - lastClientX) / s / dtSec;
        const pt = toBoardCoords(ev.clientX, ev.clientY);
        interactionRef.current?.moveGrabTo(pt.x, pt.y, vxBoard);
        samples.push({ x: ev.clientX, y: ev.clientY, t: nowMs });
        while (samples.length > 2 && nowMs - samples[0].t > 140) {
          samples.shift();
        }
      }
      lastClientX = ev.clientX;
      lastClientY = ev.clientY;
      lastTimeMs = nowMs;
    };

    const onUp = (ev: PointerEvent) => {
      window.clearTimeout(holdTimer);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
      try {
        targetEl.releasePointerCapture(ev.pointerId);
      } catch {
        // ignore
      }

      if (isDragging) {
        const s = scaleRef.current || 1;
        const nowMs = performance.now();
        // If user stopped moving before releasing (>130ms idle), velocity is 0 (drops straight down!)
        const latest = samples[samples.length - 1];
        if (!latest || nowMs - latest.t > 130) {
          interactionRef.current?.endGrab(0, 0);
        } else {
          const oldest = samples[0];
          const dtSec = Math.max(0.025, (latest.t - oldest.t) / 1000);
          const vxBoard = (latest.x - oldest.x) / s / dtSec;
          const vyBoard = (latest.y - oldest.y) / s / dtSec;
          interactionRef.current?.endGrab(vxBoard, vyBoard);
        }
      } else {
        interactionRef.current?.slap(hitRatio);
      }
    };

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
  };

  return (
    <div
      ref={wrapperRef}
      className="absolute left-0 top-0 select-none will-change-transform"
      style={{
        width: 300,
        height: 340,
        zIndex: isModalOpen ? 38 : 44,
        pointerEvents: 'none',
        opacity: 1,
        filter: isModalOpen ? 'brightness(0.32)' : 'none',
        transition: 'filter 320ms ease',
      }}
    >
      {/* Interactive Hitbox: Stroke left-right to pet (♥ ♥), Tap to slap, Drag to lift by butt & throw! */}
      <div
        role="button"
        tabIndex={0}
        onPointerMove={handleHoverPetMove}
        onPointerDown={handlePointerDown}
        aria-label={
          lang === 'tr'
            ? '3D Mini Robot — Okşa, Vur veya Ayağından Tutup Sallandır'
            : '3D Mini Robot — Pet, Slap, or Hang by Ankle & Throw'
        }
        className="absolute cursor-grab active:cursor-grabbing focus:outline-none"
        style={{
          left: 88,
          top: 138,
          width: 124,
          height: 146,
          pointerEvents: isModalOpen ? 'none' : 'auto',
          touchAction: 'none',
        }}
      />

      {/* Organic White Comic Speech Balloon with Seamless Curved Tail */}
      <AnimatePresence>
        {bubbleText && !isModalOpen && (
          <motion.div
            initial={{ opacity: 0, y: 6, scale: 0.78 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 3, scale: 0.85 }}
            transition={{ type: 'spring', stiffness: 420, damping: 24 }}
            className="absolute top-[106px] left-[54%] -translate-x-1/2 pointer-events-none select-none"
            style={{
              transformOrigin: '28% 100%',
              filter: 'drop-shadow(0 4px 10px rgba(0, 0, 0, 0.34))',
            }}
          >
            <div
              className="relative px-3.5 py-1.5 whitespace-nowrap text-[#171c19] font-semibold text-[11.5px] tracking-[-0.01em] leading-none"
              style={{
                backgroundColor: '#f5f6f2',
                border: '1.6px solid #181e1b',
                borderRadius: '15px 17px 16px 13px',
                fontFamily: "'Plus Jakarta Sans', system-ui, sans-serif",
              }}
            >
              {bubbleText}
              {/* 2px bridge hiding border seam between balloon body and curved tail */}
              <span
                className="absolute left-[24%] -bottom-[1px] w-[13px] h-[3px]"
                style={{ backgroundColor: '#f5f6f2' }}
              />
              <svg
                width="18"
                height="13"
                viewBox="0 0 18 13"
                className="absolute left-[22%] -bottom-[11px] overflow-visible"
                aria-hidden="true"
              >
                <path
                  d="M 3 0 C 3 5, 1 9, 0 12 C 6 11, 11 6, 14 0 Z"
                  fill="#f5f6f2"
                />
                <path
                  d="M 3 0 C 3 5, 1 9, 0 12 C 6 11, 11 6, 14 0"
                  fill="none"
                  stroke="#181e1b"
                  strokeWidth="1.65"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Persistent Animated Zzz Sleep Balloon (stays until user touches him!) */}
      <AnimatePresence>
        {isSleeping && !isModalOpen && (
          <motion.div
            initial={{ opacity: 0, y: 6, scale: 0.78 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 3, scale: 0.85 }}
            transition={{ type: 'spring', stiffness: 360, damping: 24 }}
            className="absolute top-[114px] left-[58%] -translate-x-1/2 pointer-events-none select-none"
            style={{
              transformOrigin: '24% 100%',
              filter: 'drop-shadow(0 4px 10px rgba(0, 0, 0, 0.34))',
            }}
          >
            <div
              className="relative px-3.5 py-1.5 whitespace-nowrap text-[#171c19] font-bold text-[12px] tracking-[0.04em] leading-none flex items-end gap-[2px]"
              style={{
                backgroundColor: '#f5f6f2',
                border: '1.6px solid #181e1b',
                borderRadius: '15px 17px 16px 13px',
                fontFamily: "'Plus Jakarta Sans', system-ui, sans-serif",
              }}
            >
              {(['z', 'z', 'Z'] as const).map((ch, idx) => (
                <motion.span
                  key={idx}
                  animate={{ y: [0, -3 - idx * 0.8, 0], opacity: [0.55, 1, 0.55] }}
                  transition={{
                    duration: 1.9,
                    repeat: Infinity,
                    ease: 'easeInOut',
                    delay: idx * 0.32,
                  }}
                  style={{ fontSize: `${10.5 + idx * 1.6}px` }}
                >
                  {ch}
                </motion.span>
              ))}
              <span
                className="absolute left-[22%] -bottom-[1px] w-[13px] h-[3px]"
                style={{ backgroundColor: '#f5f6f2' }}
              />
              <svg
                width="18"
                height="13"
                viewBox="0 0 18 13"
                className="absolute left-[20%] -bottom-[11px] overflow-visible"
                aria-hidden="true"
              >
                <path d="M 3 0 C 3 5, 1 9, 0 12 C 6 11, 11 6, 14 0 Z" fill="#f5f6f2" />
                <path
                  d="M 3 0 C 3 5, 1 9, 0 12 C 6 11, 11 6, 14 0"
                  fill="none"
                  stroke="#181e1b"
                  strokeWidth="1.65"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Unclipped Supersampled 3D WebGL Canvas */}
      <div ref={mountRef} className="w-full h-full pointer-events-none" />
    </div>
  );
};
