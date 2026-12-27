export interface ChessMove {
  f: number;
  t: number;
  p?: string;
  e?: number;
  o?: number;
  d?: number;
}

export interface ChessPosition {
  b: string[];
  w: boolean;
  c: number;
  ep: number;
  h: number;
}

export interface ChessResult {
  w: "w" | "b" | "d";
  why: string;
  manual?: boolean;
}

export interface MoveRecord {
  m: ChessMove;
  san: string;
}

export type BotPreset = [name: string, depth: number, ms: number, noise: number];
export type CareerLevel = [botIndex: number, color: "w" | "b", starMoveLimit: number, name: string];
export type BoardTheme = [name: string, light: string, dark: string, frame: string, coord: string];
export type PieceSetTheme = [
  name: string,
  white: [fill: string, stroke: string],
  black: [fill: string, stroke: string],
  disc?: [whiteFace: string, blackFace: string],
];

export const START_FEN = "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1";

export const BOTS: BotPreset[] = [
  ["Rookie", 1, 300, 260],
  ["Beginner", 1, 400, 170],
  ["Casual", 2, 700, 90],
  ["Player", 2, 900, 45],
  ["Club", 3, 1200, 25],
  ["Strong", 4, 2500, 0],
  ["Expert", 7, 4500, 0],
];

export const CAREER: CareerLevel[] = [
  [0, "w", 40, "First steps"],
  [0, "b", 40, "Other side"],
  [0, "w", 25, "Quick start"],
  [1, "w", 40, "Warm up"],
  [1, "b", 35, "Counter"],
  [1, "w", 28, "Attack"],
  [2, "w", 45, "Casual clash"],
  [2, "b", 40, "Hold firm"],
  [2, "w", 32, "Pressure"],
  [3, "w", 45, "Rising"],
  [3, "b", 45, "Patience"],
  [3, "w", 35, "Sharp play"],
  [4, "w", 50, "Club night"],
  [4, "b", 50, "Club test"],
  [4, "w", 40, "Club final"],
  [5, "w", 60, "Strong arm"],
  [5, "b", 60, "Deep water"],
  [5, "w", 45, "Contender"],
  [6, "w", 60, "Expert"],
  [6, "b", 60, "Grand final"],
];

export const PUZZLES: [fen: string, mateIn: number][] = [
  ["2r5/3Q4/k3p1p1/p7/P2P3B/5P2/1RP1N1P1/5K2 w - - 0 1", 1],
  ["8/8/8/3N4/7k/4QK2/8/8 w - - 0 1", 1],
  ["4k3/6Q1/8/2P5/P2P3P/8/1R6/5K2 w - - 0 1", 1],
  ["5k2/1pB2p2/3q4/1B1p4/6R1/4P3/r1PK1P2/1N1Q4 w - - 0 1", 1],
  ["8/2R5/6k1/1p4Pp/5P2/8/1P1K2B1/2B1R3 w - - 0 1", 1],
  ["8/4p3/p6R/5k1p/5P2/3PK1P1/4P3/5BN1 w - - 0 1", 1],
  ["3k4/8/4Q1p1/4p3/8/3n1P1P/6K1/2R5 w - - 0 1", 1],
  ["1r3b2/7p/8/Q5pk/5P2/5K1N/PP4PP/1R5R w - - 0 1", 1],
  ["1n1qkbn1/2ppp3/2b5/6B1/3P4/r7/P1P4P/R2Q2K1 w - - 0 1", 1],
  ["8/8/7B/8/8/3K4/R4P2/3k4 w - - 0 1", 1],
  ["r3k2r/1b4p1/4B2p/8/2p5/2n5/2P1P2P/3QKR2 w - - 0 1", 1],
  ["2bqkbQ1/3pp3/8/8/1P6/8/8/1K4n1 w - - 0 1", 1],
  ["8/5p1k/p1n5/8/P3P3/3r4/1B1P4/3QKBN1 w - - 0 1", 2],
  ["6k1/3Q4/P7/8/6K1/8/8/8 w - - 0 1", 2],
  ["rR6/p7/k7/2p5/2K1P3/2N5/PPP2P1q/5B2 w - - 0 1", 2],
  ["4k3/8/5R2/1K2P1P1/1R5P/B7/7P/8 w - - 0 1", 2],
  ["r7/p3kp2/P7/1p6/4P1R1/3Q4/P2N1K1B/5B2 w - - 0 1", 2],
  ["8/4k3/1Q6/5B2/P1P5/8/1P3P2/R2K3R w - - 0 1", 2],
  ["1R6/8/8/8/8/8/7P/k2K4 w - - 0 1", 2],
  ["6k1/8/8/6B1/P1N4R/2P5/P3R3/5K2 w - - 0 1", 2],
  ["r7/R1N5/2k5/1p3b2/6P1/3Q4/PP3K2/R4BN1 w - - 0 1", 2],
  ["4k3/8/4p3/8/6p1/B3K3/2Q3P1/6N1 w - - 0 1", 2],
  ["4k3/R7/5K2/2B4P/8/5N1P/8/8 w - - 0 1", 2],
  ["1R3Q2/8/8/6N1/KP6/8/7k/8 w - - 0 1", 2],
  ["8/6R1/1R6/P3p3/7p/2N2k2/2K5/8 w - - 0 1", 2],
  ["k7/8/P7/3P1P2/1N1B3P/Q2K4/8/8 w - - 0 1", 2],
  ["2Q5/8/8/1N6/8/4K3/7k/8 w - - 0 1", 2],
  ["8/8/6Q1/8/P4k2/BP6/5P2/5RK1 w - - 0 1", 2],
  ["1n5Q/2pb4/p3p3/2k4p/PR6/3P4/4P3/4KB2 w - - 0 1", 2],
  ["R7/8/8/7k/8/P7/1B1P4/R6K w - - 0 1", 2],
];

export const BOARDS: BoardTheme[] = [
  ["Walnut", "#eed9b5", "#a8744c", "#4a2814", "#3b2414"],
  ["Emerald", "#eeeed2", "#6f9653", "#2f4522", "#1f3014"],
  ["Ocean", "#dce8f5", "#5b87b5", "#1d3a5c", "#0f2238"],
  ["Marble", "#f2f0ec", "#9a9a9e", "#45454a", "#222226"],
  ["Midnight", "#8d93ad", "#3d4262", "#14162a", "#0c0e1d"],
  ["Rosewood", "#f0d3c4", "#9c4a46", "#3f1516", "#2c0c0d"],
  ["Sakura", "#fdeef2", "#d98ba4", "#7a3450", "#4d1c30"],
  ["Carrom", "#f3d9a0", "#d29b52", "#5a1f12", "#3a140a"],
];

export const SETS: PieceSetTheme[] = [
  ["Classic", ["url(#gc-gW)", "#3b2d20"], ["url(#gc-gB)", "#050507"]],
  ["Royal", ["url(#gc-gG)", "#5a3d02"], ["url(#gc-gB)", "#e2ac2c"]],
  ["Silver", ["url(#gc-gS)", "#333c47"], ["url(#gc-gU)", "#051f55"]],
  ["Rivals", ["url(#gc-gU)", "#051f55"], ["url(#gc-gR)", "#4d0405"]],
  ["Coins", ["#5a3512", "#5a3512"], ["#f3e6c8", "#f3e6c8"], ["url(#gc-gW)", "url(#gc-gB)"]],
  ["Gold coins", ["#3b2803", "#3b2803"], ["#f7e9c4", "#f7e9c4"], ["url(#gc-gG)", "url(#gc-gR)"]],
];

export const PIECE_NAMES: Record<string, string> = {
  p: "pawn",
  n: "knight",
  b: "bishop",
  r: "rook",
  q: "queen",
  k: "king",
};

export const PIECE_SHAPES: Record<string, string> = {
  p: '<path d="M18 19h9l-2 3c0 6 3 9 6 13H14c3-4 6-7 6-13z"/><circle cx="22.5" cy="13" r="6"/>',
  r: '<path d="M12 8h5v4h3V8h5v4h3V8h5v10l-4 3v11l3 3H13l3-3V21l-4-3z"/>',
  n: '<path d="M14 35c0-8 8-10 8-15-3 2-6 5-9 4s-3-4-1-7l8-9 1-4 4 4c8 2 11 10 10 27z"/><circle class="gc-l" cx="19" cy="14" r="1.2"/>',
  b: '<path d="M22.5 10c8 6 10 13 5 19l3 6h-16l3-6c-5-6-3-13 5-19z"/><circle cx="22.5" cy="7" r="3"/><path class="gc-l" d="M22.5 17v8M19 21h7"/>',
  q: '<path d="M9 14l7 9 1-13 5.5 12L28 10l1 13 7-9-4 21H13z"/><circle cx="9" cy="13" r="2.8"/><circle cx="17" cy="9" r="2.8"/><circle cx="28" cy="9" r="2.8"/><circle cx="36" cy="13" r="2.8"/>',
  k: '<path d="M21 3h3v4h4v3h-4v6h-3v-6h-4V7h4z"/><path d="M14 35c-9-10-4-19 3-18 3 0 5 3 5.5 6 .5-3 2.5-6 5.5-6 7-1 12 8 3 18z"/>',
};

export const PIECE_BASE = '<path d="M11 35h23v5H11z"/>';

export const TASKS: [key: "win" | "solve" | "capture" | "check", label: string, target: number][] = [
  ["win", "Win a game against the computer", 1],
  ["solve", "Solve 3 puzzles", 3],
  ["capture", "Capture 15 pieces", 15],
  ["check", "Give check 5 times", 5],
];

const DIR: Record<string, [number, number][]> = {
  n: [
    [1, 2],
    [2, 1],
    [-1, 2],
    [-2, 1],
    [1, -2],
    [2, -1],
    [-1, -2],
    [-2, -1],
  ],
  b: [
    [1, 1],
    [1, -1],
    [-1, 1],
    [-1, -1],
  ],
  r: [
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1],
  ],
};
DIR.q = DIR.b.concat(DIR.r);
DIR.k = DIR.q;

const LOSE: Record<number, number> = {
  60: 3,
  63: 1,
  56: 2,
  4: 12,
  7: 4,
  0: 8,
};

const VAL: Record<string, number> = {
  p: 100,
  n: 320,
  b: 335,
  r: 500,
  q: 900,
  k: 0,
};

export const isWhite = (p: string) => p !== "" && p < "a";

export function parseFen(s: string): ChessPosition {
  const [rows, t, c, ep, h] = s.split(" ");
  const b: string[] = [];
  for (const ch of rows) {
    if (ch === "/") continue;
    if (ch >= "1" && ch <= "8") {
      for (let i = 0; i < +ch; i++) b.push("");
    } else {
      b.push(ch);
    }
  }
  return {
    b,
    w: t === "w",
    c:
      (c.includes("K") ? 1 : 0) |
      (c.includes("Q") ? 2 : 0) |
      (c.includes("k") ? 4 : 0) |
      (c.includes("q") ? 8 : 0),
    ep: ep === "-" ? -1 : (8 - +ep[1]) * 8 + ep.charCodeAt(0) - 97,
    h: +h || 0,
  };
}

export function squareName(i: number): string {
  return "abcdefgh"[i & 7] + (8 - (i >> 3));
}

export function toFen(s: ChessPosition): string {
  const rows: string[] = [];
  for (let y = 0; y < 8; y++) {
    let r = "";
    let n = 0;
    for (let x = 0; x < 8; x++) {
      const p = s.b[y * 8 + x];
      if (!p) n++;
      else {
        if (n) r += n;
        n = 0;
        r += p;
      }
    }
    rows.push(r + (n || ""));
  }
  const c = ["K", "Q", "k", "q"].filter((_, i) => s.c & (1 << i)).join("") || "-";
  return `${rows.join("/")}${s.w ? " w " : " b "}${c} ${s.ep < 0 ? "-" : squareName(s.ep)} ${s.h} 1`;
}

function attacked(b: string[], sq: number, byW: boolean): boolean {
  if (sq < 0) return false;
  const r = sq >> 3;
  const f = sq & 7;
  const at = (y: number, x: number) =>
    y >= 0 && y < 8 && x >= 0 && x < 8 ? b[y * 8 + x] : null;
  const me = (c: string) => (byW ? c.toUpperCase() : c);
  const pr = r + (byW ? 1 : -1);
  if (at(pr, f - 1) === me("p") || at(pr, f + 1) === me("p")) return true;
  for (const [dy, dx] of DIR.n) if (at(r + dy, f + dx) === me("n")) return true;
  for (const [dy, dx] of DIR.k) if (at(r + dy, f + dx) === me("k")) return true;
  const sliders: [[number, number][], string][] = [
    [DIR.r, "r"],
    [DIR.b, "b"],
  ];
  for (const [list, a] of sliders) {
    for (const [dy, dx] of list) {
      let y = r + dy;
      let x = f + dx;
      while (y >= 0 && y < 8 && x >= 0 && x < 8) {
        const p = b[y * 8 + x];
        if (p !== "") {
          if (p === me(a) || p === me("q")) return true;
          break;
        }
        y += dy;
        x += dx;
      }
    }
  }
  return false;
}

export function inCheck(s: ChessPosition, w: boolean = s.w): boolean {
  return attacked(s.b, s.b.indexOf(w ? "K" : "k"), !w);
}

function pseudo(s: ChessPosition): ChessMove[] {
  const out: ChessMove[] = [];
  const b = s.b;
  const w = s.w;
  const add = (f: number, t: number, x?: Partial<ChessMove>) => out.push({ f, t, ...x });
  for (let i = 0; i < 64; i++) {
    const p = b[i];
    if (p === "" || isWhite(p) !== w) continue;
    const k = p.toLowerCase();
    const r = i >> 3;
    const f = i & 7;
    if (k === "p") {
      const d = w ? -1 : 1;
      const y = r + d;
      if (y < 0 || y > 7) continue;
      const pm = (t: number, x?: Partial<ChessMove>) => {
        if (y === 0 || y === 7) {
          for (const q of "qrbn") add(i, t, { p: q });
        } else {
          add(i, t, x);
        }
      };
      if (b[y * 8 + f] === "") {
        pm(y * 8 + f);
        if (r === (w ? 6 : 1) && b[(r + 2 * d) * 8 + f] === "") {
          add(i, (r + 2 * d) * 8 + f, { d: 1 });
        }
      }
      for (const x of [f - 1, f + 1]) {
        if (x >= 0 && x < 8) {
          const t = y * 8 + x;
          if (b[t] !== "" && isWhite(b[t]) !== w) pm(t);
          else if (t === s.ep) add(i, t, { e: 1 });
        }
      }
      continue;
    }
    const slide = k === "b" || k === "r" || k === "q";
    for (const [dy, dx] of DIR[k]) {
      let y = r + dy;
      let x = f + dx;
      while (y >= 0 && y < 8 && x >= 0 && x < 8) {
        const t = y * 8 + x;
        const q = b[t];
        if (q === "" || isWhite(q) !== w) add(i, t);
        if (q !== "" || !slide) break;
        y += dy;
        x += dx;
      }
    }
    if (k === "k" && i === (w ? 60 : 4) && !attacked(b, i, !w)) {
      const rk = w ? "R" : "r";
      if (
        s.c & (w ? 1 : 4) &&
        b[i + 3] === rk &&
        b[i + 1] === "" &&
        b[i + 2] === "" &&
        !attacked(b, i + 1, !w)
      ) {
        add(i, i + 2, { o: 1 });
      }
      if (
        s.c & (w ? 2 : 8) &&
        b[i - 4] === rk &&
        b[i - 1] === "" &&
        b[i - 2] === "" &&
        b[i - 3] === "" &&
        !attacked(b, i - 1, !w)
      ) {
        add(i, i - 2, { o: 1 });
      }
    }
  }
  return out;
}

export function makeMove(s: ChessPosition, m: ChessMove): ChessPosition {
  const b = s.b.slice();
  const p = b[m.f];
  const cap = m.e ? b[m.t + (s.w ? 8 : -8)] : b[m.t];
  b[m.t] = m.p ? (s.w ? m.p.toUpperCase() : m.p) : p;
  b[m.f] = "";
  if (m.e) b[m.t + (s.w ? 8 : -8)] = "";
  if (m.o) {
    const a = m.t > m.f ? m.t + 1 : m.t - 2;
    const z = m.t > m.f ? m.t - 1 : m.t + 1;
    b[z] = b[a];
    b[a] = "";
  }
  return {
    b,
    w: !s.w,
    c: s.c & ~(LOSE[m.f] || 0) & ~(LOSE[m.t] || 0),
    ep: m.d ? (m.f + m.t) / 2 : -1,
    h: p.toLowerCase() === "p" || cap ? 0 : s.h + 1,
  };
}

export function legalMoves(s: ChessPosition): ChessMove[] {
  return pseudo(s).filter((m) => !inCheck(makeMove(s, m), s.w));
}

export function positionKey(s: ChessPosition): string {
  return (
    s.b.map((p) => p || ".").join("") +
    (s.w ? "w" : "b") +
    s.c +
    (s.ep >= 0 && legalMoves(s).some((m) => m.e) ? s.ep : "")
  );
}

function bareMaterial(b: string[]): boolean {
  const m: [string, number][] = [];
  for (let i = 0; i < 64; i++) {
    const p = b[i].toLowerCase();
    if (p && p !== "k") m.push([p, ((i >> 3) + i) & 1]);
  }
  return (
    !m.length ||
    (m.length === 1 && (m[0][0] === "n" || m[0][0] === "b")) ||
    m.every((x) => x[0] === "b" && x[1] === m[0][1])
  );
}

export function evaluateResult(s: ChessPosition, keys: string[]): ChessResult | null {
  if (!legalMoves(s).length) {
    return inCheck(s)
      ? { w: s.w ? "b" : "w", why: "Checkmate" }
      : { w: "d", why: "Stalemate" };
  }
  if (bareMaterial(s.b)) return { w: "d", why: "Not enough material" };
  if (s.h >= 100) return { w: "d", why: "Fifty-move rule" };
  const k = keys[keys.length - 1];
  if (keys.filter((x) => x === k).length >= 3) return { w: "d", why: "Threefold repetition" };
  return null;
}

export function moveToSan(
  s: ChessPosition,
  m: ChessMove,
  precomputedLegal?: ChessMove[],
): string {
  const p = s.b[m.f].toUpperCase();
  const take = Boolean(m.e || s.b[m.t] !== "");
  let t: string;
  if (m.o) t = m.t > m.f ? "O-O" : "O-O-O";
  else if (p === "P") {
    t =
      (take ? squareName(m.f)[0] + "x" : "") +
      squareName(m.t) +
      (m.p ? "=" + m.p.toUpperCase() : "");
  } else {
    const allLegal = precomputedLegal || legalMoves(s);
    const rivals = allLegal.filter(
      (o) => o.t === m.t && o.f !== m.f && s.b[o.f] === s.b[m.f],
    );
    let d = "";
    if (rivals.length) {
      d = rivals.every((o) => (o.f & 7) !== (m.f & 7))
        ? squareName(m.f)[0]
        : rivals.every((o) => (o.f >> 3) !== (m.f >> 3))
          ? squareName(m.f)[1]
          : squareName(m.f);
    }
    t = p + d + (take ? "x" : "") + squareName(m.t);
  }
  const n = makeMove(s, m);
  if (inCheck(n)) t += legalMoves(n).length ? "+" : "#";
  return t;
}

function evaluateBoard(s: ChessPosition): number {
  let v = 0;
  let big = 0;
  for (const p of s.b) {
    const k = p.toLowerCase();
    if (k && k !== "p" && k !== "k") big += VAL[k];
  }
  const end = big <= 2600;
  const bishops = [0, 0];
  const files: number[][] = [[], []];
  for (let i = 0; i < 64; i++) {
    const p = s.b[i];
    if (!p) continue;
    const w = p < "a";
    const k = p.toLowerCase();
    const r = w ? 7 - (i >> 3) : i >> 3;
    const f = i & 7;
    const cen = 3.5 - Math.max(Math.abs(f - 3.5), Math.abs((i >> 3) - 3.5));
    let x = VAL[k];
    if (k === "p") {
      x += r * (end ? 14 : 4) + (f === 3 || f === 4 ? r * 5 : 0);
      const side = w ? 0 : 1;
      if (files[side][f]) x -= 14;
      files[side][f] = 1;
    } else if (k === "n") {
      x += cen * 14 - 18 - (r === 0 ? 12 : 0);
    } else if (k === "b") {
      x += cen * 7 - (r === 0 ? 14 : 0);
      bishops[w ? 0 : 1]++;
    } else if (k === "r") {
      x += r === 6 ? 22 : 0;
    } else if (k === "q") {
      x += cen * 3;
    } else {
      x += end ? cen * 14 : -r * 18 + (r === 0 && (f < 3 || f > 5) ? 28 : 0);
    }
    v += w ? x : -x;
  }
  if (bishops[0] > 1) v += 30;
  if (bishops[1] > 1) v -= 30;
  return s.w ? v : -v;
}

const STOP = Symbol("STOP");
let searchLimit = 0;
let searchNodes = 0;

function orderMoves(s: ChessPosition, list: ChessMove[]): ChessMove[] {
  return list
    .map((m) => {
      const v = s.b[m.t].toLowerCase() || (m.e ? "p" : "");
      return [
        m,
        (v ? 10 * VAL[v] - VAL[s.b[m.f].toLowerCase()] + 1000 : 0) + (m.p === "q" ? 900 : 0),
      ] as [ChessMove, number];
    })
    .sort((a, b) => b[1] - a[1])
    .map((x) => x[0]);
}

function tick() {
  if ((++searchNodes & 1023) === 0 && Date.now() > searchLimit) throw STOP;
}

function quietSearch(s: ChessPosition, a: number, b: number, d: number): number {
  tick();
  const stand = evaluateBoard(s);
  if (stand >= b) return b;
  if (stand > a) a = stand;
  if (d > 5) return a;
  for (const m of orderMoves(
    s,
    pseudo(s).filter((m) => s.b[m.t] !== "" || m.e || m.p === "q"),
  )) {
    const n = makeMove(s, m);
    if (inCheck(n, s.w)) continue;
    const v = -quietSearch(n, -b, -a, d + 1);
    if (v >= b) return b;
    if (v > a) a = v;
  }
  return a;
}

function negamax(s: ChessPosition, depth: number, a: number, b: number, ply: number): number {
  tick();
  if (s.h >= 100) return 0;
  const check = inCheck(s);
  if (check && ply < 10) depth++;
  if (depth <= 0) return quietSearch(s, a, b, 0);
  let any = false;
  for (const m of orderMoves(s, pseudo(s))) {
    const n = makeMove(s, m);
    if (inCheck(n, s.w)) continue;
    any = true;
    const v = -negamax(n, depth - 1, -b, -a, ply + 1);
    if (v >= b) return b;
    if (v > a) a = v;
  }
  return any ? a : check ? -100000 + ply : 0;
}

export function findBestMove(
  s: ChessPosition,
  maxDepth: number,
  ms: number,
  noise: number,
  seen: string[],
): ChessMove | null {
  let moves = orderMoves(s, legalMoves(s));
  if (!moves.length) return null;
  const jitter = new Map<ChessMove, number>(moves.map((m) => [m, Math.random() * noise]));
  let pick = moves[0];
  searchLimit = Date.now() + ms;
  searchNodes = 0;
  for (let d = 1; d <= maxDepth; d++) {
    try {
      let top = -1e9;
      let who: ChessMove | null = null;
      const scores = new Map<ChessMove, number>();
      for (const m of moves) {
        const n = makeMove(s, m);
        const floor = noise ? -1e9 : top;
        let v = seen.includes(positionKey(n)) ? 0 : -negamax(n, d - 1, -1e9, -floor, 1);
        v += jitter.get(m) || 0;
        scores.set(m, v);
        if (v > top) {
          top = v;
          who = m;
        }
      }
      if (who) {
        pick = who;
        moves = [...moves].sort(
          (x, y) => Number(y === who) - Number(x === who) || (scores.get(y) || 0) - (scores.get(x) || 0),
        );
      }
      if (top > 90000) break;
    } catch (e) {
      if (e !== STOP) throw e;
      break;
    }
  }
  return pick;
}

export function findMates(s: ChessPosition, n: number): ChessMove[] {
  return legalMoves(s).filter((m) => {
    const t = makeMove(s, m);
    const r = legalMoves(t);
    if (!r.length) return inCheck(t);
    return n > 1 && r.every((x) => findMates(makeMove(t, x), n - 1).length > 0);
  });
}

export function analysePosition(s: ChessPosition, ms = 350): number {
  searchLimit = Date.now() + ms;
  searchNodes = 0;
  let out = s.w ? evaluateBoard(s) : -evaluateBoard(s);
  for (let d = 1; d <= 5; d++) {
    try {
      const v = negamax(s, d, -1e9, 1e9, 0);
      out = s.w ? v : -v;
    } catch (e) {
      if (e !== STOP) throw e;
      break;
    }
  }
  return out;
}

export function validateFen(text: string): ChessPosition | null {
  const t = text.trim();
  if (!t) return null;
  const parts = t.split(/\s+/);
  const rows = parts[0].split("/");
  const ok =
    rows.length === 8 &&
    rows.every(
      (r) =>
        /^[1-8pnbrqkPNBRQK]+$/.test(r) &&
        [...r].reduce((a, c) => a + (+c || 1), 0) === 8,
    ) &&
    (parts[0].match(/K/g) || []).length === 1 &&
    (parts[0].match(/k/g) || []).length === 1 &&
    !/[pP]/.test(rows[0] + rows[7]);
  if (!ok) return null;
  const s = parseFen(
    [
      parts[0],
      parts[1] === "b" ? "b" : "w",
      /^[KQkq]+$/.test(parts[2] || "") ? parts[2] : "-",
      /^[a-h][36]$/.test(parts[3] || "") ? parts[3] : "-",
      parts[4] || 0,
    ].join(" "),
  );
  const checks: [number, number, number, string, string][] = [
    [1, 60, 63, "K", "R"],
    [2, 60, 56, "K", "R"],
    [4, 4, 7, "k", "r"],
    [8, 4, 0, "k", "r"],
  ];
  for (const [bit, k, r, K, R] of checks) {
    if (s.b[k] !== K || s.b[r] !== R) s.c &= ~bit;
  }
  if (inCheck(s, !s.w)) return null;
  return s;
}

/* Self-contained Web Worker script matching the exact engine rules so AI never blocks UI */
export const WORKER_SOURCE = `
const DIR={n:[[1,2],[2,1],[-1,2],[-2,1],[1,-2],[2,-1],[-1,-2],[-2,-1]],b:[[1,1],[1,-1],[-1,1],[-1,-1]],r:[[1,0],[-1,0],[0,1],[0,-1]]};
DIR.q=DIR.k=DIR.b.concat(DIR.r);
const LOSE={60:3,63:1,56:2,4:12,7:4,0:8};
const VAL={p:100,n:320,b:335,r:500,q:900,k:0};
const white=p=>p!==""&&p<"a";
function attacked(b,sq,byW){
  if(sq<0)return false;
  const r=sq>>3,f=sq&7,at=(y,x)=>y>=0&&y<8&&x>=0&&x<8?b[y*8+x]:null,me=c=>byW?c.toUpperCase():c;
  const pr=r+(byW?1:-1);if(at(pr,f-1)===me("p")||at(pr,f+1)===me("p"))return true;
  for(const [dy,dx] of DIR.n)if(at(r+dy,f+dx)===me("n"))return true;
  for(const [dy,dx] of DIR.k)if(at(r+dy,f+dx)===me("k"))return true;
  for(const [list,a] of [[DIR.r,"r"],[DIR.b,"b"]])for(const [dy,dx] of list){let y=r+dy,x=f+dx;while(y>=0&&y<8&&x>=0&&x<8){const p=b[y*8+x];if(p!==""){if(p===me(a)||p===me("q"))return true;break}y+=dy;x+=dx}}
  return false;
}
const inCheck=(s,w=s.w)=>attacked(s.b,s.b.indexOf(w?"K":"k"),!w);
function pseudo(s){
  const out=[],b=s.b,w=s.w,add=(f,t,x)=>out.push(Object.assign({f,t},x));
  for(let i=0;i<64;i++){const p=b[i];if(p===""||white(p)!==w)continue;const k=p.toLowerCase(),r=i>>3,f=i&7;
    if(k==="p"){const d=w?-1:1,y=r+d;if(y<0||y>7)continue;
      const pm=(t,x)=>{if(y===0||y===7)for(const q of "qrbn")add(i,t,{p:q});else add(i,t,x)};
      if(b[y*8+f]===""){pm(y*8+f);if(r===(w?6:1)&&b[(r+2*d)*8+f]==="")add(i,(r+2*d)*8+f,{d:1})}
      for(const x of [f-1,f+1])if(x>=0&&x<8){const t=y*8+x;if(b[t]!==""&&white(b[t])!==w)pm(t);else if(t===s.ep)add(i,t,{e:1})}
      continue}
    const slide=k==="b"||k==="r"||k==="q";
    for(const [dy,dx] of DIR[k]){let y=r+dy,x=f+dx;while(y>=0&&y<8&&x>=0&&x<8){const t=y*8+x,q=b[t];if(q===""||white(q)!==w)add(i,t);if(q!==""||!slide)break;y+=dy;x+=dx}}
    if(k==="k"&&i===(w?60:4)&&!attacked(b,i,!w)){const rk=w?"R":"r";
      if(s.c&(w?1:4)&&b[i+3]===rk&&b[i+1]===""&&b[i+2]===""&&!attacked(b,i+1,!w))add(i,i+2,{o:1});
      if(s.c&(w?2:8)&&b[i-4]===rk&&b[i-1]===""&&b[i-2]===""&&b[i-3]===""&&!attacked(b,i-1,!w))add(i,i-2,{o:1})}
  }
  return out;
}
function make(s,m){
  const b=s.b.slice(),p=b[m.f],cap=m.e?b[m.t+(s.w?8:-8)]:b[m.t];
  b[m.t]=m.p?(s.w?m.p.toUpperCase():m.p):p;b[m.f]="";
  if(m.e)b[m.t+(s.w?8:-8)]="";
  if(m.o){const a=m.t>m.f?m.t+1:m.t-2,z=m.t>m.f?m.t-1:m.t+1;b[z]=b[a];b[a]=""}
  return {b,w:!s.w,c:s.c&~(LOSE[m.f]||0)&~(LOSE[m.t]||0),ep:m.d?(m.f+m.t)/2:-1,h:p.toLowerCase()==="p"||cap?0:s.h+1};
}
const legal=s=>pseudo(s).filter(m=>!inCheck(make(s,m),s.w));
const key=s=>s.b.map(p=>p||".").join("")+(s.w?"w":"b")+s.c+(s.ep>=0&&legal(s).some(m=>m.e)?s.ep:"");
function evaluate(s){
  let v=0,big=0;for(const p of s.b){const k=p.toLowerCase();if(k&&k!=="p"&&k!=="k")big+=VAL[k]}
  const end=big<=2600,bishops=[0,0],files=[[],[]];
  for(let i=0;i<64;i++){const p=s.b[i];if(!p)continue;const w=p<"a",k=p.toLowerCase(),r=w?7-(i>>3):i>>3,f=i&7,cen=3.5-Math.max(Math.abs(f-3.5),Math.abs((i>>3)-3.5));let x=VAL[k];
    if(k==="p"){x+=r*(end?14:4)+(f===3||f===4?r*5:0);const side=w?0:1;if(files[side][f])x-=14;files[side][f]=1}
    else if(k==="n")x+=cen*14-18-(r===0?12:0);
    else if(k==="b"){x+=cen*7-(r===0?14:0);bishops[w?0:1]++}
    else if(k==="r")x+=r===6?22:0;
    else if(k==="q")x+=cen*3;
    else x+=end?cen*14:-r*18+(r===0&&(f<3||f>5)?28:0);
    v+=w?x:-x}
  if(bishops[0]>1)v+=30;if(bishops[1]>1)v-=30;
  return s.w?v:-v;
}
const STOP={};let limit=0,nodes=0;
const order=(s,list)=>list.map(m=>{const v=s.b[m.t].toLowerCase()||(m.e?"p":"");return [m,(v?10*VAL[v]-VAL[s.b[m.f].toLowerCase()]+1000:0)+(m.p==="q"?900:0)]}).sort((a,b)=>b[1]-a[1]).map(x=>x[0]);
const tick=()=>{if((++nodes&1023)===0&&Date.now()>limit)throw STOP};
function quiet(s,a,b,d){
  tick();const stand=evaluate(s);if(stand>=b)return b;if(stand>a)a=stand;if(d>5)return a;
  for(const m of order(s,pseudo(s).filter(m=>s.b[m.t]!==""||m.e||m.p==="q"))){const n=make(s,m);if(inCheck(n,s.w))continue;const v=-quiet(n,-b,-a,d+1);if(v>=b)return b;if(v>a)a=v}
  return a;
}
function search(s,depth,a,b,ply){
  tick();if(s.h>=100)return 0;
  const check=inCheck(s);if(check&&ply<10)depth++;
  if(depth<=0)return quiet(s,a,b,0);
  let any=false;
  for(const m of order(s,pseudo(s))){const n=make(s,m);if(inCheck(n,s.w))continue;any=true;const v=-search(n,depth-1,-b,-a,ply+1);if(v>=b)return b;if(v>a)a=v}
  return any?a:check?-100000+ply:0;
}
function best(s,maxDepth,ms,noise,seen){
  let moves=order(s,legal(s));if(!moves.length)return null;
  const jitter=new Map(moves.map(m=>[m,Math.random()*noise]));let pick=moves[0];limit=Date.now()+ms;nodes=0;
  for(let d=1;d<=maxDepth;d++){
    try{let top=-1e9,who=null;const scores=new Map();
      for(const m of moves){const n=make(s,m),floor=noise?-1e9:top;
        let v=seen.includes(key(n))?0:-search(n,d-1,-1e9,-floor,1);
        v+=jitter.get(m);scores.set(m,v);if(v>top){top=v;who=m}}
      pick=who;moves.sort((x,y)=>(y===who)-(x===who)||scores.get(y)-scores.get(x));if(top>90000)break
    }catch(e){if(e!==STOP)throw e;break}
  }
  return pick;
}
function analyse(s,ms){
  limit=Date.now()+ms;nodes=0;let out=s.w?evaluate(s):-evaluate(s);
  for(let d=1;d<=5;d++){try{const v=search(s,d,-1e9,1e9,0);out=s.w?v:-v}catch(x){if(x!==STOP)throw x;break}}
  return out;
}
onmessage=e=>{const d=e.data;postMessage({id:d.id,m:d.eval?analyse(d.s,350):best(d.s,d.depth,d.ms,d.noise,d.seen)})};
`;
