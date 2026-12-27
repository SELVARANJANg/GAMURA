import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowLeft,
  ArrowLeftRight,
  ChevronLeft,
  ChevronRight,
  CircleDot,
  Lightbulb,
  ListOrdered,
  ListTodo,
  Maximize2,
  Minimize2,
  Moon,
  MoreHorizontal,
  Play,
  Sun,
  Trophy,
  Undo2,
  X,
} from "lucide-react";
import gamuraChessLogo from "../assets/images/gamura_chess_logo_1798341678869.jpg";
import {
  BOARDS,
  BOTS,
  CAREER,
  PIECE_NAMES,
  PUZZLES,
  SETS,
  START_FEN,
  TASKS,
  WORKER_SOURCE,
  evaluateResult,
  findBestMove,
  findMates,
  inCheck,
  isWhite,
  legalMoves,
  makeMove,
  moveToSan,
  parseFen,
  positionKey,
  squareName,
  toFen,
  validateFen,
  type ChessMove,
  type ChessPosition,
  type ChessResult,
  type MoveRecord,
} from "./GamuraChessEngine";

interface GamuraChessPageProps {
  onBackHome: () => void;
  onBackStore: () => void;
}

type SheetTab = "play" | "levels" | "tasks" | "style" | "moves" | "more" | null;
type GameKind = "free" | "career" | "puzzle";
type GameMode = "ai" | "two";
type ColorPref = "w" | "b" | "r";

interface SavedGame {
  kind: GameKind;
  fen?: string;
  career: number;
  mode: GameMode;
  level: number;
  me: "w" | "b";
  mins: number;
  clock: [number, number];
  flipped: boolean;
  helped: boolean;
  counted: boolean;
  moves: [number, number, string][];
  end: ChessResult | null;
}

interface SaveData {
  board: number;
  set: number;
  sound: boolean;
  coords: boolean;
  dots: boolean;
  eval: boolean;
  theme: "light" | "dark";
  stars: number[];
  solved: number[];
  daily: {
    date: string;
    win: number;
    solve: number;
    capture: number;
    check: number;
  };
  st: { w: number; l: number; d: number };
  prefs: {
    mode: GameMode;
    level: number;
    color: ColorPref;
    mins: number;
  };
  game: SavedGame | null;
}

interface GameState {
  kind: GameKind;
  fen?: string;
  career: number;
  mode: GameMode;
  level: number;
  me: "w" | "b";
  mins: number;
  helped: boolean;
  counted: boolean;
  puzzle: number;
  depth: number;
  s: ChessPosition;
  states: ChessPosition[];
  keys: string[];
  moves: MoveRecord[];
  clock: [number, number];
  res: ChessResult | null;
}

const STORAGE_KEY = "gchess2";
const PIECE_VALUES: Record<string, number> = { p: 1, n: 3, b: 3, r: 5, q: 9 };

const todayStr = () => new Date().toDateString();

const defaultSave = (): SaveData => ({
  board: 0,
  set: 0,
  sound: true,
  coords: true,
  dots: true,
  eval: true,
  theme: "light",
  stars: [],
  solved: [],
  daily: { date: todayStr(), win: 0, solve: 0, capture: 0, check: 0 },
  st: { w: 0, l: 0, d: 0 },
  prefs: { mode: "ai", level: 2, color: "w", mins: 10 },
  game: null,
});

function loadSave(): SaveData {
  const def = defaultSave();
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return def;
    const parsed = JSON.parse(raw) as Partial<SaveData>;
    const daily = { ...def.daily, ...(parsed.daily || {}) };
    if (daily.date !== todayStr()) {
      daily.date = todayStr();
      daily.win = 0;
      daily.solve = 0;
      daily.capture = 0;
      daily.check = 0;
    }
    return {
      ...def,
      ...parsed,
      daily,
      st: { ...def.st, ...(parsed.st || {}) },
      prefs: { ...def.prefs, ...(parsed.prefs || {}) },
      stars: Array.isArray(parsed.stars) ? parsed.stars : [],
      solved: Array.isArray(parsed.solved) ? parsed.solved : [],
      theme: parsed.theme === "dark" ? "dark" : "light",
    };
  } catch {
    return def;
  }
}

function writeSave(data: SaveData) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    /* ignore storage quota failures */
  }
}

function createFreshGame(overrides: Partial<GameState> & { s?: ChessPosition }): GameState {
  const start = overrides.s || parseFen(START_FEN);
  const mins = overrides.mins ?? 0;
  return {
    kind: "free",
    career: 0,
    mode: "ai",
    level: 2,
    me: "w",
    mins,
    helped: false,
    counted: false,
    puzzle: -1,
    depth: 1,
    ...overrides,
    s: start,
    states: [start],
    keys: [positionKey(start)],
    moves: [],
    clock: [mins * 60_000, mins * 60_000],
    res: null,
  };
}

function restoreGame(saved: SavedGame | null): GameState | null {
  if (!saved || !Array.isArray(saved.moves)) return null;
  try {
    const start = saved.fen ? parseFen(saved.fen) : undefined;
    const g = createFreshGame({
      kind: saved.kind,
      career: saved.career || 0,
      mode: saved.mode || "ai",
      level: typeof saved.level === "number" ? saved.level : 2,
      me: saved.me === "b" ? "b" : "w",
      mins: typeof saved.mins === "number" ? saved.mins : 0,
      helped: Boolean(saved.helped),
      counted: Boolean(saved.counted),
      s: start,
      fen: saved.fen,
    });
    for (const [f, t, p] of saved.moves) {
      const m = legalMoves(g.s).find((x) => x.f === f && x.t === t && (x.p || "") === p);
      if (!m) return null;
      const san = moveToSan(g.s, m);
      g.s = makeMove(g.s, m);
      g.states.push(g.s);
      g.keys.push(positionKey(g.s));
      g.moves.push({ m, san });
    }
    g.res = evaluateResult(g.s, g.keys);
    if (saved.end) g.res = saved.end;
    if (Array.isArray(saved.clock) && saved.clock.length === 2) {
      g.clock = [saved.clock[0], saved.clock[1]];
    }
    return g;
  } catch {
    return null;
  }
}

function formatClock(ms: number): string {
  const s = Math.max(0, Math.ceil(ms / 1000));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

function PieceArt({
  piece,
  setIndex,
  className = "w-full h-full",
}: {
  piece: string;
  setIndex: number;
  className?: string;
}) {
  const w = piece < "a";
  const theme = SETS[setIndex] || SETS[0];
  const [fill, stroke] = w ? theme[1] : theme[2];
  const disc = theme[3];
  const detail = disc ? stroke : w ? (setIndex === 1 ? "#5a3d02" : stroke) : "#eee8dc";
  const key = piece.toLowerCase();

  const renderShape = () => {
    switch (key) {
      case "p":
        return (
          <>
            <path d="M18 19h9l-2 3c0 6 3 9 6 13H14c3-4 6-7 6-13z" />
            <circle cx="22.5" cy="13" r="6" />
          </>
        );
      case "r":
        return <path d="M12 8h5v4h3V8h5v4h3V8h5v10l-4 3v11l3 3H13l3-3V21l-4-3z" />;
      case "n":
        return (
          <>
            <path d="M14 35c0-8 8-10 8-15-3 2-6 5-9 4s-3-4-1-7l8-9 1-4 4 4c8 2 11 10 10 27z" />
            <circle
              cx="19"
              cy="14"
              r="1.2"
              stroke={disc ? (w ? "#f3e6c8" : "#3b2d20") : detail}
              strokeWidth={1.8}
            />
          </>
        );
      case "b":
        return (
          <>
            <path d="M22.5 10c8 6 10 13 5 19l3 6h-16l3-6c-5-6-3-13 5-19z" />
            <circle cx="22.5" cy="7" r="3" />
            <path
              d="M22.5 17v8M19 21h7"
              stroke={disc ? (w ? "#f3e6c8" : "#3b2d20") : detail}
              strokeWidth={1.8}
            />
          </>
        );
      case "q":
        return (
          <>
            <path d="M9 14l7 9 1-13 5.5 12L28 10l1 13 7-9-4 21H13z" />
            <circle cx="9" cy="13" r="2.8" />
            <circle cx="17" cy="9" r="2.8" />
            <circle cx="28" cy="9" r="2.8" />
            <circle cx="36" cy="13" r="2.8" />
          </>
        );
      case "k":
        return (
          <>
            <path d="M21 3h3v4h4v3h-4v6h-3v-6h-4V7h4z" />
            <path d="M14 35c-9-10-4-19 3-18 3 0 5 3 5.5 6 .5-3 2.5-6 5.5-6 7-1 12 8 3 18z" />
          </>
        );
      default:
        return null;
    }
  };

  const body = (
    <g fill={fill} stroke={stroke} strokeWidth={1.6} strokeLinejoin="round">
      {renderShape()}
      <path d="M11 35h23v5H11z" />
    </g>
  );

  if (!disc) {
    return (
      <svg viewBox="0 0 45 45" className={className} aria-hidden="true">
        {body}
      </svg>
    );
  }

  return (
    <svg viewBox="0 0 45 45" className={className} aria-hidden="true">
      <circle cx="22.5" cy="23.5" r="21" fill="rgba(0,0,0,0.4)" />
      <circle cx="22.5" cy="22" r="21" fill={disc[w ? 0 : 1]} stroke="rgba(0,0,0,0.45)" />
      <circle
        cx="22.5"
        cy="22"
        r="17.5"
        fill="none"
        stroke={stroke}
        strokeOpacity={0.5}
        strokeWidth={1.2}
      />
      <g transform="translate(6.5 6) scale(.72)">{body}</g>
    </svg>
  );
}

export default function GamuraChessPage({
  onBackHome,
  onBackStore,
}: GamuraChessPageProps) {
  const initialSave = useMemo(() => loadSave(), []);
  const initialGameObj = useMemo(() => {
    const restored = restoreGame(initialSave.game);
    if (restored) {
      return {
        game: restored,
        flipped: Boolean(initialSave.game?.flipped),
      };
    }
    const p = initialSave.prefs;
    const me: "w" | "b" = p.color === "r" ? (Math.random() < 0.5 ? "w" : "b") : p.color;
    return {
      game: createFreshGame({ mode: p.mode, level: p.level, me, mins: p.mins }),
      flipped: p.mode === "ai" && me === "b",
    };
  }, [initialSave]);

  const [save, setSave] = useState<SaveData>(initialSave);
  const [game, setGame] = useState<GameState>(initialGameObj.game);
  const [view, setView] = useState<number>(initialGameObj.game.moves.length);
  const [sel, setSel] = useState<number>(-1);
  const [flipped, setFlipped] = useState<boolean>(initialGameObj.flipped);
  const [hint, setHint] = useState<ChessMove | null>(null);
  const [thinking, setThinking] = useState<boolean>(false);
  const [hinting, setHinting] = useState<boolean>(false);
  const [evalPct, setEvalPct] = useState<number>(50);
  const [tab, setTab] = useState<SheetTab>(null);
  const [sheetFull, setSheetFull] = useState<boolean>(false);
  const [sheetDragHeight, setSheetDragHeight] = useState<number | null>(null);
  const [armed, setArmed] = useState<"start" | "resign" | null>(null);
  const [promoList, setPromoList] = useState<ChessMove[] | null>(null);
  const [resultModal, setResultModal] = useState<{
    title: string;
    subtitle: string;
    kind: GameKind;
    stars: number;
    career: number;
    nextPuzzle: number;
    won: boolean;
  } | null>(null);
  const [copyFallback, setCopyFallback] = useState<string | null>(null);
  const [toastMsg, setToastMsg] = useState<string>("");
  const [fenInput, setFenInput] = useState<string>("");
  const [boardPx, setBoardPx] = useState<number>(480);
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);
  const [clockTick, setClockTick] = useState<number>(0);
  const [dragVisual, setDragVisual] = useState<{
    piece: string;
    x: number;
    y: number;
    size: number;
    isTouch: boolean;
    fromSq: number;
  } | null>(null);
  const [lastAnim, setLastAnim] = useState<{ m: ChessMove; nonce: number } | null>(null);

  const gameRef = useRef<GameState>(game);
  const saveRef = useRef<SaveData>(save);
  const flippedRef = useRef<boolean>(flipped);
  const tabRef = useRef<SheetTab>(tab);
  const modalOpenRef = useRef<boolean>(false);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const frameRef = useRef<HTMLDivElement | null>(null);
  const boardRef = useRef<HTMLDivElement | null>(null);
  const cellRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const workerRef = useRef<Worker | null>(null);
  const evalWorkerRef = useRef<Worker | null>(null);
  const workerUrlRef = useRef<string | null>(null);
  const jobRef = useRef<number>(0);
  const lastClockRef = useRef<number>(Date.now());
  const shownSecondRef = useRef<number>(-1);
  const toastTimerRef = useRef<number | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const finishTimerRef = useRef<number | null>(null);
  const dragRef = useRef<{
    fromSq: number;
    again: boolean;
    startX: number;
    startY: number;
    pointerId: number;
    started: boolean;
    size: number;
    piece: string;
  } | null>(null);
  const sheetGrabRef = useRef<{ y: number; h: number; id: number } | null>(null);
  const sheetElRef = useRef<HTMLDivElement | null>(null);

  gameRef.current = game;
  saveRef.current = save;
  flippedRef.current = flipped;
  tabRef.current = tab;
  modalOpenRef.current = Boolean(resultModal || promoList || copyFallback);

  const showToast = useCallback((msg: string) => {
    setToastMsg(msg);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToastMsg(""), 2200);
  }, []);

  const beep = useCallback((freq: number, dur = 0.09, vol = 0.2, delay = 0) => {
    if (!saveRef.current.sound) return;
    try {
      const AC =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AC) return;
      if (!audioCtxRef.current) audioCtxRef.current = new AC();
      const ac = audioCtxRef.current;
      ac.resume().catch(() => {});
      const o = ac.createOscillator();
      const g = ac.createGain();
      const t = ac.currentTime + delay;
      o.type = "triangle";
      o.frequency.setValueAtTime(freq, t);
      o.frequency.exponentialRampToValueAtTime(freq * 0.6, t + dur);
      g.gain.setValueAtTime(vol, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + dur);
      o.connect(g).connect(ac.destination);
      o.start(t);
      o.stop(t + dur);
    } catch {
      /* ignore audio block */
    }
  }, []);

  const persistState = useCallback((nextGame: GameState, nextSave: SaveData, nextFlip: boolean) => {
    const merged: SaveData = { ...nextSave };
    if (nextGame.kind !== "puzzle") {
      merged.game = {
        kind: nextGame.kind,
        fen: nextGame.fen,
        career: nextGame.career,
        mode: nextGame.mode,
        level: nextGame.level,
        me: nextGame.me,
        mins: nextGame.mins,
        clock: [nextGame.clock[0], nextGame.clock[1]],
        flipped: nextFlip,
        helped: nextGame.helped,
        counted: nextGame.counted,
        moves: nextGame.moves.map((x) => [x.m.f, x.m.t, x.m.p || ""]),
        end: nextGame.res && nextGame.res.manual ? nextGame.res : null,
      };
    }
    saveRef.current = merged;
    setSave(merged);
    writeSave(merged);
  }, []);

  const recordDaily = useCallback(
    (nextSave: SaveData, key: "win" | "solve" | "capture" | "check", amount = 1): SaveData => {
      const target = TASKS.find((t) => t[0] === key);
      if (!target) return nextSave;
      const daily = { ...nextSave.daily };
      if (daily.date !== todayStr()) {
        daily.date = todayStr();
        daily.win = 0;
        daily.solve = 0;
        daily.capture = 0;
        daily.check = 0;
      }
      if (daily[key] >= target[2]) return nextSave;
      daily[key] += amount;
      if (daily[key] >= target[2]) showToast(`Task done: ${target[1]}`);
      return { ...nextSave, daily };
    },
    [showToast],
  );

  const getWorkerUrl = useCallback(() => {
    if (!workerUrlRef.current) {
      workerUrlRef.current = URL.createObjectURL(
        new Blob([WORKER_SOURCE], { type: "text/javascript" }),
      );
    }
    return workerUrlRef.current;
  }, []);

  const stopAiWorker = useCallback(() => {
    if (workerRef.current) {
      workerRef.current.terminate();
      workerRef.current = null;
    }
  }, []);

  const cancelAi = useCallback(() => {
    jobRef.current += 1;
    stopAiWorker();
    if (finishTimerRef.current) {
      window.clearTimeout(finishTimerRef.current);
      finishTimerRef.current = null;
    }
    setThinking(false);
    setHinting(false);
  }, [stopAiWorker]);

  const askEngine = useCallback(
    (pos: ChessPosition, level: number, seen: string[], done: (m: ChessMove | null) => void) => {
      const id = ++jobRef.current;
      const [, depth, ms, noise] = BOTS[level] || BOTS[2];
      stopAiWorker();
      const runLocal = () => {
        window.setTimeout(() => {
          if (id === jobRef.current) {
            done(findBestMove(pos, Math.min(depth, 3), Math.min(ms, 800), noise, seen));
          }
        }, 30);
      };
      try {
        const w = new Worker(getWorkerUrl());
        workerRef.current = w;
        w.onmessage = (e: MessageEvent<{ id: number; m: ChessMove | null }>) => {
          if (e.data.id === jobRef.current) done(e.data.m);
        };
        w.onerror = (e) => {
          e.preventDefault();
          stopAiWorker();
          runLocal();
        };
        w.postMessage({ id, s: pos, depth, ms, noise, seen });
      } catch {
        runLocal();
      }
    },
    [getWorkerUrl, stopAiWorker],
  );

  const isAiTurn = useCallback((g: GameState) => {
    return g.mode === "ai" && !g.res && (g.s.w ? "w" : "b") !== g.me;
  }, []);

  const finishGame = useCallback(
    (g: GameState) => {
      if (g !== gameRef.current || !g.res) return;
      const r = g.res;
      if (g.kind === "puzzle") {
        if (r.w !== g.me) return;
        let nextSave = saveRef.current;
        const solved = nextSave.solved.includes(g.puzzle)
          ? nextSave.solved
          : [...nextSave.solved, g.puzzle];
        nextSave = recordDaily({ ...nextSave, solved }, "solve");
        persistState(g, nextSave, flippedRef.current);
        beep(660, 0.2);
        beep(990, 0.3, 0.2, 0.15);
        const nextPuzzle = PUZZLES.findIndex((_, i) => !solved.includes(i));
        setResultModal({
          title: "Solved",
          subtitle: `Puzzle ${g.puzzle + 1}, mate in ${g.depth}`,
          kind: "puzzle",
          stars: 0,
          career: 0,
          nextPuzzle,
          won: true,
        });
        return;
      }

      const won = r.w === g.me;
      const draw = r.w === "d";
      let nextSave = saveRef.current;
      let nextGame = g;
      if (g.mode === "ai" && !g.counted) {
        nextGame = { ...g, counted: true };
        const st = { ...nextSave.st };
        st[draw ? "d" : won ? "w" : "l"] += 1;
        nextSave = { ...nextSave, st };
        if (won) nextSave = recordDaily(nextSave, "win");
      }
      let stars = 0;
      if (g.kind === "career") {
        if (r.w === g.me) {
          const moveCount = Math.ceil(g.moves.length / 2);
          stars =
            1 +
            (g.helped ? 0 : 1) +
            (!g.helped && moveCount <= CAREER[g.career - 1][2] ? 1 : 0);
        }
        const arr = [...nextSave.stars];
        arr[g.career - 1] = Math.max(arr[g.career - 1] || 0, stars);
        nextSave = { ...nextSave, stars: arr };
      }
      gameRef.current = nextGame;
      setGame(nextGame);
      persistState(nextGame, nextSave, flippedRef.current);
      beep(draw ? 300 : won || g.mode === "two" ? 660 : 200, 0.45);
      const title = draw
        ? "Draw"
        : g.mode === "ai"
          ? won
            ? "You win!"
            : "Computer wins"
          : r.w === "w"
            ? "White wins"
            : "Black wins";
      setResultModal({
        title,
        subtitle: r.why,
        kind: g.kind,
        stars,
        career: g.career,
        nextPuzzle: -1,
        won,
      });
    },
    [beep, persistState, recordDaily],
  );

  const playMoveRef = useRef<(m: ChessMove, animate?: boolean) => void>(() => {});

  const maybeTriggerAI = useCallback(
    (g: GameState) => {
      if (!isAiTurn(g)) return;
      setThinking(true);
      const started = Date.now();
      const deliver = (m: ChessMove | null) => {
        const currentJob = jobRef.current;
        window.setTimeout(
          () => {
            if (currentJob === jobRef.current && m) {
              setThinking(false);
              playMoveRef.current(m, true);
            }
          },
          Math.max(0, 500 - (Date.now() - started)),
        );
      };
      if (g.kind === "puzzle") {
        const id = ++jobRef.current;
        const list = legalMoves(g.s);
        const reply =
          list.find((m) => findMates(makeMove(g.s, m), 1).length === 0) || list[0] || null;
        window.setTimeout(() => {
          if (id === jobRef.current && reply) {
            setThinking(false);
            playMoveRef.current(reply, true);
          }
        }, 480);
        return;
      }
      askEngine(g.s, g.level, g.keys, deliver);
    },
    [askEngine, isAiTurn],
  );

  const playMove = useCallback(
    (m: ChessMove, animate = true) => {
      const g = gameRef.current;
      cancelAi();
      const human = !(g.mode === "ai" && (g.s.w ? "w" : "b") !== g.me);
      const san = moveToSan(g.s, m);
      const taken = Boolean(g.s.b[m.t] || m.e);
      const nextPos = makeMove(g.s, m);
      const nextStates = [...g.states, nextPos];
      const nextKeys = [...g.keys, positionKey(nextPos)];
      const nextMoves = [...g.moves, { m, san }];
      const nextRes =
        g.kind === "puzzle"
          ? legalMoves(nextPos).length || !inCheck(nextPos)
            ? null
            : { w: (nextPos.w ? "b" : "w") as "w" | "b", why: "Checkmate" }
          : evaluateResult(nextPos, nextKeys);

      const nextGame: GameState = {
        ...g,
        s: nextPos,
        states: nextStates,
        keys: nextKeys,
        moves: nextMoves,
        res: nextRes,
      };
      gameRef.current = nextGame;
      setGame(nextGame);
      setView(nextMoves.length);
      setSel(-1);
      setHint(null);
      if (animate) setLastAnim({ m, nonce: Date.now() });
      lastClockRef.current = Date.now();

      if (taken) {
        beep(170, 0.12, 0.28);
        beep(120, 0.1, 0.2, 0.04);
      } else if (san.startsWith("O-O")) {
        beep(300);
        beep(300, 0.09, 0.2, 0.11);
      } else {
        beep(330);
      }
      if (san.includes("+")) beep(880, 0.14, 0.18, 0.1);

      let nextSave = saveRef.current;
      if (human && g.kind !== "puzzle") {
        if (taken) nextSave = recordDaily(nextSave, "capture");
        if (/[+#]/.test(san)) nextSave = recordDaily(nextSave, "check");
      }
      persistState(nextGame, nextSave, flippedRef.current);

      if (nextRes) {
        finishTimerRef.current = window.setTimeout(() => finishGame(nextGame), 420);
      } else {
        maybeTriggerAI(nextGame);
      }
    },
    [beep, cancelAi, finishGame, maybeTriggerAI, persistState, recordDaily],
  );
  playMoveRef.current = playMove;

  const beginGame = useCallback(
    (g: GameState, flip: boolean) => {
      cancelAi();
      gameRef.current = g;
      flippedRef.current = flip;
      setGame(g);
      setView(0);
      setSel(-1);
      setHint(null);
      setFlipped(flip);
      setResultModal(null);
      setPromoList(null);
      setTab(null);
      setSheetFull(false);
      setArmed(null);
      lastClockRef.current = Date.now();
      persistState(g, saveRef.current, flip);
      maybeTriggerAI(g);
    },
    [cancelAi, maybeTriggerAI, persistState],
  );

  const startFreeGame = useCallback(() => {
    const p = saveRef.current.prefs;
    const me: "w" | "b" = p.color === "r" ? (Math.random() < 0.5 ? "w" : "b") : p.color;
    beginGame(
      createFreshGame({ mode: p.mode, level: p.level, me, mins: p.mins }),
      p.mode === "ai" && me === "b",
    );
  }, [beginGame]);

  const startCareerLevel = useCallback(
    (levelNum: number) => {
      const [level, me] = CAREER[levelNum - 1];
      beginGame(createFreshGame({ kind: "career", career: levelNum, level, me }), me === "b");
    },
    [beginGame],
  );

  const startPuzzleLevel = useCallback(
    (index: number) => {
      const [fen, depth] = PUZZLES[index];
      const s = parseFen(fen);
      beginGame(
        createFreshGame({
          kind: "puzzle",
          puzzle: index,
          depth,
          mode: "ai",
          me: s.w ? "w" : "b",
          s,
        }),
        !s.w,
      );
    },
    [beginGame],
  );

  const leavePuzzle = useCallback(() => {
    const restored = restoreGame(saveRef.current.game);
    if (restored) {
      beginGame(restored, Boolean(saveRef.current.game?.flipped));
      setView(restored.moves.length);
    } else {
      startFreeGame();
    }
  }, [beginGame, startFreeGame]);

  const endGameManual = useCallback(
    (winner: "w" | "b" | "d", why: string) => {
      cancelAi();
      const nextGame: GameState = {
        ...gameRef.current,
        res: { w: winner, why, manual: true },
      };
      gameRef.current = nextGame;
      setGame(nextGame);
      setSel(-1);
      setView(nextGame.moves.length);
      persistState(nextGame, saveRef.current, flippedRef.current);
      finishGame(nextGame);
    },
    [cancelAi, finishGame, persistState],
  );

  const canMoveNow = useCallback(
    (g: GameState = gameRef.current, v: number = view) =>
      !g.res && !isAiTurn(g) && v === g.moves.length,
    [isAiTurn, view],
  );

  const handleUndo = useCallback(() => {
    const g = gameRef.current;
    if (g.kind === "puzzle" || !g.moves.length) return;
    if (g.mode === "ai" && g.moves.length < (g.me === "w" ? 1 : 2)) return;
    cancelAi();
    const step = g.mode === "ai" && (g.s.w ? "w" : "b") === g.me ? 2 : 1;
    const len = Math.max(0, g.moves.length - step);
    const nextStates = g.states.slice(0, len + 1);
    const nextKeys = g.keys.slice(0, len + 1);
    const nextMoves = g.moves.slice(0, len);
    const nextGame: GameState = {
      ...g,
      s: nextStates[nextStates.length - 1],
      states: nextStates,
      keys: nextKeys,
      moves: nextMoves,
      res: null,
      helped: true,
    };
    gameRef.current = nextGame;
    setGame(nextGame);
    setView(len);
    setSel(-1);
    setHint(null);
    lastClockRef.current = Date.now();
    persistState(nextGame, saveRef.current, flippedRef.current);
    maybeTriggerAI(nextGame);
  }, [cancelAi, maybeTriggerAI, persistState]);

  const handleHint = useCallback(() => {
    const g = gameRef.current;
    if (!canMoveNow(g, view) || hinting) return;
    cancelAi();
    const helpedGame: GameState = { ...g, helped: true };
    gameRef.current = helpedGame;
    setGame(helpedGame);
    if (g.kind === "puzzle") {
      const left = g.depth - Math.floor(g.moves.length / 2);
      setHint(findMates(g.s, Math.max(1, left))[0] || null);
      setSel(-1);
      return;
    }
    setHinting(true);
    askEngine(g.s, 5, g.keys, (m) => {
      setHinting(false);
      setHint(m);
      setSel(-1);
    });
  }, [askEngine, canMoveNow, cancelAi, hinting, view]);

  const handleFlip = useCallback(() => {
    const next = !flippedRef.current;
    flippedRef.current = next;
    setFlipped(next);
    persistState(gameRef.current, saveRef.current, next);
  }, [persistState]);

  const goView = useCallback((n: number) => {
    setView(Math.max(0, Math.min(gameRef.current.moves.length, n)));
    setSel(-1);
  }, []);

  const tryMove = useCallback(
    (fromSq: number, toSq: number, animate: boolean) => {
      const g = gameRef.current;
      const list = legalMoves(g.s).filter((m) => m.f === fromSq && m.t === toSq);
      if (!list.length) return false;
      if (g.kind === "puzzle") {
        const left = g.depth - Math.floor(g.moves.length / 2);
        const good = findMates(g.s, Math.max(1, left));
        if (!good.some((m) => m.f === fromSq && m.t === toSq)) {
          setSel(-1);
          beep(150, 0.2);
          showToast("Not the move. Try again.");
          return true;
        }
        const bestMatch = good.filter((m) => m.f === fromSq && m.t === toSq);
        if (list.length > 1) {
          playMove(bestMatch[0], animate);
          return true;
        }
      }
      if (list.length === 1) {
        playMove(list[0], animate);
        return true;
      }
      setPromoList(list);
      return true;
    },
    [beep, playMove, showToast],
  );

  const showEvalBar = save.eval && game.kind !== "puzzle" && game.kind !== "career";

  /* Run initial AI move if restored game left computer to move */
  useEffect(() => {
    if (isAiTurn(gameRef.current)) {
      maybeTriggerAI(gameRef.current);
    }
    return () => {
      cancelAi();
      if (evalWorkerRef.current) evalWorkerRef.current.terminate();
      if (workerUrlRef.current) URL.revokeObjectURL(workerUrlRef.current);
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /* Evaluation bar computation */
  useEffect(() => {
    if (!showEvalBar) return;
    if (evalWorkerRef.current) {
      evalWorkerRef.current.terminate();
      evalWorkerRef.current = null;
    }
    if (view === game.moves.length && game.res) {
      setEvalPct(game.res.w === "w" ? 100 : game.res.w === "b" ? 0 : 50);
      return;
    }
    const pos = game.states[view] || game.s;
    try {
      const w = new Worker(getWorkerUrl());
      evalWorkerRef.current = w;
      w.onmessage = (e: MessageEvent<{ m: number }>) => {
        const cp = e.data.m;
        setEvalPct(100 / (1 + Math.pow(10, -cp / 500)));
      };
      w.onerror = (e) => e.preventDefault();
      w.postMessage({ s: pos, eval: 1 });
    } catch {
      /* ignore worker unavailability */
    }
  }, [game.moves.length, game.res, game.s, game.states, getWorkerUrl, showEvalBar, view]);

  /* Dynamic board sizing via ResizeObserver */
  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;
    const fit = () => {
      const frame = frameRef.current;
      const pad = frame ? parseFloat(getComputedStyle(frame).paddingLeft) * 2 : 16;
      const raw = Math.min(stage.clientWidth, stage.clientHeight) - pad;
      const size = Math.floor(Math.max(200, raw) / 8) * 8;
      setBoardPx(size);
    };
    const ro = new ResizeObserver(fit);
    ro.observe(stage);
    window.addEventListener("resize", fit);
    fit();
    return () => {
      ro.disconnect();
      window.removeEventListener("resize", fit);
    };
  }, []);

  /* Chess clock interval */
  useEffect(() => {
    const id = window.setInterval(() => {
      const now = Date.now();
      const dt = now - lastClockRef.current;
      lastClockRef.current = now;
      const g = gameRef.current;
      if (!g.mins || g.res || !g.moves.length) return;
      if (g.mode === "two" && (tabRef.current || modalOpenRef.current)) return;
      const idx = g.s.w ? 0 : 1;
      const nextVal = Math.max(0, g.clock[idx] - dt);
      g.clock[idx] = nextVal;
      setClockTick((t) => t + 1);
      if (nextVal <= 0) {
        const other: "w" | "b" = g.s.w ? "b" : "w";
        const otherPieces = g.s.b.filter((p) => p && (p < "a") === (other === "w")).length;
        endGameManual(otherPieces > 1 ? other : "d", "Time is up");
      } else {
        const sec = Math.floor(now / 1000);
        if (sec !== shownSecondRef.current) {
          shownSecondRef.current = sec;
          persistState(g, saveRef.current, flippedRef.current);
        }
      }
    }, 200);
    return () => window.clearInterval(id);
  }, [endGameManual, persistState]);

  /* Piece move slide animation */
  useEffect(() => {
    if (!lastAnim) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const { f, t } = lastAnim.m;
    const fromCell = cellRefs.current[flipped ? 63 - f : f];
    const toCell = cellRefs.current[flipped ? 63 - t : t];
    const svg = toCell?.querySelector("svg");
    if (fromCell && toCell && svg && svg.animate) {
      const a = fromCell.getBoundingClientRect();
      const b = toCell.getBoundingClientRect();
      svg.animate(
        [
          { transform: `translate(${(a.x - b.x) / 0.92}px, ${(a.y - b.y) / 0.92}px)` },
          { transform: "none" },
        ],
        { duration: 220, easing: "cubic-bezier(.3,.9,.3,1)" },
      );
    }
  }, [flipped, lastAnim]);

  /* Keyboard shortcuts */
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setResultModal(null);
        setPromoList(null);
        setCopyFallback(null);
        setTab(null);
        setSheetFull(false);
        setSel(-1);
        return;
      }
      if (
        (e.target as HTMLElement)?.tagName === "INPUT" ||
        tabRef.current ||
        modalOpenRef.current ||
        e.ctrlKey ||
        e.metaKey ||
        e.altKey
      ) {
        return;
      }
      if (e.key === "ArrowLeft") {
        e.preventDefault();
        goView(view - 1);
      } else if (e.key === "ArrowRight") {
        e.preventDefault();
        goView(view + 1);
      } else if (e.key === "u") {
        e.preventDefault();
        handleUndo();
      } else if (e.key === "h") {
        e.preventDefault();
        handleHint();
      } else if (e.key === "f") {
        e.preventDefault();
        handleFlip();
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [goView, handleFlip, handleHint, handleUndo, view]);

  /* Fullscreen change listener */
  useEffect(() => {
    const onFs = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener("fullscreenchange", onFs);
    return () => document.removeEventListener("fullscreenchange", onFs);
  }, []);

  /* Board pointer drag & tap handlers */
  const onBoardPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0 || dragRef.current) return;
    const target = (e.target as HTMLElement).closest(".gc-sq") as HTMLElement | null;
    if (!target) return;
    e.preventDefault();
    const sqIdx = Number(target.dataset.sq);
    if (view < game.moves.length) {
      goView(game.moves.length);
      return;
    }
    if (!canMoveNow(game, view)) return;
    if (sel >= 0 && sel !== sqIdx && tryMove(sel, sqIdx, true)) return;
    const piece = game.s.b[sqIdx];
    const isMine = Boolean(piece && isWhite(piece) === game.s.w);
    if (!isMine) {
      setSel(-1);
      return;
    }
    const again = sel === sqIdx;
    setSel(sqIdx);
    const cellEl = cellRefs.current[flipped ? 63 - sqIdx : sqIdx];
    const size = (cellEl?.offsetWidth || 56) * 1.18;
    dragRef.current = {
      fromSq: sqIdx,
      again,
      startX: e.clientX,
      startY: e.clientY,
      pointerId: e.pointerId,
      started: false,
      size,
      piece,
    };
    boardRef.current?.setPointerCapture(e.pointerId);
  };

  const onBoardPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const d = dragRef.current;
    if (!d || e.pointerId !== d.pointerId) return;
    if (!d.started) {
      if (Math.hypot(e.clientX - d.startX, e.clientY - d.startY) < 6) return;
      d.started = true;
    }
    setDragVisual({
      piece: d.piece,
      x: e.clientX,
      y: e.clientY,
      size: d.size,
      isTouch: e.pointerType === "touch",
      fromSq: d.fromSq,
    });
  };

  const finishDrag = (e: React.PointerEvent<HTMLDivElement>, cancelled: boolean) => {
    const d = dragRef.current;
    if (!d || e.pointerId !== d.pointerId) return;
    dragRef.current = null;
    if (d.started) {
      setDragVisual(null);
      if (!cancelled) {
        const el = document.elementFromPoint(e.clientX, e.clientY)?.closest(".gc-sq") as HTMLElement | null;
        const targetSq = el ? Number(el.dataset.sq) : -1;
        if (targetSq >= 0 && targetSq !== d.fromSq && canMoveNow()) {
          tryMove(d.fromSq, targetSq, false);
        }
      }
      return;
    }
    if (d.again) setSel(-1);
  };

  /* Sheet handle drag */
  const onSheetGrabDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest("button")) return;
    const el = sheetElRef.current;
    if (!el) return;
    sheetGrabRef.current = { y: e.clientY, h: el.offsetHeight, id: e.pointerId };
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const onSheetGrabMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const d = sheetGrabRef.current;
    if (!d || e.pointerId !== d.id) return;
    const dy = e.clientY - d.y;
    setSheetDragHeight(Math.max(120, Math.min(window.innerHeight * 0.9, d.h - dy)));
  };

  const onSheetGrabUp = (e: React.PointerEvent<HTMLDivElement>) => {
    const d = sheetGrabRef.current;
    if (!d || e.pointerId !== d.id) return;
    const dy = e.clientY - d.y;
    const h = sheetElRef.current?.offsetHeight || d.h;
    sheetGrabRef.current = null;
    setSheetDragHeight(null);
    if (Math.abs(dy) < 6) {
      setSheetFull((f) => !f);
      return;
    }
    if (h < window.innerHeight * 0.36 || (dy > window.innerHeight * 0.18 && !sheetFull)) {
      setTab(null);
      setSheetFull(false);
    } else {
      setSheetFull(h > window.innerHeight * 0.68);
    }
  };

  const copyText = (text: string, done: string) => {
    if (navigator.clipboard?.writeText) {
      navigator.clipboard
        .writeText(text)
        .then(() => showToast(done))
        .catch(() => setCopyFallback(text));
    } else {
      setCopyFallback(text);
    }
  };

  const boardTheme = BOARDS[save.board] || BOARDS[0];
  const displayPos = game.states[view] || game.s;
  const isLive = view === game.moves.length;
  const selMoves = useMemo(
    () => (sel >= 0 && isLive ? legalMoves(displayPos).filter((m) => m.f === sel) : []),
    [displayPos, isLive, sel],
  );
  const lastMove = view > 0 ? game.moves[view - 1]?.m : null;
  const checkSq = inCheck(displayPos) ? displayPos.b.indexOf(displayPos.w ? "K" : "k") : -1;

  const chipLabel =
    game.kind === "career"
      ? `Level ${game.career}`
      : game.kind === "puzzle"
        ? `Puzzle ${game.puzzle + 1}`
        : game.mode === "two"
          ? "2 players"
          : BOTS[game.level][0];

  const turnLabel = game.s.w ? "White" : "Black";
  const statusText =
    view < game.moves.length
      ? `Reviewing move ${view} of ${game.moves.length}`
      : game.res
        ? `${game.res.why}: ${game.res.w === "d" ? "draw" : `${game.res.w === "w" ? "White" : "Black"} wins`}`
        : thinking
          ? "Thinking…"
          : hinting
            ? "Finding a good move…"
            : game.kind === "puzzle"
              ? `${turnLabel} to move: mate in ${Math.max(1, game.depth - Math.floor(game.moves.length / 2))}`
              : inCheck(game.s)
                ? `${turnLabel} is in check`
                : `${turnLabel} to move`;

  const renderPlayerCard = (side: "w" | "b") => {
    void clockTick;
    const scoreOf = (s: "w" | "b") =>
      displayPos.b.reduce(
        (acc, p) => (p && (p < "a") === (s === "w") ? acc + (PIECE_VALUES[p.toLowerCase()] || 0) : acc),
        0,
      );
    const taken: string[] = [];
    for (let i = 0; i < view; i++) {
      const b = game.states[i];
      if ((b.w ? "w" : "b") !== side) continue;
      const mv = game.moves[i].m;
      const p = mv.e ? (b.w ? "p" : "P") : b.b[mv.t];
      if (p) taken.push(p);
    }
    const lead = scoreOf(side) - scoreOf(side === "w" ? "b" : "w");
    const name =
      game.mode === "ai"
        ? side === game.me
          ? "You"
          : game.kind === "puzzle"
            ? "Defender"
            : `${BOTS[game.level][0]} bot`
        : side === "w"
          ? "White"
          : "Black";
    const active = !game.res && (game.s.w ? "w" : "b") === side;

    return (
      <div
        className={`flex items-center gap-2.5 rounded-[18px] px-2 py-1.5 min-h-[50px] border transition-all backdrop-blur-md ${
          active
            ? "border-[#0a6cff] shadow-[0_0_0_1px_#0a6cff,0_6px_18px_rgba(10,108,255,0.2)]"
            : "border-[var(--gc-line)]"
        }`}
        style={{ background: "var(--gc-glass)" }}
      >
        <div
          className={`w-9 h-9 rounded-xl grid place-items-center font-extrabold text-sm text-white shrink-0 ${
            side === "w"
              ? "bg-gradient-to-br from-[#ffb340] to-[#e8590c]"
              : "bg-gradient-to-br from-[#6b7cff] to-[#3b2fa8]"
          }`}
        >
          {name[0]}
        </div>
        <div className="flex-1 min-w-0">
          <div className="text-sm font-bold truncate leading-tight">{name}</div>
          {(taken.length > 0 || lead > 0) && (
            <div className="flex items-center h-4 overflow-hidden mt-0.5">
              {taken.map((p, idx) => (
                <span key={idx} className="w-4 h-4 -mr-1 shrink-0 inline-block">
                  <PieceArt piece={p} setIndex={save.set} />
                </span>
              ))}
              {lead > 0 && (
                <span className="text-[11px] font-semibold text-[var(--gc-mute)] ml-2 tabular-nums">
                  +{lead}
                </span>
              )}
            </div>
          )}
        </div>
        {game.mins > 0 && (
          <div
            className="font-mono font-bold text-[18px] rounded-[10px] px-2.5 py-0.5 tabular-nums shrink-0"
            style={{ background: "var(--gc-fill)" }}
          >
            {formatClock(game.clock[side === "w" ? 0 : 1])}
          </div>
        )}
      </div>
    );
  };

  const toggleTab = (next: Exclude<SheetTab, null>) => {
    setArmed(null);
    if (tab === next) {
      setTab(null);
      setSheetFull(false);
    } else {
      setTab(next);
    }
  };

  const undoDisabled =
    game.kind === "puzzle" ||
    !game.moves.length ||
    (game.mode === "ai" && game.moves.length < (game.me === "w" ? 1 : 2));
  const hintDisabled = Boolean(game.res) || isAiTurn(game) || hinting || view < game.moves.length;

  const sheetTitle =
    tab === "play"
      ? "New game"
      : tab === "levels"
        ? "Career"
        : tab === "tasks"
          ? "Tasks"
          : tab === "style"
            ? "Boards and pieces"
            : tab === "moves"
              ? "Moves"
              : "More";

  const renderSheetBody = () => {
    if (tab === "play") {
      const p = save.prefs;
      const updatePref = <K extends keyof SaveData["prefs"]>(k: K, val: SaveData["prefs"][K]) => {
        const next: SaveData = { ...save, prefs: { ...save.prefs, [k]: val } };
        setArmed(null);
        persistState(game, next, flipped);
      };
      return (
        <div className="flex flex-col gap-3">
          <div className="grid grid-cols-2 gap-0.5 p-[3px] rounded-xl" style={{ background: "var(--gc-fill)" }}>
            {(
              [
                ["ai", "Computer"],
                ["two", "2 players"],
              ] as [GameMode, string][]
            ).map(([v, label]) => (
              <button
                key={v}
                type="button"
                onClick={() => updatePref("mode", v)}
                className={`rounded-[10px] py-2 text-[13px] font-semibold cursor-pointer transition-all ${
                  p.mode === v ? "bg-[var(--gc-solid)] shadow-xs" : "text-[var(--gc-mute)]"
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          {p.mode === "ai" && (
            <>
              <div className="text-[11px] font-bold uppercase tracking-wider text-[var(--gc-mute)]">
                Strength · {BOTS[p.level][0]}
              </div>
              <div className="grid grid-cols-7 gap-0.5 p-[3px] rounded-xl" style={{ background: "var(--gc-fill)" }}>
                {BOTS.map((_, i) => (
                  <button
                    key={i}
                    type="button"
                    onClick={() => updatePref("level", i)}
                    className={`rounded-[10px] py-2 text-[13px] font-semibold cursor-pointer tabular-nums ${
                      p.level === i ? "bg-[var(--gc-solid)] shadow-xs" : "text-[var(--gc-mute)]"
                    }`}
                  >
                    {i + 1}
                  </button>
                ))}
              </div>

              <div className="text-[11px] font-bold uppercase tracking-wider text-[var(--gc-mute)]">
                Your colour
              </div>
              <div className="grid grid-cols-3 gap-0.5 p-[3px] rounded-xl" style={{ background: "var(--gc-fill)" }}>
                {(
                  [
                    ["w", "White"],
                    ["b", "Black"],
                    ["r", "Random"],
                  ] as [ColorPref, string][]
                ).map(([v, label]) => (
                  <button
                    key={v}
                    type="button"
                    onClick={() => updatePref("color", v)}
                    className={`rounded-[10px] py-2 text-[13px] font-semibold cursor-pointer ${
                      p.color === v ? "bg-[var(--gc-solid)] shadow-xs" : "text-[var(--gc-mute)]"
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </>
          )}

          <div className="text-[11px] font-bold uppercase tracking-wider text-[var(--gc-mute)]">
            Clock in minutes
          </div>
          <div className="grid grid-cols-6 gap-0.5 p-[3px] rounded-xl" style={{ background: "var(--gc-fill)" }}>
            {[0, 1, 3, 5, 10, 30].map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => updatePref("mins", m)}
                className={`rounded-[10px] py-2 text-[13px] font-semibold cursor-pointer tabular-nums ${
                  p.mins === m ? "bg-[var(--gc-solid)] shadow-xs" : "text-[var(--gc-mute)]"
                }`}
              >
                {m === 0 ? "Off" : m}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => {
              if (game.moves.length && !game.res && game.kind !== "puzzle" && armed !== "start") {
                setArmed("start");
                return;
              }
              startFreeGame();
            }}
            className="min-h-[48px] rounded-2xl bg-gradient-to-br from-[#0a84ff] to-[#5e5ce6] text-white font-bold shadow-[0_8px_20px_rgba(10,108,255,0.28)] cursor-pointer active:scale-[0.98] transition-transform"
          >
            {armed === "start" ? "Tap again to replace this game" : "Start game"}
          </button>

          {game.kind === "puzzle" ? (
            <button
              type="button"
              onClick={leavePuzzle}
              className="min-h-[44px] rounded-[14px] font-semibold cursor-pointer"
              style={{ background: "var(--gc-fill)" }}
            >
              Back to game
            </button>
          ) : (
            <button
              type="button"
              disabled={Boolean(game.res)}
              onClick={() => {
                if (armed !== "resign") {
                  setArmed("resign");
                  return;
                }
                setTab(null);
                const loser: "w" | "b" = game.mode === "ai" ? game.me : game.s.w ? "w" : "b";
                endGameManual(loser === "w" ? "b" : "w", "Resigned");
              }}
              className="min-h-[44px] rounded-[14px] font-semibold disabled:opacity-35 cursor-pointer"
              style={{ background: "var(--gc-fill)" }}
            >
              {armed === "resign" ? "Tap again to resign" : "Resign this game"}
            </button>
          )}
        </div>
      );
    }

    if (tab === "levels") {
      const totalStars = save.stars.reduce((a, b) => a + (b || 0), 0);
      const openIdx = CAREER.findIndex((_, i) => !save.stars[i]);
      const next = openIdx < 0 ? CAREER.length : openIdx;
      return (
        <div className="flex flex-col gap-3">
          <div className="rounded-2xl p-3.5" style={{ background: "var(--gc-fill)" }}>
            <div className="font-bold text-sm tabular-nums">
              {totalStars} of {CAREER.length * 3} stars
            </div>
            <div className="text-xs text-[var(--gc-mute)] mt-0.5">
              Win for 1 star · No hint or undo for 2 · Finish within the move limit for 3.
            </div>
            <div className="h-1.5 rounded-full overflow-hidden mt-2 bg-black/10">
              <div
                className="h-full bg-[#30d158] transition-all"
                style={{ width: `${(totalStars / (CAREER.length * 3)) * 100}%` }}
              />
            </div>
          </div>

          <div className="grid grid-cols-5 gap-2.5">
            {CAREER.map((lvl, i) => {
              const sCount = save.stars[i] || 0;
              const isNext = i === next;
              const isCur = game.career === i + 1;
              return (
                <button
                  key={i}
                  type="button"
                  disabled={i > next}
                  onClick={() => startCareerLevel(i + 1)}
                  aria-label={`Level ${i + 1}, ${lvl[3]}`}
                  className={`h-14 rounded-2xl flex flex-col items-center justify-center font-extrabold text-lg disabled:opacity-35 cursor-pointer transition-transform active:scale-95 tabular-nums ${
                    isNext
                      ? "bg-gradient-to-br from-[#ff9f0a] to-[#ff375f] text-white"
                      : ""
                  } ${isCur ? "ring-[3px] ring-[var(--gc-tint)]" : ""}`}
                  style={isNext ? undefined : { background: "var(--gc-fill)" }}
                >
                  <span className="leading-none">{i + 1}</span>
                  <span
                    className={`text-[10px] leading-none mt-1 h-3 ${
                      isNext ? "text-white" : "text-[#e8a400]"
                    }`}
                  >
                    {"★".repeat(sCount)}
                  </span>
                </button>
              );
            })}
          </div>

          {next < CAREER.length && (
            <div className="flex flex-col gap-1.5">
              <button
                type="button"
                onClick={() => startCareerLevel(next + 1)}
                className="min-h-[48px] rounded-2xl bg-gradient-to-br from-[#0a84ff] to-[#5e5ce6] text-white font-bold shadow-[0_8px_20px_rgba(10,108,255,0.28)] cursor-pointer"
              >
                Play level {next + 1}: {CAREER[next][3]}
              </button>
              <div className="text-center text-xs text-[var(--gc-mute)]">
                {BOTS[CAREER[next][0]][0]} bot · You play{" "}
                {CAREER[next][1] === "w" ? "White" : "Black"} · 3rd star within{" "}
                {CAREER[next][2]} moves
              </div>
            </div>
          )}
        </div>
      );
    }

    if (tab === "tasks") {
      const firstUnsolved = PUZZLES.findIndex((_, i) => !save.solved.includes(i));
      return (
        <div className="flex flex-col gap-3">
          <div className="text-[11px] font-bold uppercase tracking-wider text-[var(--gc-mute)]">
            Today
          </div>
          {TASKS.map(([key, label, target]) => {
            const val = Math.min(save.daily[key] || 0, target);
            const done = val >= target;
            return (
              <div
                key={key}
                className="flex items-center gap-3 rounded-2xl px-3.5 py-2.5"
                style={{ background: "var(--gc-fill)" }}
              >
                <div className="flex-1 min-w-0">
                  <div className="font-bold text-sm">{label}</div>
                  <div className="text-xs text-[var(--gc-mute)] tabular-nums">
                    {val} of {target}
                  </div>
                  <div className="h-1.5 rounded-full overflow-hidden mt-1.5 bg-black/10">
                    <div
                      className="h-full bg-[#30d158]"
                      style={{ width: `${(val / target) * 100}%` }}
                    />
                  </div>
                </div>
                <span className="font-bold text-[#30d158] w-5 text-center">
                  {done ? "✓" : ""}
                </span>
              </div>
            );
          })}

          <div className="text-[11px] font-bold uppercase tracking-wider text-[var(--gc-mute)] mt-1 tabular-nums">
            Puzzles · {save.solved.length} of {PUZZLES.length} solved
          </div>
          <button
            type="button"
            onClick={() => startPuzzleLevel(Math.max(0, firstUnsolved))}
            className="min-h-[48px] rounded-2xl bg-gradient-to-br from-[#0a84ff] to-[#5e5ce6] text-white font-bold shadow-[0_8px_20px_rgba(10,108,255,0.28)] cursor-pointer"
          >
            Solve next puzzle
          </button>

          {[1, 2].map((mateN) => (
            <div key={mateN} className="space-y-2">
              <div className="text-[11px] font-bold uppercase tracking-wider text-[var(--gc-mute)]">
                Mate in {mateN}
              </div>
              <div className="grid grid-cols-5 gap-2">
                {PUZZLES.map(([, depth], idx) =>
                  depth === mateN ? (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => startPuzzleLevel(idx)}
                      className={`h-13 rounded-2xl flex flex-col items-center justify-center font-extrabold text-base cursor-pointer tabular-nums ${
                        game.kind === "puzzle" && game.puzzle === idx
                          ? "ring-[3px] ring-[var(--gc-tint)]"
                          : ""
                      }`}
                      style={{ background: "var(--gc-fill)" }}
                    >
                      <span className="leading-none">{idx + 1}</span>
                      <span className="text-[11px] text-[#30d158] leading-none mt-0.5 h-3">
                        {save.solved.includes(idx) ? "✓" : ""}
                      </span>
                    </button>
                  ) : null,
                )}
              </div>
            </div>
          ))}
        </div>
      );
    }

    if (tab === "style") {
      return (
        <div className="flex flex-col gap-3">
          <div className="text-[11px] font-bold uppercase tracking-wider text-[var(--gc-mute)]">
            Chess boards
          </div>
          <div className="grid grid-cols-4 gap-2.5">
            {BOARDS.map(([name, light, dark, frame], i) => (
              <button
                key={name}
                type="button"
                onClick={() => persistState(game, { ...save, board: i }, flipped)}
                className={`flex flex-col items-center gap-1.5 p-2 rounded-2xl text-[11.5px] font-semibold border-2 cursor-pointer transition-colors ${
                  save.board === i ? "border-[var(--gc-tint)]" : "border-transparent"
                }`}
                style={{ background: "var(--gc-fill)" }}
              >
                <span
                  className="w-full max-w-[56px] aspect-square rounded-[10px] border-4"
                  style={{
                    borderColor: frame,
                    background: `conic-gradient(${dark} 25%, ${light} 0 50%, ${dark} 0 75%, ${light} 0) 0 0/50% 50%`,
                  }}
                />
                <span>{name}</span>
              </button>
            ))}
          </div>

          <div className="text-[11px] font-bold uppercase tracking-wider text-[var(--gc-mute)] mt-1">
            Pieces and coins
          </div>
          <div className="grid grid-cols-3 sm:grid-cols-6 gap-2.5">
            {SETS.map((s, i) => (
              <button
                key={s[0]}
                type="button"
                onClick={() => persistState(game, { ...save, set: i }, flipped)}
                className={`flex flex-col items-center gap-1.5 p-2 rounded-2xl text-[11.5px] font-semibold border-2 cursor-pointer transition-colors ${
                  save.set === i ? "border-[var(--gc-tint)]" : "border-transparent"
                }`}
                style={{ background: "var(--gc-fill)" }}
              >
                <span className="flex justify-center w-full rounded-[10px] p-1 bg-gradient-to-r from-[#d8bd94] via-[#d8bd94] to-[#8d6342]">
                  <span className="w-7 h-7">
                    <PieceArt piece="K" setIndex={i} />
                  </span>
                  <span className="w-7 h-7">
                    <PieceArt piece="n" setIndex={i} />
                  </span>
                </span>
                <span>{s[0]}</span>
              </button>
            ))}
          </div>
        </div>
      );
    }

    if (tab === "moves") {
      const pairs: [number, MoveRecord, MoveRecord | undefined][] = [];
      for (let i = 0; i < game.moves.length; i += 2) {
        pairs.push([i / 2 + 1, game.moves[i], game.moves[i + 1]]);
      }
      return (
        <div className="flex flex-col gap-3">
          {pairs.length > 0 ? (
            <div className="grid grid-cols-[36px_1fr_1fr] gap-x-2 gap-y-1">
              {pairs.map(([num, whiteMove, blackMove]) => (
                <React.Fragment key={num}>
                  <span className="text-[var(--gc-mute)] py-1.5 text-sm tabular-nums">{num}.</span>
                  <button
                    type="button"
                    onClick={() => goView((num - 1) * 2 + 1)}
                    className={`text-left px-2.5 py-1.5 rounded-[9px] font-semibold text-sm cursor-pointer ${
                      view === (num - 1) * 2 + 1 ? "bg-[var(--gc-tint)] text-white" : ""
                    }`}
                  >
                    {whiteMove.san}
                  </button>
                  {blackMove ? (
                    <button
                      type="button"
                      onClick={() => goView((num - 1) * 2 + 2)}
                      className={`text-left px-2.5 py-1.5 rounded-[9px] font-semibold text-sm cursor-pointer ${
                        view === (num - 1) * 2 + 2 ? "bg-[var(--gc-tint)] text-white" : ""
                      }`}
                    >
                      {blackMove.san}
                    </button>
                  ) : (
                    <span />
                  )}
                </React.Fragment>
              ))}
            </div>
          ) : (
            <div className="text-sm text-[var(--gc-mute)]">
              Moves appear here. Tap one to inspect that position.
            </div>
          )}

          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => goView(0)}
              className="min-h-[44px] rounded-[14px] font-semibold cursor-pointer"
              style={{ background: "var(--gc-fill)" }}
            >
              Start position
            </button>
            <button
              type="button"
              onClick={() => goView(game.moves.length)}
              className="min-h-[44px] rounded-[14px] font-semibold cursor-pointer"
              style={{ background: "var(--gc-fill)" }}
            >
              Latest
            </button>
          </div>
          <button
            type="button"
            onClick={() =>
              copyText(
                game.moves.map((x, i) => (i % 2 ? "" : `${i / 2 + 1}. `) + x.san).join(" ") ||
                  "No moves yet",
                "Moves copied",
              )
            }
            className="min-h-[48px] rounded-2xl bg-gradient-to-br from-[#0a84ff] to-[#5e5ce6] text-white font-bold cursor-pointer"
          >
            Copy moves
          </button>
        </div>
      );
    }

    if (tab === "more") {
      const toggles: [keyof Pick<SaveData, "sound" | "dots" | "coords" | "eval">, string][] = [
        ["sound", "Sound"],
        ["dots", "Show legal moves"],
        ["coords", "Board letters and numbers"],
        ["eval", "Position score bar"],
      ];
      return (
        <div className="flex flex-col gap-3">
          {toggles.map(([key, label]) => {
            const on = save[key];
            return (
              <button
                key={key}
                type="button"
                role="switch"
                aria-checked={on}
                onClick={() => {
                  const next = { ...save, [key]: !on };
                  persistState(game, next, flipped);
                  if (key === "sound" && !on) beep(440);
                }}
                className="flex items-center justify-between gap-3 rounded-2xl px-3.5 py-2.5 cursor-pointer"
                style={{ background: "var(--gc-fill)" }}
              >
                <span className="font-bold text-sm">{label}</span>
                <span
                  className={`w-[46px] h-[28px] rounded-full p-[2px] transition-colors flex items-center ${
                    on ? "bg-[#30d158] justify-end" : "bg-black/15 justify-start"
                  }`}
                >
                  <span className="w-[22px] h-[22px] rounded-full bg-white shadow-sm" />
                </span>
              </button>
            );
          })}

          <button
            type="button"
            onClick={() =>
              persistState(
                game,
                { ...save, theme: save.theme === "dark" ? "light" : "dark" },
                flipped,
              )
            }
            className="flex items-center justify-between gap-3 rounded-2xl px-3.5 py-2.5 cursor-pointer"
            style={{ background: "var(--gc-fill)" }}
          >
            <span className="font-bold text-sm inline-flex items-center gap-2">
              {save.theme === "dark" ? <Moon size={16} /> : <Sun size={16} />}
              Appearance · {save.theme === "dark" ? "Dark" : "Light"}
            </span>
            <span className="text-xs font-semibold text-[var(--gc-mute)]">Switch</span>
          </button>

          <div className="text-[11px] font-bold uppercase tracking-wider text-[var(--gc-mute)] mt-1">
            Against the computer
          </div>
          <div className="grid grid-cols-3 gap-2 text-center">
            <div className="rounded-[14px] p-2.5" style={{ background: "var(--gc-fill)" }}>
              <div className="font-bold text-2xl tabular-nums">{save.st.w}</div>
              <div className="text-xs text-[var(--gc-mute)]">Won</div>
            </div>
            <div className="rounded-[14px] p-2.5" style={{ background: "var(--gc-fill)" }}>
              <div className="font-bold text-2xl tabular-nums">{save.st.l}</div>
              <div className="text-xs text-[var(--gc-mute)]">Lost</div>
            </div>
            <div className="rounded-[14px] p-2.5" style={{ background: "var(--gc-fill)" }}>
              <div className="font-bold text-2xl tabular-nums">{save.st.d}</div>
              <div className="text-xs text-[var(--gc-mute)]">Drawn</div>
            </div>
          </div>

          <div className="text-[11px] font-bold uppercase tracking-wider text-[var(--gc-mute)] mt-1">
            Set up a position (FEN)
          </div>
          <input
            type="text"
            value={fenInput}
            onChange={(e) => setFenInput(e.target.value)}
            placeholder="Paste a FEN position"
            spellCheck={false}
            autoCapitalize="off"
            className="w-full rounded-xl px-3 py-2.5 text-sm outline-none focus-visible:ring-2 focus-visible:ring-[var(--gc-tint)]"
            style={{ background: "var(--gc-fill)" }}
          />
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => {
                const parsed = validateFen(fenInput);
                if (!parsed) {
                  showToast("That is not a valid position");
                  return;
                }
                beginGame(
                  createFreshGame({
                    s: parsed,
                    mode: "two",
                    me: parsed.w ? "w" : "b",
                    fen: fenInput.trim(),
                  }),
                  false,
                );
              }}
              className="min-h-[44px] rounded-[14px] font-semibold cursor-pointer"
              style={{ background: "var(--gc-fill)" }}
            >
              Load position
            </button>
            <button
              type="button"
              onClick={() => copyText(toFen(displayPos), "Position copied")}
              className="min-h-[44px] rounded-[14px] font-semibold cursor-pointer"
              style={{ background: "var(--gc-fill)" }}
            >
              Copy position
            </button>
          </div>

          <button
            type="button"
            onClick={() => {
              if (document.fullscreenElement) {
                document.exitFullscreen().catch(() => {});
              } else if (document.documentElement.requestFullscreen) {
                document.documentElement.requestFullscreen().catch(() => {
                  showToast("Full screen is not available here");
                });
              } else {
                showToast("Full screen is not available here");
              }
            }}
            className="min-h-[44px] rounded-[14px] font-semibold inline-flex items-center justify-center gap-2 cursor-pointer"
            style={{ background: "var(--gc-fill)" }}
          >
            {isFullscreen ? <Minimize2 size={16} /> : <Maximize2 size={16} />}
            <span>{isFullscreen ? "Exit full screen" : "Full screen"}</span>
          </button>
        </div>
      );
    }

    return null;
  };

  return (
    <div
      data-gc-theme={save.theme}
      className="gc-root h-[100dvh] w-full overflow-hidden flex flex-col font-sans select-none"
    >
      {/* Shared SVG gradient definitions for chess pieces & coins */}
      <svg width={0} height={0} className="absolute pointer-events-none" aria-hidden="true">
        <defs>
          <linearGradient id="gc-gW" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#fffdf6" />
            <stop offset="1" stopColor="#dccdb0" />
          </linearGradient>
          <linearGradient id="gc-gB" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#55555f" />
            <stop offset="1" stopColor="#141418" />
          </linearGradient>
          <linearGradient id="gc-gG" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#fff3b0" />
            <stop offset="0.5" stopColor="#e2ac2c" />
            <stop offset="1" stopColor="#8d6208" />
          </linearGradient>
          <linearGradient id="gc-gS" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#ffffff" />
            <stop offset="0.5" stopColor="#b9c2cc" />
            <stop offset="1" stopColor="#69737f" />
          </linearGradient>
          <linearGradient id="gc-gR" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#ff7a6e" />
            <stop offset="1" stopColor="#9c0f12" />
          </linearGradient>
          <linearGradient id="gc-gU" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#6fb4ff" />
            <stop offset="1" stopColor="#0b3f9c" />
          </linearGradient>
        </defs>
      </svg>

      {/* Main layout: stacked on portrait/mobile, crisp 2-column stage on landscape desktop */}
      <div className="h-full w-full max-w-[640px] lg:max-w-[1140px] mx-auto px-4 py-2.5 flex flex-col lg:flex-row lg:items-center lg:justify-center gap-2 lg:gap-6">
        {/* Board column */}
        <div
          ref={stageRef}
          className="order-2 lg:order-1 flex-1 min-h-0 min-w-0 w-full flex items-center justify-center lg:max-w-[calc(100vh-36px)] lg:h-full"
        >
          <div
            ref={frameRef}
            className="gc-frame p-2 rounded-[18px]"
            style={{ "--gc-frame-color": boardTheme[3] } as React.CSSProperties}
          >
            <div
              ref={boardRef}
              role="grid"
              aria-label="Chess board"
              onPointerDown={onBoardPointerDown}
              onPointerMove={onBoardPointerMove}
              onPointerUp={(e) => finishDrag(e, false)}
              onPointerCancel={(e) => finishDrag(e, true)}
              className="grid grid-cols-8 grid-rows-8 rounded-[8px] overflow-hidden touch-none"
              style={{ width: `${boardPx}px`, height: `${boardPx}px` }}
            >
              {Array.from({ length: 64 }).map((_, v) => {
                const sqIdx = flipped ? 63 - v : v;
                const piece = displayPos.b[sqIdx];
                const r = v >> 3;
                const f = v & 7;
                const isDark = ((r + f) & 1) === 1;
                const isLast = Boolean(lastMove && (lastMove.f === sqIdx || lastMove.t === sqIdx));
                const isSel = sqIdx === sel;
                const isCheckSq = sqIdx === checkSq;
                const legalTarget = selMoves.find((m) => m.t === sqIdx);
                const isHintSq = Boolean(
                  hint && isLive && (hint.f === sqIdx || hint.t === sqIdx),
                );
                const name = squareName(sqIdx);
                const isDragged = dragVisual?.fromSq === sqIdx;

                let overlayCls = "";
                if (isHintSq) overlayCls = "gc-sq-hint";
                else if (isCheckSq) overlayCls = "gc-sq-check";
                else if (legalTarget && save.dots) {
                  overlayCls = piece || legalTarget.e ? "gc-sq-take" : "gc-sq-move";
                }

                return (
                  <button
                    key={v}
                    ref={(el) => {
                      cellRefs.current[v] = el;
                    }}
                    type="button"
                    data-sq={sqIdx}
                    aria-label={
                      name +
                      (piece
                        ? ` ${piece < "a" ? "white" : "black"} ${PIECE_NAMES[piece.toLowerCase()]}`
                        : "")
                    }
                    onClick={(e) => {
                      if (e.detail !== 0 || !canMoveNow(game, view)) return;
                      if (sel >= 0 && tryMove(sel, sqIdx, true)) return;
                      const own = Boolean(piece && isWhite(piece) === game.s.w);
                      setSel(own && sel !== sqIdx ? sqIdx : -1);
                    }}
                    className={`gc-sq relative min-w-0 min-h-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-[var(--gc-tint)] focus-visible:-outline-offset-2 ${overlayCls}`}
                    style={{
                      backgroundColor: isDark ? boardTheme[2] : boardTheme[1],
                    }}
                  >
                    {isLast && (
                      <span
                        className="absolute inset-0 pointer-events-none"
                        style={{ backgroundColor: "rgba(255, 214, 10, 0.34)" }}
                      />
                    )}
                    {isSel && (
                      <span
                        className="absolute inset-0 pointer-events-none"
                        style={{ backgroundColor: "rgba(255, 214, 10, 0.58)" }}
                      />
                    )}
                    {piece && (
                      <span
                        className={`absolute inset-[4%] z-10 pointer-events-none gc-sq-piece ${
                          isDragged ? "opacity-25" : ""
                        }`}
                      >
                        <PieceArt piece={piece} setIndex={save.set} />
                      </span>
                    )}
                    {save.coords && f === 0 && (
                      <span
                        className="absolute left-[3px] top-[1px] text-[10px] font-bold pointer-events-none z-20 opacity-85 leading-none"
                        style={{ color: boardTheme[4] }}
                      >
                        {name[1]}
                      </span>
                    )}
                    {save.coords && r === 7 && (
                      <span
                        className="absolute right-[3px] bottom-[1px] text-[10px] font-bold pointer-events-none z-20 opacity-85 leading-none"
                        style={{ color: boardTheme[4] }}
                      >
                        {name[0]}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Sidebar / Top & Bottom controls column */}
        <div className="contents lg:flex lg:flex-col lg:justify-center lg:gap-2.5 lg:w-[370px] lg:shrink-0 lg:order-2">
          {/* Header */}
          <header className="order-1 flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={onBackStore}
              aria-label="Back to Launch Store"
              title="Back to Launch Store"
              className="w-9 h-9 rounded-full border border-[var(--gc-line)] flex items-center justify-center shrink-0 cursor-pointer hover:opacity-80 transition-opacity"
              style={{ background: "var(--gc-glass)" }}
            >
              <ArrowLeft size={16} />
            </button>
            <button
              type="button"
              onClick={onBackHome}
              aria-label="Go to Gamura Home"
              className="w-8 h-8 rounded-[9px] bg-white border border-black/10 overflow-hidden shrink-0 cursor-pointer shadow-xs"
            >
              <img
                src={gamuraChessLogo}
                alt="GAMURA Chess"
                referrerPolicy="no-referrer"
                className="w-full h-full object-contain"
              />
            </button>
            <h1 className="flex-1 min-w-0 text-[21px] font-extrabold tracking-tight truncate">
              GAMURA Chess
            </h1>
            <button
              type="button"
              onClick={() => toggleTab("play")}
              className="rounded-full border border-[var(--gc-line)] px-3.5 py-1.5 text-[13px] font-bold whitespace-nowrap shrink-0 cursor-pointer"
              style={{ background: "var(--gc-glass)" }}
            >
              {chipLabel}
            </button>
          </header>

          {/* Top opponent player card */}
          <div className="order-1 lg:order-2 shrink-0">{renderPlayerCard(flipped ? "w" : "b")}</div>

          {/* Eval bar */}
          {showEvalBar && (
            <div className="order-1 lg:order-3 h-1.5 rounded-full bg-[#2b2b31] overflow-hidden shrink-0">
              <div
                className="h-full bg-[#f6f1e4] transition-all duration-500"
                style={{ width: `${evalPct}%` }}
              />
            </div>
          )}

          {/* Bottom user player card */}
          <div className="order-3 lg:order-4 shrink-0">{renderPlayerCard(flipped ? "b" : "w")}</div>

          {/* Status line */}
          <div
            aria-live="polite"
            className="order-4 lg:order-5 text-center font-bold text-[13px] min-h-[18px] truncate shrink-0"
          >
            {statusText}
          </div>

          {/* Action tools row */}
          <div className="order-5 lg:order-6 grid grid-cols-5 gap-2 shrink-0">
            {[
              { key: "undo", label: "Undo", icon: Undo2, onClick: handleUndo, disabled: undoDisabled },
              { key: "hint", label: "Hint", icon: Lightbulb, onClick: handleHint, disabled: hintDisabled },
              {
                key: "prev",
                label: "Back",
                icon: ChevronLeft,
                onClick: () => goView(view - 1),
                disabled: view === 0,
              },
              {
                key: "next",
                label: "Forward",
                icon: ChevronRight,
                onClick: () => goView(view + 1),
                disabled: view === game.moves.length,
              },
              { key: "flip", label: "Flip", icon: ArrowLeftRight, onClick: handleFlip, disabled: false },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.key}
                  type="button"
                  disabled={item.disabled}
                  onClick={item.onClick}
                  className="rounded-[14px] border border-[var(--gc-line)] py-1.5 flex flex-col items-center justify-center gap-0.5 text-[11px] font-semibold disabled:opacity-35 cursor-pointer active:scale-95 transition-transform"
                  style={{ background: "var(--gc-glass)" }}
                >
                  <Icon size={18} strokeWidth={1.9} />
                  <span className="whitespace-nowrap">{item.label}</span>
                </button>
              );
            })}
          </div>

          {/* Bottom Dock Navigation */}
          <nav
            aria-label="Chess menu"
            className="order-6 lg:order-7 grid grid-cols-6 rounded-[22px] p-1 border border-[var(--gc-line)] shadow-[0_8px_24px_rgba(0,0,0,0.08)] shrink-0 backdrop-blur-md"
            style={{ background: "var(--gc-glass)" }}
          >
            {(
              [
                ["play", "Play", Play],
                ["levels", "Levels", Trophy],
                ["tasks", "Tasks", ListTodo],
                ["style", "Style", CircleDot],
                ["moves", "Moves", ListOrdered],
                ["more", "More", MoreHorizontal],
              ] as [Exclude<SheetTab, null>, string, React.FC<{ size?: number; strokeWidth?: number }>][]
            ).map(([k, label, Icon]) => {
              const active = tab === k;
              return (
                <button
                  key={k}
                  type="button"
                  onClick={() => toggleTab(k)}
                  aria-label={label}
                  className={`flex flex-col items-center justify-center gap-0.5 py-1.5 rounded-[17px] text-[10.5px] font-semibold cursor-pointer transition-colors ${
                    active ? "text-[var(--gc-tint)]" : "text-[var(--gc-mute)]"
                  }`}
                  style={active ? { background: "var(--gc-fill)" } : undefined}
                >
                  <Icon size={18} strokeWidth={1.9} />
                  <span className="whitespace-nowrap">{label}</span>
                </button>
              );
            })}
          </nav>
        </div>
      </div>

      {/* Dragging ghost piece */}
      {dragVisual && (
        <div
          className="fixed z-[60] pointer-events-none"
          style={{
            width: `${dragVisual.size}px`,
            height: `${dragVisual.size}px`,
            left: `${dragVisual.x - dragVisual.size / 2}px`,
            top: `${dragVisual.y - dragVisual.size * (dragVisual.isTouch ? 1 : 0.5)}px`,
            filter: "drop-shadow(0 10px 8px rgba(0,0,0,0.5))",
          }}
        >
          <PieceArt piece={dragVisual.piece} setIndex={save.set} />
        </div>
      )}

      {/* Slide-up Sheet Scrim */}
      {tab && (
        <div
          onClick={() => {
            setTab(null);
            setSheetFull(false);
          }}
          className="fixed inset-0 z-20 bg-black/40 backdrop-blur-[1px]"
        />
      )}

      {/* Slide-up Bottom Sheet */}
      <div
        ref={sheetElRef}
        role="dialog"
        aria-label={sheetTitle}
        className={`fixed left-0 right-0 bottom-0 mx-auto max-w-[640px] z-30 rounded-t-[28px] shadow-[0_-12px_40px_rgba(0,0,0,0.28)] flex flex-col ${
          sheetDragHeight !== null ? "gc-sheet-drag" : "gc-sheet"
        } ${tab ? "translate-y-0 visible" : "translate-y-[105%] invisible pointer-events-none"}`}
        style={{
          background: "var(--gc-solid)",
          height:
            sheetDragHeight !== null
              ? `${sheetDragHeight}px`
              : sheetFull
                ? "90%"
                : "56%",
        }}
      >
        <div
          onPointerDown={onSheetGrabDown}
          onPointerMove={onSheetGrabMove}
          onPointerUp={onSheetGrabUp}
          onPointerCancel={onSheetGrabUp}
          className="px-4 pt-2 pb-1.5 cursor-grab touch-none shrink-0"
        >
          <div
            className="w-10 h-1.5 rounded-full mx-auto mb-2"
            style={{ background: "var(--gc-fill)" }}
          />
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-[20px] font-extrabold tracking-tight">{sheetTitle}</h2>
            <button
              type="button"
              onClick={() => {
                setTab(null);
                setSheetFull(false);
              }}
              aria-label="Close"
              className="w-8 h-8 rounded-full flex items-center justify-center cursor-pointer"
              style={{ background: "var(--gc-fill)" }}
            >
              <X size={16} />
            </button>
          </div>
        </div>
        <div className="flex-1 min-h-0 overflow-y-auto px-4 pt-1 pb-6">{renderSheetBody()}</div>
      </div>

      {/* Promotion Picker Modal */}
      {promoList && (
        <div className="fixed inset-0 z-50 bg-black/45 grid place-items-center p-5">
          <div
            role="dialog"
            aria-modal="true"
            className="animate-gc-pop rounded-[28px] p-5 w-[min(330px,100%)] text-center space-y-3 shadow-2xl"
            style={{ background: "var(--gc-solid)" }}
          >
            <div className="font-bold text-lg">Promote to</div>
            <div className="grid grid-cols-4 gap-2">
              {promoList.map((m) => {
                const code = game.s.w ? (m.p || "q").toUpperCase() : m.p || "q";
                return (
                  <button
                    key={m.p}
                    type="button"
                    aria-label={PIECE_NAMES[m.p || "q"]}
                    onClick={() => {
                      setPromoList(null);
                      playMove(m, true);
                    }}
                    className="aspect-square rounded-2xl p-2 cursor-pointer active:scale-95 transition-transform"
                    style={{ background: "var(--gc-fill)" }}
                  >
                    <PieceArt piece={code} setIndex={save.set} />
                  </button>
                );
              })}
            </div>
            <button
              type="button"
              onClick={() => {
                setPromoList(null);
                setSel(-1);
              }}
              className="w-full min-h-[44px] rounded-[14px] font-semibold cursor-pointer"
              style={{ background: "var(--gc-fill)" }}
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {/* Result Modal */}
      {resultModal && (
        <div className="fixed inset-0 z-50 bg-black/45 grid place-items-center p-5">
          <div
            role="dialog"
            aria-modal="true"
            className="animate-gc-pop rounded-[28px] p-6 w-[min(330px,100%)] text-center space-y-3 shadow-2xl"
            style={{ background: "var(--gc-solid)" }}
          >
            <h2 className="text-[26px] font-extrabold tracking-tight">{resultModal.title}</h2>
            <div className="text-sm text-[var(--gc-mute)]">{resultModal.subtitle}</div>
            {resultModal.kind === "puzzle" ? (
              <>
                {resultModal.nextPuzzle >= 0 ? (
                  <button
                    type="button"
                    onClick={() => startPuzzleLevel(resultModal.nextPuzzle)}
                    className="w-full min-h-[48px] rounded-2xl bg-gradient-to-br from-[#0a84ff] to-[#5e5ce6] text-white font-bold cursor-pointer"
                  >
                    Next puzzle
                  </button>
                ) : (
                  <div className="text-sm font-semibold">You solved them all.</div>
                )}
                <button
                  type="button"
                  onClick={leavePuzzle}
                  className="w-full min-h-[44px] rounded-[14px] font-semibold cursor-pointer"
                  style={{ background: "var(--gc-fill)" }}
                >
                  Back to game
                </button>
              </>
            ) : (
              <>
                {resultModal.kind === "career" && (
                  <div className="text-[34px] text-[#ffb300] tracking-widest leading-none py-1">
                    {"★".repeat(resultModal.stars)}
                    {"☆".repeat(3 - resultModal.stars)}
                  </div>
                )}
                {resultModal.kind === "career" ? (
                  <>
                    {resultModal.stars > 0 && resultModal.career < CAREER.length && (
                      <button
                        type="button"
                        onClick={() => startCareerLevel(resultModal.career + 1)}
                        className="w-full min-h-[48px] rounded-2xl bg-gradient-to-br from-[#0a84ff] to-[#5e5ce6] text-white font-bold cursor-pointer"
                      >
                        Level {resultModal.career + 1}
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => startCareerLevel(resultModal.career)}
                      className="w-full min-h-[44px] rounded-[14px] font-semibold cursor-pointer"
                      style={{ background: "var(--gc-fill)" }}
                    >
                      Play level again
                    </button>
                  </>
                ) : (
                  <button
                    type="button"
                    onClick={startFreeGame}
                    className="w-full min-h-[48px] rounded-2xl bg-gradient-to-br from-[#0a84ff] to-[#5e5ce6] text-white font-bold cursor-pointer"
                  >
                    Play again
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setResultModal(null)}
                  className="w-full min-h-[44px] rounded-[14px] font-semibold cursor-pointer"
                  style={{ background: "var(--gc-fill)" }}
                >
                  View board
                </button>
              </>
            )}
          </div>
        </div>
      )}

      {/* Copy fallback modal */}
      {copyFallback && (
        <div className="fixed inset-0 z-50 bg-black/45 grid place-items-center p-5">
          <div
            role="dialog"
            aria-modal="true"
            className="animate-gc-pop rounded-[28px] p-5 w-[min(330px,100%)] text-center space-y-3 shadow-2xl"
            style={{ background: "var(--gc-solid)" }}
          >
            <div className="font-bold">Copy this text</div>
            <div
              className="text-xs rounded-xl p-3 break-all select-text text-left font-mono"
              style={{ background: "var(--gc-fill)" }}
            >
              {copyFallback}
            </div>
            <button
              type="button"
              onClick={() => setCopyFallback(null)}
              className="w-full min-h-[44px] rounded-[14px] font-semibold cursor-pointer"
              style={{ background: "var(--gc-fill)" }}
            >
              Close
            </button>
          </div>
        </div>
      )}

      {/* Toast Notification */}
      {toastMsg && (
        <div
          role="status"
          className="fixed left-1/2 -translate-x-1/2 top-4 z-[65] rounded-full border border-[var(--gc-line)] px-4 py-2 text-[13px] font-bold shadow-lg whitespace-nowrap"
          style={{ background: "var(--gc-solid)" }}
        >
          {toastMsg}
        </div>
      )}
    </div>
  );
}
