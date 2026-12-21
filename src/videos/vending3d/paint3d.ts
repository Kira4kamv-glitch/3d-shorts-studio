// Bright-day canvas painters for the 3D bridge-style vending world: hero machine doors + marquee, painted town
// facades, signboards, striped awnings and lantern strings. (The warm interior / service-window paintings and the
// regular vending-machine fronts come from ../vending/scenes.ts unchanged: they read as sunlit shop interiors.)
import { ctex, rng } from "../bridge/paint";

/** cached texture whose painter receives the canvas size */
export const ctex3 = (key: string, w: number, h: number, draw: (g: CanvasRenderingContext2D, w: number, h: number) => void) =>
  ctex(key, w, h, (g) => draw(g, w, h));
import { INK, roundRectPts, type C3 } from "../vending/art";
import { bowlImg, canImg, lanternImg } from "../vending/scenes";

const FONT = '"Baloo 2", "Nunito", sans-serif';

const rr = (g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) => {
  g.beginPath(); roundRectPts(x, y, w, h, r).forEach(([px, py], i) => (i ? g.lineTo(px, py) : g.moveTo(px, py))); g.closePath();
};
const txt = (g: CanvasRenderingContext2D, text: string, x: number, y: number, size: number, fill: string, stroke: string | null = INK, lw = 0, weight = 800, font = FONT) => {
  g.save();
  g.font = `${weight} ${size}px ${font}`; g.textAlign = "center"; g.textBaseline = "middle"; g.lineJoin = "round"; g.lineCap = "round";
  if (stroke && lw > 0) { g.lineWidth = lw; g.strokeStyle = stroke; g.strokeText(text, x, y); }
  g.fillStyle = fill; g.fillText(text, x, y);
  g.restore();
};

// ---------------- hero machine marquee (4.9 m x 1.06 m) ----------------
export const header3Tex = () => ctex3("v3header", 1960, 424, (g, w, h) => {
  const gr = g.createLinearGradient(0, 0, 0, h);
  gr.addColorStop(0, "#ff6a3e"); gr.addColorStop(0.45, "#e93a3c"); gr.addColorStop(1, "#c22535");
  rr(g, 0, 0, w, h, 34); g.fillStyle = gr; g.fill();
  // sunburst rays
  g.save(); rr(g, 0, 0, w, h, 34); g.clip();
  g.globalAlpha = 0.12; g.fillStyle = "#fff3c4";
  for (let i = 0; i < 9; i++) { const x = w * (0.5 + i * 0.14); g.beginPath(); g.moveTo(x, h); g.lineTo(x + 70, h); g.lineTo(x + 260, 0); g.lineTo(x + 190, 0); g.closePath(); g.fill(); }
  g.restore();
  rr(g, 14, 14, w - 28, h - 28, 26); g.lineWidth = 12; g.strokeStyle = "#fff3d6"; g.stroke();
  rr(g, 34, 34, w - 68, h - 68, 18); g.lineWidth = 6; g.strokeStyle = "#ffd84a"; g.stroke();
  // bowl badge on the left
  g.beginPath(); g.arc(176, h / 2, 140, 0, Math.PI * 2); g.fillStyle = "#fff3d6"; g.fill(); g.lineWidth = 12; g.strokeStyle = INK; g.stroke();
  g.drawImage(bowlImg(), 50, h / 2 - 118, 252, 207);
  // RAMEN with a chunky drop shadow
  txt(g, "RAMEN", 760, h * 0.46 + 14, 236, "#7a1420", "#7a1420", 34);
  txt(g, "RAMEN", 760, h * 0.46, 236, "#fff6e2", INK, 30);
  // right column
  txt(g, "HOT & FRESH", 1440, h * 0.36 + 7, 104, "#7a1420", "#7a1420", 20);
  txt(g, "HOT & FRESH", 1440, h * 0.36, 104, "#ffe14d", INK, 18);
  txt(g, "ONE BUTTON", 1440, h * 0.70 + 6, 84, "#7a1420", "#7a1420", 16);
  txt(g, "ONE BUTTON", 1440, h * 0.70, 84, "#fff6e2", INK, 16);
  rr(g, 0, 0, w, h, 34); g.lineWidth = 16; g.strokeStyle = INK; g.stroke();
});

// ---------------- hero machine left door (2.17 m x 3.16 m, 600 px/m) ----------------
export const doorL3Tex = () => ctex3("v3doorL", 1302, 1896, (g, w, h) => {
  const S = w / 2.17, X = (m: number) => m * S, Y = (m: number) => m * S;
  const gr = g.createLinearGradient(0, 0, w, h);
  gr.addColorStop(0, "#ff605c"); gr.addColorStop(0.45, "#ee3e47"); gr.addColorStop(1, "#cb2b39");
  g.fillStyle = gr; g.fillRect(0, 0, w, h);
  // soft sun sheen top-left
  const sh = g.createLinearGradient(0, 0, w * 0.6, h * 0.5);
  sh.addColorStop(0, "rgba(255,240,210,0.28)"); sh.addColorStop(1, "rgba(255,240,210,0)");
  g.fillStyle = sh; g.fillRect(0, 0, w, h);
  rr(g, X(0.07), Y(0.07), X(2.03), Y(3.02), 30); g.lineWidth = 13; g.strokeStyle = "#ffe9c9"; g.stroke();
  // menu board
  rr(g, X(0.16), Y(0.24), X(1.85), Y(1.5), 28); g.fillStyle = "#fff4dc"; g.fill();
  g.lineWidth = 12; g.strokeStyle = INK; g.stroke();
  // red header strip inside the board
  rr(g, X(0.24), Y(0.31), X(1.69), Y(0.27), 16); g.fillStyle = "#e8483f"; g.fill(); g.lineWidth = 8; g.strokeStyle = INK; g.stroke();
  txt(g, "RAMEN WALL", X(1.085), Y(0.455), Y(0.175), "#fff6e2", INK, 9);
  const tiles: { label: string; col: string; kind: "bowl" | "coffee" | "corn" | "oden" | "tea" | "curry" }[] = [
    { label: "RAMEN", col: "#e8483f", kind: "bowl" }, { label: "COFFEE", col: "#2c5fb8", kind: "coffee" }, { label: "CORN", col: "#e8a51e", kind: "corn" },
    { label: "ODEN", col: "#d8343f", kind: "oden" }, { label: "TEA", col: "#2e9c62", kind: "tea" }, { label: "CURRY", col: "#c66a24", kind: "curry" },
  ];
  tiles.forEach((t, i) => {
    const cx = 0.24 + (i % 3) * 0.575, cy = 0.65 + Math.floor(i / 3) * 0.52;
    rr(g, X(cx), Y(cy), X(0.535), Y(0.45), 16); g.fillStyle = "#fffaf0"; g.fill(); g.lineWidth = 8; g.strokeStyle = INK; g.stroke();
    rr(g, X(cx + 0.02), Y(cy + 0.02), X(0.495), Y(0.13), 11); g.fillStyle = t.col; g.fill();
    txt(g, t.label, X(cx + 0.2675), Y(cy + 0.088), Y(0.088), "#fff8ec", INK, 5);
    if (t.kind === "bowl" || t.kind === "curry") {
      g.drawImage(bowlImg(), X(cx + 0.09), Y(cy + 0.165), X(0.36), Y(0.30));
    } else if (t.kind === "tea") {
      rr(g, X(cx + 0.2), Y(cy + 0.17), X(0.14), Y(0.21), 8); g.fillStyle = "#2e9c62"; g.fill(); g.lineWidth = 6; g.strokeStyle = INK; g.stroke();
      g.fillStyle = "#fff3da"; g.fillRect(X(cx + 0.2), Y(cy + 0.255), X(0.14), Y(0.05));
    } else {
      g.drawImage(canImg(t.kind), X(cx + 0.19), Y(cy + 0.155), X(0.16), Y(0.25));
    }
    txt(g, "¥200", X(cx + 0.4), Y(cy + 0.415), Y(0.062), "#6a4a55", null, 0, 700);
  });
  // ticket slot
  txt(g, "TICKET", X(0.55), Y(1.92), Y(0.115), "#fff3d6", INK, 8);
  rr(g, X(0.3), Y(2.24), X(0.5), Y(0.2), 14); g.fillStyle = "#241726"; g.fill(); g.lineWidth = 9; g.strokeStyle = "#ffd35a"; g.stroke();
  rr(g, X(0.36), Y(2.30), X(0.38), Y(0.065), 8); g.fillStyle = "#ffd35a"; g.fill();
  // button socket (the 3D button sits on top of this ring)
  const bx = X(1.67), by = Y(2.12);
  g.beginPath(); g.arc(bx, by, X(0.29), 0, Math.PI * 2); g.fillStyle = "#ffe9c9"; g.fill(); g.lineWidth = 12; g.strokeStyle = INK; g.stroke();
  g.beginPath(); g.arc(bx, by, X(0.24), 0, Math.PI * 2); g.fillStyle = "#5a1626"; g.fill();
  txt(g, "PUSH", X(1.67), Y(2.53), Y(0.15), "#fff3d6", INK, 9);
  // bottom sticker band
  rr(g, X(0.24), Y(2.7), X(1.69), Y(0.32), 16); g.fillStyle = "#ffe14d"; g.fill(); g.lineWidth = 8; g.strokeStyle = INK; g.stroke();
  txt(g, "HOT OR COLD • ONE BUTTON", X(1.085), Y(2.865), Y(0.1), "#4a1220", null, 0);
  for (const [sx, sy] of [[0.15, 0.15], [2.02, 0.15], [0.15, 3.01], [2.02, 3.01]] as const) {
    g.beginPath(); g.arc(X(sx), Y(sy), X(0.032), 0, Math.PI * 2); g.fillStyle = "#ffd9b0"; g.fill(); g.lineWidth = 4; g.strokeStyle = INK; g.stroke();
  }
  g.lineWidth = 16; g.strokeStyle = INK; g.strokeRect(8, 8, w - 16, h - 16);
});

// ---------------- hero machine right door (2.17 m x 3.16 m) ----------------
export const WIN3 = { x0: 0.22, x1: 2.08, y0: 0.18, y1: 2.41 };
export const doorR3Tex = () => ctex3("v3doorR", 1302, 1896, (g, w, h) => {
  const S = w / 2.17, X = (m: number) => m * S, Y = (m: number) => m * S;
  const gr = g.createLinearGradient(0, 0, w, h);
  gr.addColorStop(0, "#ff605c"); gr.addColorStop(0.45, "#ee3e47"); gr.addColorStop(1, "#cb2b39");
  g.fillStyle = gr; g.fillRect(0, 0, w, h);
  const sh = g.createLinearGradient(0, 0, w * 0.6, h * 0.5);
  sh.addColorStop(0, "rgba(255,240,210,0.28)"); sh.addColorStop(1, "rgba(255,240,210,0)");
  g.fillStyle = sh; g.fillRect(0, 0, w, h);
  rr(g, X(0.07), Y(0.07), X(2.03), Y(3.02), 30); g.lineWidth = 13; g.strokeStyle = "#ffe9c9"; g.stroke();
  // window recess
  rr(g, X(WIN3.x0 - 0.075), Y(WIN3.y0 - 0.075), X(WIN3.x1 - WIN3.x0 + 0.15), Y(WIN3.y1 - WIN3.y0 + 0.15), 26); g.fillStyle = "#ffe3c2"; g.fill();
  g.lineWidth = 12; g.strokeStyle = INK; g.stroke();
  rr(g, X(WIN3.x0), Y(WIN3.y0), X(WIN3.x1 - WIN3.x0), Y(WIN3.y1 - WIN3.y0), 18); g.fillStyle = "#3a1712"; g.fill();
  // lower panels
  rr(g, X(0.22), Y(2.56), X(1.86), Y(0.27), 14); g.fillStyle = "#ffe14d"; g.fill(); g.lineWidth = 8; g.strokeStyle = INK; g.stroke();
  txt(g, "HOT MEALS SERVED HERE", X(1.085), Y(2.695), Y(0.118), "#4a1220", null, 0);
  rr(g, X(0.22), Y(2.91), X(1.86), Y(0.12), 10); g.fillStyle = "#e8483f"; g.fill(); g.lineWidth = 6; g.strokeStyle = INK; g.stroke();
  for (const [lx, ly] of [[0.08, 0.1], [2.09, 0.1], [0.08, 3.06], [2.09, 3.06]] as const) {
    g.beginPath(); g.arc(X(lx), Y(ly), X(0.032), 0, Math.PI * 2); g.fillStyle = "#fff0b0"; g.fill(); g.lineWidth = 5; g.strokeStyle = INK; g.stroke();
  }
  g.lineWidth = 16; g.strokeStyle = INK; g.strokeRect(8, 8, w - 16, h - 16);
});

// ---------------- painted vertical signboards (300 x 860 design) ----------------
export const sign3Tex = (key: string, text: string[], cols: { bg: string; edge: string; txt: string }) => ctex3("v3sign" + key, 420, 1200, (g, w, h) => {
  const S = w / 300;
  g.clearRect(0, 0, w, h);
  rr(g, 6 * S, 6 * S, w - 12 * S, h - 12 * S, 26 * S); g.fillStyle = cols.bg; g.fill();
  const gr = g.createLinearGradient(0, 0, 0, h);
  gr.addColorStop(0, "rgba(255,255,255,0.22)"); gr.addColorStop(0.4, "rgba(255,255,255,0)"); gr.addColorStop(1, "rgba(0,0,0,0.16)");
  g.fillStyle = gr; g.fill();
  g.lineWidth = 12 * S; g.strokeStyle = INK; g.stroke();
  rr(g, 22 * S, 22 * S, w - 44 * S, h - 44 * S, 16 * S); g.lineWidth = 7 * S; g.strokeStyle = cols.edge; g.stroke();
  const n = text.length, step = (h - 120 * S) / n;
  text.forEach((ch, i) => {
    const size = Math.min(w * 0.56, step * 0.74);
    txt(g, ch, w / 2, 60 * S + step * (i + 0.5), size, cols.txt, INK, 10 * S, 800, FONT);
  });
  // top + bottom bulbs
  for (const y of [40 * S, h - 40 * S]) for (const x of [w * 0.3, w * 0.7]) { g.beginPath(); g.arc(x, y, 9 * S, 0, Math.PI * 2); g.fillStyle = "#fff3c4"; g.fill(); g.lineWidth = 4 * S; g.strokeStyle = INK; g.stroke(); }
});

// ---------------- bright painted town house (backdrop row) ----------------
export type HousePaint = {
  wall: string; wall2?: string; timber: string; roof: string; floors: number; cols: number; seed: number;
  sign?: string; signBg?: string; signTxt?: string; awn?: [string, string]; door?: boolean;
};
export const houseTex = (key: string, wm: number, hm: number, o: HousePaint) => {
  const PX = Math.min(110, 1600 / Math.max(wm, hm));
  const W = Math.round(wm * PX), H = Math.round(hm * PX), m = (v: number) => v * PX;
  return ctex3("v3house" + key, W, H, (g) => {
    const r = rng(key.length * 131 + key.charCodeAt(0));
    const { wall, wall2 = "#f6e2bf", timber } = o;
    const gr = g.createLinearGradient(0, 0, 0, H);
    gr.addColorStop(0, wall); gr.addColorStop(1, wall2); g.fillStyle = gr; g.fillRect(0, 0, W, H);
    // plaster mottling
    for (let i = 0; i < 26; i++) {
      g.fillStyle = r() > 0.5 ? "rgba(255,255,255,0.07)" : "rgba(120,80,50,0.05)";
      g.beginPath(); g.ellipse(r() * W, r() * H, m(0.3 + r() * 0.9), m(0.2 + r() * 0.5), r() * 3, 0, Math.PI * 2); g.fill();
    }
    // ground-floor shopfront band (if any): timber wainscot + noren
    const fh = H / o.floors;
    // timber frame
    g.fillStyle = timber;
    g.fillRect(0, 0, W, m(0.16));
    for (let f = 1; f < o.floors; f++) g.fillRect(0, f * fh - m(0.07), W, m(0.14));
    g.fillRect(0, H - m(0.18), W, m(0.18));
    // windows (the top floor with a sign band is skipped: the sign takes that floor)
    for (let f = 0; f < o.floors; f++) {
      if (f === 0 && o.door) continue;
      if (f === o.floors - 1 && o.sign) continue;
      for (let c = 0; c < o.cols; c++) {
        const cw = W / o.cols, wx = c * cw + cw * 0.2, ww = cw * 0.6;
        const wy = f * fh + fh * 0.2, wh = fh * 0.54;
        rr(g, wx - m(0.06), wy - m(0.06), ww + m(0.12), wh + m(0.12), m(0.06)); g.fillStyle = "#fff6e6"; g.fill(); g.lineWidth = m(0.028); g.strokeStyle = INK; g.stroke();
        const gl = g.createLinearGradient(wx, wy, wx + ww * 0.4, wy + wh);
        gl.addColorStop(0, "#8fc4f2"); gl.addColorStop(0.55, "#4f86d0"); gl.addColorStop(1, "#2f5fb0");
        g.fillStyle = gl; g.fillRect(wx, wy, ww, wh);
        g.save(); g.beginPath(); g.rect(wx, wy, ww, wh); g.clip();
        g.fillStyle = "rgba(255,255,255,0.3)";
        g.beginPath(); g.moveTo(wx + ww * 0.1, wy + wh); g.lineTo(wx + ww * 0.34, wy + wh); g.lineTo(wx + ww * 0.78, wy); g.lineTo(wx + ww * 0.54, wy); g.fill();
        g.restore();
        // lattice
        g.strokeStyle = timber; g.lineWidth = m(0.035);
        g.beginPath(); g.moveTo(wx + ww / 2, wy); g.lineTo(wx + ww / 2, wy + wh); g.moveTo(wx, wy + wh / 2); g.lineTo(wx + ww, wy + wh / 2); g.stroke();
        g.lineWidth = m(0.025); g.strokeStyle = INK; g.strokeRect(wx, wy, ww, wh);
        // flower box
        if (r() > 0.35) {
          g.fillStyle = "#b5603a"; g.fillRect(wx - m(0.02), wy + wh + m(0.05), ww + m(0.04), m(0.13));
          g.lineWidth = m(0.022); g.strokeStyle = INK; g.strokeRect(wx - m(0.02), wy + wh + m(0.05), ww + m(0.04), m(0.13));
          for (let i = 0; i < 5; i++) { g.fillStyle = ["#3ba85a", "#e8483f", "#ffd84a", "#3ba85a", "#ff7aa8"][i]; g.beginPath(); g.arc(wx + ww * (0.12 + i * 0.19), wy + wh + m(0.035), m(0.055), 0, Math.PI * 2); g.fill(); }
        }
      }
    }
    // shop sign band on the top floor
    if (o.sign) {
      const sy = (o.floors - 1) * fh + fh * 0.16;
      const sw = W * 0.78, sx = W * 0.11, shh = fh * 0.66;
      rr(g, sx, sy, sw, shh, m(0.12)); g.fillStyle = o.signBg ?? "#2a2348"; g.fill(); g.lineWidth = m(0.06); g.strokeStyle = INK; g.stroke();
      rr(g, sx + m(0.09), sy + m(0.09), sw - m(0.18), shh - m(0.18), m(0.08)); g.lineWidth = m(0.035); g.strokeStyle = "rgba(255,240,200,0.75)"; g.stroke();
      txt(g, o.sign, sx + sw / 2, sy + shh * 0.52, Math.min(shh * 0.5, (sw * 0.86) / (o.sign.length * 0.56)), o.signTxt ?? "#fff3d6", INK, m(0.07));
      for (const bx of [sx - m(0.2), sx + sw + m(0.2)]) { g.beginPath(); g.arc(bx, sy + shh * 0.5, m(0.11), 0, Math.PI * 2); g.fillStyle = "#ffe9a0"; g.fill(); g.lineWidth = m(0.04); g.strokeStyle = INK; g.stroke(); }
      // little eave over the sign
      g.fillStyle = o.roof; g.fillRect(sx - m(0.3), sy - m(0.2), sw + m(0.6), m(0.16));
      g.lineWidth = m(0.04); g.strokeStyle = INK; g.strokeRect(sx - m(0.3), sy - m(0.2), sw + m(0.6), m(0.16));
    }
    // door / noren curtain at street level (door option)
    if (o.door) {
      const dw = m(1.5), dx = W * 0.5 - dw / 2, dy = H - m(2.05), dh = m(1.9);
      rr(g, dx, dy, dw, dh, m(0.06)); g.fillStyle = "#3a2a30"; g.fill(); g.lineWidth = m(0.05); g.strokeStyle = INK; g.stroke();
      const n = 3;
      for (let i = 0; i < n; i++) {
        const nx = dx - m(0.12) + (i * (dw + m(0.24))) / n, nw = (dw + m(0.24)) / n - m(0.05);
        rr(g, nx, dy - m(0.1), nw, dh * 0.52, m(0.04)); g.fillStyle = o.awn ? o.awn[0] : "#c8343f"; g.fill(); g.lineWidth = m(0.04); g.strokeStyle = INK; g.stroke();
      }
      txt(g, "R", dx + dw / 2, dy + dh * 0.16, dh * 0.3, "#fff3d6", INK, m(0.05));
    }
    // side posts
    g.fillStyle = timber; g.fillRect(0, 0, m(0.16), H); g.fillRect(W - m(0.16), 0, m(0.16), H);
    // warm inner glow at sill of the lowest window row
    const bw = g.createLinearGradient(0, H * 0.6, 0, H);
    bw.addColorStop(0, "rgba(255,220,170,0)"); bw.addColorStop(1, "rgba(255,220,170,0.18)");
    g.fillStyle = bw; g.fillRect(0, H * 0.6, W, H * 0.4);
  });
};

// ---------------- striped awning (alpha cut at the scalloped edge) ----------------
export const awningTex = (key: string, a: string, b: string) => ctex3("v3awn" + key, 512, 160, (g, w, h) => {
  g.clearRect(0, 0, w, h);
  const n = 8, sw = w / n;
  for (let i = 0; i < n; i++) {
    g.fillStyle = i % 2 ? b : a;
    g.fillRect(i * sw, 0, sw + 1, 128);
    g.beginPath(); g.arc(i * sw + sw / 2, 128, sw / 2, 0, Math.PI); g.fill();
  }
  const gr = g.createLinearGradient(0, 0, 0, 150);
  gr.addColorStop(0, "rgba(255,255,255,0.16)"); gr.addColorStop(0.6, "rgba(0,0,0,0)"); gr.addColorStop(1, "rgba(0,0,0,0.2)");
  g.fillStyle = gr; g.fillRect(0, 0, w, 156);
});

// ---------------- overhead lantern string (11 m x 2.55 m plane) ----------------
export const lanternStrTex = (si: number) => ctex3("v3lantern" + si, 1120, 260, (g, w, h) => {
  g.clearRect(0, 0, w, h);
  g.strokeStyle = "#3a2a30"; g.lineWidth = 10; g.lineCap = "round";
  g.beginPath();
  for (let i = 0; i <= 30; i++) { const u = i / 30, y = 26 + Math.sin(u * Math.PI) * 58; if (i) g.lineTo(u * w, y); else g.moveTo(u * w, y); }
  g.stroke();
  for (let i = 0; i < 5; i++) {
    const u = 0.12 + i * 0.19, y = 30 + Math.sin(u * Math.PI) * 58 + 44;
    const col: C3 = (i + si) % 2 === 0 ? ["#ff5a3c", "#b8231f", "#ffb08a"] : ["#ffcf4d", "#c47a1e", "#fff0b0"];
    g.strokeStyle = "#3a2a30"; g.lineWidth = 6; g.beginPath(); g.moveTo(u * w, y - 10); g.lineTo(u * w, y + 14); g.stroke();
    g.drawImage(lanternImg(col), u * w - 46, y, 92, 108);
  }
});

// ---------------- shop-front shutter / base band for the alley walls (repeatable) ----------------
export const pavementSeamTex = () => ctex3("v3seam", 64, 64, (g, w, h) => {
  g.clearRect(0, 0, w, h);
  g.fillStyle = "rgba(60,40,30,0.35)"; g.fillRect(0, 0, w, 4); g.fillRect(0, 0, 4, h);
});

export type { C3 };

// ---------------- bright daylight regular vending machine front (1.06 m x 2.0 m) ----------------
type MTheme = { body: [string, string, string]; header: string; headCol: string; headTxt: string; cans: ("coffee" | "corn" | "oden")[]; canCols: string[]; tag: string; tagCol: string };
const MT: Record<string, MTheme> = {
  coffee: { body: ["#2e6ae0", "#153a8e", "#7fb0ff"], header: "HOT COFFEE", headCol: "#16307a", headTxt: "#ffe9b8", cans: ["coffee", "coffee", "coffee", "coffee"], canCols: ["#f2a23c", "#2c5fb8", "#f2a23c", "#2c5fb8"], tag: "HOT", tagCol: "#ff5a3c" },
  corn: { body: ["#ffcf42", "#e09a1e", "#ffe98a"], header: "CORN SOUP", headCol: "#d88f14", headTxt: "#fff8e8", cans: ["corn", "corn", "corn", "corn"], canCols: ["#ffd44a", "#fff3d6", "#ffd44a", "#fff3d6"], tag: "HOT", tagCol: "#ff5a3c" },
  oden: { body: ["#ef4a44", "#a3202e", "#ff8076"], header: "ODEN", headCol: "#8c1c28", headTxt: "#fff1dc", cans: ["oden", "oden", "oden", "oden"], canCols: ["#e8483f", "#fff1dc", "#e8483f", "#fff1dc"], tag: "HOT", tagCol: "#ff5a3c" },
  tea: { body: ["#31b074", "#187050", "#7ce8ae"], header: "GREEN TEA", headCol: "#145a3d", headTxt: "#eafff2", cans: ["coffee", "coffee", "coffee", "coffee"], canCols: ["#2ea36a", "#c8f0d0", "#2ea36a", "#c8f0d0"], tag: "COLD", tagCol: "#2f7dd8" },
  soda: { body: ["#eef2ff", "#a9b8e0", "#ffffff"], header: "SODA POP", headCol: "#2a55b8", headTxt: "#fff8ec", cans: ["coffee", "coffee", "coffee", "coffee"], canCols: ["#e8483f", "#2d63c9", "#ffd44a", "#2ea36a"], tag: "COLD", tagCol: "#2f7dd8" },
  ramen: { body: ["#e4454c", "#9c1f2c", "#ff7a70"], header: "RAMEN", headCol: "#3a2258", headTxt: "#ffe27a", cans: ["oden", "oden", "oden", "oden"], canCols: ["#ffd44a", "#e8483f", "#ffd44a", "#e8483f"], tag: "HOT", tagCol: "#ff5a3c" },
};
export const machine3Tex = (kind: string) => ctex3("v3machine" + kind, 636, 1200, (g, w, h) => {
  const t = MT[kind] ?? MT.coffee;
  const S = w / 1.06, X = (m: number) => m * S, Y = (m: number) => m * S;
  const gr = g.createLinearGradient(0, 0, w, h);
  gr.addColorStop(0, t.body[2]); gr.addColorStop(0.28, t.body[0]); gr.addColorStop(1, t.body[1]);
  g.fillStyle = gr; g.fillRect(0, 0, w, h);
  // header band
  rr(g, X(0.05), Y(0.05), X(0.96), Y(0.24), 16); g.fillStyle = t.headCol; g.fill();
  g.lineWidth = 8; g.strokeStyle = INK; g.stroke();
  txt(g, t.header, X(0.53), Y(0.175), Y(0.145), t.headTxt, null, 0);
  // bright glass display
  rr(g, X(0.07), Y(0.34), X(0.92), Y(1.05), 16); g.fillStyle = "#dff2ff"; g.fill();
  g.lineWidth = 9; g.strokeStyle = INK; g.stroke();
  const dg = g.createLinearGradient(0, Y(0.36), 0, Y(1.40));
  dg.addColorStop(0, "rgba(255,255,255,0.55)"); dg.addColorStop(0.45, "rgba(170,215,255,0.18)"); dg.addColorStop(1, "rgba(40,80,160,0.22)");
  rr(g, X(0.085), Y(0.355), X(0.89), Y(1.01), 12); g.fillStyle = dg; g.fill();
  for (let r = 0; r < 2; r++) {
    const sy = 0.44 + r * 0.5;
    g.fillStyle = "rgba(255,255,255,0.9)"; g.fillRect(X(0.1), Y(sy - 0.045), X(0.86), Y(0.028));
    g.fillStyle = "rgba(40,60,120,0.28)"; g.fillRect(X(0.1), Y(sy - 0.017), X(0.86), Y(0.014));
    for (let c = 0; c < 4; c++) {
      const cx = 0.115 + c * 0.212;
      rr(g, X(cx), Y(sy), X(0.17), Y(0.36), 10); g.fillStyle = t.canCols[(c + r) % t.canCols.length]; g.fill();
      g.lineWidth = 6; g.strokeStyle = INK; g.stroke();
      g.fillStyle = "#e4e9f2"; g.fillRect(X(cx + 0.01), Y(sy + 0.02), X(0.15), Y(0.045));
      g.fillStyle = "rgba(255,255,255,0.8)"; g.fillRect(X(cx + 0.025), Y(sy + 0.11), X(0.12), Y(0.11));
      g.fillStyle = "rgba(40,30,70,0.6)"; g.fillRect(X(cx + 0.04), Y(sy + 0.14), X(0.09), Y(0.025));
      g.fillStyle = "rgba(255,255,255,0.45)"; g.fillRect(X(cx + 0.02), Y(sy + 0.08), X(0.022), Y(0.24));
    }
    g.fillStyle = "#ffe14d"; g.fillRect(X(0.1), Y(sy + 0.385), X(0.86), Y(0.07));
    g.lineWidth = 5; g.strokeStyle = INK; g.strokeRect(X(0.1), Y(sy + 0.385), X(0.86), Y(0.07));
    for (let c = 0; c < 4; c++) txt(g, c % 2 ? "¥150" : "¥200", X(0.206 + c * 0.212), Y(sy + 0.421), Y(0.058), "#3a1220", null, 0, 800);
  }
  // glass shine
  g.save(); rr(g, X(0.085), Y(0.355), X(0.89), Y(1.01), 12); g.clip();
  g.fillStyle = "rgba(255,255,255,0.34)"; g.beginPath(); g.moveTo(X(0.3), Y(0.3)); g.lineTo(X(0.55), Y(0.3)); g.lineTo(X(0.2), Y(1.45)); g.lineTo(X(0.0), Y(1.45)); g.fill();
  g.fillStyle = "rgba(255,255,255,0.2)"; g.beginPath(); g.moveTo(X(0.66), Y(0.3)); g.lineTo(X(0.76), Y(0.3)); g.lineTo(X(0.42), Y(1.45)); g.lineTo(X(0.32), Y(1.45)); g.fill();
  g.restore();
  // control panel + slotted vent
  rr(g, X(0.07), Y(1.46), X(0.92), Y(0.24), 14); g.fillStyle = "#fff3de"; g.fill(); g.lineWidth = 8; g.strokeStyle = INK; g.stroke();
  rr(g, X(0.1), Y(1.49), X(0.3), Y(0.18), 10); g.fillStyle = t.tagCol; g.fill(); g.lineWidth = 6; g.strokeStyle = INK; g.stroke();
  txt(g, t.tag, X(0.25), Y(1.585), Y(0.11), "#fff8ec", null, 0, 800);
  for (let i = 0; i < 3; i++) { g.beginPath(); g.arc(X(0.55 + i * 0.12), Y(1.58), X(0.04), 0, Math.PI * 2); g.fillStyle = i === 1 ? "#ffd44a" : "#5fe39a"; g.fill(); g.lineWidth = 5; g.strokeStyle = INK; g.stroke(); }
  rr(g, X(0.88), Y(1.52), X(0.04), Y(0.1), 5); g.fillStyle = "#241726"; g.fill();
  rr(g, X(0.12), Y(1.76), X(0.82), Y(0.16), 12); g.fillStyle = "#2a2338"; g.fill(); g.lineWidth = 8; g.strokeStyle = INK; g.stroke();
  rr(g, X(0.16), Y(1.79), X(0.74), Y(0.045), 8); g.fillStyle = "rgba(255,255,255,0.25)"; g.fill();
  txt(g, kind === "oden" ? "HAPPY WINTER" : kind === "corn" ? "SWEET & HOT" : kind === "coffee" ? "FRESH & HOT" : "ICE COLD", X(0.53), Y(1.955), Y(0.07), "#fff8ec", INK, 5, 800);
  rr(g, 0, 0, w, h, 14); g.lineWidth = 12; g.strokeStyle = INK; g.stroke();
});
