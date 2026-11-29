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
const _dummy = new THREE.Object3D();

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

  const stripeCount = 8;
  const stripeW = canvas.width / stripeCount;
  for (let i = 0; i < stripeCount; i++) {
    ctx.fillStyle = i % 2 === 0 ? '#2f7a3e' : '#368846';
    ctx.fillRect(i * stripeW, 0, stripeW, canvas.height);
  }

  for (let i = 0; i < 7500; i++) {
    const x = Math.random() * canvas.width;
    const y = Math.random() * canvas.height;
    ctx.fillStyle =
      Math.random() > 0.5 ? 'rgba(255,255,255,0.045)' : 'rgba(10,35,15,0.065)';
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

function createJerseyTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  // Rich emerald jersey base
  ctx.fillStyle = '#059669';
  ctx.fillRect(0, 0, 512, 512);

  // Subtle athletic knit vertical micro-stripes
  ctx.fillStyle = 'rgba(255,255,255,0.05)';
  for (let x = 0; x < 512; x += 16) {
    ctx.fillRect(x, 0, 6, 512);
  }

  // White chest band
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(0, 170, 512, 34);

  // Crisp jersey number "8" on front (u ~ 0.25) and back (u ~ 0.75)
  ctx.fillStyle = '#ffffff';
  ctx.font = '700 112px "Outfit", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('8', 128, 305);
  ctx.fillText('8', 384, 305);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function createSoccerBallTextures(maxAnisotropy: number): {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
} {
  const w = 1024;
  const h = 512;
  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = w;
  colorCanvas.height = h;
  const ctx = colorCanvas.getContext('2d')!;

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = w;
  bumpCanvas.height = h;
  const bCtx = bumpCanvas.getContext('2d')!;

  // Leather off-white base
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(0, 0, w, h);

  bCtx.fillStyle = '#e2e8f0';
  bCtx.fillRect(0, 0, w, h);

  // Micro synthetic leather pebble grain
  for (let i = 0; i < 6000; i++) {
    const gx = Math.random() * w;
    const gy = Math.random() * h;
    ctx.fillStyle = 'rgba(15, 23, 42, 0.025)';
    ctx.fillRect(gx, gy, 2, 2);
    bCtx.fillStyle = Math.random() > 0.5 ? '#ffffff' : '#cbd5e1';
    bCtx.fillRect(gx, gy, 2, 2);
  }

  const rows = 4;
  const cols = 8;
  const cellW = w / cols;
  const cellH = h / rows;

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const cx = (c + (r % 2 === 0 ? 0.5 : 0)) * cellW;
      const cy = (r + 0.5) * cellH;

      // Draw pentagon/hexagon panel
      const drawPoly = (targetCtx: CanvasRenderingContext2D, rad: number) => {
        targetCtx.beginPath();
        for (let k = 0; k < 5; k++) {
          const ang = (k / 5) * Math.PI * 2 - Math.PI / 2;
          const px = cx + Math.cos(ang) * rad;
          const py = cy + Math.sin(ang) * rad;
          if (k === 0) targetCtx.moveTo(px, py);
          else targetCtx.lineTo(px, py);
        }
        targetCtx.closePath();
      };

      drawPoly(ctx, 38);
      if ((r + c) % 2 === 0) {
        ctx.fillStyle = '#0f172a';
        ctx.fill();
        ctx.strokeStyle = '#334155';
        ctx.lineWidth = 4;
        ctx.stroke();
      } else {
        ctx.fillStyle = '#ffffff';
        ctx.fill();
        ctx.strokeStyle = '#94a3b8';
        ctx.lineWidth = 4;
        ctx.stroke();
      }

      // Deep stitch groove on bump map
      drawPoly(bCtx, 38);
      bCtx.strokeStyle = '#1e293b';
      bCtx.lineWidth = 6;
      bCtx.stroke();
    }
  }

  // Subtle emerald & amber spin tracking bands so ball spin is unmistakable
  ctx.fillStyle = 'rgba(5, 150, 105, 0.28)';
  ctx.fillRect(0, h * 0.46, w, h * 0.08);
  ctx.fillStyle = 'rgba(245, 158, 11, 0.45)';
  ctx.fillRect(0, h * 0.49, w, h * 0.02);

  const map = new THREE.CanvasTexture(colorCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = maxAnisotropy;

  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.colorSpace = THREE.NoColorSpace;
  bumpMap.anisotropy = maxAnisotropy;

  return { map, bumpMap };
}

function createContactShadowTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(64, 64, 8, 64, 64, 60);
  grad.addColorStop(0, 'rgba(10, 25, 14, 0.58)');
  grad.addColorStop(0.55, 'rgba(10, 25, 14, 0.24)');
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
  private targetCamPos = new THREE.Vector3(2.95, 1.78, 2.65);
  private targetOrbitLook = new THREE.Vector3(0, 0.82, 0.45);

  // Articulated 3D Human Athlete Rig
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
  private prevBallPos = new THREE.Vector3(0, 0.115, 0.35);

  // Training Cones (for dribbling)
  private conesGroup = new THREE.Group();

  // Biomechanical & Contact Detail Guides
  private guidesGroup = new THREE.Group();
  private supportRingMesh!: THREE.Mesh;
  private trajectoryLine!: THREE.Line;
  private impactRingMesh!: THREE.Mesh;
  private directionArrowGroup = new THREE.Group();
  private contactMarkerGroup = new THREE.Group();
  private contactPointSphere!: THREE.Mesh;
  private contactNormalRing!: THREE.Mesh;
  private contactForceArrow = new THREE.Group();
  private turfParticles!: THREE.InstancedMesh;

  constructor(container: HTMLElement, callbacks: SceneCallbacks = {}) {
    this.container = container;
    this.callbacks = callbacks;
    this.isSoftwareGl = detectSoftwareWebGL();

    const width = Math.max(container.clientWidth, 320);
    const height = Math.max(container.clientHeight, 240);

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

    this.renderer.domElement.addEventListener('webglcontextlost', (e) => {
      e.preventDefault();
      this.callbacks.onWebGLError?.();
    });

    this.scene = new THREE.Scene();
    const skyColor = new THREE.Color(0xdbeafe);
    this.scene.background = skyColor;
    this.scene.fog = new THREE.FogExp2(0xdbeafe, 0.014);

    this.pmremGenerator = new THREE.PMREMGenerator(this.renderer);
    this.envTexture = this.pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    this.scene.environment = this.envTexture;

    this.camera = new THREE.PerspectiveCamera(42, width / height, 0.08, 160);
    this.camera.position.copy(this.targetCamPos);

    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = !this.isSoftwareGl;
    this.controls.dampingFactor = 0.07;
    this.controls.minDistance = 0.75;
    this.controls.maxDistance = 14;
    this.controls.maxPolarAngle = Math.PI / 2 - 0.03;
    this.controls.target.copy(this.targetOrbitLook);
    this.controls.update();

    this.controls.addEventListener('start', () => {
      this.cameraTransitionActive = false;
      if (this.cameraPreset !== 'free') {
        this.cameraPreset = 'free';
        this.callbacks.onCameraPresetChange?.('free');
      }
    });

    this.setupLighting();
    this.buildStadiumPitch();
    this.buildArticulatedPlayer();
    this.buildSoccerBall();
    this.buildTrainingCones();
    this.buildBiomechanicalGuides();

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    this.resizeObserver = new ResizeObserver(() => this.handleResize());
    this.resizeObserver.observe(container);

    this.evaluateAnimation(0);
    this.startLoop();
  }

  private track<T extends { dispose: () => void }>(item: T): T {
    this.disposables.push(item);
    return item;
  }

  private setupLighting() {
    const hemi = new THREE.HemisphereLight(0xc7e2ff, 0x2d5a27, 0.95);
    hemi.position.set(0, 20, 0);
    this.scene.add(hemi);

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

    const rim = new THREE.DirectionalLight(0xbae6fd, 0.75);
    rim.position.set(-6, 5, -7);
    this.scene.add(rim);
  }

  private buildStadiumPitch() {
    const maxAniso = this.renderer.capabilities.getMaxAnisotropy();
    const grassTex = this.track(createGrassTexture(maxAniso));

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

    addLineStrip(22, 0.11, 0, -2.5);
    addLineStrip(10, 0.11, 0, 7.0);
    addLineStrip(0.11, 5.5, -5.0, 9.75);
    addLineStrip(0.11, 5.5, 5.0, 9.75);
    addLineStrip(22, 0.11, 0, 12.5);
    addLineStrip(0.11, 20, -11, 2.5);
    addLineStrip(0.11, 20, 11, 2.5);

    const ringGeo = this.track(new THREE.RingGeometry(2.3, 2.41, 48));
    const ringMesh = new THREE.Mesh(ringGeo, lineMat);
    ringMesh.rotation.x = -Math.PI / 2;
    ringMesh.position.set(0, 0.015, -2.5);
    this.scene.add(ringMesh);

    // Goalpost
    const goalGroup = new THREE.Group();
    goalGroup.position.set(0, 0, 12.5);
    const postMat = this.track(
      new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.25, metalness: 0.45 })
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

    const netMat = this.track(
      new THREE.MeshStandardMaterial({
        color: 0xe2e8f0,
        wireframe: true,
        transparent: true,
        opacity: 0.55
      })
    );
    const netBack = new THREE.Mesh(
      this.track(new THREE.PlaneGeometry(goalW, goalH, 18, 8)),
      netMat
    );
    netBack.position.set(0, goalH / 2, 1.35);
    const netTop = new THREE.Mesh(
      this.track(new THREE.PlaneGeometry(goalW, 1.35, 18, 5)),
      netMat
    );
    netTop.rotation.x = Math.PI / 2;
    netTop.position.set(0, goalH, 0.675);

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

    // Perimeter boards & trees
    const boardMat = this.track(
      new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.65, metalness: 0.1 })
    );
    const boardAccentMat = this.track(
      new THREE.MeshStandardMaterial({ color: 0x059669, roughness: 0.55, metalness: 0.05 })
    );
    const backBoard = new THREE.Mesh(
      this.track(new THREE.BoxGeometry(24, 0.75, 0.25)),
      boardMat
    );
    backBoard.position.set(0, 0.375, 15.8);
    const backBoardTrim = new THREE.Mesh(
      this.track(new THREE.BoxGeometry(24, 0.14, 0.27)),
      boardAccentMat
    );
    backBoardTrim.position.set(0, 0.68, 15.8);
    this.scene.add(backBoard, backBoardTrim);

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
    const tint = new THREE.Color();

    treePositions.forEach(([x, y, z], idx) => {
      const s = 0.88 + (idx % 5) * 0.07;
      _dummy.position.set(x, y + 1.1 * s, z);
      _dummy.scale.set(s, s, s);
      _dummy.rotation.set(0, 0, 0);
      _dummy.updateMatrix();
      trunks.setMatrixAt(idx, _dummy.matrix);

      _dummy.position.set(x, y + 2.8 * s, z);
      _dummy.rotation.y = idx * 0.7;
      _dummy.updateMatrix();
      crowns.setMatrixAt(idx, _dummy.matrix);

      tint.setHSL(0.36 + (idx % 3) * 0.015, 0.48, 0.25 + (idx % 4) * 0.025);
      crowns.setColorAt(idx, tint);
    });
    trunks.computeBoundingSphere();
    crowns.computeBoundingSphere();
    this.scene.add(trunks, crowns);
  }

  private buildArticulatedPlayer() {
    const maxAniso = this.renderer.capabilities.getMaxAnisotropy();
    const jerseyTex = this.track(createJerseyTexture(maxAniso));

    // Realistic PBR material differentiation
    const skinMat = this.track(
      new THREE.MeshStandardMaterial({ color: 0xd6966b, roughness: 0.56, metalness: 0.0 })
    );
    const hairMat = this.track(
      new THREE.MeshStandardMaterial({ color: 0x1a202c, roughness: 0.86, metalness: 0.02 })
    );
    const scleraMat = this.track(
      new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.25, metalness: 0.0 })
    );
    const irisMat = this.track(
      new THREE.MeshStandardMaterial({ color: 0x1e1b18, roughness: 0.15, metalness: 0.05 })
    );
    const jerseyMat = this.track(
      new THREE.MeshStandardMaterial({ map: jerseyTex, roughness: 0.82, metalness: 0.0 })
    );
    const jerseyTrimMat = this.track(
      new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.72, metalness: 0.0 })
    );
    const shortsMat = this.track(
      new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.8, metalness: 0.0 })
    );
    const sockMat = this.track(
      new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.84, metalness: 0.0 })
    );
    const sockAccentMat = this.track(
      new THREE.MeshStandardMaterial({ color: 0x059669, roughness: 0.78, metalness: 0.0 })
    );
    const bootUpperMat = this.track(
      new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.28, metalness: 0.18 })
    );
    const bootAccentMat = this.track(
      new THREE.MeshStandardMaterial({ color: 0x10b981, roughness: 0.32, metalness: 0.22 })
    );
    const bootSoleMat = this.track(
      new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.52, metalness: 0.15 })
    );
    const studMat = this.track(
      new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.35, metalness: 0.55 })
    );
    const contactGlowMat = this.track(
      new THREE.MeshStandardMaterial({
        color: 0xf59e0b,
        emissive: 0xd97706,
        emissiveIntensity: 0.95,
        roughness: 0.25,
        metalness: 0.2
      })
    );

    // Player contact shadow
    const shadowTex = this.track(createContactShadowTexture());
    this.playerShadow = new THREE.Mesh(
      this.track(new THREE.PlaneGeometry(1.15, 1.15)),
      this.track(
        new THREE.MeshBasicMaterial({
          map: shadowTex,
          transparent: true,
          depthWrite: false,
          opacity: 0.48
        })
      )
    );
    this.playerShadow.rotation.x = -Math.PI / 2;
    this.playerShadow.position.y = 0.02;
    this.scene.add(this.playerShadow);

    // 1. Pelvis / Anatomical Shorts Hip Block (LatheGeometry)
    this.pelvis.position.set(0, 0.92, 0);
    this.playerRoot.add(this.pelvis);

    const pelvisGeo = this.track(
      new THREE.LatheGeometry(
        [
          new THREE.Vector2(0.01, -0.07),
          new THREE.Vector2(0.145, -0.05),
          new THREE.Vector2(0.155, 0.02),
          new THREE.Vector2(0.132, 0.09),
          new THREE.Vector2(0.01, 0.09)
        ],
        24
      )
    );
    const pelvisMesh = new THREE.Mesh(pelvisGeo, shortsMat);
    pelvisMesh.scale.set(1.08, 1.0, 0.72);
    pelvisMesh.castShadow = true;
    this.pelvis.add(pelvisMesh);

    // 2. Sculpted Athletic Torso (LatheGeometry with tapered waist + broad ribcage)
    this.torso.position.set(0, 0.08, 0);
    this.pelvis.add(this.torso);

    const torsoGeo = this.track(
      new THREE.LatheGeometry(
        [
          new THREE.Vector2(0.132, 0.0),
          new THREE.Vector2(0.136, 0.09),
          new THREE.Vector2(0.152, 0.22),
          new THREE.Vector2(0.172, 0.34),
          new THREE.Vector2(0.155, 0.42),
          new THREE.Vector2(0.072, 0.455),
          new THREE.Vector2(0.0, 0.455)
        ],
        28
      )
    );
    const torsoMesh = new THREE.Mesh(torsoGeo, jerseyMat);
    torsoMesh.scale.set(1.16, 1.0, 0.71);
    torsoMesh.castShadow = true;
    this.torso.add(torsoMesh);

    // Athletic collar ring
    const collarMesh = new THREE.Mesh(
      this.track(new THREE.TorusGeometry(0.068, 0.014, 10, 24)),
      jerseyTrimMat
    );
    collarMesh.rotation.x = Math.PI / 2;
    collarMesh.position.set(0, 0.452, 0.008);
    this.torso.add(collarMesh);

    // 3. Sculpted Human Head & Face
    this.headGroup.position.set(0, 0.46, 0);
    this.torso.add(this.headGroup);

    const neckGeo = this.track(
      new THREE.LatheGeometry(
        [
          new THREE.Vector2(0.068, 0.0),
          new THREE.Vector2(0.052, 0.045),
          new THREE.Vector2(0.054, 0.09)
        ],
        18
      )
    );
    const neckMesh = new THREE.Mesh(neckGeo, skinMat);
    neckMesh.castShadow = true;

    // Cranium
    const cranium = new THREE.Mesh(
      this.track(new THREE.SphereGeometry(0.105, 24, 20)),
      skinMat
    );
    cranium.scale.set(0.92, 1.06, 0.98);
    cranium.position.set(0, 0.17, -0.005);
    cranium.castShadow = true;

    // Jaw / Chin contour
    const jaw = new THREE.Mesh(
      this.track(new THREE.SphereGeometry(0.076, 18, 14)),
      skinMat
    );
    jaw.scale.set(0.88, 0.85, 0.95);
    jaw.position.set(0, 0.122, 0.024);

    // Nose bridge
    const nose = new THREE.Mesh(
      this.track(new THREE.CapsuleGeometry(0.011, 0.025, 6, 8)),
      skinMat
    );
    nose.position.set(0, 0.158, 0.103);
    nose.rotation.x = -0.22;

    // Left & Right Ears
    [-1, 1].forEach((side) => {
      const ear = new THREE.Mesh(
        this.track(new THREE.SphereGeometry(0.022, 10, 10)),
        skinMat
      );
      ear.scale.set(0.45, 1.0, 0.72);
      ear.position.set(side * 0.095, 0.16, -0.005);
      this.headGroup.add(ear);
    });

    // Eyes & Eyebrows
    [-1, 1].forEach((side) => {
      const sclera = new THREE.Mesh(
        this.track(new THREE.SphereGeometry(0.012, 10, 10)),
        scleraMat
      );
      sclera.scale.set(1.1, 0.78, 0.65);
      sclera.position.set(side * 0.036, 0.175, 0.088);

      const iris = new THREE.Mesh(
        this.track(new THREE.SphereGeometry(0.0065, 8, 8)),
        irisMat
      );
      iris.position.set(side * 0.036, 0.175, 0.094);

      const eyebrow = new THREE.Mesh(
        this.track(new THREE.BoxGeometry(0.028, 0.006, 0.01)),
        hairMat
      );
      eyebrow.position.set(side * 0.036, 0.193, 0.091);
      eyebrow.rotation.z = side * -0.08;

      this.headGroup.add(sclera, iris, eyebrow);
    });

    // Layered Athletic Hair Cap & Fringe
    const hairCap = new THREE.Mesh(
      this.track(new THREE.SphereGeometry(0.111, 22, 16, 0, Math.PI * 2, 0, Math.PI * 0.58)),
      hairMat
    );
    hairCap.scale.set(0.93, 1.05, 1.01);
    hairCap.position.set(0, 0.18, -0.012);
    hairCap.rotation.x = -0.26;
    hairCap.castShadow = true;

    const hairFringe = new THREE.Mesh(
      this.track(new THREE.CapsuleGeometry(0.034, 0.08, 6, 10)),
      hairMat
    );
    hairFringe.rotation.z = Math.PI / 2;
    hairFringe.scale.set(0.85, 1.0, 0.72);
    hairFringe.position.set(0, 0.242, 0.056);

    this.headGroup.add(neckMesh, cranium, jaw, nose, hairCap, hairFringe);

    // 4. Muscular Tapered Arms & Sculpted Hands
    const upperArmGeo = this.track(
      new THREE.LatheGeometry(
        [
          new THREE.Vector2(0.036, -0.26),
          new THREE.Vector2(0.044, -0.15),
          new THREE.Vector2(0.05, -0.05),
          new THREE.Vector2(0.048, 0.0)
        ],
        16
      )
    );
    const forearmGeo = this.track(
      new THREE.LatheGeometry(
        [
          new THREE.Vector2(0.025, -0.23),
          new THREE.Vector2(0.032, -0.12),
          new THREE.Vector2(0.039, -0.03),
          new THREE.Vector2(0.035, 0.0)
        ],
        16
      )
    );
    const sleeveGeo = this.track(
      new THREE.LatheGeometry(
        [
          new THREE.Vector2(0.056, -0.13),
          new THREE.Vector2(0.06, -0.04),
          new THREE.Vector2(0.054, 0.015),
          new THREE.Vector2(0.0, 0.02)
        ],
        16
      )
    );

    const buildArm = (
      sideSign: number,
      shoulderPivot: THREE.Group,
      elbowPivot: THREE.Group
    ) => {
      shoulderPivot.position.set(sideSign * 0.215, 0.39, 0);
      this.torso.add(shoulderPivot);

      const deltoid = new THREE.Mesh(
        this.track(new THREE.SphereGeometry(0.056, 14, 12)),
        jerseyMat
      );
      deltoid.castShadow = true;

      const sleeve = new THREE.Mesh(sleeveGeo, jerseyMat);
      sleeve.castShadow = true;

      const sleeveCuff = new THREE.Mesh(
        this.track(new THREE.CylinderGeometry(0.0565, 0.057, 0.02, 16)),
        jerseyTrimMat
      );
      sleeveCuff.position.set(0, -0.12, 0);

      const upperArm = new THREE.Mesh(upperArmGeo, skinMat);
      upperArm.castShadow = true;
      shoulderPivot.add(deltoid, sleeve, sleeveCuff, upperArm);

      elbowPivot.position.set(0, -0.265, 0);
      shoulderPivot.add(elbowPivot);

      const elbowCap = new THREE.Mesh(
        this.track(new THREE.SphereGeometry(0.035, 12, 10)),
        skinMat
      );
      const forearm = new THREE.Mesh(forearmGeo, skinMat);
      forearm.castShadow = true;

      // Sculpted Hand (palm + fingers + thumb)
      const handGroup = new THREE.Group();
      handGroup.position.set(0, -0.245, 0);
      const palm = new THREE.Mesh(
        this.track(new THREE.CapsuleGeometry(0.022, 0.042, 6, 10)),
        skinMat
      );
      palm.scale.set(0.55, 1.0, 1.05);
      const fingers = new THREE.Mesh(
        this.track(new THREE.CapsuleGeometry(0.019, 0.045, 6, 10)),
        skinMat
      );
      fingers.scale.set(0.48, 1.0, 1.0);
      fingers.position.set(0, -0.042, 0.008);
      fingers.rotation.x = 0.22;
      const thumb = new THREE.Mesh(
        this.track(new THREE.CapsuleGeometry(0.009, 0.026, 4, 8)),
        skinMat
      );
      thumb.position.set(-sideSign * 0.01, -0.01, 0.028);
      thumb.rotation.x = 0.45;
      handGroup.add(palm, fingers, thumb);

      elbowPivot.add(elbowCap, forearm, handGroup);
    };

    buildArm(1, this.leftShoulder, this.leftElbow);
    buildArm(-1, this.rightShoulder, this.rightElbow);

    // 5. Muscular Tapered Legs & Sculpted Cleats
    const shortsLegGeo = this.track(
      new THREE.LatheGeometry(
        [
          new THREE.Vector2(0.088, -0.21),
          new THREE.Vector2(0.095, -0.1),
          new THREE.Vector2(0.098, 0.0),
          new THREE.Vector2(0.0, 0.02)
        ],
        20
      )
    );
    const thighGeo = this.track(
      new THREE.LatheGeometry(
        [
          new THREE.Vector2(0.056, -0.42),
          new THREE.Vector2(0.068, -0.28),
          new THREE.Vector2(0.08, -0.14),
          new THREE.Vector2(0.084, 0.0)
        ],
        20
      )
    );
    const calfGeo = this.track(
      new THREE.LatheGeometry(
        [
          new THREE.Vector2(0.038, -0.4),
          new THREE.Vector2(0.045, -0.28),
          new THREE.Vector2(0.061, -0.13),
          new THREE.Vector2(0.055, -0.04),
          new THREE.Vector2(0.052, 0.0)
        ],
        20
      )
    );

    const buildLeg = (
      isRight: boolean,
      hipPivot: THREE.Group,
      kneePivot: THREE.Group,
      anklePivot: THREE.Group
    ) => {
      const xPos = isRight ? -0.115 : 0.115;
      hipPivot.position.set(xPos, -0.02, 0);
      this.pelvis.add(hipPivot);

      const shortLeg = new THREE.Mesh(shortsLegGeo, shortsMat);
      shortLeg.castShadow = true;

      const thigh = new THREE.Mesh(thighGeo, skinMat);
      thigh.scale.set(0.95, 1.0, 1.06);
      thigh.castShadow = true;
      hipPivot.add(shortLeg, thigh);

      if (isRight) {
        // Contoured curved quad contact zone
        const thighZone = new THREE.Mesh(
          this.track(
            new THREE.CylinderGeometry(0.072, 0.064, 0.17, 16, 1, true, -0.7, 1.4)
          ),
          contactGlowMat
        );
        thighZone.position.set(0, -0.26, 0.008);
        thighZone.visible = false;
        hipPivot.add(thighZone);
        this.zoneMeshes.thigh = thighZone;
      }

      kneePivot.position.set(0, -0.425, 0);
      hipPivot.add(kneePivot);

      const kneeCap = new THREE.Mesh(
        this.track(new THREE.SphereGeometry(0.054, 14, 12)),
        skinMat
      );
      const sockCalf = new THREE.Mesh(calfGeo, sockMat);
      sockCalf.scale.set(0.94, 1.0, 1.08);
      sockCalf.castShadow = true;

      const sockTopBand = new THREE.Mesh(
        this.track(new THREE.CylinderGeometry(0.054, 0.055, 0.045, 18)),
        sockAccentMat
      );
      sockTopBand.position.set(0, -0.04, 0);

      kneePivot.add(kneeCap, sockCalf, sockTopBand);

      // Ankle Pivot (0.425 + 0.405 + 0.09 boot = 0.92m total leg height)
      anklePivot.position.set(0, -0.405, 0);
      kneePivot.add(anklePivot);

      // 6. Sculpted Anatomical Soccer Cleat
      const bootGroup = new THREE.Group();

      // Heel cup
      const heelCup = new THREE.Mesh(
        this.track(new THREE.SphereGeometry(0.047, 16, 12)),
        bootUpperMat
      );
      heelCup.scale.set(0.96, 1.08, 1.12);
      heelCup.position.set(0, -0.025, -0.015);
      heelCup.castShadow = true;

      // Sculpted midfoot + forefoot vamp (LatheGeometry rotated along +Z)
      const vampGeo = this.track(
        new THREE.LatheGeometry(
          [
            new THREE.Vector2(0.001, 0.0),
            new THREE.Vector2(0.046, 0.02),
            new THREE.Vector2(0.051, 0.075),
            new THREE.Vector2(0.053, 0.145),
            new THREE.Vector2(0.047, 0.195),
            new THREE.Vector2(0.024, 0.222),
            new THREE.Vector2(0.0, 0.228)
          ],
          20
        )
      );
      const vamp = new THREE.Mesh(vampGeo, bootUpperMat);
      vamp.rotation.x = Math.PI / 2;
      vamp.scale.set(1.0, 1.0, 0.68); // flatten vertically into shoe profile
      vamp.position.set(0, -0.042, -0.022);
      vamp.castShadow = true;

      // Curved tongue & instep collar
      const collar = new THREE.Mesh(
        this.track(new THREE.CylinderGeometry(0.044, 0.048, 0.046, 16)),
        bootAccentMat
      );
      collar.position.set(0, 0.005, -0.005);

      const tongue = new THREE.Mesh(
        this.track(new THREE.CapsuleGeometry(0.024, 0.06, 6, 10)),
        bootAccentMat
      );
      tongue.scale.set(1.25, 1.0, 0.35);
      tongue.position.set(0, -0.002, 0.045);
      tongue.rotation.x = 1.02;

      // Crisscrossing shoelaces
      for (let i = 0; i < 4; i++) {
        const lace = new THREE.Mesh(
          this.track(new THREE.CylinderGeometry(0.0035, 0.0035, 0.056, 6)),
          sockMat
        );
        lace.rotation.z = Math.PI / 2;
        lace.rotation.y = (i % 2 === 0 ? 1 : -1) * 0.22;
        lace.position.set(0, -0.006 - i * 0.006, 0.062 + i * 0.022);
        bootGroup.add(lace);
      }

      // Contoured Outsole Plate
      const soleGeo = this.track(
        new THREE.LatheGeometry(
          [
            new THREE.Vector2(0.0, 0.0),
            new THREE.Vector2(0.046, 0.015),
            new THREE.Vector2(0.048, 0.08),
            new THREE.Vector2(0.054, 0.145),
            new THREE.Vector2(0.044, 0.205),
            new THREE.Vector2(0.0, 0.222)
          ],
          18
        )
      );
      const sole = new THREE.Mesh(soleGeo, bootSoleMat);
      sole.rotation.x = Math.PI / 2;
      sole.scale.set(1.04, 1.0, 0.18);
      sole.position.set(0, -0.072, -0.018);

      // 10 Molded Cleat Studs underneath outsole
      const studGeo = this.track(new THREE.CylinderGeometry(0.007, 0.005, 0.015, 8));
      const studCoords: Array<[number, number]> = [
        [-0.028, 0.0],
        [0.028, 0.0],
        [-0.026, 0.032],
        [0.026, 0.032],
        [-0.034, 0.115],
        [0.034, 0.115],
        [-0.032, 0.148],
        [0.032, 0.148],
        [-0.022, 0.178],
        [0.022, 0.178]
      ];
      studCoords.forEach(([sx, sz]) => {
        const stud = new THREE.Mesh(studGeo, studMat);
        stud.position.set(sx, -0.082, sz);
        bootGroup.add(stud);
      });

      bootGroup.add(heelCup, vamp, collar, tongue, sole);
      anklePivot.add(bootGroup);

      // Contoured Contact Zone Patches on Right Cleat
      if (isRight) {
        const insidePatch = new THREE.Mesh(
          this.track(new THREE.CapsuleGeometry(0.022, 0.095, 6, 10)),
          contactGlowMat
        );
        insidePatch.rotation.x = Math.PI / 2;
        insidePatch.scale.set(0.35, 1.0, 1.1);
        insidePatch.position.set(0.049, -0.038, 0.08);
        insidePatch.visible = false;

        const outsidePatch = new THREE.Mesh(
          this.track(new THREE.CapsuleGeometry(0.022, 0.095, 6, 10)),
          contactGlowMat
        );
        outsidePatch.rotation.x = Math.PI / 2;
        outsidePatch.scale.set(0.35, 1.0, 1.1);
        outsidePatch.position.set(-0.049, -0.038, 0.08);
        outsidePatch.visible = false;

        const instepPatch = new THREE.Mesh(
          this.track(new THREE.CapsuleGeometry(0.028, 0.075, 6, 12)),
          contactGlowMat
        );
        instepPatch.rotation.x = Math.PI / 2 + 0.25;
        instepPatch.scale.set(1.35, 1.0, 0.32);
        instepPatch.position.set(0, -0.008, 0.095);
        instepPatch.visible = false;

        const solePatch = new THREE.Mesh(
          this.track(new THREE.CapsuleGeometry(0.034, 0.09, 6, 12)),
          contactGlowMat
        );
        solePatch.rotation.x = Math.PI / 2;
        solePatch.scale.set(1.2, 1.0, 0.22);
        solePatch.position.set(0, -0.086, 0.115);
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
    const { map, bumpMap } = createSoccerBallTextures(maxAniso);
    this.track(map);
    this.track(bumpMap);
    const radius = 0.115;

    const ballGeo = this.track(new THREE.SphereGeometry(radius, 48, 36));
    const ballMat = this.track(
      new THREE.MeshStandardMaterial({
        map,
        bumpMap,
        bumpScale: 0.006,
        roughness: 0.36,
        metalness: 0.06
      })
    );
    this.ballMesh = new THREE.Mesh(ballGeo, ballMat);
    this.ballMesh.castShadow = true;
    this.ballMesh.receiveShadow = true;
    this.ballMesh.position.set(0, radius, 0.35);
    this.scene.add(this.ballMesh);

    const shadowTex = this.track(createContactShadowTexture());
    this.ballShadow = new THREE.Mesh(
      this.track(new THREE.PlaneGeometry(0.55, 0.55)),
      this.track(
        new THREE.MeshBasicMaterial({
          map: shadowTex,
          transparent: true,
          depthWrite: false,
          opacity: 0.52
        })
      )
    );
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
    this.supportRingMesh = new THREE.Mesh(
      this.track(new THREE.RingGeometry(0.12, 0.155, 32)),
      this.track(
        new THREE.MeshBasicMaterial({
          color: 0x0284c7,
          side: THREE.DoubleSide,
          transparent: true,
          opacity: 0.85,
          depthWrite: false
        })
      )
    );
    this.supportRingMesh.rotation.x = -Math.PI / 2;
    this.supportRingMesh.position.set(0.18, 0.022, 0.35);
    this.guidesGroup.add(this.supportRingMesh);

    // 2. Ground impact pulse ring
    this.impactRingMesh = new THREE.Mesh(
      this.track(new THREE.RingGeometry(0.15, 0.195, 32)),
      this.track(
        new THREE.MeshBasicMaterial({
          color: 0xf59e0b,
          side: THREE.DoubleSide,
          transparent: true,
          opacity: 0.0,
          depthWrite: false
        })
      )
    );
    this.impactRingMesh.rotation.x = -Math.PI / 2;
    this.impactRingMesh.position.set(0, 0.025, 0.35);
    this.guidesGroup.add(this.impactRingMesh);

    // 3. Trajectory Curve
    const pts: THREE.Vector3[] = [];
    for (let i = 0; i <= 32; i++) {
      pts.push(new THREE.Vector3(0, 0.05, i * 0.2));
    }
    this.trajectoryLine = new THREE.Line(
      this.track(new THREE.BufferGeometry().setFromPoints(pts)),
      this.track(
        new THREE.LineBasicMaterial({ color: 0x0ea5e9, transparent: true, opacity: 0.85 })
      )
    );
    this.guidesGroup.add(this.trajectoryLine);

    // 4. Ground Direction Arrow
    const arrowShaft = new THREE.Mesh(
      this.track(new THREE.CylinderGeometry(0.016, 0.016, 0.7, 10)),
      this.track(new THREE.MeshBasicMaterial({ color: 0xf59e0b }))
    );
    arrowShaft.rotation.x = Math.PI / 2;
    arrowShaft.position.z = 0.36;
    const arrowTip = new THREE.Mesh(
      this.track(new THREE.ConeGeometry(0.048, 0.13, 12)),
      this.track(new THREE.MeshBasicMaterial({ color: 0xf59e0b }))
    );
    arrowTip.rotation.x = Math.PI / 2;
    arrowTip.position.z = 0.74;
    this.directionArrowGroup.add(arrowShaft, arrowTip);
    this.directionArrowGroup.position.set(0, 0.055, 0.35);
    this.guidesGroup.add(this.directionArrowGroup);

    // 5. Detailed 3D Ball-Surface Contact Marker (Exact Tangent Point + Alignment Ring + Force Vector)
    this.contactPointSphere = new THREE.Mesh(
      this.track(new THREE.SphereGeometry(0.028, 16, 14)),
      this.track(
        new THREE.MeshBasicMaterial({ color: 0xf59e0b })
      )
    );
    this.contactNormalRing = new THREE.Mesh(
      this.track(new THREE.RingGeometry(0.04, 0.056, 24)),
      this.track(
        new THREE.MeshBasicMaterial({
          color: 0xfef08a,
          side: THREE.DoubleSide,
          transparent: true,
          opacity: 0.92
        })
      )
    );

    const fShaft = new THREE.Mesh(
      this.track(new THREE.CylinderGeometry(0.011, 0.011, 0.34, 10)),
      this.track(new THREE.MeshBasicMaterial({ color: 0xef4444 }))
    );
    fShaft.rotation.x = Math.PI / 2;
    fShaft.position.z = 0.17;
    const fHead = new THREE.Mesh(
      this.track(new THREE.ConeGeometry(0.032, 0.085, 12)),
      this.track(new THREE.MeshBasicMaterial({ color: 0xef4444 }))
    );
    fHead.rotation.x = Math.PI / 2;
    fHead.position.z = 0.36;
    this.contactForceArrow.add(fShaft, fHead);

    this.contactMarkerGroup.add(
      this.contactPointSphere,
      this.contactNormalRing,
      this.contactForceArrow
    );
    this.contactMarkerGroup.visible = false;
    this.guidesGroup.add(this.contactMarkerGroup);

    // 6. Turf grass/dust burst flecks at impact (InstancedMesh)
    const fleckGeo = this.track(new THREE.BoxGeometry(0.014, 0.022, 0.008));
    const fleckMat = this.track(
      new THREE.MeshStandardMaterial({ color: 0x4ade80, roughness: 0.85 })
    );
    this.turfParticles = new THREE.InstancedMesh(fleckGeo, fleckMat, 14);
    this.turfParticles.frustumCulled = false;
    this.turfParticles.visible = false;
    this.guidesGroup.add(this.turfParticles);

    this.scene.add(this.guidesGroup);
  }

  private updateGuidesGeometry() {
    const id = this.techniqueId;
    const isDribble = id.startsWith('dribble');
    const isTrap = id.startsWith('trap');

    this.conesGroup.visible = isDribble;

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
        posAttr.setXYZ(i, -0.09, y, z);
      } else {
        posAttr.setXYZ(i, -0.05, 0.06, 4.5 - u * 4.15);
      }
    }
    posAttr.needsUpdate = true;

    if (id === 'kick_outside') {
      this.supportRingMesh.position.set(0.22, 0.022, 0.32);
    } else if (isTrap) {
      this.supportRingMesh.position.set(0.14, 0.022, 0.0);
    } else {
      this.supportRingMesh.position.set(0.18, 0.022, 0.35);
    }
    this.supportRingMesh.visible = !isDribble;

    this.directionArrowGroup.visible = !isDribble;
    if (isTrap) {
      this.directionArrowGroup.position.set(-0.05, 0.055, 1.45);
      this.directionArrowGroup.rotation.y = Math.PI;
    } else {
      this.directionArrowGroup.position.set(0, 0.055, 0.35);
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
        this.targetCamPos.set(
          isDribble ? 4.3 : 2.95,
          1.78,
          zFocus + (isDribble ? 2.5 : 2.25)
        );
        this.targetOrbitLook.set(0, 0.82, zFocus);
        break;
      case 'foot_focus':
        // Ultra-clear close-up on boot-to-ball contact zone
        this.targetCamPos.set(1.05, 0.42, 0.92);
        this.targetOrbitLook.set(-0.04, 0.19, 0.34);
        break;
      case 'front':
        this.targetCamPos.set(0.3, 1.4, isDribble ? 6.2 : 3.5);
        this.targetOrbitLook.set(0, 0.85, isDribble ? 2.0 : 0.2);
        break;
      case 'top':
        this.targetCamPos.set(0.02, 5.2, zFocus + 0.35);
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

    this.leftShoulder.rotation.set(0, 0, 0.14);
    this.leftElbow.rotation.set(-0.35, 0, 0);
    this.rightShoulder.rotation.set(0, 0, -0.14);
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
    let ballSquash = 0;

    // Contact point & force arrow placement relative to ball center
    let showContactDetail = false;
    let contactLocalX = 0;
    let contactLocalY = 0;
    let contactLocalZ = -radius;
    let forceYaw = 0;
    let forcePitch = 0;
    let burstAge = -1; // 0..1 for turf burst

    if (id.startsWith('kick')) {
      const playerZ = evalKeys(t, [
        [0, -0.88],
        [0.34, 0.0],
        [1, 0.18]
      ]);
      this.playerRoot.position.set(0, 0, playerZ);

      // Left plant foot steps smoothly beside ball (at x = +0.18)
      this.leftHip.rotation.x = evalKeys(t, [
        [0, 0.18],
        [0.18, -0.45],
        [0.34, -0.24],
        [0.58, -0.2],
        [1, 0.08]
      ]);
      this.leftKnee.rotation.x = evalKeys(t, [
        [0, 0.15],
        [0.34, 0.28],
        [0.6, 0.22],
        [1, 0.1]
      ]);
      this.leftHip.rotation.z = evalKeys(t, [
        [0, 0.04],
        [0.34, id === 'kick_outside' ? 0.14 : 0.08],
        [1, 0.05]
      ]);

      if (id === 'kick_inside') {
        // Inside-foot pass: right foot rotates outward 90 deg, inner arch kisses ball back-center at t=0.54
        this.rightHip.rotation.x = evalKeys(t, [
          [0, -0.12],
          [0.2, 0.28],
          [0.38, 0.62],
          [0.54, -0.26],
          [0.78, -0.66],
          [1, -0.22]
        ]);
        this.rightKnee.rotation.x = evalKeys(t, [
          [0, 0.2],
          [0.38, 0.9],
          [0.54, 0.22],
          [0.78, 0.18],
          [1, 0.15]
        ]);
        this.rightHip.rotation.y = evalKeys(t, [
          [0, -0.25],
          [0.3, -1.25],
          [0.54, -1.36],
          [0.85, -0.85],
          [1, -0.3]
        ]);
        this.rightAnkle.rotation.x = 0.1;
        this.torso.rotation.x = evalKeys(t, [
          [0, 0.1],
          [0.35, 0.15],
          [0.54, 0.16],
          [1, 0.08]
        ]);
        this.headGroup.rotation.x = evalKeys(t, [
          [0, 0.22],
          [0.55, 0.3],
          [0.85, 0.05],
          [1, 0]
        ]);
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

        if (t >= 0.45 && t <= 0.66) {
          showContactDetail = true;
          contactLocalX = 0;
          contactLocalY = 0;
          contactLocalZ = -radius;
          forceYaw = 0;
          forcePitch = 0;
        }
        if (t >= 0.54) {
          const u = (t - 0.54) / 0.46;
          ballZ = 0.35 + u * 6.5;
          impactStrength = Math.max(0, 1 - u * 4.5);
          ballSquash = Math.max(0, 1 - u * 12) * 0.09;
          if (u < 0.45) burstAge = u / 0.45;
        }
      } else if (id === 'kick_instep') {
        // Powerful instep drive: laces hit lower-center back of ball
        this.playerRoot.rotation.y = evalKeys(t, [
          [0, 0.24],
          [0.35, 0.12],
          [0.65, 0.02],
          [1, 0]
        ]);
        this.rightHip.rotation.x = evalKeys(t, [
          [0, -0.14],
          [0.35, 0.94],
          [0.54, -0.34],
          [0.78, -1.02],
          [1, -0.28]
        ]);
        this.rightKnee.rotation.x = evalKeys(t, [
          [0, 0.24],
          [0.38, 1.32],
          [0.54, 0.24],
          [0.82, 0.12],
          [1, 0.18]
        ]);
        this.rightAnkle.rotation.x = evalKeys(t, [
          [0, 0.2],
          [0.4, 0.65],
          [0.58, 0.74],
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

        if (t >= 0.45 && t <= 0.66) {
          showContactDetail = true;
          contactLocalX = 0;
          contactLocalY = -0.028;
          contactLocalZ = -radius * 0.94;
          forceYaw = 0;
          forcePitch = -0.24;
        }
        if (t >= 0.54) {
          const u = (t - 0.54) / 0.46;
          ballZ = 0.35 + u * 8.2;
          ballY = radius + Math.sin(u * Math.PI * 0.72) * 1.15;
          impactStrength = Math.max(0, 1 - u * 4.5);
          ballSquash = Math.max(0, 1 - u * 10) * 0.12;
          if (u < 0.45) burstAge = u / 0.45;
        }
      } else {
        // kick_outside: outer edge slices lateral-back of ball
        this.rightHip.rotation.x = evalKeys(t, [
          [0, -0.1],
          [0.36, 0.64],
          [0.54, -0.3],
          [0.78, -0.74],
          [1, -0.24]
        ]);
        this.rightKnee.rotation.x = evalKeys(t, [
          [0, 0.2],
          [0.38, 0.94],
          [0.54, 0.28],
          [1, 0.2]
        ]);
        this.rightHip.rotation.y = evalKeys(t, [
          [0, 0.1],
          [0.38, 0.55],
          [0.54, 0.68],
          [0.85, 0.4],
          [1, 0.1]
        ]);
        this.rightAnkle.rotation.x = 0.44;
        this.rightAnkle.rotation.z = -0.34;
        this.rightHip.rotation.z = evalKeys(t, [
          [0, 0],
          [0.4, -0.14],
          [0.54, 0.04],
          [0.78, 0.36],
          [1, 0.1]
        ]);
        this.torso.rotation.z = evalKeys(t, [
          [0, 0],
          [0.54, 0.18],
          [1, 0.05]
        ]);
        this.leftShoulder.rotation.set(-0.35, 0, 0.5);
        this.rightShoulder.rotation.set(0.3, 0, -0.35);

        if (t >= 0.45 && t <= 0.66) {
          showContactDetail = true;
          contactLocalX = 0.052;
          contactLocalY = -0.01;
          contactLocalZ = -radius * 0.86;
          forceYaw = -0.32;
          forcePitch = -0.1;
        }
        if (t >= 0.54) {
          const u = (t - 0.54) / 0.46;
          ballZ = 0.35 + u * 6.6;
          ballX = -Math.pow(u, 1.7) * 1.65;
          ballY = radius + Math.sin(u * Math.PI) * 0.28;
          impactStrength = Math.max(0, 1 - u * 4.5);
          ballSquash = Math.max(0, 1 - u * 12) * 0.09;
          if (u < 0.45) burstAge = u / 0.45;
        }
      }

      if (this.playing && t >= 0.53 && t <= 0.62 && this.lastSoundMarker !== 1) {
        this.lastSoundMarker = 1;
        soccerAudio.playKick(id === 'kick_instep' ? 1.15 : 0.9);
      } else if (t < 0.45) {
        this.lastSoundMarker = -1;
      }
    } else if (id.startsWith('dribble')) {
      const zProgress = evalKeys(t, [
        [0, 0.0],
        [0.18, 0.25],
        [0.85, 4.65],
        [1, 5.05]
      ]);

      const isSlalom = id !== 'dribble_instep';
      const pathX = isSlalom
        ? Math.sin(clamp01((t - 0.12) / 0.78) * Math.PI * 3.1) * 0.38
        : 0;
      const nextPathX = isSlalom
        ? Math.sin(clamp01((t + 0.02 - 0.12) / 0.78) * Math.PI * 3.1) * 0.38
        : 0;
      const yaw = Math.atan2(nextPathX - pathX, 0.12);

      this.playerRoot.position.set(pathX, 0, zProgress);
      this.playerRoot.rotation.y = yaw * 0.65;

      const freq = id === 'dribble_instep' ? 5.5 : 4.5;
      const activePhase = clamp01((t - 0.12) / 0.8);
      const stride = Math.sin(activePhase * Math.PI * freq * 2);
      const runAmp = t < 0.12 || t > 0.9 ? 0.15 : 0.62;

      this.pelvis.position.y =
        0.9 + Math.abs(Math.cos(activePhase * Math.PI * freq * 2)) * 0.04;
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

      this.leftShoulder.rotation.set(-stride * 0.55, 0, 0.25);
      this.rightShoulder.rotation.set(stride * 0.55, 0, -0.25);
      this.leftElbow.rotation.set(-0.95, 0, 0);
      this.rightElbow.rotation.set(-0.95, 0, 0);

      ballX = isSlalom
        ? Math.sin(clamp01((t + 0.03 - 0.12) / 0.78) * Math.PI * 3.1) * 0.41
        : 0;
      ballZ = zProgress + 0.42 + Math.abs(stride) * 0.08;
      ballY = radius;

      if (t > 0.16 && t < 0.88 && stride < -0.5) {
        showContactDetail = true;
        contactLocalX = id === 'dribble_outside' ? 0.045 : id === 'dribble_inside' ? -0.04 : 0;
        contactLocalY = 0;
        contactLocalZ = -radius;
      }

      const stepBucket = Math.floor(activePhase * 5);
      if (this.playing && t > 0.15 && t < 0.88 && stepBucket !== this.lastSoundMarker) {
        this.lastSoundMarker = stepBucket;
        soccerAudio.playDribbleTap();
        impactStrength = 0.65;
      }
    } else {
      // TRAPPING / STOPPING BALL
      this.playerRoot.position.set(0, 0, 0);
      this.leftKnee.rotation.x = 0.22;
      this.leftHip.rotation.x = -0.12;
      this.leftHip.rotation.z = 0.06;

      this.leftShoulder.rotation.set(0.1, 0, 0.42);
      this.rightShoulder.rotation.set(0.1, 0, -0.42);

      if (id === 'trap_inside') {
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
          [0.68, -0.08],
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
          ballZ = lerp(4.5, 0.42, t / 0.5);
          ballX = -0.05;
        } else {
          const u = clamp01((t - 0.5) / 0.22);
          ballZ = lerp(0.42, 0.28, u);
          ballX = -0.05;
          impactStrength = Math.max(0, 1 - u * 3);
        }
        if (t >= 0.42 && t <= 0.64) {
          showContactDetail = true;
          contactLocalX = 0;
          contactLocalY = 0;
          contactLocalZ = -radius;
          forceYaw = Math.PI;
        }
      } else if (id === 'trap_sole') {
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
        this.rightAnkle.rotation.x = evalKeys(t, [
          [0, -0.1],
          [0.3, -0.42],
          [0.5, -0.36],
          [0.68, -0.15],
          [1, -0.08]
        ]);

        if (t < 0.5) {
          ballZ = lerp(4.5, 0.34, t / 0.5);
          ballX = -0.11;
        } else {
          ballZ = 0.34;
          ballX = -0.11;
          impactStrength = Math.max(0, 1 - (t - 0.5) * 8);
        }
        if (t >= 0.44 && t <= 0.68) {
          showContactDetail = true;
          contactLocalX = 0;
          contactLocalY = radius * 0.92;
          contactLocalZ = 0.02;
          forcePitch = Math.PI / 2;
        }
      } else {
        // trap_thigh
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
          [0.35, -1.48],
          [0.5, -1.42],
          [0.72, -0.55],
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
          ballX = -0.11;
        } else if (t < 0.78) {
          const u = (t - 0.5) / 0.28;
          ballY = lerp(0.95, radius, u * u);
          ballZ = lerp(0.34, 0.42, u);
          ballX = -0.11;
          impactStrength = Math.max(0, 1 - u * 3);
        } else {
          ballY = radius;
          ballZ = 0.42;
          ballX = -0.11;
        }
        if (t >= 0.45 && t <= 0.62) {
          showContactDetail = true;
          contactLocalX = 0;
          contactLocalY = -radius * 0.95;
          contactLocalZ = 0;
          forcePitch = Math.PI / 2;
        }
      }

      if (this.playing && t >= 0.49 && t <= 0.56 && this.lastSoundMarker !== 2) {
        this.lastSoundMarker = 2;
        soccerAudio.playTrapCushion();
      } else if (t < 0.4) {
        this.lastSoundMarker = -1;
      }
    }

    // Apply ball position, elastic compression & realistic spin
    _vec3A.set(ballX, ballY, ballZ);
    _vec3B.copy(_vec3A).sub(this.prevBallPos);
    const moveDist = _vec3B.length();
    if (moveDist > 0.0005 && moveDist < 1.5) {
      _axis.set(_vec3B.z, 0, -_vec3B.x).normalize();
      if (_axis.lengthSq() > 0.001) {
        this.ballMesh.rotateOnWorldAxis(_axis, moveDist / radius);
      }
    }
    this.ballMesh.position.copy(_vec3A);
    this.ballMesh.scale.set(
      1 + ballSquash * 0.55,
      1 + ballSquash * 0.4,
      1 - ballSquash
    );
    this.prevBallPos.copy(_vec3A);

    // Ball shadow
    this.ballShadow.position.set(ballX, 0.018, ballZ);
    const heightScale = Math.max(0.45, 1 - (ballY - radius) * 0.32);
    this.ballShadow.scale.set(heightScale, heightScale, 1);
    (this.ballShadow.material as THREE.MeshBasicMaterial).opacity = 0.52 * heightScale;

    // Player shadow
    this.playerShadow.position.set(
      this.playerRoot.position.x,
      0.02,
      this.playerRoot.position.z
    );

    // Contact Tangent Marker & Force Vector
    if (showContactDetail && this.showGuides) {
      this.contactMarkerGroup.visible = true;
      this.contactMarkerGroup.position.set(
        ballX + contactLocalX,
        ballY + contactLocalY,
        ballZ + contactLocalZ
      );
      this.contactNormalRing.lookAt(ballX, ballY, ballZ);
      this.contactForceArrow.rotation.set(forcePitch, forceYaw, 0);
      this.contactForceArrow.visible = !id.startsWith('dribble');
    } else {
      this.contactMarkerGroup.visible = false;
    }

    // Ground impact ring
    if (impactStrength > 0.02 && this.showGuides) {
      this.impactRingMesh.visible = true;
      this.impactRingMesh.position.set(ballX, 0.024, ballZ);
      const scale = 1 + (1 - impactStrength) * 1.6;
      this.impactRingMesh.scale.set(scale, scale, 1);
      (this.impactRingMesh.material as THREE.MeshBasicMaterial).opacity =
        impactStrength * 0.85;
    } else {
      this.impactRingMesh.visible = false;
    }

    // Turf fleck burst on kick impact
    if (burstAge >= 0 && burstAge < 1 && this.showGuides) {
      this.turfParticles.visible = true;
      for (let i = 0; i < 14; i++) {
        const ang = (i / 14) * Math.PI * 2 + 0.3;
        const spread = (0.14 + (i % 3) * 0.06) * burstAge;
        const hPeak = 0.18 + (i % 4) * 0.05;
        const py = Math.max(0.01, Math.sin(burstAge * Math.PI) * hPeak);
        _dummy.position.set(
          Math.cos(ang) * spread,
          py,
          0.35 + Math.sin(ang) * spread + burstAge * 0.25
        );
        _dummy.rotation.set(burstAge * 5 + i, i, burstAge * 3);
        const s = 1 - burstAge * 0.6;
        _dummy.scale.set(s, s, s);
        _dummy.updateMatrix();
        this.turfParticles.setMatrixAt(i, _dummy.matrix);
      }
      this.turfParticles.instanceMatrix.needsUpdate = true;
    } else {
      this.turfParticles.visible = false;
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

      if (this.playing) {
        const cycleDuration = 3.2;
        this.progress += (dt * this.speed) / cycleDuration;
        if (this.progress > 1) {
          this.progress = 0;
          this.lastSoundMarker = -1;
        }
        this.evaluateAnimation(this.progress);
        this.callbacks.onProgressChange?.(this.progress);
      }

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
