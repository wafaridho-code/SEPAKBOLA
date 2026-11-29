import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import type { ContactZoneType, TechniqueId } from '../data/curriculum';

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

function smoothstep(e0: number, e1: number, x: number): number {
  const t = clamp01((x - e0) / (e1 - e0));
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
      return lerp(v0, v1, smoothstep(t0, t1, t));
    }
  }
  return keys[keys.length - 1][1];
}

function createGrassTexture(maxAniso: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;
  const stripeCount = 8;
  const stripeW = canvas.width / stripeCount;
  for (let i = 0; i < stripeCount; i++) {
    ctx.fillStyle = i % 2 === 0 ? '#2b753a' : '#338343';
    ctx.fillRect(i * stripeW, 0, stripeW, canvas.height);
  }
  for (let i = 0; i < 8500; i++) {
    ctx.fillStyle =
      Math.random() > 0.5 ? 'rgba(255,255,255,0.04)' : 'rgba(10,32,14,0.065)';
    ctx.fillRect(Math.random() * canvas.width, Math.random() * canvas.height, 2, 3);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(7, 7);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  return tex;
}

function createSkinTexture(maxAniso: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0, '#d2936c');
  grad.addColorStop(0.5, '#cb8a62');
  grad.addColorStop(1, '#c28058');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);

  // Subtle natural skin pore & tone variation
  for (let i = 0; i < 2500; i++) {
    ctx.fillStyle =
      Math.random() > 0.5 ? 'rgba(255,220,195,0.045)' : 'rgba(130,68,42,0.04)';
    ctx.fillRect(Math.random() * 256, Math.random() * 256, 2, 2);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  return tex;
}

function createHairTexture(maxAniso: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#181c24';
  ctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 1800; i++) {
    const x = Math.random() * 256;
    const y = Math.random() * 256;
    ctx.strokeStyle =
      Math.random() > 0.6 ? 'rgba(55,65,81,0.35)' : 'rgba(10,12,16,0.5)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + (Math.random() - 0.5) * 4, y + 8 + Math.random() * 10);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  return tex;
}

function createJerseyTextures(maxAniso: number): {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
} {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  const bump = document.createElement('canvas');
  bump.width = 512;
  bump.height = 512;
  const bCtx = bump.getContext('2d')!;

  ctx.fillStyle = '#059669';
  ctx.fillRect(0, 0, 512, 512);

  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, 512, 512);

  // Breathable mesh knit pattern
  for (let y = 0; y < 512; y += 6) {
    for (let x = 0; x < 512; x += 6) {
      ctx.fillStyle = 'rgba(255,255,255,0.035)';
      ctx.fillRect(x, y, 3, 4);
      bCtx.fillStyle = '#a0a0a0';
      bCtx.fillRect(x, y, 3, 4);
    }
  }

  // Subtle darker side panels & crisp chest band
  ctx.fillStyle = '#047857';
  ctx.fillRect(0, 0, 28, 512);
  ctx.fillRect(228, 0, 56, 512);
  ctx.fillRect(484, 0, 28, 512);

  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(0, 178, 512, 30);
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(0, 208, 512, 6);

  // Number "8" on front & back
  ctx.fillStyle = '#ffffff';
  ctx.font = '700 108px "Outfit", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('8', 128, 308);
  ctx.fillText('8', 384, 308);

  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = maxAniso;

  const bumpMap = new THREE.CanvasTexture(bump);
  bumpMap.colorSpace = THREE.NoColorSpace;
  bumpMap.anisotropy = maxAniso;

  return { map, bumpMap };
}

function createSoccerBallTextures(maxAniso: number): {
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

  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(0, 0, w, h);
  bCtx.fillStyle = '#e2e8f0';
  bCtx.fillRect(0, 0, w, h);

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
      const drawPoly = (target: CanvasRenderingContext2D, rad: number) => {
        target.beginPath();
        for (let k = 0; k < 5; k++) {
          const ang = (k / 5) * Math.PI * 2 - Math.PI / 2;
          const px = cx + Math.cos(ang) * rad;
          const py = cy + Math.sin(ang) * rad;
          if (k === 0) target.moveTo(px, py);
          else target.lineTo(px, py);
        }
        target.closePath();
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
      drawPoly(bCtx, 38);
      bCtx.strokeStyle = '#1e293b';
      bCtx.lineWidth = 6;
      bCtx.stroke();
    }
  }

  ctx.fillStyle = 'rgba(5, 150, 105, 0.25)';
  ctx.fillRect(0, h * 0.46, w, h * 0.08);

  const map = new THREE.CanvasTexture(colorCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = maxAniso;

  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.colorSpace = THREE.NoColorSpace;
  bumpMap.anisotropy = maxAniso;

  return { map, bumpMap };
}

function createContactShadowTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(64, 64, 8, 64, 64, 60);
  grad.addColorStop(0, 'rgba(8, 22, 12, 0.62)');
  grad.addColorStop(0.55, 'rgba(8, 22, 12, 0.26)');
  grad.addColorStop(1, 'rgba(8, 22, 12, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export class BroadcastVideoScene {
  public readonly isSoftwareGl: boolean;
  private container: HTMLElement;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private renderer: THREE.WebGLRenderer;
  private pmremGenerator: THREE.PMREMGenerator;
  private envTexture: THREE.Texture;
  private disposables: Array<{ dispose: () => void }> = [];
  private resizeObserver: ResizeObserver;
  private disposed = false;
  private waitTimerId = 0;

  private techniqueId: TechniqueId = 'kick_inside';

  // Articulated Anatomical Human Rig
  private playerRoot = new THREE.Group();
  private pelvis = new THREE.Group();
  private torso = new THREE.Group();
  private chestMeshRef!: THREE.Mesh;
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

  private zoneMeshes: Record<ContactZoneType, THREE.Mesh | null> = {
    inside: null,
    instep: null,
    outside: null,
    sole: null,
    thigh: null
  };

  private ballMesh!: THREE.Mesh;
  private ballShadow!: THREE.Mesh;
  private playerShadow!: THREE.Mesh;
  private prevBallPos = new THREE.Vector3(0, 0.115, 0.35);

  private conesGroup = new THREE.Group();
  private impactRingMesh!: THREE.Mesh;
  private contactMarkerGroup = new THREE.Group();
  private contactPointSphere!: THREE.Mesh;
  private contactNormalRing!: THREE.Mesh;
  private contactForceArrow = new THREE.Group();
  private turfParticles!: THREE.InstancedMesh;

  private camPos = new THREE.Vector3(-2.65, 1.02, 2.05);
  private camLook = new THREE.Vector3(0, 0.86, 0.35);

  constructor(container: HTMLElement, onWebGLError?: () => void) {
    this.container = container;
    this.isSoftwareGl = detectSoftwareWebGL();

    const width = Math.max(container.clientWidth, 320);
    const height = Math.max(container.clientHeight, 180);

    try {
      this.renderer = new THREE.WebGLRenderer({
        antialias: !this.isSoftwareGl,
        powerPreference: 'high-performance'
      });
    } catch {
      onWebGLError?.();
      throw new Error('WebGL unavailable');
    }

    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.06;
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
      onWebGLError?.();
    });

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0xcce7ff);
    this.scene.fog = new THREE.FogExp2(0xd8edff, 0.014);

    this.pmremGenerator = new THREE.PMREMGenerator(this.renderer);
    this.envTexture = this.pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    this.scene.environment = this.envTexture;

    // Telephoto sports broadcast lens (34 deg FOV) for lifelike human proportions
    this.camera = new THREE.PerspectiveCamera(34, width / height, 0.1, 140);
    this.camera.position.copy(this.camPos);
    this.camera.lookAt(this.camLook);

    this.setupLighting();
    this.buildStadiumPitch();
    this.buildLifelikePlayer();
    this.buildSoccerBall();
    this.buildConesAndGuides();

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    this.resizeObserver = new ResizeObserver(() => this.handleResize());
    this.resizeObserver.observe(container);
  }

  private track<T extends { dispose: () => void }>(item: T): T {
    this.disposables.push(item);
    return item;
  }

  private setupLighting() {
    const hemi = new THREE.HemisphereLight(0xd8ecff, 0x2c5c28, 0.95);
    hemi.position.set(0, 20, 0);
    this.scene.add(hemi);

    // Key sun light from front-right to model human facial & muscle planes cleanly
    const sun = new THREE.DirectionalLight(0xfff4de, 2.35);
    sun.position.set(-5.5, 9.5, 6.5);
    sun.castShadow = true;
    sun.shadow.mapSize.set(1024, 1024);
    sun.shadow.camera.near = 1;
    sun.shadow.camera.far = 32;
    const d = 8.5;
    sun.shadow.camera.left = -d;
    sun.shadow.camera.right = d;
    sun.shadow.camera.top = d;
    sun.shadow.camera.bottom = -d;
    sun.shadow.bias = -0.0004;
    sun.shadow.normalBias = 0.02;
    this.scene.add(sun);

    // Cool stadium sky rim light from behind-left to separate silhouette cleanly
    const rim = new THREE.DirectionalLight(0xbae6fd, 0.9);
    rim.position.set(6, 4.5, -6);
    this.scene.add(rim);
  }

  private buildStadiumPitch() {
    const maxAniso = this.renderer.capabilities.getMaxAnisotropy();
    const grassTex = this.track(createGrassTexture(maxAniso));

    const fieldMesh = new THREE.Mesh(
      this.track(new THREE.PlaneGeometry(64, 64)),
      this.track(new THREE.MeshStandardMaterial({ map: grassTex, roughness: 0.92 }))
    );
    fieldMesh.rotation.x = -Math.PI / 2;
    fieldMesh.receiveShadow = true;
    this.scene.add(fieldMesh);

    const lineMat = this.track(
      new THREE.MeshStandardMaterial({
        color: 0xf8fafc,
        roughness: 0.85,
        polygonOffset: true,
        polygonOffsetFactor: -1,
        polygonOffsetUnits: -1
      })
    );

    const addLine = (w: number, l: number, x: number, z: number) => {
      const m = new THREE.Mesh(this.track(new THREE.PlaneGeometry(w, l)), lineMat);
      m.rotation.x = -Math.PI / 2;
      m.position.set(x, 0.015, z);
      m.receiveShadow = true;
      this.scene.add(m);
    };

    addLine(22, 0.11, 0, -2.5);
    addLine(10, 0.11, 0, 7.0);
    addLine(0.11, 5.5, -5.0, 9.75);
    addLine(0.11, 5.5, 5.0, 9.75);
    addLine(22, 0.11, 0, 12.5);
    addLine(0.11, 20, -11, 2.5);
    addLine(0.11, 20, 11, 2.5);

    const centerRing = new THREE.Mesh(
      this.track(new THREE.RingGeometry(2.3, 2.41, 48)),
      lineMat
    );
    centerRing.rotation.x = -Math.PI / 2;
    centerRing.position.set(0, 0.015, -2.5);
    this.scene.add(centerRing);

    // Goalpost at z = 12.5
    const goalGroup = new THREE.Group();
    goalGroup.position.set(0, 0, 12.5);
    const postMat = this.track(
      new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.28, metalness: 0.4 })
    );
    const goalW = 5.4;
    const goalH = 2.15;
    const postGeo = this.track(new THREE.CylinderGeometry(0.06, 0.06, goalH, 14));
    const lPost = new THREE.Mesh(postGeo, postMat);
    lPost.position.set(-goalW / 2, goalH / 2, 0);
    const rPost = new THREE.Mesh(postGeo, postMat);
    rPost.position.set(goalW / 2, goalH / 2, 0);
    const bar = new THREE.Mesh(
      this.track(new THREE.CylinderGeometry(0.06, 0.06, goalW + 0.12, 14)),
      postMat
    );
    bar.rotation.z = Math.PI / 2;
    bar.position.set(0, goalH, 0);
    const net = new THREE.Mesh(
      this.track(new THREE.PlaneGeometry(goalW, goalH, 16, 7)),
      this.track(
        new THREE.MeshStandardMaterial({
          color: 0xe2e8f0,
          wireframe: true,
          transparent: true,
          opacity: 0.45
        })
      )
    );
    net.position.set(0, goalH / 2, 1.35);
    goalGroup.add(lPost, rPost, bar, net);
    this.scene.add(goalGroup);

    // Stadium perimeter boards & background stands/trees around pitch
    const boardMat = this.track(
      new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.65 })
    );
    const trimMat = this.track(
      new THREE.MeshStandardMaterial({ color: 0x059669, roughness: 0.55 })
    );
    [
      [13.5, 0, 2.5, 0.25, 28],
      [0, 0, -10.5, 28, 0.25],
      [0, 0, 16.0, 28, 0.25]
    ].forEach(([bx, , bz, bw, bl]) => {
      const b = new THREE.Mesh(this.track(new THREE.BoxGeometry(bw, 0.85, bl)), boardMat);
      b.position.set(bx, 0.425, bz);
      const t = new THREE.Mesh(
        this.track(new THREE.BoxGeometry(bw + 0.02, 0.14, bl + 0.02)),
        trimMat
      );
      t.position.set(bx, 0.78, bz);
      this.scene.add(b, t);
    });

    // Stadium bleachers silhouette on right/back horizon
    const standMat = this.track(
      new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.85 })
    );
    const sideStand = new THREE.Mesh(
      this.track(new THREE.BoxGeometry(4.5, 3.6, 30)),
      standMat
    );
    sideStand.position.set(17.5, 1.8, 2.5);
    const backStand = new THREE.Mesh(
      this.track(new THREE.BoxGeometry(30, 3.4, 4.2)),
      standMat
    );
    backStand.position.set(0, 1.7, -14.2);
    this.scene.add(sideStand, backStand);

    // Pitch-side foliage trees
    const trunkGeo = this.track(new THREE.CylinderGeometry(0.22, 0.3, 2.2, 8));
    const trunkMat = this.track(new THREE.MeshStandardMaterial({ color: 0x5c4033, roughness: 0.9 }));
    const crownGeo = this.track(new THREE.DodecahedronGeometry(1.45, 1));
    const crownMat = this.track(new THREE.MeshStandardMaterial({ color: 0x246b38, roughness: 0.85 }));

    const treeCoords: Array<[number, number]> = [];
    for (let i = -4; i <= 4; i++) {
      treeCoords.push([15.4, i * 4.4]);
      treeCoords.push([i * 4.5, -12.4]);
    }
    const trunks = new THREE.InstancedMesh(trunkGeo, trunkMat, treeCoords.length);
    const crowns = new THREE.InstancedMesh(crownGeo, crownMat, treeCoords.length);
    const tint = new THREE.Color();
    treeCoords.forEach(([tx, tz], idx) => {
      const s = 0.9 + (idx % 4) * 0.07;
      _dummy.position.set(tx, 1.1 * s, tz);
      _dummy.scale.set(s, s, s);
      _dummy.rotation.set(0, 0, 0);
      _dummy.updateMatrix();
      trunks.setMatrixAt(idx, _dummy.matrix);

      _dummy.position.set(tx, 2.8 * s, tz);
      _dummy.rotation.y = idx * 0.65;
      _dummy.updateMatrix();
      crowns.setMatrixAt(idx, _dummy.matrix);

      tint.setHSL(0.36 + (idx % 3) * 0.015, 0.48, 0.26 + (idx % 3) * 0.025);
      crowns.setColorAt(idx, tint);
    });
    trunks.computeBoundingSphere();
    crowns.computeBoundingSphere();
    this.scene.add(trunks, crowns);
  }

  private buildLifelikePlayer() {
    const maxAniso = this.renderer.capabilities.getMaxAnisotropy();
    const skinTex = this.track(createSkinTexture(maxAniso));
    const hairTex = this.track(createHairTexture(maxAniso));
    const jerseyTex = createJerseyTextures(maxAniso);
    this.track(jerseyTex.map);
    this.track(jerseyTex.bumpMap);

    // Physical materials with realistic fabric & skin light response
    const skinMat = this.track(
      new THREE.MeshPhysicalMaterial({
        map: skinTex,
        roughness: 0.54,
        metalness: 0.0,
        sheen: 0.25,
        sheenRoughness: 0.72,
        sheenColor: new THREE.Color(0xffe0cc)
      })
    );
    const lipMat = this.track(
      new THREE.MeshStandardMaterial({ color: 0xa66253, roughness: 0.45 })
    );
    const hairMat = this.track(
      new THREE.MeshStandardMaterial({ map: hairTex, roughness: 0.85, metalness: 0.02 })
    );
    const scleraMat = this.track(
      new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.2 })
    );
    const irisMat = this.track(
      new THREE.MeshStandardMaterial({ color: 0x2b1d14, roughness: 0.14 })
    );
    const pupilMat = this.track(
      new THREE.MeshStandardMaterial({ color: 0x09090b, roughness: 0.1 })
    );
    const catchlightMat = this.track(
      new THREE.MeshBasicMaterial({ color: 0xffffff })
    );
    const jerseyMat = this.track(
      new THREE.MeshPhysicalMaterial({
        map: jerseyTex.map,
        bumpMap: jerseyTex.bumpMap,
        bumpScale: 0.0025,
        roughness: 0.82,
        sheen: 0.3,
        sheenRoughness: 0.75,
        sheenColor: new THREE.Color(0x6ee7b7)
      })
    );
    const jerseyTrimMat = this.track(
      new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.72 })
    );
    const shortsMat = this.track(
      new THREE.MeshPhysicalMaterial({
        color: 0x0f172a,
        roughness: 0.78,
        sheen: 0.22,
        sheenRoughness: 0.75,
        sheenColor: new THREE.Color(0x64748b)
      })
    );
    const sockMat = this.track(
      new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.85 })
    );
    const sockAccentMat = this.track(
      new THREE.MeshStandardMaterial({ color: 0x059669, roughness: 0.78 })
    );
    const bootUpperMat = this.track(
      new THREE.MeshPhysicalMaterial({
        color: 0x111827,
        roughness: 0.26,
        metalness: 0.14,
        clearcoat: 0.3,
        clearcoatRoughness: 0.35
      })
    );
    const bootAccentMat = this.track(
      new THREE.MeshStandardMaterial({ color: 0x10b981, roughness: 0.3, metalness: 0.18 })
    );
    const bootSoleMat = this.track(
      new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.5, metalness: 0.12 })
    );
    const studMat = this.track(
      new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.35, metalness: 0.55 })
    );
    const contactGlowMat = this.track(
      new THREE.MeshStandardMaterial({
        color: 0xf59e0b,
        emissive: 0xd97706,
        emissiveIntensity: 0.85,
        roughness: 0.25,
        transparent: true,
        opacity: 0.82
      })
    );

    // Ground contact shadow
    const shadowTex = this.track(createContactShadowTexture());
    this.playerShadow = new THREE.Mesh(
      this.track(new THREE.PlaneGeometry(1.15, 1.15)),
      this.track(
        new THREE.MeshBasicMaterial({
          map: shadowTex,
          transparent: true,
          depthWrite: false,
          opacity: 0.5
        })
      )
    );
    this.playerShadow.rotation.x = -Math.PI / 2;
    this.playerShadow.position.y = 0.02;
    this.scene.add(this.playerShadow);

    // 1. Sculpted Pelvis & Waistband
    this.pelvis.position.set(0, 0.92, 0);
    this.playerRoot.add(this.pelvis);

    const pelvisGeo = this.track(
      new THREE.LatheGeometry(
        [
          new THREE.Vector2(0.01, -0.07),
          new THREE.Vector2(0.148, -0.05),
          new THREE.Vector2(0.156, 0.02),
          new THREE.Vector2(0.132, 0.095),
          new THREE.Vector2(0.01, 0.095)
        ],
        28
      )
    );
    const pelvisMesh = new THREE.Mesh(pelvisGeo, shortsMat);
    pelvisMesh.scale.set(1.06, 1.0, 0.72);
    pelvisMesh.castShadow = true;
    this.pelvis.add(pelvisMesh);

    // 2. Sculpted Athletic Torso (ribcage, lats, shoulder slope)
    this.torso.position.set(0, 0.08, 0);
    this.pelvis.add(this.torso);

    const torsoGeo = this.track(
      new THREE.LatheGeometry(
        [
          new THREE.Vector2(0.131, 0.0),
          new THREE.Vector2(0.134, 0.085),
          new THREE.Vector2(0.148, 0.19),
          new THREE.Vector2(0.168, 0.31),
          new THREE.Vector2(0.162, 0.39),
          new THREE.Vector2(0.125, 0.435),
          new THREE.Vector2(0.068, 0.46),
          new THREE.Vector2(0.0, 0.46)
        ],
        32
      )
    );
    this.chestMeshRef = new THREE.Mesh(torsoGeo, jerseyMat);
    this.chestMeshRef.scale.set(1.16, 1.0, 0.7);
    this.chestMeshRef.castShadow = true;
    this.torso.add(this.chestMeshRef);

    // Trapezius / collar slope
    const collarRing = new THREE.Mesh(
      this.track(new THREE.TorusGeometry(0.066, 0.013, 12, 26)),
      jerseyTrimMat
    );
    collarRing.rotation.x = Math.PI / 2 + 0.08;
    collarRing.position.set(0, 0.456, 0.012);
    this.torso.add(collarRing);

    // 3. Sculpted Human Head & Detailed Facial Anatomy
    this.headGroup.position.set(0, 0.462, 0.005);
    this.torso.add(this.headGroup);

    const neckGeo = this.track(
      new THREE.LatheGeometry(
        [
          new THREE.Vector2(0.068, 0.0),
          new THREE.Vector2(0.054, 0.035),
          new THREE.Vector2(0.05, 0.068),
          new THREE.Vector2(0.053, 0.095)
        ],
        20
      )
    );
    const neckMesh = new THREE.Mesh(neckGeo, skinMat);
    neckMesh.castShadow = true;

    const cranium = new THREE.Mesh(
      this.track(new THREE.SphereGeometry(0.102, 28, 22)),
      skinMat
    );
    cranium.scale.set(0.89, 1.05, 0.99);
    cranium.position.set(0, 0.172, -0.006);
    cranium.castShadow = true;

    const cheekbones = new THREE.Mesh(
      this.track(new THREE.SphereGeometry(0.084, 22, 16)),
      skinMat
    );
    cheekbones.scale.set(0.95, 0.72, 0.94);
    cheekbones.position.set(0, 0.148, 0.022);

    const jaw = new THREE.Mesh(
      this.track(new THREE.SphereGeometry(0.068, 20, 16)),
      skinMat
    );
    jaw.scale.set(0.84, 0.88, 0.96);
    jaw.position.set(0, 0.118, 0.028);

    // Sculpted Nose & Nasal Bridge
    const noseBridge = new THREE.Mesh(
      this.track(new THREE.CapsuleGeometry(0.01, 0.026, 6, 10)),
      skinMat
    );
    noseBridge.position.set(0, 0.158, 0.101);
    noseBridge.rotation.x = -0.24;

    const noseTip = new THREE.Mesh(
      this.track(new THREE.SphereGeometry(0.012, 10, 10)),
      skinMat
    );
    noseTip.scale.set(1.05, 0.82, 0.95);
    noseTip.position.set(0, 0.145, 0.108);

    // Natural Lips
    const upperLip = new THREE.Mesh(
      this.track(new THREE.CapsuleGeometry(0.0055, 0.026, 6, 8)),
      lipMat
    );
    upperLip.rotation.z = Math.PI / 2;
    upperLip.position.set(0, 0.123, 0.095);

    const lowerLip = new THREE.Mesh(
      this.track(new THREE.CapsuleGeometry(0.006, 0.022, 6, 8)),
      lipMat
    );
    lowerLip.rotation.z = Math.PI / 2;
    lowerLip.position.set(0, 0.116, 0.093);

    // Ears
    [-1, 1].forEach((side) => {
      const ear = new THREE.Mesh(
        this.track(new THREE.SphereGeometry(0.021, 12, 12)),
        skinMat
      );
      ear.scale.set(0.42, 1.05, 0.72);
      ear.position.set(side * 0.091, 0.16, -0.006);
      ear.rotation.y = side * 0.18;
      this.headGroup.add(ear);
    });

    // Lifelike Eyes (sclera, iris, pupil, specular catchlight, brow)
    [-1, 1].forEach((side) => {
      const sclera = new THREE.Mesh(
        this.track(new THREE.SphereGeometry(0.0115, 12, 10)),
        scleraMat
      );
      sclera.scale.set(1.18, 0.72, 0.65);
      sclera.position.set(side * 0.034, 0.174, 0.087);

      const iris = new THREE.Mesh(
        this.track(new THREE.SphereGeometry(0.0064, 10, 10)),
        irisMat
      );
      iris.scale.set(1.0, 1.0, 0.6);
      iris.position.set(side * 0.034, 0.174, 0.092);

      const pupil = new THREE.Mesh(
        this.track(new THREE.SphereGeometry(0.0034, 8, 8)),
        pupilMat
      );
      pupil.position.set(side * 0.034, 0.174, 0.0945);

      const catchlight = new THREE.Mesh(
        this.track(new THREE.SphereGeometry(0.0014, 6, 6)),
        catchlightMat
      );
      catchlight.position.set(side * 0.034 - 0.002, 0.176, 0.0955);

      const eyebrow = new THREE.Mesh(
        this.track(new THREE.CapsuleGeometry(0.0032, 0.026, 4, 8)),
        hairMat
      );
      eyebrow.rotation.z = Math.PI / 2 + side * -0.08;
      eyebrow.position.set(side * 0.034, 0.19, 0.09);

      this.headGroup.add(sclera, iris, pupil, catchlight, eyebrow);
    });

    // Sculpted Athletic Layered Hair
    const hairCap = new THREE.Mesh(
      this.track(new THREE.SphereGeometry(0.107, 26, 18, 0, Math.PI * 2, 0, Math.PI * 0.58)),
      hairMat
    );
    hairCap.scale.set(0.91, 1.04, 1.01);
    hairCap.position.set(0, 0.181, -0.013);
    hairCap.rotation.x = -0.25;
    hairCap.castShadow = true;

    const hairTop = new THREE.Mesh(
      this.track(new THREE.CapsuleGeometry(0.042, 0.075, 6, 12)),
      hairMat
    );
    hairTop.rotation.z = Math.PI / 2;
    hairTop.scale.set(0.88, 1.0, 0.85);
    hairTop.position.set(0, 0.244, 0.045);

    const hairBack = new THREE.Mesh(
      this.track(new THREE.SphereGeometry(0.072, 16, 12)),
      hairMat
    );
    hairBack.scale.set(1.05, 0.85, 0.6);
    hairBack.position.set(0, 0.145, -0.075);

    this.headGroup.add(
      neckMesh,
      cranium,
      cheekbones,
      jaw,
      noseBridge,
      noseTip,
      upperLip,
      lowerLip,
      hairCap,
      hairTop,
      hairBack
    );

    // 4. Muscular Arms & Articulated Hands
    const upperArmGeo = this.track(
      new THREE.LatheGeometry(
        [
          new THREE.Vector2(0.035, -0.26),
          new THREE.Vector2(0.043, -0.15),
          new THREE.Vector2(0.049, -0.05),
          new THREE.Vector2(0.047, 0.0)
        ],
        20
      )
    );
    const forearmGeo = this.track(
      new THREE.LatheGeometry(
        [
          new THREE.Vector2(0.024, -0.235),
          new THREE.Vector2(0.031, -0.12),
          new THREE.Vector2(0.038, -0.035),
          new THREE.Vector2(0.035, 0.0)
        ],
        20
      )
    );
    const sleeveGeo = this.track(
      new THREE.LatheGeometry(
        [
          new THREE.Vector2(0.054, -0.125),
          new THREE.Vector2(0.058, -0.04),
          new THREE.Vector2(0.052, 0.015),
          new THREE.Vector2(0.0, 0.02)
        ],
        20
      )
    );

    const buildArm = (
      sideSign: number,
      shoulderPivot: THREE.Group,
      elbowPivot: THREE.Group
    ) => {
      shoulderPivot.position.set(sideSign * 0.212, 0.392, 0);
      this.torso.add(shoulderPivot);

      const deltoid = new THREE.Mesh(
        this.track(new THREE.SphereGeometry(0.054, 16, 14)),
        jerseyMat
      );
      deltoid.castShadow = true;
      const sleeve = new THREE.Mesh(sleeveGeo, jerseyMat);
      sleeve.castShadow = true;
      const sleeveCuff = new THREE.Mesh(
        this.track(new THREE.CylinderGeometry(0.0545, 0.055, 0.018, 18)),
        jerseyTrimMat
      );
      sleeveCuff.position.set(0, -0.118, 0);
      const upperArm = new THREE.Mesh(upperArmGeo, skinMat);
      upperArm.scale.set(0.94, 1.0, 1.06);
      upperArm.castShadow = true;
      shoulderPivot.add(deltoid, sleeve, sleeveCuff, upperArm);

      elbowPivot.position.set(0, -0.262, 0);
      shoulderPivot.add(elbowPivot);

      const elbowCap = new THREE.Mesh(
        this.track(new THREE.SphereGeometry(0.0345, 14, 12)),
        skinMat
      );
      const forearm = new THREE.Mesh(forearmGeo, skinMat);
      forearm.scale.set(0.92, 1.0, 1.05);
      forearm.castShadow = true;

      // Articulated realistic hand (palm + 4 staggered fingers + opposable thumb)
      const handGroup = new THREE.Group();
      handGroup.position.set(0, -0.242, 0);
      const palm = new THREE.Mesh(
        this.track(new THREE.CapsuleGeometry(0.021, 0.038, 6, 12)),
        skinMat
      );
      palm.scale.set(0.52, 1.0, 1.05);
      palm.castShadow = true;

      const fingerLengths = [0.036, 0.042, 0.039, 0.031];
      const fingerZs = [0.018, 0.006, -0.006, -0.018];
      fingerLengths.forEach((fLen, fi) => {
        const finger = new THREE.Mesh(
          this.track(new THREE.CapsuleGeometry(0.0052, fLen, 4, 8)),
          skinMat
        );
        finger.position.set(-sideSign * 0.005, -0.036 - fLen * 0.35, fingerZs[fi]);
        finger.rotation.z = sideSign * 0.16;
        finger.rotation.x = 0.12;
        handGroup.add(finger);
      });

      const thumb = new THREE.Mesh(
        this.track(new THREE.CapsuleGeometry(0.0065, 0.024, 4, 8)),
        skinMat
      );
      thumb.position.set(-sideSign * 0.011, -0.012, 0.026);
      thumb.rotation.x = 0.52;
      handGroup.add(palm, thumb);

      elbowPivot.add(elbowCap, forearm, handGroup);
    };

    buildArm(1, this.leftShoulder, this.leftElbow);
    buildArm(-1, this.rightShoulder, this.rightElbow);

    // 5. Anatomical Legs & Detailed Cleats
    const shortsLegGeo = this.track(
      new THREE.LatheGeometry(
        [
          new THREE.Vector2(0.088, -0.21),
          new THREE.Vector2(0.094, -0.1),
          new THREE.Vector2(0.097, 0.0),
          new THREE.Vector2(0.0, 0.02)
        ],
        24
      )
    );
    const thighGeo = this.track(
      new THREE.LatheGeometry(
        [
          new THREE.Vector2(0.054, -0.425),
          new THREE.Vector2(0.068, -0.28),
          new THREE.Vector2(0.081, -0.14),
          new THREE.Vector2(0.084, 0.0)
        ],
        24
      )
    );
    const calfGeo = this.track(
      new THREE.LatheGeometry(
        [
          new THREE.Vector2(0.036, -0.405),
          new THREE.Vector2(0.044, -0.28),
          new THREE.Vector2(0.062, -0.135),
          new THREE.Vector2(0.055, -0.04),
          new THREE.Vector2(0.052, 0.0)
        ],
        24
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
      thigh.scale.set(0.95, 1.0, 1.08);
      thigh.castShadow = true;
      hipPivot.add(shortLeg, thigh);

      if (isRight) {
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
        this.track(new THREE.SphereGeometry(0.0535, 16, 14)),
        skinMat
      );
      const sockCalf = new THREE.Mesh(calfGeo, sockMat);
      sockCalf.scale.set(0.94, 1.0, 1.08);
      sockCalf.castShadow = true;

      const sockTopBand = new THREE.Mesh(
        this.track(new THREE.CylinderGeometry(0.054, 0.055, 0.042, 20)),
        sockAccentMat
      );
      sockTopBand.position.set(0, -0.04, 0);

      kneePivot.add(kneeCap, sockCalf, sockTopBand);

      anklePivot.position.set(0, -0.405, 0);
      kneePivot.add(anklePivot);

      // Anatomical Soccer Cleat
      const bootGroup = new THREE.Group();
      const heelCup = new THREE.Mesh(
        this.track(new THREE.SphereGeometry(0.046, 16, 12)),
        bootUpperMat
      );
      heelCup.scale.set(0.96, 1.08, 1.12);
      heelCup.position.set(0, -0.025, -0.015);
      heelCup.castShadow = true;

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
          22
        )
      );
      const vamp = new THREE.Mesh(vampGeo, bootUpperMat);
      vamp.rotation.x = Math.PI / 2;
      vamp.scale.set(1.0, 1.0, 0.68);
      vamp.position.set(0, -0.042, -0.022);
      vamp.castShadow = true;

      const collar = new THREE.Mesh(
        this.track(new THREE.CylinderGeometry(0.044, 0.048, 0.045, 16)),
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

      if (isRight) {
        const insidePatch = new THREE.Mesh(
          this.track(new THREE.CapsuleGeometry(0.021, 0.09, 6, 10)),
          contactGlowMat
        );
        insidePatch.rotation.x = Math.PI / 2;
        insidePatch.scale.set(0.32, 1.0, 1.05);
        insidePatch.position.set(0.049, -0.038, 0.08);
        insidePatch.visible = false;

        const outsidePatch = new THREE.Mesh(
          this.track(new THREE.CapsuleGeometry(0.021, 0.09, 6, 10)),
          contactGlowMat
        );
        outsidePatch.rotation.x = Math.PI / 2;
        outsidePatch.scale.set(0.32, 1.0, 1.05);
        outsidePatch.position.set(-0.049, -0.038, 0.08);
        outsidePatch.visible = false;

        const instepPatch = new THREE.Mesh(
          this.track(new THREE.CapsuleGeometry(0.026, 0.072, 6, 12)),
          contactGlowMat
        );
        instepPatch.rotation.x = Math.PI / 2 + 0.25;
        instepPatch.scale.set(1.3, 1.0, 0.3);
        instepPatch.position.set(0, -0.008, 0.095);
        instepPatch.visible = false;

        const solePatch = new THREE.Mesh(
          this.track(new THREE.CapsuleGeometry(0.032, 0.088, 6, 12)),
          contactGlowMat
        );
        solePatch.rotation.x = Math.PI / 2;
        solePatch.scale.set(1.18, 1.0, 0.2);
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

    this.ballMesh = new THREE.Mesh(
      this.track(new THREE.SphereGeometry(radius, 48, 36)),
      this.track(
        new THREE.MeshStandardMaterial({
          map,
          bumpMap,
          bumpScale: 0.006,
          roughness: 0.35,
          metalness: 0.06
        })
      )
    );
    this.ballMesh.castShadow = true;
    this.ballMesh.receiveShadow = true;
    this.ballMesh.position.set(0, radius, 0.35);
    this.scene.add(this.ballMesh);

    const shadowTex = this.track(createContactShadowTexture());
    this.ballShadow = new THREE.Mesh(
      this.track(new THREE.PlaneGeometry(0.54, 0.54)),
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

  private buildConesAndGuides() {
    const coneMat = this.track(
      new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.42 })
    );
    const coneBaseMat = this.track(
      new THREE.MeshStandardMaterial({ color: 0xea580c, roughness: 0.55 })
    );
    const coneBodyGeo = this.track(new THREE.ConeGeometry(0.11, 0.32, 16));
    const coneBaseGeo = this.track(new THREE.BoxGeometry(0.26, 0.03, 0.26));

    [
      [0.35, 1.35],
      [-0.38, 2.55],
      [0.35, 3.75],
      [-0.32, 4.95]
    ].forEach(([cx, cz]) => {
      const g = new THREE.Group();
      const base = new THREE.Mesh(coneBaseGeo, coneBaseMat);
      base.position.y = 0.015;
      base.castShadow = true;
      const body = new THREE.Mesh(coneBodyGeo, coneMat);
      body.position.y = 0.175;
      body.castShadow = true;
      g.add(base, body);
      g.position.set(cx, 0, cz);
      this.conesGroup.add(g);
    });
    this.conesGroup.visible = false;
    this.scene.add(this.conesGroup);

    // Impact ring on pitch
    this.impactRingMesh = new THREE.Mesh(
      this.track(new THREE.RingGeometry(0.14, 0.19, 32)),
      this.track(
        new THREE.MeshBasicMaterial({
          color: 0xf59e0b,
          side: THREE.DoubleSide,
          transparent: true,
          opacity: 0,
          depthWrite: false
        })
      )
    );
    this.impactRingMesh.rotation.x = -Math.PI / 2;
    this.scene.add(this.impactRingMesh);

    // Ball-surface tangent contact point & force vector
    this.contactPointSphere = new THREE.Mesh(
      this.track(new THREE.SphereGeometry(0.025, 14, 12)),
      this.track(new THREE.MeshBasicMaterial({ color: 0xf59e0b }))
    );
    this.contactNormalRing = new THREE.Mesh(
      this.track(new THREE.RingGeometry(0.036, 0.05, 22)),
      this.track(
        new THREE.MeshBasicMaterial({
          color: 0xfef08a,
          side: THREE.DoubleSide,
          transparent: true,
          opacity: 0.9
        })
      )
    );
    const fShaft = new THREE.Mesh(
      this.track(new THREE.CylinderGeometry(0.01, 0.01, 0.3, 10)),
      this.track(new THREE.MeshBasicMaterial({ color: 0xef4444 }))
    );
    fShaft.rotation.x = Math.PI / 2;
    fShaft.position.z = 0.15;
    const fHead = new THREE.Mesh(
      this.track(new THREE.ConeGeometry(0.028, 0.075, 12)),
      this.track(new THREE.MeshBasicMaterial({ color: 0xef4444 }))
    );
    fHead.rotation.x = Math.PI / 2;
    fHead.position.z = 0.32;
    this.contactForceArrow.add(fShaft, fHead);
    this.contactMarkerGroup.add(
      this.contactPointSphere,
      this.contactNormalRing,
      this.contactForceArrow
    );
    this.contactMarkerGroup.visible = false;
    this.scene.add(this.contactMarkerGroup);

    // Turf grass fleck particles
    this.turfParticles = new THREE.InstancedMesh(
      this.track(new THREE.BoxGeometry(0.013, 0.02, 0.008)),
      this.track(new THREE.MeshStandardMaterial({ color: 0x4ade80, roughness: 0.85 })),
      12
    );
    this.turfParticles.frustumCulled = false;
    this.turfParticles.visible = false;
    this.scene.add(this.turfParticles);
  }

  public setTechnique(id: TechniqueId) {
    this.techniqueId = id;
    this.conesGroup.visible = id.startsWith('dribble');

    (Object.keys(this.zoneMeshes) as ContactZoneType[]).forEach((k) => {
      const m = this.zoneMeshes[k];
      if (m) m.visible = false;
    });
    if (id.endsWith('inside') && this.zoneMeshes.inside) this.zoneMeshes.inside.visible = true;
    else if (id.endsWith('instep') && this.zoneMeshes.instep) this.zoneMeshes.instep.visible = true;
    else if (id.endsWith('outside') && this.zoneMeshes.outside) this.zoneMeshes.outside.visible = true;
    else if (id === 'trap_sole' && this.zoneMeshes.sole) this.zoneMeshes.sole.visible = true;
    else if (id === 'trap_thigh' && this.zoneMeshes.thigh) this.zoneMeshes.thigh.visible = true;
  }

  private resetPose() {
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

  public updateAndRender(t: number) {
    if (this.disposed) return;
    this.resetPose();
    const id = this.techniqueId;
    const radius = 0.115;

    // Natural subtle breathing ribcage rise
    const breath = 1 + Math.sin(t * Math.PI * 2) * 0.012;
    this.chestMeshRef.scale.set(1.16, 1.0, 0.7 * breath);

    let ballX = 0;
    let ballY = radius;
    let ballZ = 0.35;
    let impactStrength = 0;
    let ballSquash = 0;

    let showContactDetail = false;
    let contactLocalX = 0;
    let contactLocalY = 0;
    let contactLocalZ = -radius;
    let forceYaw = 0;
    let forcePitch = 0;
    let burstAge = -1;

    if (id.startsWith('kick')) {
      const playerZ = evalKeys(t, [
        [0, -0.85],
        [0.34, 0.0],
        [1, 0.18]
      ]);
      this.playerRoot.position.set(0, 0, playerZ);

      this.leftHip.rotation.x = evalKeys(t, [
        [0, 0.18],
        [0.18, -0.42],
        [0.34, -0.22],
        [0.58, -0.18],
        [1, 0.08]
      ]);
      this.leftKnee.rotation.x = evalKeys(t, [
        [0, 0.15],
        [0.34, 0.26],
        [0.6, 0.2],
        [1, 0.1]
      ]);
      this.leftHip.rotation.z = evalKeys(t, [
        [0, 0.04],
        [0.34, id === 'kick_outside' ? 0.13 : 0.08],
        [1, 0.05]
      ]);
      // Keep plant boot flat on turf
      this.leftAnkle.rotation.x = -(this.leftHip.rotation.x + this.leftKnee.rotation.x) * 0.72;

      if (id === 'kick_inside') {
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
          [0.38, 0.88],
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
        this.pelvis.rotation.y = evalKeys(t, [[0, 0], [0.54, 0.12], [1, 0]]);
        this.torso.rotation.x = evalKeys(t, [[0, 0.1], [0.54, 0.16], [1, 0.08]]);
        this.torso.rotation.y = -this.pelvis.rotation.y * 0.6;
        this.headGroup.rotation.x = evalKeys(t, [[0, 0.22], [0.55, 0.28], [0.85, 0.05], [1, 0]]);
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
        }
        if (t >= 0.54) {
          const u = (t - 0.54) / 0.46;
          ballZ = 0.35 + u * 6.5;
          impactStrength = Math.max(0, 1 - u * 4.5);
          ballSquash = Math.max(0, 1 - u * 12) * 0.09;
          if (u < 0.45) burstAge = u / 0.45;
        }
      } else if (id === 'kick_instep') {
        this.playerRoot.rotation.y = evalKeys(t, [[0, 0.24], [0.35, 0.12], [0.65, 0.02], [1, 0]]);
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
        this.rightAnkle.rotation.x = evalKeys(t, [[0, 0.2], [0.4, 0.65], [0.58, 0.74], [1, 0.25]]);
        this.torso.rotation.x = evalKeys(t, [[0, 0.12], [0.4, 0.24], [0.58, 0.28], [1, 0.12]]);
        this.torso.rotation.z = evalKeys(t, [[0, 0.05], [0.54, 0.16], [1, 0.04]]);
        this.headGroup.rotation.x = evalKeys(t, [[0, 0.18], [0.54, 0.25], [1, 0.06]]);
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
          contactLocalY = -0.028;
          contactLocalZ = -radius * 0.94;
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
        this.rightHip.rotation.x = evalKeys(t, [
          [0, -0.1],
          [0.36, 0.64],
          [0.54, -0.3],
          [0.78, -0.74],
          [1, -0.24]
        ]);
        this.rightKnee.rotation.x = evalKeys(t, [[0, 0.2], [0.38, 0.94], [0.54, 0.28], [1, 0.2]]);
        this.rightHip.rotation.y = evalKeys(t, [
          [0, 0.1],
          [0.38, 0.55],
          [0.54, 0.68],
          [0.85, 0.4],
          [1, 0.1]
        ]);
        this.rightAnkle.rotation.x = 0.44;
        this.rightAnkle.rotation.z = -0.34;
        this.rightHip.rotation.z = evalKeys(t, [[0, 0], [0.4, -0.14], [0.54, 0.04], [0.78, 0.36], [1, 0.1]]);
        this.torso.rotation.z = evalKeys(t, [[0, 0], [0.54, 0.18], [1, 0.05]]);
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

      this.pelvis.position.y = 0.9 + Math.abs(Math.cos(activePhase * Math.PI * freq * 2)) * 0.038;
      this.torso.rotation.x = 0.24;
      this.torso.rotation.y = stride * 0.12;
      this.headGroup.rotation.x = evalKeys(t, [[0, 0.15], [0.45, 0.08], [0.7, 0.18], [1, 0.05]]);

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
        contactLocalZ = -radius;
      }
    } else {
      // TRAPPING / STOPPING BALL
      this.leftKnee.rotation.x = 0.22;
      this.leftHip.rotation.x = -0.12;
      this.leftHip.rotation.z = 0.06;
      this.leftAnkle.rotation.x = -0.08;
      this.leftShoulder.rotation.set(0.1, 0, 0.42);
      this.rightShoulder.rotation.set(0.1, 0, -0.42);

      if (id === 'trap_inside') {
        this.torso.rotation.x = 0.14;
        this.headGroup.rotation.x = 0.25;
        this.rightHip.rotation.y = evalKeys(t, [[0, -0.6], [0.25, -1.3], [0.65, -1.25], [1, -0.35]]);
        this.rightHip.rotation.x = evalKeys(t, [[0, -0.1], [0.3, -0.42], [0.5, -0.45], [0.68, -0.08], [1, -0.05]]);
        this.rightKnee.rotation.x = evalKeys(t, [[0, 0.15], [0.35, 0.42], [0.5, 0.45], [0.68, 0.28], [1, 0.15]]);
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
          forceYaw = Math.PI;
        }
      } else if (id === 'trap_sole') {
        this.torso.rotation.x = 0.12;
        this.headGroup.rotation.x = 0.28;
        this.rightHip.rotation.x = evalKeys(t, [[0, -0.15], [0.3, -0.52], [0.5, -0.48], [0.65, -0.36], [1, -0.3]]);
        this.rightKnee.rotation.x = evalKeys(t, [[0, 0.2], [0.3, 0.48], [0.5, 0.4], [0.65, 0.28], [1, 0.22]]);
        this.rightAnkle.rotation.x = evalKeys(t, [[0, -0.1], [0.3, -0.42], [0.5, -0.36], [0.68, -0.15], [1, -0.08]]);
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
          contactLocalY = radius * 0.92;
          contactLocalZ = 0.02;
          forcePitch = Math.PI / 2;
        }
      } else {
        this.torso.rotation.x = evalKeys(t, [[0, 0.05], [0.45, -0.04], [0.65, 0.12], [1, 0.1]]);
        this.headGroup.rotation.x = evalKeys(t, [[0, -0.18], [0.45, 0.15], [1, 0.2]]);
        this.rightHip.rotation.x = evalKeys(t, [[0, -0.25], [0.35, -1.48], [0.5, -1.42], [0.72, -0.55], [1, -0.05]]);
        this.rightKnee.rotation.x = evalKeys(t, [[0, 0.3], [0.35, 1.48], [0.55, 1.2], [1, 0.15]]);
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
          contactLocalY = -radius * 0.95;
          contactLocalZ = 0;
          forcePitch = Math.PI / 2;
        }
      }
    }

    // Apply ball transform & rolling spin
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
    this.ballMesh.scale.set(1 + ballSquash * 0.55, 1 + ballSquash * 0.4, 1 - ballSquash);
    this.prevBallPos.copy(_vec3A);

    // Ground shadows
    this.ballShadow.position.set(ballX, 0.018, ballZ);
    const hScale = Math.max(0.45, 1 - (ballY - radius) * 0.32);
    this.ballShadow.scale.set(hScale, hScale, 1);
    (this.ballShadow.material as THREE.MeshBasicMaterial).opacity = 0.52 * hScale;
    this.playerShadow.position.set(this.playerRoot.position.x, 0.02, this.playerRoot.position.z);

    // Contact detail marker & impact ring
    if (showContactDetail) {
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

    if (impactStrength > 0.02) {
      this.impactRingMesh.visible = true;
      this.impactRingMesh.position.set(ballX, 0.024, ballZ);
      const s = 1 + (1 - impactStrength) * 1.55;
      this.impactRingMesh.scale.set(s, s, 1);
      (this.impactRingMesh.material as THREE.MeshBasicMaterial).opacity = impactStrength * 0.85;
    } else {
      this.impactRingMesh.visible = false;
    }

    if (burstAge >= 0 && burstAge < 1) {
      this.turfParticles.visible = true;
      for (let i = 0; i < 12; i++) {
        const ang = (i / 12) * Math.PI * 2 + 0.3;
        const spread = (0.14 + (i % 3) * 0.06) * burstAge;
        const py = Math.max(0.01, Math.sin(burstAge * Math.PI) * (0.18 + (i % 3) * 0.04));
        _dummy.position.set(Math.cos(ang) * spread, py, 0.35 + Math.sin(ang) * spread + burstAge * 0.25);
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

    // Broadcast Sports Camera Tracking (keeps active RIGHT leg unobstructed in foreground)
    if (id.startsWith('dribble')) {
      const pz = this.playerRoot.position.z;
      const px = this.playerRoot.position.x;
      this.camPos.set(-3.3, 1.24, pz + 2.15);
      this.camLook.set(px * 0.4, 0.78, pz + 0.45);
    } else {
      // Gentle broadcast zoom-in around ball contact moment (t=0.45..0.64)
      const zoomWeight =
        smoothstep(0.32, 0.5, t) * (1 - smoothstep(0.62, 0.82, t));
      const pZ = this.playerRoot.position.z;
      this.camPos.set(
        lerp(-2.85, -2.18, zoomWeight),
        lerp(1.06, 0.78, zoomWeight),
        lerp(2.25, 1.62, zoomWeight)
      );
      this.camLook.set(
        0,
        lerp(0.86, 0.56, zoomWeight),
        lerp(pZ * 0.4 + 0.45, 0.35, zoomWeight)
      );
    }

    this.camera.position.copy(this.camPos);
    this.camera.lookAt(this.camLook);

    this.renderer.render(this.scene, this.camera);
  }

  public afterSoftwareDraw(cb: () => void) {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    if (gl && typeof gl.fenceSync === 'function') {
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (this.disposed) return;
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          this.waitTimerId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          this.waitTimerId = window.setTimeout(cb, 75);
        }
      };
      this.waitTimerId = window.setTimeout(poll, 5);
    } else {
      this.waitTimerId = window.setTimeout(cb, 75);
    }
  }

  private handleResize() {
    if (this.disposed) return;
    const w = Math.max(this.container.clientWidth, 320);
    const h = Math.max(this.container.clientHeight, 180);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  }

  public dispose() {
    this.disposed = true;
    window.clearTimeout(this.waitTimerId);
    this.resizeObserver.disconnect();
    this.envTexture.dispose();
    this.pmremGenerator.dispose();
    this.disposables.forEach((d) => d.dispose());
    this.renderer.dispose();
    if (this.renderer.domElement.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
