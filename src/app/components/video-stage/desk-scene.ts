import * as THREE from 'three';

export interface DeskSceneOptions {
  canvas: HTMLCanvasElement;
  accentCss: string;
  isDark: boolean;
  onStatus: (message: string) => void;
  onLampChange: (isOn: boolean) => void;
}

export interface DeskSceneHandle {
  setPointer: (nx: number, ny: number) => void;
  orbitBy: (dx: number, dy: number) => void;
  setDragging: (active: boolean) => void;
  handleClick: (clientX: number, clientY: number) => void;
  toggleLamp: () => void;
  resetView: () => void;
  resize: () => void;
  dispose: () => void;
}

function clamp(v: number, a: number, b: number): number {
  return v < a ? a : v > b ? b : v;
}

function roundedRectShape(w: number, h: number, r: number): THREE.Shape {
  const x = -w / 2;
  const y = -h / 2;
  const s = new THREE.Shape();
  s.moveTo(x + r, y);
  s.lineTo(x + w - r, y);
  s.quadraticCurveTo(x + w, y, x + w, y + r);
  s.lineTo(x + w, y + h - r);
  s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  s.lineTo(x + r, y + h);
  s.quadraticCurveTo(x, y + h, x, y + h - r);
  s.lineTo(x, y + r);
  s.quadraticCurveTo(x, y, x + r, y);
  return s;
}

function createCodeScreenTexture(accentCss: string) {
  const c = document.createElement('canvas');
  c.width = 640;
  c.height = 360;
  const ctx = c.getContext('2d');
  const texture = new THREE.CanvasTexture(c);
  texture.colorSpace = THREE.SRGBColorSpace;

  const lines: [string, string][] = [
    ['#7c8599', '01  // backend/hl7_pipeline.py'],
    ['#e2a866', '02  @router.post("/orders/sync")'],
    ['#8ec07c', '03  async def sync_batch(payload: BatchIn):'],
    ['#ebdbb2', '04      nodes = await hl7.parse_stream(payload)'],
    ['#83a598', '05      records = db.bulk_upsert(nodes)'],
    ['#d3869b', '06      return {"synced": len(records), "ok": True}'],
    ['#7c8599', '07  '],
    ['#e2a866', '08  export class PortfolioStage {'],
    ['#8ec07c', '09      readonly status = signal("ONLINE");'],
    ['#ebdbb2', '10      renderFrame(t: number): void { ... }'],
    ['#7c8599', '11  }'],
  ];

  const draw = (t: number, pulse: number) => {
    if (!ctx) return;
    ctx.fillStyle = '#0e1014';
    ctx.fillRect(0, 0, c.width, c.height);

    ctx.fillStyle = '#181b22';
    ctx.fillRect(0, 0, c.width, 32);
    ['#ef6b6b', '#e6b450', '#69c37a'].forEach((col, i) => {
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.arc(20 + i * 18, 16, 4.5, 0, Math.PI * 2);
      ctx.fill();
    });

    ctx.fillStyle = '#9299a8';
    ctx.font = '13px monospace';
    ctx.fillText('maheshkumar — workspace.ts', 86, 20);

    const visibleCount = Math.floor((t * 3.5) % lines.length) + 4;
    ctx.font = '15px monospace';
    lines.forEach(([color, text], i) => {
      if (i > visibleCount) return;
      ctx.fillStyle = color;
      ctx.fillText(text, 24, 68 + i * 23);
    });

    if (Math.floor(t * 2.5) % 2 === 0) {
      ctx.fillStyle = accentCss;
      const curY = 55 + Math.min(visibleCount, lines.length - 1) * 23;
      ctx.fillRect(24, curY + 18, 10, 16);
    }

    ctx.fillStyle = pulse > 0.1 ? '#1e6b4f' : '#161920';
    ctx.fillRect(0, c.height - 34, c.width, 34);
    ctx.fillStyle = '#edeae2';
    ctx.font = '13px monospace';
    ctx.fillText(
      pulse > 0.1
        ? '✓ BUILD PASS  |  TESTS 2/2 PASSED  |  API 200 OK'
        : '● TS / PYTHON LSP READY  |  241 FRAMES BUFFERED',
      20,
      c.height - 12,
    );

    texture.needsUpdate = true;
  };

  return { texture, draw };
}

function createTelemetryScreenTexture(accentCss: string) {
  const c = document.createElement('canvas');
  c.width = 480;
  c.height = 300;
  const ctx = c.getContext('2d');
  const texture = new THREE.CanvasTexture(c);
  texture.colorSpace = THREE.SRGBColorSpace;

  const draw = (t: number) => {
    if (!ctx) return;
    ctx.fillStyle = '#101216';
    ctx.fillRect(0, 0, c.width, c.height);

    ctx.fillStyle = '#8b92a1';
    ctx.font = '13px monospace';
    ctx.fillText('TELEMETRY // API THROUGHPUT', 22, 32);

    ctx.strokeStyle = 'rgba(255,255,255,0.07)';
    ctx.lineWidth = 1;
    for (let y = 70; y <= 230; y += 40) {
      ctx.beginPath();
      ctx.moveTo(22, y);
      ctx.lineTo(458, y);
      ctx.stroke();
    }

    ctx.strokeStyle = accentCss;
    ctx.lineWidth = 3;
    ctx.beginPath();
    for (let x = 22; x <= 458; x += 6) {
      const y = 155 + Math.sin(x * 0.025 - t * 3.2) * 34 + Math.cos(x * 0.05 + t) * 14;
      if (x === 22) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();

    ctx.fillStyle = '#69c37a';
    ctx.font = 'bold 14px monospace';
    ctx.fillText('200 OK   99.98% UPTIME   PGSQL + DJANGO', 22, 272);

    texture.needsUpdate = true;
  };

  return { texture, draw };
}

/** Builds and animates the 3D seated male developer and studio workstation diorama. */
export function createDeskScene(options: DeskSceneOptions): DeskSceneHandle {
  const { canvas, accentCss, isDark, onStatus, onLampChange } = options;
  const disposables: { dispose(): void }[] = [];
  const track = <T extends { dispose(): void }>(obj: T): T => {
    disposables.push(obj);
    return obj;
  };

  const width = canvas.clientWidth || 680;
  const height = canvas.clientHeight || 420;

  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: true,
    powerPreference: 'high-performance',
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(width, height, false);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(34, width / height, 0.1, 50);
  camera.position.set(0, 1.55, 5.75);
  camera.lookAt(0, 0.12, 0);

  const accentColor = new THREE.Color(accentCss);

  // Studio 3-point lighting
  scene.add(
    new THREE.HemisphereLight(isDark ? 0xdad5cc : 0xfffdf8, isDark ? 0x161614 : 0x8d887d, 0.98),
  );

  const keyLight = new THREE.DirectionalLight(0xfff9f0, 1.55);
  keyLight.position.set(4.2, 5.6, 4.4);
  keyLight.castShadow = true;
  keyLight.shadow.mapSize.set(1024, 1024);
  keyLight.shadow.camera.near = 1;
  keyLight.shadow.camera.far = 16;
  keyLight.shadow.camera.left = -3.2;
  keyLight.shadow.camera.right = 3.2;
  keyLight.shadow.camera.top = 2.8;
  keyLight.shadow.camera.bottom = -2.2;
  keyLight.shadow.bias = -0.0005;
  scene.add(keyLight);

  const rimLight = new THREE.DirectionalLight(accentColor, 0.85);
  rimLight.position.set(-4.0, 2.8, -3.6);
  scene.add(rimLight);

  // Materials
  const deskMat = track(
    new THREE.MeshStandardMaterial({
      color: isDark ? 0x262320 : 0xc7aa87,
      roughness: 0.72,
      metalness: 0.04,
    }),
  );
  const matPadMat = track(
    new THREE.MeshStandardMaterial({ color: 0x202226, roughness: 0.92, metalness: 0.02 }),
  );
  const aluMat = track(
    new THREE.MeshStandardMaterial({
      color: isDark ? 0x7e838c : 0xd2d5da,
      roughness: 0.28,
      metalness: 0.82,
    }),
  );
  const darkAluMat = track(
    new THREE.MeshStandardMaterial({ color: 0x1c1e22, roughness: 0.36, metalness: 0.75 }),
  );
  const glassMat = track(
    new THREE.MeshStandardMaterial({ color: 0x0b0d10, roughness: 0.14, metalness: 0.45 }),
  );
  const capMat = track(
    new THREE.MeshStandardMaterial({ color: 0xebe7df, roughness: 0.65, metalness: 0.05 }),
  );
  const accentCapMat = track(
    new THREE.MeshStandardMaterial({ color: accentColor, roughness: 0.48, metalness: 0.12 }),
  );
  const accentGlowMat = track(
    new THREE.MeshStandardMaterial({
      color: accentColor,
      emissive: accentColor,
      emissiveIntensity: 0.85,
      roughness: 0.25,
    }),
  );
  const ceramicMat = track(
    new THREE.MeshStandardMaterial({ color: 0xf4f1ea, roughness: 0.42, metalness: 0.04 }),
  );
  const coffeeMat = track(
    new THREE.MeshStandardMaterial({ color: 0x2b1910, roughness: 0.16, metalness: 0.1 }),
  );
  const brassMat = track(
    new THREE.MeshStandardMaterial({ color: 0xc29b61, roughness: 0.28, metalness: 0.84 }),
  );
  const bulbMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xfff3d6,
      emissive: 0xffcc7a,
      emissiveIntensity: 1.5,
      roughness: 0.2,
    }),
  );

  // Character materials (warm studio vinyl/matte)
  const skinMat = track(
    new THREE.MeshStandardMaterial({ color: 0xdfac86, roughness: 0.62, metalness: 0.02 }),
  );
  const hairMat = track(
    new THREE.MeshStandardMaterial({ color: 0x1b1d24, roughness: 0.76, metalness: 0.06 }),
  );
  const sweaterMat = track(
    new THREE.MeshStandardMaterial({
      color: isDark ? 0x333c4d : 0x252d3b,
      roughness: 0.86,
      metalness: 0.03,
    }),
  );
  const collarShirtMat = track(
    new THREE.MeshStandardMaterial({ color: 0xeeece6, roughness: 0.75 }),
  );
  const pantsMat = track(
    new THREE.MeshStandardMaterial({ color: 0x1a1c22, roughness: 0.88, metalness: 0.02 }),
  );
  const shoeMat = track(
    new THREE.MeshStandardMaterial({ color: 0x272930, roughness: 0.65 }),
  );
  const soleMat = track(
    new THREE.MeshStandardMaterial({ color: 0xedeae2, roughness: 0.55 }),
  );
  const chairMeshMat = track(
    new THREE.MeshStandardMaterial({ color: 0x24262b, roughness: 0.82, metalness: 0.08 }),
  );

  const root = new THREE.Group();
  scene.add(root);

  // Ground shadow plane at y = -0.82
  const floorY = -0.82;
  const shadowFloor = new THREE.Mesh(
    track(new THREE.PlaneGeometry(9, 7)),
    track(new THREE.ShadowMaterial({ opacity: isDark ? 0.45 : 0.16 })),
  );
  shadowFloor.rotation.x = -Math.PI / 2;
  shadowFloor.position.y = floorY;
  shadowFloor.receiveShadow = true;
  root.add(shadowFloor);

  // 1. Beveled architectural desk + sleek tapered legs
  const slabGeo = track(
    new THREE.ExtrudeGeometry(roundedRectShape(3.1, 1.78, 0.09), {
      depth: 0.075,
      bevelEnabled: true,
      bevelThickness: 0.022,
      bevelSize: 0.022,
      bevelSegments: 4,
    }),
  );
  slabGeo.center();
  const slab = new THREE.Mesh(slabGeo, deskMat);
  slab.rotation.x = Math.PI / 2;
  slab.position.set(0, -0.055, -0.14);
  slab.castShadow = true;
  slab.receiveShadow = true;
  root.add(slab);

  const legGeo = track(new THREE.CylinderGeometry(0.03, 0.022, 0.74, 14));
  const footBarGeo = track(new THREE.BoxGeometry(0.06, 0.032, 1.38));
  [-1.34, 1.34].forEach((lx) => {
    [-0.78, 0.48].forEach((lz) => {
      const leg = new THREE.Mesh(legGeo, darkAluMat);
      leg.position.set(lx, -0.45, lz);
      leg.castShadow = true;
      root.add(leg);
    });
    const sled = new THREE.Mesh(footBarGeo, darkAluMat);
    sled.position.set(lx, floorY + 0.016, -0.15);
    sled.castShadow = true;
    root.add(sled);
  });

  // Wool desk mat
  const padGeo = track(
    new THREE.ExtrudeGeometry(roundedRectShape(1.96, 1.04, 0.045), {
      depth: 0.01,
      bevelEnabled: true,
      bevelThickness: 0.004,
      bevelSize: 0.004,
      bevelSegments: 2,
    }),
  );
  padGeo.center();
  const pad = new THREE.Mesh(padGeo, matPadMat);
  pad.rotation.x = Math.PI / 2;
  pad.position.set(0.02, 0.006, 0.06);
  pad.receiveShadow = true;
  root.add(pad);

  const interactiveHits: THREE.Object3D[] = [];

  // 2. Studio Display (center-back)
  const monitorGroup = new THREE.Group();
  monitorGroup.position.set(-0.04, 0.008, -0.58);
  root.add(monitorGroup);

  const monFootGeo = track(
    new THREE.ExtrudeGeometry(roundedRectShape(0.54, 0.4, 0.028), {
      depth: 0.014,
      bevelEnabled: true,
      bevelThickness: 0.005,
      bevelSize: 0.005,
      bevelSegments: 3,
    }),
  );
  monFootGeo.center();
  const monFoot = new THREE.Mesh(monFootGeo, aluMat);
  monFoot.rotation.x = Math.PI / 2;
  monFoot.position.set(0, 0.012, 0.02);
  monFoot.castShadow = true;
  monitorGroup.add(monFoot);

  const monNeck = new THREE.Mesh(track(new THREE.BoxGeometry(0.14, 0.5, 0.028)), aluMat);
  monNeck.position.set(0, 0.26, -0.07);
  monNeck.rotation.x = -0.08;
  monNeck.castShadow = true;
  monitorGroup.add(monNeck);

  const displayHead = new THREE.Group();
  displayHead.position.set(0, 0.7, 0.02);
  displayHead.rotation.x = -0.05;
  monitorGroup.add(displayHead);

  const panelShellGeo = track(
    new THREE.ExtrudeGeometry(roundedRectShape(1.66, 0.98, 0.036), {
      depth: 0.032,
      bevelEnabled: true,
      bevelThickness: 0.01,
      bevelSize: 0.01,
      bevelSegments: 3,
    }),
  );
  panelShellGeo.center();
  const panelShell = new THREE.Mesh(panelShellGeo, aluMat);
  panelShell.castShadow = true;
  panelShell.userData['interactive'] = 'screen';
  displayHead.add(panelShell);

  const bezelMesh = new THREE.Mesh(
    track(
      new THREE.ExtrudeGeometry(roundedRectShape(1.6, 0.92, 0.028), {
        depth: 0.008,
        bevelEnabled: false,
      }),
    ),
    glassMat,
  );
  bezelMesh.geometry.center();
  bezelMesh.position.set(0, 0, 0.024);
  bezelMesh.userData['interactive'] = 'screen';
  displayHead.add(bezelMesh);

  const mainScreenTex = createCodeScreenTexture(accentCss);
  track(mainScreenTex.texture);
  const mainScreenMat = track(
    new THREE.MeshBasicMaterial({ map: mainScreenTex.texture, toneMapped: false }),
  );
  const mainScreen = new THREE.Mesh(track(new THREE.PlaneGeometry(1.52, 0.85)), mainScreenMat);
  mainScreen.position.set(0, 0, 0.03);
  mainScreen.userData['interactive'] = 'screen';
  displayHead.add(mainScreen);
  interactiveHits.push(monitorGroup);

  // 3. Secondary 15" Aluminum Laptop (angled on the right side of desk, facing developer & camera)
  const laptopGroup = new THREE.Group();
  laptopGroup.position.set(1.06, 0.014, -0.24);
  laptopGroup.rotation.y = -0.56;
  root.add(laptopGroup);

  const laptopBaseGeo = track(
    new THREE.ExtrudeGeometry(roundedRectShape(0.84, 0.58, 0.024), {
      depth: 0.018,
      bevelEnabled: true,
      bevelThickness: 0.005,
      bevelSize: 0.005,
      bevelSegments: 2,
    }),
  );
  laptopBaseGeo.center();
  const laptopBase = new THREE.Mesh(laptopBaseGeo, aluMat);
  laptopBase.rotation.x = Math.PI / 2;
  laptopBase.position.y = 0.012;
  laptopBase.castShadow = true;
  laptopGroup.add(laptopBase);

  const lPad = new THREE.Mesh(track(new THREE.PlaneGeometry(0.28, 0.19)), darkAluMat);
  lPad.rotation.x = -Math.PI / 2;
  lPad.position.set(0, 0.027, 0.14);
  laptopGroup.add(lPad);

  const lKeys = new THREE.Mesh(track(new THREE.PlaneGeometry(0.68, 0.24)), darkAluMat);
  lKeys.rotation.x = -Math.PI / 2;
  lKeys.position.set(0, 0.027, -0.09);
  laptopGroup.add(lKeys);

  const laptopLidPivot = new THREE.Group();
  laptopLidPivot.position.set(0, 0.02, -0.28);
  laptopLidPivot.rotation.x = -0.26;
  laptopGroup.add(laptopLidPivot);

  const laptopLidGeo = track(
    new THREE.ExtrudeGeometry(roundedRectShape(0.84, 0.56, 0.022), {
      depth: 0.01,
      bevelEnabled: true,
      bevelThickness: 0.004,
      bevelSize: 0.004,
      bevelSegments: 2,
    }),
  );
  laptopLidGeo.center();
  const laptopLid = new THREE.Mesh(laptopLidGeo, aluMat);
  laptopLid.position.set(0, 0.28, 0);
  laptopLid.castShadow = true;
  laptopLid.userData['interactive'] = 'screen';
  laptopLidPivot.add(laptopLid);

  const laptopTex = createTelemetryScreenTexture(accentCss);
  track(laptopTex.texture);
  const laptopScreenMat = track(
    new THREE.MeshBasicMaterial({ map: laptopTex.texture, toneMapped: false }),
  );
  const laptopScreen = new THREE.Mesh(track(new THREE.PlaneGeometry(0.76, 0.49)), laptopScreenMat);
  laptopScreen.position.set(0, 0.28, 0.01);
  laptopScreen.userData['interactive'] = 'screen';
  laptopLidPivot.add(laptopScreen);
  interactiveHits.push(laptopGroup);

  // 4. 65% Mechanical Keyboard + Mouse
  const kbGroup = new THREE.Group();
  kbGroup.position.set(0, 0.02, 0.2);
  kbGroup.rotation.x = 0.08;
  root.add(kbGroup);

  const kbBodyGeo = track(
    new THREE.ExtrudeGeometry(roundedRectShape(0.96, 0.35, 0.02), {
      depth: 0.032,
      bevelEnabled: true,
      bevelThickness: 0.006,
      bevelSize: 0.006,
      bevelSegments: 2,
    }),
  );
  kbBodyGeo.center();
  const kbBody = new THREE.Mesh(kbBodyGeo, darkAluMat);
  kbBody.rotation.x = Math.PI / 2;
  kbBody.castShadow = true;
  kbGroup.add(kbBody);

  const underglow = new THREE.Mesh(track(new THREE.BoxGeometry(0.92, 0.006, 0.31)), accentGlowMat);
  underglow.position.set(0, -0.014, 0);
  kbGroup.add(underglow);

  const keyGeo = track(new THREE.BoxGeometry(0.044, 0.02, 0.044));
  const cols = 14;
  const rows = 5;
  const keysInstanced = new THREE.InstancedMesh(keyGeo, capMat, cols * rows);
  keysInstanced.castShadow = true;
  const dummy = new THREE.Object3D();
  let kIdx = 0;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const skipSpace = r === 4 && c >= 4 && c <= 7;
      dummy.position.set(-0.4 + c * 0.061, 0.023, -0.114 + r * 0.057);
      dummy.scale.set(skipSpace ? 0 : 1, 1, 1);
      dummy.updateMatrix();
      keysInstanced.setMatrixAt(kIdx++, dummy.matrix);
    }
  }
  keysInstanced.instanceMatrix.needsUpdate = true;
  kbGroup.add(keysInstanced);

  const spacebar = new THREE.Mesh(track(new THREE.BoxGeometry(0.25, 0.02, 0.044)), capMat);
  spacebar.position.set(-0.065, 0.023, 0.114);
  kbGroup.add(spacebar);

  const escKey = new THREE.Mesh(track(new THREE.BoxGeometry(0.046, 0.022, 0.046)), accentCapMat);
  escKey.position.set(-0.4, 0.024, -0.114);
  kbGroup.add(escKey);

  const enterKey = new THREE.Mesh(track(new THREE.BoxGeometry(0.082, 0.022, 0.044)), accentCapMat);
  enterKey.position.set(0.36, 0.024, 0.0);
  kbGroup.add(enterKey);

  const mouseGeo = track(
    new THREE.SphereGeometry(0.105, 22, 14, 0, Math.PI * 2, 0, Math.PI * 0.55),
  );
  const mouse = new THREE.Mesh(mouseGeo, capMat);
  mouse.scale.set(0.84, 0.44, 1.36);
  mouse.position.set(0.72, 0.011, 0.24);
  mouse.castShadow = true;
  root.add(mouse);

  // 5. Articulated Desk Lamp (back-right edge of desk, hierarchically rigged joints, clickable)
  const lampGroup = new THREE.Group();
  lampGroup.position.set(1.22, 0.005, 0.34);
  lampGroup.rotation.y = -0.14;
  root.add(lampGroup);

  const lampBase = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.14, 0.16, 0.034, 24)),
    darkAluMat,
  );
  lampBase.position.y = 0.017;
  lampBase.castShadow = true;
  lampBase.userData['interactive'] = 'lamp';
  lampGroup.add(lampBase);

  const jointGeo = track(new THREE.CylinderGeometry(0.024, 0.024, 0.048, 14));
  const addKnuckle = (parent: THREE.Object3D) => {
    const knuckle = new THREE.Mesh(jointGeo, brassMat);
    knuckle.rotation.x = Math.PI / 2;
    knuckle.userData['interactive'] = 'lamp';
    parent.add(knuckle);
  };

  const lowerPivot = new THREE.Group();
  lowerPivot.position.set(0, 0.034, 0);
  lowerPivot.rotation.z = -0.28;
  lampGroup.add(lowerPivot);
  addKnuckle(lowerPivot);

  const armLower = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.016, 0.018, 0.48, 12)),
    brassMat,
  );
  armLower.position.set(0, 0.24, 0);
  armLower.castShadow = true;
  armLower.userData['interactive'] = 'lamp';
  lowerPivot.add(armLower);

  const elbowPivot = new THREE.Group();
  elbowPivot.position.set(0, 0.48, 0);
  elbowPivot.rotation.z = 1.18;
  lowerPivot.add(elbowPivot);
  addKnuckle(elbowPivot);

  const armUpper = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.014, 0.016, 0.46, 12)),
    brassMat,
  );
  armUpper.position.set(0, 0.23, 0);
  armUpper.castShadow = true;
  armUpper.userData['interactive'] = 'lamp';
  elbowPivot.add(armUpper);

  const headPivot = new THREE.Group();
  headPivot.position.set(0, 0.46, 0);
  headPivot.rotation.z = -1.25;
  elbowPivot.add(headPivot);
  addKnuckle(headPivot);

  const shadeCap = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.038, 0.046, 0.055, 20)),
    darkAluMat,
  );
  shadeCap.position.set(0, -0.025, 0);
  shadeCap.userData['interactive'] = 'lamp';
  headPivot.add(shadeCap);

  const shadeMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x1c1e22,
      roughness: 0.36,
      metalness: 0.75,
      side: THREE.DoubleSide,
    }),
  );
  const shade = new THREE.Mesh(
    track(new THREE.ConeGeometry(0.14, 0.165, 24, 1, true)),
    shadeMat,
  );
  shade.position.set(0, -0.105, 0);
  shade.castShadow = true;
  shade.userData['interactive'] = 'lamp';
  headPivot.add(shade);

  const bulb = new THREE.Mesh(track(new THREE.SphereGeometry(0.046, 16, 16)), bulbMat);
  bulb.position.set(0, -0.125, 0);
  bulb.userData['interactive'] = 'lamp';
  headPivot.add(bulb);

  const lampSpot = new THREE.SpotLight(0xffcf87, 3.4, 5.5, Math.PI / 3.8, 0.65, 1.3);
  lampSpot.position.set(0, -0.14, 0);
  lampSpot.target.position.set(0, -1.25, 0);
  headPivot.add(lampSpot);
  headPivot.add(lampSpot.target);
  interactiveHits.push(lampGroup);

  // 6. Ceramic Coffee Mug (near-left beside keyboard)
  const mugGroup = new THREE.Group();
  mugGroup.position.set(-0.84, 0.005, 0.24);
  root.add(mugGroup);

  const mugPts = [
    new THREE.Vector2(0, 0),
    new THREE.Vector2(0.085, 0),
    new THREE.Vector2(0.098, 0.036),
    new THREE.Vector2(0.094, 0.19),
    new THREE.Vector2(0.082, 0.19),
    new THREE.Vector2(0.078, 0.028),
    new THREE.Vector2(0, 0.028),
  ];
  const mugMesh = new THREE.Mesh(track(new THREE.LatheGeometry(mugPts, 24)), ceramicMat);
  mugMesh.castShadow = true;
  mugGroup.add(mugMesh);

  const mugHandle = new THREE.Mesh(
    track(new THREE.TorusGeometry(0.054, 0.012, 10, 18, Math.PI)),
    ceramicMat,
  );
  mugHandle.rotation.z = -Math.PI / 2;
  mugHandle.position.set(0.088, 0.105, 0);
  mugGroup.add(mugHandle);

  const espresso = new THREE.Mesh(track(new THREE.CircleGeometry(0.078, 20)), coffeeMat);
  espresso.rotation.x = -Math.PI / 2;
  espresso.position.y = 0.168;
  mugGroup.add(espresso);

  const steamGeo = track(new THREE.TorusGeometry(0.035, 0.0045, 8, 18));
  const steamMat = track(
    new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.2 }),
  );
  const steams = [0, 1, 2].map((offset) => {
    const ring = new THREE.Mesh(steamGeo, steamMat);
    ring.rotation.x = Math.PI / 2;
    ring.position.set(0, 0.22 + offset * 0.075, 0);
    mugGroup.add(ring);
    return ring;
  });

  // 7. Ergonomic Office Chair + Seated Male Developer (at z = +0.86, facing -Z monitor)
  const devStation = new THREE.Group();
  devStation.position.set(0, 0, 0.86);
  root.add(devStation);

  // Chair 5-star base & column grounded at floorY (-0.82)
  const hubY = floorY + 0.075;
  const hub = new THREE.Mesh(track(new THREE.CylinderGeometry(0.055, 0.06, 0.06, 16)), darkAluMat);
  hub.position.y = hubY;
  devStation.add(hub);

  const spokeGeo = track(new THREE.CylinderGeometry(0.016, 0.022, 0.34, 10));
  const wheelGeo = track(new THREE.CylinderGeometry(0.032, 0.032, 0.024, 12));
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    const arm = new THREE.Mesh(spokeGeo, aluMat);
    arm.position.set(Math.sin(a) * 0.16, hubY - 0.015, Math.cos(a) * 0.16);
    arm.rotation.y = a;
    arm.rotation.x = Math.PI / 2 + 0.08;
    arm.castShadow = true;
    devStation.add(arm);

    const wheel = new THREE.Mesh(wheelGeo, darkAluMat);
    wheel.rotation.z = Math.PI / 2;
    wheel.position.set(Math.sin(a) * 0.31, floorY + 0.032, Math.cos(a) * 0.31);
    devStation.add(wheel);
  }

  const gasLift = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.032, 0.036, 0.38, 16)),
    darkAluMat,
  );
  gasLift.position.y = -0.54;
  devStation.add(gasLift);

  const seatGeo = track(
    new THREE.ExtrudeGeometry(roundedRectShape(0.5, 0.46, 0.06), {
      depth: 0.05,
      bevelEnabled: true,
      bevelThickness: 0.022,
      bevelSize: 0.022,
      bevelSegments: 3,
    }),
  );
  seatGeo.center();
  const seatMesh = new THREE.Mesh(seatGeo, chairMeshMat);
  seatMesh.rotation.x = Math.PI / 2;
  seatMesh.position.set(0, -0.32, 0);
  seatMesh.castShadow = true;
  devStation.add(seatMesh);

  // Curved backrest spine
  const spineCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, -0.34, 0.06),
    new THREE.Vector3(0, -0.29, 0.28),
    new THREE.Vector3(0, 0.08, 0.31),
    new THREE.Vector3(0, 0.42, 0.27),
  ]);
  const spineMesh = new THREE.Mesh(
    track(new THREE.TubeGeometry(spineCurve, 20, 0.022, 10, false)),
    aluMat,
  );
  spineMesh.castShadow = true;
  devStation.add(spineMesh);

  const backMeshGeo = track(
    new THREE.ExtrudeGeometry(roundedRectShape(0.44, 0.56, 0.07), {
      depth: 0.028,
      bevelEnabled: true,
      bevelThickness: 0.015,
      bevelSize: 0.015,
      bevelSegments: 3,
    }),
  );
  backMeshGeo.center();
  const backrest = new THREE.Mesh(backMeshGeo, chairMeshMat);
  backrest.position.set(0, 0.09, 0.25);
  backrest.rotation.x = 0.09;
  backrest.castShadow = true;
  devStation.add(backrest);

  // Bilateral chair armrests
  const armPadGeo = track(new THREE.BoxGeometry(0.065, 0.024, 0.24));
  const armPostGeo = track(new THREE.CylinderGeometry(0.016, 0.018, 0.22, 10));
  [-0.27, 0.27].forEach((ax) => {
    const post = new THREE.Mesh(armPostGeo, darkAluMat);
    post.position.set(ax, -0.22, 0.02);
    devStation.add(post);

    const rest = new THREE.Mesh(armPadGeo, chairMeshMat);
    rest.position.set(ax, -0.1, -0.02);
    rest.castShadow = true;
    devStation.add(rest);
  });

  // Seated Male Developer Figure (facing -Z toward monitor)
  const devRoot = new THREE.Group();
  devRoot.position.set(0, -0.28, 0.02);
  devStation.add(devRoot);
  interactiveHits.push(devRoot);

  // Hips & seated legs
  const thighGeo = track(new THREE.CapsuleGeometry(0.088, 0.28, 8, 16));
  const calfGeo = track(new THREE.CapsuleGeometry(0.072, 0.34, 8, 16));
  const shoeGeo = track(
    new THREE.ExtrudeGeometry(roundedRectShape(0.115, 0.22, 0.045), {
      depth: 0.055,
      bevelEnabled: true,
      bevelThickness: 0.015,
      bevelSize: 0.012,
      bevelSegments: 2,
    }),
  );
  shoeGeo.center();

  [-0.125, 0.125].forEach((lx) => {
    const thigh = new THREE.Mesh(thighGeo, pantsMat);
    thigh.rotation.x = Math.PI / 2 - 0.06;
    thigh.position.set(lx, 0.06, -0.18);
    thigh.castShadow = true;
    thigh.userData['interactive'] = 'developer';
    devRoot.add(thigh);

    const calf = new THREE.Mesh(calfGeo, pantsMat);
    calf.rotation.x = 0.08;
    calf.position.set(lx, -0.23, -0.36);
    calf.castShadow = true;
    devRoot.add(calf);

    const shoe = new THREE.Mesh(shoeGeo, shoeMat);
    shoe.rotation.x = Math.PI / 2;
    shoe.position.set(lx, -0.47, -0.41);
    shoe.castShadow = true;
    devRoot.add(shoe);

    const sole = new THREE.Mesh(track(new THREE.BoxGeometry(0.12, 0.022, 0.23)), soleMat);
    sole.position.set(lx, -0.51, -0.41);
    devRoot.add(sole);
  });

  // Upper Torso (subtle lean forward toward code)
  const torsoGroup = new THREE.Group();
  torsoGroup.position.set(0, 0.08, 0.04);
  torsoGroup.rotation.x = -0.1;
  devRoot.add(torsoGroup);

  const chestGeo = track(new THREE.CapsuleGeometry(0.185, 0.26, 12, 20));
  const chest = new THREE.Mesh(chestGeo, sweaterMat);
  chest.scale.set(1.16, 1, 0.74);
  chest.position.set(0, 0.22, 0);
  chest.castShadow = true;
  chest.userData['interactive'] = 'developer';
  torsoGroup.add(chest);

  // Subtle crewneck tee trim + collar
  const collarTrim = new THREE.Mesh(
    track(new THREE.TorusGeometry(0.095, 0.022, 10, 24)),
    collarShirtMat,
  );
  collarTrim.rotation.x = Math.PI / 2 + 0.14;
  collarTrim.position.set(0, 0.43, -0.02);
  torsoGroup.add(collarTrim);

  // Low-profile studio headphones resting comfortably on shoulders/collar
  const neckBand = new THREE.Mesh(
    track(new THREE.TorusGeometry(0.145, 0.016, 10, 24, Math.PI * 1.15)),
    darkAluMat,
  );
  neckBand.rotation.x = Math.PI / 2 + 0.35;
  neckBand.rotation.z = Math.PI * 0.42;
  neckBand.position.set(0, 0.43, -0.01);
  torsoGroup.add(neckBand);

  // Articulated Sculpted Arms & Typing Hands
  const upperArmGeo = track(new THREE.CapsuleGeometry(0.056, 0.22, 8, 14));
  const forearmGeo = track(new THREE.CapsuleGeometry(0.048, 0.24, 8, 14));
  const handGeo = track(new THREE.SphereGeometry(0.052, 16, 12));

  const createArm = (side: -1 | 1) => {
    const shoulder = new THREE.Group();
    shoulder.position.set(side * 0.24, 0.36, -0.04);
    torsoGroup.add(shoulder);

    const upperArm = new THREE.Mesh(upperArmGeo, sweaterMat);
    upperArm.position.set(side * 0.02, -0.11, -0.07);
    upperArm.rotation.x = 0.52;
    upperArm.rotation.z = side * -0.14;
    upperArm.castShadow = true;
    shoulder.add(upperArm);

    const elbow = new THREE.Group();
    elbow.position.set(side * 0.04, -0.19, -0.17);
    shoulder.add(elbow);

    const forearm = new THREE.Mesh(forearmGeo, sweaterMat);
    forearm.position.set(side * -0.05, -0.01, -0.18);
    forearm.rotation.x = Math.PI / 2 - 0.06;
    forearm.rotation.z = side * -0.24;
    forearm.castShadow = true;
    elbow.add(forearm);

    const hand = new THREE.Mesh(handGeo, skinMat);
    hand.scale.set(0.85, 0.52, 1.18);
    hand.position.set(side * -0.1, -0.03, -0.37);
    hand.castShadow = true;
    elbow.add(hand);

    return { shoulder, elbow, hand };
  };

  const leftArm = createArm(-1);
  const rightArm = createArm(1);

  // Sculpted Male Head (smooth vinyl/designer proportions — zero cones!)
  const neck = new THREE.Mesh(track(new THREE.CapsuleGeometry(0.062, 0.09, 8, 14)), skinMat);
  neck.position.set(0, 0.49, -0.01);
  torsoGroup.add(neck);

  const headGroup = new THREE.Group();
  headGroup.position.set(0, 0.67, -0.03);
  torsoGroup.add(headGroup);

  const cranium = new THREE.Mesh(track(new THREE.SphereGeometry(0.215, 32, 24)), skinMat);
  cranium.scale.set(0.88, 1.04, 0.94);
  cranium.castShadow = true;
  cranium.userData['interactive'] = 'developer';
  headGroup.add(cranium);

  // Subtle rounded jaw contour (capsule tucked horizontally, no sharp chin)
  const jawPad = new THREE.Mesh(track(new THREE.CapsuleGeometry(0.095, 0.065, 10, 16)), skinMat);
  jawPad.rotation.z = Math.PI / 2;
  jawPad.scale.set(0.85, 1.0, 0.88);
  jawPad.position.set(0, -0.13, -0.055);
  jawPad.userData['interactive'] = 'developer';
  headGroup.add(jawPad);

  // Ears
  const earGeo = track(new THREE.SphereGeometry(0.044, 14, 12));
  [-1, 1].forEach((side) => {
    const ear = new THREE.Mesh(earGeo, skinMat);
    ear.scale.set(0.45, 1.0, 0.72);
    ear.position.set(side * 0.19, -0.01, 0.0);
    headGroup.add(ear);
  });

  // Minimalist nose + subtle pill eyes + brows + warm smile + rectangular frames
  const nose = new THREE.Mesh(track(new THREE.CapsuleGeometry(0.018, 0.028, 6, 10)), skinMat);
  nose.position.set(0, -0.015, -0.205);
  nose.rotation.x = 0.25;
  nose.userData['interactive'] = 'developer';
  headGroup.add(nose);

  const eyeGeo = track(new THREE.CapsuleGeometry(0.015, 0.016, 6, 10));
  const browGeo = track(new THREE.CapsuleGeometry(0.01, 0.048, 6, 8));
  const lensFrameGeo = track(
    new THREE.ExtrudeGeometry(
      (() => {
        const outer = roundedRectShape(0.115, 0.075, 0.018);
        const hole = roundedRectShape(0.092, 0.054, 0.012);
        outer.holes.push(hole);
        return outer;
      })(),
      { depth: 0.012, bevelEnabled: false },
    ),
  );
  lensFrameGeo.center();

  [-1, 1].forEach((side) => {
    const eye = new THREE.Mesh(eyeGeo, hairMat);
    eye.position.set(side * 0.072, 0.018, -0.186);
    headGroup.add(eye);

    const brow = new THREE.Mesh(browGeo, hairMat);
    brow.rotation.z = Math.PI / 2 + side * -0.08;
    brow.position.set(side * 0.072, 0.068, -0.184);
    headGroup.add(brow);

    const rim = new THREE.Mesh(lensFrameGeo, darkAluMat);
    rim.position.set(side * 0.075, 0.016, -0.208);
    headGroup.add(rim);

    const temple = new THREE.Mesh(track(new THREE.BoxGeometry(0.01, 0.01, 0.2)), darkAluMat);
    temple.position.set(side * 0.135, 0.02, -0.1);
    headGroup.add(temple);
  });

  const bridge = new THREE.Mesh(track(new THREE.BoxGeometry(0.036, 0.01, 0.01)), darkAluMat);
  bridge.position.set(0, 0.026, -0.208);
  headGroup.add(bridge);

  const smileCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.036, -0.088, -0.178),
    new THREE.Vector3(0, -0.1, -0.188),
    new THREE.Vector3(0.036, -0.088, -0.178),
  ]);
  const smile = new THREE.Mesh(
    track(new THREE.TubeGeometry(smileCurve, 12, 0.007, 8, false)),
    hairMat,
  );
  headGroup.add(smile);

  // Sculpted Modern Layered Male Hair (smooth curved lobes + swoop bangs — no cones!)
  const hairBack = new THREE.Mesh(
    track(new THREE.SphereGeometry(0.228, 28, 20, 0, Math.PI * 2, 0, Math.PI * 0.62)),
    hairMat,
  );
  hairBack.scale.set(0.92, 1.04, 0.99);
  hairBack.position.set(0, 0.025, 0.015);
  hairBack.rotation.x = 0.28;
  hairBack.castShadow = true;
  hairBack.userData['interactive'] = 'developer';
  headGroup.add(hairBack);

  const crownWave = new THREE.Mesh(track(new THREE.CapsuleGeometry(0.095, 0.16, 10, 16)), hairMat);
  crownWave.rotation.set(0.18, 0.3, Math.PI / 2 - 0.14);
  crownWave.scale.set(0.9, 1.0, 1.15);
  crownWave.position.set(0.02, 0.185, -0.045);
  crownWave.castShadow = true;
  headGroup.add(crownWave);

  const sideSweep = new THREE.Mesh(track(new THREE.CapsuleGeometry(0.072, 0.14, 10, 16)), hairMat);
  sideSweep.rotation.set(-0.22, -0.32, Math.PI / 2 + 0.18);
  sideSweep.position.set(-0.06, 0.16, -0.105);
  sideSweep.castShadow = true;
  headGroup.add(sideSweep);

  const backFade = new THREE.Mesh(track(new THREE.CapsuleGeometry(0.11, 0.1, 10, 16)), hairMat);
  backFade.position.set(0, 0.01, 0.115);
  backFade.scale.set(1.25, 1.0, 0.82);
  headGroup.add(backFade);

  // Orbit / Interaction State
  let targetYaw = 1.24; // Crisp 3/4 view showing both screens + seated male developer typing
  let targetPitch = 0.24;
  let currentYaw = 1.24;
  let currentPitch = 0.24;
  let pointerX = 0;
  let pointerY = 0;
  let dragging = false;
  let compilePulse = 0;
  let nodImpulse = 0;
  let lampOn = true;
  let rafId: number | null = null;
  let disposed = false;

  const raycaster = new THREE.Raycaster();
  const handleResize = () => {
    if (disposed) return;
    const w = canvas.clientWidth || 680;
    const h = canvas.clientHeight || 420;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h, false);
  };

  let resizeObserver: ResizeObserver | null = null;
  if (typeof ResizeObserver !== 'undefined') {
    resizeObserver = new ResizeObserver(handleResize);
    resizeObserver.observe(canvas);
  }

  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const startTime = performance.now();
  let lastDraw = 0;

  const animate = (now: number) => {
    if (disposed) return;
    const t = (now - startTime) / 1000;

    compilePulse = Math.max(0, compilePulse - 0.016);
    nodImpulse *= 0.88;

    if (now - lastDraw > 110) {
      mainScreenTex.draw(t, compilePulse);
      laptopTex.draw(t);
      lastDraw = now;
    }

    const targetSpot = lampOn ? 3.4 : 0;
    const targetBulb = lampOn ? 1.5 : 0.04;
    lampSpot.intensity += (targetSpot - lampSpot.intensity) * 0.14;
    bulbMat.emissiveIntensity += (targetBulb - bulbMat.emissiveIntensity) * 0.14;

    steams.forEach((s, idx) => {
      const phase = (t * 0.45 + idx * 0.33) % 1;
      s.position.y = 0.22 + phase * 0.24;
      s.position.x = Math.sin(t * 1.4 + idx) * 0.016;
      const sc = 0.65 + phase * 0.78;
      s.scale.set(sc, sc, 1);
    });

    // Subtle breathing + active typing motion on the developer
    if (!reduced) {
      torsoGroup.position.y = 0.08 + Math.sin(t * 2.1) * 0.008;
      leftArm.elbow.rotation.x = Math.sin(t * 11.5) * 0.045;
      rightArm.elbow.rotation.x = Math.cos(t * 12.2 + 0.8) * 0.045;
      leftArm.shoulder.rotation.y = Math.sin(t * 3.1) * 0.03;
      rightArm.shoulder.rotation.y = Math.cos(t * 2.7) * 0.03;

      const screenGlance = Math.sin(t * 0.65) * 0.12;
      headGroup.rotation.y = screenGlance - pointerX * 0.26;
      headGroup.rotation.x = -0.05 + pointerY * 0.08 + Math.sin(t * 3.0) * nodImpulse;
    }

    currentYaw += (targetYaw - currentYaw) * 0.1;
    currentPitch += (targetPitch - currentPitch) * 0.1;

    const idleSway = reduced ? 0 : Math.sin(t * 0.42) * 0.08;
    root.rotation.y = currentYaw + idleSway + pointerX * 0.07;
    root.rotation.x = currentPitch + pointerY * 0.04;

    renderer.render(scene, camera);
    if (!reduced) {
      rafId = requestAnimationFrame(animate);
    }
  };

  if (reduced) {
    mainScreenTex.draw(0, 0);
    laptopTex.draw(0);
    animate(performance.now());
  } else {
    rafId = requestAnimationFrame(animate);
  }

  return {
    setPointer(nx: number, ny: number) {
      pointerX = nx;
      pointerY = ny;
    },
    orbitBy(dx: number, dy: number) {
      targetYaw += dx * 0.009;
      targetPitch = clamp(targetPitch + dy * 0.006, 0.02, 0.74);
    },
    setDragging(active: boolean) {
      dragging = active;
    },
    toggleLamp() {
      lampOn = !lampOn;
      onLampChange(lampOn);
      onStatus(lampOn ? 'Desk lamp illuminated · Warm focus' : 'Desk lamp dimmed · Display glow');
    },
    resetView() {
      targetYaw = 1.24;
      targetPitch = 0.24;
      onStatus('Camera reset · Default studio angle');
    },
    handleClick(clientX: number, clientY: number) {
      const rect = canvas.getBoundingClientRect();
      const ndc = new THREE.Vector2(
        ((clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1,
        -((clientY - rect.top) / Math.max(1, rect.height)) * 2 + 1,
      );
      raycaster.setFromCamera(ndc, camera);
      const hits = raycaster.intersectObjects(interactiveHits, true);
      const tag = hits[0]?.object?.userData?.['interactive'] as string | undefined;

      if (tag === 'lamp') {
        lampOn = !lampOn;
        onLampChange(lampOn);
        onStatus(lampOn ? 'Desk lamp illuminated · Warm focus' : 'Desk lamp dimmed · Display glow');
        return;
      }
      if (tag === 'developer') {
        nodImpulse = 0.24;
        compilePulse = 1;
        onStatus('Developer active · Building full-stack architecture');
        return;
      }

      compilePulse = 1;
      nodImpulse = 0.14;
      onStatus('Build verified · Zero warnings · Live preview ready');
    },
    resize: handleResize,
    dispose() {
      if (disposed) return;
      disposed = true;
      if (rafId !== null) cancelAnimationFrame(rafId);
      resizeObserver?.disconnect();
      disposables.forEach((d) => d.dispose());
      disposables.length = 0;
      renderer.dispose();
    },
  };
}
