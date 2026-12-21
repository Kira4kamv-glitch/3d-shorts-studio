// Procedural canvas painters for the vending-alley set: sky, facades, hero ramen machine doors + marquee,
// regular vending machines, street ground, neon signs, the dynamic service window and the reveal interior.
import { drawBowl, drawCan, drawCook, drawHero, drawLantern, roundRectPts, INK, type C3 } from "./art";
import type { CanKind, CookExpr, CookPose, HeroExpr, HeroPose } from "./art";

const FONT = '"Baloo 2", "Nunito", sans-serif';

export const canvas2d = (w: number, h: number) => {
  const c = document.createElement("canvas");
  c.width = w; c.height = h;
  return c;
};

// cached character thumbnails (600x1000 design space at 2x = 1200x2000? keep 720x1200)
const charCache = new Map<string, HTMLCanvasElement>();
export const heroChar = (expr: HeroExpr, pose: HeroPose, extra = "") => {
  const key = `${expr}|${pose}|${extra}`;
  let c = charCache.get(key);
  if (!c) {
    c = canvas2d(720, 1200);
    const g = c.getContext("2d")!;
    g.setTransform(1.2, 0, 0, 1.2, 0, 0);
    drawHero(g, { expr, pose });
    charCache.set(key, c);
  }
  return c;
};
export const cookChar = (expr: CookExpr, pose: CookPose) => {
  const key = `cook|${expr}|${pose}`;
  let c = charCache.get(key);
  if (!c) {
    c = canvas2d(720, 1200);
    const g = c.getContext("2d")!;
    g.setTransform(1.2, 0, 0, 1.2, 0, 0);
    drawCook(g, expr, pose);
    charCache.set(key, c);
  }
  return c;
};
const bowlCache = new Map<string, HTMLCanvasElement>();
export const bowlImg = (scale = 1) => {
  const key = `bowl${scale}`;
  let c = bowlCache.get(key);
  if (!c) {
    c = canvas2d(560, 460); const g = c.getContext("2d")!; drawBowl(g); bowlCache.set(key, c);
  }
  return c;
};
const canCache = new Map<string, HTMLCanvasElement>();
export const canImg = (kind: CanKind) => {
  let c = canCache.get(kind);
  if (!c) {
    c = canvas2d(300, 460); const g = c.getContext("2d")!; drawCan(g, kind); canCache.set(kind, c);
  }
  return c;
};

export const rr = (g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) => {
  const p = roundRectPts(x, y, w, h, r);
  g.beginPath();
  p.forEach(([px, py], i) => (i ? g.lineTo(px, py) : g.moveTo(px, py)));
  g.closePath();
};
export const glow = (g: CanvasRenderingContext2D, x: number, y: number, r: number, col: string, a0: number) => {
  const gr = g.createRadialGradient(x, y, 0, x, y, r);
  gr.addColorStop(0, col.replace("ALPHA", String(a0)));
  gr.addColorStop(1, col.replace("ALPHA", "0"));
  g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2);
};
const rgba = (hex: string, a: number) => {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
};
export const neonText = (g: CanvasRenderingContext2D, text: string, x: number, y: number, size: number, fill: string, stroke = INK, lw = 10, font = FONT, weight = 800) => {
  g.save();
  g.font = `${weight} ${size}px ${font}`;
  g.textAlign = "center"; g.textBaseline = "middle"; g.lineJoin = "round"; g.lineCap = "round";
  if (stroke !== "none" && lw > 0) { g.lineWidth = lw; g.strokeStyle = stroke; g.strokeText(text, x, y); }
  g.fillStyle = fill; g.fillText(text, x, y);
  g.restore();
};

// ---------------- sky ----------------
export const paintSky = (g: CanvasRenderingContext2D, w: number, h: number) => {
  const gr = g.createLinearGradient(0, 0, 0, h);
  gr.addColorStop(0, "#0d0a2e"); gr.addColorStop(0.34, "#241557"); gr.addColorStop(0.58, "#5c2478");
  gr.addColorStop(0.76, "#c0467a"); gr.addColorStop(0.9, "#ff8a5c"); gr.addColorStop(1, "#ffc078");
  g.fillStyle = gr; g.fillRect(0, 0, w, h);
  // stars
  let s = 7;
  const rnd = () => { s = (s * 9301 + 49297) % 233280; return s / 233280; };
  for (let i = 0; i < 140; i++) {
    const x = rnd() * w, y = rnd() * h * 0.55, r = 1.5 + rnd() * 2.6;
    g.fillStyle = `rgba(255,245,220,${0.35 + rnd() * 0.6})`;
    g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
  }
  // crescent moon
  glow(g, w * 0.76, h * 0.16, 150, "rgba(255,220,150,ALPHA)", 0.35);
  g.fillStyle = "#ffe9b0"; g.beginPath(); g.arc(w * 0.76, h * 0.16, 54, 0, Math.PI * 2); g.fill();
  g.fillStyle = "#2a1858"; g.beginPath(); g.arc(w * 0.76 + 24, h * 0.16 - 12, 48, 0, Math.PI * 2); g.fill();
  // distant skyline silhouette near horizon
  const base = h * 0.9;
  g.fillStyle = "#1a1140";
  for (let i = 0; i < 22; i++) {
    const bw = 40 + rnd() * 80, bx = i * (w / 20) - 20, bh = 40 + rnd() * 150;
    g.fillRect(bx, base - bh, bw, bh + 40);
    for (let k = 0; k < 8; k++) {
      if (rnd() > 0.45) { g.fillStyle = rnd() > 0.5 ? "rgba(255,205,110,0.85)" : "rgba(110,220,255,0.8)"; g.fillRect(bx + 8 + (k % 4) * 16, base - bh + 14 + Math.floor(k / 4) * 22, 7, 9); g.fillStyle = "#1a1140"; }
    }
  }
};

// ---------------- street ground (maps 12m x 30m -> 1024 x 2048, texture v=0 at z=+15, v=1 at z=-15) ----------------
export const paintGround = (g: CanvasRenderingContext2D, w: number, h: number) => {
  const gr = g.createLinearGradient(0, 0, 0, h);
  gr.addColorStop(0, "#232048"); gr.addColorStop(0.55, "#2b2456"); gr.addColorStop(1, "#3a2a5e");
  g.fillStyle = gr; g.fillRect(0, 0, w, h);
  // faint asphalt speckles
  let s = 11;
  const rnd = () => { s = (s * 9301 + 49297) % 233280; return s / 233280; };
  for (let i = 0; i < 2600; i++) {
    g.fillStyle = `rgba(${rnd() > 0.5 ? "180,175,255" : "10,8,30"},${0.04 + rnd() * 0.07})`;
    g.fillRect(rnd() * w, rnd() * h, 2 + rnd() * 4, 2 + rnd() * 4);
  }
  // paving seams
  g.strokeStyle = "rgba(14,10,40,0.55)"; g.lineWidth = 5;
  for (let i = 1; i < 12; i++) { g.beginPath(); g.moveTo((i / 12) * w, 0); g.lineTo((i / 12) * w, h); g.stroke(); }
  for (let j = 1; j < 20; j++) { g.beginPath(); g.moveTo(0, (j / 20) * h); g.lineTo(w, (j / 20) * h); g.stroke(); }
  // sidewalk bands near walls
  g.fillStyle = "rgba(120,96,190,0.22)"; g.fillRect(0, 0, w * 0.08, h); g.fillRect(w * 0.92, 0, w * 0.08, h);
  g.strokeStyle = "#151033"; g.lineWidth = 8;
  g.beginPath(); g.moveTo(w * 0.08, 0); g.lineTo(w * 0.08, h); g.stroke();
  g.beginPath(); g.moveTo(w * 0.92, 0); g.lineTo(w * 0.92, h); g.stroke();
  // center drain strip
  g.fillStyle = "rgba(12,9,34,0.5)"; g.fillRect(w * 0.485, 0, w * 0.03, h);
  for (let j = 0; j < 120; j++) { g.fillStyle = "rgba(120,110,190,0.25)"; g.fillRect(w * 0.49, j * (h / 120) + 3, w * 0.02, 5); }
};

// ---------------- side building facades ----------------
export type FacadeOpts = { wall: string; trim: string; cols: number; rows: number; lit: string[]; seed: number; sign?: string; signCol?: C3 };
export const paintFacade = (g: CanvasRenderingContext2D, w: number, h: number, o: FacadeOpts) => {
  let s = o.seed;
  const rnd = () => { s = (s * 9301 + 49297) % 233280; return s / 233280; };
  g.fillStyle = o.wall; g.fillRect(0, 0, w, h);
  // panel shading bands
  const gr = g.createLinearGradient(0, 0, w, h);
  gr.addColorStop(0, rgba("#ffffff", 0.08)); gr.addColorStop(0.5, rgba("#ffffff", 0)); gr.addColorStop(1, rgba("#000000", 0.22));
  g.fillStyle = gr; g.fillRect(0, 0, w, h);
  // top cornice + floor lines
  g.fillStyle = o.trim; g.fillRect(0, 0, w, 34);
  g.fillStyle = "rgba(8,6,26,0.45)";
  for (let r = 0; r <= o.rows; r++) g.fillRect(0, 40 + (r / o.rows) * (h - 90), w, 8);
  // windows grid
  const top = 86, bottom = h - 120, gx = w / o.cols, gy = (bottom - top) / o.rows;
  for (let r = 0; r < o.rows; r++) for (let c = 0; c < o.cols; c++) {
    const ww = gx * 0.56, wh = gy * 0.5, x = c * gx + (gx - ww) / 2, y = top + r * gy + gy * 0.16;
    const isLit = rnd() > 0.42;
    rr(g, x - 5, y - 5, ww + 10, wh + 10, 8); g.fillStyle = "#120e2c"; g.fill();
    if (isLit) {
      const col = o.lit[Math.floor(rnd() * o.lit.length)];
      const wg = g.createLinearGradient(x, y, x, y + wh);
      wg.addColorStop(0, col); wg.addColorStop(1, rgba(col, 0.72));
      rr(g, x, y, ww, wh, 5); g.fillStyle = wg; g.fill();
      // blinds / frame lines
      g.strokeStyle = rgba("#120e2c", 0.5); g.lineWidth = 4;
      g.beginPath(); g.moveTo(x + ww / 2, y); g.lineTo(x + ww / 2, y + wh); g.moveTo(x, y + wh * 0.55); g.lineTo(x + ww, y + wh * 0.55); g.stroke();
      if (rnd() > 0.6) { g.fillStyle = "rgba(20,14,48,0.55)"; g.fillRect(x + ww * 0.15, y + wh * 0.6, ww * 0.32, wh * 0.35); }
    } else {
      rr(g, x, y, ww, wh, 5); g.fillStyle = `rgba(${40 + Math.floor(rnd() * 30)},${44 + Math.floor(rnd() * 30)},${96 + Math.floor(rnd() * 40)},0.85)`; g.fill();
      g.strokeStyle = "rgba(130,140,230,0.25)"; g.lineWidth = 4; g.beginPath(); g.moveTo(x + 8, y + wh - 8); g.lineTo(x + ww - 14, y + 8); g.stroke();
    }
    if (rnd() > 0.78) { // AC unit under window
      g.fillStyle = "#aab0c8"; g.fillRect(x + ww * 0.5, y + wh + 8, ww * 0.42, 26);
      g.strokeStyle = "#2a2748"; g.lineWidth = 4; g.strokeRect(x + ww * 0.5, y + wh + 8, ww * 0.42, 26);
      g.beginPath(); g.arc(x + ww * 0.65, y + wh + 21, 8, 0, Math.PI * 2); g.stroke();
    }
  }
  // vertical drain pipe
  g.fillStyle = "#1b1638"; g.fillRect(w * 0.94, 24, 14, h - 40);
  // ground-floor shop awning band
  const aw = g.createLinearGradient(0, h - 116, 0, h);
  aw.addColorStop(0, o.trim); aw.addColorStop(1, rgba(o.trim, 0.75));
  g.fillStyle = aw; g.fillRect(0, h - 116, w, 116);
  g.fillStyle = "#0e0a26"; g.fillRect(0, h - 116, w, 10);
  for (let i = 0; i < 9; i++) { g.fillStyle = i % 2 ? rgba("#ffffff", 0.12) : rgba("#0b0822", 0.28); g.fillRect((i / 9) * w, h - 106, w / 9, 106); }
  if (o.sign) {
    const col = o.signCol ?? ["#ff5fb0", "#2a1150", "#ffd0ea"];
    rr(g, w * 0.16, h - 96, w * 0.68, 64, 14); g.fillStyle = col[1]; g.fill();
    g.strokeStyle = col[0]; g.lineWidth = 6; g.stroke();
    neonText(g, o.sign, w * 0.5, h - 63, 42, col[2], "none", 0);
  }
};

// ---------------- back wall building (12m x 9m) behind the hero machine ----------------
export const paintBackWall = (g: CanvasRenderingContext2D, w: number, h: number) => {
  g.fillStyle = "#2a1f52"; g.fillRect(0, 0, w, h);
  const gr = g.createLinearGradient(0, 0, 0, h);
  gr.addColorStop(0, "rgba(90,60,160,0.35)"); gr.addColorStop(1, "rgba(10,8,30,0.55)");
  g.fillStyle = gr; g.fillRect(0, 0, w, h);
  // brick / panel lines
  g.strokeStyle = "rgba(12,8,36,0.45)"; g.lineWidth = 4;
  for (let i = 0; i < 26; i++) { const y = (i / 26) * h; g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); }
  for (let j = 0; j < 12; j++) { const x = (j / 12) * w; g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); }
  // upper windows (row of 6) at y 1.2m..4.0m from top
  const cols = ["#ffcf6a", "#7de3ff", "#ff8fc8"];
  let s = 5;
  const rnd = () => { s = (s * 9301 + 49297) % 233280; return s / 233280; };
  for (let c = 0; c < 6; c++) {
    const ww = w * 0.085, wh = h * 0.2, x = w * (0.085 + c * 0.15) + (c >= 3 ? w * 0.0 : 0), y = h * 0.07;
    rr(g, x - 7, y - 7, ww + 14, wh + 14, 12); g.fillStyle = "#100c2c"; g.fill();
    if (c === 1 || c === 4) {
      const wg = g.createLinearGradient(x, y, x, y + wh); wg.addColorStop(0, cols[c % 3]); wg.addColorStop(1, rgba(cols[c % 3], 0.65));
      rr(g, x, y, ww, wh, 6); g.fillStyle = wg; g.fill();
      g.strokeStyle = "rgba(16,12,44,0.55)"; g.lineWidth = 5;
      g.beginPath(); g.moveTo(x + ww / 2, y); g.lineTo(x + ww / 2, y + wh); g.moveTo(x, y + wh / 2); g.lineTo(x + ww, y + wh / 2); g.stroke();
    } else {
      rr(g, x, y, ww, wh, 6); g.fillStyle = "#2c2a66"; g.fill();
      g.strokeStyle = "rgba(140,150,240,0.28)"; g.lineWidth = 5; g.beginPath(); g.moveTo(x + 10, y + wh - 10); g.lineTo(x + ww - 12, y + 10); g.stroke();
    }
    g.fillStyle = "#6d62b8"; g.fillRect(x - 12, y + wh + 5, ww + 24, 12);
  }
  // pipes + AC boxes on upper wall
  g.fillStyle = "#1c1640"; g.fillRect(w * 0.64, 0, 16, h * 0.6); g.fillRect(w * 0.645, h * 0.3, w * 0.2, 12);
  for (const [ax, ay] of [[0.08, 0.5], [0.86, 0.44]] as const) {
    rr(g, w * ax, h * ay, w * 0.075, h * 0.11, 10); g.fillStyle = "#8d93b8"; g.fill();
    g.strokeStyle = "#141030"; g.lineWidth = 6; g.stroke();
    g.beginPath(); g.arc(w * (ax + 0.0375), h * (ay + 0.055), w * 0.022, 0, Math.PI * 2); g.stroke();
  }
};

// ---------------- hero machine marquee sign (4.9m x 1.06m -> 1470 x 318) ----------------
export const paintHeader = (g: CanvasRenderingContext2D, w: number, h: number) => {
  // frame
  rr(g, 4, 4, w - 8, h - 8, 26); g.fillStyle = "#1b1238"; g.fill();
  g.lineWidth = 14; g.strokeStyle = "#2a1c56"; g.stroke();
  rr(g, 18, 18, w - 36, h - 36, 18); g.lineWidth = 9; g.strokeStyle = "#ff7a3c"; g.stroke();
  rr(g, 32, 32, w - 64, h - 64, 12); g.lineWidth = 4; g.strokeStyle = "#ffd86a"; g.stroke();
  // glow behind text
  glow(g, w * 0.36, h * 0.5, h * 0.62, "rgba(255,90,60,ALPHA)", 0.45);
  g.save();
  g.shadowColor = "#ff5a3c"; g.shadowBlur = 26;
  neonText(g, "RAMEN", w * 0.3, h * 0.5, h * 0.72, "#fff6e2", "#7a1420", 16);
  g.shadowColor = "#ffcf4d"; g.shadowBlur = 22;
  neonText(g, "HOT • FRESH", w * 0.67, h * 0.47, h * 0.42, "#ffe14d", "#6a2410", 12);
  g.shadowColor = "#7dffb0"; g.shadowBlur = 16;
  neonText(g, "24H • HOT MEALS", w * 0.67, h * 0.79, h * 0.17, "#9dffc4", "none", 0);
  g.restore();
  // little bowl emblem left
  const b = bowlImg();
  g.drawImage(b, 26, h * 0.16, 208, 171);
};

// ---------------- hero machine left door (2.17m x 3.16m, 400 px/m -> 868 x 1264) ----------------
export const paintLeftDoor = (g: CanvasRenderingContext2D, w: number, h: number) => {
  const S = w / 2.17; // px per metre
  const X = (m: number) => m * S, Y = (m: number) => m * S;
  // red face
  const gr = g.createLinearGradient(0, 0, w, h);
  gr.addColorStop(0, "#e8444f"); gr.addColorStop(0.5, "#d8343f"); gr.addColorStop(1, "#b22534");
  g.fillStyle = gr; g.fillRect(0, 0, w, h);
  // cream frame inset
  rr(g, X(0.07), Y(0.07), X(2.03), Y(3.02), 26); g.lineWidth = 12; g.strokeStyle = "#ffe9c9"; g.stroke();
  // MENU screen
  rr(g, X(0.16), Y(0.24), X(1.85), Y(1.5), 26); g.fillStyle = "#161233"; g.fill();
  g.lineWidth = 12; g.strokeStyle = INK; g.stroke();
  rr(g, X(0.2), Y(0.28), X(1.77), Y(1.42), 20); g.lineWidth = 5; g.strokeStyle = "#ffd35a"; g.stroke();
  // header inside screen
  neonText(g, "RAMEN WALL", X(1.085), Y(0.45), Y(0.24), "#ffe27a", "none", 0);
  g.fillStyle = "#ff5a3c"; g.fillRect(X(0.42), Y(0.56), X(1.33), Y(0.025));
  // 2 x 3 tiles
  const tiles: { label: string; col: string; kind: CanKind | "bowl" | "tea" | "curry" }[] = [
    { label: "RAMEN", col: "#e8483f", kind: "bowl" }, { label: "COFFEE", col: "#2c5fb8", kind: "coffee" }, { label: "CORN", col: "#e8a51e", kind: "corn" },
    { label: "ODEN", col: "#d8343f", kind: "oden" }, { label: "TEA", col: "#2e9c62", kind: "tea" }, { label: "CURRY", col: "#c66a24", kind: "curry" },
  ];
  tiles.forEach((t, i) => {
    const cx = 0.16 + 0.31 + (i % 3) * 0.605, cy = 0.66 + Math.floor(i / 3) * 0.52;
    rr(g, X(cx), Y(cy), X(0.56), Y(0.44), 16); g.fillStyle = "#fff3da"; g.fill();
    g.lineWidth = 8; g.strokeStyle = INK; g.stroke();
    // top color band
    rr(g, X(cx + 0.02), Y(cy + 0.02), X(0.52), Y(0.14), 12); g.fillStyle = t.col; g.fill();
    neonText(g, t.label, X(cx + 0.28), Y(cy + 0.09), Y(0.1), "#fff8ec", "none", 0);
    // icon
    if (t.kind === "bowl" || t.kind === "curry") {
      const b = bowlImg(); g.drawImage(b, X(cx + 0.06), Y(cy + 0.17), X(0.44), Y(0.36));
    } else if (t.kind === "tea") {
      g.fillStyle = "#2e9c62"; rr(g, X(cx + 0.32), Y(cy + 0.18), X(0.16), Y(0.24), 8); g.fill(); g.lineWidth = 6; g.strokeStyle = INK; g.stroke();
      g.fillStyle = "#fff3da"; g.fillRect(X(cx + 0.32), Y(cy + 0.27), X(0.16), Y(0.06));
    } else {
      const c = canImg(t.kind); g.drawImage(c, X(cx + 0.33), Y(cy + 0.155), X(0.18), Y(0.28));
    }
    // price tag
    neonText(g, "¥200", X(cx + 0.4), Y(cy + 0.415), Y(0.07), "#5c4452", "none", 0, FONT, 700);
  });
  // ticket slot (world x=-1.62,y=1.10 -> local x=0.55m, from top 2.36m)
  neonText(g, "TICKET", X(0.55), Y(1.86), Y(0.11), "#ffe9c9", "#7a1420", 6);
  rr(g, X(0.3), Y(2.26), X(0.5), Y(0.2), 14); g.fillStyle = "#140f2e"; g.fill();
  g.lineWidth = 9; g.strokeStyle = "#ffd35a"; g.stroke();
  rr(g, X(0.36), Y(2.32), X(0.38), Y(0.07), 8); g.fillStyle = "#ffd35a"; g.fill();
  // button socket (world x=-0.50,y=1.34 -> local x=1.67m, from top 2.12m), radius 0.25m
  glow(g, X(1.67), Y(2.12), X(0.55), "rgba(255,220,90,ALPHA)", 0.5);
  g.beginPath(); g.arc(X(1.67), Y(2.12), X(0.27), 0, Math.PI * 2); g.fillStyle = "#3a1020"; g.fill();
  g.lineWidth = 12; g.strokeStyle = INK; g.stroke();
  // PUSH label
  neonText(g, "PUSH", X(1.67), Y(2.56), Y(0.17), "#ffe14d", "#4a1220", 8);
  // bottom sticker band
  rr(g, X(0.24), Y(2.68), X(1.69), Y(0.34), 16); g.fillStyle = "#ffd35a"; g.fill();
  g.lineWidth = 8; g.strokeStyle = INK; g.stroke();
  neonText(g, "HOT OR COLD • ONE BUTTON", X(1.085), Y(2.85), Y(0.105), "#4a1220", "none", 0);
  // corner screws
  for (const [sx, sy] of [[0.16, 3.0], [2.01, 3.0], [0.16, 0.16], [2.01, 0.16]] as const) {
    g.beginPath(); g.arc(X(sx), Y(sy), X(0.03), 0, Math.PI * 2); g.fillStyle = "#ffd9b0"; g.fill();
    g.lineWidth = 4; g.strokeStyle = INK; g.stroke();
  }
  // crisp outer ink line
  g.lineWidth = 14; g.strokeStyle = INK; g.strokeRect(7, 7, w - 14, h - 14);
};

// ---------------- hero machine right door (2.17m x 3.16m -> 868 x 1264) ----------------
// service window opening in door-local metres: x 0.22..2.08, y from top 0.18..2.41
export const WIN = { x0: 0.22, x1: 2.08, y0: 0.18, y1: 2.41 };
export const paintRightDoor = (g: CanvasRenderingContext2D, w: number, h: number) => {
  const S = w / 2.17, X = (m: number) => m * S, Y = (m: number) => m * S;
  const gr = g.createLinearGradient(0, 0, w, h);
  gr.addColorStop(0, "#e8444f"); gr.addColorStop(0.5, "#d8343f"); gr.addColorStop(1, "#b22534");
  g.fillStyle = gr; g.fillRect(0, 0, w, h);
  rr(g, X(0.07), Y(0.07), X(2.03), Y(3.02), 26); g.lineWidth = 12; g.strokeStyle = "#ffe9c9"; g.stroke();
  // window frame (dark navy bevel)
  rr(g, X(WIN.x0 - 0.07), Y(WIN.y0 - 0.07), X(WIN.x1 - WIN.x0 + 0.14), Y(WIN.y1 - WIN.y0 + 0.14), 24); g.fillStyle = "#2a1848"; g.fill();
  g.lineWidth = 12; g.strokeStyle = INK; g.stroke();
  rr(g, X(WIN.x0), Y(WIN.y0), X(WIN.x1 - WIN.x0), Y(WIN.y1 - WIN.y0), 16); g.fillStyle = "#120c2a"; g.fill();
  // lower panel (below window): cream band + label
  rr(g, X(0.22), Y(2.56), X(1.86), Y(0.26), 14); g.fillStyle = "#ffd35a"; g.fill();
  g.lineWidth = 8; g.strokeStyle = INK; g.stroke();
  neonText(g, "HOT MEALS SERVED HERE", X(1.085), Y(2.69), Y(0.115), "#4a1220", "none", 0);
  rr(g, X(0.22), Y(2.9), X(1.86), Y(0.12), 10); g.fillStyle = "#ff5a3c"; g.fill();
  g.lineWidth = 6; g.strokeStyle = INK; g.stroke();
  // small corner lamps
  for (const [lx, ly] of [[0.08, 0.1], [2.09, 0.1], [0.08, 3.06], [2.09, 3.06]] as const) {
    glow(g, X(lx), Y(ly), X(0.12), "rgba(255,220,120,ALPHA)", 0.6);
    g.beginPath(); g.arc(X(lx), Y(ly), X(0.025), 0, Math.PI * 2); g.fillStyle = "#fff0b0"; g.fill();
  }
  g.lineWidth = 14; g.strokeStyle = INK; g.strokeRect(7, 7, w - 14, h - 14);
};

// ---------------- regular vending machine front (1.06m x 2.0m -> 530 x 1000) ----------------
export type MachineKind = "coffee" | "corn" | "oden" | "tea" | "soda" | "ramen";
type MachineTheme = { body: C3; header: string; headCol: string; headTxt: string; cans: CanKind[]; canCols: string[]; tag: string; tagCol: string };
const MACHINES: Record<MachineKind, MachineTheme> = {
  coffee: { body: ["#2d63c9", "#193a86", "#5a94f0"], header: "HOT COFFEE", headCol: "#122250", headTxt: "#ffe9b8", cans: ["coffee", "coffee", "coffee", "coffee"], canCols: ["#f2a23c", "#2c5fb8", "#f2a23c", "#2c5fb8"], tag: "HOT", tagCol: "#ff5a3c" },
  corn: { body: ["#ffcf42", "#e09a1e", "#ffe98a"], header: "CORN SOUP", headCol: "#e8a51e", headTxt: "#fff8e8", cans: ["corn", "corn", "corn", "corn"], canCols: ["#ffd44a", "#fff3d6", "#ffd44a", "#fff3d6"], tag: "HOT", tagCol: "#ff5a3c" },
  oden: { body: ["#e8483f", "#9c1f2c", "#ff7060"], header: "ODEN", headCol: "#7a1420", headTxt: "#fff1dc", cans: ["oden", "oden", "oden", "oden"], canCols: ["#e8483f", "#fff1dc", "#e8483f", "#fff1dc"], tag: "HOT", tagCol: "#ff5a3c" },
  tea: { body: ["#2ea36a", "#176345", "#63d79a"], header: "GREEN TEA", headCol: "#144a33", headTxt: "#eafff2", cans: ["coffee", "coffee", "coffee", "coffee"], canCols: ["#2ea36a", "#c8f0d0", "#2ea36a", "#c8f0d0"], tag: "COLD", tagCol: "#2f7dd8" },
  soda: { body: ["#f0f2f8", "#b8c0d8", "#ffffff"], header: "SODA POP", headCol: "#2a4fa8", headTxt: "#fff8ec", cans: ["coffee", "coffee", "coffee", "coffee"], canCols: ["#e8483f", "#2d63c9", "#ffd44a", "#2ea36a"], tag: "COLD", tagCol: "#2f7dd8" },
  ramen: { body: ["#d8343f", "#8f1c2a", "#ff6b62"], header: "RAMEN", headCol: "#2a1848", headTxt: "#ffe27a", cans: ["oden", "oden", "oden", "oden"], canCols: ["#ffd44a", "#e8483f", "#ffd44a", "#e8483f"], tag: "HOT", tagCol: "#ff5a3c" },
};
export const paintMachine = (g: CanvasRenderingContext2D, w: number, h: number, kind: MachineKind) => {
  const t = MACHINES[kind];
  const S = w / 1.06, X = (m: number) => m * S, Y = (m: number) => m * S;
  // body
  const gr = g.createLinearGradient(0, 0, w, h);
  gr.addColorStop(0, t.body[2]); gr.addColorStop(0.25, t.body[0]); gr.addColorStop(1, t.body[1]);
  g.fillStyle = gr; g.fillRect(0, 0, w, h);
  // header band
  rr(g, X(0.05), Y(0.05), X(0.96), Y(0.24), 16); g.fillStyle = t.headCol; g.fill();
  g.lineWidth = 8; g.strokeStyle = INK; g.stroke();
  neonText(g, t.header, X(0.53), Y(0.175), Y(0.145), t.headTxt, "none", 0);
  // display window
  rr(g, X(0.07), Y(0.34), X(0.92), Y(1.05), 16); g.fillStyle = "#151030"; g.fill();
  g.lineWidth = 9; g.strokeStyle = INK; g.stroke();
  const dg = g.createLinearGradient(0, Y(0.36), 0, Y(1.37));
  dg.addColorStop(0, "rgba(255,240,200,0.28)"); dg.addColorStop(0.4, "rgba(255,240,200,0.04)"); dg.addColorStop(1, "rgba(0,0,0,0.25)");
  rr(g, X(0.085), Y(0.355), X(0.89), Y(1.01), 12); g.fillStyle = dg; g.fill();
  // two shelves of cans (4 + 4)
  for (let r = 0; r < 2; r++) {
    const sy = 0.44 + r * 0.5;
    // shelf light strip
    g.fillStyle = "rgba(255,250,230,0.75)"; g.fillRect(X(0.1), Y(sy - 0.045), X(0.86), Y(0.025));
    for (let c = 0; c < 4; c++) {
      const cx = 0.115 + c * 0.212;
      rr(g, X(cx), Y(sy), X(0.17), Y(0.36), 10); g.fillStyle = t.canCols[(c + r) % t.canCols.length]; g.fill();
      g.lineWidth = 6; g.strokeStyle = INK; g.stroke();
      // can top + band + mini label
      g.fillStyle = "#d8dde8"; g.fillRect(X(cx + 0.01), Y(sy + 0.02), X(0.15), Y(0.045));
      g.fillStyle = "rgba(255,255,255,0.72)"; g.fillRect(X(cx + 0.025), Y(sy + 0.11), X(0.12), Y(0.11));
      g.fillStyle = "rgba(30,20,50,0.65)"; g.fillRect(X(cx + 0.04), Y(sy + 0.14), X(0.09), Y(0.025));
      g.fillStyle = "rgba(255,255,255,0.4)"; g.fillRect(X(cx + 0.02), Y(sy + 0.08), X(0.02), Y(0.24));
    }
    // price strip under shelf
    g.fillStyle = "#ffe14d"; g.fillRect(X(0.1), Y(sy + 0.385), X(0.86), Y(0.07));
    for (let c = 0; c < 4; c++) neonText(g, c % 2 ? "¥150" : "¥200", X(0.2 + c * 0.212), Y(sy + 0.421), Y(0.062), "#3a1220", "none", 0);
  }
  // glass shine diagonal streaks
  g.save(); rr(g, X(0.085), Y(0.355), X(0.89), Y(1.01), 12); g.clip();
  g.fillStyle = "rgba(255,255,255,0.16)"; g.beginPath(); g.moveTo(X(0.3), Y(0.3)); g.lineTo(X(0.55), Y(0.3)); g.lineTo(X(0.2), Y(1.45)); g.lineTo(X(0.0), Y(1.45)); g.fill();
  g.fillStyle = "rgba(255,255,255,0.1)"; g.beginPath(); g.moveTo(X(0.66), Y(0.3)); g.lineTo(X(0.76), Y(0.3)); g.lineTo(X(0.42), Y(1.45)); g.lineTo(X(0.32), Y(1.45)); g.fill();
  g.restore();
  // price / button panel
  rr(g, X(0.07), Y(1.46), X(0.92), Y(0.24), 14); g.fillStyle = "#fff1d6"; g.fill();
  g.lineWidth = 8; g.strokeStyle = INK; g.stroke();
  rr(g, X(0.1), Y(1.49), X(0.3), Y(0.18), 10); g.fillStyle = t.tagCol; g.fill();
  neonText(g, t.tag, X(0.25), Y(1.585), Y(0.115), "#fff8ec", "none", 0);
  for (let i = 0; i < 3; i++) {
    g.beginPath(); g.arc(X(0.55 + i * 0.12), Y(1.58), X(0.04), 0, Math.PI * 2); g.fillStyle = i === 1 ? "#ffd44a" : "#7df0a8"; g.fill();
    g.lineWidth = 5; g.strokeStyle = INK; g.stroke();
  }
  // coin slot
  rr(g, X(0.88), Y(1.52), X(0.035), Y(0.1), 5); g.fillStyle = "#1b1338"; g.fill();
  // dispensing slot
  rr(g, X(0.12), Y(1.76), X(0.82), Y(0.16), 12); g.fillStyle = "#161033"; g.fill();
  g.lineWidth = 8; g.strokeStyle = INK; g.stroke();
  rr(g, X(0.16), Y(1.79), X(0.74), Y(0.045), 8); g.fillStyle = "rgba(255,255,255,0.22)"; g.fill();
  // footer strip
  neonText(g, kind === "oden" ? "HAPPY WINTER" : kind === "corn" ? "SWEET & HOT" : kind === "coffee" ? "FRESH & HOT" : "ICE COLD", X(0.53), Y(1.955), Y(0.075), "rgba(255,255,255,0.82)", "none", 0, FONT, 700);
  g.lineWidth = 10; g.strokeStyle = INK; g.strokeRect(5, 5, w - 10, h - 10);
};

// ---------------- neon street signs ----------------
export const paintSign = (g: CanvasRenderingContext2D, w: number, h: number, text: string[], col: C3, vertical = true) => {
  rr(g, 4, 4, w - 8, h - 8, 22); g.fillStyle = "#160f33"; g.fill();
  g.lineWidth = 10; g.strokeStyle = "#0c0822"; g.stroke();
  rr(g, 16, 16, w - 32, h - 32, 14); g.lineWidth = 8; g.strokeStyle = col[0]; g.stroke();
  g.save();
  g.shadowColor = col[0]; g.shadowBlur = 20;
  const n = text.length;
  if (vertical) {
    const step = (h - 80) / n;
    text.forEach((ch, i) => neonText(g, ch, w / 2, 40 + step * (i + 0.5), Math.min(w * 0.56, step * 0.72), col[2], col[1], 10));
  } else {
    neonText(g, text.join(""), w / 2, h / 2, Math.min(h * 0.5, (w * 0.86) / (text.join("").length * 0.56)), col[2], col[1], 10);
  }
  g.restore();
};

// ---------------- interior back wall of the open stall (4.34m x 3.16m -> 1084 x 790) ----------------
export const paintInterior = (g: CanvasRenderingContext2D, w: number, h: number) => {
  const gr = g.createLinearGradient(0, 0, w, h);
  gr.addColorStop(0, "#ffcf6a"); gr.addColorStop(0.45, "#ff9f3c"); gr.addColorStop(1, "#e8682a");
  g.fillStyle = gr; g.fillRect(0, 0, w, h);
  // wood slat lines
  g.strokeStyle = "rgba(120,54,16,0.35)"; g.lineWidth = 5;
  for (let i = 0; i < 26; i++) { g.beginPath(); g.moveTo((i / 26) * w, 0); g.lineTo((i / 26) * w, h); g.stroke(); }
  // big warm halo
  glow(g, w * 0.5, h * 0.42, h * 0.72, "rgba(255,244,190,ALPHA)", 0.85);
  // noren curtain across the top
  const nw = w / 5;
  for (let i = 0; i < 5; i++) {
    rr(g, i * nw + 10, 0, nw - 20, 132, 14); g.fillStyle = "#b8242c"; g.fill();
    g.lineWidth = 8; g.strokeStyle = INK; g.stroke();
  }
  neonText(g, "RAMEN • 24H", w / 2, 72, 72, "#fff3d6", INK, 12);
  // hanging lantern row
  for (let i = 0; i < 4; i++) {
    const lx = w * (0.13 + i * 0.246), ly = 208 + (i % 2) * 14;
    g.drawImage(lanternImg(i % 2 === 0 ? ["#ff5a3c", "#b8231f", "#ffb08a"] : ["#ffcf4d", "#c47a1e", "#fff0b0"]), lx - 44, ly - 60, 88, 110);
  }
  // shelves with bowls
  for (const sy of [0.5, 0.74]) {
    g.fillStyle = "#7a3e18"; g.fillRect(w * 0.06, h * sy, w * 0.88, 16);
    g.fillStyle = "#4a220c"; g.fillRect(w * 0.06, h * sy + 16, w * 0.88, 8);
  }
  for (let i = 0; i < 6; i++) {
    const bx = w * (0.1 + i * 0.145), by = h * 0.5 - 66;
    g.drawImage(bowlImg(), bx, by, 120, 99);
  }
  for (let i = 0; i < 4; i++) {
    const bx = w * (0.14 + i * 0.2), by = h * 0.74 - 58;
    g.drawImage(bowlImg(), bx, by, 104, 86);
  }
  // back counter/kitchen glow strip
  g.fillStyle = "rgba(255,244,210,0.85)"; g.fillRect(w * 0.05, h * 0.3, w * 0.9, 14);
  // bottom wood wainscot
  g.fillStyle = "#8a3f1c"; g.fillRect(0, h - 86, w, 86);
  g.fillStyle = "rgba(255,220,150,0.25)"; g.fillRect(0, h - 86, w, 8);
};
let lanternCanvas: HTMLCanvasElement | null = null;
export const lanternImg = (col: [string, string, string]) => {
  const key = col[0];
  if (!lanternCanvas || (lanternCanvas as unknown as { _k?: string })._k !== key) {
    const c = canvas2d(256, 300); drawLantern(c.getContext("2d")!, col);
    lanternCanvas = c; (c as unknown as { _k?: string })._k = key;
  }
  return lanternCanvas;
};

// ---------------- dynamic service window canvas (1.86m x 2.23m -> 744 x 892 at 400px/m) ----------------
export type WindowMode = "idle" | "hookBowl" | "serve" | "emptyChef" | "emptyWaiter" | "cook" | "notDie" | "emptyBowl";
export const paintWindow = (g: CanvasRenderingContext2D, w: number, h: number, mode: WindowMode, f: number) => {
  g.clearRect(0, 0, w, h);
  // background: cozy wooden kitchen
  const gr = g.createLinearGradient(0, 0, 0, h);
  gr.addColorStop(0, "#7a3418"); gr.addColorStop(0.45, "#c2672a"); gr.addColorStop(0.72, "#e08a3c"); gr.addColorStop(1, "#8f3f1c");
  g.fillStyle = gr; g.fillRect(0, 0, w, h);
  // wood slats
  g.strokeStyle = "rgba(90,40,14,0.35)"; g.lineWidth = 6;
  for (let i = 0; i < 14; i++) { g.beginPath(); g.moveTo((i / 14) * w, 0); g.lineTo((i / 14) * w, h * 0.7); g.stroke(); }
  // hanging lamps
  for (const lx of [0.22, 0.78]) {
    g.strokeStyle = INK; g.lineWidth = 8; g.beginPath(); g.moveTo(w * lx, 0); g.lineTo(w * lx, 96); g.stroke();
    // lamp shade
    g.fillStyle = "#ffe07a"; g.beginPath(); g.moveTo(w * lx - 58, 150); g.lineTo(w * lx + 58, 150); g.lineTo(w * lx + 30, 88); g.lineTo(w * lx - 30, 88); g.closePath(); g.fill();
    g.lineWidth = 9; g.strokeStyle = INK; g.stroke();
    glow(g, w * lx, 168, 170, "rgba(255,236,170,ALPHA)", 0.8);
  }
  // shelf with bowls in the back
  g.fillStyle = "#6a3012"; g.fillRect(w * 0.05, h * 0.3, w * 0.9, 18);
  for (let i = 0; i < 4; i++) g.drawImage(bowlImg(), w * (0.08 + i * 0.23), h * 0.3 - 92, 140, 115);
  // counter
  g.fillStyle = "#b85a24"; g.fillRect(0, h * 0.64, w, h * 0.36);
  const cg = g.createLinearGradient(0, h * 0.64, 0, h * 0.7); cg.addColorStop(0, "#ffe2a8"); cg.addColorStop(1, "#d88a3c");
  g.fillStyle = cg; g.fillRect(0, h * 0.64, w, 42);
  g.fillStyle = INK; g.fillRect(0, h * 0.64, w, 10);
  g.fillStyle = "#8f3f1c"; g.fillRect(0, h * 0.7, w, 10);
  for (let i = 0; i < 5; i++) neonText(g, "RAMEN", w * (0.1 + i * 0.2), h * 0.83, 44, "rgba(255,225,170,0.5)", "none", 0);

  const sillY = h * 0.715;
  if (mode === "idle") {
    // quiet, warm window before anyone orders: just the kitchen waiting
    glow(g, w * 0.5, h * 0.42, w * 0.5, "rgba(255,236,180,ALPHA)", 0.4);
    rr(g, w * 0.3, sillY - 4, w * 0.4, 36, 14); g.fillStyle = "#f7e8cf"; g.fill(); g.lineWidth = 10; g.strokeStyle = INK; g.stroke();
  } else if (mode === "hookBowl") {
    // a bowl slides out of the pass-through hatch all by itself (hook A starts at f31, hook B at f44)
    const f0 = f < 96 ? 31 : 44;
    const k = Math.min(1, Math.max(0, (f - f0) / 13));
    const e = 1 - (1 - k) ** 3;
    glow(g, w * 0.5, sillY - 120, w * 0.54, "rgba(255,236,180,ALPHA)", 0.5);
    // pass-through hatch in the back counter
    rr(g, w * 0.3, sillY - 172, w * 0.4, 150, 18); g.fillStyle = "#2a1420"; g.fill(); g.lineWidth = 11; g.strokeStyle = INK; g.stroke();
    glow(g, w * 0.5, sillY - 96, 130, "rgba(255,190,110,ALPHA)", 0.55 * e);
    // wooden shutter rolled up
    rr(g, w * 0.3, sillY - 196 - e * 24, w * 0.4, 34, 10); g.fillStyle = "#b85a24"; g.fill(); g.lineWidth = 9; g.strokeStyle = INK; g.stroke();
    // bowl travels out toward the sill
    const bx = w * 0.5, by = (sillY - 118) + e * 118 - Math.sin(e * Math.PI) * 24, bs = 0.72 + 0.34 * e;
    const bw = 300 * bs * (0.55 + 0.45 * e), bh = 246 * bs * (0.55 + 0.45 * e);
    // serving tray on the sill
    rr(g, w * 0.28, sillY + 2, w * 0.44, 34, 14); g.fillStyle = "#f7e8cf"; g.fill(); g.lineWidth = 10; g.strokeStyle = INK; g.stroke();
    g.drawImage(bowlImg(), bx - bw / 2, by - bh / 2, bw, bh);
    for (let i = 0; i < 3; i++) {
      const ph = (f * 0.09 + i * 0.33) % 1;
      g.strokeStyle = `rgba(255,250,240,${0.75 * (1 - ph) * e})`;
      g.lineWidth = 10; g.lineCap = "round";
      g.beginPath();
      for (let q = 0; q <= 10; q++) {
        const yy = by - bh * 0.45 - ph * 90 - q * 6, xx = bx - 50 + i * 50 + Math.sin(q * 0.8 + f * 0.16 + i) * 16;
        if (q) g.lineTo(xx, yy); else g.moveTo(xx, yy);
      }
      g.stroke();
    }
    // tiny paper ticket that pops with the bowl
    if (e > 0.75) {
      g.save(); g.translate(w * 0.5 + 150, sillY - 100 - (e - 0.75) * 90); g.rotate(0.25);
      rr(g, -34, -24, 68, 48, 8); g.fillStyle = "#fff6e2"; g.fill(); g.lineWidth = 7; g.strokeStyle = INK; g.stroke();
      neonText(g, "01", 0, 1, 34, "#e8483f", "none", 0);
      g.restore();
    }
  } else if (mode === "emptyBowl") {
    // lights still on but nobody home (twist shot background)
    glow(g, w * 0.5, h * 0.46, w * 0.46, "rgba(255,220,150,ALPHA)", 0.22);
  } else if (mode === "emptyChef") {
    // empty kitchen: chef hat on a hook, spotlight, dust puff
    glow(g, w * 0.5, h * 0.36, w * 0.55, "rgba(255,240,200,ALPHA)", 0.45);
    // hook + chef hat
    g.strokeStyle = INK; g.lineWidth = 10; g.beginPath(); g.moveTo(w * 0.5, 0); g.lineTo(w * 0.5, h * 0.26); g.stroke();
    const hx = w * 0.5, hy = h * 0.36 + Math.sin(f * 0.13) * 6;
    // hat puff
    g.fillStyle = "#fffaf0";
    for (const [dx, dy, r] of [[-70, -50, 56], [0, -72, 62], [70, -50, 56]] as const) { g.beginPath(); g.arc(hx + dx, hy + dy, r, 0, Math.PI * 2); g.fill(); g.lineWidth = 10; g.strokeStyle = INK; g.stroke(); }
    rr(g, hx - 74, hy - 44, 148, 104, 22); g.fillStyle = "#fffaf0"; g.fill(); g.lineWidth = 12; g.strokeStyle = INK; g.stroke();
    g.beginPath(); g.moveTo(hx - 74, hy + 10); g.lineTo(hx + 74, hy + 10); g.stroke();
    // empty counter spotlight + dust swirl
    g.fillStyle = "rgba(20,12,40,0.28)"; g.beginPath(); g.moveTo(w * 0.18, h * 0.64); g.lineTo(w * 0.82, h * 0.64); g.lineTo(w * 0.95, h); g.lineTo(w * 0.05, h); g.fill();
    const dx = w * (0.25 + ((f * 0.02) % 0.5));
    for (let i = 0; i < 3; i++) {
      g.fillStyle = "rgba(255,240,210,0.55)";
      g.beginPath(); g.arc(dx + i * 34 + Math.sin(f * 0.3 + i) * 12, h * 0.68 - Math.abs(Math.sin(f * 0.2 + i)) * 18, 22 - i * 4, 0, Math.PI * 2); g.fill();
      g.lineWidth = 6; g.strokeStyle = "rgba(36,23,38,0.55)"; g.stroke();
    }
    // empty plate + chopsticks
    g.beginPath(); g.ellipse(w * 0.66, h * 0.69, 92, 26, 0, 0, Math.PI * 2); g.fillStyle = "#fff1d6"; g.fill(); g.lineWidth = 9; g.strokeStyle = INK; g.stroke();
    g.beginPath(); g.ellipse(w * 0.66, h * 0.685, 62, 14, 0, 0, Math.PI * 2); g.fillStyle = "#f2c48a"; g.fill();
    g.strokeStyle = "#c98a4a"; g.lineWidth = 8; g.beginPath(); g.moveTo(w * 0.78, h * 0.67); g.lineTo(w * 0.97, h * 0.62); g.stroke();
  } else if (mode === "emptyWaiter") {
    // empty serving sill: tray + tiny bell, nobody there
    glow(g, w * 0.5, h * 0.58, w * 0.5, "rgba(255,235,180,ALPHA)", 0.35);
    rr(g, w * 0.16, sillY - 4, w * 0.68, 40, 16); g.fillStyle = "#f7e8cf"; g.fill(); g.lineWidth = 10; g.strokeStyle = INK; g.stroke();
    // empty tray
    g.beginPath(); g.ellipse(w * 0.5, sillY - 22, 190, 44, 0, 0, Math.PI * 2); g.fillStyle = "#e8483f"; g.fill(); g.lineWidth = 11; g.strokeStyle = INK; g.stroke();
    g.beginPath(); g.ellipse(w * 0.5, sillY - 28, 150, 28, 0, 0, Math.PI * 2); g.fillStyle = "#ff8a6a"; g.fill();
    // service bell
    g.beginPath(); g.arc(w * 0.56, sillY - 48, 52, Math.PI, 0); g.closePath(); g.fillStyle = "#ffd35a"; g.fill(); g.lineWidth = 11; g.strokeStyle = INK; g.stroke();
    g.beginPath(); g.arc(w * 0.56, sillY - 104, 12, 0, Math.PI * 2); g.fill();
    // little bow-tie on a stand
    g.fillStyle = "#2a1848"; g.beginPath(); g.moveTo(w * 0.26, sillY - 60); g.lineTo(w * 0.18, sillY - 88); g.lineTo(w * 0.18, sillY - 32); g.closePath(); g.fill(); g.stroke();
    g.beginPath(); g.moveTo(w * 0.26, sillY - 60); g.lineTo(w * 0.34, sillY - 88); g.lineTo(w * 0.34, sillY - 32); g.closePath(); g.fill(); g.stroke();
    g.beginPath(); g.arc(w * 0.26, sillY - 60, 12, 0, Math.PI * 2); g.fillStyle = "#e8483f"; g.fill(); g.stroke();
    // dust puff
    for (let i = 0; i < 3; i++) {
      const dx = w * (0.72 + i * 0.07), dy = sillY - 120 - Math.abs(Math.sin(f * 0.22 + i)) * 14;
      g.fillStyle = "rgba(255,240,210,0.5)"; g.beginPath(); g.arc(dx, dy, 26 - i * 5, 0, Math.PI * 2); g.fill();
    }
  } else {
    // kitchen staffed by the cook (serve / cook / notDie)
    let cookExpr: CookExpr = "smile", cookPose: CookPose = "down";
    let bowlX = w * 0.5, bowlY = sillY + 4, bowlS = 1, showBowl = true;
    let bob = Math.sin(f * 0.16) * 5;
    if (mode === "serve") {
      // hurried cold open: bowl slides out to the sill within the first 14 frames, then rests steaming
      const k = Math.min(1, Math.max(0, (f - 44) / 14));
      const e = 1 - (1 - k) ** 3;
      bowlX = w * (0.56 - 0.08 * e); bowlY = sillY + 6 - Math.sin(e * Math.PI) * 26; bowlS = 0.86 + 0.12 * e;
      cookExpr = "smile"; cookPose = k > 0.6 ? "down" : "slide";
    } else if (mode === "cook") {
      // cook leans in smiling, lifts the shutter, slides the bowl out onto the sill (~f 530-552)
      const slide = Math.min(1, Math.max(0, (f - 528) / 22));
      const e = 1 - (1 - slide) ** 3;
      bowlX = w * (0.6 - 0.1 * e); bowlY = sillY + 4 - Math.sin(e * Math.PI) * 30; bowlS = 0.9 + 0.14 * e;
      cookExpr = f < 498 ? "smile" : f < 530 ? "wink" : "happy";
      cookPose = slide > 0.05 && slide < 0.98 ? "slide" : slide >= 0.98 ? "wave" : "down";
      // shutter: a wooden panel over the serving hatch that rolls up when the cook slides the bowl
      const sh = Math.min(1, Math.max(0, (f - 508) / 18));
      if (sh < 1) {
        const sy = sillY - 62 - sh * 150;
        rr(g, w * 0.24, sy, w * 0.52, 132, 10); g.fillStyle = "#b85a24"; g.fill();
        g.lineWidth = 10; g.strokeStyle = INK; g.stroke();
        for (let i = 0; i < 3; i++) { g.strokeStyle = "#8a3f1c"; g.lineWidth = 7; g.beginPath(); g.moveTo(w * 0.27, sy + 30 + i * 32); g.lineTo(w * 0.73, sy + 30 + i * 32); g.stroke(); }
      }
    } else if (mode === "notDie") {
      cookPose = "wave"; cookExpr = "happy"; showBowl = true; bowlX = w * 0.5;
    }
    // cook sprite (upper body fills window)
    const c = cookChar(cookExpr, cookPose);
    const sc = 0.8;
    g.drawImage(c, w * 0.5 - 360 * sc, bob - 16, 720 * sc, 1200 * sc);
    // counter front over lower body
    g.fillStyle = "#a34c1e"; g.fillRect(0, sillY + 46, w, h - sillY - 46);
    g.fillStyle = "#ffd9a0"; g.fillRect(0, sillY + 46, w, 12);
    if (showBowl) {
      const bw = 290 * bowlS, bh = 238 * bowlS;
      g.drawImage(bowlImg(), bowlX - bw / 2, bowlY - bh / 2, bw, bh);
      // steam curls drawn in-canvas
      for (let i = 0; i < 3; i++) {
        const ph = (f * 0.09 + i * 0.33) % 1;
        g.strokeStyle = `rgba(255,250,240,${0.75 * (1 - ph)})`;
        g.lineWidth = 10; g.lineCap = "round";
        g.beginPath();
        for (let k = 0; k <= 10; k++) {
          const yy = bowlY - bh * 0.45 - ph * 90 - k * 6, xx = bowlX - 50 + i * 50 + Math.sin(k * 0.8 + f * 0.16 + i) * 16;
          if (k) g.lineTo(xx, yy); else g.moveTo(xx, yy);
        }
        g.stroke();
      }
    }
  }
  // glass sheen streaks
  g.save();
  rr(g, 0, 0, w, h, 16); g.clip();
  g.fillStyle = "rgba(255,255,255,0.13)"; g.beginPath(); g.moveTo(w * 0.1, 0); g.lineTo(w * 0.34, 0); g.lineTo(w * 0.02, h * 0.6); g.lineTo(-w * 0.2, h * 0.6); g.fill();
  g.fillStyle = "rgba(255,255,255,0.09)"; g.beginPath(); g.moveTo(w * 0.58, 0); g.lineTo(w * 0.72, 0); g.lineTo(w * 0.38, h * 0.5); g.lineTo(w * 0.24, h * 0.5); g.fill();
  g.restore();
};

// helper re-export for hero sprite (used by world)
export { drawHero };
