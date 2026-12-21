// Bright-day 3D bridge-style world for "Ramen Wall": one Three.js scene (sun + shadow-mapped two-tone town, red
// hero ramen machine with hinged doors and a lit stall interior, flanking vending machines, painted sky + clouds)
// posed per frame from ../vending/story.ts. Characters, props and VFX are ink-outlined lit/unlit cards on NOINK;
// the street blacks out in a depth wave while the hero machine keeps glowing, then the doors flip open and the
// warm stall (cook + bowls) takes over in daylight colours.
import * as THREE from "three";
import {
  camAt, shotAt, FPS, DOOR_OPEN0, DOOR_OPEN1, doorAngle, heroJump, type V3,
} from "../vending/story";
import { paintWindow, paintInterior, bowlImg, type WindowMode } from "../vending/scenes";
import {
  drawHero, drawCook, drawTicket, drawCan, drawArmSprite, drawRing, drawCross, drawMark, drawSparkle,
  drawStarYellow, drawHeart, type HeroExpr, type HeroPose, type CookExpr, type CookPose,
} from "../vending/art";
import { header3Tex, doorL3Tex, doorR3Tex, sign3Tex, machine3Tex, lanternStrTex, WIN3, ctex3 } from "./paint3d";
import { Pool, Actor3, Fx3 } from "./cards";
import { lam3, lamLit, DIM_SLOTS } from "./shade3";
import { TONE, CHAR, untone } from "../bridge/shade";
import { LIGHTS } from "../bridge/lights";
import { NOINK } from "../bridge/ink";
import { Batch, boxGeo, house } from "../bridge/build";
import { cobbleHD, cloudHD, CLOUD_DAY, rep, ctex } from "../bridge/paint";
import { Pen, fxContact } from "../bridge/toon";

export { loadVendingAssets } from "../vending/world";

const N_INK = NOINK;
const env = (a: number, b: number, x: number) => Math.max(0, Math.min(1, (x - a) / (b - a)));
const easeOutCubic = (x: number) => 1 - (1 - Math.max(0, Math.min(1, x))) ** 3;
const easeOutBack = (x: number) => { const u = Math.max(0, Math.min(1, x)), c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * (u - 1) ** 3 + c1 * (u - 1) ** 2; };
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;

type Emitter = { x: number; y: number; z: number; n: number; rise: number; spread: number; size: number; speed: number };
type BMat = { m: THREE.MeshLambertMaterial; base: THREE.Color };

/** day light rig: frontal-right sun (so the machine fronts and the town facades are sunlit) with crisp shadows */
const SUN_AZ = 200, SUN_EL = 56;
const SUN_DIR = new THREE.Vector3(Math.sin(THREE.MathUtils.degToRad(SUN_AZ)) * Math.cos(THREE.MathUtils.degToRad(SUN_EL)), Math.sin(THREE.MathUtils.degToRad(SUN_EL)),
  -Math.cos(THREE.MathUtils.degToRad(SUN_AZ)) * Math.cos(THREE.MathUtils.degToRad(SUN_EL))).normalize();
const DAY_SKY = ["#b8d0ec", "#9cbfea", "#6a9fe0", "#4f8cdb", "#3373cc"];
const NIGHT_SKY = ["#232a58", "#1c224c", "#141a3e", "#0e1330", "#090c22"];
const SKY_E = [0, 3, 8, 16, 40].map((d) => THREE.MathUtils.degToRad(d));
const BLOB_COL = "#4a4054";

export class Vending3DWorld {
  root = new THREE.Group();
  private pool = new Pool();
  private actors: Actor3[] = [];
  private fxs: Fx3[] = [];

  // lighting / sky
  private hemi!: THREE.HemisphereLight; private sun!: THREE.DirectionalLight; private fill!: THREE.DirectionalLight;
  private skyMat!: THREE.ShaderMaterial; private sky!: THREE.Mesh;
  private fog = new THREE.Fog("#b8d0ec", 24, 220);
  private clouds: { m: THREE.Mesh; mat: THREE.MeshBasicMaterial }[] = [];
  private fogDay = new THREE.Color(); private fogNight = new THREE.Color();

  // hero machine
  private doorL!: THREE.Group; private doorR!: THREE.Group;
  private doorLMat!: THREE.MeshBasicMaterial; private doorRMat!: THREE.MeshBasicMaterial;
  private headerMat!: THREE.MeshBasicMaterial; private interiorMat!: THREE.MeshBasicMaterial;
  private btnMesh!: THREE.Mesh; private btnMat!: THREE.MeshBasicMaterial; private rimMat!: THREE.MeshBasicMaterial;
  private winCanvas = document.createElement("canvas");
  private winCtx: CanvasRenderingContext2D;
  private winTex: THREE.CanvasTexture; private winKey = "";
  private winMat!: THREE.MeshBasicMaterial; private winMesh!: THREE.Mesh;
  private heroMats: { m: THREE.MeshLambertMaterial; base: THREE.Color }[] = [];

  // town / street
  private townMats: BMat[] = [];
  private lanternStrs: { mesh: THREE.Mesh; z: number }[] = [];
  private steam: THREE.Sprite[] = [];
  private snow!: THREE.Points; private snowPos!: Float32Array; private snowSeed: number[] = [];

  constructor() {
    const R = this.root;
    this.winCanvas.width = 744; this.winCanvas.height = 892;
    this.winCtx = this.winCanvas.getContext("2d")!;
    this.winTex = new THREE.CanvasTexture(this.winCanvas);
    this.winTex.colorSpace = THREE.SRGBColorSpace; this.winTex.anisotropy = 8;

    // ---------------- sky, clouds, light ----------------
    const day = DAY_SKY.map((c) => untone(c)), night = NIGHT_SKY.map((c) => untone(c));
    untone("#b8d0ec", this.fogDay); untone("#101433", this.fogNight);
    this.skyMat = new THREE.ShaderMaterial({
      uniforms: {
        uNight: { value: 0 }, e: { value: new THREE.Vector4(SKY_E[1], SKY_E[2], SKY_E[3], SKY_E[4]) },
        // stop 0 is the horizon colour (mixed below e.x), 1..4 the stops up the sky
        c0: { value: day[0] }, c1: { value: day[0] }, c2: { value: day[1] }, c3: { value: day[2] }, c4: { value: day[3] },
        c5: { value: day[4] },
        n0: { value: night[0] }, n1: { value: night[0] }, n2: { value: night[1] }, n3: { value: night[2] }, n4: { value: night[3] },
        n5: { value: night[4] },
      },
      vertexShader: "varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
      fragmentShader: `uniform vec3 c0,c1,c2,c3,c4,c5,n0,n1,n2,n3,n4,n5; uniform vec4 e; uniform float uNight; varying vec3 vP;
        void main(){ float el = asin(clamp(normalize(vP).y, -1.0, 1.0));
          vec3 d = mix(c1, c2, smoothstep(e.x, e.y, el)); d = mix(d, c3, smoothstep(e.y, e.z, el)); d = mix(d, c4, smoothstep(e.z, e.w, el)); d = mix(d, c5, smoothstep(e.w, 1.05, el));
          d = mix(c0, d, smoothstep(-0.02, e.x, el));
          vec3 n = mix(n1, n2, smoothstep(e.x, e.y, el)); n = mix(n, n3, smoothstep(e.y, e.z, el)); n = mix(n, n4, smoothstep(e.z, e.w, el)); n = mix(n, n5, smoothstep(e.w, 1.05, el));
          n = mix(n0, n, smoothstep(-0.02, e.x, el));
          gl_FragColor = vec4(mix(d, n, uNight), 1.0); }`,
      side: THREE.BackSide, depthWrite: false, fog: false,
    });
    this.sky = new THREE.Mesh(new THREE.SphereGeometry(1100, 40, 24), this.skyMat);
    this.sky.renderOrder = -10; this.sky.frustumCulled = false; this.sky.layers.set(N_INK);
    R.add(this.sky);
    for (let i = 0; i < 10; i++) {
      const mat = new THREE.MeshBasicMaterial({ map: cloudHD(i % 4, CLOUD_DAY), transparent: true, depthWrite: false, fog: false, color: new THREE.Color(1, 1, 1) });
      const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), mat);
      const w = 26 + (i % 4) * 9 + (i % 3) * 4;
      const x = ((i * 37) % 150) - 75, y = 30 + (i % 5) * 7, z = -130 - (i % 3) * 24;
      m.position.set(x, y, z); m.scale.set(w, w * 0.5, 1);
      m.layers.set(N_INK); m.renderOrder = -5;
      this.clouds.push({ m, mat }); R.add(m);
    }
    this.hemi = new THREE.HemisphereLight("#dcecff", "#b49a78", 0.6);
    this.sun = new THREE.DirectionalLight("#fff3e0", 2.9);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(4096, 4096);
    this.sun.shadow.camera.near = 1; this.sun.shadow.camera.far = 320;
    this.sun.shadow.bias = LIGHTS.day.bias; this.sun.shadow.normalBias = LIGHTS.day.normalBias;
    this.fill = new THREE.DirectionalLight("#9fb8ff", 0.3);
    R.add(this.hemi, this.sun, this.sun.target, this.fill, this.fill.target);

    // ---------------- ground ----------------
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(24, 50), lam3("v3ground", () => ({ map: rep(cobbleHD(), 6.4, 13) }), 5));
    ground.rotation.x = -Math.PI / 2; ground.position.set(0, 0, -5); ground.receiveShadow = true;
    R.add(ground);
    // side curbs (stone strips along both house lines)
    const curb = new Batch();
    for (const s of [-1, 1]) curb.add(boxGeo(new THREE.Vector3(s * 6.42 - 0.2, -0.02, -22), new THREE.Vector3(s * 6.42 + 0.2, 0.12, 15)), lam3("v3curb", () => ({ color: "#e2d4bd" }), 8));
    curb.build(R);

    // ---------------- 3D town (side rows along the alley + two rows across the plaza behind the machine) ----------------
    const tb = new Batch();
    const sideZ = [11.5, 6.3, 1.3, -3.8, -8.9, -14.0];
    const sideH: [number[], number[]] = [[7.4, 8.8, 6.8, 9.0, 7.6, 8.4], [8.2, 6.9, 8.9, 7.3, 8.6, 7.0]];
    const sideW = [4.9, 5.0, 4.9, 5.0, 5.0, 4.9];
    let si = 0;
    for (const s of [-1, 1]) for (let k = 0; k < sideZ.length; k++) {
      house(tb, s * 8.6, sideZ[k], s < 0 ? Math.PI / 2 : -Math.PI / 2, sideW[k], 4.0, sideH[s < 0 ? 0 : 1][k], si++, 0);
    }
    // back row across the plaza (fronts face +z toward the camera): two-storey townhouses with shop signs
    const backX = [-10.6, -5.25, 0.15, 5.55, 10.9];
    const backH = [6.9, 7.9, 6.2, 7.5, 6.7];
    for (let k = 0; k < backX.length; k++) house(tb, backX[k], -24.2, 0, 5.25, 5.0, backH[k], si++, 0);
    // farther skyline row
    const farX = [-12.5, -4.4, 3.8, 12.0];
    const farH = [9.6, 11.4, 9.0, 10.6];
    for (let k = 0; k < farX.length; k++) house(tb, farX[k], -37.5, 0, 8.4, 5.0, farH[k], si++, 0);
    const before = new Set(R.children);
    tb.build(R);
    const seen = new Set<THREE.Material>();
    for (const ch of R.children) {
      if (before.has(ch)) continue;
      const m = (ch as THREE.Mesh).material as THREE.MeshLambertMaterial;
      if (m && m.color && !seen.has(m)) { seen.add(m); this.townMats.push({ m, base: m.color.clone() }); }
    }

    // ---------------- hero ramen machine ----------------
    const hb = new Batch();
    const box = (mat: THREE.Material, x0: number, x1: number, y0: number, y1: number, z0: number, z1: number) =>
      hb.add(boxGeo(new THREE.Vector3(x0, y0, z0), new THREE.Vector3(x1, y1, z1)), mat);
    const mRed = this.heroMat("red", { color: "#e74048" });
    const mRedD = this.heroMat("redDark", { color: "#a8232f" });
    const mCream = this.heroMat("cream", { color: "#ffe6c6" });
    const mWood = this.heroMat("wood", { color: "#b06632" });
    const mWoodD = this.heroMat("woodDark", { color: "#8a4e28" });
    const mTop = this.heroMat("woodTop", { color: "#ffdca6" });
    const mFloor = this.heroMat("floor", { color: "#c8743a" });
    const mPlum = this.heroMat("plum", { color: "#33203a" });
    if (this.heroMats.length === 0) void 0;
    // outer frame
    box(mRed, -2.35, 2.35, 3.45, 3.67, -0.88, 0.04);
    box(mRedD, -2.35, 2.35, 0.02, 0.32, -0.89, 0.07);
    box(mRed, -2.35, -2.17, 0.3, 3.46, -0.87, 0.03);
    box(mRed, 2.17, 2.35, 0.3, 3.46, -0.87, 0.03);
    // marquee box + brackets
    box(mPlum, -2.475, 2.475, 3.72, 4.78, -0.41, 0.17);
    box(mRedD, -2.02, -1.8, 3.62, 3.8, -0.3, 0.06);
    box(mRedD, 1.8, 2.02, 3.62, 3.8, -0.3, 0.06);
    // interior shell
    box(mCream, -2.17, 2.17, 3.41, 3.47, -0.87, 0.03);
    box(mWood, -2.19, -2.15, 0.3, 3.46, -0.85, 0.01);
    box(mWood, 2.15, 2.19, 0.3, 3.46, -0.85, 0.01);
    box(mFloor, -2.17, 2.17, 0.3, 0.34, -0.84, 0.02);
    box(mWood, -2.17, 2.17, 0.86, 1.04, -0.78, -0.12);
    box(mTop, -2.17, 2.17, 1.04, 1.075, -0.79, -0.11);
    box(mRedD, -2.17, 2.17, 0.3, 0.86, -0.17, -0.12);
    box(mCream, -2.17, 2.17, 0.84, 0.9, -0.125, -0.07);
    box(mWoodD, -2.17, 2.17, 0.3, 0.36, -0.14, -0.06);
    hb.build(R);

    // interior back wall (painted bright stall, basic so the stall stays alive in the blackout)
    this.interiorMat = new THREE.MeshBasicMaterial({ map: ctex3("v3interior", 1084, 790, (g, w, h) => paintInterior(g, w, h)) });
    const iback = new THREE.Mesh(new THREE.PlaneGeometry(4.34, 3.16), this.interiorMat);
    iback.position.set(0, 1.88, -0.842); R.add(iback);

    // header face
    this.headerMat = new THREE.MeshBasicMaterial({ map: header3Tex() });
    const hface = new THREE.Mesh(new THREE.PlaneGeometry(4.92, 1.06), this.headerMat);
    hface.position.set(0, 4.25, 0.2); R.add(hface);

    // left door (hinge at x = -2.17) + big push button
    this.doorL = new THREE.Group(); this.doorL.position.set(-2.17, 0, 0.055); R.add(this.doorL);
    this.doorLMat = new THREE.MeshBasicMaterial({ map: doorL3Tex() });
    const dlBox = new THREE.Mesh(new THREE.BoxGeometry(2.17, 3.16, 0.06), mRed);
    dlBox.position.set(1.085, 1.88, -0.035); dlBox.castShadow = true; dlBox.receiveShadow = true; this.doorL.add(dlBox);
    const dlFace = new THREE.Mesh(new THREE.PlaneGeometry(2.17, 3.16), this.doorLMat);
    dlFace.position.set(1.085, 1.88, 0.002); this.doorL.add(dlFace);
    const btnGroup = new THREE.Group(); btnGroup.position.set(1.67, 1.34, 0.03); this.doorL.add(btnGroup);
    const socket = new THREE.Mesh(new THREE.CylinderGeometry(0.235, 0.235, 0.06, 28), new THREE.MeshBasicMaterial({ color: "#3a1020" }));
    socket.rotation.x = Math.PI / 2; btnGroup.add(socket);
    this.rimMat = new THREE.MeshBasicMaterial({ color: "#ffe14d" });
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.032, 12, 32), this.rimMat);
    rim.position.z = 0.055; btnGroup.add(rim);
    this.btnMat = new THREE.MeshBasicMaterial({ color: "#ffd93d" });
    this.btnMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.165, 0.165, 0.09, 28), this.btnMat);
    this.btnMesh.rotation.x = Math.PI / 2; this.btnMesh.position.z = 0.07; btnGroup.add(this.btnMesh);

    // right door (hinge at x = +2.17) + dynamic service-window card
    this.doorR = new THREE.Group(); this.doorR.position.set(2.17, 0, 0.055); R.add(this.doorR);
    this.doorRMat = new THREE.MeshBasicMaterial({ map: doorR3Tex() });
    const drBox = new THREE.Mesh(new THREE.BoxGeometry(2.17, 3.16, 0.06), mRed);
    drBox.position.set(-1.085, 1.88, -0.035); drBox.castShadow = true; drBox.receiveShadow = true; this.doorR.add(drBox);
    const drFace = new THREE.Mesh(new THREE.PlaneGeometry(2.17, 3.16), this.doorRMat);
    drFace.position.set(-1.085, 1.88, 0.002); this.doorR.add(drFace);
    this.winMat = new THREE.MeshBasicMaterial({ map: this.winTex, side: THREE.DoubleSide });
    this.winMesh = new THREE.Mesh(new THREE.PlaneGeometry(WIN3.x1 - WIN3.x0, WIN3.y1 - WIN3.y0), this.winMat);
    this.winMesh.position.set(-1.02, 2.165, 0.014); this.winMesh.layers.set(N_INK); this.doorR.add(this.winMesh);

    // ---------------- flanking + alley vending machines ----------------
    const machineDefs: [string, number, number, number][] = [
      ["coffee", -3.35, 0.0, 0], ["corn", -4.52, 0.0, 0], ["oden", 3.35, 0.0, 0], ["tea", 4.52, 0.0, 0],
      ["soda", -5.24, 2.6, 0.34], ["ramen", 5.24, 3.6, -0.34], ["oden", -5.24, 4.9, 0.34], ["coffee", 5.24, 6.0, -0.34],
      ["corn", -5.24, 7.3, 0.34], ["tea", 5.24, 8.4, -0.34], ["ramen", -5.24, 9.7, 0.34], ["soda", 5.24, 10.8, -0.34],
    ];
    const bodyCol: Record<string, string> = { coffee: "#1d3f8f", corn: "#d18c16", oden: "#9a1f2c", tea: "#165a3d", soda: "#8498c8", ramen: "#9a1f2c" };
    machineDefs.forEach(([kind, x, z, yaw], id) => {
      const grp = new THREE.Group(); grp.position.set(x, 0, z); grp.rotation.y = yaw; R.add(grp);
      const zk = z + 0.4;
      const body = new THREE.Mesh(new THREE.BoxGeometry(1.06, 2.0, 0.56), lam3(`v3mb${id}`, () => ({ color: bodyCol[kind] ?? "#4a3a5c" }), zk));
      body.position.set(0, 1.02, -0.24); body.castShadow = true; body.receiveShadow = true; grp.add(body);
      const face = new THREE.Mesh(new THREE.PlaneGeometry(1.06, 2.0), lam3(`v3mf${id}`, () => ({ map: machine3Tex(kind) }), zk));
      face.position.set(0, 1.02, 0.052); face.receiveShadow = true; grp.add(face);
    });

    // ---------------- protruding shop signs + overhead lantern strings ----------------
    const signs: { x: number; z: number; y: number; text: string[]; cols: { bg: string; edge: string; txt: string } }[] = [
      { x: -5.2, z: 3.3, y: 5.1, text: ["R", "A", "M", "E", "N"], cols: { bg: "#ff4d7a", edge: "#ffe0ec", txt: "#fff6fa" } },
      { x: 5.2, z: 4.3, y: 5.5, text: ["I", "Z", "A", "K", "A"], cols: { bg: "#ffb02e", edge: "#ffe9b8", txt: "#fffaf0" } },
      { x: 5.2, z: 7.8, y: 5.0, text: ["H", "O", "T", "E", "L"], cols: { bg: "#ff5fb0", edge: "#ffd6ee", txt: "#fff4fb" } },
    ];
    signs.forEach((s, i) => {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(0.92, 2.9), lam3(`v3sign${i}`, () => ({ map: sign3Tex(String(i), s.text, s.cols), side: THREE.DoubleSide }), s.z));
      m.position.set(s.x, s.y, s.z); m.layers.set(N_INK); R.add(m);
      const pole = new THREE.Mesh(new THREE.BoxGeometry(0.08, 2.98, 0.14), lam3("v3signpole", () => ({ color: "#33203a" }), s.z));
      pole.position.set(s.x + (s.x < 0 ? -0.05 : 0.05), s.y, s.z - 0.1); R.add(pole);
    });
    [3.2, 6.2, 9.2, 12.1].forEach((z, si2) => {
      const mat = lam3(`v3lantern${si2}`, () => ({ map: lanternStrTex(si2), alphaTest: 0.3, side: THREE.DoubleSide }), z);
      const m = new THREE.Mesh(new THREE.PlaneGeometry(11.0, 2.55), mat);
      m.position.set(0, 5.95, z); m.layers.set(N_INK); m.renderOrder = 1;
      R.add(m); this.lanternStrs.push({ mesh: m, z });
    });

    // ---------------- steam + snow ----------------
    const soft = ctex3("v3soft", 128, 128, (g) => {
      const gr = g.createRadialGradient(64, 64, 2, 64, 64, 64);
      gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(0.45, "rgba(255,255,255,0.55)"); gr.addColorStop(1, "rgba(255,255,255,0)");
      g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
    });
    for (let i = 0; i < 48; i++) {
      const m = new THREE.SpriteMaterial({ map: soft, transparent: true, opacity: 0, depthWrite: false, color: new THREE.Color("#fff6e6") });
      const s = new THREE.Sprite(m); s.visible = false; s.layers.set(N_INK); R.add(s); this.steam.push(s);
    }
    const n = 90;
    this.snowPos = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      this.snowSeed.push(((i * 1.71) % 6.283));
      const x = 2.3 + ((i * 0.73) % 3.4), y = 0.2 + ((i * 0.37) % 3.8), z = 0.4 + ((i * 0.29) % 3.0);
      this.snowPos[i * 3] = x; this.snowPos[i * 3 + 1] = y; this.snowPos[i * 3 + 2] = z;
    }
    const sg = new THREE.BufferGeometry();
    sg.setAttribute("position", new THREE.BufferAttribute(this.snowPos, 3));
    this.snow = new THREE.Points(sg, new THREE.PointsMaterial({ map: soft, size: 0.085, transparent: true, opacity: 0.95, depthWrite: false, color: new THREE.Color("#ffffff"), sizeAttenuation: true }));
    this.snow.layers.set(N_INK); this.snow.visible = false; this.snow.frustumCulled = false; R.add(this.snow);
  }

  // ---------------- helpers ----------------
  private heroMat(key: string, params: THREE.MeshLambertMaterialParameters) {
    const m = lamLit("v3hero-" + key, () => params);
    if (!this.heroMats.some((x) => x.m === m)) this.heroMats.push({ m, base: m.color.clone() });
    return m;
  }
  private actor(i: number) { while (this.actors.length <= i) this.actors.push(new Actor3(this.root)); return this.actors[i]; }
  private fx(i: number) { while (this.fxs.length <= i) this.fxs.push(new Fx3(this.root)); return this.fxs[i]; }

  /** street power at depth z (blackout wave, relight wave, twist dimming, flicker) */
  private power(f: number, z: number): number {
    const s = shotAt(f), name = s.name;
    const flick = (seed: number) => 0.9 + 0.1 * Math.sin(f * 1.9 + seed * 3.1) * Math.sin(f * 0.7 + seed);
    if (name === "twist") {
      if (f < 596) return 0.96;
      return lerp(0.96, 0.5, env(596, 622, f)) * flick(z);
    }
    if (name === "blackout") {
      const killT = 628 + ((14 - Math.min(14, Math.max(-2, z + 2))) / 16) * 34;
      if (f < killT) return 0.94 * flick(z);
      const k = env(killT, killT + 7, f);
      const blink = k < 1 ? (Math.sin((f - killT) * 2.6) > 0 ? 0.85 : 0.14) : 0.07;
      return lerp(0.94, 0.07, k) * (k < 1 ? 0.6 + 0.4 * blink : 1);
    }
    if (name === "notDie") return 0.07;
    if (name === "flips") {
      if (f < 734) return 0.07;
      const onT = 735 + (Math.max(0, z + 2) / 16) * 24;
      return lerp(0.07, 1.0, easeOutCubic(env(onT, onT + 9, f)));
    }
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
    const c = camAt(f), s = shotAt(f), name = s.name, L = LIGHTS.day;
    // ---- camera ----
    cam.position.set(c.pos[0], c.pos[1], c.pos[2]);
    cam.up.set(0, 1, 0);
    cam.lookAt(c.look[0], c.look[1], c.look[2]);
    cam.rotateZ(c.roll);
    cam.fov = c.fov; cam.near = 0.08; cam.far = 1500;
    cam.updateProjectionMatrix(); cam.updateMatrixWorld();
    cam.layers.enable(N_INK);
    cam.getWorldDirection(tmpV);

    // ---- light rig + shadow fit ----
    const focus = tmp2.set(c.look[0], c.look[1], c.look[2]);
    const dist = cam.position.distanceTo(focus);
    this.hemi.color.set(L.sky); this.hemi.groundColor.set(L.ground); this.hemi.intensity = L.hemiI;
    this.sun.color.set(L.sunCol); this.sun.intensity = L.sunI;
    const Rr = THREE.MathUtils.clamp(dist * 1.25 + 10, 14, 80);
    this.sun.position.copy(focus).addScaledVector(SUN_DIR, 130); this.sun.target.position.copy(focus);
    const sc = this.sun.shadow.camera;
    sc.left = -Rr; sc.right = Rr; sc.top = Rr; sc.bottom = -Rr; sc.near = 1; sc.far = 320; sc.updateProjectionMatrix();
    this.sun.shadow.bias = L.bias; this.sun.shadow.normalBias = L.normalBias * (Rr / 12);
    this.fill.intensity = 0;
    TONE.uLitCol.value.set(...L.lit); TONE.uShadeCol.value.set(0.42, 0.42, 0.58); TONE.uShadeLift.value.set(0.06, 0.07, 0.13);
    TONE.uLambert.value = L.lambert; TONE.uSideK.value = L.sideK; TONE.uTerm.value = L.term;
    TONE.uBounce.value.set(0, 0, 0); TONE.uSat.value = 1.08;
    CHAR.uCharTint.value.set(...L.charTint); CHAR.uCharShade.value = L.charShade; CHAR.uGrad.value = L.charGrad;
    CHAR.uBodyGrad.value = L.bodyGrad; CHAR.uSideTint.value.set(...L.sideTint);

    // ---- night amount (twist dusk -> blackout -> relight in flips) ----
    let night = 0;
    if (name === "twist") night = lerp(0, 0.45, env(596, 622, f));
    else if (name === "blackout") night = lerp(0.45, 1, env(623, 658, f));
    else if (name === "notDie") night = 1;
    else if (name === "flips") night = lerp(1, 0, env(734, 760, f));
    this.skyMat.uniforms.uNight.value = night;
    this.sky.position.copy(cam.position);
    this.fog.color.copy(this.fogDay).lerp(this.fogNight, night);
    this.fog.near = 24; this.fog.far = 230;
    scene.fog = this.fog; scene.background = null;
    for (const cl of this.clouds) {
      cl.m.lookAt(cam.position.x, cl.m.position.y, cam.position.z);
      const k = lerp(1, 0.16, night);
      cl.mat.color.setRGB(k, k * lerp(1, 0.94, night), k * lerp(1, 1.25, night));
    }

    // ---- power / dimming ----
    const hp = this.heroPower(f);
    for (const d of DIM_SLOTS) d.u.value = Math.max(0.03, this.power(f, d.z));
    const tK = Math.max(0.04, this.power(f, 0));
    for (const t of this.townMats) t.m.color.copy(t.base).multiplyScalar(tK);
    const hpS = 0.94 + 0.09 * Math.min(1.35, hp);
    for (const hm of this.heroMats) hm.m.color.copy(hm.base).multiplyScalar(hpS);
    this.interiorMat.color.setScalar(0.99 * (0.9 + 0.1 * Math.min(1.4, hp)));
    this.headerMat.color.setScalar(0.97 + 0.55 * night + 0.08 * (hp - 1));
    this.doorLMat.color.setScalar(0.985 * (0.94 + 0.06 * Math.min(1.3, hp)) + 0.07 * night);
    this.doorRMat.color.setScalar(0.985 * (0.94 + 0.06 * Math.min(1.3, hp)) + 0.07 * night);
    this.winMat.color.setScalar(0.985 * (0.93 + 0.07 * Math.min(1.3, hp)) + 0.08 * night);
    for (const l of this.lanternStrs) l.mesh.rotation.z = 0.012 * Math.sin(f * 0.05 + l.z);

    // ---- doors + button + window ----
    const open = f >= DOOR_OPEN0 ? doorAngle(f) : 0;
    this.doorL.rotation.y = -open;
    this.doorR.rotation.y = open;
    const pressHit = (f0: number, f1: number) => (f >= f0 && f <= f1 ? 1 : 0);
    const pressed = pressHit(29, 40) || pressHit(168, 180) || pressHit(725, 738);
    const pressAmt = pressed ? 0.55 : 0;
    this.btnMesh.scale.set(1, 1 - pressAmt * 0.6, 1);
    const flash = (f0: number, f1: number) => (f >= f0 && f <= f1 ? 1 - Math.abs((f - (f0 + f1) / 2) / ((f1 - f0) / 2 + 0.01)) * 0.5 : 0);
    const bf = Math.max(flash(30, 44), flash(168, 190), flash(726, 752));
    const pulse = 0.5 + 0.5 * Math.sin(f * 0.22);
    const btnGlow = 1.0 + 0.22 * pulse * (name === "notDie" ? 1 : 0.5) + bf * 1.1 + night * 0.35;
    this.btnMat.color.set("#ffd93d").multiplyScalar(btnGlow);
    this.rimMat.color.set("#ffe14d").multiplyScalar(0.95 + 0.3 * night + bf * 0.4);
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

    // ---- actors / props / fx staging ----
    const pool = this.pool;
    const hero = this.actor(0), cook = this.actor(1);
    hero.mesh.visible = false; cook.mesh.visible = false;
    const usedA: Actor3[] = [];
    const fused: Fx3[] = [];
    let fi = 0;
    const placeHero = (key: string, draw: (p: Pen) => void, pos: V3, scale = 1, dim = 1) => {
      hero.r = pool.req(key, 1080, 1800, 1.8, draw);
      hero.mesh.visible = true; hero.mesh.position.set(pos[0], pos[1], pos[2]);
      hero.mesh.quaternion.copy(cam.quaternion); hero.mesh.scale.set(scale, scale, scale); hero.dim = dim;
      usedA.push(hero);
    };
    const heroDraw = (expr: HeroExpr, pose: HeroPose) => (p: Pen) => { p.g.save(); drawHero(p.g, { expr, pose }); p.g.restore(); };
    const placeFx = (key: string, cw: number, ch: number, draw: (p: Pen) => void, x: number, y: number, z: number, height: number, rot = 0, widthMul = 1, k = 1) => {
      const e = this.fx(fi++);
      e.r = pool.req(key, cw, ch, k, draw);
      e.use(false);
      e.mesh.visible = true; e.mesh.position.set(x, y, z);
      e.mesh.quaternion.copy(cam.quaternion);
      if (rot) e.mesh.rotateZ(rot);
      e.mesh.scale.set(height * (cw / ch) * widthMul, height, 1);
      fused.push(e);
    };
    const blobAt = (x: number, z: number, w = 0.68, h = 0.5) => {
      const e = this.fx(fi++);
      e.r = pool.req(`blob|contact|${BLOB_COL}`, 128, 128, 1, (p) => fxContact(p, BLOB_COL));
      e.mesh.visible = true; e.mesh.position.set(x, 0.018, z);
      e.mesh.rotation.set(-Math.PI / 2, 0, 0);
      e.mesh.scale.set(w, h, 1);
      fused.push(e);
    };
    // prop drawers (fixed canvases)
    const ringD = (p: Pen) => { p.g.save(); drawRing(p.g); p.g.restore(); };
    const crossD = (p: Pen) => { p.g.save(); drawCross(p.g); p.g.restore(); };
    const tickD = (p: Pen) => { p.g.save(); p.g.translate(60, 0); drawTicket(p.g); p.g.restore(); };
    const armD = (p: Pen) => { p.g.save(); drawArmSprite(p.g); p.g.restore(); };
    const canD = (kind: "coffee" | "corn" | "oden") => (p: Pen) => { p.g.save(); drawCan(p.g, kind); p.g.restore(); };
    const heartD = (p: Pen) => { p.g.save(); drawHeart(p.g); p.g.restore(); };
    const starD = (p: Pen) => { p.g.save(); drawStarYellow(p.g); p.g.restore(); };
    const sparkD = (p: Pen) => { p.g.save(); drawSparkle(p.g); p.g.restore(); };
    const markD = (ch: "!" | "?") => (p: Pen) => { p.g.save(); drawMark(p.g, ch); p.g.restore(); };
    const put = {
      ring: (x: number, y: number, z: number, s: number, rot: number) => placeFx("ring", 400, 400, ringD, x, y, z, s, rot),
      cross: (x: number, y: number, z: number, s: number, rot: number) => placeFx("cross", 320, 320, crossD, x, y, z, s, rot),
      ticket: (x: number, y: number, z: number, s: number, rot: number) => placeFx("ticket", 420, 420, tickD, x, y, z, s, rot),
      arm: (x: number, y: number, z: number, s: number) => placeFx("arm", 520, 620, armD, x, y, z, s, 0),
      heart: (x: number, y: number, z: number, s: number, rot: number) => placeFx("heart", 240, 240, heartD, x, y, z, s, rot),
      star: (x: number, y: number, z: number, s: number, rot: number) => placeFx("star", 200, 200, starD, x, y, z, s, rot),
      q: (x: number, y: number, z: number, s: number, rot: number) => placeFx("markq", 300, 300, markD("?"), x, y, z, s, rot),
      bang: (x: number, y: number, z: number, s: number, rot: number) => placeFx("markb", 300, 300, markD("!"), x, y, z, s, rot),
    };

    // ---- open-stall cook + bowls ----
    const stallOpen = f >= DOOR_OPEN0;
    if (stallOpen) {
      const ck: [CookExpr, CookPose] = f < 760 ? ["happy", "wave"] : ["happy", "cheer"];
      const bob = Math.abs(Math.sin((f - DOOR_OPEN0) * 0.28)) * 0.05;
      cook.r = pool.req(`cook|${ck[0]}|${ck[1]}`, 1080, 1800, 1.8, (p) => { p.g.save(); drawCook(p.g, ck[0], ck[1]); p.g.restore(); });
      cook.mesh.visible = true; cook.mesh.position.set(0.62, 0.55 + bob, -0.5);
      cook.mesh.quaternion.copy(cam.quaternion); cook.mesh.scale.set(1.08, 1.08, 1.08); cook.dim = 1;
      usedA.push(cook);
      const bowlD = (p: Pen) => { p.g.save(); p.g.drawImage(bowlImg(), -50, 0, 560, 460); p.g.restore(); };
      for (let i = 0; i < 3; i++) {
        placeFx("bowl", 460, 460, bowlD, [-1.55, -0.05, 1.68][i], 1.3 + 0.02 * Math.sin(f * 0.2 + i), -0.24, 0.62, 0.05 * Math.cos(f * 0.2 + i));
      }
    }

    // ---- hero + arm + props schedule (ported 1:1 from the 2D-ink world) ----
    if (name === "hookA") {
      const press = f >= 24 && f < 37;
      const expr: HeroExpr = f < 24 ? "happy" : press ? "determined" : "star";
      const pose: HeroPose = press ? "press" : "stand";
      const bob = 0.012 * Math.sin(f * 0.3);
      placeHero(`hero|hookA|${expr}|${pose}`, heroDraw(expr, pose), [-1.08, bob, 1.08], 1.0, 1);
      blobAt(-1.08, 1.08);
      if (f >= 32 && f < 60) {
        const k = env(32, 41, f), out = 1 - easeOutBack(env(38, 60, f));
        const scl = 0.36 * easeOutBack(k) * (0.85 + 0.15 * Math.sin(f * 0.8)) * out;
        if (scl > 0.005) put.star(-0.45, 1.42, 0.42, scl, 0.2 * Math.sin(f * 0.3));
      }
    } else if (name === "oneButton") {
      const kin = easeOutCubic(env(158, 167, f)), kout = env(179, 191, f);
      const H = 1.02, Wd = H * (520 / 620);
      const handU = 386 / 520, handV = 1 - 280 / 620;
      const tx = lerp(-1.6, -0.54, kin) + kout * 1.3;
      const ty = lerp(0.35, 1.34, kin) - kout * 0.9;
      const push = env(168, 172, f) - env(174, 182, f);
      const cx = tx - (handU - 0.5) * Wd, cy = ty - (handV - 0.5) * H;
      if (kin > 0.01) put.arm(cx, cy, lerp(0.68, 0.32, env(164, 176, f)) + push * 0.06, H);
      if (f >= 167 && f < 191) {
        const k2 = easeOutBack(env(169, 178, f)) * (1 - env(182, 191, f));
        if (k2 > 0.01) put.ring(-0.5, 1.34, 0.4, 0.86 * k2, -0.15 + 0.1 * Math.sin(f * 0.3));
      }
    } else if (name === "noChef") {
      const k = easeOutBack(env(103, 111, f));
      if (k > 0.01) put.cross(1.04, 2.06, 0.52, 0.92 * k, -0.12);
    } else if (name === "noWaiter") {
      const k = easeOutBack(env(135, 143, f));
      if (k > 0.01) put.cross(1.1, 1.48, 0.5, 0.84 * k, 0.14);
    } else if (name === "scale") {
      const u = env(191, 303, f);
      const z = lerp(4.15, 2.35, u), x = 0.36 + 0.05 * Math.sin(u * 4);
      const walk = f * 0.66;
      const bob = 0.028 * Math.abs(Math.sin(walk));
      placeHero(`scaleWalk|${f}`, (p) => { p.g.save(); drawHero(p.g, { pose: "backwalk", expr: "neutral", walk }); p.g.restore(); }, [x, bob, z], 1.0, 1);
      blobAt(x, z, 0.68, 0.46);
    } else if (name === "winter") {
      const shiver = f < 406;
      const expr: HeroExpr = f < 398 ? "worried" : f < 407 ? "shock" : "happy";
      const pose: HeroPose = f < 406 ? "shiver" : "hold";
      const jx = shiver ? 0.012 * Math.sin(f * 1.9) : 0;
      const bob = shiver ? 0 : 0.012 * Math.abs(Math.sin((f - 406) * 0.3));
      placeHero(`hero|winter|${expr}|${pose}`, heroDraw(expr, pose), [3.93 + jx, bob, 1.22], 0.94, 1);
      blobAt(3.93, 1.22, 0.62, 0.46);
    } else if (name === "ticket") {
      const hold = f >= 450;
      const expr: HeroExpr = f < 438 ? "happy" : f < 470 ? "star" : "happy";
      const pose: HeroPose = hold ? "hold" : "stand";
      placeHero(`hero|ticket|${expr}|${pose}`, heroDraw(expr, pose), [-0.92, 0.012 * Math.sin(f * 0.25), 1.05], 0.98, 1);
      blobAt(-0.92, 1.05, 0.66, 0.48);
    } else if (name === "twist") {
      const expr: HeroExpr = f < 572 ? "neutral" : f < 596 ? "worried" : "shock";
      const bob = 0.012 * Math.sin(f * 0.22);
      placeHero(`hero|twist|${expr}`, heroDraw(expr, "stand"), [0.05, bob, 1.2], 1.1, lerp(1, 0.88, env(596, 622, f)));
      blobAt(0.05, 1.2, 0.72, 0.52);
      if (f >= 576 && f < 602) {
        const kin = easeOutBack(env(576, 586, f)), out = 1 - env(596, 602, f);
        if (kin * out > 0.01) put.q(0.52, 1.86 + 0.03 * Math.sin(f * 0.3), 1.38, 0.5 * kin * out, 0.16);
      }
      if (f >= 596) {
        const k = easeOutBack(env(596, 606, f));
        if (k > 0.01) put.bang(0.52, 1.72, 1.38, 0.56 * k, -0.14);
      }
    } else if (name === "blackout") {
      placeHero("hero|blackoutBack", heroDraw("neutral", "back"), [0.28, 0, 1.78], 1.0, 0.84);
      blobAt(0.28, 1.78, 0.64, 0.46);
    } else if (name === "notDie") {
      const expr: HeroExpr = f < 694 ? "worried" : "determined";
      placeHero(`hero|notDie|${expr}`, heroDraw(expr, "stand"), [-0.14, 0.012 * Math.sin(f * 0.25), 1.6], 1.0, 0.88);
      blobAt(-0.14, 1.6, 0.66, 0.48);
    } else if (name === "flips") {
      let expr: HeroExpr = "determined", pose: HeroPose = "press";
      if (f >= 733 && f < 752) { expr = "shock"; pose = "stand"; }
      else if (f >= 752) { expr = f < 762 ? "star" : "cheer"; pose = f < 762 ? "stand" : "cheer"; }
      const bob = f >= 752 ? 0.05 * Math.abs(Math.sin((f - 752) * 0.35)) : 0;
      const hx = lerp(-0.6, -0.98, env(742, 758, f));
      placeHero(`hero|flips|${expr}|${pose}`, heroDraw(expr, pose), [hx, bob, 1.34], 1.0, lerp(0.88, 1, env(734, 756, f)));
      blobAt(hx, 1.34, 0.66, 0.48);
    } else if (name === "finale") {
      const j = heroJump(f);
      const expr: HeroExpr = f < 812 ? "cheer" : "happy";
      const bob = j * 0.34 + 0.02 * Math.abs(Math.sin((f - 812) * 0.24));
      placeHero(`hero|finale|${expr}|cheer`, heroDraw(expr, "cheer"), [-1.02, bob, 1.55], 1.02, 1);
      blobAt(-1.02, 1.55, 0.68 * (1 - 0.25 * j), 0.46 * (1 - 0.2 * j));
    }

    // prop: cans
    const popCan = (kind: "coffee" | "corn" | "oden", x: number, f0: number, tEnd: number) => {
      if (f < f0 || f > tEnd) return;
      const k = env(f0, f0 + 11, f);
      const y = lerp(0.12, 1.42, easeOutBack(k)) + 0.025 * Math.sin(f * 0.25);
      const scl = lerp(0.32, 0.62, easeOutCubic(k));
      placeFx("can" + kind, 300, 460, canD(kind), x, y, 0.36, scl, 0.06 * Math.sin(f * 0.18));
    };
    if (name === "coffee") popCan("coffee", -3.3, 305, 346);
    if (name === "corn") popCan("corn", -4.45, 349, 383);
    if (name === "winter" && f >= 394) {
      const k = env(394, 405, f), fly = easeOutCubic(env(404, 416, f));
      let x = 3.3;
      let y = lerp(0.12, 1.42, easeOutBack(k)) + 0.025 * Math.sin(f * 0.25);
      let scl = 0.62 * lerp(0.32, 1.0, easeOutCubic(k));
      x = lerp(x, 4.07, fly);
      y = lerp(y, 1.08, fly) + Math.sin(fly * Math.PI) * 0.26;
      scl = lerp(scl, 0.44, fly);
      placeFx("canoden", 300, 460, canD("oden"), x, y, lerp(0.36, 1.22, fly), scl, 0.06 * Math.sin(f * 0.2));
      if (fly >= 1 && f >= 414) put.heart(4.3, 1.62 + 0.03 * Math.sin(f * 0.3), 1.24, 0.24 * easeOutBack(env(414, 422, f)), 0.1);
    }
    if (name === "ticket" && f >= 438) {
      const kout = easeOutCubic(env(438, 450, f));
      const fly = easeOutCubic(env(448, 460, f));
      const hx = -0.74, hy = 1.27;
      const x = lerp(lerp(-1.62, -1.55, kout), hx, fly);
      const y = lerp(lerp(1.1, 1.26, kout), hy, fly) + Math.sin(fly * Math.PI) * 0.24;
      const scl = f < 448 ? lerp(0.05, 0.5, kout) : lerp(0.5, 0.66, fly);
      put.ticket(x, y, lerp(0.3, 0.52, fly), scl, -0.1 + 0.08 * Math.sin(f * 0.15) * (1 - fly));
      if (f >= 446 && f < 482) {
        const k2 = easeOutBack(env(446, 456, f)) * (1 - env(476, 482, f));
        if (k2 > 0.01) put.ring(x + 0.02, y + 0.02, 0.44, 0.6 * k2, 0.12);
      }
    }
    // rings on button slams / can pops / door burst
    if (name === "hookA" && f >= 32 && f < 56) {
      const k = easeOutBack(env(32, 41, f)) * (1 - env(48, 56, f));
      if (k > 0.01) put.ring(-0.5, 1.34, 0.42, 0.8 * k, -0.12);
    }
    if ((name === "coffee" && f >= 307) || (name === "corn" && f >= 351)) {
      const f0 = name === "coffee" ? 307 : 351, x = name === "coffee" ? -3.3 : -4.45;
      const k = easeOutBack(env(f0, f0 + 9, f)) * (1 - env(f0 + 22, f0 + 30, f));
      if (k > 0.01) put.ring(x, 1.52, 0.42, 0.64 * k, 0.1);
    }
    if (name === "cook" && f >= 524) {
      const k = easeOutBack(env(524, 536, f)) * (1 - env(554, 564, f));
      if (k > 0.01) put.ring(1.14, 1.66, 0.24, 0.7 * k, -0.14);
    }
    if (name === "notDie" && f >= 696) {
      const k = easeOutBack(env(696, 708, f));
      if (k > 0.01) put.ring(1.02, 1.85, 0.35, 1.0 * k * (0.9 + 0.1 * Math.sin(f * 0.3)), 0.1);
    }
    if (name === "flips") {
      if (f >= 727 && f < 756) {
        const k = easeOutBack(env(727, 736, f)) * (1 - env(748, 756, f));
        if (k > 0.01) put.ring(0.0, 1.9, 0.45, 1.8 * k, 0.05);
      }
      if (f >= 744) {
        const k = easeOutBack(env(744, 760, f));
        if (k > 0.01) put.star(-0.55 + 0.25 * Math.sin((f - 744) * 0.2), 2.75, 0.3, 0.42 * k, 0.2);
      }
    }
    if (name === "finale") {
      const k = easeOutBack(env(778, 792, f));
      if (k > 0.01) {
        put.star(-1.45, 2.45 + 0.05 * Math.sin(f * 0.2), 0.7, 0.38 * k, -0.2);
        put.heart(0.62, 2.72 + 0.04 * Math.sin(f * 0.25), 0.5, 0.3 * k, 0.1);
      }
    }

    // ---- sparkles ----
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
    for (const sp of sparks) {
      if (f < sp.t0 || f > sp.t1) continue;
      const life = (f - sp.t0) / (sp.t1 - sp.t0);
      for (let i = 0; i < sp.n; i++) {
        const ph = (life * 1.3 + i / sp.n) % 1;
        const ang = i * 2.4 + sp.t0 * 0.7;
        const rad = sp.r * (0.35 + 0.75 * ph);
        const x = sp.x + Math.cos(ang) * rad;
        const y = sp.y + Math.sin(ang) * rad * 1.25 + ph * 0.35;
        const scl = sp.size * (0.5 + 0.7 * Math.sin(ph * Math.PI)) * (0.85 + 0.15 * Math.sin(f * 0.9 + i));
        if (scl > 0.002) placeFx("sparkle", 200, 200, sparkD, x, y, sp.z, Math.max(0.001, scl), ph * 2 + i);
      }
    }

    // ---- steam ----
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
        const scl = e.size * (0.55 + ph * 1.5);
        sp.scale.set(scl, scl, 1);
        (sp.material as THREE.SpriteMaterial).opacity = Math.sin(Math.PI * ph) * 0.62;
      }
    }
    for (; pi < this.steam.length; pi++) this.steam[pi].visible = false;

    // ---- snow ----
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

    // ---- flush pool, bind used cards ----
    pool.flush();
    for (const a of usedA) a.bind();
    for (const e of fused) e.bind();
    for (let i = 0; i < this.actors.length; i++) if (!usedA.includes(this.actors[i])) this.actors[i].mesh.visible = false;
    for (let i = fi; i < this.fxs.length; i++) this.fxs[i].mesh.visible = false;

    return focus;
  }
}

const tmpV = new THREE.Vector3();
const tmp2 = new THREE.Vector3();
