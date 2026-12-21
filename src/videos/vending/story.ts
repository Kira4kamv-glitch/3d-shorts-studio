// Timeline, camera grammar, lens and caption schedule for the vending-machine short.
// Everything is keyed to the voiceover (voice_words.json, 30 fps): 0-3 s hook, 3 escalating acts, twist at 18.9 s,
// payload 24 s. Pure functions of the global frame f (0..TOTAL-1), so every still/render is deterministic.
export const FPS = 30;
export const TOTAL = 840; // 28.0 s (voice ends 26.93 s + 0.7 s hold)

export type V3 = [number, number, number];
export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
/** symmetric smootherstep (the glide easing measured in the reference study) */
export const glide = (u: number) => { const x = clamp01(u); return x * x * x * (x * (6 * x - 15) + 10); };
export const easeOut = (u: number) => 1 - (1 - clamp01(u)) ** 3;
export const easeOutBack = (u: number) => { const x = clamp01(u), c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * (x - 1) ** 3 + c1 * (x - 1) ** 2; };
const lin = (pts: [number, number][], x: number) => {
  if (x <= pts[0][0]) return pts[0][1];
  for (let i = 1; i < pts.length; i++) if (x <= pts[i][0]) {
    const [x0, y0] = pts[i - 1], [x1, y1] = pts[i];
    return y0 + ((y1 - y0) * (x - x0)) / (x1 - x0);
  }
  return pts[pts.length - 1][1];
};

// ---------------- shots ----------------
export type ShotName =
  | "hookA" | "hookB" | "noChef" | "noWaiter" | "oneButton" | "scale"
  | "coffee" | "corn" | "winter" | "ticket" | "cook" | "twist" | "blackout" | "notDie" | "flips" | "finale";
export type ShotDef = { id: number; a: number; b: number; name: ShotName };
export const SHOTS: ShotDef[] = [
  { id: 1, a: 0, b: 44, name: "hookA" },
  { id: 2, a: 44, b: 96, name: "hookB" },
  { id: 3, a: 96, b: 128, name: "noChef" },
  { id: 4, a: 128, b: 157, name: "noWaiter" },
  { id: 5, a: 157, b: 191, name: "oneButton" },
  { id: 6, a: 191, b: 303, name: "scale" },
  { id: 7, a: 303, b: 346, name: "coffee" },
  { id: 8, a: 346, b: 383, name: "corn" },
  { id: 9, a: 383, b: 429, name: "winter" },
  { id: 10, a: 429, b: 481, name: "ticket" },
  { id: 11, a: 481, b: 566, name: "cook" },
  { id: 12, a: 566, b: 623, name: "twist" },
  { id: 13, a: 623, b: 678, name: "blackout" },
  { id: 14, a: 678, b: 721, name: "notDie" },
  { id: 15, a: 721, b: 771, name: "flips" },
  { id: 16, a: 771, b: TOTAL, name: "finale" },
];
export const shotAt = (f: number) => SHOTS.find((s) => f >= s.a && f < s.b) ?? SHOTS[SHOTS.length - 1];

// ---------------- camera ----------------
export type Cam = { pos: V3; look: V3; fov: number; roll: number };
/** key: arrive at this pose at frame f, easing over the previous `dur` frames from the previous key's pose */
type Key = { f: number; dur: number; pos: V3; look: V3; fov: number; roll: number };
const mixV = (a: V3, b: V3, k: number): V3 => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
const keyCam = (keys: Key[], f: number): Cam => {
  let cur: Cam = { pos: keys[0].pos, look: keys[0].look, fov: keys[0].fov, roll: keys[0].roll };
  for (let i = 1; i < keys.length; i++) {
    const k = keys[i], p = keys[i - 1];
    const t0 = k.f - k.dur;
    if (f <= t0) break;
    const e = glide((f - t0) / k.dur);
    cur = { pos: mixV(p.pos, k.pos, e), look: mixV(p.look, k.look, e), fov: p.fov + (k.fov - p.fov) * e, roll: p.roll + (k.roll - p.roll) * e };
    if (f <= k.f) break;
  }
  return cur;
};

// Per-shot camera keys (each shot is a hard cut; moves are smooth glides that keep creeping inside each hold).
const CAMS: Record<ShotName, Key[]> = {
  hookA: [
    { f: 0, dur: 0, pos: [-1.5, 2.35, 5.75], look: [-0.72, 1.9, 0.15], fov: 52, roll: 0.03 },
    { f: 44, dur: 34, pos: [-1.05, 1.85, 4.35], look: [-0.68, 1.2, 0.15], fov: 46, roll: 0.01 },
  ],
  hookB: [
    { f: 44, dur: 0, pos: [0.98, 1.55, 3.5], look: [1.02, 1.42, 0.06], fov: 42, roll: -0.04 },
    { f: 84, dur: 38, pos: [1.0, 1.46, 2.55], look: [1.02, 1.4, 0.06], fov: 38, roll: 0.012 },
    { f: 96, dur: 12, pos: [1.0, 1.45, 2.45], look: [1.02, 1.4, 0.06], fov: 37.5, roll: 0.015 },
  ],
  noChef: [
    { f: 96, dur: 0, pos: [0.8, 2.25, 3.35], look: [1.0, 2.26, 0.08], fov: 44, roll: -0.03 },
    { f: 128, dur: 27, pos: [0.9, 2.2, 2.8], look: [1.0, 2.26, 0.08], fov: 40.5, roll: 0.012 },
  ],
  noWaiter: [
    { f: 128, dur: 0, pos: [1.45, 1.62, 3.25], look: [1.02, 1.6, 0.08], fov: 43, roll: 0.03 },
    { f: 157, dur: 25, pos: [1.24, 1.56, 2.65], look: [1.03, 1.58, 0.08], fov: 40, roll: -0.012 },
  ],
  oneButton: [
    { f: 157, dur: 0, pos: [-0.08, 1.46, 2.35], look: [-0.5, 1.33, 0.06], fov: 42, roll: 0.025 },
    { f: 176, dur: 18, pos: [-0.32, 1.41, 1.78], look: [-0.5, 1.33, 0.06], fov: 38, roll: -0.025 },
    { f: 191, dur: 15, pos: [-0.36, 1.4, 1.68], look: [-0.5, 1.33, 0.06], fov: 37.5, roll: -0.02 },
  ],
  scale: [
    { f: 191, dur: 0, pos: [0.95, 3.0, 12.4], look: [0.0, 2.15, 0.0], fov: 52, roll: -0.03 },
    { f: 246, dur: 50, pos: [0.35, 3.9, 11.0], look: [0.0, 2.3, 0.0], fov: 48, roll: 0.006 },
    { f: 303, dur: 52, pos: [-0.08, 4.55, 9.9], look: [0.0, 2.35, 0.0], fov: 46, roll: 0.024 },
  ],
  coffee: [
    { f: 303, dur: 0, pos: [-3.0, 1.4, 3.35], look: [-3.35, 1.25, 0.06], fov: 43, roll: -0.04 },
    { f: 346, dur: 40, pos: [-3.2, 1.36, 2.6], look: [-3.35, 1.3, 0.06], fov: 39, roll: 0.016 },
  ],
  corn: [
    { f: 346, dur: 0, pos: [-4.1, 1.4, 3.35], look: [-4.45, 1.25, 0.06], fov: 43, roll: 0.04 },
    { f: 383, dur: 34, pos: [-4.3, 1.36, 2.6], look: [-4.45, 1.3, 0.06], fov: 39, roll: -0.016 },
  ],
  winter: [
    { f: 383, dur: 0, pos: [4.12, 1.36, 4.15], look: [3.86, 0.82, 0.2], fov: 45, roll: 0.028 },
    { f: 429, dur: 42, pos: [4.02, 1.32, 3.6], look: [3.86, 0.8, 0.2], fov: 43, roll: -0.012 },
  ],
  ticket: [
    { f: 429, dur: 0, pos: [-2.32, 1.45, 4.4], look: [-1.05, 1.02, 0.2], fov: 46, roll: 0.03 },
    { f: 481, dur: 46, pos: [-1.78, 1.4, 3.8], look: [-0.94, 1.05, 0.2], fov: 43, roll: -0.016 },
  ],
  cook: [
    { f: 481, dur: 0, pos: [1.06, 2.06, 3.25], look: [1.12, 1.92, 0.08], fov: 42, roll: 0.022 },
    { f: 532, dur: 45, pos: [1.1, 1.94, 2.4], look: [1.12, 1.84, 0.08], fov: 40, roll: -0.014 },
    { f: 566, dur: 34, pos: [1.105, 1.88, 2.16], look: [1.12, 1.82, 0.08], fov: 39.5, roll: -0.018 },
  ],
  twist: [
    { f: 566, dur: 0, pos: [0.55, 1.28, 5.5], look: [0.05, 0.92, 1.2], fov: 38, roll: 0.05 },
    { f: 623, dur: 50, pos: [0.28, 1.33, 5.05], look: [0.05, 0.9, 1.2], fov: 36, roll: 0.065 },
  ],
  blackout: [
    { f: 623, dur: 0, pos: [0.62, 2.6, 9.7], look: [0.0, 1.8, 0.0], fov: 50, roll: 0.022 },
    { f: 678, dur: 50, pos: [0.34, 2.3, 7.3], look: [0.0, 1.68, 0.0], fov: 46, roll: -0.012 },
  ],
  notDie: [
    { f: 678, dur: 0, pos: [0.3, 1.56, 6.3], look: [0.35, 1.62, 0.2], fov: 46, roll: -0.022 },
    { f: 721, dur: 40, pos: [0.28, 1.58, 5.35], look: [0.35, 1.62, 0.2], fov: 43.5, roll: 0.012 },
  ],
  flips: [
    { f: 721, dur: 0, pos: [-0.3, 1.44, 4.35], look: [-0.3, 1.16, 0.1], fov: 43, roll: 0.014 },
    { f: 758, dur: 32, pos: [0.2, 1.68, 6.55], look: [0.0, 1.72, 0.0], fov: 47, roll: -0.028 },
    { f: 771, dur: 13, pos: [0.22, 1.7, 6.66], look: [0.0, 1.74, 0.0], fov: 47, roll: -0.026 },
  ],
  finale: [
    { f: 771, dur: 0, pos: [-0.32, 2.15, 7.85], look: [0.0, 1.84, -0.1], fov: 46, roll: 0.02 },
    { f: 824, dur: 48, pos: [-0.12, 2.05, 7.4], look: [0.0, 1.86, -0.1], fov: 45, roll: 0.0 },
  ],
};

// camera impacts: short alternating kicks that decay in 7 frames (button slams, ticket pop, door burst, FREE hit)
const KICKS: [number, number][] = [
  [32, 0.55], [170, 0.7], [438, 0.35], [528, 0.45], [727, 0.8], [734, 1.35], [795, 1.25],
];
export const kickAt = (f: number) => {
  let a = 0;
  for (const [f0, g] of KICKS) {
    const n = f - f0;
    if (n >= 0 && n < 8) a += g * (n % 2 ? -1 : 1) * (1 - n / 8) ** 1.5;
  }
  return a;
};
export const camAt = (f: number): Cam => {
  const s = shotAt(f), c = keyCam(CAMS[s.name], f);
  const k = kickAt(f);
  if (!k) return c;
  const dx = c.look[0] - c.pos[0], dy = c.look[1] - c.pos[1], dz = c.look[2] - c.pos[2];
  const L = Math.hypot(dx, dy, dz), h = Math.hypot(dx, dz) || 1;
  const m = 0.011 * L * k;
  return { ...c, look: [c.look[0] - (dz / h) * m, c.look[1] + 0.7 * m, c.look[2] + (dx / h) * m], roll: c.roll + k * 0.006 };
};

// ---------------- lens (DOF) ----------------
type DofDef = { a: number; b: number; cInf: number; focus: V3 };
const DOF: DofDef[] = [
  { a: 0, b: 44, cInf: 10, focus: [-1.05, 1.2, 0.6] },
  { a: 44, b: 96, cInf: 13, focus: [1.02, 1.45, 0.1] },
  { a: 96, b: 128, cInf: 12, focus: [1.0, 2.3, 0.1] },
  { a: 128, b: 157, cInf: 12, focus: [1.03, 1.6, 0.1] },
  { a: 157, b: 191, cInf: 12, focus: [-0.5, 1.34, 0.1] },
  { a: 191, b: 303, cInf: 2.2, focus: [0, 2.2, 0.0] },
  { a: 303, b: 346, cInf: 12, focus: [-3.35, 1.3, 0.3] },
  { a: 346, b: 383, cInf: 12, focus: [-4.45, 1.3, 0.3] },
  { a: 383, b: 429, cInf: 9, focus: [3.9, 1.0, 1.22] },
  { a: 429, b: 481, cInf: 11, focus: [-1.0, 1.15, 1.0] },
  { a: 481, b: 566, cInf: 12, focus: [1.12, 1.8, 0.1] },
  { a: 566, b: 623, cInf: 14, focus: [0.05, 1.25, 1.2] },
  { a: 623, b: 678, cInf: 4, focus: [0, 1.8, 0.0] },
  { a: 678, b: 721, cInf: 9, focus: [0.1, 1.6, 1.4] },
  { a: 721, b: 771, cInf: 5, focus: [0.0, 1.5, 0.4] },
  { a: 771, b: 840, cInf: 0, focus: [0.0, 1.8, 0.0] },
];
export const dofAt = (f: number) => DOF.find((d) => f >= d.a && f < d.b) ?? DOF[DOF.length - 1];

// ---------------- grade preset per shot ----------------
export type GradeName = "neon" | "punch" | "amber" | "cold" | "warm" | "noir" | "finale";
export type GradeSel = { name: GradeName; name2?: GradeName; t?: number };
export const gradeAt = (f: number): GradeSel => {
  const s = shotAt(f);
  switch (s.name) {
    case "hookA": return { name: "neon" };
    case "hookB": return { name: "amber" };
    case "noChef": case "noWaiter": case "oneButton": return { name: "punch" };
    case "scale": return { name: "neon" };
    case "coffee": case "corn": return { name: "punch" };
    case "winter": return { name: "cold", name2: "warm", t: clamp01((f - 403) / 14) };
    case "ticket": case "cook": return { name: "warm" };
    case "twist": { const k = clamp01((f - 578) / 20); return k > 0 ? { name: "neon", name2: "noir", t: k } : { name: "neon" }; }
    case "blackout": case "notDie": return { name: "noir" };
    case "flips": { const k = clamp01((f - 730) / 14); return k > 0 ? { name: "noir", name2: "warm", t: k } : { name: "noir" }; }
    case "finale": return { name: "finale" };
  }
};

// ---------------- captions (phrase chunks, burned in by Remotion DOM) ----------------
export type Cap = { a: number; b: number; text: string; count?: boolean };
export const CAPTIONS: Cap[] = [
  { a: 0, b: 28, text: "In Japan" },
  { a: 28, b: 43, text: "you can order" },
  { a: 43, b: 62, text: "a hot bowl" },
  { a: 62, b: 76, text: "of ramen" },
  { a: 76, b: 96, text: "from a wall" },
  { a: 97, b: 127, text: "No chef." },
  { a: 128, b: 157, text: "No waiter." },
  { a: 157, b: 191, text: "Just one button." },
  { a: 191, b: 222, text: "Over 4,000,000", count: true },
  { a: 222, b: 243, text: "vending machines" },
  { a: 243, b: 281, text: "turn every street" },
  { a: 281, b: 303, text: "into a restaurant —" },
  { a: 303, b: 347, text: "piping-hot coffee" },
  { a: 347, b: 383, text: "sweet corn soup" },
  { a: 384, b: 412, text: "even canned oden" },
  { a: 412, b: 429, text: "in winter" },
  { a: 429, b: 451, text: "Some machines" },
  { a: 451, b: 483, text: "hand you a ticket..." },
  { a: 483, b: 505, text: "and a cook" },
  { a: 505, b: 522, text: "behind the glass" },
  { a: 522, b: 537, text: "slides out" },
  { a: 537, b: 567, text: "a steaming bowl" },
  { a: 567, b: 584, text: "But here's what" },
  { a: 584, b: 623, text: "nobody expects:" },
  { a: 623, b: 643, text: "When a disaster" },
  { a: 643, b: 678, text: "knocks out the power," },
  { a: 678, b: 721, text: "the machine doesn't die." },
  { a: 721, b: 755, text: "It flips open." },
  { a: 755, b: 795, text: "And serves everything..." },
];
export const captionAt = (f: number) => CAPTIONS.find((c) => f >= c.a && f < c.b);

// ---------------- story beats shared by world + overlays ----------------
export const HERO = { h: 1.74 };
export const DOOR_OPEN0 = 732, DOOR_OPEN1 = 758;
export const doorAngle = (f: number) => 2.05 * easeOutBack((f - DOOR_OPEN0) / (DOOR_OPEN1 - DOOR_OPEN0));
/** blackout wave: far objects die first (f 626..668), relight wave near->far during the finale (f 760..796) */
export const dimFar = (f: number) => {
  const s = shotAt(f);
  if (s.name === "blackout") return clamp01((f - 630) / 34);
  if (s.name === "notDie" || s.name === "twist") return f > 600 ? 1 : 0;
  if (s.name === "flips") return 1 - clamp01((f - 730) / 16) * 0.35;
  if (s.name === "finale") return 1 - clamp01((f - 758) / 34);
  return 0;
};
/** hero jump hill (frames) for the finale cheer */
export const heroJump = (f: number) => (f < 782 || f > 812 ? 0 : Math.sin(((f - 782) / 30) * Math.PI));
