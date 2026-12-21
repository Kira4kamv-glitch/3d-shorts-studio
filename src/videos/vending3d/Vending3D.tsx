// "Ramen Wall" (3D bridge-style rebuild): 28 s vertical short (1080x1920 @30, rendered at 1.3333 -> 1440x2560).
// One Three.js world (world.ts): bright daylight toon town + red hero ramen machine with hinged doors and a warm
// stall interior, thick InkPass outlines, thin-lens DOF, additive bloom, NEUTRAL tone mapping and a per-shot grade.
// Characters, props and VFX are ink-outlined cards on NOINK. Captions and the FREE starburst are Remotion DOM.
import React, { useEffect, useMemo, useState } from "react";
import * as THREE from "three";
import { AbsoluteFill, continueRender, delayRender, getInputProps, useCurrentFrame } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import { EffectComposer } from "@react-three/postprocessing";
import { BlendFunction, BloomEffect, ToneMappingEffect, ToneMappingMode } from "postprocessing";
import { Vending3DWorld, loadVendingAssets } from "./world";
import { InkPass, noInkFallback } from "../bridge/ink";
import { LensBlur } from "../bridge/lensblur";
import { GradeEffect, type GradeParams } from "../bridge/grade";
import {
  TOTAL, CAPTIONS, captionAt, dofAt, gradeAt, easeOutBack, easeOut, clamp01,
  DOOR_OPEN0, DOOR_OPEN1,
} from "../vending/story";

export const VENDING3D_FRAMES = TOTAL;

type PostToggles = { ink: boolean; lens: boolean; bloom: boolean; grade: boolean };
const toggles = (): PostToggles => ({ ink: true, lens: true, bloom: true, grade: true, ...((getInputProps() as { post?: Partial<PostToggles> }).post ?? {}) });

const makeBloom = () => {
  const b = new BloomEffect({ blendFunction: BlendFunction.ADD, intensity: 0.42, luminanceThreshold: 0.95, luminanceSmoothing: 0.22, mipmapBlur: true, levels: 6, radius: 0.62 });
  const mip = b.mipmapBlurPass;
  const setSize = mip.setSize.bind(mip);
  mip.setSize = (w: number, h: number) => setSize(Math.round((1920 * w) / Math.max(h, 1)), 1920);
  return b;
};

// ---------------- grade presets (bright-day fits; keys: see story.gradeAt) ----------------
const G: Record<string, GradeParams> = {
  neon: {
    ky: [0.034, 0.183, 0.382, 0.661, 0.882, 0.963, 1], sat: [1.0, 1.3, 1.45],
    tintS: [-0.018, 0.03], tintM: [0.016, -0.004], tintH: [0.012, -0.004], vig: [0.12, 0.45],
  },
  punch: {
    ky: [0.03, 0.18, 0.382, 0.668, 0.89, 0.965, 1], sat: [1.02, 1.3, 1.46],
    tintS: [-0.024, 0.036], tintM: [0.03, -0.008], tintH: [0.012, -0.004], vig: [0.09, 0.46],
  },
  amber: {
    ky: [0.034, 0.184, 0.384, 0.663, 0.883, 0.963, 1], sat: [1.0, 1.26, 1.38],
    tintS: [-0.014, 0.034], tintM: [0.024, 0.008], tintH: [0.03, 0.012], vig: [0.13, 0.44],
  },
  cold: {
    ky: [0.03, 0.18, 0.384, 0.664, 0.886, 0.965, 1], sat: [0.96, 1.14, 1.18],
    tintS: [-0.04, 0.01], tintM: [-0.026, 0.0], tintH: [-0.012, 0.002], vig: [0.13, 0.44],
  },
  warm: {
    ky: [0.034, 0.184, 0.384, 0.663, 0.884, 0.964, 1], sat: [1.0, 1.28, 1.4],
    tintS: [-0.01, 0.032], tintM: [0.014, 0.02], tintH: [0.028, 0.012], vig: [0.1, 0.46],
  },
  noir: {
    ky: [0, 0.075, 0.22, 0.5, 0.77, 0.92, 1], sat: [0.6, 0.72, 0.8],
    tintS: [-0.035, 0.02], tintM: [-0.02, 0.0], tintH: [-0.01, 0.0], vig: [0.34, 0.36],
  },
  finale: {
    ky: [0.036, 0.186, 0.386, 0.668, 0.89, 0.966, 1], sat: [1.04, 1.34, 1.48],
    tintS: [-0.014, 0.032], tintM: [0.018, 0.002], tintH: [0.016, 0.0], vig: [0.1, 0.46],
  },
};

const fwd = new THREE.Vector3(), fpt = new THREE.Vector3();

const useAssets = () => {
  const [ready, setReady] = useState(false);
  const [handle] = useState(() => delayRender("vending assets"));
  useEffect(() => { loadVendingAssets().then(() => { setReady(true); continueRender(handle); }); }, [handle]);
  return ready;
};

const Inner: React.FC<{ world: Vending3DWorld }> = ({ world }) => {
  const f = useCurrentFrame();
  const { camera, scene } = useThree();
  const on = useMemo(toggles, []);
  const fx = useMemo(() => ({
    ink: new InkPass(scene, camera as THREE.PerspectiveCamera, { widthNear: 5.6, widthFar: 3.6 }),
    lens: new LensBlur({ maxCoC: 22, nearScale: 1.15 }),
    bloom: makeBloom(),
    tone: new ToneMappingEffect({ mode: ToneMappingMode.NEUTRAL }),
    grade: new GradeEffect(G.neon, 1),
  }), [camera, scene]);
  useEffect(() => () => fx.ink.dispose(), [fx]);
  const post = useMemo(() => (
    <EffectComposer multisampling={4}>
      {on.ink ? <primitive object={fx.ink} dispose={null} /> : null}
      {on.lens ? <primitive object={fx.lens.pre} dispose={null} /> : null}
      {on.lens ? <primitive object={fx.lens.main} dispose={null} /> : null}
      {on.bloom ? <primitive object={fx.bloom} dispose={null} /> : null}
      <primitive object={fx.tone} dispose={null} />
      {on.grade ? <primitive object={fx.grade} dispose={null} /> : null}
    </EffectComposer>
  ), [fx, on]);
  const cam = camera as THREE.PerspectiveCamera;
  world.update(f, cam, scene);
  noInkFallback(world.root);
  const d = dofAt(f);
  cam.getWorldDirection(fwd);
  fpt.set(d.focus[0], d.focus[1], d.focus[2]);
  fx.lens.focus = Math.max(0.3, fpt.sub(cam.position).dot(fwd));
  fx.lens.cInf = d.cInf;
  if (on.grade) {
    const g = gradeAt(f);
    fx.grade.set(G[g.name], g.name2 ? G[g.name2] : undefined, g.t ?? 0);
    fx.grade.amount = 1;
  }
  return (
    <>
      <primitive object={world.root} dispose={null} />
      {post}
    </>
  );
};

const dprOverride = () => (getInputProps() as { post?: { dpr?: number } }).post?.dpr;

// ---------------- DOM overlay: burned-in captions + FREE burst ----------------
const ACCENT = new Set([
  "ramen", "wall", "hot", "chef.", "waiter.", "button.", "4,000,000", "vending", "machines", "street", "restaurant",
  "piping-hot", "coffee", "sweet", "corn", "soup", "oden", "winter", "ticket...", "cook", "glass", "steaming", "bowl",
  "nobody", "expects:", "disaster", "power,", "die.", "open.", "everything...", "one",
]);

const captionStyle: React.CSSProperties = {
  position: "absolute", left: 0, right: 0, bottom: 232, display: "flex", justifyContent: "center", pointerEvents: "none",
  fontFamily: '"Baloo 2", "Nunito", sans-serif', fontWeight: 800, letterSpacing: "-0.01em",
};

const Word: React.FC<{ w: string; idx: number; t: number; big?: boolean }> = ({ w, idx, t, big }) => {
  const clean = w.toLowerCase();
  const accent = ACCENT.has(clean) || ACCENT.has(clean.replace(/[.,!?…]/g, ""));
  const pop = easeOutBack(clamp01((t - idx * 1.4) / 6));
  const s = 0.82 + 0.18 * pop + (big ? 0.16 : 0);
  return (
    <span
      style={{
        display: "inline-block", margin: "0 13px", color: accent ? "#ffe14d" : "#fffdf5",
        fontSize: (big ? 126 : 102), lineHeight: 1.02, WebkitTextStroke: "15px #241726", paintOrder: "stroke fill",
        textShadow: "0 9px 0 #241726, 0 16px 26px rgba(10,6,30,0.55)", transform: `scale(${s}) rotate(${(idx % 2 ? 1.2 : -1.4)}deg)`,
        whiteSpace: "nowrap",
      }}
    >
      {w}
    </span>
  );
};

const Captions: React.FC<{ f: number }> = ({ f }) => {
  const c = captionAt(f);
  if (!c) return null;
  const t = f - c.a, dur = c.b - c.a;
  const out = clamp01((c.b - f) / 3);
  const inK = easeOutBack(clamp01(t / 7));
  const rot = -2 + (c.text.length > 18 ? 1 : 0.6) * Math.sin(t * 0.18);
  let words = c.text.split(" ");
  let body: React.ReactNode;
  if (c.count) {
    const n = Math.round(4000000 * easeOut(clamp01(t / Math.min(24, dur * 0.8))));
    body = (
      <>
        <Word w="Over" idx={0} t={t} />
        <span style={{
          display: "inline-block", margin: "0 13px", color: "#ffe14d", fontSize: 128, lineHeight: 1.02, WebkitTextStroke: "15px #241726",
          paintOrder: "stroke fill", textShadow: "0 9px 0 #241726, 0 16px 26px rgba(10,6,30,0.55)",
          transform: `scale(${0.82 + 0.18 * inK}) rotate(1.2deg)`, fontVariantNumeric: "tabular-nums", whiteSpace: "nowrap",
        }}>{n.toLocaleString("en-US")}</span>
      </>
    );
  } else {
    body = words.map((w, i) => <Word key={i} w={w} idx={i} t={t} />);
  }
  return (
    <div style={{ ...captionStyle, opacity: Math.min(1, inK * 1.4) * out, transform: `translateY(${(1 - inK) * 36}px) rotate(${rot}deg) scale(${0.94 + 0.06 * inK})` }}>
      <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "center", alignItems: "baseline", maxWidth: 980, rowGap: 4 }}>{body}</div>
    </div>
  );
};

const Starburst: React.FC<{ f: number }> = ({ f }) => {
  // green FREE sticker slams in with the last word (f 792+) and jiggles on the beat
  const f0 = 790;
  if (f < f0) return null;
  const k = easeOutBack(clamp01((f - f0) / 9));
  const jig = Math.sin((f - f0) * 0.42) * 3.5 * Math.exp(-(f - f0) / 40);
  const pulse = 1 + 0.035 * Math.sin((f - f0) * 0.5);
  const spikes = 16, R1 = 240, R0 = 178, cx = 270, cy = 250;
  let d = "";
  for (let i = 0; i < spikes * 2; i++) {
    const a = (i / (spikes * 2)) * Math.PI * 2 - Math.PI / 2, r = i % 2 === 0 ? R1 : R0;
    d += `${i ? "L" : "M"}${(cx + Math.cos(a) * r).toFixed(1)},${(cy + Math.sin(a) * r).toFixed(1)} `;
  }
  d += "Z";
  return (
    <div style={{ position: "absolute", left: 0, right: 0, top: 420, display: "flex", justifyContent: "center", pointerEvents: "none" }}>
      <div style={{ transform: `scale(${k * pulse}) rotate(${-8 + jig}deg)`, transformOrigin: "50% 50%", filter: "drop-shadow(0 14px 0 rgba(36,23,38,0.9)) drop-shadow(0 22px 30px rgba(10,6,30,0.55))" }}>
        <svg width="560" height="520" viewBox="0 0 540 500">
          <path d={d} fill="#2ecc71" stroke="#241726" strokeWidth="18" strokeLinejoin="round" />
          <path d={d} fill="none" stroke="#9dffc4" strokeWidth="7" strokeLinejoin="round" transform="translate(270 250) scale(0.86) translate(-270 -250)" opacity="0.85" />
          <text x="270" y={300} textAnchor="middle" fontFamily='"Baloo 2", "Nunito", sans-serif' fontWeight={800} fontSize={176}
            fill="#fffdf5" stroke="#241726" strokeWidth={22} strokeLinejoin="round" paintOrder="stroke fill" transform="rotate(-4 270 250)">FREE</text>
        </svg>
      </div>
    </div>
  );
};

const Flashes: React.FC<{ f: number }> = ({ f }) => {
  // warm reveal burst as the doors fly open + star hit when FREE lands
  const door = f >= DOOR_OPEN0 - 1 && f < DOOR_OPEN1 ? [0.75, 0.55, 0.38, 0.24, 0.14, 0.08][Math.min(5, f - DOOR_OPEN0 + 1)] ?? 0 : 0;
  const free = f >= 792 && f < 797 ? [0.5, 0.36, 0.22, 0.1, 0.04][f - 792] : 0;
  // tiny cut flashes on the first frames of each hard shot (snappy beat edits)
  const cutFlash = ([44, 96, 128, 157, 191, 303, 346, 383, 429, 481, 566, 623, 678, 721, 771].includes(f) ? 0.16 : 0);
  const a = Math.min(1, door + free + cutFlash);
  if (a <= 0.001) return null;
  const warm = free > 0 ? "255,244,200" : "255,236,196";
  return <AbsoluteFill style={{ background: `rgba(${warm},${a})`, pointerEvents: "none" }} />;
};

const Layer: React.FC<{ world: Vending3DWorld }> = ({ world }) => (
  <AbsoluteFill>
    <ThreeCanvas width={1080} height={1920} shadows {...(dprOverride() ? { dpr: dprOverride() } : {})}
      gl={{ antialias: false, stencil: false, powerPreference: "high-performance", toneMappingExposure: 1.0 }}
      camera={{ fov: 44, near: 0.05, far: 1500 }}>
      <Inner world={world} />
    </ThreeCanvas>
  </AbsoluteFill>
);

export const Vending3DShort: React.FC = () => {
  const f = useCurrentFrame();
  const ready = useAssets();
  const world = useMemo(() => (ready ? new Vending3DWorld() : null), [ready]);
  if (!ready || !world) return <AbsoluteFill style={{ background: "#cfe3f2" }} />;
  return (
    <AbsoluteFill style={{ background: "#cfe3f2" }}>
      <Layer world={world} />
      <Flashes f={f} />
      <Starburst f={f} />
      {/* soft bottom gradient so captions always read over the bright set */}
      <AbsoluteFill style={{ background: "linear-gradient(to top, rgba(10,6,28,0.5) 0%, rgba(10,6,28,0.22) 17%, rgba(10,6,28,0) 32%)", pointerEvents: "none" }} />
      {/* re-render captions above gradient */}
      <div style={{ position: "absolute", inset: 0, pointerEvents: "none" }}><Captions f={f} /></div>
      <AbsoluteFill style={{ boxShadow: "inset 0 0 160px rgba(8,4,24,0.28)", pointerEvents: "none" }} />
    </AbsoluteFill>
  );
};

void CAPTIONS;
