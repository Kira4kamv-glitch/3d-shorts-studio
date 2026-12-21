// The whole "Ramen Wall" alley as one flat-shaded Three.js world, posed per frame from the story timeline.
// Characters, props and VFX are ink-outlined canvas cards on the NOINK layer; the set is painted canvas + boxes that
// the InkPass outlines. Post chain (DOF, bloom, grade) lives in Vending.tsx, same stack as the studio template.
import * as THREE from "three";
import { staticFile } from "remotion";
import { NOINK } from "../bridge/ink";
import {
  camAt, shotAt, FPS, DOOR_OPEN0, DOOR_OPEN1, doorAngle, heroJump, type V3,
} from "./story";
import {
  canvas2d, paintSky, paintGround, paintFacade, paintBackWall, paintHeader, paintLeftDoor, paintRightDoor,
  paintMachine, paintSign, paintInterior, paintWindow, heroChar, cookChar, bowlImg,
  lanternImg, type MachineKind, type WindowMode,
} from "./scenes";
import { drawHero, drawCan, drawArmSprite, drawRing, drawCross, drawMark, drawSparkle, drawStarYellow, drawTicket, drawHeart, type HeroExpr, type HeroPose, type CookExpr, type CookPose } from "./art";

const N_INK = NOINK;

// ---------------- asset/font loading ----------------
let assetsPromise: Promise<void> | null = null;
export const loadVendingAssets = () => {
  if (!assetsPromise) {
    assetsPromise = (async () => {
      if (!document.getElementById("vending-fonts")) {
        const st = document.createElement("style");
        st.id = "vending-fonts";
        const b = staticFile("fonts/Baloo2.ttf"), n = staticFile("fonts/Nunito.ttf");
        st.textContent = `@font-face{font-family:"Baloo 2";src:url("${b}") format("truetype");font-weight:400 800;font-display:block}
@font-face{font-family:"Nunito";src:url("${n}") format("truetype");font-weight:200 1000;font-display:block}`;
        document.head.appendChild(st);
      }
      const loads = [
        document.fonts.load('800 64px "Baloo 2"'), document.fonts.load('700 32px "Baloo 2"'), document.fonts.load('600 32px "Baloo 2"'),
        document.fonts.load('900 32px "Nunito"'),
      ];
      await Promise.all(loads);
      await document.fonts.ready;
    })();
  }
  return assetsPromise;
};

// ---------------- small helpers ----------------
const texOf = (c: HTMLCanvasElement) => {
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter;
  return t;
};
const paintTex = (w: number, h: number, draw: (g: CanvasRenderingContext2D, w: number, h: number) => void) => {
  const c = canvas2d(w, h); draw(c.getContext("2d")!, w, h);
  return texOf(c);
};
const flat = (color: string, k = 1) => new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(k) });
const mapped = (map: THREE.Texture, k = 1, extra: THREE.MeshBasicMaterialParameters = {}) => {
  const m = new THREE.MeshBasicMaterial({ map, side: THREE.DoubleSide, ...extra });
  m.color.setScalar(k);
  return m;
};
const noInk = <T extends THREE.Object3D>(o: T) => { o.layers.set(N_INK); return o; };
const addPlane = (parent: THREE.Object3D, w: number, h: number, mat: THREE.Material, x: number, y: number, z: number, rotY = 0, ink = false) => {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
  m.position.set(x, y, z); m.rotation.y = rotY;
  if (!ink) noInk(m);
  parent.add(m);
  return m;
};
const addBox = (parent: THREE.Object3D, w: number, h: number, d: number, mat: THREE.Material, x: number, y: number, z: number, ink = true) => {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  m.position.set(x, y, z);
  if (!ink) noInk(m);
  parent.add(m);
  return m;
};

// ---------------- reusable card actor (hero / cook / props) ----------------
class CardActor {
  cv = canvas2d(720, 1200);
  g = this.cv.getContext("2d")!;
  tex = texOf(this.cv);
  mat = new THREE.MeshBasicMaterial({ map: this.tex, alphaTest: 0.42, side: THREE.DoubleSide });
  mesh: THREE.Mesh;
  key = "";
  k = 1.2;
  constructor(parent: THREE.Object3D, height: number) {
    const w = height * 0.6;
    const geo = new THREE.PlaneGeometry(w, height);
    geo.translate(0, height / 2, 0);
    this.mesh = new THREE.Mesh(geo, this.mat);
    this.mesh.layers.set(N_INK);
    this.mesh.visible = false;
    parent.add(this.mesh);
  }
  set(key: string, draw: (g: CanvasRenderingContext2D) => void, pos: V3, scale = 1, cam: THREE.Camera, flip = false) {
    if (key !== this.key) {
      this.g.setTransform(1, 0, 0, 1, 0, 0);
      this.g.clearRect(0, 0, 720, 1200);
      this.g.setTransform(this.k, 0, 0, this.k, 0, 0);
      draw(this.g);
      this.tex.needsUpdate = true;
      this.key = key;
    }
    this.mesh.visible = true;
    this.mesh.position.set(pos[0], pos[1], pos[2]);
    this.mesh.quaternion.copy(cam.quaternion);
    const sx = flip ? -scale : scale;
    this.mesh.scale.set(sx, scale, scale);
  }
  hide() { this.mesh.visible = false; }
}

/** decal card: canvas texture drawn once, billboarded; `height` is the card height in metres */
class IconCard {
  mesh: THREE.Mesh;
  aspect: number;
  constructor(parent: THREE.Object3D, tex: THREE.Texture, aspect = 1) {
    this.aspect = aspect;
    this.mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: tex, alphaTest: 0.35, side: THREE.DoubleSide, transparent: false }));
    this.mesh.layers.set(N_INK);
    this.mesh.visible = false;
    this.mesh.renderOrder = 2;
    parent.add(this.mesh);
  }
  place(x: number, y: number, z: number, height: number, cam: THREE.Camera, rot = 0, widthMul = 1) {
    this.mesh.visible = true;
    this.mesh.position.set(x, y, z);
    this.mesh.quaternion.copy(cam.quaternion);
    if (rot) this.mesh.rotateZ(rot);
    this.mesh.scale.set(height * this.aspect * widthMul, height, 1);
  }
  hide() { this.mesh.visible = false; }
}

const env = (a: number, b: number, x: number) => Math.max(0, Math.min(1, (x - a) / (b - a)));
const easeOutCubic = (x: number) => 1 - (1 - Math.max(0, Math.min(1, x))) ** 3;
const easeOutBack = (x: number) => { const u = Math.max(0, Math.min(1, x)), c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * (u - 1) ** 3 + c1 * (u - 1) ** 2; };
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;

type DimItem = { mat: THREE.MeshBasicMaterial; base: number; z: number };
type PoolItem = { mat: THREE.MeshBasicMaterial; base: number; z: number; hero?: boolean };
type Emitter = { x: number; y: number; z: number; n: number; rise: number; spread: number; size: number; speed: number };

// =====================================================================================
export class VendingWorld {
  root = new THREE.Group();
  private dims: DimItem[] = [];
  private pools: PoolItem[] = [];
  private bldgs: DimItem[] = [];
  private skyMat!: THREE.MeshBasicMaterial;
  private groundMat!: THREE.MeshBasicMaterial;
  private headerMat!: THREE.MeshBasicMaterial;
  private interiorMat!: THREE.MeshBasicMaterial;
  private interiorGlowMat!: THREE.MeshBasicMaterial;
  private counterMat!: THREE.MeshBasicMaterial;
  private doorL!: THREE.Group; private doorR!: THREE.Group;
  private btnMesh!: THREE.Mesh; private btnMat!: THREE.MeshBasicMaterial;
  private winCanvas = canvas2d(744, 892);
  private winCtx = this.winCanvas.getContext("2d")!;
  private winTex = texOf(this.winCanvas);
  private winKey = "";
  private winMat!: THREE.MeshBasicMaterial;
  private winMesh!: THREE.Mesh;
  private hero: CardActor; private cookStall: CardActor; private armCard: IconCard;
  private canCards: Record<string, IconCard>;
  private ticketCard: IconCard; private ringCard: IconCard; private ringCard2: IconCard; private ringCard3: IconCard;
  private crossCard: IconCard; private qCard: IconCard; private bangCard: IconCard; private heartCard: IconCard; private starCard: IconCard;
  private sparkles: IconCard[] = [];
  private steam: THREE.Sprite[] = [];
  private snow!: THREE.Points; private snowPos!: Float32Array; private snowSeed: number[] = [];
  private lanternStrs: { mesh: THREE.Mesh; mat: THREE.MeshBasicMaterial; z: number }[] = [];
  private interiorBowls: IconCard[] = [];

  constructor() {
    const R = this.root;

    // ---------- sky ----------
    const skyTex = paintTex(1024, 1024, (g, w, h) => paintSky(g, w, h));
    this.skyMat = new THREE.MeshBasicMaterial({ map: skyTex, side: THREE.BackSide, depthWrite: false, fog: false });
    const sky = new THREE.Mesh(new THREE.SphereGeometry(220, 32, 20), this.skyMat);
    sky.layers.set(N_INK); sky.renderOrder = -10;
    this.root.add(sky);

    // ---------- ground ----------
    const groundTex = paintTex(1024, 2048, (g, w, h) => paintGround(g, w, h));
    this.groundMat = mapped(groundTex, 1, { side: THREE.FrontSide });
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(12, 26), this.groundMat);
    ground.rotation.x = -Math.PI / 2; ground.position.set(0, 0, 5);
    R.add(ground);

    // ---------- back building + hero machine frame ----------
    const wallTex = paintTex(1536, 1152, (g, w, h) => paintBackWall(g, w, h));
    const wallMat = mapped(wallTex, 0.92);
    this.dims.push({ mat: wallMat, base: 0.92, z: 0 });
    addPlane(R, 12.4, 9.0, wallMat, 0, 4.5, -0.9);
    addBox(R, 12.4, 9.0, 0.8, flat("#241b4a"), 0, 4.5, -1.3);
    // roof trim
    addBox(R, 12.6, 0.22, 0.9, flat("#3a2a66"), 0, 9.08, -1.29);

    const red = flat("#d8343f", 1.0), redDark = flat("#9c1f2c"), redBright = flat("#e8483f");
    // hero machine outer frame (inked boxes)
    addBox(R, 4.7, 0.22, 0.92, red, 0, 3.56, -0.42);
    addBox(R, 4.7, 0.28, 0.96, redDark, 0, 0.18, -0.41);
    addBox(R, 0.18, 3.16, 0.9, red, -2.26, 1.88, -0.42);
    addBox(R, 0.18, 3.16, 0.9, red, 2.26, 1.88, -0.42);
    // interior shell
    addBox(R, 4.34, 0.06, 0.9, flat("#ffe9c9", 1.1), 0, 3.44, -0.42, false);
    addBox(R, 0.04, 3.16, 0.86, flat("#b8602a"), -2.17, 1.88, -0.42, false);
    addBox(R, 0.04, 3.16, 0.86, flat("#b8602a"), 2.17, 1.88, -0.42, false);
    const intTex = paintTex(1084, 790, (g, w, h) => paintInterior(g, w, h));
    this.interiorMat = mapped(intTex, 1.25);
    addPlane(R, 4.34, 3.16, this.interiorMat, 0, 1.88, -0.84);
    // counter
    this.counterMat = flat("#c87834", 1.05);
    addBox(R, 4.34, 0.18, 0.66, this.counterMat, 0, 0.95, -0.45);
    addBox(R, 4.34, 0.035, 0.68, flat("#ffe2a8", 1.1), 0, 1.04, -0.45, false);
    addBox(R, 4.34, 0.65, 0.05, flat("#b8242f"), 0, 0.625, -0.14, false);
    addBox(R, 4.34, 0.05, 0.06, flat("#ffe9c9"), 0, 0.9, -0.135, false);
    // interior glow card behind counter
    this.interiorGlowMat = new THREE.MeshBasicMaterial({ map: this.softTex(), transparent: true, opacity: 0.0, depthWrite: false, blending: THREE.AdditiveBlending, color: new THREE.Color("#ffcf7a") });
    const ig = new THREE.Mesh(new THREE.PlaneGeometry(3.8, 2.2), this.interiorGlowMat);
    ig.position.set(0, 2.05, -0.75); ig.layers.set(N_INK); R.add(ig);
    // bowls waiting on the stall counter
    const bowlTex = paintTex(460, 460, (g) => { g.clearRect(0, 0, 460, 460); g.drawImage(bowlImg(), -50, 0, 560, 460); });
    for (let i = 0; i < 3; i++) this.interiorBowls.push(new IconCard(R, bowlTex, 1));

    // ---------- hero machine doors (closed front at z = 0.055) ----------
    const leftTex = paintTex(868, 1264, (g, w, h) => paintLeftDoor(g, w, h));
    const rightTex = paintTex(868, 1264, (g, w, h) => paintRightDoor(g, w, h));
    // left door
    this.doorL = new THREE.Group(); this.doorL.position.set(-2.17, 0, 0.055); R.add(this.doorL);
    addBox(this.doorL, 2.17, 3.16, 0.06, red, 1.085, 1.88, -0.035);
    addPlane(this.doorL, 2.17, 3.16, mapped(leftTex, 1.0), 1.085, 1.88, 0.002);
    // big push button (child of left door)
    const btnGroup = new THREE.Group(); btnGroup.position.set(1.67, 1.34, 0.03); this.doorL.add(btnGroup);
    const socket = new THREE.Mesh(new THREE.CylinderGeometry(0.235, 0.235, 0.06, 28), flat("#3a1020"));
    socket.rotation.x = Math.PI / 2; socket.position.z = 0.0; btnGroup.add(socket);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.032, 12, 32), flat("#ffe14d", 1.15));
    rim.position.z = 0.055; btnGroup.add(rim);
    this.btnMat = new THREE.MeshBasicMaterial({ color: new THREE.Color("#ffd93d") });
    this.btnMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.165, 0.165, 0.09, 28), this.btnMat);
    this.btnMesh.rotation.x = Math.PI / 2; this.btnMesh.position.z = 0.07; btnGroup.add(this.btnMesh);
    // right door
    this.doorR = new THREE.Group(); this.doorR.position.set(2.17, 0, 0.055); R.add(this.doorR);
    addBox(this.doorR, 2.17, 3.16, 0.06, red, -1.085, 1.88, -0.035);
    addPlane(this.doorR, 2.17, 3.16, mapped(rightTex, 1.0), -1.085, 1.88, 0.002);
    this.winMat = new THREE.MeshBasicMaterial({ map: this.winTex, side: THREE.DoubleSide });
    this.winMesh = new THREE.Mesh(new THREE.PlaneGeometry(1.86, 2.23), this.winMat);
    this.winMesh.position.set(-1.02, 2.165, 0.014); this.winMesh.layers.set(N_INK); this.doorR.add(this.winMesh);

    // ---------- marquee header ----------
    addBox(R, 4.95, 1.06, 0.58, flat("#1b1238"), 0, 4.25, -0.12);
    addBox(R, 0.2, 0.16, 0.3, redDark, -1.9, 3.72, -0.1);
    addBox(R, 0.2, 0.16, 0.3, redDark, 1.9, 3.72, -0.1);
    const headerTex = paintTex(1470, 318, (g, w, h) => paintHeader(g, w, h));
    this.headerMat = mapped(headerTex, 1.45);
    addPlane(R, 4.9, 1.06, this.headerMat, 0, 4.25, 0.2);

    // ---------- regular vending machines ----------
    const machineTexCache = new Map<MachineKind, THREE.Texture>();
    const getMachineTex = (k: MachineKind) => {
      let t = machineTexCache.get(k);
      if (!t) { t = paintTex(530, 1000, (g, w, h) => paintMachine(g, w, h, k)); machineTexCache.set(k, t); }
      return t;
    };
    const addMachine = (kind: MachineKind, x: number, z: number, yaw = 0, withPool = true) => {
      const grp = new THREE.Group(); grp.position.set(x, 0, z); grp.rotation.y = yaw; R.add(grp);
      addBox(grp, 1.06, 2.0, 0.56, flat("#2b1a44"), 0, 1.02, -0.24);
      const mat = mapped(getMachineTex(kind), 1.12);
      addPlane(grp, 1.06, 2.0, mat, 0, 1.02, 0.052);
      this.dims.push({ mat, base: 1.12, z: z + Math.cos(yaw) * 1 });
      if (withPool) {
        const pm = new THREE.MeshBasicMaterial({ map: this.poolTex(), transparent: true, opacity: 0.42, depthWrite: false, blending: THREE.AdditiveBlending, color: new THREE.Color("#ffcf8a") });
        const p = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 1.7), pm);
        p.rotation.x = -Math.PI / 2; p.position.set(x + Math.sin(yaw) * 0.9, 0.014, z + Math.cos(yaw) * 0.85 + 0.2); p.layers.set(N_INK); R.add(p);
        this.pools.push({ mat: pm, base: 0.42, z: z + Math.cos(yaw) * 1 });
      }
    };
    // back-wall row (featured machines flanking the hero machine)
    addMachine("coffee", -3.35, 0.0);
    addMachine("corn", -4.52, 0.0);
    addMachine("oden", 3.35, 0.0);
    addMachine("tea", 4.52, 0.0);
    // alley machines (slightly angled to the street)
    addMachine("soda", -5.24, 2.6, 0.34);
    addMachine("ramen", 5.24, 3.6, -0.34);
    addMachine("oden", -5.24, 4.9, 0.34);
    addMachine("coffee", 5.24, 6.0, -0.34);
    addMachine("corn", -5.24, 7.3, 0.34);
    addMachine("tea", 5.24, 8.4, -0.34);
    addMachine("ramen", -5.24, 9.7, 0.34);
    addMachine("soda", 5.24, 10.8, -0.34);
    addMachine("coffee", -5.24, 12.1, 0.34);
    addMachine("oden", 5.24, 13.0, -0.34);

    // hero glow pool (always lit)
    const heroPoolMat = new THREE.MeshBasicMaterial({ map: this.poolTex(), transparent: true, opacity: 0.55, depthWrite: false, blending: THREE.AdditiveBlending, color: new THREE.Color("#ffb85c") });
    const heroPool = new THREE.Mesh(new THREE.PlaneGeometry(7.2, 4.8), heroPoolMat);
    heroPool.rotation.x = -Math.PI / 2; heroPool.position.set(0, 0.012, 1.5); heroPool.layers.set(N_INK); R.add(heroPool);
    this.pools.push({ mat: heroPoolMat, base: 0.55, z: 0, hero: true });

    // ---------- side buildings ----------
    const wallCols = ["#2b2556", "#3a2358", "#243a5e", "#402a52", "#2d2f60", "#35244c"];
    const trims = ["#f2a23c", "#e8483f", "#3fd0c8", "#ffcf4d", "#8f6ad8", "#ff7a5c"];
    const lits = ["#ffcf6a", "#7de3ff", "#ff8fc8", "#ffb35c", "#9dffc4"];
    const segs: [number, number][] = [[0.05, 4.6], [4.65, 9.4], [9.45, 14.6]];
    const heightsL = [8.4, 6.8, 9.2], heightsR = [7.6, 9.0, 7.2];
    let bi = 0;
    for (const side of [-1, 1] as const) for (let s = 0; s < 3; s++) {
      const [z0, z1] = segs[s], len = z1 - z0, zc = (z0 + z1) / 2, h = side < 0 ? heightsL[s] : heightsR[s];
      addBox(R, 2.6, h, len, flat("#191238"), side * (5.6 + 1.3), h / 2, zc);
      const cols = Math.max(2, Math.round(len / 1.55)), rows = Math.max(2, Math.round(h / 2.3));
      const tex = paintTex(640, 1024, (g, w, hh) => paintFacade(g, w, hh, {
        wall: wallCols[bi % wallCols.length], trim: trims[bi % trims.length], cols, rows,
        lit: [lits[bi % 5], lits[(bi + 2) % 5], lits[(bi + 4) % 5]], seed: 3 + bi * 17,
        sign: ["RAMEN", "IZAKAYA", "KARAOKE", "VENDING", "HOTEL", "24H"][bi % 6], signCol: ["#ff5fb0", "#ffb02e", "#3fe0ff", "#ffcf4d", "#b07aff", "#7dffb0"].slice(bi % 6, (bi % 6) + 3).length === 3 ? ([["#ff5fb0", "#5a1038", "#ffd6ea"], ["#ffb02e", "#5a3008", "#fff0c0"], ["#3fe0ff", "#0c3a5a", "#e0fbff"], ["#ffcf4d", "#5a3a08", "#fff6cc"], ["#b07aff", "#34125a", "#efe0ff"], ["#7dffb0", "#0e4a2c", "#eafff2"]][bi % 6] as [string, string, string]) : undefined,
      }));
      const mat = mapped(tex, 0.95);
      addPlane(R, len, h, mat, side * 5.59, h / 2, zc, side < 0 ? Math.PI / 2 : -Math.PI / 2);
      const d = { mat, base: 0.95, z: z1 };
      this.dims.push(d); this.bldgs.push(d);
      // roof cap
      addBox(R, 2.7, 0.18, len, flat("#241b4a"), side * (5.6 + 1.3), h + 0.09, zc);
      // AC boxes on the wall
      if (bi % 2 === 0) addBox(R, 0.16, 0.5, 0.7, flat("#8d93b8"), side * 5.5, 3.3 + (bi % 3) * 0.5, zc - len * 0.2);
      bi++;
    }

    // ---------- protruding neon signs facing down the street ----------
    const signDefs: { x: number; z: number; y: number; text: string[]; col: [string, string, string]; vertical?: boolean; w: number; h: number }[] = [
      { x: -5.16, z: 3.3, y: 5.1, text: ["R", "A", "M", "E", "N"], col: ["#ff4d7a", "#5a0f2e", "#ffd6e2"], w: 0.92, h: 2.9 },
      { x: 5.16, z: 4.3, y: 5.5, text: ["I", "Z", "A", "K", "A"], col: ["#ffb02e", "#5a2a08", "#fff0c0"], w: 0.95, h: 2.9 },
      { x: -5.16, z: 6.4, y: 5.4, text: ["K", "A", "R", "A", "O"], col: ["#3fe0ff", "#0c3a5a", "#e0fbff"], w: 0.92, h: 2.9 },
      { x: 5.16, z: 7.8, y: 5.0, text: ["H", "O", "T", "E", "L"], col: ["#ff5fb0", "#571244", "#ffe0f4"], w: 0.92, h: 2.9 },
      { x: -5.16, z: 9.8, y: 5.7, text: ["S", "U", "S", "H", "I"], col: ["#8f7bff", "#2a1b6a", "#e8e0ff"], w: 0.92, h: 2.3 },
      { x: 5.16, z: 11.4, y: 5.3, text: ["2", "4", "H"], col: ["#7dffb0", "#0e4a2c", "#eafff2"], w: 0.92, h: 2.2 },
      { x: -5.15, z: 12.9, y: 5.5, text: ["V", "E", "N", "D"], col: ["#ffcf4d", "#5a3a08", "#fff6cc"], w: 0.92, h: 2.6 },
    ];
    signDefs.forEach((sd, i) => {
      const tex = paintTex(300, 860, (g, w, h) => paintSign(g, w, h, sd.text, sd.col));
      const mat = mapped(tex, 1.6);
      addPlane(R, sd.w, sd.h, mat, sd.x, sd.y, sd.z);
      addBox(R, 0.06, sd.h, 0.12, flat("#211640"), sd.x + (sd.x < 0 ? -0.3 : 0.3), sd.y, sd.z - 0.08);
      this.dims.push({ mat, base: 1.6, z: sd.z });
      void i;
    });
    // horizontal sign on the back wall
    const openTex = paintTex(690, 200, (g, w, h) => paintSign(g, w, h, ["OPEN 24H"], ["#ffcf4d", "#5a3a08", "#fff6cc"], false));
    const openMat = mapped(openTex, 1.55);
    addPlane(R, 2.3, 0.66, openMat, 3.65, 6.6, 0.06);
    this.dims.push({ mat: openMat, base: 1.55, z: 0 });

    // ---------- overhead lantern strings ----------
    const strZ = [3.2, 6.2, 9.2, 12.1];
    strZ.forEach((z, si) => {
      const tex = paintTex(1120, 260, (g, w, h) => {
        g.clearRect(0, 0, w, h);
        // sagging wire
        g.strokeStyle = "#140f30"; g.lineWidth = 10; g.lineCap = "round";
        g.beginPath();
        for (let i = 0; i <= 30; i++) { const u = i / 30, y = 30 + Math.sin(u * Math.PI) * 62; if (i) g.lineTo(u * w, y); else g.moveTo(u * w, y); }
        g.stroke();
        for (let i = 0; i < 5; i++) {
          const u = 0.12 + i * 0.19, y = 34 + Math.sin(u * Math.PI) * 62 + 52;
          const col: [string, string, string] = (i + si) % 2 === 0 ? ["#ff5a3c", "#b8231f", "#ffb08a"] : ["#ffcf4d", "#c47a1e", "#fff0b0"];
          g.drawImage(lanternImg(col), u * w - 44, y - 22, 88, 104);
        }
      });
      const mat = mapped(tex, 1.55, { alphaTest: 0.3 });
      const m = addPlane(R, 11.0, 2.55, mat, 0, 5.05, z);
      m.renderOrder = 1;
      this.lanternStrs.push({ mesh: m, mat, z });
      this.dims.push({ mat, base: 1.55, z });
    });

    // ---------- actors ----------
    this.hero = new CardActor(R, 1.74);
    // cook behind the open-stall counter (drawn on a CardActor canvas)
    this.cookStall = new CardActor(R, 1.74);

    // icons / props (sizes set per frame in update)
    this.ticketCard = new IconCard(R, paintTex(420, 420, (g) => {
      g.clearRect(0, 0, 420, 420); g.save(); g.translate(60, 0); drawTicket(g); g.restore();
    }), 1);
    this.canCards = {};
    for (const k of ["coffee", "corn", "oden"] as const) {
      this.canCards[k] = new IconCard(R, paintTex(300, 460, (g) => { g.clearRect(0, 0, 300, 460); drawCan(g, k); }), 300 / 460);
    }
    const sq = (size: number, draw: (g: CanvasRenderingContext2D) => void) => paintTex(size, size, (g) => { g.clearRect(0, 0, size, size); draw(g); });
    this.ringCard = new IconCard(R, sq(400, drawRing), 1);
    this.ringCard2 = new IconCard(R, sq(400, drawRing), 1);
    this.ringCard3 = new IconCard(R, sq(400, drawRing), 1);
    this.crossCard = new IconCard(R, sq(320, drawCross), 1);
    this.qCard = new IconCard(R, sq(300, (g) => drawMark(g, "?")), 1);
    this.bangCard = new IconCard(R, sq(300, (g) => drawMark(g, "!")), 1);
    this.heartCard = new IconCard(R, sq(240, drawHeart), 1);
    this.starCard = new IconCard(R, sq(200, drawStarYellow), 1);
    const sparkTex = sq(200, drawSparkle);
    for (let i = 0; i < 26; i++) this.sparkles.push(new IconCard(R, sparkTex, 1));
    this.armCard = new IconCard(R, paintTex(520, 620, (g) => { g.clearRect(0, 0, 520, 620); drawArmSprite(g); }), 520 / 620);

    // steam sprite pool
    const soft = this.softTex();
    for (let i = 0; i < 44; i++) {
      const m = new THREE.SpriteMaterial({ map: soft, transparent: true, opacity: 0, depthWrite: false, color: new THREE.Color("#fff6e6") });
      const s = new THREE.Sprite(m); s.visible = false; s.layers.set(N_INK);
      R.add(s); this.steam.push(s);
    }
    // snow points
    const n = 90;
    this.snowPos = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      const x = 2.4 + Math.random() * 3.2, y = 0.2 + Math.random() * 3.8, z = 0.4 + Math.random() * 3.2;
      this.snowPos[i * 3] = x; this.snowPos[i * 3 + 1] = y; this.snowPos[i * 3 + 2] = z;
      this.snowSeed.push(Math.random() * 6.28);
    }
    const sg = new THREE.BufferGeometry();
    sg.setAttribute("position", new THREE.BufferAttribute(this.snowPos, 3));
    this.snow = new THREE.Points(sg, new THREE.PointsMaterial({ map: soft, size: 0.085, transparent: true, opacity: 0.9, depthWrite: false, color: new THREE.Color("#ffffff"), sizeAttenuation: true }));
    this.snow.layers.set(N_INK); this.snow.visible = false; this.snow.frustumCulled = false;
    R.add(this.snow);
  }

  // ---------- small shared textures ----------
  private _pool: THREE.Texture | null = null;
  private poolTex() {
    if (!this._pool) {
      this._pool = paintTex(256, 256, (g) => {
        const gr = g.createRadialGradient(128, 128, 8, 128, 128, 128);
        gr.addColorStop(0, "rgba(255,236,190,0.95)"); gr.addColorStop(0.45, "rgba(255,200,120,0.45)"); gr.addColorStop(1, "rgba(255,180,90,0)");
        g.fillStyle = gr; g.fillRect(0, 0, 256, 256);
      });
    }
    return this._pool;
  }
  private _soft: THREE.Texture | null = null;
  private softTex() {
    if (!this._soft) {
      this._soft = paintTex(128, 128, (g) => {
        const gr = g.createRadialGradient(64, 64, 2, 64, 64, 64);
        gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(0.45, "rgba(255,255,255,0.55)"); gr.addColorStop(1, "rgba(255,255,255,0)");
        g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
      });
    }
    return this._soft;
  }

  /** power level for a non-hero object at depth z (blackout wave + relight wave + flicker) */
  private power(f: number, z: number): number {
    const s = shotAt(f), name = s.name;
    const flick = (seed: number) => 0.86 + 0.14 * Math.sin(f * 1.9 + seed * 3.1) * Math.sin(f * 0.7 + seed);
    if (name === "twist") {
      if (f < 596) return 0.92;
      return lerp(0.92, 0.45, env(596, 622, f)) * flick(z);
    }
    if (name === "blackout") {
      const killT = 628 + ((14 - Math.min(14, z)) / 14) * 36;
      if (f < killT) return 0.9 * flick(z);
      const k = env(killT, killT + 7, f);
      const blink = k < 1 ? (Math.sin((f - killT) * 2.6) > 0 ? 0.85 : 0.12) : 0.06;
      return lerp(0.9, 0.06, k) * (k < 1 ? 0.6 + 0.4 * blink : 1);
    }
    if (name === "notDie") return 0.065;
    if (name === "flips") {
      if (f < 734) return 0.065;
      const onT = 735 + (Math.max(0, z) / 14) * 24;
      return lerp(0.065, 1.0, easeOutCubic(env(onT, onT + 9, f)));
    }
    if (name === "finale") return 1.0;
    return 1.0;
  }
  private heroPower(f: number): number {
    const s = shotAt(f);
    if (s.name === "twist") return f < 590 ? 1.0 : 1.0 + 0.06 * Math.sin(f * 0.9) * env(590, 600, f);
    if (s.name === "blackout" || s.name === "notDie") return 1.04 + 0.1 * Math.sin((f - 623) * 0.34);
    if (s.name === "flips") return 1.02 + 0.12 * env(732, 746, f) - 0.04 * env(758, 771, f);
    if (s.name === "finale") return 1.1 + 0.04 * Math.sin((f - 771) * 0.22);
    return 1.0;
  }

  // ============================ per-frame pose ============================
  update(f: number, cam: THREE.PerspectiveCamera, scene: THREE.Scene) {
    const c = camAt(f), s = shotAt(f), name = s.name;
    cam.position.set(c.pos[0], c.pos[1], c.pos[2]);
    cam.up.set(0, 1, 0);
    cam.lookAt(c.look[0], c.look[1], c.look[2]);
    cam.rotateZ(c.roll);
    cam.fov = c.fov; cam.near = 0.05; cam.far = 600;
    cam.updateProjectionMatrix(); cam.updateMatrixWorld();
    cam.layers.enable(N_INK);
    scene.background = new THREE.Color("#0d0a28");

    // ---------- power / dimming ----------
    const hp = this.heroPower(f);
    for (const d of this.dims) d.mat.color.setScalar(d.base * this.power(f, d.z));
    for (const p of this.pools) p.mat.opacity = p.base * (p.hero ? (0.75 + 0.25 * env(0, 60, f)) * (0.9 + 0.1 * Math.min(1.4, hp)) : this.power(f, p.z));
    // sky / ground
    const skyK = name === "blackout" ? lerp(0.9, 0.5, env(623, 660, f))
      : name === "notDie" ? 0.5 : name === "flips" ? lerp(0.5, 1.0, env(736, 762, f))
      : name === "finale" ? 1.05 : name === "twist" ? lerp(0.95, 0.72, env(590, 622, f)) : 1.0;
    this.skyMat.color.setScalar(skyK);
    const groundK = name === "blackout" ? lerp(0.85, 0.5, env(628, 665, f))
      : name === "notDie" ? 0.52 : name === "flips" ? lerp(0.52, 1.0, env(738, 764, f))
      : name === "finale" ? 1.04 : name === "twist" ? lerp(0.9, 0.7, env(590, 622, f)) : 1.0;
    this.groundMat.color.setScalar(groundK);
    // sky follows camera
    const sky = this.root.children.find((o) => (o as THREE.Mesh).geometry instanceof THREE.SphereGeometry) as THREE.Mesh | undefined;
    if (sky) sky.position.copy(cam.position);
    // hero machine materials
    this.headerMat.color.setScalar(1.45 * (0.92 + 0.1 * hp));
    this.interiorMat.color.setScalar(1.25 * hp);
    this.counterMat.color.setScalar(1.05 * hp);
    this.interiorGlowMat.opacity = 0.34 * Math.max(0, hp - 0.9) * 6;
    for (const l of this.lanternStrs) {
      l.mesh.rotation.z = 0.012 * Math.sin(f * 0.05 + l.z);
      l.mat.color.setScalar(1.55 * this.power(f, l.z));
    }

    // ---------- doors + button + window ----------
    const open = f >= DOOR_OPEN0 ? doorAngle(f) : 0;
    this.doorL.rotation.y = -open;
    this.doorR.rotation.y = open;
    const pressHit = (f0: number, f1: number) => (f >= f0 && f <= f1 ? 1 : 0);
    const pressed = pressHit(29, 40) || pressHit(168, 180) || pressHit(725, 738);
    const pressAmt = pressed ? 0.55 : 0;
    this.btnMesh.scale.set(1, 1, 1 - pressAmt * 0.6);
    const flash = (f0: number, f1: number) => (f >= f0 && f <= f1 ? 1 - Math.abs((f - (f0 + f1) / 2) / ((f1 - f0) / 2 + 0.01)) * 0.5 : 0);
    const bf = Math.max(flash(30, 44), flash(168, 190), flash(726, 752));
    const pulse = 0.5 + 0.5 * Math.sin(f * 0.22);
    const btnGlow = 1.35 + 0.35 * pulse * (name === "notDie" ? 1 : 0.5) + bf * 1.5;
    this.btnMat.color.set("#ffd93d").multiplyScalar(btnGlow);
    // window canvas mode
    let mode: WindowMode = "idle";
    if (name === "hookA") mode = f >= 29 ? "hookBowl" : "idle";
    else if (name === "hookB") mode = "hookBowl";
    else if (name === "noChef") mode = "emptyChef";
    else if (name === "noWaiter") mode = "emptyWaiter";
    else if (name === "cook") mode = "cook";
    else if (name === "twist") mode = "emptyBowl";
    else if (name === "blackout" || name === "notDie" || name === "flips" || name === "finale") mode = "notDie";
    const wkey = `${mode}|${f}`;
    if (wkey !== this.winKey) {
      this.winKey = wkey;
      paintWindow(this.winCtx, 744, 892, mode, f);
      this.winTex.needsUpdate = true;
    }
    this.winMesh.visible = f < DOOR_OPEN0;
    this.winMat.color.setScalar(1.12 * (0.94 + 0.06 * Math.min(1.4, hp)));

    // ---------- open-stall cook + bowls ----------
    const stallOpen = f >= DOOR_OPEN0;
    if (stallOpen) {
      const ck: [CookExpr, CookPose] = f < 760 ? ["happy", "wave"] : ["happy", "cheer"];
      const ckey = `stall|${ck[0]}|${ck[1]}|${Math.floor((f - DOOR_OPEN0) / 3)}`;
      const bob = Math.abs(Math.sin((f - DOOR_OPEN0) * 0.28)) * 0.05;
      this.cookStall.k = 1.2;
      const img = cookChar(ck[0], ck[1]);
      this.cookStall.set(ckey, (g) => { g.drawImage(img, 0, 0, 600, 1000); }, [0.62, 0.55 + bob, -0.5], 1.08, cam);
      for (let i = 0; i < this.interiorBowls.length; i++) {
        const b = this.interiorBowls[i];
        b.place([-1.55, -0.05, 1.68][i], 1.3 + 0.02 * Math.sin(f * 0.2 + i), -0.24, 0.62, cam, 0.12, 0.05 * Math.cos(f * 0.2 + i));
      }
    } else {
      this.cookStall.hide();
      for (const b of this.interiorBowls) b.hide();
    }

    // ---------- hero + arm + props schedule ----------
    this.armCard.hide();
    for (const k of Object.keys(this.canCards)) this.canCards[k].hide();
    this.ticketCard.hide(); this.ringCard.hide(); this.ringCard2.hide(); this.ringCard3.hide();
    this.crossCard.hide(); this.qCard.hide(); this.bangCard.hide(); this.heartCard.hide(); this.starCard.hide();

    const heroDraw = (expr: HeroExpr, pose: HeroPose) => (g: CanvasRenderingContext2D) => {
      g.drawImage(heroChar(expr, pose), 0, 0, 600, 1000);
    };
    if (name === "hookA") {
      const press = f >= 24 && f < 37;
      const expr: HeroExpr = f < 24 ? "happy" : press ? "determined" : "star";
      const pose: HeroPose = press ? "press" : "stand";
      const bob = 0.012 * Math.sin(f * 0.3);
      this.hero.k = 1.2;
      this.hero.set(`hookA|${expr}|${pose}`, heroDraw(expr, pose), [-1.08, bob, 1.08], 1.0, cam);
      if (f >= 32 && f < 60) {
        const k = env(32, 41, f), out = 1 - easeOutBack(env(38, 60, f));
        const sc = 0.36 * easeOutBack(k) * (0.85 + 0.15 * Math.sin(f * 0.8)) * out;
        if (sc > 0.005) this.starCard.place(-0.45, 1.42, 0.42, sc, cam, 0.2 * Math.sin(f * 0.3));
      }
    } else if (name === "oneButton") {
      this.hero.hide();
      // arm sprite slides in from bottom-left; hand centre lands on the button
      const kin = easeOutCubic(env(158, 167, f)), kout = env(179, 191, f);
      const H = 1.02, W = H * (520 / 620);
      const handU = 386 / 520, handV = 1 - 280 / 620;
      const tx = lerp(-1.6, -0.54, kin) + kout * 1.3;
      const ty = lerp(0.35, 1.34, kin) - kout * 0.9;
      const push = env(168, 172, f) - env(174, 182, f);
      const cx = tx - (handU - 0.5) * W, cy = ty - (handV - 0.5) * H;
      if (kin > 0.01) this.armCard.place(cx, cy, lerp(0.68, 0.32, env(164, 176, f)) + push * 0.06, H, cam, 0.0);
      if (f >= 167 && f < 191) {
        const k2 = easeOutBack(env(169, 178, f)) * (1 - env(182, 191, f));
        if (k2 > 0.01) this.ringCard.place(-0.5, 1.34, 0.4, 0.86 * k2, cam, -0.15 + 0.1 * Math.sin(f * 0.3));
      }
    } else if (name === "hookB" || name === "coffee" || name === "corn") {
      this.hero.hide();
    } else if (name === "noChef") {
      this.hero.hide();
      const k = easeOutBack(env(103, 111, f));
      if (k > 0.01) this.crossCard.place(1.04, 2.06, 0.52, 0.92 * k, cam, -0.12);
    } else if (name === "noWaiter") {
      this.hero.hide();
      const k = easeOutBack(env(135, 143, f));
      if (k > 0.01) this.crossCard.place(1.1, 1.48, 0.5, 0.84 * k, cam, 0.14);
    } else if (name === "scale") {
      const u = env(191, 303, f);
      const z = lerp(4.15, 2.35, u), x = 0.36 + 0.05 * Math.sin(u * 4);
      const walk = f * 0.66;
      const bob = 0.028 * Math.abs(Math.sin(walk));
      this.hero.k = 1.2;
      this.hero.set(`scaleWalk|${f}`, (g) => drawHero(g, { pose: "backwalk", expr: "neutral", walk }), [x, bob, z], 1.0, cam);
    } else if (name === "winter") {
      const shiver = f < 406;
      const expr: HeroExpr = f < 398 ? "worried" : f < 407 ? "shock" : "happy";
      const pose: HeroPose = f < 406 ? "shiver" : "hold";
      const jx = shiver ? 0.012 * Math.sin(f * 1.9) : 0;
      const bob = shiver ? 0 : 0.012 * Math.abs(Math.sin((f - 406) * 0.3));
      this.hero.k = 1.2;
      this.hero.set(`winter|${expr}|${pose}`, heroDraw(expr, pose), [3.93 + jx, bob, 1.22], 0.94, cam);
    } else if (name === "ticket") {
      const hold = f >= 450;
      const expr: HeroExpr = f < 438 ? "happy" : f < 470 ? "star" : "happy";
      const pose: HeroPose = hold ? "hold" : "stand";
      this.hero.k = 1.2;
      this.hero.set(`ticket|${expr}|${pose}`, heroDraw(expr, pose), [-0.92, 0.012 * Math.sin(f * 0.25), 1.05], 0.98, cam);
    } else if (name === "cook") {
      this.hero.hide();
    } else if (name === "twist") {
      const expr: HeroExpr = f < 572 ? "neutral" : f < 596 ? "worried" : "shock";
      const bob = 0.012 * Math.sin(f * 0.22);
      this.hero.k = 1.2;
      this.hero.set(`twist|${expr}`, heroDraw(expr, "stand"), [0.05, bob, 1.2], 1.1, cam);
      if (f >= 576 && f < 602) {
        const kin = easeOutBack(env(576, 586, f)), out = 1 - env(596, 602, f);
        if (kin * out > 0.01) this.qCard.place(0.52, 1.86 + 0.03 * Math.sin(f * 0.3), 1.38, 0.5 * kin * out, cam, 0.16);
      }
      if (f >= 596) {
        const k = easeOutBack(env(596, 606, f));
        if (k > 0.01) this.bangCard.place(0.52, 1.9, 1.38, 0.66 * k, cam, -0.14);
      }
    } else if (name === "blackout") {
      this.hero.k = 1.2;
      this.hero.set("blackoutBack", heroDraw("neutral", "back"), [0.28, 0, 1.78], 1.0, cam);
    } else if (name === "notDie") {
      const expr: HeroExpr = f < 694 ? "worried" : "determined";
      this.hero.k = 1.2;
      this.hero.set(`notDie|${expr}`, heroDraw(expr, "stand"), [-0.14, 0.012 * Math.sin(f * 0.25), 1.6], 1.0, cam);
    } else if (name === "flips") {
      let expr: HeroExpr = "determined", pose: HeroPose = "press";
      if (f >= 733 && f < 752) { expr = "shock"; pose = "stand"; }
      else if (f >= 752) { expr = f < 762 ? "star" : "cheer"; pose = f < 762 ? "stand" : "cheer"; }
      const bob = f >= 752 ? 0.05 * Math.abs(Math.sin((f - 752) * 0.35)) : 0;
      this.hero.k = 1.2;
      this.hero.set(`flips|${expr}|${pose}`, heroDraw(expr, pose), [-0.98, bob, 1.34], 1.0, cam);
    } else if (name === "finale") {
      const j = heroJump(f);
      const expr: HeroExpr = f < 812 ? "cheer" : "happy";
      const bob = j * 0.34 + 0.02 * Math.abs(Math.sin((f - 812) * 0.24));
      this.hero.k = 1.2;
      this.hero.set(`finale|${expr}|cheer`, heroDraw(expr, "cheer"), [-1.02, bob, 1.55], 1.02, cam);
    }

    // prop: cans
    const popCan = (card: IconCard, x: number, f0: number, tEnd: number) => {
      if (f < f0 || f > tEnd) return;
      const k = env(f0, f0 + 11, f);
      const y = lerp(0.12, 1.42, easeOutBack(k)) + 0.025 * Math.sin(f * 0.25);
      const sc = lerp(0.32, 0.62, easeOutCubic(k));
      card.place(x, y, 0.36, sc, cam, 0.06 * Math.sin(f * 0.18));
    };
    if (name === "coffee") popCan(this.canCards.coffee, -3.3, 305, 346);
    if (name === "corn") popCan(this.canCards.corn, -4.45, 349, 383);
    if (name === "winter" && f >= 394) {
      const k = env(394, 405, f), fly = easeOutCubic(env(404, 416, f));
      let x = 3.3;
      let y = lerp(0.12, 1.42, easeOutBack(k)) + 0.025 * Math.sin(f * 0.25);
      let sc = 0.62 * lerp(0.32, 1.0, easeOutCubic(k));
      x = lerp(x, 4.07, fly);
      y = lerp(y, 1.08, fly) + Math.sin(fly * Math.PI) * 0.26;
      sc = lerp(sc, 0.44, fly);
      this.canCards.oden.place(x, y, lerp(0.36, 1.22, fly), sc, cam, 0.06 * Math.sin(f * 0.2));
      if (fly >= 1 && f >= 414) this.heartCard.place(4.3, 1.62 + 0.03 * Math.sin(f * 0.3), 1.24, 0.24 * easeOutBack(env(414, 422, f)), cam, 0.1);
    }
    if (name === "ticket" && f >= 438) {
      const kout = easeOutCubic(env(438, 450, f));
      const fly = easeOutCubic(env(448, 460, f));
      const hx = -0.74, hy = 1.27;
      const x = lerp(lerp(-1.62, -1.55, kout), hx, fly);
      const y = lerp(lerp(1.1, 1.26, kout), hy, fly) + Math.sin(fly * Math.PI) * 0.24;
      const sc = f < 448 ? lerp(0.05, 0.5, kout) : lerp(0.5, 0.66, fly);
      this.ticketCard.place(x, y, lerp(0.3, 0.52, fly), sc, cam, -0.1 + 0.08 * Math.sin(f * 0.15) * (1 - fly));
      if (f >= 446 && f < 482) {
        const k2 = easeOutBack(env(446, 456, f)) * (1 - env(476, 482, f));
        if (k2 > 0.01) this.ringCard2.place(x + 0.02, y + 0.02, 0.44, 0.6 * k2, cam, 0.12);
      }
    }
    // rings on button slams / can pops / door burst
    if (name === "hookA" && f >= 32 && f < 56) {
      const k = easeOutBack(env(32, 41, f)) * (1 - env(48, 56, f));
      if (k > 0.01) this.ringCard.place(-0.5, 1.34, 0.42, 0.8 * k, cam, -0.12);
    }
    if ((name === "coffee" && f >= 307) || (name === "corn" && f >= 351)) {
      const f0 = name === "coffee" ? 307 : 351, x = name === "coffee" ? -3.3 : -4.45;
      const k = easeOutBack(env(f0, f0 + 9, f)) * (1 - env(f0 + 22, f0 + 30, f));
      if (k > 0.01) this.ringCard.place(x, 1.52, 0.42, 0.64 * k, cam, 0.1);
    }
    if (name === "cook" && f >= 524) {
      const k = easeOutBack(env(524, 536, f)) * (1 - env(554, 564, f));
      if (k > 0.01) this.ringCard.place(1.14, 1.66, 0.24, 0.7 * k, cam, -0.14);
    }
    if (name === "notDie" && f >= 696) {
      const k = easeOutBack(env(696, 708, f));
      if (k > 0.01) this.ringCard3.place(1.02, 1.85, 0.35, 1.0 * k * (0.9 + 0.1 * Math.sin(f * 0.3)), cam, 0.1);
    }
    if (name === "flips") {
      if (f >= 727 && f < 756) {
        const k = easeOutBack(env(727, 736, f)) * (1 - env(748, 756, f));
        if (k > 0.01) this.ringCard.place(0.0, 1.9, 0.45, 1.8 * k, cam, 0.05);
      }
      if (f >= 744) {
        const k = easeOutBack(env(744, 760, f));
        if (k > 0.01) this.starCard.place(-0.55 + 0.25 * Math.sin((f - 744) * 0.2), 2.75, 0.3, 0.42 * k, cam, 0.2);
      }
    }
    if (name === "finale") {
      const k = easeOutBack(env(778, 792, f));
      if (k > 0.01) {
        this.starCard.place(-1.45, 2.45 + 0.05 * Math.sin(f * 0.2), 0.7, 0.38 * k, cam, -0.2);
        this.heartCard.place(0.62, 2.72 + 0.04 * Math.sin(f * 0.25), 0.5, 0.3 * k, cam, 0.1);
      }
    }

    // ---------- sparkles ----------
    type Spark = { x: number; y: number; z: number; t0: number; t1: number; r: number; n: number; size: number };
    const sparks: Spark[] = [];
    const burst = (x: number, y: number, z: number, t0: number, t1: number, n: number, r: number, size: number) => sparks.push({ x, y, z, t0, t1, r, n, size });
    if (name === "hookB" && f >= 46) burst(1.0, 1.35, 0.32, 46, 96, 6, 0.34, 0.16);
    if (name === "oneButton") burst(-0.5, 1.36, 0.4, 171, 191, 5, 0.3, 0.14);
    if (name === "scale") { burst(0, 2.3, 0.8, 191, 303, 5, 2.2, 0.16); burst(0.5, 1.6, 2.4, 191, 303, 5, 1.8, 0.14); }
    if (name === "coffee") burst(-3.3, 1.5, 0.36, 308, 346, 5, 0.32, 0.14);
    if (name === "corn") burst(-4.45, 1.5, 0.36, 352, 383, 5, 0.32, 0.14);
    if (name === "winter" && f >= 404) burst(4.2, 1.35, 1.2, 404, 429, 5, 0.35, 0.14);
    if (name === "ticket") burst(-0.62, 1.42, 0.44, 446, 481, 5, 0.3, 0.13);
    if (name === "cook") burst(1.14, 1.62, 0.34, 526, 566, 6, 0.32, 0.14);
    if (name === "twist") burst(0.4, 1.6, 1.3, 596, 623, 4, 0.5, 0.13);
    if (name === "notDie") burst(1.02, 1.8, 0.35, 690, 721, 5, 0.5, 0.14);
    if (name === "flips" && f >= 732) burst(0, 2.1, 0.5, 732, 771, 8, 1.5, 0.2);
    if (name === "finale") { burst(0, 2.0, 0.6, 771, 840, 8, 1.8, 0.2); burst(-1.1, 1.9, 1.2, 771, 840, 5, 1.0, 0.16); burst(0.9, 2.4, 0.5, 771, 840, 5, 1.2, 0.17); }
    let si = 0;
    for (const sp of sparks) {
      if (f < sp.t0 || f > sp.t1) continue;
      const life = (f - sp.t0) / (sp.t1 - sp.t0);
      for (let i = 0; i < sp.n && si < this.sparkles.length; i++) {
        const ph = (life * 1.3 + i / sp.n) % 1;
        const ang = i * 2.4 + sp.t0 * 0.7;
        const rad = sp.r * (0.35 + 0.75 * ph);
        const x = sp.x + Math.cos(ang) * rad;
        const y = sp.y + Math.sin(ang) * rad * 1.25 + ph * 0.35;
        const sc = sp.size * (0.5 + 0.7 * Math.sin(ph * Math.PI)) * (0.85 + 0.15 * Math.sin(f * 0.9 + i));
        this.sparkles[si++].place(x, y, sp.z, Math.max(0.001, sc), cam, ph * 2 + i);
      }
    }
    for (; si < this.sparkles.length; si++) this.sparkles[si].hide();

    // ---------- steam ----------
    const em: Emitter[] = [];
    if (name === "hookB" && f >= 46) em.push({ x: 1.0, y: 1.3, z: 0.24, n: 6, rise: 0.55, spread: 0.11, size: 0.28, speed: 0.085 });
    if (name === "coffee" && f >= 312) em.push({ x: -3.3, y: 1.52, z: 0.36, n: 5, rise: 0.45, spread: 0.07, size: 0.2, speed: 0.1 });
    if (name === "corn" && f >= 356) em.push({ x: -4.45, y: 1.52, z: 0.36, n: 5, rise: 0.45, spread: 0.07, size: 0.2, speed: 0.1 });
    if (name === "winter" && f >= 400) {
      const fly = easeOutCubic(env(404, 416, f));
      em.push({ x: lerp(3.3, 4.26, fly), y: 1.55 - fly * 0.15, z: lerp(0.36, 1.3, fly), n: 5, rise: 0.4, spread: 0.08, size: 0.17, speed: 0.12 });
    }
    if (name === "cook" && f >= 520) em.push({ x: 1.14, y: 1.55, z: 0.2, n: 6, rise: 0.5, spread: 0.1, size: 0.24, speed: 0.095 });
    if (name === "notDie" && f >= 678) em.push({ x: 1.02, y: 1.75, z: 0.24, n: 4, rise: 0.45, spread: 0.09, size: 0.22, speed: 0.09 });
    if (f >= 740) {
      const burstK = 1 - env(760, 790, f) * 0.45;
      em.push({ x: 0, y: 1.9, z: 0.35, n: 6, rise: 0.7, spread: 0.36, size: 0.42 * burstK, speed: 0.12 });
      em.push({ x: -1.6, y: 1.42, z: -0.1, n: 3, rise: 0.4, spread: 0.07, size: 0.2, speed: 0.1 });
      em.push({ x: -0.55, y: 1.42, z: -0.1, n: 3, rise: 0.4, spread: 0.07, size: 0.2, speed: 0.1 });
      em.push({ x: 1.72, y: 1.42, z: -0.1, n: 3, rise: 0.4, spread: 0.07, size: 0.2, speed: 0.1 });
    }
    let pi = 0;
    for (const e of em) {
      for (let i = 0; i < e.n && pi < this.steam.length; i++) {
        const sp = this.steam[pi++];
        const ph = ((f * e.speed + i / e.n) % 1 + 1) % 1;
        sp.visible = true;
        sp.position.set(e.x + Math.sin(ph * 6.5 + i * 2.1) * e.spread * (0.4 + ph), e.y + ph * e.rise, e.z + 0.02 * Math.sin(ph * 4 + i));
        const sc = e.size * (0.55 + ph * 1.5);
        sp.scale.set(sc, sc, 1);
        (sp.material as THREE.SpriteMaterial).opacity = Math.sin(Math.PI * ph) * 0.62;
      }
    }
    for (; pi < this.steam.length; pi++) this.steam[pi].visible = false;

    // ---------- snow ----------
    if (name === "winter") {
      this.snow.visible = true;
      const pos = this.snow.geometry.attributes.position as THREE.BufferAttribute;
      const fallT = (f - 383) / FPS;
      for (let i = 0; i < 90; i++) {
        const sd = this.snowSeed[i];
        const y0 = 0.2 + ((i * 0.37 + fallT * (0.55 + (i % 5) * 0.08)) % 3.8);
        pos.setXYZ(i, 2.3 + ((i * 0.73) % 3.4) + Math.sin(fallT * 1.6 + sd) * 0.16, y0, 0.4 + ((i * 0.29) % 3.0));
      }
      pos.needsUpdate = true;
    } else this.snow.visible = false;

  }
}
