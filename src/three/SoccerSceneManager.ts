import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import type { ContactZoneType, TechniqueId } from '../data/curriculum';
import { soccerAudio } from '../utils/soundEffects';

export type CameraPreset = 'side_34' | 'foot_focus' | 'front' | 'top' | 'free';

export interface SceneCallbacks {
  onProgressChange?: (t: number) => void;
  onPlayStateChange?: (playing: boolean) => void;
  onCameraPresetChange?: (preset: CameraPreset) => void;
  onWebGLError?: () => void;
}

// Pre-allocated math objects to guarantee zero GC in render loop
const _vec3A = new THREE.Vector3();
const _vec3B = new THREE.Vector3();
const _axis = new THREE.Vector3();

function detectSoftwareWebGL(): boolean {
  if (typeof document === 'undefined') return false;
  try {
    const gl = document.createElement('canvas').getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return false;
  }
}

function clamp01(v: number): number {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = clamp01((x - edge0) / (edge1 - edge0));
  return t * t * (3 - 2 * t);
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

// Piecewise keyframe evaluator: keys are [t, value]
function evalKeys(t: number, keys: Array<[number, number]>): number {
  if (t <= keys[0][0]) return keys[0][1];
  for (let i = 0; i < keys.length - 1; i++) {
    const [t0, v0] = keys[i];
    const [t1, v1] = keys[i + 1];
    if (t <= t1) {
      const local = smoothstep(t0, t1, t);
      return lerp(v0, v1, local);
    }
  }
  return keys[keys.length - 1][1];
}

function createGrassTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  // Alternating mowed stripes
  const stripeCount = 8;
  const stripeW = canvas.width / stripeCount;
  for (let i = 0; i < stripeCount; i++) {
    ctx.fillStyle = i % 2 === 0 ? '#2f7a3e' : '#368846';
    ctx.fillRect(i * stripeW, 0, stripeW, canvas.height);
  }

  // Subtle organic turf grain
  for (let i = 0; i < 6500; i++) {
    const x = Math.random() * canvas.width;
    const y = Math.random() * canvas.height;
    const shade = Math.random() > 0.5 ? 'rgba(255,255,255,0.045)' : 'rgba(10,35,15,0.06)';
    ctx.fillStyle = shade;
    ctx.fillRect(x, y, 2, 3);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(6, 6);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function createSoccerBallTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Classic geometric pentagon/panel pattern for clear spin visibility
  ctx.strokeStyle = '#cbd5e1';
  ctx.lineWidth = 3;

  const rows = 4;
  const cols = 8;
  const cellW = canvas.width / cols;
  const cellH = canvas.height / rows;

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const cx = (c + (r % 2 === 0 ? 0.5 : 0)) * cellW;
      const cy = (r + 0.5) * cellH;

      // Seam ring
      ctx.beginPath();
      for (let k = 0; k < 5; k++) {
        const ang = (k / 5) * Math.PI * 2 - Math.PI / 2;
        const px = cx + Math.cos(ang) * 20;
        const py = cy + Math.sin(ang) * 20;
        if (k === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();

      if ((r + c) % 2 === 0) {
        ctx.fillStyle = '#1e293b';
        ctx.fill();
      } else {
        ctx.fillStyle = '#ffffff';
        ctx.fill();
        ctx.stroke();
      }
    }
  }

  // Subtle emerald accent band for spin tracking
  ctx.fillStyle = 'rgba(5, 150, 105, 0.25)';
  ctx.fillRect(0, canvas.height * 0.46, canvas.width, canvas.height * 0.08);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function createContactShadowTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(64, 64, 8, 64, 64, 60);
  grad.addColorStop(0, 'rgba(10, 25, 14, 0.55)');
  grad.addColorStop(0.55, 'rgba(10, 25, 14, 0.22)');
  grad.addColorStop(1, 'rgba(10, 25, 14, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export class SoccerSceneManager {
  private container: HTMLElement;
  private callbacks: SceneCallbacks;
  private isSoftwareGl: boolean;

  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private renderer: THREE.WebGLRenderer;
  private controls: OrbitControls;
  private pmremGenerator: THREE.PMREMGenerator;
  private envTexture: THREE.Texture;

  private disposables: Array<{ dispose: () => void }> = [];
  private resizeObserver: ResizeObserver;

  private frameId = 0;
  private lastTimestamp = 0;
  private disposed = false;

  // Simulation state
  private techniqueId: TechniqueId = 'kick_inside';
  private progress = 0; // 0..1
  private playing = true;
  private speed = 0.75;
  private showGuides = true;
  private cameraPreset: CameraPreset = 'side_34';
  private cameraTransitionActive = false;
  private lastSoundMarker = -1;

  // Camera target lerp destinations
  private targetCamPos = new THREE.Vector3(3.1, 1.85, 2.75);
  private targetOrbitLook = new THREE.Vector3(0, 0.82, 0.55);

  // Articulated 3D Player Rig
  private playerRoot = new THREE.Group();
  private pelvis = new THREE.Group();
  private torso = new THREE.Group();
  private headGroup = new THREE.Group();
  private leftShoulder = new THREE.Group();
  private leftElbow = new THREE.Group();
  private rightShoulder = new THREE.Group();
  private rightElbow = new THREE.Group();
  private leftHip = new THREE.Group();
  private leftKnee = new THREE.Group();
  private leftAnkle = new THREE.Group();
  private rightHip = new THREE.Group();
  private rightKnee = new THREE.Group();
  private rightAnkle = new THREE.Group();

  // Contact Zone Highlights on right foot / thigh
  private zoneMeshes: Record<ContactZoneType, THREE.Mesh | null> = {
    inside: null,
    instep: null,
    outside: null,
    sole: null,
    thigh: null
  };

  // Ball & shadows
  private ballMesh!: THREE.Mesh;
  private ballShadow!: THREE.Mesh;
  private playerShadow!: THREE.Mesh;
  private prevBallPos = new THREE.Vector3(0, 0.11, 0.35);

  // Training Cones (for dribbling)
  private conesGroup = new THREE.Group();

  // Biomechanical Guides
  private guidesGroup = new THREE.Group();
  private supportRingMesh!: THREE.Mesh;
  private trajectoryLine!: THREE.Line;
  private impactRingMesh!: THREE.Mesh;
  private directionArrowGroup = new THREE.Group();

  constructor(container: HTMLElement, callbacks: SceneCallbacks = {}) {
    this.container = container;
    this.callbacks = callbacks;
    this.isSoftwareGl = detectSoftwareWebGL();

    const width = Math.max(container.clientWidth, 320);
    const height = Math.max(container.clientHeight, 240);

    // 1. Renderer
    try {
      this.renderer = new THREE.WebGLRenderer({
        antialias: !this.isSoftwareGl,
        powerPreference: 'high-performance'
      });
    } catch {
      callbacks.onWebGLError?.();
      throw new Error('WebGL tidak tersedia');
    }

    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    this.renderer.setSize(width, height);
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    container.appendChild(this.renderer.domElement);

    // Handle context loss safely
    this.renderer.domElement.addEventListener('webglcontextlost', (e) => {
      e.preventDefault();
      this.callbacks.onWebGLError?.();
    });

    // 2. Scene & Sky Fog
    this.scene = new THREE.Scene();
    const skyColor = new THREE.Color(0xdbeafe);
    this.scene.background = skyColor;
    this.scene.fog = new THREE.FogExp2(0xdbeafe, 0.014);

    // 3. Environment Reflection
    this.pmremGenerator = new THREE.PMREMGenerator(this.renderer);
    this.envTexture = this.pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    this.scene.environment = this.envTexture;

    // 4. Camera & OrbitControls
    this.camera = new THREE.PerspectiveCamera(44, width / height, 0.1, 160);
    this.camera.position.copy(this.targetCamPos);

    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = !this.isSoftwareGl;
    this.controls.dampingFactor = 0.07;
    this.controls.minDistance = 1.3;
    this.controls.maxDistance = 14;
    this.controls.maxPolarAngle = Math.PI / 2 - 0.04; // Prevent going underground
    this.controls.target.copy(this.targetOrbitLook);
    this.controls.update();

    this.controls.addEventListener('start', () => {
      // Cancel scripted transition immediately when user interacts
      this.cameraTransitionActive = false;
      if (this.cameraPreset !== 'free') {
        this.cameraPreset = 'free';
        this.callbacks.onCameraPresetChange?.('free');
      }
    });

    // 5. Build Scene
    this.setupLighting();
    this.buildStadiumPitch();
    this.buildArticulatedPlayer();
    this.buildSoccerBall();
    this.buildTrainingCones();
    this.buildBiomechanicalGuides();

    // Pre-compile shaders on hardware GPU
    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    // 6. Resize handling
    this.resizeObserver = new ResizeObserver(() => this.handleResize());
    this.resizeObserver.observe(container);

    // Initial evaluation
    this.evaluateAnimation(0);
    this.startLoop();
  }

  private track<T extends { dispose: () => void }>(item: T): T {
    this.disposables.push(item);
    return item;
  }

  private setupLighting() {
    // Cool sky / grass hemisphere fill
    const hemi = new THREE.HemisphereLight(0xc7e2ff, 0x2d5a27, 0.95);
    hemi.position.set(0, 20, 0);
    this.scene.add(hemi);

    // Warm morning sun Key Light
    const sun = new THREE.DirectionalLight(0xfff5e0, 2.25);
    sun.position.set(7, 12, 6);
    sun.castShadow = true;
    sun.shadow.mapSize.set(1024, 1024);
    sun.shadow.camera.near = 1;
    sun.shadow.camera.far = 36;
    const d = 9;
    sun.shadow.camera.left = -d;
    sun.shadow.camera.right = d;
    sun.shadow.camera.top = d;
    sun.shadow.camera.bottom = -d;
    sun.shadow.bias = -0.0005;
    sun.shadow.normalBias = 0.02;
    this.scene.add(sun);

    // Cool Rim Light to pop athlete silhouette
    const rim = new THREE.DirectionalLight(0xbae6fd, 0.7);
    rim.position.set(-6, 5, -7);
    this.scene.add(rim);
  }

  private buildStadiumPitch() {
    const maxAniso = this.renderer.capabilities.getMaxAnisotropy();
    const grassTex = this.track(createGrassTexture(maxAniso));

    // Expansive outdoor grass terrain (60x60m) fading into fog
    const fieldGeo = this.track(new THREE.PlaneGeometry(64, 64));
    const fieldMat = this.track(
      new THREE.MeshStandardMaterial({
        map: grassTex,
        roughness: 0.92,
        metalness: 0.0
      })
    );
    const fieldMesh = new THREE.Mesh(fieldGeo, fieldMat);
    fieldMesh.rotation.x = -Math.PI / 2;
    fieldMesh.receiveShadow = true;
    this.scene.add(fieldMesh);

    // Chalk lines (offset Y=0.015 with polygonOffset to avoid Z-fighting)
    const lineMat = this.track(
      new THREE.MeshStandardMaterial({
        color: 0xf8fafc,
        roughness: 0.85,
        metalness: 0,
        polygonOffset: true,
        polygonOffsetFactor: -1,
        polygonOffsetUnits: -1
      })
    );

    const addLineStrip = (w: number, l: number, x: number, z: number) => {
      const g = this.track(new THREE.PlaneGeometry(w, l));
      const m = new THREE.Mesh(g, lineMat);
      m.rotation.x = -Math.PI / 2;
      m.position.set(x, 0.015, z);
      m.receiveShadow = true;
      this.scene.add(m);
    };

    // Halfway line & penalty box markings
    addLineStrip(22, 0.11, 0, -2.5);
    addLineStrip(10, 0.11, 0, 7.0); // Penalty box front line
    addLineStrip(0.11, 5.5, -5.0, 9.75);
    addLineStrip(0.11, 5.5, 5.0, 9.75);
    addLineStrip(22, 0.11, 0, 12.5); // Goal line
    addLineStrip(0.11, 20, -11, 2.5); // Touchline left
    addLineStrip(0.11, 20, 11, 2.5); // Touchline right

    // Center circle ring
    const ringGeo = this.track(new THREE.RingGeometry(2.3, 2.41, 48));
    const ringMesh = new THREE.Mesh(ringGeo, lineMat);
    ringMesh.rotation.x = -Math.PI / 2;
    ringMesh.position.set(0, 0.015, -2.5);
    this.scene.add(ringMesh);

    // Goalpost at z = 12.5 (Composite 3+ parts: posts, crossbar, back supports, net)
    const goalGroup = new THREE.Group();
    goalGroup.position.set(0, 0, 12.5);
    const postMat = this.track(
      new THREE.MeshStandardMaterial({
        color: 0xf8fafc,
        roughness: 0.25,
        metalness: 0.45
      })
    );
    const goalW = 5.4;
    const goalH = 2.15;
    const postGeo = this.track(new THREE.CylinderGeometry(0.06, 0.06, goalH, 16));
    const leftPost = new THREE.Mesh(postGeo, postMat);
    leftPost.position.set(-goalW / 2, goalH / 2, 0);
    leftPost.castShadow = true;
    const rightPost = new THREE.Mesh(postGeo, postMat);
    rightPost.position.set(goalW / 2, goalH / 2, 0);
    rightPost.castShadow = true;

    const barGeo = this.track(new THREE.CylinderGeometry(0.06, 0.06, goalW + 0.12, 16));
    const crossbar = new THREE.Mesh(barGeo, postMat);
    crossbar.rotation.z = Math.PI / 2;
    crossbar.position.set(0, goalH, 0);
    crossbar.castShadow = true;

    // Netting backdrop
    const netMat = this.track(
      new THREE.MeshStandardMaterial({
        color: 0xe2e8f0,
        wireframe: true,
        transparent: true,
        opacity: 0.55
      })
    );
    const netBackGeo = this.track(new THREE.PlaneGeometry(goalW, goalH, 18, 8));
    const netBack = new THREE.Mesh(netBackGeo, netMat);
    netBack.position.set(0, goalH / 2, 1.35);

    const netTopGeo = this.track(new THREE.PlaneGeometry(goalW, 1.35, 18, 5));
    const netTop = new THREE.Mesh(netTopGeo, netMat);
    netTop.rotation.x = Math.PI / 2;
    netTop.position.set(0, goalH, 0.675);

    // Back stanchions
    const backBarGeo = this.track(new THREE.CylinderGeometry(0.035, 0.035, 1.35, 10));
    [-goalW / 2, goalW / 2].forEach((xPos) => {
      const topSupport = new THREE.Mesh(backBarGeo, postMat);
      topSupport.rotation.x = Math.PI / 2;
      topSupport.position.set(xPos, goalH, 0.675);
      const bottomSupport = new THREE.Mesh(backBarGeo, postMat);
      bottomSupport.rotation.x = Math.PI / 2;
      bottomSupport.position.set(xPos, 0.035, 0.675);
      const backUpright = new THREE.Mesh(
        this.track(new THREE.CylinderGeometry(0.035, 0.035, goalH, 10)),
        postMat
      );
      backUpright.position.set(xPos, goalH / 2, 1.35);
      goalGroup.add(topSupport, bottomSupport, backUpright);
    });

    goalGroup.add(leftPost, rightPost, crossbar, netBack, netTop);
    this.scene.add(goalGroup);

    // Low perimeter athletic boards & distant tree line (natural outdoor perimeter)
    const boardMat = this.track(
      new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.65, metalness: 0.1 })
    );
    const boardAccentMat = this.track(
      new THREE.MeshStandardMaterial({ color: 0x059669, roughness: 0.55, metalness: 0.05 })
    );
    const boardGeo = this.track(new THREE.BoxGeometry(24, 0.75, 0.25));
    const backBoard = new THREE.Mesh(boardGeo, boardMat);
    backBoard.position.set(0, 0.375, 15.8);
    const backBoardTrim = new THREE.Mesh(
      this.track(new THREE.BoxGeometry(24, 0.14, 0.27)),
      boardAccentMat
    );
    backBoardTrim.position.set(0, 0.68, 15.8);
    this.scene.add(backBoard, backBoardTrim);

    // Instanced distant trees beyond touchlines for rich outdoor depth
    const trunkGeo = this.track(new THREE.CylinderGeometry(0.22, 0.3, 2.2, 8));
    const trunkMat = this.track(new THREE.MeshStandardMaterial({ color: 0x5c4033, roughness: 0.9 }));
    const crownGeo = this.track(new THREE.DodecahedronGeometry(1.45, 1));
    const crownMat = this.track(new THREE.MeshStandardMaterial({ color: 0x246b38, roughness: 0.85 }));

    const treePositions: Array<[number, number, number]> = [];
    for (let i = -5; i <= 5; i++) {
      treePositions.push([-16 - (Math.abs(i) % 2) * 2, 0, i * 4.2]);
      treePositions.push([16 + (Math.abs(i) % 2) * 2, 0, i * 4.2]);
    }
    for (let i = -4; i <= 4; i++) {
      treePositions.push([i * 4.5, 0, 20 + (Math.abs(i) % 2) * 1.5]);
    }

    const trunks = new THREE.InstancedMesh(trunkGeo, trunkMat, treePositions.length);
    const crowns = new THREE.InstancedMesh(crownGeo, crownMat, treePositions.length);
    const dummy = new THREE.Object3D();
    const tint = new THREE.Color();

    treePositions.forEach(([x, y, z], idx) => {
      const s = 0.88 + (idx % 5) * 0.07;
      dummy.position.set(x, y + 1.1 * s, z);
      dummy.scale.set(s, s, s);
      dummy.updateMatrix();
      trunks.setMatrixAt(idx, dummy.matrix);

      dummy.position.set(x, y + 2.8 * s, z);
      dummy.rotation.y = idx * 0.7;
      dummy.updateMatrix();
      crowns.setMatrixAt(idx, dummy.matrix);

      tint.setHSL(0.36 + (idx % 3) * 0.015, 0.48, 0.25 + (idx % 4) * 0.025);
      crowns.setColorAt(idx, tint);
    });
    trunks.computeBoundingSphere();
    crowns.computeBoundingSphere();
    this.scene.add(trunks, crowns);
  }

  private buildArticulatedPlayer() {
    // Materials with >=0.25 roughness differentiation
    const skinMat = this.track(
      new THREE.MeshStandardMaterial({ color: 0xd99b72, roughness: 0.62, metalness: 0.0 })
    );
    const hairMat = this.track(
      new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.88, metalness: 0.0 })
    );
    const jerseyMat = this.track(
      new THREE.MeshStandardMaterial({ color: 0x059669, roughness: 0.84, metalness: 0.0 })
    );
    const jerseyTrimMat = this.track(
      new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.75, metalness: 0.0 })
    );
    const shortsMat = this.track(
      new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.82, metalness: 0.0 })
    );
    const sockMat = this.track(
      new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.85, metalness: 0.0 })
    );
    const bootUpperMat = this.track(
      new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.3, metalness: 0.15 })
    );
    const bootSoleMat = this.track(
      new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.78, metalness: 0.05 })
    );
    const contactGlowMat = this.track(
      new THREE.MeshStandardMaterial({
        color: 0xf59e0b,
        emissive: 0xd97706,
        emissiveIntensity: 0.85,
        roughness: 0.28,
        metalness: 0.2
      })
    );

    // Grounded shadow beneath player
    const shadowTex = this.track(createContactShadowTexture());
    const pShadowGeo = this.track(new THREE.PlaneGeometry(1.15, 1.15));
    const pShadowMat = this.track(
      new THREE.MeshBasicMaterial({
        map: shadowTex,
        transparent: true,
        depthWrite: false,
        opacity: 0.48
      })
    );
    this.playerShadow = new THREE.Mesh(pShadowGeo, pShadowMat);
    this.playerShadow.rotation.x = -Math.PI / 2;
    this.playerShadow.position.y = 0.02;
    this.scene.add(this.playerShadow);

    // Pelvis pivot at y = 0.92
    this.pelvis.position.set(0, 0.92, 0);
    this.playerRoot.add(this.pelvis);

    const pelvisMesh = new THREE.Mesh(
      this.track(new THREE.BoxGeometry(0.32, 0.15, 0.2)),
      shortsMat
    );
    pelvisMesh.castShadow = true;
    this.pelvis.add(pelvisMesh);

    // Torso
    this.torso.position.set(0, 0.07, 0);
    this.pelvis.add(this.torso);

    const chestMesh = new THREE.Mesh(
      this.track(new THREE.BoxGeometry(0.36, 0.44, 0.21)),
      jerseyMat
    );
    chestMesh.position.set(0, 0.22, 0);
    chestMesh.castShadow = true;
    this.torso.add(chestMesh);

    // White collar & chest stripe for clear front/back silhouette
    const collarMesh = new THREE.Mesh(
      this.track(new THREE.CylinderGeometry(0.08, 0.095, 0.05, 16)),
      jerseyTrimMat
    );
    collarMesh.position.set(0, 0.45, 0);
    this.torso.add(collarMesh);

    const chestStripe = new THREE.Mesh(
      this.track(new THREE.BoxGeometry(0.365, 0.06, 0.216)),
      jerseyTrimMat
    );
    chestStripe.position.set(0, 0.29, 0);
    this.torso.add(chestStripe);

    // Head
    this.headGroup.position.set(0, 0.47, 0);
    this.torso.add(this.headGroup);

    const neck = new THREE.Mesh(
      this.track(new THREE.CylinderGeometry(0.055, 0.06, 0.08, 12)),
      skinMat
    );
    neck.position.set(0, 0.03, 0);
    const head = new THREE.Mesh(
      this.track(new THREE.SphereGeometry(0.115, 20, 18)),
      skinMat
    );
    head.position.set(0, 0.15, 0);
    head.castShadow = true;

    const hair = new THREE.Mesh(
      this.track(new THREE.SphereGeometry(0.12, 18, 14, 0, Math.PI * 2, 0, Math.PI * 0.56)),
      hairMat
    );
    hair.position.set(0, 0.16, -0.01);
    hair.rotation.x = -0.18;

    // Subtle visor/brow ridge facing +Z so gaze direction is legible
    const brow = new THREE.Mesh(
      this.track(new THREE.BoxGeometry(0.11, 0.02, 0.03)),
      hairMat
    );
    brow.position.set(0, 0.17, 0.105);
    this.headGroup.add(neck, head, hair, brow);

    // Helper to build Arms
    const buildArm = (
      sideSign: number,
      shoulderPivot: THREE.Group,
      elbowPivot: THREE.Group
    ) => {
      shoulderPivot.position.set(sideSign * 0.23, 0.4, 0);
      this.torso.add(shoulderPivot);

      const sleeve = new THREE.Mesh(
        this.track(new THREE.CylinderGeometry(0.055, 0.05, 0.14, 12)),
        jerseyMat
      );
      sleeve.position.set(0, -0.05, 0);
      sleeve.castShadow = true;

      const upperArm = new THREE.Mesh(
        this.track(new THREE.CylinderGeometry(0.042, 0.038, 0.24, 12)),
        skinMat
      );
      upperArm.position.set(0, -0.15, 0);
      upperArm.castShadow = true;
      shoulderPivot.add(sleeve, upperArm);

      elbowPivot.position.set(0, -0.27, 0);
      shoulderPivot.add(elbowPivot);

      const forearm = new THREE.Mesh(
        this.track(new THREE.CylinderGeometry(0.036, 0.03, 0.23, 12)),
        skinMat
      );
      forearm.position.set(0, -0.115, 0);
      forearm.castShadow = true;

      const hand = new THREE.Mesh(
        this.track(new THREE.SphereGeometry(0.038, 12, 10)),
        skinMat
      );
      hand.position.set(0, -0.24, 0);
      elbowPivot.add(forearm, hand);
    };

    buildArm(1, this.leftShoulder, this.leftElbow);
    buildArm(-1, this.rightShoulder, this.rightElbow);

    // Helper to build Legs (left = +0.125, right = -0.125)
    const buildLeg = (
      isRight: boolean,
      hipPivot: THREE.Group,
      kneePivot: THREE.Group,
      anklePivot: THREE.Group
    ) => {
      const xPos = isRight ? -0.12 : 0.12;
      hipPivot.position.set(xPos, -0.02, 0);
      this.pelvis.add(hipPivot);

      const shortLeg = new THREE.Mesh(
        this.track(new THREE.CylinderGeometry(0.088, 0.075, 0.22, 14)),
        shortsMat
      );
      shortLeg.position.set(0, -0.11, 0);
      shortLeg.castShadow = true;

      const thigh = new THREE.Mesh(
        this.track(new THREE.CylinderGeometry(0.072, 0.056, 0.4, 14)),
        skinMat
      );
      thigh.position.set(0, -0.22, 0);
      thigh.castShadow = true;
      hipPivot.add(shortLeg, thigh);

      // Thigh contact zone highlight (right leg front thigh)
      if (isRight) {
        const thighZone = new THREE.Mesh(
          this.track(new THREE.BoxGeometry(0.11, 0.16, 0.035)),
          contactGlowMat
        );
        thighZone.position.set(0, -0.25, 0.062);
        thighZone.visible = false;
        hipPivot.add(thighZone);
        this.zoneMeshes.thigh = thighZone;
      }

      kneePivot.position.set(0, -0.43, 0);
      hipPivot.add(kneePivot);

      const kneeCap = new THREE.Mesh(
        this.track(new THREE.SphereGeometry(0.056, 12, 10)),
        skinMat
      );
      const sock = new THREE.Mesh(
        this.track(new THREE.CylinderGeometry(0.054, 0.04, 0.36, 14)),
        sockMat
      );
      sock.position.set(0, -0.2, 0);
      sock.castShadow = true;

      const sockBand = new THREE.Mesh(
        this.track(new THREE.CylinderGeometry(0.057, 0.056, 0.05, 14)),
        jerseyMat
      );
      sockBand.position.set(0, -0.06, 0);
      kneePivot.add(kneeCap, sock, sockBand);

      // Ankle Pivot at y = -0.41 from knee (total leg length = 0.43 + 0.41 + 0.08 boot = 0.92!)
      anklePivot.position.set(0, -0.41, 0);
      kneePivot.add(anklePivot);

      // Multi-part Composite Cleat (Boot upper, toe box, soleplate, studs, collar)
      const bootGroup = new THREE.Group();

      const bootUpper = new THREE.Mesh(
        this.track(new THREE.BoxGeometry(0.105, 0.075, 0.24)),
        bootUpperMat
      );
      bootUpper.position.set(0, -0.025, 0.055);
      bootUpper.castShadow = true;

      const bootToe = new THREE.Mesh(
        this.track(new THREE.SphereGeometry(0.052, 12, 10)),
        bootUpperMat
      );
      bootToe.scale.set(1, 0.65, 1.2);
      bootToe.position.set(0, -0.038, 0.165);
      bootToe.castShadow = true;

      const bootSole = new THREE.Mesh(
        this.track(new THREE.BoxGeometry(0.11, 0.022, 0.265)),
        bootSoleMat
      );
      bootSole.position.set(0, -0.068, 0.062);

      // Heel cuff
      const bootCollar = new THREE.Mesh(
        this.track(new THREE.CylinderGeometry(0.046, 0.052, 0.05, 12)),
        jerseyMat
      );
      bootCollar.position.set(0, 0.01, -0.01);

      bootGroup.add(bootUpper, bootToe, bootSole, bootCollar);
      anklePivot.add(bootGroup);

      // Right foot contact zone indicators (inside = +X side of right foot, outside = -X side)
      if (isRight) {
        const insidePatch = new THREE.Mesh(
          this.track(new THREE.BoxGeometry(0.022, 0.06, 0.14)),
          contactGlowMat
        );
        insidePatch.position.set(0.054, -0.025, 0.06);
        insidePatch.visible = false;

        const outsidePatch = new THREE.Mesh(
          this.track(new THREE.BoxGeometry(0.022, 0.06, 0.14)),
          contactGlowMat
        );
        outsidePatch.position.set(-0.054, -0.025, 0.06);
        outsidePatch.visible = false;

        const instepPatch = new THREE.Mesh(
          this.track(new THREE.BoxGeometry(0.088, 0.024, 0.13)),
          contactGlowMat
        );
        instepPatch.position.set(0, 0.012, 0.08);
        instepPatch.rotation.x = 0.18;
        instepPatch.visible = false;

        const solePatch = new THREE.Mesh(
          this.track(new THREE.BoxGeometry(0.095, 0.02, 0.14)),
          contactGlowMat
        );
        solePatch.position.set(0, -0.075, 0.09);
        solePatch.visible = false;

        bootGroup.add(insidePatch, outsidePatch, instepPatch, solePatch);
        this.zoneMeshes.inside = insidePatch;
        this.zoneMeshes.outside = outsidePatch;
        this.zoneMeshes.instep = instepPatch;
        this.zoneMeshes.sole = solePatch;
      }
    };

    buildLeg(false, this.leftHip, this.leftKnee, this.leftAnkle);
    buildLeg(true, this.rightHip, this.rightKnee, this.rightAnkle);

    this.scene.add(this.playerRoot);
  }

  private buildSoccerBall() {
    const maxAniso = this.renderer.capabilities.getMaxAnisotropy();
    const ballTex = this.track(createSoccerBallTexture(maxAniso));
    const radius = 0.115;

    const ballGeo = this.track(new THREE.SphereGeometry(radius, 32, 24));
    const ballMat = this.track(
      new THREE.MeshStandardMaterial({
        map: ballTex,
        roughness: 0.38,
        metalness: 0.05
      })
    );
    this.ballMesh = new THREE.Mesh(ballGeo, ballMat);
    this.ballMesh.castShadow = true;
    this.ballMesh.receiveShadow = true;
    this.ballMesh.position.set(0, radius, 0.35);
    this.scene.add(this.ballMesh);

    // Ball ground contact shadow
    const shadowTex = this.track(createContactShadowTexture());
    const bShadowGeo = this.track(new THREE.PlaneGeometry(0.55, 0.55));
    const bShadowMat = this.track(
      new THREE.MeshBasicMaterial({
        map: shadowTex,
        transparent: true,
        depthWrite: false,
        opacity: 0.5
      })
    );
    this.ballShadow = new THREE.Mesh(bShadowGeo, bShadowMat);
    this.ballShadow.rotation.x = -Math.PI / 2;
    this.ballShadow.position.set(0, 0.018, 0.35);
    this.scene.add(this.ballShadow);
  }

  private buildTrainingCones() {
    const coneMat = this.track(
      new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.42, metalness: 0.05 })
    );
    const coneBaseMat = this.track(
      new THREE.MeshStandardMaterial({ color: 0xea580c, roughness: 0.55, metalness: 0.05 })
    );
    const coneBodyGeo = this.track(new THREE.ConeGeometry(0.11, 0.32, 16));
    const coneBaseGeo = this.track(new THREE.BoxGeometry(0.26, 0.03, 0.26));

    const coneCoords: Array<[number, number]> = [
      [0.35, 1.35],
      [-0.38, 2.55],
      [0.35, 3.75],
      [-0.32, 4.95]
    ];

    coneCoords.forEach(([x, z]) => {
      const cGroup = new THREE.Group();
      const base = new THREE.Mesh(coneBaseGeo, coneBaseMat);
      base.position.y = 0.015;
      base.castShadow = true;
      const body = new THREE.Mesh(coneBodyGeo, coneMat);
      body.position.y = 0.175;
      body.castShadow = true;
      cGroup.add(base, body);
      cGroup.position.set(x, 0, z);
      this.conesGroup.add(cGroup);
    });

    this.conesGroup.visible = false;
    this.scene.add(this.conesGroup);
  }

  private buildBiomechanicalGuides() {
    // 1. Support foot placement ring (cyan/azure)
    const ringGeo = this.track(new THREE.RingGeometry(0.13, 0.165, 32));
    const ringMat = this.track(
      new THREE.MeshBasicMaterial({
        color: 0x0284c7,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.85,
        depthWrite: false
      })
    );
    this.supportRingMesh = new THREE.Mesh(ringGeo, ringMat);
    this.supportRingMesh.rotation.x = -Math.PI / 2;
    this.supportRingMesh.position.set(0.19, 0.022, 0.35);
    this.guidesGroup.add(this.supportRingMesh);

    // 2. Impact Flash Ring around ball
    const impactGeo = this.track(new THREE.RingGeometry(0.16, 0.21, 32));
    const impactMat = this.track(
      new THREE.MeshBasicMaterial({
        color: 0xf59e0b,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.0,
        depthWrite: false
      })
    );
    this.impactRingMesh = new THREE.Mesh(impactGeo, impactMat);
    this.impactRingMesh.rotation.x = -Math.PI / 2;
    this.impactRingMesh.position.set(0, 0.025, 0.35);
    this.guidesGroup.add(this.impactRingMesh);

    // 3. Trajectory Line
    const pts: THREE.Vector3[] = [];
    for (let i = 0; i <= 32; i++) {
      pts.push(new THREE.Vector3(0, 0.05, i * 0.2));
    }
    const lineGeo = this.track(new THREE.BufferGeometry().setFromPoints(pts));
    const lineMat = this.track(
      new THREE.LineBasicMaterial({
        color: 0x0ea5e9,
        transparent: true,
        opacity: 0.85
      })
    );
    this.trajectoryLine = new THREE.Line(lineGeo, lineMat);
    this.guidesGroup.add(this.trajectoryLine);

    // 4. Direction Arrow at ball
    const arrowShaft = new THREE.Mesh(
      this.track(new THREE.CylinderGeometry(0.018, 0.018, 0.75, 10)),
      this.track(new THREE.MeshBasicMaterial({ color: 0xf59e0b }))
    );
    arrowShaft.rotation.x = Math.PI / 2;
    arrowShaft.position.z = 0.38;
    const arrowTip = new THREE.Mesh(
      this.track(new THREE.ConeGeometry(0.055, 0.14, 12)),
      this.track(new THREE.MeshBasicMaterial({ color: 0xf59e0b }))
    );
    arrowTip.rotation.x = Math.PI / 2;
    arrowTip.position.z = 0.8;
    this.directionArrowGroup.add(arrowShaft, arrowTip);
    this.directionArrowGroup.position.set(0, 0.06, 0.35);
    this.guidesGroup.add(this.directionArrowGroup);

    this.scene.add(this.guidesGroup);
  }

  private updateGuidesGeometry() {
    const id = this.techniqueId;
    const isDribble = id.startsWith('dribble');
    const isTrap = id.startsWith('trap');

    this.conesGroup.visible = isDribble;

    // Update contact zone highlight visibility on player
    (Object.keys(this.zoneMeshes) as ContactZoneType[]).forEach((k) => {
      const m = this.zoneMeshes[k];
      if (m) m.visible = false;
    });

    if (id.endsWith('inside')) {
      if (this.zoneMeshes.inside) this.zoneMeshes.inside.visible = true;
    } else if (id.endsWith('instep')) {
      if (this.zoneMeshes.instep) this.zoneMeshes.instep.visible = true;
    } else if (id.endsWith('outside')) {
      if (this.zoneMeshes.outside) this.zoneMeshes.outside.visible = true;
    } else if (id === 'trap_sole') {
      if (this.zoneMeshes.sole) this.zoneMeshes.sole.visible = true;
    } else if (id === 'trap_thigh') {
      if (this.zoneMeshes.thigh) this.zoneMeshes.thigh.visible = true;
    }

    // Update trajectory preview curve
    const posAttr = this.trajectoryLine.geometry.getAttribute('position') as THREE.BufferAttribute;
    for (let i = 0; i <= 32; i++) {
      const u = i / 32;
      if (id === 'kick_inside') {
        posAttr.setXYZ(i, 0, 0.05, 0.35 + u * 6.5);
      } else if (id === 'kick_instep') {
        const y = 0.08 + Math.sin(u * Math.PI * 0.72) * 1.15;
        posAttr.setXYZ(i, 0, y, 0.35 + u * 8.2);
      } else if (id === 'kick_outside') {
        const x = -Math.pow(u, 1.7) * 1.65;
        posAttr.setXYZ(i, x, 0.06 + Math.sin(u * Math.PI) * 0.28, 0.35 + u * 6.6);
      } else if (isDribble) {
        const z = 0.4 + u * 4.9;
        const x = id === 'dribble_instep' ? 0 : Math.sin(u * Math.PI * 3.1) * 0.42;
        posAttr.setXYZ(i, x, 0.05, z);
      } else if (id === 'trap_thigh') {
        const z = 4.5 - u * 4.15;
        const y = 0.08 + Math.sin(u * Math.PI) * 1.45;
        posAttr.setXYZ(i, -0.08, y, z);
      } else {
        // trap_inside / trap_sole
        posAttr.setXYZ(i, -0.05, 0.06, 4.5 - u * 4.15);
      }
    }
    posAttr.needsUpdate = true;

    // Support ring placement
    if (id === 'kick_outside') {
      this.supportRingMesh.position.set(0.24, 0.022, 0.32);
    } else if (isTrap) {
      this.supportRingMesh.position.set(0.14, 0.022, 0.0);
    } else {
      this.supportRingMesh.position.set(0.19, 0.022, 0.35);
    }
    this.supportRingMesh.visible = !isDribble;

    // Direction arrow
    this.directionArrowGroup.visible = !isDribble;
    if (isTrap) {
      this.directionArrowGroup.position.set(-0.05, 0.06, 1.45);
      this.directionArrowGroup.rotation.y = Math.PI;
    } else {
      this.directionArrowGroup.position.set(0, 0.06, 0.35);
      this.directionArrowGroup.rotation.y = id === 'kick_outside' ? -0.25 : 0;
    }
  }

  public setTechnique(id: TechniqueId) {
    this.techniqueId = id;
    this.progress = 0;
    this.lastSoundMarker = -1;
    this.updateGuidesGeometry();
    this.evaluateAnimation(0);
    this.callbacks.onProgressChange?.(0);
    // Reset camera nicely to suit technique unless user chose custom
    if (id.startsWith('dribble')) {
      this.setCameraPreset('side_34');
    }
  }

  public setPlaying(playing: boolean) {
    this.playing = playing;
    this.callbacks.onPlayStateChange?.(playing);
  }

  public setSpeed(speed: number) {
    this.speed = speed;
  }

  public setProgress(t: number) {
    this.progress = clamp01(t);
    this.evaluateAnimation(this.progress);
    this.callbacks.onProgressChange?.(this.progress);
  }

  public setShowGuides(show: boolean) {
    this.showGuides = show;
    this.guidesGroup.visible = show;
  }

  public setCameraPreset(preset: CameraPreset) {
    this.cameraPreset = preset;
    this.callbacks.onCameraPresetChange?.(preset);
    if (preset === 'free') {
      this.cameraTransitionActive = false;
      return;
    }
    this.cameraTransitionActive = true;

    const isDribble = this.techniqueId.startsWith('dribble');
    const zFocus = isDribble ? 2.2 : 0.45;

    switch (preset) {
      case 'side_34':
        this.targetCamPos.set(isDribble ? 4.4 : 3.0, 1.85, zFocus + (isDribble ? 2.6 : 2.3));
        this.targetOrbitLook.set(0, 0.8, zFocus);
        break;
      case 'foot_focus':
        this.targetCamPos.set(1.45, 0.52, 1.32);
        this.targetOrbitLook.set(-0.06, 0.25, 0.3);
        break;
      case 'front':
        this.targetCamPos.set(0.3, 1.4, isDribble ? 6.2 : 3.6);
        this.targetOrbitLook.set(0, 0.85, isDribble ? 2.0 : 0.2);
        break;
      case 'top':
        this.targetCamPos.set(0.02, 5.4, zFocus + 0.35);
        this.targetOrbitLook.set(0, 0.1, zFocus + 0.35);
        break;
    }
  }

  private resetPlayerPose() {
    this.playerRoot.position.set(0, 0, 0);
    this.playerRoot.rotation.set(0, 0, 0);
    this.pelvis.position.set(0, 0.92, 0);
    this.pelvis.rotation.set(0, 0, 0);
    this.torso.rotation.set(0, 0, 0);
    this.headGroup.rotation.set(0, 0, 0);

    this.leftShoulder.rotation.set(0, 0, 0.15);
    this.leftElbow.rotation.set(-0.35, 0, 0);
    this.rightShoulder.rotation.set(0, 0, -0.15);
    this.rightElbow.rotation.set(-0.35, 0, 0);

    this.leftHip.rotation.set(0, 0, 0);
    this.leftKnee.rotation.set(0, 0, 0);
    this.leftAnkle.rotation.set(0, 0, 0);

    this.rightHip.rotation.set(0, 0, 0);
    this.rightKnee.rotation.set(0, 0, 0);
    this.rightAnkle.rotation.set(0, 0, 0);
  }

  private evaluateAnimation(t: number) {
    this.resetPlayerPose();
    const id = this.techniqueId;
    const radius = 0.115;

    let ballX = 0;
    let ballY = radius;
    let ballZ = 0.35;
    let impactStrength = 0;

    if (id.startsWith('kick')) {
      // =====================================================
      // KICKING BIOMECHANICS (0..0.34 Approach/Plant, 0.34..0.7 Swing/Strike, 0.7..1 Follow-through)
      // =====================================================
      const playerZ = evalKeys(t, [
        [0, -0.9],
        [0.34, -0.02],
        [1, 0.18]
      ]);
      this.playerRoot.position.set(0, 0, playerZ);

      // Left (plant) leg steps beside ball at t=0.34
      this.leftHip.rotation.x = evalKeys(t, [
        [0, 0.18],
        [0.18, -0.45],
        [0.34, -0.22],
        [0.58, -0.18],
        [1, 0.08]
      ]);
      this.leftKnee.rotation.x = evalKeys(t, [
        [0, 0.15],
        [0.34, 0.28],
        [0.6, 0.22],
        [1, 0.1]
      ]);

      // Plant foot moves slightly left (+X) to leave space for ball
      this.leftHip.rotation.z = evalKeys(t, [
        [0, 0.04],
        [0.34, id === 'kick_outside' ? 0.15 : 0.08],
        [1, 0.05]
      ]);

      // Right (kicking) leg wind-up -> strike at t=0.54 -> follow-through
      if (id === 'kick_inside') {
        this.rightHip.rotation.x = evalKeys(t, [
          [0, -0.15],
          [0.2, 0.3],
          [0.38, 0.62],
          [0.54, -0.35],
          [0.78, -0.68],
          [1, -0.22]
        ]);
        this.rightKnee.rotation.x = evalKeys(t, [
          [0, 0.2],
          [0.38, 0.92],
          [0.54, 0.28],
          [0.78, 0.18],
          [1, 0.15]
        ]);
        // Rotate foot outward 90 deg (-Y) so inside arch strikes ball!
        this.rightHip.rotation.y = evalKeys(t, [
          [0, -0.25],
          [0.3, -1.25],
          [0.54, -1.35],
          [0.85, -0.9],
          [1, -0.3]
        ]);
        this.rightAnkle.rotation.x = 0.12;
        this.torso.rotation.x = evalKeys(t, [
          [0, 0.1],
          [0.35, 0.14],
          [0.54, 0.16],
          [1, 0.08]
        ]);
        // Gaze down at ball then up to target
        this.headGroup.rotation.x = evalKeys(t, [
          [0, 0.22],
          [0.55, 0.3],
          [0.85, 0.05],
          [1, 0]
        ]);

        // Arms counterbalance
        this.leftShoulder.rotation.set(
          evalKeys(t, [[0, 0.2], [0.54, -0.45], [1, -0.15]]),
          0,
          0.42
        );
        this.rightShoulder.rotation.set(
          evalKeys(t, [[0, -0.2], [0.54, 0.35], [1, 0.1]]),
          0,
          -0.38
        );

        // Ball launch at t=0.54
        if (t >= 0.54) {
          const u = (t - 0.54) / 0.46;
          ballZ = 0.35 + u * 6.5;
          impactStrength = Math.max(0, 1 - u * 4.5);
        }
      } else if (id === 'kick_instep') {
        // Powerful shooting motion
        this.playerRoot.rotation.y = evalKeys(t, [
          [0, 0.25],
          [0.35, 0.14],
          [0.65, 0.02],
          [1, 0]
        ]);
        this.rightHip.rotation.x = evalKeys(t, [
          [0, -0.15],
          [0.35, 0.95],
          [0.54, -0.48],
          [0.78, -1.05],
          [1, -0.3]
        ]);
        this.rightKnee.rotation.x = evalKeys(t, [
          [0, 0.25],
          [0.38, 1.35],
          [0.54, 0.22],
          [0.82, 0.12],
          [1, 0.2]
        ]);
        // Point toes down (plantar flexion = positive X on ankle)
        this.rightAnkle.rotation.x = evalKeys(t, [
          [0, 0.2],
          [0.4, 0.65],
          [0.58, 0.72],
          [1, 0.25]
        ]);
        this.torso.rotation.x = evalKeys(t, [
          [0, 0.12],
          [0.4, 0.24],
          [0.58, 0.28],
          [1, 0.12]
        ]);
        this.torso.rotation.z = evalKeys(t, [
          [0, 0.05],
          [0.54, 0.16],
          [1, 0.04]
        ]);
        this.leftShoulder.rotation.set(
          evalKeys(t, [[0, 0.2], [0.54, -0.75], [1, -0.25]]),
          0,
          0.55
        );
        this.rightShoulder.rotation.set(
          evalKeys(t, [[0, -0.25], [0.54, 0.55], [1, 0.15]]),
          0,
          -0.42
        );

        if (t >= 0.54) {
          const u = (t - 0.54) / 0.46;
          ballZ = 0.35 + u * 8.2;
          ballY = radius + Math.sin(u * Math.PI * 0.72) * 1.15;
          impactStrength = Math.max(0, 1 - u * 4.5);
        }
      } else {
        // kick_outside: rotate ankle/hip inward (+Y) and sweep across
        this.rightHip.rotation.x = evalKeys(t, [
          [0, -0.1],
          [0.36, 0.65],
          [0.54, -0.4],
          [0.78, -0.75],
          [1, -0.25]
        ]);
        this.rightKnee.rotation.x = evalKeys(t, [
          [0, 0.2],
          [0.38, 0.95],
          [0.54, 0.32],
          [1, 0.2]
        ]);
        this.rightHip.rotation.y = evalKeys(t, [
          [0, 0.1],
          [0.38, 0.55],
          [0.54, 0.68],
          [0.85, 0.4],
          [1, 0.1]
        ]);
        this.rightAnkle.rotation.x = 0.45;
        this.rightAnkle.rotation.z = -0.35; // Expose outside edge
        this.rightHip.rotation.z = evalKeys(t, [
          [0, 0],
          [0.4, -0.15],
          [0.54, 0.05],
          [0.78, 0.38],
          [1, 0.1]
        ]);
        this.torso.rotation.z = evalKeys(t, [
          [0, 0],
          [0.54, 0.18],
          [1, 0.05]
        ]);
        this.leftShoulder.rotation.set(-0.35, 0, 0.5);
        this.rightShoulder.rotation.set(0.3, 0, -0.35);

        if (t >= 0.54) {
          const u = (t - 0.54) / 0.46;
          ballZ = 0.35 + u * 6.6;
          ballX = -Math.pow(u, 1.7) * 1.65;
          ballY = radius + Math.sin(u * Math.PI) * 0.28;
          impactStrength = Math.max(0, 1 - u * 4.5);
        }
      }

      // Kick sound trigger
      if (this.playing && t >= 0.53 && t <= 0.62 && this.lastSoundMarker !== 1) {
        this.lastSoundMarker = 1;
        soccerAudio.playKick(id === 'kick_instep' ? 1.15 : 0.9);
      } else if (t < 0.45) {
        this.lastSoundMarker = -1;
      }
    } else if (id.startsWith('dribble')) {
      // =====================================================
      // DRIBBLING BIOMECHANICS (0..1 continuous run past cones)
      // =====================================================
      const zProgress = evalKeys(t, [
        [0, 0.0],
        [0.18, 0.25],
        [0.85, 4.65],
        [1, 5.05]
      ]);

      const isSlalom = id !== 'dribble_instep';
      const pathX = isSlalom ? Math.sin(clamp01((t - 0.12) / 0.78) * Math.PI * 3.1) * 0.38 : 0;
      const nextPathX = isSlalom
        ? Math.sin(clamp01((t + 0.02 - 0.12) / 0.78) * Math.PI * 3.1) * 0.38
        : 0;
      const yaw = Math.atan2(nextPathX - pathX, 0.12);

      this.playerRoot.position.set(pathX, 0, zProgress);
      this.playerRoot.rotation.y = yaw * 0.65;

      // Running stride cycle
      const freq = id === 'dribble_instep' ? 5.5 : 4.5;
      const activePhase = clamp01((t - 0.12) / 0.8);
      const stride = Math.sin(activePhase * Math.PI * freq * 2);
      const runAmp = t < 0.12 || t > 0.9 ? 0.15 : 0.62;

      this.pelvis.position.y = 0.9 + Math.abs(Math.cos(activePhase * Math.PI * freq * 2)) * 0.04;
      this.torso.rotation.x = 0.24;
      this.headGroup.rotation.x = evalKeys(t, [
        [0, 0.15],
        [0.45, 0.08],
        [0.7, 0.18],
        [1, 0.05]
      ]);

      this.leftHip.rotation.x = stride * runAmp;
      this.leftKnee.rotation.x = Math.max(0.15, -stride * 0.65 + 0.35);

      this.rightHip.rotation.x = -stride * runAmp;
      this.rightKnee.rotation.x = Math.max(0.15, stride * 0.65 + 0.35);

      if (id === 'dribble_inside') {
        this.rightHip.rotation.y = -0.65;
        this.leftHip.rotation.y = 0.45;
      } else if (id === 'dribble_outside') {
        this.rightHip.rotation.y = 0.45;
        this.rightAnkle.rotation.z = -0.25;
      } else {
        this.rightAnkle.rotation.x = 0.35;
      }

      // Arm sprint swing
      this.leftShoulder.rotation.set(-stride * 0.55, 0, 0.25);
      this.rightShoulder.rotation.set(stride * 0.55, 0, -0.25);
      this.leftElbow.rotation.set(-0.95, 0, 0);
      this.rightElbow.rotation.set(-0.95, 0, 0);

      // Ball stays closely in front of runner
      ballX = isSlalom ? Math.sin(clamp01((t + 0.03 - 0.12) / 0.78) * Math.PI * 3.1) * 0.41 : 0;
      ballZ = zProgress + 0.42 + Math.abs(stride) * 0.08;
      ballY = radius;

      // Dribble tap audio cues
      const stepBucket = Math.floor(activePhase * 5);
      if (this.playing && t > 0.15 && t < 0.88 && stepBucket !== this.lastSoundMarker) {
        this.lastSoundMarker = stepBucket;
        soccerAudio.playDribbleTap();
        impactStrength = 0.65;
      }
    } else {
      // =====================================================
      // TRAPPING / STOPPING BALL BIOMECHANICS
      // =====================================================
      this.playerRoot.position.set(0, 0, 0);
      this.leftKnee.rotation.x = 0.22;
      this.leftHip.rotation.x = -0.12;
      this.leftHip.rotation.z = 0.06;

      this.leftShoulder.rotation.set(0.1, 0, 0.42);
      this.rightShoulder.rotation.set(0.1, 0, -0.42);

      if (id === 'trap_inside') {
        // Ball rolls from z=4.5 -> z=0.35 (arrives at t=0.50), foot cushions backward from t=0.48..0.68
        this.torso.rotation.x = 0.14;
        this.headGroup.rotation.x = 0.25;
        this.rightHip.rotation.y = evalKeys(t, [
          [0, -0.6],
          [0.25, -1.3],
          [0.65, -1.25],
          [1, -0.35]
        ]);
        this.rightHip.rotation.x = evalKeys(t, [
          [0, -0.1],
          [0.3, -0.42],
          [0.5, -0.45],
          [0.68, -0.08], // Cushioning pullback!
          [1, -0.05]
        ]);
        this.rightKnee.rotation.x = evalKeys(t, [
          [0, 0.15],
          [0.35, 0.42],
          [0.5, 0.45],
          [0.68, 0.28],
          [1, 0.15]
        ]);

        if (t < 0.5) {
          const u = t / 0.5;
          ballZ = lerp(4.5, 0.42, u);
          ballX = -0.05;
        } else {
          const u = clamp01((t - 0.5) / 0.22);
          ballZ = lerp(0.42, 0.28, u);
          ballX = -0.05;
          impactStrength = Math.max(0, 1 - u * 3);
        }
      } else if (id === 'trap_sole') {
        // Lift foot at 30 deg angle, ball rolls under sole at t=0.50, traps down
        this.torso.rotation.x = 0.12;
        this.headGroup.rotation.x = 0.28;
        this.rightHip.rotation.x = evalKeys(t, [
          [0, -0.15],
          [0.3, -0.52],
          [0.5, -0.48],
          [0.65, -0.36],
          [1, -0.3]
        ]);
        this.rightKnee.rotation.x = evalKeys(t, [
          [0, 0.2],
          [0.3, 0.48],
          [0.5, 0.4],
          [0.65, 0.28],
          [1, 0.22]
        ]);
        // Lift toes up (negative X on ankle) to expose 30 deg opening
        this.rightAnkle.rotation.x = evalKeys(t, [
          [0, -0.1],
          [0.3, -0.42],
          [0.5, -0.36],
          [0.68, -0.15],
          [1, -0.08]
        ]);

        if (t < 0.5) {
          const u = t / 0.5;
          ballZ = lerp(4.5, 0.34, u);
          ballX = -0.11;
        } else {
          ballZ = 0.34;
          ballX = -0.11;
          impactStrength = Math.max(0, 1 - (t - 0.5) * 8);
        }
      } else {
        // trap_thigh: high lobbed ball arrives at thigh at t=0.50, thigh cushions down!
        this.torso.rotation.x = evalKeys(t, [
          [0, 0.05],
          [0.45, -0.04],
          [0.65, 0.12],
          [1, 0.1]
        ]);
        this.headGroup.rotation.x = evalKeys(t, [
          [0, -0.18],
          [0.45, 0.15],
          [1, 0.2]
        ]);
        this.rightHip.rotation.x = evalKeys(t, [
          [0, -0.25],
          [0.35, -1.48], // Thigh horizontal (~85 deg)
          [0.5, -1.42],
          [0.72, -0.55], // Cushioning drop!
          [1, -0.05]
        ]);
        this.rightKnee.rotation.x = evalKeys(t, [
          [0, 0.3],
          [0.35, 1.48],
          [0.55, 1.2],
          [1, 0.15]
        ]);

        if (t < 0.5) {
          const u = t / 0.5;
          ballZ = lerp(4.5, 0.34, u);
          ballY = 0.92 + Math.sin(u * Math.PI) * 1.1;
          ballX = -0.12;
        } else if (t < 0.78) {
          const u = (t - 0.5) / 0.28;
          // Drops gently from thigh height (~0.98) to ground (radius)
          ballY = lerp(0.95, radius, u * u);
          ballZ = lerp(0.34, 0.42, u);
          ballX = -0.12;
          impactStrength = Math.max(0, 1 - u * 3);
        } else {
          ballY = radius;
          ballZ = 0.42;
          ballX = -0.12;
        }
      }

      if (this.playing && t >= 0.49 && t <= 0.56 && this.lastSoundMarker !== 2) {
        this.lastSoundMarker = 2;
        soccerAudio.playTrapCushion();
      } else if (t < 0.4) {
        this.lastSoundMarker = -1;
      }
    }

    // Apply ball position & realistic spin around movement axis
    _vec3A.set(ballX, ballY, ballZ);
    _vec3B.copy(_vec3A).sub(this.prevBallPos);
    const moveDist = _vec3B.length();
    if (moveDist > 0.0005 && moveDist < 1.5) {
      // Axis = up x movementDirection
      _axis.set(_vec3B.z, 0, -_vec3B.x).normalize();
      if (_axis.lengthSq() > 0.001) {
        this.ballMesh.rotateOnWorldAxis(_axis, moveDist / radius);
      }
    }
    this.ballMesh.position.copy(_vec3A);
    this.prevBallPos.copy(_vec3A);

    // Ball shadow scales subtly with height
    this.ballShadow.position.set(ballX, 0.018, ballZ);
    const heightScale = Math.max(0.45, 1 - (ballY - radius) * 0.32);
    this.ballShadow.scale.set(heightScale, heightScale, 1);
    (this.ballShadow.material as THREE.MeshBasicMaterial).opacity = 0.52 * heightScale;

    // Player shadow tracks playerRoot
    this.playerShadow.position.set(
      this.playerRoot.position.x,
      0.02,
      this.playerRoot.position.z
    );

    // Impact ring feedback
    if (impactStrength > 0.02 && this.showGuides) {
      this.impactRingMesh.visible = true;
      this.impactRingMesh.position.set(ballX, 0.024, ballZ);
      const scale = 1 + (1 - impactStrength) * 1.6;
      this.impactRingMesh.scale.set(scale, scale, 1);
      (this.impactRingMesh.material as THREE.MeshBasicMaterial).opacity = impactStrength * 0.85;
    } else {
      this.impactRingMesh.visible = false;
    }
  }

  private handleResize() {
    if (this.disposed) return;
    const width = Math.max(this.container.clientWidth, 320);
    const height = Math.max(this.container.clientHeight, 240);
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height);
  }

  private afterDraw(cb: () => void) {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    if (gl && typeof gl.fenceSync === 'function') {
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (this.disposed) return;
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          this.frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          this.frameId = window.setTimeout(cb, 80);
        }
      };
      this.frameId = window.setTimeout(poll, 5);
    } else {
      this.frameId = window.setTimeout(cb, 80);
    }
  }

  private startLoop() {
    this.lastTimestamp = performance.now();
    const tick = (now?: number) => {
      if (this.disposed) return;
      const current = now ?? performance.now();
      const dt = Math.min((current - this.lastTimestamp) / 1000, 0.08);
      this.lastTimestamp = current;

      // Advance simulation progress
      if (this.playing) {
        const cycleDuration = 3.2; // seconds at 1x
        this.progress += (dt * this.speed) / cycleDuration;
        if (this.progress > 1) {
          this.progress = 0;
          this.lastSoundMarker = -1;
        }
        this.evaluateAnimation(this.progress);
        this.callbacks.onProgressChange?.(this.progress);
      }

      // Smooth damped camera preset transition
      if (this.cameraTransitionActive) {
        const lambda = 7.5;
        this.camera.position.x = THREE.MathUtils.damp(
          this.camera.position.x,
          this.targetCamPos.x,
          lambda,
          dt
        );
        this.camera.position.y = THREE.MathUtils.damp(
          this.camera.position.y,
          this.targetCamPos.y,
          lambda,
          dt
        );
        this.camera.position.z = THREE.MathUtils.damp(
          this.camera.position.z,
          this.targetCamPos.z,
          lambda,
          dt
        );

        this.controls.target.x = THREE.MathUtils.damp(
          this.controls.target.x,
          this.targetOrbitLook.x,
          lambda,
          dt
        );
        this.controls.target.y = THREE.MathUtils.damp(
          this.controls.target.y,
          this.targetOrbitLook.y,
          lambda,
          dt
        );
        this.controls.target.z = THREE.MathUtils.damp(
          this.controls.target.z,
          this.targetOrbitLook.z,
          lambda,
          dt
        );

        if (
          this.camera.position.distanceTo(this.targetCamPos) < 0.02 &&
          this.controls.target.distanceTo(this.targetOrbitLook) < 0.02
        ) {
          this.cameraTransitionActive = false;
        }
      }

      this.controls.update();
      this.renderer.render(this.scene, this.camera);

      if (this.isSoftwareGl) {
        this.afterDraw(() => tick());
      } else {
        this.frameId = requestAnimationFrame(tick);
      }
    };

    if (this.isSoftwareGl) {
      this.frameId = window.setTimeout(() => tick(), 16);
    } else {
      this.frameId = requestAnimationFrame(tick);
    }
  }

  public dispose() {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    window.clearTimeout(this.frameId);
    this.resizeObserver.disconnect();
    this.controls.dispose();
    this.envTexture.dispose();
    this.pmremGenerator.dispose();
    this.disposables.forEach((d) => d.dispose());
    this.renderer.dispose();
    if (this.renderer.domElement.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
