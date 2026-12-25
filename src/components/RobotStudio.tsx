import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import {
  buildAstroRobot,
  createNeutralStudioEnvMap,
  createSoftShadowTexture,
  type FaceMood,
} from './robotModel';

type StudioPose =
  | 'idle'
  | 'walk'
  | 'wave'
  | 'pet'
  | 'grab'
  | 'screwdriver'
  | 'ic_pull'
  | 'fall_back'
  | 'get_up'
  | 'jump'
  | 'hover'
  | 'dance'
  | 'shy'
  | 'surprised'
  | 'sleep'
  | 'think'
  | 'clap'
  | 'grumpy'
  | 'salute';

interface RobotStudioProps {
  onBack: () => void;
}

const POSE_LIST: { id: StudioPose; label: string }[] = [
  { id: 'idle', label: 'Durma' },
  { id: 'walk', label: 'Yürüme' },
  { id: 'wave', label: 'El Sallama' },
  { id: 'pet', label: 'Okşanma' },
  { id: 'grab', label: 'Ayağından Tutulma' },
  { id: 'fall_back', label: 'Ayaktan Düşme' },
  { id: 'get_up', label: 'Yerden Kalkma' },
  { id: 'screwdriver', label: 'Tornavida' },
  { id: 'ic_pull', label: 'Çip Sökme' },
  { id: 'jump', label: 'Zıplama' },
  { id: 'hover', label: 'Süzülme' },
  { id: 'dance', label: 'Dans' },
  { id: 'shy', label: 'Utangaç' },
  { id: 'surprised', label: 'Şaşırma' },
  { id: 'sleep', label: 'Uyku' },
  { id: 'think', label: 'Düşünme' },
  { id: 'clap', label: 'Alkış' },
  { id: 'grumpy', label: 'Mızmız' },
  { id: 'salute', label: 'Selam' },
];

const MOOD_LIST: { id: FaceMood; label: string }[] = [
  { id: 'idle', label: 'Normal' },
  { id: 'waving', label: 'Gülümseme' },
  { id: 'hearts', label: 'Kalp ♥' },
  { id: 'stunned', label: 'Şaşkın' },
  { id: 'shaking', label: 'Sersem' },
  { id: 'strain', label: 'Zorlanma' },
  { id: 'grabbed', label: 'Tutulmuş' },
  { id: 'ko', label: 'K.O.' },
];

interface PoseState {
  by: number;
  bz: number;
  brx: number;
  bry: number;
  brz: number;
  bsx: number;
  bsy: number;
  bsz: number;
  hrx: number;
  hry: number;
  hrz: number;
  ax: number;
  az: number;
  lax: number;
  lay: number;
  laz: number;
  lazPos: number;
  lex: number;
  lez: number;
  rax: number;
  ray: number;
  raz: number;
  rayPos: number;
  razPos: number;
  rex: number;
  rez: number;
  llx: number;
  llz: number;
  rlx: number;
  rlz: number;
}

const createNeutralPose = (): PoseState => ({
  by: 0,
  bz: 0,
  brx: 0,
  bry: 0,
  brz: 0,
  bsx: 1,
  bsy: 1,
  bsz: 1,
  hrx: 0,
  hry: 0,
  hrz: 0,
  ax: 0,
  az: 0,
  lax: 0,
  lay: 0,
  laz: -0.26,
  lazPos: 0,
  lex: 0,
  lez: 0,
  rax: 0,
  ray: 0,
  raz: 0.26,
  rayPos: 0.875,
  razPos: 0,
  rex: 0,
  rez: 0,
  llx: 0,
  llz: 0,
  rlx: 0,
  rlz: 0,
});

export const RobotStudio: React.FC<RobotStudioProps> = ({ onBack }) => {
  const mountRef = useRef<HTMLDivElement>(null);
  const [pose, setPose] = useState<StudioPose>('idle');
  const [mood, setMood] = useState<FaceMood>('idle');
  const [autoRotate, setAutoRotate] = useState(false);
  const [wireframe, setWireframe] = useState(false);
  const [showGrid, setShowGrid] = useState(true);

  const poseRef = useRef<StudioPose>(pose);
  const moodRef = useRef<FaceMood>(mood);
  const autoRotateRef = useRef(autoRotate);
  const wireframeRef = useRef(wireframe);
  const showGridRef = useRef(showGrid);

  const orbitRef = useRef({
    theta: 0.35,
    phi: 1.28,
    radius: 5.05,
    targetY: 1.06,
    isDragging: false,
    lastX: 0,
    lastY: 0,
  });

  useEffect(() => {
    poseRef.current = pose;
    if (pose === 'pet' || pose === 'shy') setMood('hearts');
    else if (pose === 'wave' || pose === 'jump' || pose === 'dance' || pose === 'clap') setMood('waving');
    else if (pose === 'grab') setMood('grabbed');
    else if (pose === 'screwdriver' || pose === 'ic_pull' || pose === 'grumpy' || pose === 'get_up') setMood('strain');
    else if (pose === 'fall_back') setMood('crashed');
    else if (pose === 'surprised') setMood('stunned');
    else if (pose === 'sleep') setMood('blink');
    else setMood('idle');
  }, [pose]);

  useEffect(() => {
    moodRef.current = mood;
  }, [mood]);

  useEffect(() => {
    autoRotateRef.current = autoRotate;
  }, [autoRotate]);

  useEffect(() => {
    wireframeRef.current = wireframe;
  }, [wireframe]);

  useEffect(() => {
    showGridRef.current = showGrid;
  }, [showGrid]);

  const setCameraPreset = (theta: number, phi: number, radius: number, targetY = 1.06) => {
    setAutoRotate(false);
    orbitRef.current.theta = theta;
    orbitRef.current.phi = phi;
    orbitRef.current.radius = radius;
    orbitRef.current.targetY = targetY;
  };

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x111513);

    const camera = new THREE.PerspectiveCamera(
      34,
      container.clientWidth / Math.max(1, container.clientHeight),
      0.1,
      100
    );

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      powerPreference: 'high-performance',
    });
    renderer.setPixelRatio(
      window.innerWidth < 768
        ? Math.min(window.devicePixelRatio || 1, 2)
        : Math.min(window.devicePixelRatio || 2, 2.5)
    );
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.1;
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const envTex = createNeutralStudioEnvMap(renderer);
    scene.environment = envTex;

    const hemi = new THREE.HemisphereLight(0xffffff, 0x26322b, 1.15);
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(0xffffff, 1.8);
    keyLight.position.set(3.5, 6.2, 5.0);
    scene.add(keyLight);

    const fillLight = new THREE.DirectionalLight(0xdbeafe, 0.75);
    fillLight.position.set(-4.2, 2.6, 3.6);
    scene.add(fillLight);

    const rimLight = new THREE.DirectionalLight(0xc8a85b, 0.85);
    rimLight.position.set(-1.5, 4.0, -5.0);
    scene.add(rimLight);

    const grid = new THREE.GridHelper(10, 20, 0x3b4d42, 0x202924);
    grid.position.y = 0;
    scene.add(grid);

    const plinth = new THREE.Mesh(
      new THREE.CylinderGeometry(1.45, 1.55, 0.06, 96),
      new THREE.MeshStandardMaterial({
        color: 0x171c19,
        roughness: 0.45,
        metalness: 0.35,
      })
    );
    plinth.position.y = -0.032;
    scene.add(plinth);

    const plinthRing = new THREE.Mesh(
      new THREE.RingGeometry(1.42, 1.46, 96),
      new THREE.MeshBasicMaterial({
        color: 0xc8a85b,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.55,
      })
    );
    plinthRing.rotation.x = -Math.PI / 2;
    plinthRing.position.y = 0.002;
    scene.add(plinthRing);

    const shadowTex = createSoftShadowTexture();
    const contactShadow = new THREE.Mesh(
      new THREE.PlaneGeometry(1.75, 1.35),
      new THREE.MeshBasicMaterial({
        map: shadowTex,
        transparent: true,
        opacity: 0.85,
        depthWrite: false,
      })
    );
    contactShadow.rotation.x = -Math.PI / 2;
    contactShadow.position.set(0.03, 0.006, -0.02);
    scene.add(contactShadow);

    const robot = buildAstroRobot(renderer, moodRef.current);
    scene.add(robot.root);

    const onResize = () => {
      if (!container) return;
      const w = container.clientWidth;
      const h = Math.max(1, container.clientHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', onResize);

    // Persistent pose state for silky-smooth exponential damping between ALL 19 poses!
    const cur: PoseState = createNeutralPose();

    let rafId = 0;
    let t = 0;
    let poseTime = 0;
    let lastPose: StudioPose = poseRef.current;
    let prev = performance.now();

    const animate = (now: number) => {
      rafId = requestAnimationFrame(animate);
      const dt = Math.min(0.05, (now - prev) / 1000);
      prev = now;
      t += dt;

      if (poseRef.current !== lastPose) {
        poseTime = 0;
        lastPose = poseRef.current;
      } else {
        poseTime += dt;
      }

      grid.visible = showGridRef.current;
      const wf = wireframeRef.current;
      robot.materials.matWhite.wireframe = wf;
      robot.materials.matWhiteTrim.wireframe = wf;
      robot.materials.matBlue.wireframe = wf;
      robot.materials.matJoint.wireframe = wf;
      robot.materials.matChrome.wireframe = wf;
      robot.materials.matDark.wireframe = wf;
      robot.setMood(moodRef.current);

      if (autoRotateRef.current && !orbitRef.current.isDragging) {
        orbitRef.current.theta += dt * 0.55;
      }
      const { theta, phi, radius, targetY } = orbitRef.current;
      camera.position.set(
        radius * Math.sin(phi) * Math.sin(theta),
        targetY + radius * Math.cos(phi),
        radius * Math.sin(phi) * Math.cos(theta)
      );
      camera.lookAt(0, targetY, 0);

      const tgt: PoseState = createNeutralPose();
      tgt.az = Math.sin(t * 2.4) * 0.08;

      const currentPose = poseRef.current;
      let showSd = false;
      let showPuller = false;

      // Remember Three.js right-hand rule for downward arms (0,-1,0):
      // leftArm.rotation.z < 0 swings OUTWARD LEFT (-X)
      // rightArm.rotation.z > 0 swings OUTWARD RIGHT (+X)
      if (currentPose === 'idle') {
        const b = Math.sin(t * 2.1);
        tgt.by = b * 0.025;
        tgt.bsy = 1 + b * 0.015;
        tgt.bsx = 1 - b * 0.01;
        tgt.bsz = 1 - b * 0.01;
        tgt.laz = -0.26 - b * 0.035;
        tgt.raz = 0.26 + b * 0.035;
        tgt.hry = Math.sin(t * 1.05) * 0.09;
      } else if (currentPose === 'walk') {
        const s = Math.sin(t * 7.8);
        tgt.by = Math.abs(Math.cos(t * 7.8)) * 0.075;
        tgt.brx = 0.12;
        tgt.llx = s * 0.64;
        tgt.rlx = -s * 0.64;
        tgt.lax = -s * 0.58;
        tgt.rax = s * 0.58;
        tgt.laz = -0.28;
        tgt.raz = 0.28;
        tgt.hrz = Math.sin(t * 3.9) * 0.06;
      } else if (currentPose === 'wave') {
        tgt.by = Math.abs(Math.sin(t * 3.8)) * 0.04;
        tgt.brz = Math.sin(t * 3.8) * 0.04;
        tgt.laz = -0.26;
        // High, clear, visible right-hand wave cleanly OUTSIDE the helmet with articulated forearm!
        tgt.rax = -0.2;
        tgt.raz = 2.28 + Math.sin(t * 7.8) * 0.16;
        tgt.rez = 0.36 + Math.sin(t * 7.8) * 0.34;
        tgt.hrz = -0.09;
        tgt.az = Math.sin(t * 7.8) * 0.16;
      } else if (currentPose === 'pet') {
        const sway = Math.sin(t * 3.6);
        tgt.by = Math.abs(sway) * 0.024;
        tgt.brz = sway * 0.085;
        tgt.hrz = sway * 0.14;
        tgt.hrx = -0.06;
        tgt.laz = -0.32 + sway * 0.05;
        tgt.raz = 0.32 + sway * 0.05;
        tgt.az = sway * 0.22;
      } else if (currentPose === 'grab') {
        // Upside-down single-ankle pendulum hang (right leg held straight, left leg kicks playfully!)
        const swing = Math.sin(t * 2.5) * 0.2;
        const swingLag = Math.sin(t * 2.5 - 0.55) * 0.22;
        tgt.by = 2.08 + Math.sin(t * 2.5) * 0.03;
        tgt.brx = 0.08;
        tgt.brz = Math.PI + swing;
        tgt.rlx = 0;
        tgt.rlz = 0;
        tgt.llx = -0.52 + Math.sin(t * 5.2) * 0.28;
        tgt.llz = -0.42;
        tgt.lax = -0.22;
        tgt.rax = -0.22;
        tgt.laz = -2.72 - swingLag * 0.55;
        tgt.raz = 2.72 - swingLag * 0.55;
        tgt.hrx = 0.12;
        tgt.hry = Math.sin(t * 4.2) * 0.22;
        tgt.hrz = -swing * 0.45;
        tgt.az = -swing * 1.45;
      } else if (currentPose === 'screwdriver') {
        showSd = true;
        const micro = Math.sin(t * 10) * 0.03;
        tgt.brx = 0.2;
        tgt.hrx = 0.18;
        tgt.hry = 0.14;
        tgt.rax = -1.02 + micro;
        tgt.ray = -0.18;
        tgt.raz = 0.32;
        tgt.lax = -0.58;
        tgt.laz = -0.32;
        robot.screwdriver.rotation.x = -0.2;
        robot.sdSpin.rotation.y = t * 14;
      } else if (currentPose === 'ic_pull') {
        showPuller = true;
        const tug = Math.sin(t * 6.5) * 0.11;
        tgt.by = Math.max(0, tug * 0.45);
        tgt.brx = -0.1 + tug;
        tgt.rax = -1.12 - tug;
        tgt.raz = 0.26;
        tgt.lax = -0.82 - tug;
        tgt.laz = -0.28;
      } else if (currentPose === 'fall_back') {
        // Physically grounded 4-stage ankle-drop landing flat ON HIS BACK (centered on plinth, y=0.423, bz=0.58!)
        const pt = poseTime % 3.1;
        if (pt < 0.34) {
          // 1. Hold & Slip upside-down by right ankle
          const w = Math.sin(pt * 14) * 0.08;
          tgt.by = 2.04;
          tgt.bz = 0;
          tgt.brx = 0.08;
          tgt.brz = Math.PI + w;
          tgt.rlx = 0;
          tgt.rlz = 0;
          tgt.llx = -0.48 + Math.sin(pt * 12) * 0.16;
          tgt.llz = -0.38;
          tgt.lax = -0.18;
          tgt.rax = -0.18;
          tgt.laz = -2.7;
          tgt.raz = 2.7;
          tgt.hrx = 0.12;
          robot.setMood('grabbed');
        } else if (pt < 0.76) {
          // 2. Quadratic gravity free-fall & untwist onto back
          const u = (pt - 0.34) / 0.42;
          const g = u * u;
          tgt.by = 2.04 + (0.423 - 2.04) * g;
          tgt.bz = 0.58 * u;
          tgt.brx = 0.08 + (-1.46 - 0.08) * u;
          tgt.brz = Math.PI * (1 - u);
          tgt.lax = -0.35;
          tgt.rax = -0.35;
          tgt.laz = -2.2 + 1.2 * u;
          tgt.raz = 2.2 - 1.2 * u;
          tgt.llx = -0.25 + 0.3 * u;
          tgt.rlx = -0.25 + 0.3 * u;
          tgt.hrx = 0.18;
          robot.setMood('falling');
        } else if (pt < 1.16) {
          // 3. Weighty back impact + 0.08s delayed knee/heel & arm slap-down onto plinth
          const elapsed = pt - 0.76;
          const thudBounce = elapsed < 0.15 ? Math.sin((elapsed / 0.15) * Math.PI) * 0.075 : 0;
          const sq = elapsed < 0.14 ? Math.sin((elapsed / 0.14) * Math.PI) : 0;
          const slap = Math.min(1, Math.max(0, (elapsed - 0.08) / 0.24));
          const slapEase = 1 - Math.pow(1 - slap, 2);
          tgt.by = 0.423 + thudBounce;
          tgt.bz = 0.58;
          tgt.bsx = 1 + 0.14 * sq;
          tgt.bsy = 1 - 0.14 * sq;
          tgt.bsz = 1 + 0.1 * sq;
          tgt.brx = -1.46;
          tgt.brz = 0;
          tgt.llx = 0.05 + (0.82 - 0.05) * slapEase;
          tgt.rlx = 0.05 + (0.78 - 0.05) * slapEase;
          tgt.llz = -0.14 * slapEase;
          tgt.rlz = 0.14 * slapEase;
          tgt.lax = -0.35 + (1.02 + 0.35) * slapEase;
          tgt.rax = -0.35 + (1.02 + 0.35) * slapEase;
          tgt.laz = -1.0 + (-0.78 + 1.0) * slapEase;
          tgt.raz = 1.0 + (0.78 - 1.0) * slapEase;
          tgt.hrx = 0.12;
          tgt.az = Math.sin(elapsed * 26) * 0.45 * Math.exp(-elapsed * 5);
          robot.setMood('crashed');
        } else {
          // 4. Dizzy rest flat ON HIS BACK (helmet, backpack, bent-knee heels & gloves grounded!)
          const rest = pt - 1.16;
          const damp = Math.exp(-rest * 1.4);
          tgt.by = 0.423;
          tgt.bz = 0.58;
          tgt.brx = -1.46;
          tgt.brz = 0;
          tgt.llx = 0.82;
          tgt.rlx = 0.78;
          tgt.llz = -0.14;
          tgt.rlz = 0.14;
          tgt.lax = 1.02;
          tgt.rax = 1.02;
          tgt.laz = -0.78;
          tgt.raz = 0.78;
          tgt.hrx = 0.12;
          tgt.hry = Math.sin(rest * 3.8) * 0.18 * (0.4 + 0.6 * damp);
          tgt.hrz = Math.sin(rest * 5.2) * 0.08 * damp;
          tgt.az = Math.sin(rest * 7.5) * 0.16 * damp;
          robot.setMood('shaking');
        }
      } else if (currentPose === 'get_up') {
        // Biomechanical 4-stage recovery: back rest -> hand/knee plant -> sit-up -> forward crouch rock -> stand!
        const pt = poseTime % 3.2;
        if (pt < 0.55) {
          // 1. Groggy wake, tuck chin, draw hands & knees in
          const u = pt / 0.55;
          const ease = u * u * (3 - 2 * u);
          tgt.by = 0.423;
          tgt.bz = 0.58;
          tgt.brx = -1.46;
          tgt.hrx = 0.12 + 0.3 * ease;
          tgt.llx = 0.82 + 0.14 * ease;
          tgt.rlx = 0.78 + 0.14 * ease;
          tgt.llz = -0.14;
          tgt.rlz = 0.14;
          tgt.lax = 1.02;
          tgt.rax = 1.02;
          tgt.laz = -0.78 + 0.33 * ease;
          tgt.raz = 0.78 - 0.33 * ease;
          robot.setMood('strain');
        } else if (pt < 1.3) {
          // 2. Push hands behind hips to sit up halfway onto pelvis
          const u = (pt - 0.55) / 0.75;
          const ease = u < 0.5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2;
          tgt.by = 0.423 + (0.16 - 0.423) * ease;
          tgt.bz = 0.58 + (0.28 - 0.58) * ease;
          tgt.brx = -1.46 + (-0.58 + 1.46) * ease;
          tgt.hrx = 0.42 + (0.28 - 0.42) * ease;
          tgt.llx = 0.96 + (0.58 - 0.96) * ease;
          tgt.rlx = 0.92 + (0.54 - 0.92) * ease;
          tgt.llz = -0.12;
          tgt.rlz = 0.12;
          tgt.lax = 1.02 + (0.88 - 1.02) * ease;
          tgt.rax = 1.02 + (0.88 - 1.02) * ease;
          tgt.laz = -0.45;
          tgt.raz = 0.45;
          robot.setMood('strain');
        } else if (pt < 2.15) {
          // 3. Forward momentum rock-up into crouch & push smoothly to stand
          const u = (pt - 1.3) / 0.85;
          if (u < 0.5) {
            const c = u / 0.5;
            const ce = c < 0.5 ? 2 * c * c : 1 - Math.pow(-2 * c + 2, 2) / 2;
            tgt.by = 0.16 * (1 - ce);
            tgt.bz = 0.28 * (1 - ce);
            tgt.brx = -0.58 + (0.34 + 0.58) * ce;
            tgt.hrx = 0.28 * (1 - ce) - 0.16 * ce;
            tgt.lax = 0.88 + (-0.85 - 0.88) * ce;
            tgt.rax = 0.88 + (-0.85 - 0.88) * ce;
            tgt.laz = -0.45 + 0.1 * ce;
            tgt.raz = 0.45 - 0.1 * ce;
            tgt.llx = 0.58 + (-0.38 - 0.58) * ce;
            tgt.rlx = 0.54 + (-0.38 - 0.54) * ce;
          } else {
            const st = (u - 0.5) / 0.5;
            const se = st * st * (3 - 2 * st);
            tgt.by = 0;
            tgt.bz = 0;
            tgt.brx = 0.34 * (1 - se);
            tgt.hrx = -0.16 * (1 - se);
            tgt.lax = -0.85 * (1 - se);
            tgt.rax = -0.85 * (1 - se);
            tgt.laz = -0.35 + (-0.26 + 0.35) * se;
            tgt.raz = 0.35 + (0.26 - 0.35) * se;
            tgt.llx = -0.38 * (1 - se);
            tgt.rlx = -0.38 * (1 - se);
          }
          robot.setMood('strain');
        } else {
          // 4. Stand tall, shake dizziness off & settle
          const u = (pt - 2.15) / 1.05;
          const damp = Math.exp(-u * 3.8);
          tgt.by = Math.sin(u * Math.PI * 2) * 0.015;
          tgt.bz = 0;
          tgt.hry = Math.sin(u * Math.PI * 5) * 0.34 * damp;
          tgt.az = Math.sin(u * Math.PI * 6) * 0.3 * damp;
          robot.setMood(u < 0.6 ? 'shaking' : 'idle');
        }
      } else if (currentPose === 'jump') {
        // Soft squash-and-stretch anticipation + joyful vertical hop
        const cycle = (t * 1.15) % 1;
        if (cycle < 0.2) {
          const sq = Math.sin((cycle / 0.2) * Math.PI);
          tgt.bsx = 1 + sq * 0.12;
          tgt.bsy = 1 - sq * 0.14;
          tgt.bsz = 1 + sq * 0.12;
          tgt.lax = 0.35;
          tgt.rax = 0.35;
          tgt.laz = -0.45;
          tgt.raz = 0.45;
        } else if (cycle < 0.72) {
          const air = Math.sin(((cycle - 0.2) / 0.52) * Math.PI);
          tgt.by = air * 0.62;
          tgt.bsx = 1 - air * 0.06;
          tgt.bsy = 1 + air * 0.09;
          tgt.bsz = 1 - air * 0.06;
          tgt.laz = -2.25;
          tgt.raz = 2.25;
          tgt.llx = -air * 0.28;
          tgt.rlx = -air * 0.28;
          tgt.hrx = -air * 0.12;
        } else {
          const ld = Math.sin(((cycle - 0.72) / 0.28) * Math.PI);
          tgt.bsx = 1 + ld * 0.09;
          tgt.bsy = 1 - ld * 0.1;
          tgt.bsz = 1 + ld * 0.09;
          tgt.laz = -0.32;
          tgt.raz = 0.32;
        }
      } else if (currentPose === 'hover') {
        const bob = Math.sin(t * 2.4);
        tgt.by = 0.44 + bob * 0.09;
        tgt.brx = 0.16 + Math.sin(t * 1.5) * 0.04;
        tgt.hrx = -0.14;
        tgt.llx = 0.28 + Math.sin(t * 2.4) * 0.08;
        tgt.rlx = 0.22 - Math.sin(t * 2.4) * 0.08;
        tgt.laz = -0.58 + bob * 0.06;
        tgt.raz = 0.58 - bob * 0.06;
      } else if (currentPose === 'dance') {
        const beat = Math.sin(t * 5.2);
        const half = Math.sin(t * 2.6);
        tgt.by = Math.abs(beat) * 0.1;
        tgt.brz = half * 0.11;
        tgt.bry = half * 0.18;
        tgt.hrz = -half * 0.12;
        tgt.hry = Math.sin(t * 2.6) * 0.14;
        tgt.laz = -0.85 - beat * 0.85;
        tgt.raz = 0.85 - beat * 0.85;
        tgt.llz = -half * 0.08;
        tgt.rlz = -half * 0.08;
      } else if (currentPose === 'shy') {
        const wiggle = Math.sin(t * 3.0);
        tgt.brx = 0.06;
        tgt.bry = wiggle * 0.12;
        tgt.hrx = 0.18 + Math.abs(wiggle) * 0.05;
        tgt.hrz = wiggle * 0.16;
        tgt.lax = -0.52;
        tgt.laz = -0.18;
        tgt.rax = -0.52;
        tgt.raz = 0.18;
        tgt.llz = 0.04 + wiggle * 0.04;
        tgt.rlz = -0.04 + wiggle * 0.04;
      } else if (currentPose === 'surprised') {
        const shock = Math.abs(Math.sin(t * 4.0));
        tgt.by = shock * 0.12;
        tgt.brx = -0.12;
        tgt.hrx = -0.16;
        tgt.laz = -1.75 - shock * 0.18;
        tgt.raz = 1.75 + shock * 0.18;
        tgt.llx = -0.14;
        tgt.rlx = 0.1;
      } else if (currentPose === 'sleep') {
        const breath = Math.sin(t * 1.15);
        tgt.by = breath * 0.015;
        tgt.bsy = 1 + breath * 0.025;
        tgt.bsx = 1 - breath * 0.012;
        tgt.bsz = 1 - breath * 0.012;
        tgt.hrx = 0.28 + Math.sin(t * 0.9) * 0.07;
        tgt.hrz = 0.14;
        tgt.laz = -0.2;
        tgt.raz = 0.2;
        tgt.az = -0.14 + breath * 0.04;
      } else if (currentPose === 'think') {
        tgt.hrx = -0.06;
        tgt.hry = -0.18 + Math.sin(t * 1.4) * 0.06;
        tgt.hrz = 0.14;
        tgt.razPos = 0.08;
        tgt.rax = -1.62;
        tgt.ray = -0.56;
        tgt.raz = 0.32;
        tgt.lax = -0.16;
        tgt.laz = -0.28;
        tgt.az = Math.sin(t * 7.2) * 0.24;
        tgt.ax = Math.cos(t * 4.8) * 0.14;
      } else if (currentPose === 'clap') {
        // True palm-to-palm clapping in front of chest using Rz (with XYZ order, Rx doesn't alter X so +Rz/-Rz literally slaps both gloves together at X=0!)
        const clap = Math.pow((Math.sin(t * 8.5) + 1) * 0.5, 2.0);
        tgt.by = Math.abs(Math.sin(t * 4.25)) * 0.05;
        tgt.lazPos = 0.24;
        tgt.razPos = 0.24;
        tgt.lax = -1.48;
        tgt.rax = -1.48;
        tgt.lay = 0;
        tgt.ray = 0;
        tgt.laz = 0.18 + clap * 0.88;
        tgt.raz = -0.18 - clap * 0.88;
        tgt.hrx = -0.05;
        tgt.az = clap * 0.14;
      } else if (currentPose === 'grumpy') {
        const stomp = Math.sin(t * 6.0);
        tgt.by = Math.abs(stomp) * 0.03;
        tgt.llx = Math.max(0, stomp) * 0.32;
        tgt.rlx = Math.max(0, -stomp) * 0.32;
        tgt.lax = -0.22;
        tgt.rax = -0.22;
        tgt.laz = -0.95;
        tgt.lez = -1.25;
        tgt.raz = 0.95;
        tgt.rez = 1.25;
        tgt.hry = Math.sin(t * 11.0) * 0.18;
        tgt.hrx = 0.12;
      } else if (currentPose === 'salute') {
        // Crisp bent-elbow astronaut brow salute cycle (hand raised cleanly to upper-right visor brow!)
        const pt = poseTime % 2.8;
        tgt.brx = -0.05;
        tgt.laz = -0.16;
        tgt.llz = -0.03;
        tgt.rlz = 0.03;
        if (pt < 2.15) {
          const nod = pt >= 0.7 && pt <= 1.1 ? Math.sin(((pt - 0.7) / 0.4) * Math.PI) * 0.16 : 0;
          tgt.hrx = -0.06 + nod;
          tgt.rayPos = 0.945;
          tgt.razPos = 0.18;
          tgt.rax = -0.36;
          tgt.raz = 2.08;
          tgt.rex = 0.78;
          tgt.rez = 2.15;
        } else {
          tgt.hrx = -0.04;
          tgt.rayPos = 0.875;
          tgt.razPos = 0;
          tgt.rax = 0;
          tgt.raz = 0.16;
          tgt.rex = 0;
          tgt.rez = 0;
        }
      }

      // Crisp tracking for fall_back / get_up physics, silky-soft damping for other poses!
      const rate = currentPose === 'fall_back' || currentPose === 'get_up' ? 20 : 8.5;
      const kBody = 1 - Math.exp(-rate * dt);
      const kHead = 1 - Math.exp(-(currentPose === 'fall_back' || currentPose === 'get_up' ? 16 : 6.2) * dt);

      cur.by += (tgt.by - cur.by) * kBody;
      cur.bz += (tgt.bz - cur.bz) * kBody;
      cur.brx += (tgt.brx - cur.brx) * kBody;
      cur.bry += (tgt.bry - cur.bry) * kBody;
      cur.brz += (tgt.brz - cur.brz) * kBody;
      cur.bsx += (tgt.bsx - cur.bsx) * kBody;
      cur.bsy += (tgt.bsy - cur.bsy) * kBody;
      cur.bsz += (tgt.bsz - cur.bsz) * kBody;

      cur.hrx += (tgt.hrx - cur.hrx) * kHead;
      cur.hry += (tgt.hry - cur.hry) * kHead;
      cur.hrz += (tgt.hrz - cur.hrz) * kHead;
      cur.ax += (tgt.ax - cur.ax) * kHead;
      cur.az += (tgt.az - cur.az) * kHead;

      cur.lax += (tgt.lax - cur.lax) * kBody;
      cur.lay += (tgt.lay - cur.lay) * kBody;
      cur.laz += (tgt.laz - cur.laz) * kBody;
      cur.lazPos += (tgt.lazPos - cur.lazPos) * kBody;
      cur.lex += (tgt.lex - cur.lex) * kBody;
      cur.lez += (tgt.lez - cur.lez) * kBody;
      cur.rax += (tgt.rax - cur.rax) * kBody;
      cur.ray += (tgt.ray - cur.ray) * kBody;
      cur.raz += (tgt.raz - cur.raz) * kBody;
      cur.rayPos += (tgt.rayPos - cur.rayPos) * kBody;
      cur.razPos += (tgt.razPos - cur.razPos) * kBody;
      cur.rex += (tgt.rex - cur.rex) * kBody;
      cur.rez += (tgt.rez - cur.rez) * kBody;

      cur.llx += (tgt.llx - cur.llx) * kBody;
      cur.llz += (tgt.llz - cur.llz) * kBody;
      cur.rlx += (tgt.rlx - cur.rlx) * kBody;
      cur.rlz += (tgt.rlz - cur.rlz) * kBody;

      robot.bodyGroup.position.set(0, cur.by, cur.bz);
      robot.bodyGroup.rotation.set(cur.brx, cur.bry, cur.brz);
      robot.bodyGroup.scale.set(cur.bsx, cur.bsy, cur.bsz);
      robot.headPivot.rotation.set(cur.hrx, cur.hry, cur.hrz);
      robot.antennaPivot.rotation.set(cur.ax, 0, cur.az);
      robot.leftArm.position.z = cur.lazPos;
      robot.leftArm.rotation.set(cur.lax, cur.lay, cur.laz);
      robot.leftElbow.rotation.set(cur.lex, 0, cur.lez);
      robot.rightArm.position.y = cur.rayPos;
      robot.rightArm.position.z = cur.razPos;
      robot.rightArm.rotation.set(cur.rax, cur.ray, cur.raz);
      robot.rightElbow.rotation.set(cur.rex, 0, cur.rez);
      robot.leftLeg.rotation.set(cur.llx, 0, cur.llz);
      robot.rightLeg.rotation.set(cur.rlx, 0, cur.rlz);
      robot.screwdriver.visible = showSd;
      robot.icPuller.visible = showPuller;

      // Subtle contact shadow scale/fade response when airborne
      const liftFactor = Math.max(0.42, 1 - Math.max(0, cur.by) * 0.55);
      contactShadow.scale.set(liftFactor, liftFactor, 1);

      renderer.render(scene, camera);
    };
    rafId = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', onResize);
      robot.dispose();
      shadowTex.dispose();
      envTex.dispose();
      renderer.dispose();
    };
  }, []);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    orbitRef.current.isDragging = true;
    orbitRef.current.lastX = e.clientX;
    orbitRef.current.lastY = e.clientY;
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!orbitRef.current.isDragging) return;
    const dx = e.clientX - orbitRef.current.lastX;
    const dy = e.clientY - orbitRef.current.lastY;
    orbitRef.current.lastX = e.clientX;
    orbitRef.current.lastY = e.clientY;
    orbitRef.current.theta -= dx * 0.0085;
    orbitRef.current.phi = Math.max(0.18, Math.min(Math.PI * 0.48, orbitRef.current.phi - dy * 0.0085));
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    orbitRef.current.isDragging = false;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
  };

  const handleWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    orbitRef.current.radius = Math.max(1.85, Math.min(8.0, orbitRef.current.radius + e.deltaY * 0.003));
  };

  return (
    <div className="w-full h-[100dvh] bg-[#111513] text-[#eceee9] flex flex-col md:flex-row overflow-hidden select-none">
      {/* Left/Top: Full Interactive 3D Viewport */}
      <div className="relative flex-1 min-w-0 min-h-0 h-full">
        <div
          ref={mountRef}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          onWheel={handleWheel}
          className="w-full h-full cursor-grab active:cursor-grabbing"
          style={{ touchAction: 'none' }}
        />

        {/* Top Bar Overlay */}
        <div className="absolute top-3 left-3 right-3 flex flex-wrap items-center justify-between gap-2 pointer-events-none">
          <div className="flex items-center gap-2 pointer-events-auto">
            <button
              type="button"
              onClick={onBack}
              className="px-3 py-1.5 rounded-md bg-[#181d1a]/90 border border-[#2d3832] text-[12px] sm:text-[13px] text-[#e4e8e5] hover:border-[#c8a85b] hover:text-[#f0d58c] transition-colors cursor-pointer"
            >
              ← Anakarta Dön
            </button>
            <div className="hidden sm:block px-3 py-1.5 rounded-md bg-[#181d1a]/80 border border-[#26302a] text-[12px] text-[#a5afa9] font-mono-tech">
              3D ROBOT ATÖLYESİ · Sürükle: Döndür · Tekerlek: Yakınlaştır
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1 pointer-events-auto">
            {[
              { label: 'Ön', fn: () => setCameraPreset(0, 1.36, 4.9, 1.06) },
              { label: 'Arka', fn: () => setCameraPreset(Math.PI, 1.36, 4.9, 1.06) },
              { label: 'Yan', fn: () => setCameraPreset(Math.PI / 2, 1.36, 4.9, 1.06) },
              { label: 'Yüz Yakın', fn: () => setCameraPreset(0.15, 1.44, 2.3, 1.42) },
              { label: 'Üstten', fn: () => setCameraPreset(0.35, 0.42, 5.0, 1.04) },
              { label: 'Sıfırla', fn: () => setCameraPreset(0.35, 1.28, 5.05, 1.06) },
            ].map((btn) => (
              <button
                key={btn.label}
                type="button"
                onClick={btn.fn}
                className="px-2 py-1 rounded bg-[#181d1a]/90 border border-[#2a342e] text-[11px] sm:text-[12px] text-[#d3dad5] hover:border-[#c8a85b] hover:text-[#f0d58c] transition-colors cursor-pointer"
              >
                {btn.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Right/Bottom: Studio Inspector Controls */}
      <aside className="w-full md:w-[300px] shrink-0 h-[44dvh] md:h-full bg-[#151917] border-t md:border-t-0 md:border-l border-[#252f29] p-3.5 md:p-5 flex flex-col gap-4 md:gap-5 overflow-y-auto no-scrollbar touch-scroll">
        <div>
          <h2 className="text-[16px] font-semibold text-[#f4f5f2] tracking-tight">
            Maskot 3D İnceleme
          </h2>
          <p className="text-[12.5px] text-[#98a39d] mt-1 leading-relaxed">
            Burada yaptığımız her model ve malzeme güncellemesi doğrudan anakarttaki robota da yansır.
          </p>
        </div>

        {/* Display Toggles */}
        <div>
          <div className="text-[11px] uppercase tracking-[0.14em] text-[#c8a85b] font-semibold mb-2">
            Görünüm
          </div>
          <div className="grid grid-cols-3 gap-1.5">
            {[
              { label: 'Döndür', active: autoRotate, onClick: () => setAutoRotate((v) => !v) },
              { label: 'Tel Kafes', active: wireframe, onClick: () => setWireframe((v) => !v) },
              { label: 'Izgara', active: showGrid, onClick: () => setShowGrid((v) => !v) },
            ].map((t) => (
              <button
                key={t.label}
                type="button"
                onClick={t.onClick}
                className={`px-2 py-1.5 rounded text-[12px] border transition-colors cursor-pointer ${
                  t.active
                    ? 'bg-[#262217] border-[#c8a85b] text-[#f3d98c]'
                    : 'bg-[#1a201d] border-[#29332d] text-[#b4beb8] hover:border-[#3c4a42]'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>

        {/* Pose Selector (18 Smooth Animations) */}
        <div>
          <div className="text-[11px] uppercase tracking-[0.14em] text-[#c8a85b] font-semibold mb-2">
            Poz / Animasyon ({POSE_LIST.length})
          </div>
          <div className="grid grid-cols-2 gap-1.5">
            {POSE_LIST.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => setPose(p.id)}
                className={`px-2 py-1 rounded text-[11.5px] text-left border transition-colors cursor-pointer ${
                  pose === p.id
                    ? 'bg-[#262217] border-[#c8a85b] text-[#f3d98c]'
                    : 'bg-[#1a201d] border-[#29332d] text-[#cdd5d0] hover:border-[#3c4a42]'
                }`}
              >
                {p.label}
              </button>
            ))}
          </div>
        </div>

        {/* Face Expression Selector */}
        <div>
          <div className="text-[11px] uppercase tracking-[0.14em] text-[#c8a85b] font-semibold mb-2">
            Yüz İfadesi
          </div>
          <div className="grid grid-cols-2 gap-1.5">
            {MOOD_LIST.map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => setMood(m.id)}
                className={`px-2 py-1 rounded text-[11.5px] text-left border transition-colors cursor-pointer ${
                  mood === m.id
                    ? 'bg-[#262217] border-[#c8a85b] text-[#f3d98c]'
                    : 'bg-[#1a201d] border-[#29332d] text-[#cdd5d0] hover:border-[#3c4a42]'
                }`}
              >
                {m.label}
              </button>
            ))}
          </div>
        </div>

        {/* Current Parts Checklist */}
        <div className="mt-auto pt-3 border-t border-[#232d27]">
          <div className="text-[11px] uppercase tracking-[0.14em] text-[#c8a85b] font-semibold mb-1.5">
            Mevcut Parçalar
          </div>
          <ul className="text-[12px] text-[#98a39d] space-y-1">
            <li>&gt; Derin safir-kobalt metalik mavi &amp; gerçekçi PBR yüzeyler</li>
            <li>&gt; Gerçek 3D sarmal yaylı krom anten</li>
            <li>&gt; Ayağından tutulma, sırt üstü düşme &amp; yerden kalkma</li>
            <li>&gt; 19 yumuşak geçişli poz &amp; detaylı aletler</li>
          </ul>
        </div>
      </aside>
    </div>
  );
};
