import * as THREE from 'three';

export type FaceMood =
  | 'falling'
  | 'crashed'
  | 'shaking'
  | 'stunned'
  | 'waving'
  | 'idle'
  | 'blink'
  | 'strain'
  | 'grabbed'
  | 'ko'
  | 'hearts';

export interface AstroRobotRig {
  root: THREE.Group;
  bodyGroup: THREE.Group;
  headPivot: THREE.Group;
  antennaPivot: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  leftElbow: THREE.Group;
  rightElbow: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  screwdriver: THREE.Group;
  sdSpin: THREE.Group;
  icPuller: THREE.Group;
  faceTex: THREE.CanvasTexture;
  setMood: (mood: FaceMood) => void;
  getMood: () => FaceMood;
  setHolidayHat: (visible: boolean) => void;
  materials: {
    matWhite: THREE.MeshPhysicalMaterial;
    matWhiteTrim: THREE.MeshPhysicalMaterial;
    matBlue: THREE.MeshPhysicalMaterial;
    matJoint: THREE.MeshStandardMaterial;
    matChrome: THREE.MeshStandardMaterial;
    matDark: THREE.MeshPhysicalMaterial;
    matGlow: THREE.MeshBasicMaterial;
    matFace: THREE.MeshBasicMaterial;
  };
  dispose: () => void;
}

export function createSoftShadowTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  const grad = ctx.createRadialGradient(128, 128, 10, 128, 128, 122);
  grad.addColorStop(0.0, 'rgba(3, 8, 6, 0.56)');
  grad.addColorStop(0.35, 'rgba(3, 8, 6, 0.34)');
  grad.addColorStop(0.65, 'rgba(3, 8, 6, 0.12)');
  grad.addColorStop(0.88, 'rgba(3, 8, 6, 0.02)');
  grad.addColorStop(1.0, 'rgba(3, 8, 6, 0.0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);
  const tex = new THREE.CanvasTexture(c);
  tex.needsUpdate = true;
  return tex;
}

export function createNeutralStudioEnvMap(renderer: THREE.WebGLRenderer): THREE.Texture {
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envScene = new THREE.Scene();
  envScene.background = new THREE.Color(0x9fb0c4);

  const topPanel = new THREE.Mesh(
    new THREE.PlaneGeometry(14, 14),
    new THREE.MeshBasicMaterial({ color: 0xffffff })
  );
  topPanel.position.set(0, 8, 2.5);
  topPanel.rotation.x = Math.PI / 2;
  envScene.add(topPanel);

  const sidePanel = new THREE.Mesh(
    new THREE.PlaneGeometry(10, 9),
    new THREE.MeshBasicMaterial({ color: 0xdbeafe })
  );
  sidePanel.position.set(-7.5, 3, 2.2);
  sidePanel.rotation.y = Math.PI / 2;
  envScene.add(sidePanel);

  const rimPanel = new THREE.Mesh(
    new THREE.PlaneGeometry(9, 9),
    new THREE.MeshBasicMaterial({ color: 0xfef3c7 })
  );
  rimPanel.position.set(7.2, 4.2, -3.5);
  rimPanel.rotation.y = -Math.PI / 2;
  envScene.add(rimPanel);

  const darkAccent = new THREE.Mesh(
    new THREE.PlaneGeometry(12, 8),
    new THREE.MeshBasicMaterial({ color: 0x334155 })
  );
  darkAccent.position.set(0, 1.5, -8);
  envScene.add(darkAccent);

  const floorPanel = new THREE.Mesh(
    new THREE.PlaneGeometry(18, 18),
    new THREE.MeshBasicMaterial({ color: 0x475569 })
  );
  floorPanel.position.set(0, -6, 0);
  floorPanel.rotation.x = -Math.PI / 2;
  envScene.add(floorPanel);

  const target = pmrem.fromScene(envScene, 0.032);
  pmrem.dispose();
  return target.texture;
}

function drawHeart(ctx: CanvasRenderingContext2D, cx: number, cy: number, size: number) {
  ctx.beginPath();
  ctx.moveTo(cx, cy + size * 0.56);
  ctx.bezierCurveTo(
    cx - size * 1.08,
    cy - size * 0.1,
    cx - size * 0.66,
    cy - size * 1.05,
    cx,
    cy - size * 0.36
  );
  ctx.bezierCurveTo(
    cx + size * 0.66,
    cy - size * 1.05,
    cx + size * 1.08,
    cy - size * 0.1,
    cx,
    cy + size * 0.56
  );
  ctx.closePath();
  ctx.fill();
}

/**
 * High-resolution 1024x512 TRANSPARENT OLED eye canvas mapped directly onto
 * the sweeping glossy dark visor dome. Strictly EYES ONLY — NEVER draws a mouth!
 */
export function drawFaceCanvas(ctx: CanvasRenderingContext2D, mood: FaceMood) {
  const w = ctx.canvas.width;
  const h = ctx.canvas.height;
  ctx.clearRect(0, 0, w, h);

  ctx.save();
  ctx.strokeStyle = '#38bdf8';
  ctx.fillStyle = '#38bdf8';
  ctx.shadowColor = '#38bdf8';
  ctx.shadowBlur = 38;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  const lx = w * 0.325;
  const rx = w * 0.675;
  const cy = h * 0.52;

  if (mood === 'hearts') {
    // LARGE vivid glowing rose-pink heart eyes ONLY — zero mouth!
    ctx.fillStyle = '#fb7185';
    ctx.shadowColor = '#f43f5e';
    ctx.shadowBlur = 50;
    drawHeart(ctx, lx, cy + 8, 166);
    drawHeart(ctx, rx, cy + 8, 166);

    ctx.fillStyle = 'rgba(255, 241, 242, 0.76)';
    ctx.shadowBlur = 0;
    [lx, rx].forEach((cx) => {
      ctx.beginPath();
      ctx.ellipse(cx - 54, cy - 48, 22, 15, -0.55, 0, Math.PI * 2);
      ctx.fill();
    });
  } else if (mood === 'crashed' || mood === 'strain') {
    ctx.lineWidth = 42;
    ctx.beginPath();
    ctx.moveTo(lx - 92, cy - 68);
    ctx.lineTo(lx + 54, cy);
    ctx.lineTo(lx - 92, cy + 68);
    ctx.moveTo(rx + 92, cy - 68);
    ctx.lineTo(rx - 54, cy);
    ctx.lineTo(rx + 92, cy + 68);
    ctx.stroke();
  } else if (mood === 'ko') {
    ctx.strokeStyle = '#f87171';
    ctx.shadowColor = '#ef4444';
    ctx.lineWidth = 40;
    [lx, rx].forEach((cx) => {
      ctx.beginPath();
      ctx.moveTo(cx - 70, cy - 70);
      ctx.lineTo(cx + 70, cy + 70);
      ctx.moveTo(cx + 70, cy - 70);
      ctx.lineTo(cx - 70, cy + 70);
      ctx.stroke();
    });
  } else if (mood === 'shaking') {
    ctx.lineWidth = 34;
    [lx, rx].forEach((cx) => {
      ctx.beginPath();
      ctx.arc(cx, cy, 82, 0, Math.PI * 1.65);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(cx, cy, 36, Math.PI * 0.3, Math.PI * 1.9);
      ctx.stroke();
    });
  } else if (mood === 'stunned') {
    ctx.lineWidth = 32;
    ctx.beginPath();
    ctx.arc(lx, cy - 4, 88, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(lx, cy - 4, 28, 0, Math.PI * 2);
    ctx.fill();

    ctx.beginPath();
    ctx.arc(rx, cy + 2, 58, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(rx, cy + 2, 19, 0, Math.PI * 2);
    ctx.fill();
  } else if (mood === 'grabbed') {
    ctx.lineWidth = 32;
    [lx, rx].forEach((cx) => {
      ctx.beginPath();
      ctx.arc(cx, cy, 84, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(cx, cy + 8, 26, 0, Math.PI * 2);
      ctx.fill();
    });
  } else if (mood === 'waving') {
    ctx.lineWidth = 44;
    [lx, rx].forEach((cx) => {
      ctx.beginPath();
      ctx.arc(cx, cy + 36, 84, Math.PI * 1.14, Math.PI * 1.86);
      ctx.stroke();
    });
  } else if (mood === 'blink') {
    ctx.lineWidth = 34;
    ctx.beginPath();
    ctx.moveTo(lx - 86, cy);
    ctx.lineTo(lx + 86, cy);
    ctx.moveTo(rx - 86, cy);
    ctx.lineTo(rx + 86, cy);
    ctx.stroke();
  } else if (mood === 'falling') {
    [lx, rx].forEach((cx) => {
      ctx.beginPath();
      ctx.ellipse(cx, cy, 70, 104, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#050912';
      ctx.shadowBlur = 0;
      ctx.beginPath();
      ctx.arc(cx, cy + 16, 28, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#38bdf8';
      ctx.shadowBlur = 38;
    });
  } else {
    [lx, rx].forEach((cx) => {
      ctx.beginPath();
      ctx.ellipse(cx, cy, 72, 104, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#e0f2fe';
      ctx.shadowBlur = 0;
      ctx.beginPath();
      ctx.ellipse(cx - 21, cy - 35, 22, 29, -0.25, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = 'rgba(255, 255, 255, 0.7)';
      ctx.beginPath();
      ctx.arc(cx + 20, cy + 34, 9, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#38bdf8';
      ctx.shadowBlur = 38;
    });
  }

  ctx.globalCompositeOperation = 'source-atop';
  ctx.fillStyle = 'rgba(4, 12, 24, 0.14)';
  for (let y = 0; y < h; y += 8) {
    ctx.fillRect(0, y, w, 2);
  }

  ctx.restore();
}

/** Helper: Smooth rounded-rectangle 2D THREE.Shape centered around (0, 0) */
function makeRoundedRectShape(w: number, h: number, r: number): THREE.Shape {
  const s = new THREE.Shape();
  const hw = w / 2;
  const hh = h / 2;
  const rad = Math.min(r, hw, hh);
  s.moveTo(-hw + rad, -hh);
  s.lineTo(hw - rad, -hh);
  s.quadraticCurveTo(hw, -hh, hw, -hh + rad);
  s.lineTo(hw, hh - rad);
  s.quadraticCurveTo(hw, hh, hw - rad, hh);
  s.lineTo(-hw + rad, hh);
  s.quadraticCurveTo(-hw, hh, -hw, hh - rad);
  s.lineTo(-hw, -hh + rad);
  s.quadraticCurveTo(-hw, -hh, -hw + rad, -hh);
  return s;
}

/** Helper: Chamfered octagonal buckle shape */
function makeOctagonShape(w: number, h: number, c: number): THREE.Shape {
  const s = new THREE.Shape();
  const hw = w / 2;
  const hh = h / 2;
  s.moveTo(-hw + c, -hh);
  s.lineTo(hw - c, -hh);
  s.lineTo(hw, -hh + c);
  s.lineTo(hw, hh - c);
  s.lineTo(hw - c, hh);
  s.lineTo(-hw + c, hh);
  s.lineTo(-hw, hh - c);
  s.lineTo(-hw, -hh + c);
  s.closePath();
  return s;
}

/**
 * Shared High-Smoothness Sculpted Chibi Astro-Astronaut Builder
 * Double-density curved geometry, bold eyes-only OLED visor, smaller balanced head,
 * generous arm clearance, and precision detailed screwdriver & ESD IC chip puller.
 */
export function buildAstroRobot(
  renderer: THREE.WebGLRenderer,
  initialMood: FaceMood = 'idle'
): AstroRobotRig {
  const matWhite = new THREE.MeshPhysicalMaterial({
    color: 0xf2f5f9,
    roughness: 0.22,
    metalness: 0.04,
    clearcoat: 0.78,
    clearcoatRoughness: 0.12,
    envMapIntensity: 0.95,
  });
  const matWhiteTrim = new THREE.MeshPhysicalMaterial({
    color: 0xcfd9e5,
    roughness: 0.28,
    metalness: 0.18,
    clearcoat: 0.55,
    clearcoatRoughness: 0.16,
    envMapIntensity: 0.9,
  });
  // Deep anodized aerospace sapphire-cobalt metallic blue
  const matBlue = new THREE.MeshPhysicalMaterial({
    color: 0x134da8,
    roughness: 0.22,
    metalness: 0.45,
    clearcoat: 0.94,
    clearcoatRoughness: 0.08,
    envMapIntensity: 1.3,
  });
  const matJoint = new THREE.MeshStandardMaterial({
    color: 0x181e27,
    roughness: 0.56,
    metalness: 0.32,
  });
  const matChrome = new THREE.MeshStandardMaterial({
    color: 0xe2e8f0,
    roughness: 0.14,
    metalness: 0.94,
  });
  const matDark = new THREE.MeshPhysicalMaterial({
    color: 0x040814,
    roughness: 0.03,
    metalness: 0.18,
    clearcoat: 1.0,
    clearcoatRoughness: 0.02,
    envMapIntensity: 1.65,
  });
  const matSole = new THREE.MeshStandardMaterial({
    color: 0x10141a,
    roughness: 0.94,
    metalness: 0.02,
    envMapIntensity: 0.08,
  });
  const matSantaRed = new THREE.MeshPhysicalMaterial({
    color: 0xc81e2b,
    roughness: 0.78,
    metalness: 0.04,
    sheen: 0.6,
    sheenColor: new THREE.Color(0xff7b86),
    sheenRoughness: 0.75,
  });
  const matSantaFur = new THREE.MeshPhysicalMaterial({
    color: 0xf6f8fc,
    roughness: 0.92,
    metalness: 0.0,
    sheen: 0.5,
    sheenColor: new THREE.Color(0xffffff),
    sheenRoughness: 0.9,
  });
  const matGlow = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });

  const faceCanvas = document.createElement('canvas');
  faceCanvas.width = 1024;
  faceCanvas.height = 512;
  const faceCtx = faceCanvas.getContext('2d')!;
  drawFaceCanvas(faceCtx, initialMood);
  const faceTex = new THREE.CanvasTexture(faceCanvas);
  faceTex.colorSpace = THREE.SRGBColorSpace;
  faceTex.anisotropy = renderer.capabilities.getMaxAnisotropy();
  const matFace = new THREE.MeshBasicMaterial({
    map: faceTex,
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -1,
  });

  let currentMood: FaceMood = initialMood;
  const setMood = (m: FaceMood) => {
    if (m === currentMood) return;
    currentMood = m;
    drawFaceCanvas(faceCtx, m);
    faceTex.needsUpdate = true;
  };

  const root = new THREE.Group();

  // === 3D ROBOT RIG ===
  const bodyGroup = new THREE.Group();
  bodyGroup.rotation.order = 'YXZ';
  root.add(bodyGroup);

  // =========================================================================
  // 1. ULTRA-SMOOTH TAPERED CHIBI SPACESUIT TORSO + BELT + WINGED PAULDRONS
  // =========================================================================
  const torsoPts = [
    new THREE.Vector2(0.0, 0.35),
    new THREE.Vector2(0.16, 0.355),
    new THREE.Vector2(0.24, 0.365),
    new THREE.Vector2(0.285, 0.39),
    new THREE.Vector2(0.31, 0.425),
    new THREE.Vector2(0.317, 0.48),
    new THREE.Vector2(0.32, 0.54),
    new THREE.Vector2(0.33, 0.61),
    new THREE.Vector2(0.345, 0.68),
    new THREE.Vector2(0.366, 0.765),
    new THREE.Vector2(0.385, 0.85),
    new THREE.Vector2(0.396, 0.91),
    new THREE.Vector2(0.395, 0.96),
    new THREE.Vector2(0.378, 1.0),
    new THREE.Vector2(0.34, 1.03),
    new THREE.Vector2(0.22, 1.038),
    new THREE.Vector2(0.0, 1.04),
  ];
  const torsoGeo = new THREE.LatheGeometry(torsoPts, 84);
  const torsoMesh = new THREE.Mesh(torsoGeo, matWhite);
  torsoMesh.scale.set(1.04, 1.0, 0.88);
  bodyGroup.add(torsoMesh);

  // Sculpted flared upper collar yoke
  const collarYoke = new THREE.Mesh(
    new THREE.CylinderGeometry(0.41, 0.37, 0.11, 72),
    matWhiteTrim
  );
  collarYoke.scale.set(1.06, 1, 0.92);
  collarYoke.position.set(0, 1.02, 0);
  bodyGroup.add(collarYoke);

  // Signature recessed Astro Bot chest core
  const chestBezel = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.018, 28, 72), matChrome);
  chestBezel.position.set(0, 0.81, 0.338);
  bodyGroup.add(chestBezel);

  const chestRim = new THREE.Mesh(new THREE.CylinderGeometry(0.105, 0.105, 0.036, 64), matDark);
  chestRim.rotation.x = Math.PI / 2;
  chestRim.position.set(0, 0.81, 0.326);
  bodyGroup.add(chestRim);

  const chestCore = new THREE.Mesh(new THREE.SphereGeometry(0.064, 48, 36), matGlow);
  chestCore.scale.set(1, 1, 0.52);
  chestCore.position.set(0, 0.81, 0.342);
  bodyGroup.add(chestCore);

  // Subtle diagonal chest armor seam ribs + brushed-chrome collar rivets
  [-1, 1].forEach((side) => {
    const seamRib = new THREE.Mesh(new THREE.BoxGeometry(0.016, 0.16, 0.018), matWhiteTrim);
    seamRib.position.set(side * 0.22, 0.82, 0.295);
    seamRib.rotation.z = side * 0.32;
    seamRib.rotation.y = side * 0.42;
    bodyGroup.add(seamRib);

    const collarRivet = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.02, 24), matChrome);
    collarRivet.rotation.x = Math.PI / 2;
    collarRivet.position.set(side * 0.26, 0.995, 0.305);
    bodyGroup.add(collarRivet);
  });

  // Thick dark spacesuit waist belt
  const beltBand = new THREE.Mesh(
    new THREE.CylinderGeometry(0.348, 0.342, 0.095, 72),
    matJoint
  );
  beltBand.scale.set(1.045, 1.0, 0.895);
  beltBand.position.set(0, 0.515, 0);
  bodyGroup.add(beltBand);

  [
    { x: -0.22, z: 0.255, ry: -0.58 },
    { x: 0.22, z: 0.255, ry: 0.58 },
    { x: -0.15, z: -0.285, ry: 0.35 },
    { x: 0.15, z: -0.285, ry: -0.35 },
  ].forEach((tab) => {
    const loop = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.104, 0.034), matWhite);
    loop.position.set(tab.x, 0.515, tab.z);
    loop.rotation.y = tab.ry;
    bodyGroup.add(loop);
  });

  // Chunky chamfered octagonal cobalt-blue buckle
  const buckleShape = makeOctagonShape(0.155, 0.115, 0.028);
  const buckleGeo = new THREE.ExtrudeGeometry(buckleShape, {
    depth: 0.035,
    curveSegments: 32,
    bevelEnabled: true,
    bevelThickness: 0.012,
    bevelSize: 0.01,
    bevelSegments: 10,
  });
  buckleGeo.center();
  const beltBuckle = new THREE.Mesh(buckleGeo, matBlue);
  beltBuckle.position.set(0, 0.515, 0.315);
  bodyGroup.add(beltBuckle);

  const buckleInner = new THREE.Mesh(new THREE.BoxGeometry(0.088, 0.056, 0.02), matChrome);
  buckleInner.position.set(0, 0.515, 0.336);
  bodyGroup.add(buckleInner);

  const buckleCore = new THREE.Mesh(new THREE.BoxGeometry(0.054, 0.024, 0.024), matGlow);
  buckleCore.position.set(0, 0.515, 0.34);
  bodyGroup.add(buckleCore);

  // Flared wing-like curved shoulder pauldrons (shifted slightly outward for clean arm clearance)
  [-1, 1].forEach((side) => {
    const pauldronGroup = new THREE.Group();
    pauldronGroup.position.set(side * 0.405, 0.945, 0);
    pauldronGroup.rotation.z = -side * 0.38;
    bodyGroup.add(pauldronGroup);

    const pShell = new THREE.Mesh(
      new THREE.SphereGeometry(0.185, 48, 36, 0, Math.PI * 2, 0, Math.PI * 0.5),
      matBlue
    );
    pShell.scale.set(1.18, 0.65, 1.06);
    pauldronGroup.add(pShell);

    const pRim = new THREE.Mesh(new THREE.TorusGeometry(0.185, 0.022, 24, 64), matWhite);
    pRim.rotation.x = Math.PI / 2;
    pRim.scale.set(1.18, 1.06, 1);
    pauldronGroup.add(pRim);

    const pRivet = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.02, 24), matChrome);
    pRivet.position.set(side * 0.09, 0.11, 0.09);
    pauldronGroup.add(pRivet);
  });

  // =========================================================================
  // 2. SLEEK TAPERED WEDGE BACKPACK + CIRCULAR REACTOR/THRUSTER PORT
  // =========================================================================
  const backpack = new THREE.Group();
  backpack.position.set(0, 0.76, -0.32);
  bodyGroup.add(backpack);

  const wedgeShape = new THREE.Shape();
  wedgeShape.moveTo(0, -0.21);
  wedgeShape.lineTo(0.22, -0.2);
  wedgeShape.quadraticCurveTo(0.26, -0.18, 0.25, -0.1);
  wedgeShape.lineTo(0.19, 0.18);
  wedgeShape.quadraticCurveTo(0.17, 0.24, 0.1, 0.24);
  wedgeShape.lineTo(0, 0.24);
  wedgeShape.closePath();

  const wedgeGeo = new THREE.ExtrudeGeometry(wedgeShape, {
    depth: 0.42,
    curveSegments: 32,
    bevelEnabled: true,
    bevelThickness: 0.032,
    bevelSize: 0.028,
    bevelSegments: 10,
  });
  wedgeGeo.center();
  const packShell = new THREE.Mesh(wedgeGeo, matWhite);
  packShell.rotation.y = Math.PI / 2;
  packShell.position.set(0, 0, -0.02);
  backpack.add(packShell);

  const portGroup = new THREE.Group();
  portGroup.position.set(0, -0.015, -0.15);
  portGroup.rotation.x = 0.22;
  backpack.add(portGroup);

  const portOuterRim = new THREE.Mesh(new THREE.TorusGeometry(0.125, 0.032, 32, 72), matBlue);
  portGroup.add(portOuterRim);

  const portChromeLip = new THREE.Mesh(new THREE.TorusGeometry(0.102, 0.01, 24, 64), matChrome);
  portChromeLip.position.z = -0.018;
  portGroup.add(portChromeLip);

  const portDisc = new THREE.Mesh(new THREE.CylinderGeometry(0.105, 0.105, 0.035, 64), matDark);
  portDisc.rotation.x = Math.PI / 2;
  portDisc.position.z = 0.008;
  portGroup.add(portDisc);

  const portGlowRing = new THREE.Mesh(new THREE.TorusGeometry(0.068, 0.012, 24, 64), matGlow);
  portGlowRing.position.z = -0.014;
  portGroup.add(portGlowRing);

  [-1, 1].forEach((side) => {
    const vent = new THREE.Mesh(new THREE.BoxGeometry(0.048, 0.026, 0.02), matJoint);
    vent.position.set(side * 0.16, -0.145, -0.145);
    backpack.add(vent);

    const louver = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.006, 0.024), matChrome);
    louver.position.set(side * 0.16, -0.145, -0.148);
    backpack.add(louver);

    // Subtle recessed chrome corner fasteners on rear wedge face
    [-0.14, 0.13].forEach((fy) => {
      const bolt = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, 0.018, 20), matChrome);
      bolt.rotation.x = Math.PI / 2;
      bolt.position.set(side * 0.185, fy, fy > 0 ? -0.125 : -0.155);
      backpack.add(bolt);
    });
  });

  // =========================================================================
  // 3. STURDY SHORT CHIBI LEGS & CHUNKY BEVELED SPACE BOOTS
  // =========================================================================
  const makeLeg = (xSign: number) => {
    const legPivot = new THREE.Group();
    legPivot.position.set(xSign * 0.162, 0.43, 0);

    const upperLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.122, 0.112, 0.23, 64), matWhite);
    upperLeg.position.y = -0.115;
    legPivot.add(upperLeg);

    const bootGroup = new THREE.Group();
    bootGroup.position.set(0, -0.33, 0.025);
    legPivot.add(bootGroup);

    const ankleCuff = new THREE.Mesh(new THREE.CylinderGeometry(0.118, 0.128, 0.075, 64), matBlue);
    ankleCuff.position.set(0, 0.095, -0.018);
    bootGroup.add(ankleCuff);

    const ankleChrome = new THREE.Mesh(new THREE.TorusGeometry(0.118, 0.01, 24, 64), matChrome);
    ankleChrome.rotation.x = Math.PI / 2;
    ankleChrome.position.set(0, 0.128, -0.018);
    bootGroup.add(ankleChrome);

    // Brushed-chrome outer ankle hinge pins
    [-1, 1].forEach((side) => {
      const pin = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.022, 24), matChrome);
      pin.rotation.z = Math.PI / 2;
      pin.position.set(side * 0.124, 0.095, -0.018);
      bootGroup.add(pin);
    });

    const bootUpperShape = makeRoundedRectShape(0.215, 0.295, 0.095);
    const bootUpperGeo = new THREE.ExtrudeGeometry(bootUpperShape, {
      depth: 0.085,
      curveSegments: 32,
      bevelEnabled: true,
      bevelThickness: 0.032,
      bevelSize: 0.022,
      bevelSegments: 10,
    });
    bootUpperGeo.rotateX(Math.PI / 2);
    const bootUpper = new THREE.Mesh(bootUpperGeo, matJoint);
    bootUpper.position.set(0, 0.06, 0.015);
    bootGroup.add(bootUpper);

    const toeOverlay = new THREE.Mesh(new THREE.BoxGeometry(0.145, 0.034, 0.075), matWhiteTrim);
    toeOverlay.position.set(0, 0.075, 0.072);
    toeOverlay.rotation.x = 0.28;
    bootGroup.add(toeOverlay);

    const soleShape = makeRoundedRectShape(0.235, 0.315, 0.102);
    const soleGeo = new THREE.ExtrudeGeometry(soleShape, {
      depth: 0.044,
      curveSegments: 32,
      bevelEnabled: true,
      bevelThickness: 0.01,
      bevelSize: 0.01,
      bevelSegments: 6,
    });
    soleGeo.rotateX(Math.PI / 2);
    const soleMesh = new THREE.Mesh(soleGeo, matSole);
    soleMesh.position.set(0, -0.046, 0.018);
    bootGroup.add(soleMesh);

    const heelStrip = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.024, 0.02), matJoint);
    heelStrip.position.set(0, 0.01, -0.142);
    bootGroup.add(heelStrip);

    // Side rubber tread lug notches along outsole edge
    [-1, 1].forEach((side) => {
      [-0.075, 0.015, 0.105].forEach((lz) => {
        const lug = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.028, 0.042), matJoint);
        lug.position.set(side * 0.124, -0.07, lz);
        bootGroup.add(lug);
      });
    });

    bodyGroup.add(legPivot);
    return legPivot;
  };
  const leftLeg = makeLeg(-1);
  const rightLeg = makeLeg(1);

  // =========================================================================
  // 4. CHUNKY SPACESUIT ARMS, FLARED CUFFS & GLOVES (Wider Clearance!)
  // =========================================================================
  const makeArm = (xSign: number): [THREE.Group, THREE.Group] => {
    const armPivot = new THREE.Group();
    armPivot.position.set(xSign * 0.465, 0.875, 0);

    const shoulderCap = new THREE.Mesh(new THREE.SphereGeometry(0.105, 48, 36), matWhite);
    armPivot.add(shoulderCap);

    const upperSleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.096, 0.155, 64), matWhite);
    upperSleeve.position.y = -0.0775;
    armPivot.add(upperSleeve);

    const elbowSeam = new THREE.Mesh(new THREE.TorusGeometry(0.096, 0.011, 24, 64), matJoint);
    elbowSeam.rotation.x = Math.PI / 2;
    elbowSeam.position.y = -0.155;
    armPivot.add(elbowSeam);

    const elbowBall = new THREE.Mesh(new THREE.SphereGeometry(0.093, 48, 36), matJoint);
    elbowBall.position.y = -0.155;
    armPivot.add(elbowBall);

    const elbowPivot = new THREE.Group();
    elbowPivot.position.set(0, -0.155, 0);
    armPivot.add(elbowPivot);

    const lowerSleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.094, 0.135, 64), matWhite);
    lowerSleeve.position.y = -0.0675;
    elbowPivot.add(lowerSleeve);

    const wristCuff = new THREE.Mesh(new THREE.CylinderGeometry(0.096, 0.114, 0.075, 64), matBlue);
    wristCuff.position.y = -0.155;
    elbowPivot.add(wristCuff);

    const wristLed = new THREE.Mesh(new THREE.TorusGeometry(0.106, 0.009, 24, 64), matGlow);
    wristLed.rotation.x = Math.PI / 2;
    wristLed.position.y = -0.189;
    elbowPivot.add(wristLed);

    const handGroup = new THREE.Group();
    handGroup.position.set(0, -0.25, 0.012);
    elbowPivot.add(handGroup);

    const palm = new THREE.Mesh(new THREE.SphereGeometry(0.098, 48, 36), matJoint);
    palm.scale.set(0.86, 1.04, 1.04);
    handGroup.add(palm);

    const fingerMass = new THREE.Mesh(new THREE.CapsuleGeometry(0.058, 0.055, 24, 36), matJoint);
    fingerMass.scale.set(0.82, 1.0, 1.25);
    fingerMass.position.set(-xSign * 0.018, -0.072, 0.006);
    fingerMass.rotation.z = -xSign * 0.28;
    handGroup.add(fingerMass);

    const thumb = new THREE.Mesh(new THREE.CapsuleGeometry(0.032, 0.055, 24, 36), matJoint);
    thumb.position.set(-xSign * 0.068, -0.018, 0.072);
    thumb.rotation.set(0.5, 0, xSign * 0.55);
    handGroup.add(thumb);

    const knucklePlate = new THREE.Mesh(new THREE.BoxGeometry(0.034, 0.088, 0.105), matBlue);
    knucklePlate.position.set(xSign * 0.076, 0.006, 0);
    handGroup.add(knucklePlate);

    bodyGroup.add(armPivot);
    return [armPivot, elbowPivot];
  };
  const [leftArm, leftElbow] = makeArm(-1);
  const [rightArm, rightElbow] = makeArm(1);

  // =========================================================================
  // 5. HIGH-DETAIL PRECISION PHILLIPS SCREWDRIVER
  // =========================================================================
  const screwdriver = new THREE.Group();
  screwdriver.position.set(0.42, 0.72, 0.46);
  const sdSpin = new THREE.Group();
  screwdriver.add(sdSpin);

  // Contoured ergonomic LatheGeometry handle (rounded butt -> grip swell -> tapered finger-pinch neck)
  const sdHandlePts = [
    new THREE.Vector2(0.0, -0.105),
    new THREE.Vector2(0.044, -0.102),
    new THREE.Vector2(0.056, -0.078),
    new THREE.Vector2(0.052, -0.045),
    new THREE.Vector2(0.068, -0.005),
    new THREE.Vector2(0.084, 0.06),
    new THREE.Vector2(0.086, 0.135),
    new THREE.Vector2(0.076, 0.21),
    new THREE.Vector2(0.058, 0.255),
    new THREE.Vector2(0.036, 0.27),
    new THREE.Vector2(0.0, 0.272),
  ];
  const sdHandleGeo = new THREE.LatheGeometry(sdHandlePts, 48);
  const sdHandle = new THREE.Mesh(sdHandleGeo, matBlue);
  sdSpin.add(sdHandle);

  // 6 lengthwise dark anti-slip rubber grip ribs arranged radially around the handle
  for (let i = 0; i < 6; i++) {
    const angle = (i / 6) * Math.PI * 2;
    const rib = new THREE.Mesh(new THREE.CapsuleGeometry(0.011, 0.145, 12, 18), matJoint);
    rib.position.set(Math.cos(angle) * 0.078, 0.095, Math.sin(angle) * 0.078);
    sdSpin.add(rib);
  }

  // Glowing cyan accent ring + brushed-chrome rotating palm pommel cap
  const sdGlowRing = new THREE.Mesh(new THREE.TorusGeometry(0.066, 0.007, 16, 48), matGlow);
  sdGlowRing.rotation.x = Math.PI / 2;
  sdGlowRing.position.y = 0.238;
  sdSpin.add(sdGlowRing);

  const sdPommelCap = new THREE.Mesh(new THREE.CylinderGeometry(0.064, 0.072, 0.036, 48), matChrome);
  sdPommelCap.position.y = 0.268;
  sdSpin.add(sdPommelCap);

  const sdPommelTop = new THREE.Mesh(new THREE.SphereGeometry(0.064, 36, 20, 0, Math.PI * 2, 0, Math.PI * 0.45), matChrome);
  sdPommelTop.scale.set(1, 0.4, 1);
  sdPommelTop.position.y = 0.282;
  sdSpin.add(sdPommelTop);

  // Stepped knurled chrome ferrule collar
  const sdFerruleUpper = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.042, 0.042, 48), matChrome);
  sdFerruleUpper.position.y = -0.118;
  sdSpin.add(sdFerruleUpper);

  const sdFerruleLower = new THREE.Mesh(new THREE.CylinderGeometry(0.034, 0.028, 0.032, 48), matJoint);
  sdFerruleLower.position.y = -0.148;
  sdSpin.add(sdFerruleLower);

  // Precision tapered chrome steel shaft
  const sdShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.021, 0.44, 36), matChrome);
  sdShaft.position.y = -0.375;
  sdSpin.add(sdShaft);

  // Stepped dark magnetic tip collar + true 4-flute Phillips cross-tip
  const sdMagCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.024, 0.048, 36), matJoint);
  sdMagCollar.position.y = -0.605;
  sdSpin.add(sdMagCollar);

  const sdTipCore = new THREE.Mesh(new THREE.ConeGeometry(0.024, 0.095, 24), matJoint);
  sdTipCore.rotation.x = Math.PI;
  sdTipCore.position.y = -0.672;
  sdSpin.add(sdTipCore);

  const sdBladeA = new THREE.Mesh(new THREE.BoxGeometry(0.056, 0.068, 0.011), matJoint);
  sdBladeA.position.y = -0.658;
  sdSpin.add(sdBladeA);

  const sdBladeB = new THREE.Mesh(new THREE.BoxGeometry(0.011, 0.068, 0.056), matJoint);
  sdBladeB.position.y = -0.658;
  sdSpin.add(sdBladeB);

  screwdriver.visible = false;
  bodyGroup.add(screwdriver);

  // =========================================================================
  // 6. HIGH-DETAIL ESD U-SHAPED IC CHIP EXTRACTOR
  // =========================================================================
  const icPuller = new THREE.Group();
  icPuller.position.set(0, -0.345, 0.14);

  // Curved spring-steel U-arch bridge + center pivot rivet
  const pullArch = new THREE.Mesh(
    new THREE.TorusGeometry(0.115, 0.022, 20, 48, Math.PI),
    matChrome
  );
  icPuller.add(pullArch);

  const archRivet = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.054, 32), matJoint);
  archRivet.rotation.x = Math.PI / 2;
  archRivet.position.set(0, 0.115, 0);
  icPuller.add(archRivet);

  // Twin spring legs + ESD Cobalt-Blue grip pads + 3 anti-slip ribs + 90° inward L-hooks
  [-1, 1].forEach((side) => {
    const px = side * 0.115;

    // Tapered brushed-steel spring leg
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.019, 0.015, 0.3, 32), matChrome);
    leg.position.set(px, -0.15, 0);
    icPuller.add(leg);

    // Ergonomic Cobalt-Blue ESD-insulated outer finger grip pad
    const gripShape = makeRoundedRectShape(0.052, 0.165, 0.016);
    const gripGeo = new THREE.ExtrudeGeometry(gripShape, {
      depth: 0.052,
      curveSegments: 24,
      bevelEnabled: true,
      bevelThickness: 0.008,
      bevelSize: 0.007,
      bevelSegments: 6,
    });
    gripGeo.center();
    const gripPad = new THREE.Mesh(gripGeo, matBlue);
    gripPad.position.set(px + side * 0.014, -0.115, 0);
    icPuller.add(gripPad);

    // 3 dark anti-slip horizontal ribs per ESD grip
    [-0.045, 0, 0.045].forEach((ry) => {
      const gRib = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.013, 0.056), matJoint);
      gRib.position.set(px + side * 0.043, -0.115 + ry, 0);
      icPuller.add(gRib);
    });

    // Precision 90° inward-bent L-hook prong tip
    const hook = new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.022, 0.036), matChrome);
    hook.position.set(px - side * 0.028, -0.302, 0);
    icPuller.add(hook);

    const hookTip = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.032, 0.032), matJoint);
    hookTip.position.set(px - side * 0.056, -0.292, 0);
    icPuller.add(hookTip);
  });

  icPuller.visible = false;
  rightElbow.add(icPuller);

  // =========================================================================
  // 7. BALANCED SLIGHTLY SMALLER CHIBI HELMET (0.87x) + LARGER OLED EYES
  // =========================================================================
  const headPivot = new THREE.Group();
  headPivot.rotation.order = 'XYZ';
  headPivot.position.set(0, 1.03, 0);
  bodyGroup.add(headPivot);

  const headScaleGroup = new THREE.Group();
  headScaleGroup.scale.setScalar(0.87);
  headPivot.add(headScaleGroup);

  const helmet = new THREE.Mesh(new THREE.SphereGeometry(0.65, 96, 72), matWhite);
  helmet.scale.set(1.08, 0.94, 1.0);
  helmet.position.set(0, 0.44, -0.02);
  headScaleGroup.add(helmet);

  const helmetCollar = new THREE.Mesh(
    new THREE.TorusGeometry(0.515, 0.068, 32, 72),
    matWhite
  );
  helmetCollar.rotation.x = Math.PI / 2;
  helmetCollar.scale.set(1.12, 1.0, 0.9);
  helmetCollar.position.set(0, 0.08, 0.0);
  headScaleGroup.add(helmetCollar);

  const chinLipShape = makeRoundedRectShape(0.28, 0.11, 0.035);
  const chinLipGeo = new THREE.ExtrudeGeometry(chinLipShape, {
    depth: 0.08,
    curveSegments: 32,
    bevelEnabled: true,
    bevelThickness: 0.022,
    bevelSize: 0.018,
    bevelSegments: 10,
  });
  chinLipGeo.center();
  const chinLip = new THREE.Mesh(chinLipGeo, matWhiteTrim);
  chinLip.position.set(0, 0.095, 0.545);
  chinLip.rotation.x = -0.16;
  headScaleGroup.add(chinLip);

  const visorPos: [number, number, number] = [0, 0.495, 0.145];
  const visorScale: [number, number, number] = [1.07, 0.93, 0.92];
  const visorRadius = 0.615;

  const visorFrame = new THREE.Mesh(new THREE.SphereGeometry(visorRadius * 1.022, 96, 72), matJoint);
  visorFrame.scale.set(visorScale[0], visorScale[1], visorScale[2] * 0.95);
  visorFrame.position.set(visorPos[0], visorPos[1] - 0.008, visorPos[2] - 0.032);
  headScaleGroup.add(visorFrame);

  const visorGlass = new THREE.Mesh(new THREE.SphereGeometry(visorRadius, 96, 72), matDark);
  visorGlass.scale.set(...visorScale);
  visorGlass.position.set(...visorPos);
  headScaleGroup.add(visorGlass);

  // Expanded angular coverage so bigger bold OLED eyes & hearts never clip at the visor edge
  const eyePhiLen = 1.54;
  const eyeThetaLen = 1.08;
  const curvedEyeGeo = new THREE.SphereGeometry(
    visorRadius * 1.007,
    72,
    48,
    Math.PI / 2 - eyePhiLen / 2,
    eyePhiLen,
    Math.PI / 2 + 0.05 - eyeThetaLen / 2,
    eyeThetaLen
  );
  const curvedEyeMesh = new THREE.Mesh(curvedEyeGeo, matFace);
  curvedEyeMesh.scale.set(...visorScale);
  curvedEyeMesh.position.set(...visorPos);
  headScaleGroup.add(curvedEyeMesh);

  [-1, 1].forEach((side) => {
    const earGroup = new THREE.Group();
    earGroup.position.set(side * 0.69, 0.42, 0.01);
    headScaleGroup.add(earGroup);

    const gasket = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.165, 0.06, 64), matJoint);
    gasket.rotation.z = Math.PI / 2;
    gasket.position.x = -side * 0.025;
    earGroup.add(gasket);

    const earCap = new THREE.Mesh(new THREE.CylinderGeometry(0.142, 0.15, 0.105, 64), matBlue);
    earCap.rotation.z = Math.PI / 2;
    earGroup.add(earCap);

    const earLedRing = new THREE.Mesh(new THREE.TorusGeometry(0.095, 0.009, 24, 64), matGlow);
    earLedRing.rotation.y = Math.PI / 2;
    earLedRing.position.x = side * 0.056;
    earGroup.add(earLedRing);

    const earPin = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.048, 0.125, 48), matWhite);
    earPin.rotation.z = Math.PI / 2;
    earPin.position.x = side * 0.008;
    earGroup.add(earPin);

    const lowerTab = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.2, 0.12), matWhite);
    lowerTab.position.set(-side * 0.025, -0.18, -0.01);
    lowerTab.rotation.z = side * 0.18;
    earGroup.add(lowerTab);
  });

  // =========================================================================
  // 8. PLUSH SCULPTED 3D SANTA HAT (Reuses antennaPivot so bounce works everywhere!)
  // =========================================================================
  const hatBrimGroup = new THREE.Group();
  hatBrimGroup.position.set(0, 0.87, -0.05);
  hatBrimGroup.rotation.set(-0.18, 0, -0.08);
  headScaleGroup.add(hatBrimGroup);

  // Core plush white fur brim torus
  const brimTorus = new THREE.Mesh(
    new THREE.TorusGeometry(0.51, 0.095, 24, 64),
    matSantaFur
  );
  brimTorus.rotation.x = Math.PI / 2;
  brimTorus.scale.set(1.06, 0.98, 1);
  hatBrimGroup.add(brimTorus);

  // 18 overlapping fluffy snow-white fur puffs around the brim ring
  const puffCount = 18;
  for (let i = 0; i < puffCount; i++) {
    const theta = (i / puffCount) * Math.PI * 2;
    const radVar = ((i * 17) % 5) * 0.0055 - 0.011;
    const puff = new THREE.Mesh(
      new THREE.SphereGeometry(0.096 + radVar, 16, 12),
      matSantaFur
    );
    puff.position.set(
      Math.cos(theta) * 0.54,
      (((i * 13) % 3) - 1) * 0.012,
      Math.sin(theta) * 0.5
    );
    hatBrimGroup.add(puff);
  }

  // Reposition antennaPivot to hat crown so ALL existing animations bounce the Santa hat naturally!
  const antennaPivot = new THREE.Group();
  antennaPivot.rotation.order = 'XYZ';
  antennaPivot.position.set(0, 0.87, -0.05);
  antennaPivot.rotation.set(-0.18, 0, -0.08);
  headScaleGroup.add(antennaPivot);

  // Smooth curved drooping velvet cone built from 20 overlapping spheres along a 3D spline
  const hatCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.02, 0),
    new THREE.Vector3(0.06, 0.26, -0.05),
    new THREE.Vector3(0.26, 0.44, -0.11),
    new THREE.Vector3(0.50, 0.40, -0.12),
    new THREE.Vector3(0.64, 0.20, -0.09),
  ]);
  const coneSteps = 20;
  for (let i = 0; i <= coneSteps; i++) {
    const t = i / coneSteps;
    const pt = hatCurve.getPoint(t);
    const radius = 0.48 * Math.pow(1 - t, 0.92) + 0.06 * t;
    const seg = new THREE.Mesh(new THREE.SphereGeometry(radius, 22, 16), matSantaRed);
    seg.position.copy(pt);
    if (i < 4) {
      seg.scale.set(1.06, 0.88, 0.96);
    }
    antennaPivot.add(seg);
  }

  // Fluffy white pom-pom at the drooping tip
  const pomGroup = new THREE.Group();
  pomGroup.position.set(0.65, 0.17, -0.08);
  antennaPivot.add(pomGroup);

  const pomCore = new THREE.Mesh(new THREE.SphereGeometry(0.125, 24, 18), matSantaFur);
  pomGroup.add(pomCore);

  for (let i = 0; i < 8; i++) {
    const phi = (i / 8) * Math.PI * 2;
    const elev = i % 2 === 0 ? 0.036 : -0.036;
    const micro = new THREE.Mesh(new THREE.SphereGeometry(0.062, 14, 12), matSantaFur);
    micro.position.set(Math.cos(phi) * 0.085, elev, Math.sin(phi) * 0.085);
    pomGroup.add(micro);
  }

  const dispose = () => {
    root.traverse((obj) => {
      if (obj instanceof THREE.Mesh) {
        obj.geometry.dispose();
      }
    });
    matWhite.dispose();
    matWhiteTrim.dispose();
    matBlue.dispose();
    matJoint.dispose();
    matChrome.dispose();
    matDark.dispose();
    matSole.dispose();
    matSantaRed.dispose();
    matSantaFur.dispose();
    matGlow.dispose();
    matFace.dispose();
    faceTex.dispose();
  };

  const setHolidayHat = (visible: boolean) => {
    hatBrimGroup.visible = visible;
    antennaPivot.visible = visible;
  };

  return {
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
    faceTex,
    setMood,
    getMood: () => currentMood,
    setHolidayHat,
    materials: {
      matWhite,
      matWhiteTrim,
      matBlue,
      matJoint,
      matChrome,
      matDark,
      matGlow,
      matFace,
    },
    dispose,
  };
}
