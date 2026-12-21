// 2D canvas art for the vending-machine short: original bean-head cast, diegetic props and ink VFX icons.
// Design space for characters: 600 x 1000 units (soles at y = 985). Thick plum ink outlines, flat fills + painted crescents.
import { Pen, mul } from "../bridge/toon";

export const INK = "#241726";
export const CREAM = "#fff4e6";

export type P2 = [number, number];
export type C3 = [string, string, string];

export const roundRectPts = (x: number, y: number, w: number, h: number, r: number, n = 6): P2[] => {
  const pts: P2[] = [];
  const corners: [number, number, number, number][] = [
    [x + w - r, y + r, -Math.PI / 2, 0], [x + w - r, y + h - r, 0, Math.PI / 2],
    [x + r, y + h - r, Math.PI / 2, Math.PI], [x + r, y + r, Math.PI, Math.PI * 1.5],
  ];
  for (const [cx, cy, a0, a1] of corners) {
    for (let i = 0; i <= n; i++) {
      const a = a0 + ((a1 - a0) * i) / n;
      pts.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]);
    }
  }
  return pts;
};
export const ellPts = (cx: number, cy: number, rx: number, ry: number, n = 48, rot = 0): P2[] => {
  const pts: P2[] = [], c = Math.cos(rot), s = Math.sin(rot);
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2, x = Math.cos(a) * rx, y = Math.sin(a) * ry;
    pts.push([cx + x * c - y * s, cy + x * s + y * c]);
  }
  return pts;
};
const starPts = (cx: number, cy: number, R: number, r: number, n = 4, rot = -Math.PI / 2): P2[] => {
  const pts: P2[] = [];
  for (let i = 0; i < n * 2; i++) {
    const a = rot + (i * Math.PI) / n, rr = i % 2 ? r : R;
    pts.push([cx + Math.cos(a) * rr, cy + Math.sin(a) * rr]);
  }
  return pts;
};
export const quadPts = (a: P2, c: P2, b: P2, n = 12): P2[] => {
  // quadratic curve a -> b with control c
  const pts: P2[] = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n, s = 1 - t;
    pts.push([s * s * a[0] + 2 * s * t * c[0] + t * t * b[0], s * s * a[1] + 2 * s * t * c[1] + t * t * b[1]]);
  }
  return pts;
};

// ---------------- hero (original brand character: teal beanie, mustard raincoat, red scarf) ----------------
export type HeroExpr = "neutral" | "happy" | "star" | "shock" | "worried" | "closed" | "determined" | "cheer";
export type HeroPose = "stand" | "press" | "hold" | "cheer" | "shiver" | "hug" | "back" | "backwalk" | "walk" | "wave";
export type HeroOpts = { expr?: HeroExpr; pose?: HeroPose; walk?: number; armR?: P2[]; armL?: P2[]; blink?: number };

const COAT: C3 = ["#ffc63a", "#de8b1e", "#ffd869"];
const BEANIE: C3 = ["#2cc4b4", "#128a86", "#58e0d0"];
const SCARF: C3 = ["#ec4b40", "#b22a2c", "#ff7360"];
const SKIN: C3 = ["#fff4e6", "#f0d3c2", "#fffaf2"];

const drawFace = (p: Pen, expr: HeroExpr, blink = 0) => {
  const g = p.g;
  const ink = INK;
  const eyeY = 302, lx = 246, rx = 354;
  const brows = (ang: number, dy = 0) => {
    p.stroke([[lx - 34, 248 + dy + ang * -14], [lx + 22, 248 + dy + ang * 14]], 11, ink);
    p.stroke([[rx - 22, 248 + dy + ang * 14], [rx + 34, 248 + dy + ang * -14]], 11, ink);
  };
  const openMouth = (w: number, h: number, y = 352) => {
    p.ell(300, y + h * 0.35, w, h, "#5a1e28", 12);
    g.save(); g.beginPath(); g.ellipse(300, y + h * 0.35, w - 7, h - 7, 0, 0, Math.PI * 2); g.clip();
    p.ell(300, y + h * 0.35 + h * 0.62, w * 0.72, h * 0.5, "#f0787f", 0);
    g.restore();
  };
  switch (expr) {
    case "neutral":
      if (blink > 0.5) { p.stroke([[lx - 22, eyeY], [lx + 22, eyeY]], 11); p.stroke([[rx - 22, eyeY], [rx + 22, eyeY]], 11); }
      else { p.dot(lx, eyeY, 16, ink); p.dot(rx, eyeY, 16, ink); }
      p.stroke(quadPts([276, 354], [300, 376], [324, 354]), 11, ink);
      break;
    case "happy": case "closed":
      p.arc(lx, eyeY + 6, 27, 20, 195, 345, 12, ink); p.arc(rx, eyeY + 6, 27, 20, 195, 345, 12, ink);
      if (expr === "happy") openMouth(48, 34);
      else p.stroke(quadPts([272, 350], [300, 372], [328, 350]), 12, ink);
      break;
    case "star":
      p.poly(starPts(lx, eyeY, 42, 16, 4), "#ffe14d", 12);
      p.poly(starPts(rx, eyeY, 42, 16, 4), "#ffe14d", 12);
      p.dot(lx, eyeY, 7, ink); p.dot(rx, eyeY, 7, ink);
      openMouth(54, 38, 348);
      break;
    case "shock":
      p.ell(lx, eyeY, 42, 44, "#ffffff", 13); p.ell(rx, eyeY, 42, 44, "#ffffff", 13);
      p.dot(lx + 4, eyeY + 4, 11, ink); p.dot(rx - 2, eyeY + 4, 11, ink);
      brows(0.6, -24);
      p.ell(300, 372, 30, 40, "#4a1822", 12);
      p.ell(300, 388, 16, 13, "#f0787f", 0);
      break;
    case "worried":
      p.dot(lx, eyeY, 15, ink); p.dot(rx, eyeY, 15, ink);
      p.stroke([[lx - 34, 254], [lx + 22, 236]], 11, ink);
      p.stroke([[rx - 22, 236], [rx + 34, 254]], 11, ink);
      p.stroke([[276, 362], [288, 350], [300, 362], [312, 350], [324, 362]], 11, ink);
      break;
    case "determined":
      p.dot(lx, eyeY, 16, ink); p.dot(rx, eyeY, 16, ink);
      p.stroke([[lx - 36, 240], [lx + 24, 260]], 12, ink);
      p.stroke([[rx - 24, 260], [rx + 36, 240]], 12, ink);
      p.stroke(quadPts([268, 360], [300, 382], [338, 348]), 12, ink);
      break;
    case "cheer":
      p.poly(starPts(lx, eyeY, 36, 14, 4), "#ffe14d", 11);
      p.poly(starPts(rx, eyeY, 36, 14, 4), "#ffe14d", 11);
      openMouth(58, 42, 344);
      break;
  }
};

const drawArm = (p: Pen, pts: P2[], sleeve = COAT[0], hand = true) => {
  p.line(pts, sleeve, 38, true);
  // cuff ink tick
  if (hand) {
    const e = pts[pts.length - 1], pr = pts[pts.length - 2];
    const a = Math.atan2(e[1] - pr[1], e[0] - pr[0]);
    const hx = e[0] + Math.cos(a) * 16, hy = e[1] + Math.sin(a) * 16;
    p.ell(hx, hy, 34, 34, SKIN[0], 14);
    p.shadedFill(ellPts(hx, hy, 32, 32), SKIN[0], SKIN[1], -2.2, 32, 0.5, 0.8, 1.3);
  }
};

/** Draw the hero bean onto any 2D context (design space 600 x 1000). */
export const drawHero = (g: CanvasRenderingContext2D, o: HeroOpts = {}) => {
  const p = new Pen(g);
  p.ol = 16;
  const expr = o.expr ?? "happy", pose = o.pose ?? "stand";
  const w = o.walk ?? 0;
  const back = pose === "back" || pose === "backwalk";
  const swing = 26 * Math.sin(w), lift = 12 * Math.abs(Math.sin(w));

  // legs + shoes (behind coat)
  const legPts = (side: -1 | 1): P2[] => {
    const hipX = 300 + side * 46, footX = hipX + side * 6 + (pose === "walk" || pose === "backwalk" ? side * -swing : 0);
    const liftY = pose === "walk" || pose === "backwalk" ? (side * Math.cos(w) > 0.3 ? lift : 0) : 0;
    return [[hipX, 680], [footX + side * 4, 838], [footX, 930 - liftY]];
  };
  for (const side of [-1, 1] as const) {
    const pts = legPts(side);
    p.line(pts, "#3a3f63", 30, true);
    const foot = pts[2];
    p.ell(foot[0] + side * 16, foot[1] + 26, 66, 36, "#f8f1e4", 15);
    p.shadedFill(ellPts(foot[0] + side * 16, foot[1] + 26, 64, 34), "#f8f1e4", "#dccfc0", -2.2, 64, 0.45, 0.7, 1.25);
  }

  // coat (rounded trapezoid)
  const coat: P2[] = [[196, 466], [300, 448], [404, 466], [438, 560], [452, 700], [430, 728], [170, 728], [148, 700], [162, 560]];
  const coatPts = [...quadPts([196, 466], [160, 520], [148, 700], 8), [170, 728], [430, 728], ...quadPts([452, 700], [440, 520], [404, 466], 8), [300, 448]];
  // use rounded shape via many points
  const cpts: P2[] = [
    [205, 470], [300, 452], [395, 470], ...quadPts([395, 470], [448, 520], [452, 640], 6), [452, 696],
    ...quadPts([452, 710], [420, 732], [380, 732], 5), [220, 732], ...quadPts([220, 732], [180, 732], [148, 710], 5),
    [148, 640], ...quadPts([148, 640], [152, 520], [205, 470], 6),
  ];
  void coat;
  p.shadedFill(cpts, COAT[0], COAT[1], -2.2, 150, 0.42, 0.95, 1.28);
  p.poly(cpts, null, 16);
  if (!back) {
    // zip + pockets + hem rib
    p.stroke([[300, 470], [300, 726]], 10, INK);
    p.stroke([[238, 620], [278, 620]], 9, "#c47a18");
    p.stroke([[322, 620], [362, 620]], 9, "#c47a18");
    p.stroke([[178, 706], [422, 706]], 8, "#c47a18");
  } else {
    p.stroke([[300, 470], [300, 726]], 9, "#c47a18");
    // backpack
    const bp = roundRectPts(206, 500, 188, 196, 42);
    p.shadedFill(bp, "#2cc4b4", "#128a86", -2.2, 96, 0.4, 0.8, 1.28);
    p.poly(bp, null, 15);
    p.poly(roundRectPts(238, 560, 124, 86, 24), "#1aa39a", 11);
  }

  // scarf
  if (!back) p.line([[214, 478], [176, 560], [204, 628]], SCARF[0], 44, true);
  else p.line([[350, 470], [398, 540], [372, 612]], SCARF[0], 44, true);
  const scarfWrap = ellPts(300, 462, 128, 44);
  g.save();
  g.beginPath(); scarfWrap.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath();
  const sgr = g.createLinearGradient(0, 420, 0, 506); sgr.addColorStop(0, SCARF[2]); sgr.addColorStop(0.35, SCARF[0]); sgr.addColorStop(1, SCARF[1]);
  g.fillStyle = sgr; g.fill();
  g.restore();
  p.poly(scarfWrap, null, 15);
  p.stroke([[248, 446], [262, 478]], 7, SCARF[1]);
  p.stroke([[300, 440], [300, 486]], 7, SCARF[1]);

  // head
  const head = ellPts(300, 296, 160, 150);
  p.shadedFill(head, SKIN[0], SKIN[1], -2.2, 160, 0.45, 0.85, 1.32);
  p.poly(head, null, 17);

  // beanie
  const band = roundRectPts(136, 214, 328, 66, 30);
  const dome: P2[] = [...ellPts(300, 244, 162, 132, 36, 0).filter(([, y]) => y <= 250), ...quadPts([462, 246], [300, 170], [138, 246], 10)];
  p.shadedFill(dome, BEANIE[0], BEANIE[1], -2.2, 165, 0.4, 0.85, 1.32);
  p.poly(dome, null, 17);
  p.shadedFill(band, BEANIE[2], BEANIE[0], -2.2, 120, 0.42, 0.8, 1.3);
  p.poly(band, null, 16);
  for (let i = 0; i < 7; i++) p.stroke([[174 + i * 42, 232], [174 + i * 42, 268]], 7, BEANIE[1]);
  p.ell(300, 84, 52, 50, "#ffe07a", 16);
  p.shadedFill(ellPts(300, 84, 48, 46), "#ffe07a", "#e8a83c", -2.2, 48, 0.45, 0.7, 1.3);

  // face
  if (!back) drawFace(p, expr, o.blink ?? 0);
  else {
    // nape tuft + beanie back seam
    p.stroke([[262, 420], [300, 432], [338, 420]], 11, INK);
  }

  // arms
  const shL: P2 = [190, 508], shR: P2 = [410, 508];
  const walkArm = (side: -1 | 1): P2[] => {
    const sw = (pose === "walk" || pose === "backwalk" ? 34 * Math.sin(w) * side : 0);
    return [[side < 0 ? shL[0] : shR[0], 508], [side < 0 ? 136 : 464 + sw * 0.2, 610], [side < 0 ? 128 - sw * 0.4 : 472 - sw * 0.4, 702]];
  };
  const A = (a: P2, b: P2, c: P2): P2[] => [a, b, c];
  const slx = shL[0], srx = shR[0];
  let armL: P2[], armR: P2[];
  switch (pose) {
    case "press": armL = walkArm(-1); armR = o.armR ?? A([srx, 508], [498, 432], [586, 300]); break;
    case "hold": armL = walkArm(-1); armR = o.armR ?? A([srx, 508], [506, 548], [522, 356]); break;
    case "cheer": armL = o.armL ?? A([slx, 500], [118, 400], [86, 286]); armR = o.armR ?? A([srx, 500], [482, 400], [514, 286]); break;
    case "wave": armL = walkArm(-1); armR = A([srx, 508], [496, 420], [512, 290]); break;
    case "shiver": armL = A([slx, 508], [228, 566], [282, 624]); armR = A([srx, 508], [372, 566], [318, 624]); break;
    case "hug": armL = A([slx, 508], [242, 580], [300, 606]); armR = A([srx, 508], [358, 580], [300, 606]); break;
    case "walk": case "backwalk": armL = walkArm(-1); armR = walkArm(1); break;
    default: armL = walkArm(-1); armR = walkArm(1);
  }
  drawArm(p, armL);
  drawArm(p, armR);
};

/** simplified back view is the same drawHero with pose 'back' | 'backwalk' (handled above) */

// ---------------- cook (hachimaki, navy happi coat, red trim) ----------------
export type CookExpr = "happy" | "smile" | "wink" | "shock";
export type CookPose = "down" | "wave" | "slide" | "cheer";
export const drawCook = (g: CanvasRenderingContext2D, expr: CookExpr = "happy", pose: CookPose = "down") => {
  const p = new Pen(g);
  p.ol = 16;
  const COOK_SKIN = "#ffe9d2";
  // legs behind (navy) + sandals
  for (const side of [-1, 1] as const) {
    p.line([[300 + side * 42, 700], [300 + side * 46, 930]], "#33406b", 30, true);
    p.ell(300 + side * 50, 960, 58, 28, "#f4e8d4", 14);
  }
  // happi coat
  const cpts: P2[] = [
    [204, 470], [300, 452], [396, 470], ...quadPts([396, 470], [452, 525], [460, 660], 6), [460, 722],
    [140, 722], [140, 660], ...quadPts([140, 660], [148, 525], [204, 470], 6),
  ];
  p.shadedFill(cpts, "#31509a", "#1f3266", -2.2, 160, 0.42, 0.95, 1.28);
  p.poly(cpts, null, 16);
  // red lapel trim + apron
  p.poly([[252, 462], [300, 600], [348, 462], [322, 456], [300, 528], [278, 456]], "#e84a3f", 11);
  p.poly(roundRectPts(206, 660, 188, 68, 16), "#fff1dc", 12);
  p.stroke([[255, 652], [255, 730]], 8, "#e8d6bd"); p.stroke([[345, 652], [345, 730]], 8, "#e8d6bd");
  // head
  const head = ellPts(300, 296, 158, 148);
  p.shadedFill(head, COOK_SKIN, "#f1cdb4", -2.2, 158, 0.45, 0.85, 1.32);
  p.poly(head, null, 17);
  // hachimaki band
  const band = roundRectPts(142, 222, 316, 58, 26);
  p.shadedFill(band, "#fffaf0", "#e3d8c8", -2.2, 120, 0.42, 0.8, 1.3);
  p.poly(band, null, 15);
  p.ell(300, 250, 22, 22, "#e84a3f", 9);
  // knot tails
  p.line([[452, 244], [512, 208], [548, 226]], "#fffaf0", 30, true);
  p.line([[452, 258], [520, 276], [552, 252]], "#fffaf0", 26, true);
  // face
  const eyeY = 316, lx = 248, rx = 352;
  if (expr === "smile") {
    p.arc(lx, eyeY, 25, 18, 195, 345, 12, INK); p.arc(rx, eyeY, 25, 18, 195, 345, 12, INK);
    p.stroke(quadPts([274, 362], [300, 384], [326, 362]), 12, INK);
  } else if (expr === "wink") {
    p.dot(lx, eyeY, 15, INK); p.arc(rx, eyeY + 4, 26, 18, 195, 345, 12, INK);
    p.ell(300, 372, 40, 30, "#5a1e28", 12);
    p.ell(300, 392, 24, 14, "#f0787f", 0);
  } else if (expr === "shock") {
    p.ell(lx, eyeY, 38, 40, "#fff", 12); p.ell(rx, eyeY, 38, 40, "#fff", 12);
    p.dot(lx, eyeY, 10, INK); p.dot(rx, eyeY, 10, INK);
    p.ell(300, 378, 26, 34, "#4a1822", 12);
  } else {
    p.arc(lx, eyeY + 4, 26, 19, 195, 345, 12, INK); p.arc(rx, eyeY + 4, 26, 19, 195, 345, 12, INK);
    p.ell(300, 368, 46, 32, "#5a1e28", 12);
    p.ell(300, 388, 28, 17, "#f0787f", 0);
  }
  // arms (happi sleeves)
  const shL: P2 = [192, 512], shR: P2 = [408, 512];
  let armL: P2[] = [[shL[0], 512], [128, 620], [120, 716]];
  let armR: P2[] = [[shR[0], 512], [472, 620], [480, 716]];
  if (pose === "wave") armR = [[shR[0], 512], [500, 430], [500, 300]];
  if (pose === "slide") armR = [[shR[0], 512], [500, 600], [566, 672]];
  if (pose === "cheer") { armL = [[shL[0], 512], [104, 420], [78, 296]]; armR = [[shR[0], 512], [496, 420], [522, 296]]; }
  for (const arm of [armL, armR]) {
    p.line(arm, "#31509a", 40, true);
    const e = arm[arm.length - 1];
    p.ell(e[0] + (e[0] < 300 ? -8 : 8), e[1] + 12, 32, 32, COOK_SKIN, 14);
  }
};

// ---------------- diegetic props ----------------
/** Big steaming ramen bowl, 560 x 440, centered. */
export const drawBowl = (g: CanvasRenderingContext2D) => {
  const p = new Pen(g);
  p.ol = 14;
  // broth + noodles surface
  p.ell(280, 208, 208, 56, "#f2b24a", 14);
  p.ell(280, 200, 196, 48, "#f8c35c", 0);
  // noodles swirl
  for (let i = 0; i < 4; i++) {
    const y = 182 + i * 14;
    p.stroke(quadPts([140 + i * 12, y], [280, y - 26 + i * 4], [420 - i * 8, y + 6], 12), 9, "#ffe39a");
  }
  // toppings: egg, nori, chashu, scallions
  p.ell(196, 186, 46, 30, "#fff6e2", 10); p.ell(196, 188, 20, 14, "#ffb52e", 0);
  p.poly([[318, 150], [378, 138], [392, 208], [332, 220]], "#21384a", 10);
  p.poly([[336, 162], [368, 156], [376, 196], [344, 204]], "#2d5a3c", 0);
  p.ell(262, 212, 54, 26, "#c97544", 10); p.ell(262, 210, 38, 14, "#e09560", 0);
  for (let i = 0; i < 6; i++) p.dot(350 + i * 16 - (i % 2) * 8, 174 + (i % 3) * 12, 8, "#66d36e");
  // bowl body
  const bowlPts: P2[] = [[52, 210], [508, 210], ...quadPts([508, 210], [480, 400], [300, 412], 14), ...quadPts([300, 412], [120, 400], [52, 210], 14)];
  p.shadedFill(bowlPts, "#e8483f", "#9c1f2c", -2.2, 220, 0.42, 0.85, 1.3);
  p.poly(bowlPts, null, 16);
  // cream stripe + wave
  p.stroke([[88, 252], [472, 252]], 16, "#fff1dc");
  for (let i = 0; i < 6; i++) p.arc(120 + i * 62, 320, 28, 18, 0, 175, 10, "#fff1dc");
  // rim
  p.ell(280, 210, 224, 34, "#fff1dc", 15);
  p.ell(280, 208, 196, 24, "#f6b54e", 0);
  // foot
  p.poly(roundRectPts(226, 404, 108, 30, 12), "#8f1c29", 13);
  // chopsticks
  p.line([[420, 150], [540, 60]], "#d9a066", 14, true);
  p.line([[440, 166], [556, 92]], "#d9a066", 14, true);
};

export type CanKind = "coffee" | "corn" | "oden";
/** Can sprite 300 x 460 centered. */
export const drawCan = (g: CanvasRenderingContext2D, kind: CanKind) => {
  const p = new Pen(g);
  p.ol = 13;
  const theme: Record<CanKind, { body: C3; band: string; title: string; sub: string; accent: string }> = {
    coffee: { body: ["#2c5fb8", "#1a3572", "#4a86e8"], band: "#f2a23c", title: "COFFEE", sub: "HOT • 100%", accent: "#fff3dc" },
    corn: { body: ["#ffd44a", "#e09a1e", "#ffe98a"], band: "#fff3d6", title: "CORN", sub: "SOUP • SWEET", accent: "#fff8e8" },
    oden: { body: ["#e8483f", "#9c1f2c", "#ff7060"], band: "#fff1dc", title: "ODEN", sub: "HOT • WINTER", accent: "#fff1dc" },
  };
  const t = theme[kind];
  // body
  const bodyPts = roundRectPts(46, 66, 208, 330, 34);
  p.shadedFill(bodyPts, t.body[0], t.body[1], -2.2, 130, 0.42, 0.82, 1.3);
  p.poly(bodyPts, null, 15);
  // highlight stripe
  p.stroke([[84, 110], [84, 352]], 16, t.body[2]);
  // band
  p.poly(roundRectPts(46, 196, 208, 92, 0), t.band, 0);
  p.stroke([[46, 196], [254, 196]], 9, INK); p.stroke([[46, 288], [254, 288]], 9, INK);
  // title text
  g.save();
  g.font = '800 44px "Baloo 2", Nunito, sans-serif';
  g.textAlign = "center"; g.textBaseline = "middle";
  g.lineWidth = 10; g.strokeStyle = INK; g.lineJoin = "round"; g.fillStyle = kind === "corn" ? "#58320c" : "#fff8ec";
  g.strokeText(t.title, 150, 242); g.fillText(t.title, 150, 242);
  g.font = '700 22px "Baloo 2", Nunito, sans-serif';
  g.lineWidth = 6; g.fillStyle = INK === "#241726" ? "#3a2330" : "#3a2330";
  g.strokeStyle = "transparent";
  g.fillStyle = kind === "coffee" ? "#ffe9b8" : kind === "corn" ? "#7a4a12" : "#7a1d22";
  g.fillText(t.sub, 150, 318);
  g.restore();
  // top lid + pull tab
  p.ell(150, 66, 108, 26, "#d6dbe4", 14);
  p.ell(150, 62, 76, 15, "#aab3c0", 9);
  p.ell(176, 58, 26, 10, "#eef2f6", 8);
  // icon on body top
  if (kind === "coffee") {
    p.ell(150, 140, 44, 30, "#f7e6c4", 10); p.ell(150, 140, 26, 16, "#6c3a17", 0);
  } else if (kind === "corn") {
    p.ell(150, 138, 40, 32, "#ffe14d", 10);
    for (let i = 0; i < 5; i++) p.dot(128 + (i % 3) * 22, 126 + Math.floor(i / 3) * 22, 8, "#e8a51e");
    p.poly([[150, 106], [186, 132], [150, 116], [114, 132]], "#5fb85c", 8);
  } else {
    // oden skewer icons: egg, daikon, fishcake
    p.ell(118, 142, 24, 22, "#fff3dc", 9); p.ell(118, 142, 11, 10, "#ffc63a", 0);
    p.poly(ellPts(160, 132, 26, 22), "#f7e3c0", 9);
    p.poly([[182, 122], [216, 150], [182, 162], [172, 142]], "#f7f7f7", 9);
    p.stroke([[96, 112], [214, 168]], 7, "#c98a4a");
  }
  // bottom rim
  p.poly(roundRectPts(50, 380, 200, 22, 10), t.body[1], 12);
};

/** Ticket 300 x 420 centered: paper ticket with red stamp and big number. */
export const drawTicket = (g: CanvasRenderingContext2D) => {
  const p = new Pen(g);
  p.ol = 13;
  const pts: P2[] = [[42, 60], [258, 60], [258, 352], [248, 368], [258, 384], [42, 384]];
  void pts;
  const paper = roundRectPts(48, 54, 204, 316, 18);
  p.shadedFill(paper, "#fff8ea", "#e8d8bd", -2.2, 140, 0.42, 0.85, 1.3);
  p.poly(paper, null, 14);
  // header band
  p.poly(roundRectPts(48, 54, 204, 72, 18), "#e8483f", 0);
  p.stroke([[48, 126], [252, 126]], 8, INK);
  g.save();
  g.textAlign = "center"; g.textBaseline = "middle";
  g.font = '800 40px "Baloo 2", Nunito, sans-serif';
  g.fillStyle = "#fff8ec"; g.fillText("RAMEN", 150, 94);
  g.fillStyle = INK; g.font = '800 108px "Baloo 2", Nunito, sans-serif';
  g.fillText("01", 150, 214);
  g.font = '700 26px "Baloo 2", Nunito, sans-serif';
  g.fillStyle = "#5c4452"; g.fillText("ONE BOWL", 150, 294);
  g.strokeStyle = "rgba(232,72,63,0.9)"; g.lineWidth = 5;
  g.beginPath(); g.ellipse(150, 332, 58, 20, -0.08, 0, Math.PI * 2); g.stroke();
  g.font = '800 20px "Baloo 2", Nunito, sans-serif'; g.fillStyle = "rgba(232,72,63,0.92)";
  g.fillText("HOT • ¥200", 150, 334);
  g.restore();
  // perforation dots
  for (let i = 0; i < 10; i++) p.dot(58, 344 + (i % 2) * 8, 3.5, "#b8a68c");
};

/** Hero arm + hand (enters frame for button presses), 520 x 620; hand at top-right pointing. */
export const drawArmSprite = (g: CanvasRenderingContext2D) => {
  const p = new Pen(g);
  p.ol = 16;
  p.line([[70, 590], [190, 470], [330, 350]], "#ffc63a", 56, true);
  p.stroke([[112, 540], [176, 500]], 12, "#de8b1e");
  p.line([[340, 340], [390, 250]], SKIN[0], 48, true);
  // index finger pointing up
  p.line([[418, 252], [470, 132]], SKIN[0], 40, true);
  p.ell(386, 280, 62, 56, SKIN[0], 15);
  p.shadedFill(ellPts(386, 280, 59, 53), SKIN[0], "#f0d3c2", -2.2, 60, 0.45, 0.8, 1.3);
};

// ---------------- VFX icons ----------------
export const drawRing = (g: CanvasRenderingContext2D) => {
  // hand-drawn double highlight ring, 400 x 400
  g.lineCap = "round"; g.lineJoin = "round";
  const ring = (r: number, w: number, col: string, start: number, sweep: number) => {
    g.beginPath();
    for (let i = 0; i <= 44; i++) {
      const a = start + (sweep * i) / 44, rr = r + 5 * Math.sin(a * 3.1);
      const x = 200 + Math.cos(a) * rr, y = 200 + Math.sin(a) * rr * 0.94;
      if (i) g.lineTo(x, y); else g.moveTo(x, y);
    }
    g.lineWidth = w + 16; g.strokeStyle = INK; g.stroke();
    g.lineWidth = w; g.strokeStyle = col; g.stroke();
  };
  ring(150, 26, "#ffe14d", -2.4, Math.PI * 1.9);
  ring(132, 12, "#fff3a0", -1.7, Math.PI * 0.8);
};

export const drawCross = (g: CanvasRenderingContext2D) => {
  // bold red X stamp, 320 x 320
  const p = new Pen(g);
  p.line([[62, 62], [258, 258]], "#e8483f", 46, true);
  p.line([[258, 62], [62, 258]], "#e8483f", 46, true);
};

export const drawMark = (g: CanvasRenderingContext2D, ch: "!" | "?") => {
  g.save();
  g.textAlign = "center"; g.textBaseline = "middle";
  g.font = '800 300px "Baloo 2", Nunito, sans-serif';
  g.lineJoin = "round"; g.lineCap = "round";
  g.lineWidth = 46; g.strokeStyle = INK; g.strokeText(ch, 150, 170);
  g.lineWidth = 20; g.strokeStyle = "#ffd93d"; g.strokeText(ch, 150, 170);
  g.fillStyle = "#ffd93d"; g.fillText(ch, 150, 170);
  g.restore();
};

export const drawSparkle = (g: CanvasRenderingContext2D) => {
  const p = new Pen(g);
  p.poly(starPts(100, 100, 86, 20, 4), "#fff8d8", 10);
  p.poly(starPts(100, 100, 44, 12, 4), "#ffffff", 0);
};

export const drawStarYellow = (g: CanvasRenderingContext2D) => {
  const p = new Pen(g);
  p.poly(starPts(100, 100, 90, 32, 5), "#ffe14d", 12);
  p.poly(starPts(100, 100, 46, 18, 5, -Math.PI / 2), "#fff6b8", 0);
};

/** soft radial steam / glow dot (white -> transparent) */
export const drawSoftDot = (g: CanvasRenderingContext2D, size = 128) => {
  const gr = g.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(0.45, "rgba(255,255,255,0.55)"); gr.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = gr; g.fillRect(0, 0, size, size);
};

export const drawLantern = (g: CanvasRenderingContext2D, col: [string, string, string] = ["#ff5a3c", "#b8231f", "#ffb08a"]) => {
  const p = new Pen(g);
  p.ol = 12;
  p.stroke([[128, 18], [128, 56]], 10, INK);
  const body = ellPts(128, 138, 82, 96);
  p.shadedFill(body, col[0], col[1], -2.0, 92, 0.42, 0.85, 1.32);
  p.poly(body, null, 13);
  for (let i = -2; i <= 2; i++) p.arc(128, 138, 82, Math.abs(i) * 26 + 14, 20, 160, 6, col[1]);
  p.poly(roundRectPts(90, 34, 76, 26, 10), "#2a2030", 11);
  p.poly(roundRectPts(84, 220, 88, 28, 12), "#2a2030", 11);
  p.stroke([[128, 248], [128, 286]], 9, "#e8b04a");
  g.save(); g.textAlign = "center"; g.textBaseline = "middle"; g.font = '800 62px "Baloo 2", sans-serif';
  g.lineWidth = 10; g.strokeStyle = INK; g.fillStyle = col[2];
  g.strokeText("麺", 128, 140); g.fillText("麺", 128, 140);
  g.restore();
};

export const drawHeart = (g: CanvasRenderingContext2D) => {
  const p = new Pen(g);
  p.ol = 12;
  const pts: P2[] = [];
  for (let i = 0; i <= 40; i++) {
    const t = (i / 40) * Math.PI * 2;
    const x = 16 * Math.sin(t) ** 3, y = -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t));
    pts.push([120 + x * 6.2, 104 + y * 6.2]);
  }
  p.poly(pts, "#ff5a6e", 14);
};
