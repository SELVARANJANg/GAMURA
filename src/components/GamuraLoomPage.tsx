import React, {
  memo,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  AlignCenterHorizontal,
  AlignCenterVertical,
  AlignEndHorizontal,
  AlignEndVertical,
  AlignStartHorizontal,
  AlignStartVertical,
  ArrowDownToLine,
  ArrowLeft,
  ArrowUpToLine,
  ChevronDown,
  Copy,
  Download,
  FileJson,
  FolderOpen,
  Grid3x3,
  Hand,
  Image as ImageIcon,
  Layers,
  LayoutTemplate,
  Maximize2,
  Minus,
  MousePointer2,
  MoveUpRight,
  PenTool,
  Plus,
  Redo2,
  Shapes as ShapesIcon,
  SlidersHorizontal,
  Sparkles,
  StickyNote,
  Trash2,
  Type,
  Undo2,
  Waves,
} from "lucide-react";

interface GamuraLoomPageProps {
  onBackHome: () => void;
  onBackStore: () => void;
}

type ThemeId = "Aurora" | "Paper" | "Blueprint" | "Neon" | "Sunset";
type ShapeType =
  | "rect"
  | "round"
  | "ellipse"
  | "diamond"
  | "triangle"
  | "hex"
  | "star"
  | "cyl"
  | "cloud"
  | "para";
type ElType = ShapeType | "note" | "text" | "pen" | "image" | "link";
type ToolId = "select" | "hand" | "shape" | "line" | "pen" | "text" | "note";
type FxType = "none" | "shadow" | "glow";
type RouteType = "curve" | "elbow" | "straight";

type LinkEnd = { id?: string; x?: number; y?: number };

interface LoomElement {
  id: string;
  type: ElType;
  x?: number;
  y?: number;
  w?: number;
  h?: number;
  text: string;
  fill?: string;
  stroke: string;
  sw: number;
  dash: boolean;
  op: number;
  fx?: FxType;
  fs: number;
  pts?: [number, number][];
  src?: string;
  from?: LinkEnd;
  to?: LinkEnd;
  route?: RouteType;
  arrow?: boolean;
  flow?: boolean;
}

interface LoomDoc {
  els: LoomElement[];
  theme: ThemeId;
  sketch: boolean;
  snap: boolean;
}

interface Camera {
  x: number;
  y: number;
  k: number;
}

interface LoomTheme {
  id: ThemeId;
  label: string;
  dark: boolean;
  bg: [string, string];
  ink: string;
  dot: string;
  fills: [string, string, string, string];
  accent: string;
}

const THEMES: Record<ThemeId, LoomTheme> = {
  Aurora: {
    id: "Aurora",
    label: "Aurora",
    dark: true,
    bg: ["#0d0b21", "#17324a"],
    ink: "#eef0ff",
    dot: "rgba(255,255,255,0.14)",
    fills: ["#7c5cff", "#14b8a6", "#ec4899", "#f59e0b"],
    accent: "#8b7dff",
  },
  Paper: {
    id: "Paper",
    label: "Paper",
    dark: false,
    bg: ["#faf9f6", "#efede6"],
    ink: "#1d1d1f",
    dot: "rgba(20,22,35,0.14)",
    fills: ["#ffd966", "#a8d8ff", "#ffb3c1", "#b8e6b0"],
    accent: "#5b4bff",
  },
  Blueprint: {
    id: "Blueprint",
    label: "Blueprint",
    dark: true,
    bg: ["#0b3d91", "#07265c"],
    ink: "#e0eeff",
    dot: "rgba(255,255,255,0.18)",
    fills: ["#1d5fd1", "#0e7490", "#4f46e5", "#0369a1"],
    accent: "#60a5fa",
  },
  Neon: {
    id: "Neon",
    label: "Neon",
    dark: true,
    bg: ["#07070b", "#120a1f"],
    ink: "#d9ffef",
    dot: "rgba(57,255,176,0.13)",
    fills: ["#ff2d95", "#00d4ff", "#a3e635", "#a855f7"],
    accent: "#00e5ff",
  },
  Sunset: {
    id: "Sunset",
    label: "Sunset",
    dark: false,
    bg: ["#fff2e8", "#ffd8e4"],
    ink: "#351c2e",
    dot: "rgba(122,46,74,0.16)",
    fills: ["#ff7a59", "#8b5cf6", "#ffbe3d", "#2bb3a3"],
    accent: "#7c3aed",
  },
};

const THEME_LIST: ThemeId[] = ["Aurora", "Paper", "Blueprint", "Neon", "Sunset"];

const SHAPE_LIST: { id: ShapeType; label: string }[] = [
  { id: "rect", label: "Rectangle" },
  { id: "round", label: "Rounded" },
  { id: "ellipse", label: "Ellipse" },
  { id: "diamond", label: "Diamond" },
  { id: "triangle", label: "Triangle" },
  { id: "hex", label: "Hexagon" },
  { id: "star", label: "Star" },
  { id: "cyl", label: "Database" },
  { id: "cloud", label: "Cloud" },
  { id: "para", label: "Input" },
];

const SHAPE_KEYS = new Set<string>(SHAPE_LIST.map((s) => s.id));
const FONT_STACK =
  '-apple-system, BlinkMacSystemFont, "SF Pro Text", "DM Sans", "Segoe UI", Roboto, sans-serif';
const STORAGE_KEY = "gamura_loom_v1";
const LEGACY_STORAGE_KEY = "loom";

const uid = () => Math.random().toString(36).slice(2, 10);

const escXml = (s: string) =>
  String(s).replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ] || c,
  );

const isFiniteNum = (v: unknown): v is number =>
  typeof v === "number" && Number.isFinite(v);

const isValidColor = (v: unknown): v is string =>
  typeof v === "string" &&
  (v === "auto" || v === "none" || /^#[0-9a-f]{6}$/i.test(v));

function contrastInk(hex: string): string {
  if (!/^#[0-9a-f]{6}$/i.test(hex)) return "#17181d";
  const n = parseInt(hex.slice(1), 16);
  const lum = (n >> 16) * 0.299 + ((n >> 8) & 255) * 0.587 + (n & 255) * 0.114;
  return lum > 152 ? "#17181d" : "#ffffff";
}

function shapePath(type: string, w: number, h: number): string {
  const poly = (pts: [number, number][]) =>
    "M" + pts.map((q) => `${q[0] * w} ${q[1] * h}`).join("L") + "Z";
  if (type === "ellipse") {
    return `M0 ${h / 2}a${w / 2} ${h / 2} 0 1 0 ${w} 0a${w / 2} ${h / 2} 0 1 0 ${-w} 0Z`;
  }
  if (type === "round" || type === "note") {
    const r = Math.min(type === "note" ? 6 : 18, w / 2, h / 2);
    return `M${r} 0H${w - r}Q${w} 0 ${w} ${r}V${h - r}Q${w} ${h} ${w - r} ${h}H${r}Q0 ${h} 0 ${h - r}V${r}Q0 0 ${r} 0Z`;
  }
  if (type === "diamond") {
    return poly([
      [0.5, 0],
      [1, 0.5],
      [0.5, 1],
      [0, 0.5],
    ]);
  }
  if (type === "triangle") {
    return poly([
      [0.5, 0],
      [1, 1],
      [0, 1],
    ]);
  }
  if (type === "hex") {
    return poly([
      [0.25, 0],
      [0.75, 0],
      [1, 0.5],
      [0.75, 1],
      [0.25, 1],
      [0, 0.5],
    ]);
  }
  if (type === "para") {
    return poly([
      [0.2, 0],
      [1, 0],
      [0.8, 1],
      [0, 1],
    ]);
  }
  if (type === "star") {
    return poly(
      Array.from({ length: 10 }, (_, i) => {
        const a = -Math.PI / 2 + (i * Math.PI) / 5;
        const r = i % 2 ? 0.23 : 0.5;
        return [0.5 + r * Math.cos(a), 0.53 + r * Math.sin(a)] as [
          number,
          number,
        ];
      }),
    );
  }
  if (type === "cyl") {
    const r = h * 0.13;
    return `M0 ${r}C0 ${-r / 3} ${w} ${-r / 3} ${w} ${r}V${h - r}C${w} ${h + r / 3} 0 ${h + r / 3} 0 ${h - r}ZM0 ${r}C0 ${r * 2.3} ${w} ${r * 2.3} ${w} ${r}`;
  }
  if (type === "cloud") {
    return `M${w * 0.22} ${h * 0.85}C${-w * 0.04} ${h * 0.85} ${-w * 0.04} ${h * 0.42} ${w * 0.2} ${h * 0.4}C${w * 0.18} ${h * 0.08} ${w * 0.55} ${-h * 0.04} ${w * 0.66} ${h * 0.25}C${w * 0.9} ${h * 0.15} ${w * 1.04} ${h * 0.42} ${w * 0.9} ${h * 0.55}C${w * 1.05} ${h * 0.68} ${w * 0.94} ${h * 0.88} ${w * 0.76} ${h * 0.85}Z`;
  }
  return `M0 0H${w}V${h}H0Z`;
}

let measureCtx: CanvasRenderingContext2D | null = null;
function getMeasureCtx(): CanvasRenderingContext2D | null {
  if (typeof document === "undefined") return null;
  if (!measureCtx) {
    measureCtx = document.createElement("canvas").getContext("2d");
  }
  return measureCtx;
}

function wrapText(text: string, maxWidth: number, fontSize: number): string[] {
  const ctx = getMeasureCtx();
  if (ctx) ctx.font = `600 ${fontSize}px ${FONT_STACK}`;
  const measure = (str: string) =>
    ctx ? ctx.measureText(str).width : str.length * fontSize * 0.58;
  const out: string[] = [];
  for (const para of String(text).split("\n")) {
    let line = "";
    for (let word of para.split(" ")) {
      const candidate = line ? `${line} ${word}` : word;
      if (measure(candidate) <= maxWidth) {
        line = candidate;
        continue;
      }
      if (line) out.push(line);
      while (measure(word) > maxWidth && word.length > 1) {
        let i = word.length - 1;
        while (i > 1 && measure(word.slice(0, i)) > maxWidth) i--;
        out.push(word.slice(0, i));
        word = word.slice(i);
      }
      line = word;
    }
    out.push(line);
  }
  return out;
}

function elCenter(e: { x?: number; y?: number; w?: number; h?: number }) {
  return { x: (e.x ?? 0) + (e.w ?? 0) / 2, y: (e.y ?? 0) + (e.h ?? 0) / 2 };
}

function edgePoint(e: LoomElement, toward: { x: number; y: number }) {
  const c = elCenter(e);
  const dx = toward.x - c.x;
  const dy = toward.y - c.y;
  if (!dx && !dy) return c;
  const w = e.w ?? 1;
  const h = e.h ?? 1;
  const nx = dx / (w / 2 || 1);
  const ny = dy / (h / 2 || 1);
  const t =
    e.type === "ellipse"
      ? 1 / Math.hypot(nx, ny)
      : e.type === "diamond"
        ? 1 / (Math.abs(nx) + Math.abs(ny))
        : 1 / Math.max(Math.abs(nx), Math.abs(ny));
  return { x: c.x + dx * t, y: c.y + dy * t };
}

function linkEndpoints(
  l: LoomElement,
  byId: Map<string, LoomElement>,
): [{ x: number; y: number }, { x: number; y: number }, boolean] {
  const A = l.from?.id ? byId.get(l.from.id) : undefined;
  const B = l.to?.id ? byId.get(l.to.id) : undefined;
  const ca = A ? elCenter(A) : { x: l.from?.x ?? 0, y: l.from?.y ?? 0 };
  const cb = B ? elCenter(B) : { x: l.to?.x ?? 0, y: l.to?.y ?? 0 };
  if (l.route !== "straight") {
    const hor = Math.abs(cb.x - ca.x) > Math.abs(cb.y - ca.y);
    const d = hor ? Math.sign(cb.x - ca.x) || 1 : Math.sign(cb.y - ca.y) || 1;
    const side = (el: LoomElement | undefined, c: { x: number; y: number }, s: number) =>
      !el
        ? c
        : hor
          ? { x: c.x + (s * (el.w ?? 0)) / 2, y: c.y }
          : { x: c.x, y: c.y + (s * (el.h ?? 0)) / 2 };
    return [side(A, ca, d), side(B, cb, -d), hor];
  }
  return [A ? edgePoint(A, cb) : ca, B ? edgePoint(B, ca) : cb, false];
}

function computeLinkPath(l: LoomElement, byId: Map<string, LoomElement>) {
  const [a, b, hor] = linkEndpoints(l, byId);
  const m = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
  let d: string;
  let prev = a;
  if (l.route === "straight") {
    d = `M${a.x} ${a.y}L${b.x} ${b.y}`;
  } else {
    const c1 = hor ? { x: m.x, y: a.y } : { x: a.x, y: m.y };
    const c2 = hor ? { x: m.x, y: b.y } : { x: b.x, y: m.y };
    d =
      l.route === "elbow"
        ? `M${a.x} ${a.y}L${c1.x} ${c1.y}L${c2.x} ${c2.y}L${b.x} ${b.y}`
        : `M${a.x} ${a.y}C${c1.x} ${c1.y} ${c2.x} ${c2.y} ${b.x} ${b.y}`;
    prev = c2;
  }
  if (prev.x === b.x && prev.y === b.y) prev = a;
  return { d, a, b, m, ang: Math.atan2(b.y - prev.y, b.x - prev.x) };
}

function elBounds(e: LoomElement, byId: Map<string, LoomElement>) {
  if (e.type !== "link") {
    return { x: e.x ?? 0, y: e.y ?? 0, w: e.w ?? 0, h: e.h ?? 0 };
  }
  const [a, b] = linkEndpoints(e, byId);
  return {
    x: Math.min(a.x, b.x),
    y: Math.min(a.y, b.y),
    w: Math.abs(a.x - b.x),
    h: Math.abs(a.y - b.y),
  };
}

function cleanDoc(raw: unknown): LoomDoc {
  if (!raw || typeof raw !== "object") throw new Error("Invalid document");
  const o = raw as Record<string, unknown>;
  if (!Array.isArray(o.els)) throw new Error("Missing elements");
  const allowed = new Set<string>([
    ...SHAPE_KEYS,
    "note",
    "text",
    "pen",
    "image",
    "link",
  ]);
  const okEnd = (p: unknown): p is LinkEnd => {
    if (!p || typeof p !== "object") return false;
    const ep = p as Record<string, unknown>;
    if (typeof ep.id === "string") return /^\w+$/.test(ep.id);
    return isFiniteNum(ep.x) && isFiniteNum(ep.y);
  };
  const els = o.els.filter((item): item is LoomElement => {
    if (!item || typeof item !== "object") return false;
    const e = item as Record<string, unknown>;
    if (
      typeof e.id !== "string" ||
      !/^\w+$/.test(e.id) ||
      typeof e.type !== "string" ||
      !allowed.has(e.type) ||
      !isValidColor(e.stroke) ||
      !isFiniteNum(e.sw) ||
      !isFiniteNum(e.fs) ||
      !isFiniteNum(e.op ?? 1) ||
      typeof e.text !== "string"
    ) {
      return false;
    }
    if (e.type === "link") {
      return okEnd(e.from) && okEnd(e.to);
    }
    if (
      !isFiniteNum(e.x) ||
      !isFiniteNum(e.y) ||
      !isFiniteNum(e.w) ||
      !isFiniteNum(e.h) ||
      !isValidColor(e.fill) ||
      !["none", "shadow", "glow", undefined].includes(e.fx as string | undefined)
    ) {
      return false;
    }
    if (e.type === "pen") {
      return (
        Array.isArray(e.pts) &&
        e.pts.every(
          (q) =>
            Array.isArray(q) &&
            q.length === 2 &&
            isFiniteNum(q[0]) &&
            isFiniteNum(q[1]),
        )
      );
    }
    if (e.type === "image") {
      return (
        typeof e.src === "string" &&
        /^data:image\/(png|jpeg|webp);base64,[a-z0-9+/=]+$/i.test(e.src)
      );
    }
    return true;
  });
  const theme =
    typeof o.theme === "string" &&
    Object.prototype.hasOwnProperty.call(THEMES, o.theme)
      ? (o.theme as ThemeId)
      : "Aurora";
  return {
    els,
    theme,
    sketch: Boolean(o.sketch),
    snap: o.snap === undefined ? true : Boolean(o.snap),
  };
}

function buildTemplate(
  kind: "flow" | "mind" | "arch" | "blank",
  theme: ThemeId,
): LoomElement[] {
  const fills = THEMES[theme].fills;
  let ci = 0;
  const make = (
    type: ElType,
    x: number,
    y: number,
    w: number,
    h: number,
    text: string,
    extra: Partial<LoomElement> = {},
  ): LoomElement => ({
    id: uid(),
    type,
    x,
    y,
    w,
    h,
    text,
    fill: fills[ci++ % fills.length],
    stroke: "auto",
    sw: 2,
    dash: false,
    op: 1,
    fx: "shadow",
    fs: 16,
    ...extra,
  });
  const link = (
    a: LoomElement,
    b: LoomElement,
    extra: Partial<LoomElement> = {},
  ): LoomElement => ({
    id: uid(),
    type: "link",
    from: { id: a.id },
    to: { id: b.id },
    route: "curve",
    arrow: true,
    flow: false,
    text: "",
    stroke: "auto",
    sw: 2.5,
    dash: false,
    op: 1,
    fs: 13,
    ...extra,
  });

  if (kind === "blank") return [];

  if (kind === "flow") {
    const a = make("round", 0, 0, 180, 72, "Start idea");
    const b = make("diamond", 6, 148, 168, 126, "Is it clear?");
    const d = make("round", 0, 356, 180, 72, "Build it");
    const e = make("cloud", 280, 158, 180, 106, "Rethink");
    const f = make("star", 30, 504, 120, 120, "Ship");
    return [
      a,
      b,
      d,
      e,
      f,
      link(a, b, { flow: true }),
      link(b, d, { text: "Yes", flow: true }),
      link(b, e, { text: "No" }),
      link(d, f, { flow: true }),
    ];
  }

  if (kind === "mind") {
    const hub = make("ellipse", -10, -10, 200, 112, "Big idea", {
      fx: "glow",
      fs: 20,
    });
    const d = make("hex", -280, -140, 148, 82, "Design");
    const c = make("hex", 290, -140, 148, 82, "Code");
    const l = make("hex", -280, 170, 148, 82, "Launch");
    const g = make("hex", 290, 170, 148, 82, "Grow");
    return [
      hub,
      d,
      c,
      l,
      g,
      link(hub, d, { arrow: false }),
      link(hub, c, { arrow: false }),
      link(hub, l, { arrow: false }),
      link(hub, g, { arrow: false }),
    ];
  }

  const client = make("round", 0, 0, 170, 76, "Web App");
  const mobile = make("round", 0, 130, 170, 76, "iOS Client");
  const edge = make("hex", 270, 56, 168, 92, "Edge Gateway", { fx: "glow" });
  const api = make("round", 530, 56, 170, 92, "Core API");
  const db = make("cyl", 790, -24, 150, 112, "Primary DB");
  const cache = make("cloud", 785, 138, 164, 98, "Edge Cache");
  return [
    client,
    mobile,
    edge,
    api,
    db,
    cache,
    link(client, edge, { flow: true }),
    link(mobile, edge, { flow: true }),
    link(edge, api, { text: "gRPC", flow: true }),
    link(api, db, { text: "SQL" }),
    link(api, cache, { dash: true, flow: true }),
  ];
}

function renderSvgLabelXml(
  text: string,
  cx: number,
  cy: number,
  maxW: number,
  fs: number,
  color: string,
): string {
  if (!text) return "";
  const lines = wrapText(text, maxW, fs);
  const lh = fs * 1.25;
  const tspans = lines
    .map(
      (line, i) =>
        `<tspan x="${cx}" y="${cy - ((lines.length - 1) * lh) / 2 + i * lh + fs * 0.35}">${escXml(line)}</tspan>`,
    )
    .join("");
  return `<text font-family="${escXml(FONT_STACK)}" font-size="${fs}" font-weight="600" fill="${color}" text-anchor="middle">${tspans}</text>`;
}

function exportDefsXml(theme: LoomTheme): string {
  return `<linearGradient id="bgg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${theme.bg[0]}"/><stop offset="1" stop-color="${theme.bg[1]}"/></linearGradient>
<filter id="shadow" x="-30%" y="-30%" width="160%" height="170%"><feDropShadow dx="0" dy="10" stdDeviation="10" flood-opacity="0.34"/></filter>
<filter id="glow" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur in="SourceGraphic" stdDeviation="10" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
<filter id="rough" x="-5%" y="-5%" width="110%" height="110%"><feTurbulence type="fractalNoise" baseFrequency="0.035" numOctaves="2" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="5" xChannelSelector="R" yChannelSelector="G"/></filter>`;
}

function elementToXml(
  e: LoomElement,
  theme: LoomTheme,
  byId: Map<string, LoomElement>,
): string {
  const st = e.stroke === "auto" ? theme.ink : e.stroke;
  const dash = e.dash ? ` stroke-dasharray="${e.sw * 3} ${e.sw * 2}"` : "";
  const op = ` opacity="${e.op ?? 1}"`;
  const fx = e.fx && e.fx !== "none" ? ` filter="url(#${e.fx})"` : "";
  if (e.type === "link") {
    const p = computeLinkPath(e, byId);
    const s = 8 + e.sw * 1.6;
    const c = Math.cos(p.ang);
    const n = Math.sin(p.ang);
    const bx = p.b.x - c * s;
    const by = p.b.y - n * s;
    const head = e.arrow
      ? `<path d="M${p.b.x} ${p.b.y}L${bx - n * s * 0.55} ${by + c * s * 0.55}L${bx + n * s * 0.55} ${by - c * s * 0.55}Z" fill="${st}"/>`
      : "";
    let tag = "";
    if (e.text) {
      const lines = wrapText(e.text, 200, e.fs);
      const ctx = getMeasureCtx();
      if (ctx) ctx.font = `600 ${e.fs}px ${FONT_STACK}`;
      const tw =
        Math.max(
          ...lines.map((l) =>
            ctx ? ctx.measureText(l).width : l.length * e.fs * 0.58,
          ),
        ) + 18;
      const th = lines.length * e.fs * 1.25 + 8;
      tag =
        `<rect x="${p.m.x - tw / 2}" y="${p.m.y - th / 2}" width="${tw}" height="${th}" rx="8" fill="${theme.bg[0]}" stroke="${st}" stroke-width="1.5"/>` +
        renderSvgLabelXml(e.text, p.m.x, p.m.y, 200, e.fs, theme.ink);
    }
    return `<g${op}><path d="${p.d}" fill="none" stroke="${st}" stroke-width="${e.sw}" stroke-linejoin="round" stroke-linecap="round"${dash}/>${head}${tag}</g>`;
  }
  const x = e.x ?? 0;
  const y = e.y ?? 0;
  const w = e.w ?? 0;
  const h = e.h ?? 0;
  const tr = ` transform="translate(${x} ${y})"`;
  if (e.type === "pen" && e.pts) {
    const d =
      "M" +
      e.pts.map((q) => `${(q[0] * w).toFixed(1)} ${(q[1] * h).toFixed(1)}`).join("L");
    return `<g${tr}${op}><path d="${d}" fill="none" stroke="${st}" stroke-width="${e.sw}" stroke-linecap="round" stroke-linejoin="round"${dash}/></g>`;
  }
  if (e.type === "image" && e.src) {
    return `<g${tr}${op}><g${fx}><image href="${escXml(e.src)}" width="${w}" height="${h}" preserveAspectRatio="none"/></g>${renderSvgLabelXml(e.text, w / 2, h + e.fs, w, e.fs, theme.ink)}</g>`;
  }
  if (e.type === "text") {
    return `<g${tr}${op}>${renderSvgLabelXml(e.text, w / 2, h / 2, w, e.fs, st)}</g>`;
  }
  const fill = e.fill === "none" || !e.fill ? "transparent" : e.fill;
  const tc =
    e.fill === "none" || !e.fill ? theme.ink : contrastInk(e.fill);
  const inset =
    e.type === "diamond" || e.type === "triangle" || e.type === "star"
      ? 0.56
      : 0.85;
  const ly =
    e.type === "triangle" ? h * 0.66 : e.type === "cyl" ? h * 0.58 : h / 2;
  return `<g${tr}${op}><path d="${shapePath(e.type, w, h)}" fill="${fill}" stroke="${e.sw ? st : "none"}" stroke-width="${e.sw}" stroke-linejoin="round"${dash}${fx}/>${renderSvgLabelXml(e.text, w / 2, ly, Math.max(20, w * inset), e.fs, tc)}</g>`;
}

const ShapeMiniIcon = memo(function ShapeMiniIcon({
  type,
}: {
  type: ShapeType;
}) {
  return (
    <svg width={22} height={18} viewBox="-2 -2 28 24" fill="none">
      <path
        d={shapePath(type, 24, 20)}
        stroke="currentColor"
        strokeWidth="1.9"
        strokeLinejoin="round"
        strokeLinecap="round"
      />
    </svg>
  );
});

const LoomSvgNode = memo(function LoomSvgNode({
  el,
  theme,
  linkPathData,
}: {
  el: LoomElement;
  theme: LoomTheme;
  linkPathData?: ReturnType<typeof computeLinkPath>;
}) {
  const st = el.stroke === "auto" ? theme.ink : el.stroke;
  const dashArr = el.dash ? `${el.sw * 3} ${el.sw * 2}` : undefined;
  const fxFilter =
    el.fx && el.fx !== "none" ? `url(#loom-${el.fx})` : undefined;

  const renderLines = (
    text: string,
    cx: number,
    cy: number,
    maxW: number,
    fs: number,
    color: string,
  ) => {
    if (!text) return null;
    const lines = wrapText(text, maxW, fs);
    const lh = fs * 1.25;
    return (
      <text
        fontFamily={FONT_STACK}
        fontSize={fs}
        fontWeight={600}
        fill={color}
        textAnchor="middle"
        pointerEvents="none"
      >
        {lines.map((line, i) => (
          <tspan
            key={i}
            x={cx}
            y={cy - ((lines.length - 1) * lh) / 2 + i * lh + fs * 0.35}
          >
            {line}
          </tspan>
        ))}
      </text>
    );
  };

  if (el.type === "link" && linkPathData) {
    const p = linkPathData;
    const s = 8 + el.sw * 1.6;
    const c = Math.cos(p.ang);
    const n = Math.sin(p.ang);
    const bx = p.b.x - c * s;
    const by = p.b.y - n * s;
    let tag: React.ReactNode = null;
    if (el.text) {
      const lines = wrapText(el.text, 200, el.fs);
      const ctx = getMeasureCtx();
      if (ctx) ctx.font = `600 ${el.fs}px ${FONT_STACK}`;
      const tw =
        Math.max(
          ...lines.map((l) =>
            ctx ? ctx.measureText(l).width : l.length * el.fs * 0.58,
          ),
        ) + 18;
      const th = lines.length * el.fs * 1.25 + 8;
      tag = (
        <g pointerEvents="none">
          <rect
            x={p.m.x - tw / 2}
            y={p.m.y - th / 2}
            width={tw}
            height={th}
            rx={8}
            fill={theme.bg[0]}
            stroke={st}
            strokeWidth={1.5}
          />
          {renderLines(el.text, p.m.x, p.m.y, 200, el.fs, theme.ink)}
        </g>
      );
    }
    return (
      <g data-id={el.id} opacity={el.op ?? 1} style={{ cursor: "pointer" }}>
        <path
          d={p.d}
          fill="none"
          stroke="transparent"
          strokeWidth={22}
          pointerEvents="stroke"
        />
        <path
          d={p.d}
          fill="none"
          stroke={st}
          strokeWidth={el.sw}
          strokeLinejoin="round"
          strokeLinecap="round"
          strokeDasharray={el.flow ? undefined : dashArr}
          className={el.flow ? "loom-flow" : undefined}
        />
        {el.arrow && (
          <path
            d={`M${p.b.x} ${p.b.y}L${bx - n * s * 0.55} ${by + c * s * 0.55}L${bx + n * s * 0.55} ${by - c * s * 0.55}Z`}
            fill={st}
          />
        )}
        {tag}
      </g>
    );
  }

  const x = el.x ?? 0;
  const y = el.y ?? 0;
  const w = el.w ?? 0;
  const h = el.h ?? 0;

  if (el.type === "pen" && el.pts) {
    const d =
      "M" +
      el.pts
        .map((q) => `${(q[0] * w).toFixed(1)} ${(q[1] * h).toFixed(1)}`)
        .join("L");
    return (
      <g
        data-id={el.id}
        transform={`translate(${x} ${y})`}
        opacity={el.op ?? 1}
        style={{ cursor: "move" }}
      >
        <path
          d={d}
          fill="none"
          stroke="transparent"
          strokeWidth={20}
          pointerEvents="stroke"
        />
        <path
          d={d}
          fill="none"
          stroke={st}
          strokeWidth={el.sw}
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeDasharray={dashArr}
        />
      </g>
    );
  }

  if (el.type === "image" && el.src) {
    return (
      <g
        data-id={el.id}
        transform={`translate(${x} ${y})`}
        opacity={el.op ?? 1}
        style={{ cursor: "move" }}
      >
        <g filter={fxFilter}>
          <image
            href={el.src}
            width={w}
            height={h}
            preserveAspectRatio="none"
          />
        </g>
        {renderLines(el.text, w / 2, h + el.fs, w, el.fs, theme.ink)}
      </g>
    );
  }

  if (el.type === "text") {
    return (
      <g
        data-id={el.id}
        transform={`translate(${x} ${y})`}
        opacity={el.op ?? 1}
        style={{ cursor: "move" }}
      >
        <rect width={w} height={h} fill="transparent" />
        {renderLines(el.text, w / 2, h / 2, w, el.fs, st)}
      </g>
    );
  }

  const fill = el.fill === "none" || !el.fill ? "transparent" : el.fill;
  const tc =
    el.fill === "none" || !el.fill ? theme.ink : contrastInk(el.fill);
  const inset =
    el.type === "diamond" || el.type === "triangle" || el.type === "star"
      ? 0.56
      : 0.85;
  const ly =
    el.type === "triangle" ? h * 0.66 : el.type === "cyl" ? h * 0.58 : h / 2;

  return (
    <g
      data-id={el.id}
      transform={`translate(${x} ${y})`}
      opacity={el.op ?? 1}
      style={{ cursor: "move" }}
    >
      <path
        d={shapePath(el.type, w, h)}
        fill={fill}
        stroke={el.sw ? st : "none"}
        strokeWidth={el.sw}
        strokeLinejoin="round"
        strokeDasharray={dashArr}
        filter={fxFilter}
      />
      {renderLines(el.text, w / 2, ly, Math.max(20, w * inset), el.fs, tc)}
    </g>
  );
});

export default function GamuraLoomPage({
  onBackHome,
  onBackStore,
}: GamuraLoomPageProps) {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const imgInputRef = useRef<HTMLInputElement | null>(null);
  const jsonInputRef = useRef<HTMLInputElement | null>(null);
  const editAreaRef = useRef<HTMLTextAreaElement | null>(null);

  const initialDoc = useMemo<LoomDoc>(() => {
    try {
      const saved =
        localStorage.getItem(STORAGE_KEY) ||
        localStorage.getItem(LEGACY_STORAGE_KEY);
      if (saved) return cleanDoc(JSON.parse(saved));
    } catch {
      // ignore corrupted storage
    }
    return {
      els: buildTemplate("flow", "Aurora"),
      theme: "Aurora",
      sketch: false,
      snap: true,
    };
  }, []);

  const [doc, setDoc] = useState<LoomDoc>(initialDoc);
  const [cam, setCam] = useState<Camera>({ x: 0, y: 0, k: 1 });
  const [tool, setTool] = useState<ToolId>("select");
  const [activeShape, setActiveShape] = useState<ShapeType>("round");
  const [sel, setSel] = useState<Set<string>>(() => new Set());
  const [marquee, setMarquee] = useState<{
    x: number;
    y: number;
    w: number;
    h: number;
  } | null>(null);
  const [histCount, setHistCount] = useState(0);
  const [futureCount, setFutureCount] = useState(0);
  const [shapesOpen, setShapesOpen] = useState(false);
  const [themeOpen, setThemeOpen] = useState(false);
  const [fileOpen, setFileOpen] = useState(false);
  const [mobilePropsOpen, setMobilePropsOpen] = useState(false);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [editing, setEditing] = useState<{
    id: string;
    value: string;
    left: number;
    top: number;
    width: number;
    height: number;
  } | null>(null);

  const docRef = useRef<LoomDoc>(doc);
  const camRef = useRef<Camera>(cam);
  const selRef = useRef<Set<string>>(sel);
  const toolRef = useRef<ToolId>(tool);
  const shapeRef = useRef<ShapeType>(activeShape);
  const histRef = useRef<string[]>([]);
  const futureRef = useRef<string[]>([]);
  const lastSnapRef = useRef<string>(JSON.stringify(initialDoc));
  const clipRef = useRef<LoomElement[]>([]);
  const colorIdxRef = useRef<number>(0);
  const saveTimerRef = useRef<number | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const editingRef = useRef(editing);
  const spaceRef = useRef(false);
  const lastTapRef = useRef<{ t: number; id: string | null }>({
    t: 0,
    id: null,
  });
  const ptsRef = useRef<Map<number, { x: number; y: number }>>(new Map());
  const pinchRef = useRef<{
    d: number;
    m: { x: number; y: number };
    cam: Camera;
  } | null>(null);
  const dragRef = useRef<
    | { mode: "pan"; s: { x: number; y: number }; c: Camera }
    | {
        mode: "move";
        p: { x: number; y: number };
        orig: LoomElement[];
        moved?: boolean;
      }
    | {
        mode: "create";
        p: { x: number; y: number };
        id: string;
        type: ElType;
      }
    | { mode: "resize"; rs: string; o: LoomElement; id: string }
    | { mode: "end"; end: "from" | "to"; id: string }
    | {
        mode: "pen";
        raw: { x: number; y: number }[];
        id: string;
      }
    | { mode: "link"; id: string; p: { x: number; y: number } }
    | {
        mode: "quick";
        side: "t" | "r" | "b" | "l";
        srcId: string;
        linkId: string;
        s: { x: number; y: number };
        moved?: boolean;
      }
    | {
        mode: "marquee";
        p: { x: number; y: number };
        base: Set<string>;
      }
    | null
  >(null);

  useEffect(() => {
    docRef.current = doc;
  }, [doc]);
  useEffect(() => {
    camRef.current = cam;
  }, [cam]);
  useEffect(() => {
    selRef.current = sel;
  }, [sel]);
  useEffect(() => {
    toolRef.current = tool;
  }, [tool]);
  useEffect(() => {
    shapeRef.current = activeShape;
  }, [activeShape]);
  useEffect(() => {
    editingRef.current = editing;
  }, [editing]);

  const theme = THEMES[doc.theme] || THEMES.Aurora;
  const isDark = theme.dark;

  const byId = useMemo(() => {
    const map = new Map<string, LoomElement>();
    for (const el of doc.els) map.set(el.id, el);
    return map;
  }, [doc.els]);

  const showToast = useCallback((msg: string) => {
    setToastMsg(msg);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToastMsg(null), 2600);
  }, []);

  const persistDoc = useCallback(
    (next: LoomDoc) => {
      if (saveTimerRef.current) window.clearTimeout(saveTimerRef.current);
      saveTimerRef.current = window.setTimeout(() => {
        try {
          localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
        } catch {
          showToast("Autosave full — save project as a JSON file.");
        }
      }, 280);
    },
    [showToast],
  );

  const commitDoc = useCallback(
    (next?: LoomDoc) => {
      const target = next ?? docRef.current;
      const serialized = JSON.stringify(target);
      if (serialized === lastSnapRef.current) return;
      histRef.current.push(lastSnapRef.current);
      if (histRef.current.length > 60) histRef.current.shift();
      futureRef.current = [];
      lastSnapRef.current = serialized;
      setHistCount(histRef.current.length);
      setFutureCount(0);
      persistDoc(target);
    },
    [persistDoc],
  );

  const applyDocUpdate = useCallback(
    (updater: (prev: LoomDoc) => LoomDoc, shouldCommit = false) => {
      const next = updater(docRef.current);
      docRef.current = next;
      setDoc(next);
      if (shouldCommit) commitDoc(next);
    },
    [commitDoc],
  );

  const restoreSerialized = useCallback(
    (serialized: string) => {
      const parsed = JSON.parse(serialized) as LoomDoc;
      docRef.current = parsed;
      lastSnapRef.current = serialized;
      setDoc(parsed);
      setSel(new Set());
      selRef.current = new Set();
      setHistCount(histRef.current.length);
      setFutureCount(futureRef.current.length);
      persistDoc(parsed);
    },
    [persistDoc],
  );

  const undo = useCallback(() => {
    if (!histRef.current.length) return;
    futureRef.current.push(lastSnapRef.current);
    const prev = histRef.current.pop()!;
    restoreSerialized(prev);
  }, [restoreSerialized]);

  const redo = useCallback(() => {
    if (!futureRef.current.length) return;
    histRef.current.push(lastSnapRef.current);
    const next = futureRef.current.pop()!;
    restoreSerialized(next);
  }, [restoreSerialized]);

  const getExtent = useCallback((elements: LoomElement[]) => {
    if (!elements.length) return null;
    const map = new Map<string, LoomElement>();
    for (const el of elements) map.set(el.id, el);
    const rects = elements.map((e) => elBounds(e, map));
    const minX = Math.min(...rects.map((r) => r.x));
    const minY = Math.min(...rects.map((r) => r.y));
    const maxX = Math.max(...rects.map((r) => r.x + r.w));
    const maxY = Math.max(...rects.map((r) => r.y + r.h));
    return { x: minX, y: minY, w: maxX - minX, h: maxY - minY };
  }, []);

  const fitToScreen = useCallback(
    (overrideEls?: LoomElement[]) => {
      const svgEl = svgRef.current;
      const W = svgEl?.clientWidth || window.innerWidth;
      const H = svgEl?.clientHeight || window.innerHeight;
      const r = getExtent(overrideEls ?? docRef.current.els);
      let nextCam: Camera;
      if (!r) {
        nextCam = { x: W / 2, y: H / 2, k: 1 };
      } else {
        const k = Math.max(
          0.15,
          Math.min(1.18, (W - 120) / Math.max(1, r.w), (H - 210) / Math.max(1, r.h)),
        );
        nextCam = {
          k,
          x: W / 2 - (r.x + r.w / 2) * k,
          y: H / 2 - (r.y + r.h / 2) * k,
        };
      }
      camRef.current = nextCam;
      setCam(nextCam);
    },
    [getExtent],
  );

  useEffect(() => {
    const prevTitle = document.title;
    document.title = "GAMURA Loom";
    const raf = window.requestAnimationFrame(() => fitToScreen());
    return () => {
      document.title = prevTitle;
      window.cancelAnimationFrame(raf);
      if (saveTimerRef.current) window.clearTimeout(saveTimerRef.current);
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    };
  }, [fitToScreen]);

  const snapVal = useCallback(
    (v: number) => (docRef.current.snap ? Math.round(v / 10) * 10 : v),
    [],
  );

  const zoomAt = useCallback((nextK: number, at: { x: number; y: number }) => {
    const c = camRef.current;
    const k = Math.min(4, Math.max(0.15, nextK));
    const nextCam = {
      k,
      x: at.x - ((at.x - c.x) * k) / c.k,
      y: at.y - ((at.y - c.y) * k) / c.k,
    };
    camRef.current = nextCam;
    setCam(nextCam);
  }, []);

  const openEditor = useCallback(
    (id: string) => {
      const target = docRef.current.els.find((e) => e.id === id);
      if (!target || target.type === "pen") return;
      const svgEl = svgRef.current;
      const vw = svgEl?.clientWidth || window.innerWidth;
      const vh = svgEl?.clientHeight || window.innerHeight;
      const map = new Map<string, LoomElement>();
      for (const e of docRef.current.els) map.set(e.id, e);
      const b = elBounds(target, map);
      const c = camRef.current;
      const width = Math.min(280, Math.max(176, b.w * c.k));
      const height = 84;
      const left = Math.min(
        vw - width - 12,
        Math.max(12, (b.x + b.w / 2) * c.k + c.x - width / 2),
      );
      const top = Math.min(
        vh * 0.58,
        Math.max(74, (b.y + b.h / 2) * c.k + c.y - height / 2),
      );
      setSel(new Set([id]));
      selRef.current = new Set([id]);
      setEditing({
        id,
        value: target.text,
        left,
        top,
        width,
        height,
      });
      window.setTimeout(() => editAreaRef.current?.focus(), 0);
    },
    [],
  );

  const closeEditor = useCallback(() => {
    const ed = editingRef.current;
    if (!ed) return;
    editingRef.current = null;
    setEditing(null);
    const trimmed = ed.value.trim();
    applyDocUpdate((prev) => {
      const nextEls = prev.els
        .map((e) => {
          if (e.id !== ed.id) return e;
          if (e.type === "text") {
            const h = Math.max(
              e.h ?? 48,
              wrapText(trimmed, e.w ?? 180, e.fs).length * e.fs * 1.25 + 12,
            );
            return { ...e, text: trimmed, h };
          }
          return { ...e, text: trimmed };
        })
        .filter((e) => !(e.id === ed.id && e.type === "text" && !trimmed));
      return { ...prev, els: nextEls };
    }, true);
    if (!trimmed) {
      setSel((prev) => {
        const next = new Set(prev);
        next.delete(ed.id);
        selRef.current = next;
        return next;
      });
    }
  }, [applyDocUpdate]);

  const makeEl = useCallback(
    (
      type: ElType,
      x: number,
      y: number,
      w: number,
      h: number,
      extra: Partial<LoomElement> = {},
    ): LoomElement => {
      const t = THEMES[docRef.current.theme];
      return {
        id: uid(),
        type,
        x,
        y,
        w,
        h,
        text: "",
        fill: t.fills[colorIdxRef.current++ % t.fills.length],
        stroke: "auto",
        sw: 2,
        dash: false,
        op: 1,
        fx: "shadow",
        fs: 16,
        ...extra,
      };
    },
    [],
  );

  const makeLink = useCallback(
    (from: LinkEnd, to: LinkEnd): LoomElement => ({
      id: uid(),
      type: "link",
      from,
      to,
      route: "curve",
      arrow: true,
      flow: false,
      text: "",
      stroke: "auto",
      sw: 2.5,
      dash: false,
      op: 1,
      fs: 13,
    }),
    [],
  );

  const deleteSelected = useCallback(() => {
    const selected = selRef.current;
    if (!selected.size) return;
    applyDocUpdate(
      (prev) => ({
        ...prev,
        els: prev.els.filter(
          (e) =>
            !selected.has(e.id) &&
            !(
              e.type === "link" &&
              ((e.from?.id && selected.has(e.from.id)) ||
                (e.to?.id && selected.has(e.to.id)))
            ),
        ),
      }),
      true,
    );
    setSel(new Set());
    selRef.current = new Set();
  }, [applyDocUpdate]);

  const duplicateList = useCallback(
    (list: LoomElement[]) => {
      if (!list.length) return;
      const map: Record<string, string> = {};
      list.forEach((e) => {
        map[e.id] = uid();
      });
      const clones = list.map((e) => {
        const c = structuredClone(e);
        c.id = map[e.id];
        if (c.type === "link") {
          for (const key of ["from", "to"] as const) {
            const p = c[key];
            if (!p) continue;
            if (p.id) c[key] = { id: map[p.id] || p.id };
            else c[key] = { x: (p.x ?? 0) + 24, y: (p.y ?? 0) + 24 };
          }
        } else {
          c.x = (c.x ?? 0) + 24;
          c.y = (c.y ?? 0) + 24;
        }
        return c;
      });
      applyDocUpdate((prev) => ({ ...prev, els: [...prev.els, ...clones] }), true);
      const nextSel = new Set(clones.map((e) => e.id));
      selRef.current = nextSel;
      setSel(nextSel);
    },
    [applyDocUpdate],
  );

  const quickAddSibling = useCallback(
    (srcId: string, side: "t" | "r" | "b" | "l") => {
      const src = docRef.current.els.find((e) => e.id === srcId);
      if (!src || src.type === "link") return;
      const gap = 82;
      const w = src.w ?? 160;
      const h = src.h ?? 80;
      const sx = src.x ?? 0;
      const sy = src.y ?? 0;
      const nextType: ElType =
        src.type === "image" || src.type === "pen" || src.type === "text"
          ? "round"
          : src.type;
      let nx = sx;
      let ny = sy;
      if (side === "r") nx = sx + w + gap;
      if (side === "l") nx = sx - w - gap;
      if (side === "b") ny = sy + h + gap;
      if (side === "t") ny = sy - h - gap;
      let tries = 0;
      while (
        tries++ < 12 &&
        docRef.current.els.some(
          (e) =>
            e.type !== "link" &&
            Math.abs((e.x ?? 0) - nx) < 20 &&
            Math.abs((e.y ?? 0) - ny) < 20,
        )
      ) {
        if (side === "r" || side === "l") ny += h + 30;
        else nx += w + 30;
      }
      const node = makeEl(nextType, nx, ny, w, h, { fs: src.fs });
      const edge = makeLink({ id: src.id }, { id: node.id });
      applyDocUpdate(
        (prev) => ({ ...prev, els: [...prev.els, node, edge] }),
        true,
      );
      const nextSel = new Set([node.id]);
      selRef.current = nextSel;
      setSel(nextSel);
    },
    [applyDocUpdate, makeEl, makeLink],
  );

  const addImages = useCallback(
    (files: FileList | File[]) => {
      const list = Array.from(files).filter((f) => f.type.startsWith("image/"));
      list.forEach((f, idx) => {
        const url = URL.createObjectURL(f);
        const img = new Image();
        img.onload = () => {
          const maxDim = Math.max(img.width || 400, img.height || 400);
          const scale = Math.min(1, 1400 / maxDim);
          const canvas = document.createElement("canvas");
          canvas.width = Math.max(1, (img.width || 400) * scale);
          canvas.height = Math.max(1, (img.height || 400) * scale);
          canvas.getContext("2d")?.drawImage(img, 0, 0, canvas.width, canvas.height);
          URL.revokeObjectURL(url);
          let src = canvas.toDataURL("image/webp", 0.86);
          if (!src.startsWith("data:image/webp")) {
            src = canvas.toDataURL(
              f.type === "image/jpeg" ? "image/jpeg" : "image/png",
              0.86,
            );
          }
          const fit = Math.min(1, 320 / Math.max(canvas.width, canvas.height));
          const w = canvas.width * fit;
          const h = canvas.height * fit;
          const vw = svgRef.current?.clientWidth || window.innerWidth;
          const vh = svgRef.current?.clientHeight || window.innerHeight;
          const c = camRef.current;
          const cx = (vw / 2 - c.x) / c.k;
          const cy = (vh / 2 - c.y) / c.k;
          const el = makeEl("image", cx - w / 2 + idx * 28, cy - h / 2 + idx * 28, w, h, {
            src,
            fill: "none",
            sw: 0,
          });
          applyDocUpdate((prev) => ({ ...prev, els: [...prev.els, el] }), true);
          const nextSel = new Set([el.id]);
          selRef.current = nextSel;
          setSel(nextSel);
          setTool("select");
        };
        img.onerror = () => {
          URL.revokeObjectURL(url);
          showToast("This image could not be loaded.");
        };
        img.src = url;
      });
    },
    [applyDocUpdate, makeEl, showToast],
  );

  const hitNode = useCallback(
    (p: { x: number; y: number }, exceptId?: string): LoomElement | undefined => {
      const els = docRef.current.els;
      for (let i = els.length - 1; i >= 0; i--) {
        const e = els[i];
        if (
          e.type !== "link" &&
          e.type !== "pen" &&
          e.id !== exceptId &&
          p.x >= (e.x ?? 0) &&
          p.x <= (e.x ?? 0) + (e.w ?? 0) &&
          p.y >= (e.y ?? 0) &&
          p.y <= (e.y ?? 0) + (e.h ?? 0)
        ) {
          return e;
        }
      }
      return undefined;
    },
    [],
  );

  const pointerToLocal = (ev: React.PointerEvent | PointerEvent | WheelEvent) => {
    const r = svgRef.current?.getBoundingClientRect();
    return {
      x: ev.clientX - (r?.left ?? 0),
      y: ev.clientY - (r?.top ?? 0),
    };
  };

  const toWorld = (s: { x: number; y: number }) => {
    const c = camRef.current;
    return { x: (s.x - c.x) / c.k, y: (s.y - c.y) / c.k };
  };

  const handlePointerDown = (ev: React.PointerEvent<SVGSVGElement>) => {
    if (editingRef.current) closeEditor();
    setShapesOpen(false);
    setThemeOpen(false);
    setFileOpen(false);
    const s = pointerToLocal(ev);
    const p = toWorld(s);
    const target = ev.target as Element;
    const rs = target.closest("[data-rs]")?.getAttribute("data-rs");
    const add = target.closest("[data-add]")?.getAttribute("data-add") as
      | "t"
      | "r"
      | "b"
      | "l"
      | null;
    const end = target.closest("[data-end]")?.getAttribute("data-end") as
      | "from"
      | "to"
      | null;
    const id = target.closest("[data-id]")?.getAttribute("data-id");

    ptsRef.current.set(ev.pointerId, s);
    ev.currentTarget.setPointerCapture(ev.pointerId);

    if (ptsRef.current.size === 2) {
      const d = dragRef.current;
      if (d && (d.mode === "create" || d.mode === "pen" || d.mode === "link")) {
        applyDocUpdate((prev) => ({
          ...prev,
          els: prev.els.filter((e) => e.id !== d.id),
        }));
      }
      const [a, b] = Array.from(ptsRef.current.values());
      pinchRef.current = {
        d: Math.hypot(a.x - b.x, a.y - b.y),
        m: { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 },
        cam: { ...camRef.current },
      };
      dragRef.current = null;
      setMarquee(null);
      return;
    }

    if (ev.button === 1 || spaceRef.current || toolRef.current === "hand") {
      dragRef.current = { mode: "pan", s, c: { ...camRef.current } };
      return;
    }

    const one =
      selRef.current.size === 1
        ? docRef.current.els.find((e) => e.id === Array.from(selRef.current)[0])
        : undefined;

    if (rs && one) {
      dragRef.current = {
        mode: "resize",
        rs,
        o: structuredClone(one),
        id: one.id,
      };
      return;
    }
    if (end && one && one.type === "link") {
      dragRef.current = { mode: "end", end, id: one.id };
      return;
    }
    if (add && one && one.type !== "link") {
      const l = makeLink({ id: one.id }, { x: p.x, y: p.y });
      dragRef.current = {
        mode: "quick",
        side: add,
        srcId: one.id,
        linkId: l.id,
        s,
      };
      return;
    }

    const activeTool = toolRef.current;
    if (activeTool === "select") {
      if (id) {
        const now = Date.now();
        const dbl =
          lastTapRef.current.id === id && now - lastTapRef.current.t < 340;
        lastTapRef.current = { t: now, id };
        if (dbl) {
          openEditor(id);
          return;
        }
        let nextSel = new Set(selRef.current);
        if (ev.shiftKey) {
          if (nextSel.has(id)) nextSel.delete(id);
          else nextSel.add(id);
        } else if (!nextSel.has(id)) {
          nextSel = new Set([id]);
        }
        selRef.current = nextSel;
        setSel(nextSel);
        const orig = docRef.current.els
          .filter((e) => nextSel.has(e.id))
          .map((e) => structuredClone({ ...e, src: undefined }));
        dragRef.current = { mode: "move", p, orig };
      } else {
        if (!ev.shiftKey) {
          selRef.current = new Set();
          setSel(new Set());
        }
        if (ev.pointerType === "touch") {
          dragRef.current = { mode: "pan", s, c: { ...camRef.current } };
        } else {
          dragRef.current = {
            mode: "marquee",
            p,
            base: new Set(selRef.current),
          };
        }
      }
      return;
    }

    selRef.current = new Set();
    setSel(new Set());
    if (activeTool === "shape" || activeTool === "note") {
      const isNote = activeTool === "note";
      const el = makeEl(
        isNote ? "note" : shapeRef.current,
        snapVal(p.x),
        snapVal(p.y),
        1,
        1,
        isNote ? { fill: "#ffe27a", sw: 0 } : {},
      );
      applyDocUpdate((prev) => ({ ...prev, els: [...prev.els, el] }));
      dragRef.current = { mode: "create", p, id: el.id, type: el.type };
    } else if (activeTool === "text") {
      const el = makeEl("text", p.x - 90, p.y - 24, 180, 48, {
        fill: "none",
        fs: 22,
        fx: "none",
      });
      applyDocUpdate((prev) => ({ ...prev, els: [...prev.els, el] }));
      setTool("select");
      openEditor(el.id);
    } else if (activeTool === "pen") {
      const el = makeEl("pen", p.x, p.y, 1, 1, {
        fill: "none",
        sw: 3,
        fx: "none",
        pts: [[0, 0]],
      });
      applyDocUpdate((prev) => ({ ...prev, els: [...prev.els, el] }));
      dragRef.current = { mode: "pen", raw: [p], id: el.id };
    } else if (activeTool === "line") {
      const h = hitNode(p);
      const l = makeLink(h ? { id: h.id } : { x: p.x, y: p.y }, {
        x: p.x,
        y: p.y,
      });
      applyDocUpdate((prev) => ({ ...prev, els: [...prev.els, l] }));
      dragRef.current = { mode: "link", id: l.id, p };
    }
  };

  const handlePointerMove = (ev: React.PointerEvent<SVGSVGElement>) => {
    if (!ptsRef.current.has(ev.pointerId)) return;
    const s = pointerToLocal(ev);
    const p = toWorld(s);
    ptsRef.current.set(ev.pointerId, s);

    const pinch = pinchRef.current;
    if (pinch && ptsRef.current.size === 2) {
      const [a, b] = Array.from(ptsRef.current.values());
      const m = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
      const k = Math.min(
        4,
        Math.max(
          0.15,
          (pinch.cam.k * Math.hypot(a.x - b.x, a.y - b.y)) / (pinch.d || 1),
        ),
      );
      const nextCam = {
        k,
        x: m.x - ((pinch.m.x - pinch.cam.x) * k) / pinch.cam.k,
        y: m.y - ((pinch.m.y - pinch.cam.y) * k) / pinch.cam.k,
      };
      camRef.current = nextCam;
      setCam(nextCam);
      return;
    }

    const d = dragRef.current;
    if (!d) return;

    if (d.mode === "pan") {
      const nextCam = {
        ...camRef.current,
        x: d.c.x + s.x - d.s.x,
        y: d.c.y + s.y - d.s.y,
      };
      camRef.current = nextCam;
      setCam(nextCam);
      return;
    }

    if (d.mode === "move") {
      const dx = p.x - d.p.x;
      const dy = p.y - d.p.y;
      if (!d.moved && Math.hypot(dx, dy) * camRef.current.k < 3) return;
      d.moved = true;
      const origMap = new Map(d.orig.map((o) => [o.id, o]));
      applyDocUpdate((prev) => ({
        ...prev,
        els: prev.els.map((e) => {
          const o = origMap.get(e.id);
          if (!o) return e;
          if (e.type === "link") {
            return {
              ...e,
              from:
                o.from && !o.from.id
                  ? { x: (o.from.x ?? 0) + dx, y: (o.from.y ?? 0) + dy }
                  : e.from,
              to:
                o.to && !o.to.id
                  ? { x: (o.to.x ?? 0) + dx, y: (o.to.y ?? 0) + dy }
                  : e.to,
            };
          }
          return {
            ...e,
            x: snapVal((o.x ?? 0) + dx),
            y: snapVal((o.y ?? 0) + dy),
          };
        }),
      }));
      return;
    }

    if (d.mode === "create") {
      const q = { x: snapVal(p.x), y: snapVal(p.y) };
      const a = { x: snapVal(d.p.x), y: snapVal(d.p.y) };
      const nx = Math.min(a.x, q.x);
      const ny = Math.min(a.y, q.y);
      const nw = Math.max(1, Math.abs(q.x - a.x));
      const nh = Math.max(1, Math.abs(q.y - a.y));
      applyDocUpdate((prev) => ({
        ...prev,
        els: prev.els.map((e) =>
          e.id === d.id ? { ...e, x: nx, y: ny, w: nw, h: nh } : e,
        ),
      }));
      return;
    }

    if (d.mode === "resize") {
      const o = d.o;
      const right = d.rs[0] === "1";
      const bottom = d.rs[1] === "1";
      const ox = o.x ?? 0;
      const oy = o.y ?? 0;
      const ow = o.w ?? 20;
      const oh = o.h ?? 20;
      const ax = right ? ox : ox + ow;
      const ay = bottom ? oy : oy + oh;
      let w = Math.max(20, (right ? 1 : -1) * (snapVal(p.x) - ax));
      let h = Math.max(20, (bottom ? 1 : -1) * (snapVal(p.y) - ay));
      if (o.type === "image" || ev.shiftKey) {
        const k = Math.max(w / Math.max(1, ow), h / Math.max(1, oh));
        w = ow * k;
        h = oh * k;
      }
      applyDocUpdate((prev) => ({
        ...prev,
        els: prev.els.map((e) =>
          e.id === d.id
            ? {
                ...e,
                w,
                h,
                x: right ? ax : ax - w,
                y: bottom ? ay : ay - h,
              }
            : e,
        ),
      }));
      return;
    }

    if (d.mode === "pen") {
      d.raw.push(p);
      const xs = d.raw.map((q) => q.x);
      const ys = d.raw.map((q) => q.y);
      const minX = Math.min(...xs);
      const minY = Math.min(...ys);
      const w = Math.max(1, Math.max(...xs) - minX);
      const h = Math.max(1, Math.max(...ys) - minY);
      const pts: [number, number][] = d.raw.map((q) => [
        +((q.x - minX) / w).toFixed(4),
        +((q.y - minY) / h).toFixed(4),
      ]);
      applyDocUpdate((prev) => ({
        ...prev,
        els: prev.els.map((e) =>
          e.id === d.id ? { ...e, x: minX, y: minY, w, h, pts } : e,
        ),
      }));
      return;
    }

    if (d.mode === "link" || d.mode === "end") {
      const key = d.mode === "link" ? "to" : d.end;
      applyDocUpdate((prev) => ({
        ...prev,
        els: prev.els.map((e) => {
          if (e.id !== d.id) return e;
          const other = key === "to" ? e.from : e.to;
          const h = hitNode(p, other?.id);
          return {
            ...e,
            [key]: h ? { id: h.id } : { x: p.x, y: p.y },
          };
        }),
      }));
      return;
    }

    if (d.mode === "quick") {
      if (!d.moved && Math.hypot(s.x - d.s.x, s.y - d.s.y) < 8) return;
      if (!d.moved) {
        d.moved = true;
        const l = { ...makeLink({ id: d.srcId }, { x: p.x, y: p.y }), id: d.linkId };
        applyDocUpdate((prev) => ({ ...prev, els: [...prev.els, l] }));
      }
      const h = hitNode(p, d.srcId);
      applyDocUpdate((prev) => ({
        ...prev,
        els: prev.els.map((e) =>
          e.id === d.linkId
            ? { ...e, to: h ? { id: h.id } : { x: p.x, y: p.y } }
            : e,
        ),
      }));
      return;
    }

    if (d.mode === "marquee") {
      const mr = {
        x: Math.min(p.x, d.p.x),
        y: Math.min(p.y, d.p.y),
        w: Math.abs(p.x - d.p.x),
        h: Math.abs(p.y - d.p.y),
      };
      setMarquee(mr);
      const map = new Map(docRef.current.els.map((e) => [e.id, e]));
      const nextSel = new Set(d.base);
      for (const e of docRef.current.els) {
        const b = elBounds(e, map);
        if (
          b.x >= mr.x &&
          b.y >= mr.y &&
          b.x + b.w <= mr.x + mr.w &&
          b.y + b.h <= mr.y + mr.h
        ) {
          nextSel.add(e.id);
        }
      }
      selRef.current = nextSel;
      setSel(nextSel);
    }
  };

  const handlePointerUp = (ev: React.PointerEvent<SVGSVGElement>) => {
    if (!ptsRef.current.delete(ev.pointerId)) return;
    if (pinchRef.current) {
      if (ptsRef.current.size < 2) pinchRef.current = null;
      return;
    }
    const d = dragRef.current;
    dragRef.current = null;
    setMarquee(null);
    if (!d) return;

    if (d.mode === "create") {
      const target = docRef.current.els.find((e) => e.id === d.id);
      if (target && (target.w ?? 0) < 10 && (target.h ?? 0) < 10) {
        const w = target.type === "note" ? 156 : 160;
        const h =
          target.type === "note"
            ? 156
            : ["rect", "round", "para", "cyl", "cloud"].includes(target.type)
              ? 88
              : 130;
        applyDocUpdate((prev) => ({
          ...prev,
          els: prev.els.map((e) =>
            e.id === d.id
              ? {
                  ...e,
                  x: snapVal(d.p.x - w / 2),
                  y: snapVal(d.p.y - h / 2),
                  w,
                  h,
                }
              : e,
          ),
        }));
      }
      const nextSel = new Set([d.id]);
      selRef.current = nextSel;
      setSel(nextSel);
      setTool("select");
      commitDoc();
      return;
    }

    if (d.mode === "pen") {
      if (d.raw.length < 2) {
        applyDocUpdate((prev) => ({
          ...prev,
          els: prev.els.filter((e) => e.id !== d.id),
        }));
        return;
      }
      commitDoc();
      return;
    }

    if (d.mode === "link") {
      const target = docRef.current.els.find((e) => e.id === d.id);
      const map = new Map(docRef.current.els.map((e) => [e.id, e]));
      if (target) {
        const [a, b] = linkEndpoints(target, map);
        if (Math.hypot(a.x - b.x, a.y - b.y) < 16) {
          applyDocUpdate((prev) => ({
            ...prev,
            els: prev.els.filter((e) => e.id !== d.id),
          }));
          return;
        }
      }
      const nextSel = new Set([d.id]);
      selRef.current = nextSel;
      setSel(nextSel);
      setTool("select");
      commitDoc();
      return;
    }

    if (d.mode === "quick") {
      if (!d.moved) {
        quickAddSibling(d.srcId, d.side);
        return;
      }
      const nextSel = new Set([d.linkId]);
      selRef.current = nextSel;
      setSel(nextSel);
      commitDoc();
      return;
    }

    if (d.mode === "move" || d.mode === "resize" || d.mode === "end") {
      commitDoc();
    }
  };

  useEffect(() => {
    const svgEl = svgRef.current;
    if (!svgEl) return;
    const onWheel = (ev: WheelEvent) => {
      ev.preventDefault();
      if (editingRef.current) closeEditor();
      if (ev.ctrlKey || ev.metaKey) {
        const r = svgEl.getBoundingClientRect();
        zoomAt(camRef.current.k * Math.exp(-ev.deltaY * 0.008), {
          x: ev.clientX - r.left,
          y: ev.clientY - r.top,
        });
      } else {
        const nextCam = {
          ...camRef.current,
          x: camRef.current.x - ev.deltaX,
          y: camRef.current.y - ev.deltaY,
        };
        camRef.current = nextCam;
        setCam(nextCam);
      }
    };
    svgEl.addEventListener("wheel", onWheel, { passive: false });
    return () => svgEl.removeEventListener("wheel", onWheel);
  }, [closeEditor, zoomAt]);

  const saveBlob = useCallback(
    (filename: string, blob: Blob) => {
      try {
        const a = document.createElement("a");
        a.href = URL.createObjectURL(blob);
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        a.remove();
        window.setTimeout(() => URL.revokeObjectURL(a.href), 2000);
        showToast(`Saved ${filename}`);
      } catch {
        showToast("Could not save file. Try again.");
      }
    },
    [showToast],
  );

  const exportAs = useCallback(
    (kind: "png" | "svg" | "json") => {
      setFileOpen(false);
      const current = docRef.current;
      if (kind === "json") {
        saveBlob(
          "gamura-loom-project.json",
          new Blob([JSON.stringify(current, null, 2)], {
            type: "application/json",
          }),
        );
        return;
      }
      if (!current.els.length) {
        showToast("Add something to the canvas first.");
        return;
      }
      const r = getExtent(current.els);
      if (!r) return;
      const pad = 56;
      const x = r.x - pad;
      const y = r.y - pad;
      const w = r.w + pad * 2;
      const h = r.h + pad * 2;
      const t = THEMES[current.theme];
      const map = new Map(current.els.map((e) => [e.id, e]));
      const body = current.els.map((e) => elementToXml(e, t, map)).join("");
      const svgXml = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${x} ${y} ${w} ${h}" width="${w}" height="${h}"><defs>${exportDefsXml(t)}</defs><rect x="${x}" y="${y}" width="${w}" height="${h}" fill="url(#bgg)"/><g${current.sketch ? ' filter="url(#rough)"' : ""}>${body}</g></svg>`;

      if (kind === "svg") {
        saveBlob(
          "gamura-loom-design.svg",
          new Blob([svgXml], { type: "image/svg+xml" }),
        );
        return;
      }

      const img = new Image();
      img.onload = () => {
        const k = Math.min(2, 4000 / Math.max(w, h));
        const canvas = document.createElement("canvas");
        canvas.width = Math.max(1, w * k);
        canvas.height = Math.max(1, h * k);
        canvas.getContext("2d")?.drawImage(img, 0, 0, canvas.width, canvas.height);
        canvas.toBlob(
          (blob) => {
            if (blob) saveBlob("gamura-loom-design.png", blob);
            else showToast("PNG export failed — try SVG.");
          },
          "image/png",
        );
      };
      img.onerror = () => showToast("PNG export failed — try SVG.");
      img.src =
        "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svgXml);
    },
    [getExtent, saveBlob, showToast],
  );

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (editingRef.current) return;
      const tag = (e.target as HTMLElement | null)?.tagName || "";
      if (/INPUT|SELECT|TEXTAREA/.test(tag)) return;
      const k = e.key.toLowerCase();
      const mod = e.ctrlKey || e.metaKey;
      if (k === " ") {
        spaceRef.current = true;
        e.preventDefault();
        return;
      }
      if (mod) {
        if (k === "z") {
          e.preventDefault();
          if (e.shiftKey) redo();
          else undo();
        } else if (k === "y") {
          e.preventDefault();
          redo();
        } else if (k === "c") {
          clipRef.current = docRef.current.els
            .filter((x) => selRef.current.has(x.id))
            .map((x) => structuredClone(x));
          if (clipRef.current.length) showToast("Copied selection");
        } else if (k === "v") {
          if (clipRef.current.length) {
            e.preventDefault();
            duplicateList(clipRef.current);
          }
        } else if (k === "d") {
          e.preventDefault();
          duplicateList(
            docRef.current.els.filter((x) => selRef.current.has(x.id)),
          );
        } else if (k === "a") {
          e.preventDefault();
          const all = new Set(docRef.current.els.map((x) => x.id));
          selRef.current = all;
          setSel(all);
        } else if (k === "s") {
          e.preventDefault();
          exportAs("json");
        }
        return;
      }
      if (k === "delete" || k === "backspace") {
        e.preventDefault();
        deleteSelected();
      } else if (k === "escape") {
        selRef.current = new Set();
        setSel(new Set());
        setShapesOpen(false);
        setThemeOpen(false);
        setFileOpen(false);
        setTool("select");
      } else if (k === "enter" && selRef.current.size === 1) {
        e.preventDefault();
        openEditor(Array.from(selRef.current)[0]);
      } else if (k.startsWith("arrow") && selRef.current.size) {
        e.preventDefault();
        const step = e.shiftKey ? 10 : 1;
        const dx = k === "arrowleft" ? -step : k === "arrowright" ? step : 0;
        const dy = k === "arrowup" ? -step : k === "arrowdown" ? step : 0;
        applyDocUpdate(
          (prev) => ({
            ...prev,
            els: prev.els.map((x) =>
              selRef.current.has(x.id) && x.type !== "link"
                ? { ...x, x: (x.x ?? 0) + dx, y: (x.y ?? 0) + dy }
                : x,
            ),
          }),
          true,
        );
      } else {
        const mapped: Record<string, ToolId> = {
          v: "select",
          h: "hand",
          r: "shape",
          l: "line",
          p: "pen",
          t: "text",
          n: "note",
        };
        if (mapped[k]) setTool(mapped[k]);
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.key === " ") spaceRef.current = false;
    };
    const onDragOver = (e: DragEvent) => e.preventDefault();
    const onDrop = (e: DragEvent) => {
      e.preventDefault();
      if (e.dataTransfer?.files?.length) addImages(e.dataTransfer.files);
    };
    const onPaste = (e: ClipboardEvent) => {
      if (editingRef.current) return;
      const files = Array.from(e.clipboardData?.files ?? []);
      if (files.length) {
        e.preventDefault();
        addImages(files);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    window.addEventListener("dragover", onDragOver);
    window.addEventListener("drop", onDrop);
    window.addEventListener("paste", onPaste);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
      window.removeEventListener("dragover", onDragOver);
      window.removeEventListener("drop", onDrop);
      window.removeEventListener("paste", onPaste);
    };
  }, [
    addImages,
    applyDocUpdate,
    deleteSelected,
    duplicateList,
    exportAs,
    openEditor,
    redo,
    showToast,
    undo,
  ]);

  const applyTemplate = (kind: "flow" | "mind" | "arch" | "blank") => {
    setFileOpen(false);
    const els = buildTemplate(kind, docRef.current.theme);
    colorIdxRef.current = 0;
    const nextDoc = { ...docRef.current, els };
    docRef.current = nextDoc;
    setDoc(nextDoc);
    selRef.current = new Set();
    setSel(new Set());
    commitDoc(nextDoc);
    fitToScreen(els);
    showToast(
      kind === "blank"
        ? "Canvas cleared — Undo restores your work"
        : "Template loaded",
    );
  };

  const selectedEls = useMemo(
    () => doc.els.filter((e) => sel.has(e.id)),
    [doc.els, sel],
  );
  const firstSel = selectedEls[0] ?? null;
  const allLinksSelected =
    selectedEls.length > 0 && selectedEls.every((e) => e.type === "link");

  const updateSelectedProp = <K extends keyof LoomElement>(
    key: K,
    val: LoomElement[K],
    shouldCommit = true,
  ) => {
    applyDocUpdate(
      (prev) => ({
        ...prev,
        els: prev.els.map((e) =>
          selRef.current.has(e.id) && key in e ? { ...e, [key]: val } : e,
        ),
      }),
      shouldCommit,
    );
  };

  const alignSelected = (
    mode: "left" | "center" | "right" | "top" | "middle" | "bottom",
  ) => {
    const items = docRef.current.els.filter(
      (e) => selRef.current.has(e.id) && e.type !== "link",
    );
    if (items.length < 2) return;
    const x0 = Math.min(...items.map((e) => e.x ?? 0));
    const x1 = Math.max(...items.map((e) => (e.x ?? 0) + (e.w ?? 0)));
    const y0 = Math.min(...items.map((e) => e.y ?? 0));
    const y1 = Math.max(...items.map((e) => (e.y ?? 0) + (e.h ?? 0)));
    applyDocUpdate(
      (prev) => ({
        ...prev,
        els: prev.els.map((e) => {
          if (!selRef.current.has(e.id) || e.type === "link") return e;
          const w = e.w ?? 0;
          const h = e.h ?? 0;
          if (mode === "left") return { ...e, x: x0 };
          if (mode === "right") return { ...e, x: x1 - w };
          if (mode === "center") return { ...e, x: (x0 + x1 - w) / 2 };
          if (mode === "top") return { ...e, y: y0 };
          if (mode === "bottom") return { ...e, y: y1 - h };
          return { ...e, y: (y0 + y1 - h) / 2 };
        }),
      }),
      true,
    );
  };

  const reorderSelected = (toFront: boolean) => {
    applyDocUpdate((prev) => {
      const picked = prev.els.filter((e) => selRef.current.has(e.id));
      const rest = prev.els.filter((e) => !selRef.current.has(e.id));
      return { ...prev, els: toFront ? [...rest, ...picked] : [...picked, ...rest] };
    }, true);
  };

  const glassSurface = isDark
    ? "bg-[#181924]/82 border-white/14 text-[#f4f4f9] shadow-[0_12px_36px_rgba(0,0,0,0.42)]"
    : "bg-white/86 border-black/10 text-[#1d1d1f] shadow-[0_12px_34px_rgba(15,23,42,0.12)]";
  const mutedText = isDark ? "text-white/58" : "text-black/52";
  const hairline = isDark ? "border-white/12" : "border-black/10";
  const hoverBg = isDark ? "hover:bg-white/10" : "hover:bg-black/6";
  const activeBtn = isDark
    ? "bg-[#8b7dff] text-[#0e0e14] shadow-[0_4px_14px_rgba(139,125,255,0.38)]"
    : "bg-[#5b4bff] text-white shadow-[0_4px_14px_rgba(91,75,255,0.28)]";
  const swatchColors = [
    ...theme.fills,
    "#ffffff",
    "#17181d",
    "#ef4444",
    "#22c55e",
  ];

  const singleSel = selectedEls.length === 1 ? selectedEls[0] : null;
  const k = cam.k;

  return (
    <div
      className="relative w-full h-[100dvh] overflow-hidden select-none"
      style={{
        fontFamily: FONT_STACK,
        backgroundColor: theme.bg[0],
        colorScheme: isDark ? "dark" : "light",
      }}
    >
      {/* Interactive Full-Viewport SVG Canvas */}
      <svg
        ref={svgRef}
        className="absolute inset-0 w-full h-full touch-none"
        style={{
          cursor:
            tool === "hand" || spaceRef.current
              ? "grab"
              : tool === "select"
                ? "default"
                : "crosshair",
        }}
        aria-label="GAMURA Loom design canvas"
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
      >
        <defs>
          <linearGradient id="loom-bgg" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor={theme.bg[0]} />
            <stop offset="1" stopColor={theme.bg[1]} />
          </linearGradient>
          <pattern
            id="loom-dots"
            width="24"
            height="24"
            patternUnits="userSpaceOnUse"
            patternTransform={`translate(${cam.x} ${cam.y}) scale(${cam.k})`}
          >
            <circle cx="1.2" cy="1.2" r="1.15" fill={theme.dot} />
          </pattern>
          <filter
            id="loom-shadow"
            x="-30%"
            y="-30%"
            width="160%"
            height="170%"
          >
            <feDropShadow dx="0" dy="10" stdDeviation="10" floodOpacity="0.34" />
          </filter>
          <filter id="loom-glow" x="-50%" y="-50%" width="200%" height="200%">
            <feGaussianBlur in="SourceGraphic" stdDeviation="10" result="b" />
            <feMerge>
              <feMergeNode in="b" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
          <filter id="loom-rough" x="-5%" y="-5%" width="110%" height="110%">
            <feTurbulence
              type="fractalNoise"
              baseFrequency="0.035"
              numOctaves="2"
              result="n"
            />
            <feDisplacementMap
              in="SourceGraphic"
              in2="n"
              scale="4.5"
              xChannelSelector="R"
              yChannelSelector="G"
            />
          </filter>
        </defs>

        <rect width="100%" height="100%" fill="url(#loom-bgg)" />
        <rect width="100%" height="100%" fill="url(#loom-dots)" />

        <g transform={`translate(${cam.x} ${cam.y}) scale(${cam.k})`}>
          <g filter={doc.sketch ? "url(#loom-rough)" : undefined}>
            {doc.els.map((el) => (
              <LoomSvgNode
                key={el.id}
                el={el}
                theme={theme}
                linkPathData={
                  el.type === "link" ? computeLinkPath(el, byId) : undefined
                }
              />
            ))}
          </g>

          {/* Selection Overlay & Quick-Add Node Handles */}
          <g>
            {selectedEls.map((el) => {
              const b = elBounds(el, byId);
              return (
                <rect
                  key={`sel-${el.id}`}
                  x={b.x - 5 / k}
                  y={b.y - 5 / k}
                  width={b.w + 10 / k}
                  height={b.h + 10 / k}
                  rx={el.type === "link" ? 0 : 8 / k}
                  fill="none"
                  stroke={theme.accent}
                  strokeWidth={1.6 / k}
                  strokeDasharray={`${5 / k} ${4 / k}`}
                  pointerEvents="none"
                />
              );
            })}

            {singleSel && singleSel.type === "link" && (() => {
              const [a, b] = linkEndpoints(singleSel, byId);
              return (
                <>
                  {[
                    { key: "from", pt: a },
                    { key: "to", pt: b },
                  ].map(({ key, pt }) => (
                    <g
                      key={key}
                      data-end={key}
                      style={{ cursor: "grab" }}
                    >
                      <circle cx={pt.x} cy={pt.y} r={18 / k} fill="transparent" />
                      <circle
                        cx={pt.x}
                        cy={pt.y}
                        r={6.5 / k}
                        fill="#ffffff"
                        stroke={theme.accent}
                        strokeWidth={2 / k}
                      />
                    </g>
                  ))}
                </>
              );
            })()}

            {singleSel && singleSel.type !== "link" && (() => {
              const x = singleSel.x ?? 0;
              const y = singleSel.y ?? 0;
              const w = singleSel.w ?? 0;
              const h = singleSel.h ?? 0;
              const off = 32 / k;
              const corners: [number, number, string, string][] = [
                [x, y, "00", "nwse-resize"],
                [x + w, y, "10", "nesw-resize"],
                [x + w, y + h, "11", "nwse-resize"],
                [x, y + h, "01", "nesw-resize"],
              ];
              const adds: ["t" | "r" | "b" | "l", number, number][] = [
                ["r", x + w + off, y + h / 2],
                ["l", x - off, y + h / 2],
                ["b", x + w / 2, y + h + off],
                ["t", x + w / 2, y - off],
              ];
              return (
                <>
                  {corners.map(([cx, cy, code, cur]) => (
                    <g
                      key={code}
                      data-rs={code}
                      style={{ cursor: cur }}
                    >
                      <circle cx={cx} cy={cy} r={16 / k} fill="transparent" />
                      <circle
                        cx={cx}
                        cy={cy}
                        r={5.8 / k}
                        fill="#ffffff"
                        stroke={theme.accent}
                        strokeWidth={2 / k}
                      />
                    </g>
                  ))}
                  {adds.map(([side, px, py]) => (
                    <g
                      key={side}
                      data-add={side}
                      style={{ cursor: "pointer" }}
                    >
                      <circle cx={px} cy={py} r={18 / k} fill="transparent" />
                      <circle
                        cx={px}
                        cy={py}
                        r={9.5 / k}
                        fill={isDark ? "#1e1f2d" : "#ffffff"}
                        stroke={theme.accent}
                        strokeWidth={1.8 / k}
                      />
                      <path
                        d={`M${px - 4.5 / k} ${py}h${9 / k}M${px} ${py - 4.5 / k}v${9 / k}`}
                        stroke={theme.accent}
                        strokeWidth={1.9 / k}
                        strokeLinecap="round"
                      />
                    </g>
                  ))}
                </>
              );
            })()}

            {marquee && (
              <rect
                x={marquee.x}
                y={marquee.y}
                width={marquee.w}
                height={marquee.h}
                fill={`${theme.accent}22`}
                stroke={theme.accent}
                strokeWidth={1.2 / k}
                pointerEvents="none"
              />
            )}
          </g>
        </g>
      </svg>

      {/* Top Floating Glass Bar */}
      <header
        className={`fixed top-3 left-1/2 -translate-x-1/2 z-20 flex items-center gap-1 rounded-[18px] border backdrop-blur-2xl px-2 py-1.5 max-w-[calc(100vw-20px)] ${glassSurface}`}
      >
        <button
          type="button"
          onClick={onBackStore}
          title="Back to Launch Store"
          aria-label="Back to Launch Store"
          className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 transition-colors cursor-pointer ${hoverBg}`}
        >
          <ArrowLeft className="w-[18px] h-[18px]" />
        </button>

        <button
          type="button"
          onClick={onBackHome}
          className={`flex items-center gap-2 px-2 h-9 rounded-xl shrink-0 whitespace-nowrap transition-colors cursor-pointer ${hoverBg}`}
          title="GAMURA Home"
        >
          <svg width="20" height="20" viewBox="0 0 28 28" fill="none" className="shrink-0">
            <rect width="28" height="28" rx="8" fill={isDark ? "#232145" : "#18182b"} />
            <path
              d="M7 9.5C11 9.5 11.5 18.5 15.5 18.5C19 18.5 19.5 9.5 22 9.5"
              stroke="#8b7dff"
              strokeWidth="2.4"
              strokeLinecap="round"
            />
            <path
              d="M6.5 18.5C10.5 18.5 11.5 9.5 15.5 9.5C19 9.5 19.5 18.5 22 18.5"
              stroke="#2dd4bf"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeOpacity="0.9"
            />
          </svg>
          <span className="hidden sm:inline text-[14px] font-semibold tracking-tight whitespace-nowrap">
            GAMURA Loom
          </span>
        </button>

        <span className={`w-px h-5 mx-1 border-r shrink-0 ${hairline}`} aria-hidden="true" />

        <button
          type="button"
          onClick={undo}
          disabled={!histCount}
          title="Undo (Ctrl+Z)"
          aria-label="Undo"
          className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 transition-colors cursor-pointer disabled:opacity-30 disabled:cursor-default ${hoverBg}`}
        >
          <Undo2 className="w-[17px] h-[17px]" />
        </button>
        <button
          type="button"
          onClick={redo}
          disabled={!futureCount}
          title="Redo (Ctrl+Shift+Z)"
          aria-label="Redo"
          className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 transition-colors cursor-pointer disabled:opacity-30 disabled:cursor-default ${hoverBg}`}
        >
          <Redo2 className="w-[17px] h-[17px]" />
        </button>

        <span className={`hidden md:block w-px h-5 mx-1 border-r shrink-0 ${hairline}`} aria-hidden="true" />

        <div className="hidden md:flex items-center gap-0.5 shrink-0">
          <button
            type="button"
            onClick={() =>
              zoomAt(cam.k * 0.85, {
                x: (svgRef.current?.clientWidth || window.innerWidth) / 2,
                y: (svgRef.current?.clientHeight || window.innerHeight) / 2,
              })
            }
            title="Zoom out"
            aria-label="Zoom out"
            className={`w-8 h-9 rounded-xl flex items-center justify-center transition-colors cursor-pointer ${hoverBg}`}
          >
            <Minus className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => fitToScreen()}
            title="Fit to screen"
            className={`min-w-[54px] h-9 px-2 rounded-xl text-[12px] font-semibold tabular-nums whitespace-nowrap transition-colors cursor-pointer ${hoverBg}`}
          >
            {Math.round(cam.k * 100)}%
          </button>
          <button
            type="button"
            onClick={() =>
              zoomAt(cam.k * 1.18, {
                x: (svgRef.current?.clientWidth || window.innerWidth) / 2,
                y: (svgRef.current?.clientHeight || window.innerHeight) / 2,
              })
            }
            title="Zoom in"
            aria-label="Zoom in"
            className={`w-8 h-9 rounded-xl flex items-center justify-center transition-colors cursor-pointer ${hoverBg}`}
          >
            <Plus className="w-4 h-4" />
          </button>
        </div>

        <button
          type="button"
          onClick={() => fitToScreen()}
          title="Fit to screen"
          aria-label="Fit to screen"
          className={`md:hidden w-9 h-9 rounded-xl flex items-center justify-center shrink-0 transition-colors cursor-pointer ${hoverBg}`}
        >
          <Maximize2 className="w-[16px] h-[16px]" />
        </button>

        <span className={`w-px h-5 mx-1 border-r shrink-0 ${hairline}`} aria-hidden="true" />

        <button
          type="button"
          onClick={() =>
            applyDocUpdate((p) => ({ ...p, sketch: !p.sketch }), true)
          }
          title="Hand-drawn sketch style"
          aria-label="Toggle hand-drawn style"
          className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 transition-all cursor-pointer ${
            doc.sketch ? activeBtn : hoverBg
          }`}
        >
          <Waves className="w-[17px] h-[17px]" />
        </button>
        <button
          type="button"
          onClick={() =>
            applyDocUpdate((p) => ({ ...p, snap: !p.snap }), true)
          }
          title="Snap to grid"
          aria-label="Toggle snap to grid"
          className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 transition-all cursor-pointer ${
            doc.snap ? activeBtn : hoverBg
          }`}
        >
          <Grid3x3 className="w-[17px] h-[17px]" />
        </button>

        {/* Theme Popover Trigger */}
        <div className="relative shrink-0">
          <button
            type="button"
            onClick={() => {
              setThemeOpen((v) => !v);
              setFileOpen(false);
              setShapesOpen(false);
            }}
            className={`h-9 px-2.5 rounded-xl flex items-center gap-1.5 text-[12px] font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${hoverBg}`}
            aria-label="Canvas theme"
          >
            <span
              className="w-3.5 h-3.5 rounded-full border border-white/30 shrink-0"
              style={{
                background: `linear-gradient(135deg, ${theme.bg[0]}, ${theme.fills[0]})`,
              }}
            />
            <span className="hidden sm:inline">{theme.label}</span>
            <ChevronDown className="w-3.5 h-3.5 opacity-65" />
          </button>

          {themeOpen && (
            <div
              className={`absolute right-0 top-[calc(100%+10px)] w-44 rounded-2xl border backdrop-blur-2xl p-1.5 z-30 ${glassSurface}`}
            >
              {THEME_LIST.map((id) => {
                const t = THEMES[id];
                const isActive = doc.theme === id;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => {
                      applyDocUpdate((prev) => ({ ...prev, theme: id }), true);
                      setThemeOpen(false);
                    }}
                    className={`w-full flex items-center justify-between px-2.5 py-2 rounded-xl text-[13px] font-medium transition-colors cursor-pointer ${
                      isActive ? activeBtn : hoverBg
                    }`}
                  >
                    <span className="flex items-center gap-2.5">
                      <span
                        className="w-4 h-4 rounded-full border border-white/30"
                        style={{
                          background: `linear-gradient(135deg, ${t.bg[0]}, ${t.fills[0]})`,
                        }}
                      />
                      {t.label}
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* File & Templates Popover Trigger */}
        <div className="relative shrink-0">
          <button
            type="button"
            onClick={() => {
              setFileOpen((v) => !v);
              setThemeOpen(false);
              setShapesOpen(false);
            }}
            className={`h-9 px-3 rounded-xl flex items-center gap-1.5 text-[12px] font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${activeBtn}`}
            aria-label="Export and file menu"
          >
            <Download className="w-3.5 h-3.5" />
            <span>File</span>
          </button>

          {fileOpen && (
            <div
              className={`absolute right-0 top-[calc(100%+10px)] w-56 rounded-2xl border backdrop-blur-2xl p-1.5 z-30 space-y-0.5 ${glassSurface}`}
            >
              <button
                type="button"
                onClick={() => exportAs("png")}
                className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-[13px] font-medium transition-colors cursor-pointer ${hoverBg}`}
              >
                <Download className="w-4 h-4 opacity-70" />
                Export PNG
              </button>
              <button
                type="button"
                onClick={() => exportAs("svg")}
                className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-[13px] font-medium transition-colors cursor-pointer ${hoverBg}`}
              >
                <Sparkles className="w-4 h-4 opacity-70" />
                Export SVG
              </button>
              <button
                type="button"
                onClick={() => exportAs("json")}
                className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-[13px] font-medium transition-colors cursor-pointer ${hoverBg}`}
              >
                <FileJson className="w-4 h-4 opacity-70" />
                Save Project (.json)
              </button>
              <button
                type="button"
                onClick={() => {
                  setFileOpen(false);
                  jsonInputRef.current?.click();
                }}
                className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-[13px] font-medium transition-colors cursor-pointer ${hoverBg}`}
              >
                <FolderOpen className="w-4 h-4 opacity-70" />
                Open Project
              </button>
              <div className={`my-1 border-t ${hairline}`} />
              <div className={`px-3 pt-1 pb-0.5 text-[11px] font-medium ${mutedText}`}>
                Templates
              </div>
              {(
                [
                  ["flow", "Flowchart"],
                  ["mind", "Mind Map"],
                  ["arch", "System Architecture"],
                ] as const
              ).map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => applyTemplate(id)}
                  className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-[13px] font-medium transition-colors cursor-pointer ${hoverBg}`}
                >
                  <LayoutTemplate className="w-4 h-4 opacity-70" />
                  {label}
                </button>
              ))}
              <div className={`my-1 border-t ${hairline}`} />
              <button
                type="button"
                onClick={() => applyTemplate("blank")}
                className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-[13px] font-medium text-rose-500 hover:bg-rose-500/12 transition-colors cursor-pointer"
              >
                <Trash2 className="w-4 h-4" />
                Clear Canvas
              </button>
            </div>
          )}
        </div>
      </header>

      {/* Shapes Picker Popover */}
      {shapesOpen && (
        <div
          className={`fixed bottom-[76px] left-1/2 -translate-x-1/2 z-20 flex items-center gap-1 rounded-[18px] border backdrop-blur-2xl p-2 max-w-[calc(100vw-20px)] overflow-x-auto no-scrollbar ${glassSurface}`}
        >
          {SHAPE_LIST.map((s) => {
            const active = activeShape === s.id;
            return (
              <button
                key={s.id}
                type="button"
                onClick={() => {
                  setActiveShape(s.id);
                  setTool("shape");
                  setShapesOpen(false);
                  showToast(`Tap or drag to place ${s.label}`);
                }}
                title={s.label}
                aria-label={s.label}
                className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 transition-all cursor-pointer ${
                  active ? activeBtn : hoverBg
                }`}
              >
                <ShapeMiniIcon type={s.id} />
              </button>
            );
          })}
        </div>
      )}

      {/* Bottom Floating Glass Tool Dock */}
      <nav
        aria-label="Drawing tools"
        className={`fixed bottom-3.5 left-1/2 -translate-x-1/2 z-20 flex items-center gap-1 rounded-[20px] border backdrop-blur-2xl p-1.5 max-w-[calc(100vw-20px)] overflow-x-auto no-scrollbar ${glassSurface}`}
      >
        {(
          [
            { id: "select", label: "Select (V)", icon: MousePointer2 },
            { id: "hand", label: "Move Canvas (H)", icon: Hand },
          ] as const
        ).map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            type="button"
            onClick={() => {
              setTool(id);
              setShapesOpen(false);
            }}
            title={label}
            aria-label={label}
            className={`w-10 h-10 rounded-[13px] flex items-center justify-center shrink-0 transition-all cursor-pointer ${
              tool === id ? activeBtn : hoverBg
            }`}
          >
            <Icon className="w-[19px] h-[19px]" />
          </button>
        ))}

        <button
          type="button"
          onClick={() => {
            setShapesOpen((v) => !v);
            setThemeOpen(false);
            setFileOpen(false);
            setTool("shape");
          }}
          title="Shapes (R)"
          aria-label="Shapes"
          className={`w-10 h-10 rounded-[13px] flex items-center justify-center shrink-0 transition-all cursor-pointer ${
            tool === "shape" ? activeBtn : hoverBg
          }`}
        >
          <ShapesIcon className="w-[19px] h-[19px]" />
        </button>

        {(
          [
            { id: "line", label: "Connector (L)", icon: MoveUpRight },
            { id: "pen", label: "Draw (P)", icon: PenTool },
            { id: "text", label: "Text (T)", icon: Type },
            { id: "note", label: "Sticky Note (N)", icon: StickyNote },
          ] as const
        ).map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            type="button"
            onClick={() => {
              setTool(id);
              setShapesOpen(false);
            }}
            title={label}
            aria-label={label}
            className={`w-10 h-10 rounded-[13px] flex items-center justify-center shrink-0 transition-all cursor-pointer ${
              tool === id ? activeBtn : hoverBg
            }`}
          >
            <Icon className="w-[19px] h-[19px]" />
          </button>
        ))}

        <span className={`w-px h-5 mx-1 border-r shrink-0 ${hairline}`} aria-hidden="true" />

        <button
          type="button"
          onClick={() => imgInputRef.current?.click()}
          title="Add Image"
          aria-label="Add Image"
          className={`w-10 h-10 rounded-[13px] flex items-center justify-center shrink-0 transition-colors cursor-pointer ${hoverBg}`}
        >
          <ImageIcon className="w-[19px] h-[19px]" />
        </button>
      </nav>

      {/* Right Property Inspector (Bottom Sheet on Mobile) */}
      {firstSel && !editing && (
        <aside
          aria-label="Element properties"
          className={`fixed z-20 rounded-[20px] border backdrop-blur-2xl p-3.5 transition-all ${glassSurface} right-3 top-[68px] w-[240px] max-h-[calc(100dvh-152px)] overflow-y-auto hidden sm:flex sm:flex-col sm:gap-3`}
        >
          <InspectorBody
            firstSel={firstSel}
            selectedCount={selectedEls.length}
            allLinksSelected={allLinksSelected}
            swatchColors={swatchColors}
            isDark={isDark}
            hairline={hairline}
            mutedText={mutedText}
            hoverBg={hoverBg}
            activeBtn={activeBtn}
            onUpdateProp={updateSelectedProp}
            onEdit={() => singleSel && openEditor(singleSel.id)}
            onDuplicate={() => duplicateList(selectedEls)}
            onFront={() => reorderSelected(true)}
            onBack={() => reorderSelected(false)}
            onDelete={deleteSelected}
            onAlign={alignSelected}
          />
        </aside>
      )}

      {/* Mobile Compact Selection Bar + Expandable Inspector */}
      {firstSel && !editing && (
        <div
          className={`sm:hidden fixed bottom-[76px] left-3 right-3 z-20 rounded-[18px] border backdrop-blur-2xl p-2.5 ${glassSurface} max-h-[42dvh] overflow-y-auto`}
        >
          <div className="flex items-center justify-between gap-1">
            <button
              type="button"
              onClick={() => setMobilePropsOpen((v) => !v)}
              className={`h-9 px-3 rounded-xl flex items-center gap-1.5 text-[12px] font-semibold cursor-pointer ${
                mobilePropsOpen ? activeBtn : hoverBg
              }`}
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              Style
            </button>
            <div className="flex items-center gap-1">
              {singleSel && singleSel.type !== "pen" && (
                <button
                  type="button"
                  onClick={() => openEditor(singleSel.id)}
                  className={`h-9 px-2.5 rounded-xl text-[12px] font-medium cursor-pointer ${hoverBg}`}
                >
                  Text
                </button>
              )}
              <button
                type="button"
                onClick={() => duplicateList(selectedEls)}
                aria-label="Duplicate"
                className={`w-9 h-9 rounded-xl flex items-center justify-center cursor-pointer ${hoverBg}`}
              >
                <Copy className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={deleteSelected}
                aria-label="Delete"
                className="w-9 h-9 rounded-xl flex items-center justify-center text-rose-500 hover:bg-rose-500/12 cursor-pointer"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          </div>

          {mobilePropsOpen && (
            <div className={`mt-3 pt-3 border-t ${hairline} flex flex-col gap-3`}>
              <InspectorBody
                firstSel={firstSel}
                selectedCount={selectedEls.length}
                allLinksSelected={allLinksSelected}
                swatchColors={swatchColors}
                isDark={isDark}
                hairline={hairline}
                mutedText={mutedText}
                hoverBg={hoverBg}
                activeBtn={activeBtn}
                onUpdateProp={updateSelectedProp}
                onEdit={() => singleSel && openEditor(singleSel.id)}
                onDuplicate={() => duplicateList(selectedEls)}
                onFront={() => reorderSelected(true)}
                onBack={() => reorderSelected(false)}
                onDelete={deleteSelected}
                onAlign={alignSelected}
                hideActionsRow
              />
            </div>
          )}
        </div>
      )}

      {/* Floating Inline Text Editor */}
      {editing && (
        <textarea
          ref={editAreaRef}
          value={editing.value}
          onChange={(e) =>
            setEditing((prev) =>
              prev ? { ...prev, value: e.target.value } : null,
            )
          }
          onKeyDown={(e) => {
            if (e.key === "Escape" || (e.key === "Enter" && !e.shiftKey)) {
              e.preventDefault();
              closeEditor();
            }
            e.stopPropagation();
          }}
          onBlur={closeEditor}
          placeholder="Type label..."
          className={`fixed z-30 rounded-xl border-2 p-2.5 text-center text-[15px] font-semibold resize-none outline-none backdrop-blur-2xl ${glassSurface}`}
          style={{
            left: editing.left,
            top: editing.top,
            width: editing.width,
            height: editing.height,
            borderColor: theme.accent,
          }}
        />
      )}

      {/* Empty Canvas Prompt */}
      {doc.els.length === 0 && (
        <div className="pointer-events-none fixed inset-0 flex items-center justify-center z-10 px-6">
          <div className={`pointer-events-auto rounded-3xl border backdrop-blur-2xl p-6 text-center max-w-sm space-y-3 ${glassSurface}`}>
            <h2 className="text-[18px] font-semibold tracking-tight">
              Blank canvas
            </h2>
            <p className={`text-[13px] leading-relaxed ${mutedText}`}>
              Pick a shape, sticky note, or pen below—or start from a ready diagram.
            </p>
            <div className="flex items-center justify-center gap-2 pt-1">
              <button
                type="button"
                onClick={() => applyTemplate("flow")}
                className={`px-3.5 py-2 rounded-xl text-[12px] font-semibold whitespace-nowrap cursor-pointer ${activeBtn}`}
              >
                Flowchart
              </button>
              <button
                type="button"
                onClick={() => applyTemplate("mind")}
                className={`px-3.5 py-2 rounded-xl text-[12px] font-semibold border whitespace-nowrap cursor-pointer ${hairline} ${hoverBg}`}
              >
                Mind Map
              </button>
              <button
                type="button"
                onClick={() => applyTemplate("arch")}
                className={`px-3.5 py-2 rounded-xl text-[12px] font-semibold border whitespace-nowrap cursor-pointer ${hairline} ${hoverBg}`}
              >
                System Map
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Subtle Floating Toast */}
      {toastMsg && (
        <div
          role="status"
          className={`fixed top-[68px] left-1/2 -translate-x-1/2 z-40 px-4 py-2 rounded-full text-[12px] font-semibold whitespace-nowrap pointer-events-none shadow-lg ${
            isDark
              ? "bg-[#f4f4f9] text-[#14141f]"
              : "bg-[#1d1d1f] text-white"
          }`}
        >
          {toastMsg}
        </div>
      )}

      {/* Hidden File Inputs */}
      <input
        ref={imgInputRef}
        type="file"
        accept="image/*"
        multiple
        className="hidden"
        onChange={(e) => {
          if (e.target.files?.length) addImages(e.target.files);
          e.target.value = "";
        }}
      />
      <input
        ref={jsonInputRef}
        type="file"
        accept=".json,application/json"
        className="hidden"
        onChange={async (e) => {
          const f = e.target.files?.[0];
          e.target.value = "";
          if (!f) return;
          try {
            const parsed = cleanDoc(JSON.parse(await f.text()));
            docRef.current = parsed;
            setDoc(parsed);
            selRef.current = new Set();
            setSel(new Set());
            commitDoc(parsed);
            fitToScreen(parsed.els);
            showToast("Project opened");
          } catch {
            showToast("Not a valid GAMURA Loom project file.");
          }
        }}
      />
    </div>
  );
}

interface InspectorBodyProps {
  firstSel: LoomElement;
  selectedCount: number;
  allLinksSelected: boolean;
  swatchColors: string[];
  isDark: boolean;
  hairline: string;
  mutedText: string;
  hoverBg: string;
  activeBtn: string;
  hideActionsRow?: boolean;
  onUpdateProp: <K extends keyof LoomElement>(
    key: K,
    val: LoomElement[K],
    shouldCommit?: boolean,
  ) => void;
  onEdit: () => void;
  onDuplicate: () => void;
  onFront: () => void;
  onBack: () => void;
  onDelete: () => void;
  onAlign: (
    mode: "left" | "center" | "right" | "top" | "middle" | "bottom",
  ) => void;
}

function InspectorBody({
  firstSel,
  selectedCount,
  allLinksSelected,
  swatchColors,
  isDark,
  hairline,
  mutedText,
  hoverBg,
  activeBtn,
  hideActionsRow,
  onUpdateProp,
  onEdit,
  onDuplicate,
  onFront,
  onBack,
  onDelete,
  onAlign,
}: InspectorBodyProps) {
  const chipClass = (on: boolean) =>
    `h-8 px-2.5 rounded-lg text-[11px] font-semibold border whitespace-nowrap transition-colors cursor-pointer ${
      on ? `${activeBtn} border-transparent` : `${hairline} ${hoverBg}`
    }`;

  return (
    <>
      {!allLinksSelected && (
        <div className="space-y-2">
          <div className={`text-[11px] font-semibold ${mutedText}`}>Fill</div>
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => onUpdateProp("fill", "none")}
              title="No fill"
              aria-label="No fill"
              className={`w-6 h-6 rounded-full border text-[11px] flex items-center justify-center cursor-pointer ${hairline} ${
                firstSel.fill === "none" ? "ring-2 ring-offset-1 ring-indigo-500" : ""
              }`}
            >
              ∅
            </button>
            {swatchColors.map((hex) => (
              <button
                key={`fill-${hex}`}
                type="button"
                onClick={() => onUpdateProp("fill", hex)}
                aria-label={`Fill ${hex}`}
                className={`w-6 h-6 rounded-full border transition-transform hover:scale-110 cursor-pointer ${
                  isDark ? "border-white/25" : "border-black/15"
                } ${firstSel.fill === hex ? "ring-2 ring-offset-1 ring-indigo-500" : ""}`}
                style={{ backgroundColor: hex }}
              />
            ))}
            <input
              type="color"
              aria-label="Custom fill color"
              value={
                firstSel.fill && /^#[0-9a-f]{6}$/i.test(firstSel.fill)
                  ? firstSel.fill
                  : "#5b4bff"
              }
              onChange={(e) => onUpdateProp("fill", e.target.value, false)}
              onBlur={(e) => onUpdateProp("fill", e.target.value, true)}
              className="w-6 h-6 rounded-full border-0 p-0 bg-transparent cursor-pointer"
            />
          </div>
        </div>
      )}

      <div className="space-y-2">
        <div className={`text-[11px] font-semibold ${mutedText}`}>
          Line &amp; text
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => onUpdateProp("stroke", "auto")}
            title="Auto contrast"
            aria-label="Auto stroke color"
            className={`w-6 h-6 rounded-full border text-[10px] font-bold flex items-center justify-center cursor-pointer ${hairline} ${
              firstSel.stroke === "auto" ? "ring-2 ring-offset-1 ring-indigo-500" : ""
            }`}
          >
            A
          </button>
          {swatchColors.map((hex) => (
            <button
              key={`st-${hex}`}
              type="button"
              onClick={() => onUpdateProp("stroke", hex)}
              aria-label={`Stroke ${hex}`}
              className={`w-6 h-6 rounded-full border transition-transform hover:scale-110 cursor-pointer ${
                isDark ? "border-white/25" : "border-black/15"
              } ${firstSel.stroke === hex ? "ring-2 ring-offset-1 ring-indigo-500" : ""}`}
              style={{ backgroundColor: hex }}
            />
          ))}
          <input
            type="color"
            aria-label="Custom stroke color"
            value={
              /^#[0-9a-f]{6}$/i.test(firstSel.stroke)
                ? firstSel.stroke
                : "#5b4bff"
            }
            onChange={(e) => onUpdateProp("stroke", e.target.value, false)}
            onBlur={(e) => onUpdateProp("stroke", e.target.value, true)}
            className="w-6 h-6 rounded-full border-0 p-0 bg-transparent cursor-pointer"
          />
        </div>
      </div>

      <div className={`border-t pt-2.5 space-y-2.5 ${hairline}`}>
        <label className="flex items-center justify-between gap-2 text-[11px]">
          <span className={mutedText}>Stroke</span>
          <span className="tabular-nums font-semibold w-7 text-right">
            {firstSel.sw}
          </span>
          <input
            type="range"
            min={0}
            max={14}
            step={0.5}
            value={firstSel.sw}
            onChange={(e) => onUpdateProp("sw", Number(e.target.value), false)}
            onMouseUp={(e) =>
              onUpdateProp("sw", Number((e.target as HTMLInputElement).value), true)
            }
            onTouchEnd={(e) =>
              onUpdateProp("sw", Number((e.target as HTMLInputElement).value), true)
            }
            className="w-[104px] accent-[#5b4bff]"
          />
        </label>

        <label className="flex items-center justify-between gap-2 text-[11px]">
          <span className={mutedText}>Text</span>
          <span className="tabular-nums font-semibold w-7 text-right">
            {firstSel.fs}
          </span>
          <input
            type="range"
            min={10}
            max={72}
            step={1}
            value={firstSel.fs}
            onChange={(e) => onUpdateProp("fs", Number(e.target.value), false)}
            onMouseUp={(e) =>
              onUpdateProp("fs", Number((e.target as HTMLInputElement).value), true)
            }
            onTouchEnd={(e) =>
              onUpdateProp("fs", Number((e.target as HTMLInputElement).value), true)
            }
            className="w-[104px] accent-[#5b4bff]"
          />
        </label>

        <label className="flex items-center justify-between gap-2 text-[11px]">
          <span className={mutedText}>Opacity</span>
          <span className="tabular-nums font-semibold w-7 text-right">
            {Math.round((firstSel.op ?? 1) * 100)}%
          </span>
          <input
            type="range"
            min={0.1}
            max={1}
            step={0.05}
            value={firstSel.op ?? 1}
            onChange={(e) => onUpdateProp("op", Number(e.target.value), false)}
            onMouseUp={(e) =>
              onUpdateProp("op", Number((e.target as HTMLInputElement).value), true)
            }
            onTouchEnd={(e) =>
              onUpdateProp("op", Number((e.target as HTMLInputElement).value), true)
            }
            className="w-[104px] accent-[#5b4bff]"
          />
        </label>
      </div>

      <div className="flex flex-wrap gap-1.5">
        <button
          type="button"
          onClick={() => onUpdateProp("dash", !firstSel.dash)}
          className={chipClass(Boolean(firstSel.dash))}
        >
          Dashed
        </button>

        {allLinksSelected ? (
          <>
            <button
              type="button"
              onClick={() => onUpdateProp("flow", !firstSel.flow)}
              className={chipClass(Boolean(firstSel.flow))}
            >
              Flow
            </button>
            <button
              type="button"
              onClick={() => onUpdateProp("arrow", !firstSel.arrow)}
              className={chipClass(Boolean(firstSel.arrow))}
            >
              Arrow
            </button>
            {(["curve", "elbow", "straight"] as RouteType[]).map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => onUpdateProp("route", r)}
                className={chipClass(firstSel.route === r)}
              >
                {r.charAt(0).toUpperCase() + r.slice(1)}
              </button>
            ))}
          </>
        ) : (
          (["none", "shadow", "glow"] as FxType[]).map((fx) => (
            <button
              key={fx}
              type="button"
              onClick={() => onUpdateProp("fx", fx)}
              className={chipClass((firstSel.fx ?? "none") === fx)}
            >
              {fx.charAt(0).toUpperCase() + fx.slice(1)}
            </button>
          ))
        )}
      </div>

      {selectedCount > 1 && (
        <div className={`border-t pt-2.5 space-y-1.5 ${hairline}`}>
          <div className={`text-[11px] font-semibold ${mutedText}`}>Align</div>
          <div className="grid grid-cols-6 gap-1">
            {(
              [
                ["left", AlignStartHorizontal, "Align left"],
                ["center", AlignCenterHorizontal, "Align center"],
                ["right", AlignEndHorizontal, "Align right"],
                ["top", AlignStartVertical, "Align top"],
                ["middle", AlignCenterVertical, "Align middle"],
                ["bottom", AlignEndVertical, "Align bottom"],
              ] as const
            ).map(([mode, Icon, label]) => (
              <button
                key={mode}
                type="button"
                onClick={() => onAlign(mode)}
                title={label}
                aria-label={label}
                className={`h-8 rounded-lg border flex items-center justify-center cursor-pointer ${hairline} ${hoverBg}`}
              >
                <Icon className="w-3.5 h-3.5" />
              </button>
            ))}
          </div>
        </div>
      )}

      {!hideActionsRow && (
        <div className={`border-t pt-2.5 flex items-center gap-1 ${hairline}`}>
          {selectedCount === 1 && firstSel.type !== "pen" && (
            <button
              type="button"
              onClick={onEdit}
              title="Edit label (Enter)"
              className={`h-8 px-2.5 rounded-lg border text-[11px] font-semibold whitespace-nowrap cursor-pointer ${hairline} ${hoverBg}`}
            >
              Label
            </button>
          )}
          <button
            type="button"
            onClick={onDuplicate}
            title="Duplicate (Ctrl+D)"
            aria-label="Duplicate"
            className={`w-8 h-8 rounded-lg border flex items-center justify-center cursor-pointer ${hairline} ${hoverBg}`}
          >
            <Copy className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={onFront}
            title="Bring to front"
            aria-label="Bring to front"
            className={`w-8 h-8 rounded-lg border flex items-center justify-center cursor-pointer ${hairline} ${hoverBg}`}
          >
            <ArrowUpToLine className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={onBack}
            title="Send to back"
            aria-label="Send to back"
            className={`w-8 h-8 rounded-lg border flex items-center justify-center cursor-pointer ${hairline} ${hoverBg}`}
          >
            <ArrowDownToLine className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={onDelete}
            title="Delete"
            aria-label="Delete"
            className="ml-auto w-8 h-8 rounded-lg flex items-center justify-center text-rose-500 hover:bg-rose-500/12 cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {selectedCount > 1 && (
        <div className={`text-[11px] flex items-center gap-1.5 ${mutedText}`}>
          <Layers className="w-3.5 h-3.5" />
          <span className="tabular-nums">{selectedCount} selected</span>
        </div>
      )}
    </>
  );
}
