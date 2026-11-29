import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowLeft,
  Check,
  ChevronDown,
  ChevronUp,
  Clipboard,
  Copy,
  Download,
  Globe,
  Home,
  Keyboard as KeyboardIcon,
  Mic,
  MoreHorizontal,
  Palette,
  Plus,
  Redo2,
  Share2,
  SlidersHorizontal,
  Smartphone,
  Smile,
  SquareCheck,
  Star,
  Trash2,
  Undo2,
  Volume2,
  VolumeX,
  X,
  Zap,
} from "lucide-react";
import {
  BUILTIN_STORE_APPS,
  GAMURA_KEYBOARD_LOGO_FALLBACK,
  GAMURA_KEYBOARD_LOGO_URL,
  UNIVERSE_APPS_EVENT,
  UNIVERSE_APPS_KEY,
  addAppToUniverse,
  getUniverseInstalledApps,
  removeAppFromUniverse,
} from "../utils/gamuraStoreApps";

interface GamuraKeyboardPageProps {
  onBackHome: () => void;
  onBackStore: () => void;
}

type KeyStyleMode = "glass" | "flat" | "neon";
type HandMode = "off" | "left" | "right";
type LangMode = "en" | "ta";
type KeyboardLayoutMode = "abc" | "sym0" | "sym1" | "emoji";
type ActiveSheet = null | "settings" | "clip" | "snip" | "install" | "welcome";

interface KeyboardSettings {
  theme: string;
  accent: string;
  ks: KeyStyleMode;
  kh: number;
  fs: number;
  radius: number;
  blur: number;
  haptic: boolean;
  sound: boolean;
  popup: boolean;
  trail: boolean;
  autocorrect: boolean;
  autocap: boolean;
  suggest: boolean;
  dspace: boolean;
  numrow: boolean;
  hand: HandMode;
  lang: LangMode;
}

interface ClipEntry {
  t: string;
  pin: boolean;
}

interface KeyPayload {
  t:
    | "ch"
    | "back"
    | "space"
    | "shift"
    | "page"
    | "mode"
    | "lang"
    | "emoji"
    | "ecat"
    | "enter"
    | "sug"
    | "strip"
    | "tool";
  v?: string;
  alts?: string[] | null;
  idx?: number;
}

interface ThemeDef {
  name: string;
  light?: boolean;
  bg: string;
  b1: string;
  b2: string;
  b3: string;
  key: string;
  key2: string;
  text: string;
  sub: string;
  accent: string;
  panel: string;
  pop: string;
  line: string;
}

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed"; platform: string }>;
}

interface SpeechRecognitionAlternativeLike {
  transcript: string;
}

interface SpeechRecognitionResultLike {
  isFinal: boolean;
  [index: number]: SpeechRecognitionAlternativeLike;
}

interface SpeechRecognitionEventLike {
  resultIndex: number;
  results: {
    length: number;
    [index: number]: SpeechRecognitionResultLike;
  };
}

interface SpeechRecognitionLike {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((e: SpeechRecognitionEventLike) => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

const KEYBOARD_THEMES: Record<string, ThemeDef> = {
  aurora: {
    name: "Aurora",
    bg: "#07080f",
    b1: "#7c3aed",
    b2: "#06b6d4",
    b3: "#ec4899",
    key: "rgba(255,255,255,.15)",
    key2: "rgba(255,255,255,.07)",
    text: "#f5f5f7",
    sub: "rgba(245,245,247,.66)",
    accent: "#7c8cff",
    panel: "rgba(30,30,44,.58)",
    pop: "#242436",
    line: "rgba(255,255,255,.14)",
  },
  midnight: {
    name: "Midnight",
    bg: "#000000",
    b1: "#1d4ed8",
    b2: "#0f172a",
    b3: "#312e81",
    key: "rgba(255,255,255,.14)",
    key2: "rgba(255,255,255,.06)",
    text: "#f5f5f7",
    sub: "rgba(245,245,247,.62)",
    accent: "#0a84ff",
    panel: "rgba(18,18,24,.64)",
    pop: "#1c1c24",
    line: "rgba(255,255,255,.12)",
  },
  sunset: {
    name: "Sunset",
    bg: "#140a0a",
    b1: "#f97316",
    b2: "#e11d48",
    b3: "#7c3aed",
    key: "rgba(255,255,255,.15)",
    key2: "rgba(255,255,255,.07)",
    text: "#fff4ee",
    sub: "rgba(255,244,238,.66)",
    accent: "#ff9f0a",
    panel: "rgba(40,20,22,.58)",
    pop: "#3a2326",
    line: "rgba(255,255,255,.14)",
  },
  ocean: {
    name: "Ocean",
    bg: "#031525",
    b1: "#0ea5e9",
    b2: "#14b8a6",
    b3: "#2563eb",
    key: "rgba(255,255,255,.15)",
    key2: "rgba(255,255,255,.07)",
    text: "#eaf8ff",
    sub: "rgba(234,248,255,.66)",
    accent: "#22d3ee",
    panel: "rgba(8,36,58,.6)",
    pop: "#0d3350",
    line: "rgba(255,255,255,.14)",
  },
  matrix: {
    name: "Matrix",
    bg: "#020b05",
    b1: "#16a34a",
    b2: "#065f46",
    b3: "#14532d",
    key: "rgba(120,255,160,.14)",
    key2: "rgba(120,255,160,.07)",
    text: "#d1fae5",
    sub: "rgba(209,250,229,.64)",
    accent: "#22c55e",
    panel: "rgba(5,30,16,.64)",
    pop: "#0a2a16",
    line: "rgba(120,255,160,.16)",
  },
  sakura: {
    name: "Sakura",
    light: true,
    bg: "#fdf2f8",
    b1: "#f9a8d4",
    b2: "#c4b5fd",
    b3: "#fde68a",
    key: "rgba(255,255,255,.85)",
    key2: "rgba(255,255,255,.54)",
    text: "#1d1d1f",
    sub: "rgba(29,29,31,.62)",
    accent: "#db2777",
    panel: "rgba(255,255,255,.64)",
    pop: "#ffffff",
    line: "rgba(0,0,0,.09)",
  },
  cloud: {
    name: "Cloud",
    light: true,
    bg: "#f2f2f7",
    b1: "#93c5fd",
    b2: "#a5b4fc",
    b3: "#fbcfe8",
    key: "rgba(255,255,255,.88)",
    key2: "rgba(255,255,255,.58)",
    text: "#1d1d1f",
    sub: "rgba(29,29,31,.62)",
    accent: "#0a84ff",
    panel: "rgba(255,255,255,.68)",
    pop: "#ffffff",
    line: "rgba(0,0,0,.09)",
  },
  mono: {
    name: "Mono",
    bg: "#0b0b0c",
    b1: "#3f3f46",
    b2: "#18181b",
    b3: "#52525b",
    key: "rgba(255,255,255,.14)",
    key2: "rgba(255,255,255,.07)",
    text: "#fafafa",
    sub: "rgba(250,250,250,.62)",
    accent: "#e4e4e7",
    panel: "rgba(24,24,27,.68)",
    pop: "#202024",
    line: "rgba(255,255,255,.12)",
  },
};

const DEFAULT_SETTINGS: KeyboardSettings = {
  theme: "aurora",
  accent: "auto",
  ks: "glass",
  kh: 50,
  fs: 100,
  radius: 12,
  blur: 24,
  haptic: true,
  sound: true,
  popup: true,
  trail: true,
  autocorrect: true,
  autocap: true,
  suggest: true,
  dspace: true,
  numrow: true,
  hand: "off",
  lang: "en",
};

const ACCENT_SWATCHES = [
  "auto",
  "#0a84ff",
  "#bf5af2",
  "#ff375f",
  "#ff9f0a",
  "#30d158",
  "#64d2ff",
  "#ffd60a",
];

const EN_ROWS = ["qwertyuiop".split(""), "asdfghjkl".split(""), "zxcvbnm".split("")];
const NUM_ROW = "1234567890".split("");
const TA_ROWS: [string[][], string[][]] = [
  [
    "க ங ச ஞ ட ண த ந ப ம".split(" "),
    "ய ர ல வ ழ ள ற ன ஜ ஷ".split(" "),
    "ஸ ஹ க்ஷ ஸ்ரீ ்".split(" "),
  ],
  [
    "அ ஆ இ ஈ உ ஊ எ ஏ ஐ ஒ".split(" "),
    "ஓ ஔ ஃ ா ி ீ ு ூ ெ ே".split(" "),
    "ை ொ ோ ௌ ் ஂ".split(" "),
  ],
];
const SYM_ROWS: [string[][], string[][]] = [
  [
    NUM_ROW,
    ["-", "/", ":", ";", "(", ")", "₹", "&", "@", '"'],
    [".", ",", "?", "!", "'"],
  ],
  [
    ["[", "]", "{", "}", "#", "%", "^", "*", "+", "="],
    ["_", "\\", "|", "~", "<", ">", "$", "€", "£", "•"],
    [".", ",", "?", "!", "'"],
  ],
];
const ALTS: Record<string, string> = {
  a: "àáâäæãåā",
  e: "èéêëēėę",
  i: "ìíîïī",
  o: "òóôöœøō",
  u: "ùúûüū",
  c: "çćč",
  n: "ñń",
  s: "ßśš",
  y: "ÿý",
  z: "žźż",
  l: "ł",
  d: "ð",
  ".": "…;:",
  "-": "–—•",
  "?": "¿",
  "!": "¡",
  $: "¢£€¥₹",
  "0": "°",
  "1": "¹½",
  "2": "²",
  "3": "³",
  "'": "‘’`",
  '"': "“”„«»",
  "&": "§¶",
  "%": "‰",
};

const DICT = Array.from(
  new Set(
    (
      "the be to of and a in that have i it for not on with he as you do at this but his by from they we say her she or an will my one all would there their what so up out if about who get which go me when make can like time no just him know take people into year your good some could them see other than then now look only come its over think also back after use two how our work first well way even new want because any these give day most us is are was were been has had did does am hello hi thanks thank please sorry yes okay great love happy morning night evening today tomorrow yesterday where why while should still every little never always again home phone message call send share keyboard typing type write app design best nice awesome beautiful friend family school college student computer internet website software program project business company money india tamil english language world life help need find tell ask feel try leave put mean keep let begin seem talk turn start show hear play run move live believe bring happen provide sit stand lose pay meet include continue set learn change lead understand watch follow stop create speak read allow add spend grow open walk win offer remember consider appear buy wait serve build stay fall cut reach remain"
    ).split(" "),
  ),
);

const AUTOCORRECT_MAP: Record<string, string> = {
  teh: "the",
  adn: "and",
  im: "I'm",
  ive: "I've",
  dont: "don't",
  cant: "can't",
  wont: "won't",
  didnt: "didn't",
  doesnt: "doesn't",
  isnt: "isn't",
  thx: "thanks",
  recieve: "receive",
  definately: "definitely",
  wierd: "weird",
  becuase: "because",
  tommorow: "tomorrow",
  thier: "their",
  freind: "friend",
  wich: "which",
  seperate: "separate",
  i: "I",
};

const EMOJI_CATS: Array<[string, string, string | null]> = [
  ["🕘", "Recent", null],
  [
    "😀",
    "Smileys",
    "😀 😃 😄 😁 😆 😅 😂 🤣 😊 😇 🙂 🙃 😉 😌 😍 🥰 😘 😗 😙 😚 😋 😛 😝 😜 🤪 🤨 🧐 🤓 😎 🥳 😏 😒 😞 😔 😟 😕 🙁 😣 😖 😫 😩 🥺 😢 😭 😤 😠 😡 🤯 😳 🥵 🥶 😱 😨 😰 😥 🤗 🤔 🤭 🤫 😶 😐 😑 😬 🙄 😯 😴 🤤 😷 🤒 🤕",
  ],
  [
    "👍",
    "Gestures",
    "👍 👎 👌 🤞 🤟 🤘 🤙 👈 👉 👆 👇 👋 🤚 🖖 👏 🙌 🤝 🙏 💪 🤳 💅 👀 👅 👄 🧠 🫶 👊 ✊ 🤛 🤜",
  ],
  [
    "❤️",
    "Hearts",
    "❤️ 🧡 💛 💚 💙 💜 🖤 🤍 🤎 💔 💕 💞 💓 💗 💖 💘 💝 💟 😻 💋 💌 💐 🌹 🥀 🌸 🌺 🌷 💍 🎁 🌻 🌼",
  ],
  [
    "🐶",
    "Animals",
    "🐶 🐱 🐭 🐹 🐰 🦊 🐻 🐼 🐨 🐯 🦁 🐮 🐷 🐸 🐵 🙈 🙉 🙊 🐔 🐧 🐦 🦅 🦉 🦇 🐺 🐗 🐴 🦄 🐝 🦋 🐌 🐞 🐢 🐍 🐙 🐬 🐳 🦈 🐘 🦒 🐒",
  ],
  [
    "🍎",
    "Food",
    "🍎 🍊 🍋 🍌 🍉 🍇 🍓 🍒 🍑 🥭 🍍 🥥 🥑 🍆 🥕 🌽 🍕 🍔 🍟 🌭 🥪 🌮 🌯 🍜 🍝 🍣 🍤 🍦 🍩 🍪 🎂 🍰 🍫 🍿 🍵 🥤 🍺 🍷 🥂",
  ],
  [
    "🚗",
    "Travel",
    "🚗 🚕 🚙 🚌 🚓 🚑 🚒 🚚 🚲 🚀 🛸 🚁 🚢 🏠 🏢 🏰 🗼 🗽 🌋 🌅 🌃 🌉 🎡 🌍 🌙 ☀️ ⭐ ☁️ 🌧 ⛄",
  ],
  [
    "💡",
    "Objects",
    "📱 💻 💾 📷 🎥 📺 📡 🔋 🔌 💡 🔦 📚 📝 📌 📎 🔑 🔒 🔓 🔔 🎧 🎮 🎯 🧩 ⚽ 🏀 🏏 🏆 🎵 🎤 💰 💎 🛠 🔥 ✨ ⚡ 🌈 🎉 🎊",
  ],
  [
    "💯",
    "Symbols",
    "💯 ✅ ❌ ⭐ ✨ ⚡ 🔥 🎉 💬 💭 ❓ ❗ ⚠️ ➕ ➖ ➡️ ⬅️ ⬆️ ⬇️ ♻️ ™ © ® ₹ ✔ ✖ ∞ ≈ ≠ ± × ÷ ° • …",
  ],
];

const DEFAULT_SNIPPETS: Record<string, string> = {
  "/gm": "Good morning!",
  "/ty": "Thank you so much!",
  "/omw": "On my way!",
  "/gamura": "GAMURA — build the future.",
};

const WORD_REGEX = /[\p{L}\p{M}'’]+$/u;

function lsGet<T>(key: string, fallback: T): T {
  if (typeof window === "undefined") return fallback;
  try {
    const raw = localStorage.getItem("gk_" + key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function lsSet(key: string, val: unknown): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem("gk_" + key, JSON.stringify(val));
  } catch {
    // ignore storage quota
  }
}

function getReadableOnAccent(hex: string): string {
  const clean = hex.replace("#", "");
  if (clean.length !== 6) return "#ffffff";
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return lum > 0.68 ? "#111827" : "#ffffff";
}

function formatKeyLabel(v: string, lang: LangMode, mode: KeyboardLayoutMode, shift: number): string {
  if (lang === "en" && mode === "abc" && shift > 0) return v.toUpperCase();
  if (/^[ா-்ஂௗ]$/.test(v)) return "◌" + v;
  return v;
}

export default function GamuraKeyboardPage({
  onBackHome,
  onBackStore,
}: GamuraKeyboardPageProps) {
  const [settings, setSettings] = useState<KeyboardSettings>(() => ({
    ...DEFAULT_SETTINGS,
    ...lsGet<Partial<KeyboardSettings>>("settings", {}),
  }));
  const [text, setText] = useState<string>(() => lsGet<string>("draft", ""));
  const [mode, setMode] = useState<KeyboardLayoutMode>("abc");
  const [shift, setShift] = useState<number>(0);
  const [taPage, setTaPage] = useState<0 | 1>(0);
  const [emojiCat, setEmojiCat] = useState<number>(0);
  const [stripMode, setStripMode] = useState<"sug" | "tools">("sug");
  const [sugs, setSugs] = useState<string[]>(["I", "The", "Hello"]);
  const [wpm, setWpm] = useState<string>("—");
  const [isVoiceActive, setIsVoiceActive] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [keyboardVisible, setKeyboardVisible] = useState(true);
  const [kbHeight, setKbHeight] = useState<number>(330);

  const [clips, setClips] = useState<ClipEntry[]>(() => lsGet<ClipEntry[]>("clip", []));
  const [snippets, setSnippets] = useState<Record<string, string>>(
    () => lsGet<Record<string, string>>("snips", DEFAULT_SNIPPETS) || DEFAULT_SNIPPETS,
  );
  const [recentEmojis, setRecentEmojis] = useState<string[]>(() => lsGet<string[]>("recent", []));

  const [activeSheet, setActiveSheet] = useState<ActiveSheet>(null);
  const [importOpen, setImportOpen] = useState(false);
  const [importJsonText, setImportJsonText] = useState("");
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [logoImgStage, setLogoImgStage] = useState(0);
  const [kbPressedId, setKbPressedId] = useState<string | null>(null);
  const [deferredInstallPrompt, setDeferredInstallPrompt] =
    useState<BeforeInstallPromptEvent | null>(null);
  const [isStandalone, setIsStandalone] = useState(false);

  const [isInUniverse, setIsInUniverse] = useState<boolean>(() =>
    getUniverseInstalledApps().some((a) => a.id === "gamura-keyboard"),
  );

  // Keyboards & Gesture refs
  const taRef = useRef<HTMLTextAreaElement | null>(null);
  const kbRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const recRef = useRef<SpeechRecognitionLike | null>(null);

  const histRef = useRef<Array<{ v: string; s: number }>>([{ v: text, s: text.length }]);
  const hiRef = useRef<number>(0);
  const hlockRef = useRef<boolean>(false);
  const lastSnapRef = useRef<number>(0);
  const prevLenRef = useRef<number>(text.length);
  const keyTimesRef = useRef<number[]>([]);
  const lastShiftTapRef = useRef<number>(0);
  const lastSpaceTapRef = useRef<number>(0);
  const toastTimerRef = useRef<number | null>(null);

  const uwRef = useRef<Record<string, number>>(lsGet<Record<string, number>>("uw", {}));
  const bgRef = useRef<Record<string, Record<string, number>>>(
    lsGet<Record<string, Record<string, number>>>("bg", {}),
  );
  const learnTimerRef = useRef<number | null>(null);

  // Sync mutable refs for pointer gesture listeners
  const stateRef = useRef({
    settings,
    mode,
    shift,
    taPage,
    stripMode,
    snippets,
  });
  stateRef.current = { settings, mode, shift, taPage, stripMode, snippets };

  const activeTheme = KEYBOARD_THEMES[settings.theme] || KEYBOARD_THEMES.aurora;
  const activeAccent =
    settings.accent === "auto" ? activeTheme.accent : settings.accent;
  const onAccentColor = getReadableOnAccent(activeAccent);

  const charCount = text.length;
  const wordCount = useMemo(
    () => (text.trim().match(/\S+/g) || []).length,
    [text],
  );

  const showToast = useCallback((msg: string) => {
    setToastMsg(msg);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToastMsg(null), 1800);
  }, []);

  // Persist settings helper
  const updateSettings = useCallback(
    (patch: Partial<KeyboardSettings> | ((prev: KeyboardSettings) => KeyboardSettings)) => {
      setSettings((prev) => {
        const next = typeof patch === "function" ? patch(prev) : { ...prev, ...patch };
        lsSet("settings", next);
        return next;
      });
    },
    [],
  );

  // Document title & Universe Apps sync & PWA install listener
  useEffect(() => {
    const prevTitle = document.title;
    document.title = "GAMURA Keyboard · Aurora Typing Studio";

    const syncUniverse = () => {
      setIsInUniverse(
        getUniverseInstalledApps().some((a) => a.id === "gamura-keyboard"),
      );
    };
    const handleStorage = (e: StorageEvent) => {
      if (!e.key || e.key === UNIVERSE_APPS_KEY) syncUniverse();
    };
    window.addEventListener(UNIVERSE_APPS_EVENT, syncUniverse);
    window.addEventListener("storage", handleStorage);

    const standalone =
      window.matchMedia("(display-mode: standalone)").matches ||
      Boolean((navigator as unknown as { standalone?: boolean }).standalone);
    setIsStandalone(standalone);

    const onBeforeInstall = (e: Event) => {
      e.preventDefault();
      setDeferredInstallPrompt(e as BeforeInstallPromptEvent);
    };
    const onAppInstalled = () => {
      setDeferredInstallPrompt(null);
      setIsStandalone(true);
      showToast("GAMURA Keyboard installed ✓");
    };
    window.addEventListener("beforeinstallprompt", onBeforeInstall);
    window.addEventListener("appinstalled", onAppInstalled);

    if (!lsGet<boolean>("seen", false)) {
      lsSet("seen", true);
      const t = window.setTimeout(() => setActiveSheet("welcome"), 350);
      return () => {
        document.title = prevTitle;
        window.clearTimeout(t);
        window.removeEventListener(UNIVERSE_APPS_EVENT, syncUniverse);
        window.removeEventListener("storage", handleStorage);
        window.removeEventListener("beforeinstallprompt", onBeforeInstall);
        window.removeEventListener("appinstalled", onAppInstalled);
      };
    }

    return () => {
      document.title = prevTitle;
      window.removeEventListener(UNIVERSE_APPS_EVENT, syncUniverse);
      window.removeEventListener("storage", handleStorage);
      window.removeEventListener("beforeinstallprompt", onBeforeInstall);
      window.removeEventListener("appinstalled", onAppInstalled);
    };
  }, [showToast]);

  // Cleanup Speech & SpeechSynthesis on unmount
  useEffect(() => {
    return () => {
      if (recRef.current) {
        try {
          recRef.current.stop();
        } catch {
          // ignore
        }
      }
      if (typeof window !== "undefined" && window.speechSynthesis) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  // Audio feedback
  const initAudio = useCallback(() => {
    if (audioCtxRef.current || !stateRef.current.settings.sound) return;
    try {
      const AC =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext })
          .webkitAudioContext;
      if (AC) audioCtxRef.current = new AC();
    } catch {
      // ignore
    }
  }, []);

  const playTick = useCallback((kind: number) => {
    const ctx = audioCtxRef.current;
    if (!stateRef.current.settings.sound || !ctx) return;
    try {
      if (ctx.state === "suspended") void ctx.resume();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.value = kind === 1 ? 520 : kind === 2 ? 380 : 760;
      gain.gain.setValueAtTime(0.08, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.05);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.06);
    } catch {
      // ignore
    }
  }, []);

  const triggerHapticAndSound = useCallback(
    (kind: KeyPayload["t"]) => {
      const st = stateRef.current.settings;
      if (st.haptic && typeof navigator !== "undefined" && navigator.vibrate) {
        navigator.vibrate(kind === "back" ? 10 : 6);
      }
      playTick(kind === "back" ? 2 : kind === "space" ? 1 : 0);
    },
    [playTick],
  );

  // History / Undo / Redo helpers
  const pushSnapshot = useCallback((val: string, selPos: number) => {
    if (hlockRef.current) return;
    const hist = histRef.current;
    const hi = hiRef.current;
    if (hist[hi] && val === hist[hi].v) return;
    const now = Date.now();
    if (now - lastSnapRef.current < 600 && hi === hist.length - 1 && hi > 0) {
      hist[hi] = { v: val, s: selPos };
    } else {
      const sliced = hist.slice(0, hi + 1);
      sliced.push({ v: val, s: selPos });
      if (sliced.length > 300) sliced.shift();
      histRef.current = sliced;
      hiRef.current = sliced.length - 1;
    }
    lastSnapRef.current = now;
  }, []);

  const persistLearn = useCallback(() => {
    if (learnTimerRef.current) window.clearTimeout(learnTimerRef.current);
    learnTimerRef.current = window.setTimeout(() => {
      lsSet("uw", uwRef.current);
      lsSet("bg", bgRef.current);
    }, 900);
  }, []);

  const learnWord = useCallback(
    (w: string, start: number, currentVal: string) => {
      if (w.length < 2 || /^\d+$/.test(w)) return;
      const lc = w.toLowerCase();
      uwRef.current[lc] = (uwRef.current[lc] || 0) + 1;
      const pm = currentVal.slice(0, start).match(/([\p{L}\p{M}'’]+)\s+$/u);
      if (pm) {
        const p = pm[1].toLowerCase();
        bgRef.current[p] = bgRef.current[p] || {};
        bgRef.current[p][lc] = (bgRef.current[p][lc] || 0) + 1;
      }
      if (Object.keys(uwRef.current).length > 4000) {
        for (const k of Object.keys(uwRef.current)) {
          if (uwRef.current[k] < 2) delete uwRef.current[k];
        }
      }
      persistLearn();
    },
    [persistLearn],
  );

  const getCurrentWord = useCallback((el: HTMLTextAreaElement) => {
    if (el.selectionStart !== el.selectionEnd) {
      return { w: "", start: el.selectionStart };
    }
    const before = el.value.slice(0, el.selectionStart);
    const m = before.match(WORD_REGEX);
    return m ? { w: m[0], start: m.index ?? 0 } : { w: "", start: before.length };
  }, []);

  const computeSuggestions = useCallback(
    (val: string, selStart: number, selEnd: number) => {
      const { settings: st, mode: m } = stateRef.current;
      if (!st.suggest || m === "emoji") {
        setSugs([]);
        return;
      }
      let word = "";
      if (selStart === selEnd) {
        const match = val.slice(0, selStart).match(WORD_REGEX);
        if (match) word = match[0];
      }

      let list: string[] = [];
      if (word) {
        const lc = word.toLowerCase();
        if (st.autocorrect && AUTOCORRECT_MAP[lc] && st.lang === "en") {
          list.push(AUTOCORRECT_MAP[lc]);
        }
        const pool = new Map<string, number>();
        for (const k of Object.keys(uwRef.current)) {
          if (k.startsWith(lc) && k !== lc) pool.set(k, 100 + uwRef.current[k]);
        }
        DICT.forEach((k, idx) => {
          if (k.startsWith(lc) && k !== lc && !pool.has(k)) {
            pool.set(k, 60 - idx * 0.1);
          }
        });
        const ranked = Array.from(pool.entries())
          .sort((a, b) => b[1] - a[1])
          .map((x) => x[0]);
        list = Array.from(new Set([...list, ...ranked]));
        if (!list.length) list = [word];
        if (word[0] !== word[0].toLowerCase() && st.lang === "en") {
          list = list.map((x) => x[0].toUpperCase() + x.slice(1));
        }
      } else {
        const before = val.slice(0, selStart);
        const pm = before.match(/([\p{L}\p{M}'’]+)\s$/u);
        if (pm && bgRef.current[pm[1].toLowerCase()]) {
          list = Object.entries(bgRef.current[pm[1].toLowerCase()])
            .sort((a, b) => b[1] - a[1])
            .map((x) => x[0]);
        }
        if (!list.length) {
          list = before.trim() ? ["and", "the", "to"] : ["I", "The", "Hello"];
        }
        if (st.lang === "ta") {
          const taLearned = Object.keys(uwRef.current).slice(-3);
          if (taLearned.length) list = taLearned;
        }
        if (!before || /([.!?]\s+|\n)$/.test(before)) {
          list = list.map((x) => x[0].toUpperCase() + x.slice(1));
        }
      }
      setSugs(list.slice(0, 3));
    },
    [],
  );

  const handleTextChanged = useCallback(
    (nextVal: string, cursorPos: number) => {
      setText(nextVal);
      lsSet("draft", nextVal);
      if (nextVal.length > prevLenRef.current) {
        keyTimesRef.current.push(Date.now());
      }
      prevLenRef.current = nextVal.length;

      const { settings: st, mode: curMode, shift: curShift } = stateRef.current;
      if (st.autocap && st.lang === "en" && curMode === "abc" && curShift !== 2) {
        const before = nextVal.slice(0, cursorPos);
        const want = !before || /([.!?]\s+|\n)$/.test(before) ? 1 : 0;
        if (want !== curShift) setShift(want);
      }

      computeSuggestions(nextVal, cursorPos, cursorPos);
    },
    [computeSuggestions],
  );

  // Sliding 8s WPM meter
  useEffect(() => {
    const id = window.setInterval(() => {
      const now = Date.now();
      keyTimesRef.current = keyTimesRef.current.filter((t) => now - t < 8000);
      const pts = keyTimesRef.current;
      if (pts.length >= 4) {
        const mins = Math.max(now - pts[0], 2000) / 60000;
        setWpm(String(Math.round(pts.length / 5 / mins)));
      } else {
        setWpm("—");
      }
    }, 700);
    return () => window.clearInterval(id);
  }, []);

  // Controlled textarea sync wrapper
  const commitTextareaUpdate = useCallback(
    (nextVal: string, cursorStart: number, cursorEnd = cursorStart) => {
      const el = taRef.current;
      if (el) {
        el.value = nextVal;
        el.focus({ preventScroll: true });
        try {
          el.setSelectionRange(cursorStart, cursorEnd);
        } catch {
          // ignore
        }
      }
      pushSnapshot(nextVal, cursorStart);
      handleTextChanged(nextVal, cursorStart);
    },
    [handleTextChanged, pushSnapshot],
  );

  const insertAtCursor = useCallback(
    (snippetText: string) => {
      const el = taRef.current;
      if (!el) return;
      el.focus({ preventScroll: true });
      const s = el.selectionStart ?? el.value.length;
      const e = el.selectionEnd ?? el.value.length;
      const next = el.value.slice(0, s) + snippetText + el.value.slice(e);
      const pos = s + snippetText.length;
      commitTextareaUpdate(next, pos);
    },
    [commitTextareaUpdate],
  );

  const checkBoundaryExpansion = useCallback((): boolean => {
    const el = taRef.current;
    if (!el || el.selectionStart !== el.selectionEnd) return false;
    const pos = el.selectionStart;
    const val = el.value;
    const before = val.slice(0, pos);
    const { settings: st, snippets: sn } = stateRef.current;

    const sm = before.match(/\S+$/);
    if (sm && sm.index !== undefined && sn[sm[0]] !== undefined) {
      const expanded = sn[sm[0]];
      const next = val.slice(0, sm.index) + expanded + val.slice(pos);
      const nextPos = sm.index + expanded.length;
      el.value = next;
      el.setSelectionRange(nextPos, nextPos);
      return true;
    }

    const { w, start } = getCurrentWord(el);
    if (!w) return false;
    const lc = w.toLowerCase();
    if (st.autocorrect && AUTOCORRECT_MAP[lc] && st.lang === "en") {
      let rep = AUTOCORRECT_MAP[lc];
      if (
        lc !== "i" &&
        w[0] !== w[0].toLowerCase() &&
        rep !== "I'm" &&
        rep !== "I've"
      ) {
        rep = rep[0].toUpperCase() + rep.slice(1);
      }
      const next = val.slice(0, start) + rep + val.slice(pos);
      const nextPos = start + rep.length;
      el.value = next;
      el.setSelectionRange(nextPos, nextPos);
      learnWord(rep, start, next);
      return true;
    }
    learnWord(w, start, val);
    return false;
  }, [getCurrentWord, learnWord]);

  const typeChar = useCallback(
    (v: string) => {
      const { settings: st, mode: curMode, shift: curShift } = stateRef.current;
      const c = st.lang === "en" && curMode === "abc" && curShift > 0 ? v.toUpperCase() : v;
      if (/^[.,!?;:)\]"]$/.test(c)) {
        checkBoundaryExpansion();
      }
      insertAtCursor(c);
      if (curShift === 1) setShift(0);
    },
    [checkBoundaryExpansion, insertAtCursor],
  );

  const typeSpace = useCallback(() => {
    const el = taRef.current;
    if (!el) return;
    const now = Date.now();
    const { settings: st } = stateRef.current;
    const s = el.selectionStart;
    const e = el.selectionEnd;
    if (
      st.dspace &&
      now - lastSpaceTapRef.current < 450 &&
      s === e &&
      s > 0 &&
      /[\p{L}\p{N}\p{M}] $/u.test(el.value.slice(0, s))
    ) {
      const next = el.value.slice(0, s - 1) + ". " + el.value.slice(s);
      commitTextareaUpdate(next, s + 1);
      lastSpaceTapRef.current = 0;
      return;
    }
    checkBoundaryExpansion();
    insertAtCursor(" ");
    lastSpaceTapRef.current = now;
  }, [checkBoundaryExpansion, commitTextareaUpdate, insertAtCursor]);

  const typeEnter = useCallback(() => {
    checkBoundaryExpansion();
    insertAtCursor("\n");
  }, [checkBoundaryExpansion, insertAtCursor]);

  const doBackspace = useCallback(() => {
    const el = taRef.current;
    if (!el) return;
    el.focus({ preventScroll: true });
    let s = el.selectionStart;
    const e = el.selectionEnd;
    if (s === e) {
      if (!s) return;
      const code = el.value.charCodeAt(s - 1);
      s -= code >= 0xdc00 && code <= 0xdfff && s > 1 ? 2 : 1;
    }
    const next = el.value.slice(0, s) + el.value.slice(e);
    commitTextareaUpdate(next, s);
  }, [commitTextareaUpdate]);

  const deleteWord = useCallback(() => {
    const el = taRef.current;
    if (!el) return;
    el.focus({ preventScroll: true });
    let s = el.selectionStart;
    const e = el.selectionEnd;
    if (s === e) {
      const m = el.value.slice(0, s).match(/(\s*\S+|\s+)$/);
      if (!m) return;
      s -= m[0].length;
    }
    const next = el.value.slice(0, s) + el.value.slice(e);
    commitTextareaUpdate(next, s);
  }, [commitTextareaUpdate]);

  const applySuggestion = useCallback(
    (candidate: string) => {
      const el = taRef.current;
      if (!el) return;
      el.focus({ preventScroll: true });
      const { w, start } = getCurrentWord(el);
      let finalWord = candidate;
      if (w && w[0] !== w[0].toLowerCase() && stateRef.current.settings.lang === "en") {
        finalWord = finalWord[0].toUpperCase() + finalWord.slice(1);
      }
      if (w) {
        const sEnd = el.selectionStart;
        const next = el.value.slice(0, start) + finalWord + " " + el.value.slice(sEnd);
        commitTextareaUpdate(next, start + finalWord.length + 1);
      } else {
        insertAtCursor(candidate + " ");
      }
      learnWord(finalWord, start, el.value);
    },
    [commitTextareaUpdate, getCurrentWord, insertAtCursor, learnWord],
  );

  // Undo / Redo
  const handleUndo = useCallback(() => {
    if (hiRef.current > 0) {
      hiRef.current -= 1;
      const h = histRef.current[hiRef.current];
      hlockRef.current = true;
      if (taRef.current) {
        taRef.current.value = h.v;
        taRef.current.setSelectionRange(h.s, h.s);
      }
      handleTextChanged(h.v, h.s);
      hlockRef.current = false;
    } else {
      showToast("Nothing to undo");
    }
  }, [handleTextChanged, showToast]);

  const handleRedo = useCallback(() => {
    if (hiRef.current < histRef.current.length - 1) {
      hiRef.current += 1;
      const h = histRef.current[hiRef.current];
      hlockRef.current = true;
      if (taRef.current) {
        taRef.current.value = h.v;
        taRef.current.setSelectionRange(h.s, h.s);
      }
      handleTextChanged(h.v, h.s);
      hlockRef.current = false;
    } else {
      showToast("Nothing to redo");
    }
  }, [handleTextChanged, showToast]);

  // Clipboard helpers
  const addClipboardEntry = useCallback((raw: string) => {
    const cleaned = (raw || "").trim();
    if (!cleaned) return;
    setClips((prev) => {
      const old = prev.find((x) => x.t === cleaned);
      const filtered = prev.filter((x) => x.t !== cleaned);
      const next = [{ t: cleaned, pin: old ? old.pin : false }, ...filtered];
      const pinned = next.filter((x) => x.pin);
      const rest = next.filter((x) => !x.pin).slice(0, 40);
      const merged = [...pinned, ...rest];
      lsSet("clip", merged);
      return merged;
    });
  }, []);

  const copyToClipboard = useCallback(async (val: string) => {
    try {
      await navigator.clipboard.writeText(val);
      return true;
    } catch {
      const el = taRef.current;
      const s = el?.selectionStart ?? 0;
      const e = el?.selectionEnd ?? 0;
      const tmp = document.createElement("textarea");
      tmp.value = val;
      tmp.style.position = "fixed";
      tmp.style.opacity = "0";
      document.body.appendChild(tmp);
      tmp.select();
      try {
        document.execCommand("copy");
      } catch {
        // ignore
      }
      tmp.remove();
      if (el) {
        el.focus({ preventScroll: true });
        el.setSelectionRange(s, e);
      }
      return true;
    }
  }, []);

  // Voice typing
  const toggleVoiceTyping = useCallback(() => {
    const w = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionLike;
      webkitSpeechRecognition?: new () => SpeechRecognitionLike;
    };
    const SR = w.SpeechRecognition || w.webkitSpeechRecognition;
    if (!SR) {
      showToast("Voice typing not supported on this browser");
      return;
    }
    if (recRef.current) {
      recRef.current.stop();
      return;
    }
    const rec = new SR();
    rec.lang = stateRef.current.settings.lang === "ta" ? "ta-IN" : "en-IN";
    rec.continuous = true;
    rec.interimResults = false;
    rec.onresult = (ev) => {
      for (let i = ev.resultIndex; i < ev.results.length; i++) {
        if (ev.results[i]?.isFinal) {
          insertAtCursor(ev.results[i][0].transcript.trim() + " ");
        }
      }
    };
    rec.onerror = (ev) => showToast(`Voice: ${ev.error}`);
    rec.onend = () => {
      recRef.current = null;
      setIsVoiceActive(false);
    };
    try {
      rec.start();
      recRef.current = rec;
      setIsVoiceActive(true);
      showToast("Listening…");
    } catch {
      recRef.current = null;
      setIsVoiceActive(false);
    }
  }, [insertAtCursor, showToast]);

  // Language & Shift actions
  const cycleLanguage = useCallback(() => {
    const nextLang: LangMode = stateRef.current.settings.lang === "en" ? "ta" : "en";
    updateSettings({ lang: nextLang });
    setMode("abc");
    setTaPage(0);
    setShift(0);
    showToast(nextLang === "en" ? "English" : "தமிழ்");
  }, [showToast, updateSettings]);

  const handleShiftTap = useCallback(() => {
    const now = Date.now();
    setShift((prev) => {
      if (prev === 2) return 0;
      if (prev === 1 && now - lastShiftTapRef.current < 350) return 2;
      return prev ? 0 : 1;
    });
    lastShiftTapRef.current = now;
  }, []);

  const handleToolbarQuickAction = useCallback(
    (toolId: string) => {
      const themeKeys = Object.keys(KEYBOARD_THEMES);
      switch (toolId) {
        case "clip":
          setActiveSheet("clip");
          break;
        case "snip":
          setActiveSheet("snip");
          break;
        case "mic":
          toggleVoiceTyping();
          break;
        case "undo":
          handleUndo();
          break;
        case "redo":
          handleRedo();
          break;
        case "set":
          setActiveSheet("settings");
          break;
        case "theme": {
          const curIdx = themeKeys.indexOf(stateRef.current.settings.theme);
          const nextTheme = themeKeys[(curIdx + 1) % themeKeys.length];
          updateSettings({ theme: nextTheme });
          showToast(KEYBOARD_THEMES[nextTheme].name);
          break;
        }
        case "hand": {
          const order: HandMode[] = ["off", "left", "right"];
          const curIdx = order.indexOf(stateRef.current.settings.hand);
          const nextHand = order[(curIdx + 1) % 3];
          updateSettings({ hand: nextHand });
          showToast(`One-handed: ${nextHand}`);
          break;
        }
      }
    },
    [handleRedo, handleUndo, showToast, toggleVoiceTyping, updateSettings],
  );

  // Keyboard action executor (for pointer engine)
  const runKeyPayload = useCallback(
    (payload: KeyPayload) => {
      switch (payload.t) {
        case "shift":
          handleShiftTap();
          break;
        case "page":
          setTaPage((p) => (p === 0 ? 1 : 0));
          break;
        case "mode":
          if (payload.v) setMode(payload.v as KeyboardLayoutMode);
          break;
        case "lang":
          cycleLanguage();
          break;
        case "emoji":
          setMode("emoji");
          break;
        case "ecat":
          if (typeof payload.idx === "number") setEmojiCat(payload.idx);
          break;
        case "enter":
          typeEnter();
          break;
        case "sug":
          if (payload.v) applySuggestion(payload.v);
          break;
        case "strip":
          setStripMode((s) => (s === "sug" ? "tools" : "sug"));
          break;
        case "tool":
          if (payload.v) handleToolbarQuickAction(payload.v);
          break;
      }
    },
    [applySuggestion, cycleLanguage, handleShiftTap, handleToolbarQuickAction, typeEnter],
  );

  // Canvas & ResizeObserver + Glow Trail + Direct Pointer Engine on #kb
  const runKeyPayloadRef = useRef(runKeyPayload);
  runKeyPayloadRef.current = runKeyPayload;
  const typeCharRef = useRef(typeChar);
  typeCharRef.current = typeChar;
  const typeSpaceRef = useRef(typeSpace);
  typeSpaceRef.current = typeSpace;
  const doBackRef = useRef(doBackspace);
  doBackRef.current = doBackspace;
  const delWordRef = useRef(deleteWord);
  delWordRef.current = deleteWord;
  const playTickRef = useRef(playTick);
  playTickRef.current = playTick;
  const fbRef = useRef(triggerHapticAndSound);
  fbRef.current = triggerHapticAndSound;
  const initAudioRef = useRef(initAudio);
  initAudioRef.current = initAudio;

  useEffect(() => {
    if (!keyboardVisible) {
      setKbHeight(72);
      return;
    }
    const kb = kbRef.current;
    const cv = canvasRef.current;
    if (!kb || !cv) return;
    const ctx = cv.getContext("2d");

    const sizeCanvas = () => {
      const rect = kb.getBoundingClientRect();
      const dpr = window.devicePixelRatio || 1;
      cv.width = rect.width * dpr;
      cv.height = rect.height * dpr;
      cv.style.width = `${rect.width}px`;
      cv.style.height = `${rect.height}px`;
      if (ctx) ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const ro = new ResizeObserver(() => {
      setKbHeight(kb.offsetHeight + 16);
      sizeCanvas();
    });
    ro.observe(kb);
    window.addEventListener("resize", sizeCanvas);
    sizeCanvas();

    let pts: Array<{ x: number; y: number; t: number }> = [];
    let rafId = 0;

    const drawTrail = () => {
      if (!ctx) return;
      const now = performance.now();
      ctx.clearRect(0, 0, cv.width, cv.height);
      pts = pts.filter((p) => now - p.t < 450);
      const st = stateRef.current.settings;
      const themeDef = KEYBOARD_THEMES[st.theme] || KEYBOARD_THEMES.aurora;
      const acc = st.accent === "auto" ? themeDef.accent : st.accent;
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      ctx.strokeStyle = acc;
      ctx.shadowColor = acc;
      ctx.shadowBlur = 14;
      for (let i = 1; i < pts.length; i++) {
        const alpha = 1 - (now - pts[i].t) / 450;
        ctx.globalAlpha = Math.max(0, alpha);
        ctx.lineWidth = 2 + alpha * 8;
        ctx.beginPath();
        ctx.moveTo(pts[i - 1].x, pts[i - 1].y);
        ctx.lineTo(pts[i].x, pts[i].y);
        ctx.stroke();
      }
      if (pts.length) {
        rafId = requestAnimationFrame(drawTrail);
      } else {
        rafId = 0;
        ctx.clearRect(0, 0, cv.width, cv.height);
      }
    };

    const addTrailPt = (clientX: number, clientY: number) => {
      if (!stateRef.current.settings.trail) return;
      const rect = kb.getBoundingClientRect();
      pts.push({
        x: clientX - rect.left,
        y: clientY - rect.top,
        t: performance.now(),
      });
      if (!rafId) rafId = requestAnimationFrame(drawTrail);
    };

    const hidePopups = () => {
      kb.querySelectorAll(".gk-pop,.gk-alts").forEach((el) => el.remove());
    };

    const showKeyPop = (el: HTMLElement) => {
      if (!stateRef.current.settings.popup) return;
      const kr = kb.getBoundingClientRect();
      const r = el.getBoundingClientRect();
      const pop = document.createElement("div");
      pop.className = "gk-pop";
      pop.textContent = el.textContent || "";
      pop.style.left = `${Math.max(34, Math.min(kr.width - 34, r.left + r.width / 2 - kr.left))}px`;
      pop.style.bottom = `${kr.bottom - r.top + 6}px`;
      kb.appendChild(pop);
    };

    const showAltStrip = (el: HTMLElement, baseChar: string, alts: string[]) => {
      hidePopups();
      const kr = kb.getBoundingClientRect();
      const r = el.getBoundingClientRect();
      const { settings: st, mode: m, shift: sh } = stateRef.current;
      const list = [baseChar, ...alts].map((x) =>
        st.lang === "en" && m === "abc" && sh > 0 ? x.toUpperCase() : x,
      );
      const box = document.createElement("div");
      box.className = "gk-alts";
      list.forEach((ch, idx) => {
        const item = document.createElement("div");
        item.className = "gk-alt" + (idx === 0 ? " h" : "");
        item.textContent = ch;
        box.appendChild(item);
      });
      const widthEstimate = list.length * 42 + 14;
      let left = r.left + r.width / 2 - kr.left - widthEstimate / 2;
      left = Math.max(4, Math.min(kr.width - widthEstimate - 4, left));
      box.style.left = `${left}px`;
      box.style.bottom = `${kr.bottom - r.top + 8}px`;
      kb.appendChild(box);
    };

    const altAtPoint = (e: PointerEvent) => {
      const target = document.elementFromPoint(e.clientX, e.clientY);
      return target && target.classList.contains("gk-alt")
        ? (target as HTMLElement)
        : null;
    };

    let activePress: {
      el: HTMLElement;
      payload: KeyPayload;
      id: number;
      startX: number;
      gestureMode: null | "alt" | "cur" | "word";
      done: boolean;
      baseSel: number;
      steps: number;
      lpTimer?: number;
      repTimer?: number;
    } | null = null;

    const onContext = (e: Event) => e.preventDefault();
    kb.addEventListener("contextmenu", onContext);

    const onPointerDown = (e: PointerEvent) => {
      const target = e.target as HTMLElement | null;
      const el = target?.closest("[data-gk-key]") as HTMLElement | null;
      if (!el) return;
      const rawJson = el.dataset.gkKey;
      if (!rawJson) return;
      let payload: KeyPayload;
      try {
        payload = JSON.parse(rawJson) as KeyPayload;
      } catch {
        return;
      }

      e.preventDefault();
      initAudioRef.current();
      addTrailPt(e.clientX, e.clientY);

      const pressId = el.dataset.keyId || null;
      setKbPressedId(pressId);
      fbRef.current(payload.t);

      const ta = taRef.current;
      activePress = {
        el,
        payload,
        id: e.pointerId,
        startX: e.clientX,
        gestureMode: null,
        done: false,
        baseSel: ta?.selectionStart ?? 0,
        steps: 0,
      };

      if (payload.t === "ch" && payload.v) {
        showKeyPop(el);
        if (payload.alts && payload.alts.length > 0) {
          const ch = payload.v;
          const altsList = payload.alts;
          activePress.lpTimer = window.setTimeout(() => {
            if (!activePress) return;
            activePress.gestureMode = "alt";
            showAltStrip(el, ch, altsList);
            if (stateRef.current.settings.haptic && navigator.vibrate) {
              navigator.vibrate(12);
            }
          }, 360);
        } else {
          typeCharRef.current(payload.v);
          activePress.done = true;
        }
      } else if (payload.t === "back") {
        doBackRef.current();
        activePress.done = true;
        activePress.repTimer = window.setTimeout(() => {
          activePress &&
            (activePress.repTimer = window.setInterval(() => {
              doBackRef.current();
            }, 55));
        }, 380);
      } else if (payload.t === "space") {
        // Space acts on release or scrubs cursor on horizontal move
      } else {
        runKeyPayloadRef.current(payload);
        activePress.done = true;
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      if (!activePress || e.pointerId !== activePress.id) return;
      addTrailPt(e.clientX, e.clientY);
      const dx = e.clientX - activePress.startX;

      if (
        activePress.payload.t === "space" &&
        (activePress.gestureMode === "cur" || Math.abs(dx) > 14)
      ) {
        activePress.gestureMode = "cur";
        const steps = Math.trunc(dx / 10);
        if (steps !== activePress.steps && taRef.current) {
          const len = taRef.current.value.length;
          const nextPos = Math.max(0, Math.min(len, activePress.baseSel + steps));
          taRef.current.focus({ preventScroll: true });
          taRef.current.setSelectionRange(nextPos, nextPos);
          activePress.steps = steps;
          playTickRef.current(0);
        }
      }

      if (
        activePress.payload.t === "back" &&
        dx < -45 &&
        activePress.gestureMode !== "word"
      ) {
        activePress.gestureMode = "word";
        if (activePress.repTimer) {
          window.clearTimeout(activePress.repTimer);
          window.clearInterval(activePress.repTimer);
        }
        delWordRef.current();
        activePress.repTimer = window.setInterval(() => {
          delWordRef.current();
        }, 150);
      }

      if (activePress.gestureMode === "alt") {
        const hovered = altAtPoint(e);
        if (hovered && hovered.parentNode) {
          hovered.parentNode.querySelectorAll(".gk-alt").forEach((node) => {
            node.classList.toggle("h", node === hovered);
          });
        }
      }
    };

    const onPointerEnd = (e: PointerEvent) => {
      if (!activePress || e.pointerId !== activePress.id) return;
      const press = activePress;
      activePress = null;
      if (press.lpTimer) window.clearTimeout(press.lpTimer);
      if (press.repTimer) {
        window.clearTimeout(press.repTimer);
        window.clearInterval(press.repTimer);
      }
      setKbPressedId(null);

      const isUp = e.type === "pointerup";
      if (press.payload.t === "space" && press.gestureMode !== "cur" && isUp) {
        typeSpaceRef.current();
      } else if (press.payload.t === "ch" && !press.done && isUp && press.payload.v) {
        if (press.gestureMode === "alt") {
          const picked = altAtPoint(e);
          const charOut = picked
            ? stateRef.current.settings.lang === "en" &&
              stateRef.current.mode === "abc" &&
              stateRef.current.shift > 0
              ? (picked.textContent || press.payload.v).toLowerCase()
              : picked.textContent || press.payload.v
            : press.payload.v;
          typeCharRef.current(charOut);
        } else {
          typeCharRef.current(press.payload.v);
        }
      }
      hidePopups();
    };

    kb.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("pointermove", onPointerMove);
    window.addEventListener("pointerup", onPointerEnd);
    window.addEventListener("pointercancel", onPointerEnd);

    return () => {
      ro.disconnect();
      if (rafId) cancelAnimationFrame(rafId);
      window.removeEventListener("resize", sizeCanvas);
      kb.removeEventListener("contextmenu", onContext);
      kb.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerup", onPointerEnd);
      window.removeEventListener("pointercancel", onPointerEnd);
    };
  }, [keyboardVisible]);

  const handleToggleUniverse = () => {
    const storeItem = BUILTIN_STORE_APPS.find((a) => a.id === "gamura-keyboard");
    if (!storeItem) return;
    if (isInUniverse) {
      removeAppFromUniverse("gamura-keyboard");
      setIsInUniverse(false);
      showToast("Removed from Universe Apps");
    } else {
      addAppToUniverse(storeItem);
      setIsInUniverse(true);
      showToast("Added to Universe Apps ✓");
    }
  };

  const handleInstallClick = async () => {
    if (deferredInstallPrompt) {
      await deferredInstallPrompt.prompt();
      try {
        await deferredInstallPrompt.userChoice;
      } catch {
        // ignore
      }
      setDeferredInstallPrompt(null);
    } else {
      setActiveSheet("install");
    }
  };

  const handleCopyAction = async () => {
    const el = taRef.current;
    const sel =
      el && el.selectionStart !== el.selectionEnd
        ? text.slice(el.selectionStart, el.selectionEnd)
        : "";
    const out = sel || text;
    if (!out) {
      showToast("Nothing to copy");
      return;
    }
    await copyToClipboard(out);
    addClipboardEntry(out);
    showToast(sel ? "Selection copied ✓" : "All text copied ✓");
  };

  const handleShareAction = async () => {
    if (!text) {
      showToast("Nothing to share");
      return;
    }
    if (navigator.share) {
      try {
        await navigator.share({ text });
        return;
      } catch {
        // fallback to clipboard
      }
    }
    await copyToClipboard(text);
    showToast("Sharing unavailable — copied ✓");
  };

  const handleSelectAll = () => {
    const el = taRef.current;
    if (!el) return;
    el.focus({ preventScroll: true });
    el.select();
  };

  const handleSpeakAction = () => {
    if (!window.speechSynthesis) {
      showToast("Speech not available on this browser");
      return;
    }
    if (isSpeaking) {
      window.speechSynthesis.cancel();
      setIsSpeaking(false);
      return;
    }
    if (!text.trim()) {
      showToast("Nothing to read");
      return;
    }
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = settings.lang === "ta" ? "ta-IN" : "en-IN";
    u.onend = () => setIsSpeaking(false);
    u.onerror = () => setIsSpeaking(false);
    setIsSpeaking(true);
    window.speechSynthesis.speak(u);
  };

  const handleClearAction = () => {
    if (!text) return;
    commitTextareaUpdate("", 0);
    showToast("Cleared — tap Undo to restore");
  };

  const cssVars = {
    "--gk-bg": activeTheme.bg,
    "--gk-b1": activeTheme.b1,
    "--gk-b2": activeTheme.b2,
    "--gk-b3": activeTheme.b3,
    "--gk-key": activeTheme.key,
    "--gk-key2": activeTheme.key2,
    "--gk-text": activeTheme.text,
    "--gk-sub": activeTheme.sub,
    "--gk-panel": activeTheme.panel,
    "--gk-pop": activeTheme.pop,
    "--gk-line": activeTheme.line,
    "--gk-accent": activeAccent,
    "--gk-onacc": onAccentColor,
    "--gk-kh": `${settings.kh}px`,
    "--gk-fs": settings.fs / 100,
    "--gk-kr": `${settings.radius}px`,
    "--gk-blur": `${settings.blur}px`,
  } as React.CSSProperties;

  const isSym = mode === "sym0" || mode === "sym1";
  const symIdx = mode === "sym1" ? 1 : 0;
  const activeRows = isSym
    ? SYM_ROWS[symIdx]
    : settings.lang === "en"
      ? EN_ROWS
      : TA_ROWS[taPage];

  const isIos =
    typeof navigator !== "undefined" &&
    /iphone|ipad|ipod/i.test(navigator.userAgent);

  const logoSrc =
    logoImgStage === 0
      ? GAMURA_KEYBOARD_LOGO_URL
      : logoImgStage === 1
        ? GAMURA_KEYBOARD_LOGO_FALLBACK
        : null;

  return (
    <div
      style={{
        ...cssVars,
        backgroundColor: "var(--gk-bg)",
        color: "var(--gk-text)",
        fontFamily:
          '-apple-system, BlinkMacSystemFont, "SF Pro Display", "Noto Sans Tamil", "Plus Jakarta Sans", system-ui, sans-serif',
      }}
      data-light={activeTheme.light ? "1" : undefined}
      data-hand={settings.hand}
      data-ks={settings.ks}
      className="gk-root relative min-h-screen w-full overflow-x-hidden transition-colors duration-300 select-text"
    >
      {/* Scoped Keyboard CSS matching Aurora Glass physics */}
      <style>{`
        .gk-aurora { position: fixed; inset: 0; overflow: hidden; z-index: 0; pointer-events: none; }
        .gk-aurora i { position: absolute; width: 68vmax; height: 68vmax; border-radius: 50%; filter: blur(92px); opacity: .42; mix-blend-mode: screen; animation: gkFloat 24s ease-in-out infinite alternate; transition: background .6s; }
        .gk-aurora i:nth-child(1) { background: var(--gk-b1); left: -24vmax; top: -24vmax; }
        .gk-aurora i:nth-child(2) { background: var(--gk-b2); right: -28vmax; top: 8vmax; animation-delay: -8s; }
        .gk-aurora i:nth-child(3) { background: var(--gk-b3); left: 6vmax; bottom: -32vmax; animation-delay: -15s; }
        .gk-root[data-light] .gk-aurora i { mix-blend-mode: normal; opacity: .48; }
        @keyframes gkFloat { to { transform: translate3d(8vmax, 5vmax, 0) scale(1.16); } }

        .gk-glass-card {
          background: var(--gk-panel);
          backdrop-filter: blur(var(--gk-blur)) saturate(170%);
          -webkit-backdrop-filter: blur(var(--gk-blur)) saturate(170%);
          border: 1px solid var(--gk-line);
        }
        .gk-hbtn {
          background: var(--gk-key);
          backdrop-filter: blur(var(--gk-blur));
          -webkit-backdrop-filter: blur(var(--gk-blur));
          border: 1px solid var(--gk-line);
          color: var(--gk-text);
        }
        .gk-hbtn:hover { background: var(--gk-panel); }

        #gk-kbwrap {
          position: fixed;
          left: 0;
          right: 0;
          bottom: 0;
          z-index: 30;
          display: flex;
          justify-content: center;
          pointer-events: none;
        }
        .gk-root[data-hand="left"] #gk-kbwrap { justify-content: flex-start; }
        .gk-root[data-hand="right"] #gk-kbwrap { justify-content: flex-end; }

        #gk-kb {
          pointer-events: auto;
          position: relative;
          width: 100%;
          max-width: 760px;
          padding: 8px 8px calc(env(safe-area-inset-bottom, 0px) + 10px);
          background: var(--gk-panel);
          backdrop-filter: blur(var(--gk-blur)) saturate(180%);
          -webkit-backdrop-filter: blur(var(--gk-blur)) saturate(180%);
          border-top: 1px solid var(--gk-line);
          border-left: 1px solid var(--gk-line);
          border-right: 1px solid var(--gk-line);
          border-radius: 24px 24px 0 0;
          touch-action: none;
          user-select: none;
          -webkit-user-select: none;
          -webkit-touch-callout: none;
          transition: width .28s ease;
          box-shadow: 0 -18px 50px -20px rgba(0,0,0,0.45);
        }
        .gk-root[data-hand="left"] #gk-kb,
        .gk-root[data-hand="right"] #gk-kb { width: 84%; }

        .gk-row { display: flex; gap: 6px; margin-bottom: 7px; height: var(--gk-kh); }
        .gk-row.num { height: calc(var(--gk-kh) * 0.72); }
        .gk-k {
          flex: 1;
          min-width: 0;
          display: flex;
          align-items: center;
          justify-content: center;
          border-radius: var(--gk-kr);
          background: var(--gk-key);
          color: var(--gk-text);
          font-size: calc(20px * var(--gk-fs));
          font-weight: 500;
          box-shadow: 0 1px 0 rgba(0,0,0,.28);
          transition: transform .08s, background .1s;
          position: relative;
          cursor: pointer;
        }
        .gk-row.num .gk-k { font-size: calc(15px * var(--gk-fs)); color: var(--gk-sub); }
        .gk-k.sp { background: var(--gk-key2); font-size: calc(14px * var(--gk-fs)); }
        .gk-k.wide { flex: 1.45; }
        .gk-k.space { flex: 5; }
        .gk-k.enter { background: var(--gk-accent); color: var(--gk-onacc); }
        .gk-k.caps { background: var(--gk-accent); color: var(--gk-onacc); }
        .gk-k.on {
          background: var(--gk-accent) !important;
          color: var(--gk-onacc) !important;
          transform: scale(.93);
          box-shadow: 0 0 18px -2px var(--gk-accent);
        }
        .gk-k.spacer { background: none; box-shadow: none; flex: .5; pointer-events: none; }

        .gk-root[data-ks="flat"] .gk-k { background: var(--gk-key2); box-shadow: none; border: 1px solid var(--gk-line); }
        .gk-root[data-ks="neon"] .gk-k,
        .gk-root[data-ks="neon"] .gk-k.sp {
          background: transparent;
          box-shadow: inset 0 0 0 1.5px var(--gk-accent), 0 0 12px -5px var(--gk-accent);
        }
        .gk-root[data-ks="neon"] .gk-k.on { background: var(--gk-accent) !important; }

        .gk-pop {
          position: absolute;
          z-index: 40;
          transform: translateX(-50%);
          background: var(--gk-accent);
          color: var(--gk-onacc);
          border-radius: 16px;
          min-width: 54px;
          height: 64px;
          display: grid;
          place-items: center;
          font-size: 32px;
          font-weight: 600;
          box-shadow: 0 10px 28px -8px rgba(0,0,0,.6);
          pointer-events: none;
          padding: 0 10px;
        }
        .gk-alts {
          position: absolute;
          z-index: 41;
          display: flex;
          gap: 4px;
          padding: 6px;
          background: var(--gk-pop);
          border: 1px solid var(--gk-line);
          border-radius: 16px;
          box-shadow: 0 12px 30px -8px rgba(0,0,0,.6);
          pointer-events: auto;
        }
        .gk-alt {
          min-width: 38px;
          height: 46px;
          display: grid;
          place-items: center;
          border-radius: 10px;
          font-size: 22px;
          color: var(--gk-text);
        }
        .gk-alt.h { background: var(--gk-accent); color: var(--gk-onacc); }

        .gk-egrid {
          height: calc(var(--gk-kh) * 3 + 14px);
          overflow-y: auto;
          overflow-x: hidden;
          touch-action: pan-y;
          display: grid;
          grid-template-columns: repeat(8, 1fr);
          align-content: start;
          gap: 2px;
          margin-bottom: 8px;
        }
        .gk-ec { height: 42px; display: grid; place-items: center; font-size: 26px; border-radius: 10px; cursor: pointer; }
        .gk-ec:hover, .gk-ec:active { background: var(--gk-key); }
      `}</style>

      {/* Ambient 3-Orb Aurora Background */}
      <div className="gk-aurora" aria-hidden="true">
        <i />
        <i />
        <i />
      </div>

      {/* Main Workspace */}
      <div
        style={{ paddingBottom: keyboardVisible ? `${kbHeight + 24}px` : "48px" }}
        className="relative z-10 max-w-4xl mx-auto px-4 pt-3.5 sm:pt-5"
      >
        {/* Top Navigation Header */}
        <header className="flex flex-wrap items-center justify-between gap-2.5 mb-4">
          <div className="flex items-center gap-2 min-w-0">
            <button
              type="button"
              onClick={onBackStore}
              className="gk-hbtn min-h-[40px] px-3 rounded-full text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer shrink-0 whitespace-nowrap"
            >
              <ArrowLeft size={14} />
              <span>Store</span>
            </button>
            <button
              type="button"
              onClick={onBackHome}
              className="gk-hbtn min-h-[40px] px-3 rounded-full text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer shrink-0 whitespace-nowrap"
            >
              <Home size={14} />
              <span className="hidden sm:inline">Home</span>
            </button>

            <div className="flex items-center gap-2.5 ml-1 min-w-0">
              {logoSrc ? (
                <img
                  src={logoSrc}
                  alt="GAMURA Keyboard"
                  onError={() => setLogoImgStage((s) => s + 1)}
                  className="w-10 h-10 rounded-[12px] object-cover shadow-md shrink-0 border border-white/15"
                />
              ) : (
                <div
                  style={{
                    background:
                      "linear-gradient(135deg, var(--gk-b1), var(--gk-b2))",
                  }}
                  className="w-10 h-10 rounded-[12px] grid place-items-center font-extrabold text-xl text-white shadow-md shrink-0"
                >
                  G
                </div>
              )}
              <div className="min-w-0 leading-tight">
                <h1 className="text-base sm:text-lg font-extrabold tracking-[0.1em] truncate">
                  GAMURA KEYBOARD
                </h1>
                <p
                  style={{ color: "var(--gk-sub)" }}
                  className="text-[11px] font-medium tracking-wider truncate"
                >
                  EN · தமிழ் Studio
                </p>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleToggleUniverse}
              className="gk-hbtn min-h-[40px] px-3 rounded-full text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
            >
              {isInUniverse ? (
                <>
                  <Check size={14} style={{ color: "var(--gk-accent)" }} />
                  <span>In Universe</span>
                </>
              ) : (
                <>
                  <Plus size={14} />
                  <span>Add App</span>
                </>
              )}
            </button>

            {!isStandalone && (
              <button
                type="button"
                onClick={handleInstallClick}
                className="gk-hbtn min-h-[40px] px-3 rounded-full text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
              >
                <Download size={14} />
                <span className="hidden sm:inline">Install</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => setKeyboardVisible((v) => !v)}
              title={keyboardVisible ? "Collapse virtual keyboard" : "Show virtual keyboard"}
              className="gk-hbtn min-h-[40px] px-3 rounded-full text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
            >
              <KeyboardIcon size={14} />
              {keyboardVisible ? <ChevronDown size={13} /> : <ChevronUp size={13} />}
            </button>

            <button
              type="button"
              onClick={() => setActiveSheet("settings")}
              aria-label="Keyboard Settings"
              className="gk-hbtn w-10 h-10 rounded-full grid place-items-center transition-colors cursor-pointer shrink-0"
            >
              <SlidersHorizontal size={16} />
            </button>
          </div>
        </header>

        {/* Glass Editor Card */}
        <section className="gk-glass-card rounded-[26px] p-4 sm:p-5 shadow-2xl">
          <textarea
            ref={taRef}
            value={text}
            onChange={(e) => {
              const val = e.target.value;
              const pos = e.target.selectionStart ?? val.length;
              pushSnapshot(val, pos);
              handleTextChanged(val, pos);
            }}
            onSelect={(e) => {
              const target = e.currentTarget;
              computeSuggestions(
                target.value,
                target.selectionStart,
                target.selectionEnd,
              );
            }}
            autoComplete="off"
            autoCapitalize="off"
            autoCorrect="off"
            spellCheck={false}
            placeholder="Tap here and start typing with GAMURA Keyboard…"
            style={{ caretColor: "var(--gk-accent)", color: "var(--gk-text)" }}
            className="w-full min-h-[24vh] max-h-[40vh] resize-y bg-transparent border-0 outline-none text-lg sm:text-[19px] leading-relaxed px-1 py-1.5 placeholder:opacity-50"
          />

          {/* Clean Unboxed Stats Line */}
          <div
            style={{ color: "var(--gk-sub)" }}
            className="flex flex-wrap items-center justify-between gap-2 text-xs font-medium py-2.5 px-1 border-t border-white/10"
          >
            <div className="flex items-center gap-2 tabular-nums">
              <span>
                <strong style={{ color: "var(--gk-text)" }}>{charCount}</strong> chars
              </span>
              <span aria-hidden="true">·</span>
              <span>
                <strong style={{ color: "var(--gk-text)" }}>{wordCount}</strong> words
              </span>
              <span aria-hidden="true">·</span>
              <span>
                <strong style={{ color: "var(--gk-text)" }}>{wpm}</strong> WPM
              </span>
            </div>
            <div className="flex items-center gap-2">
              <span>{activeTheme.name} theme</span>
              <span aria-hidden="true">·</span>
              <span>{settings.lang === "en" ? "English" : "தமிழ்"}</span>
            </div>
          </div>

          {/* Action Toolbar */}
          <div
            style={{ borderColor: "var(--gk-line)" }}
            className="grid grid-cols-4 sm:grid-cols-7 gap-1.5 border-t pt-2.5"
          >
            <button
              type="button"
              onClick={() => void handleCopyAction()}
              className="flex flex-col items-center justify-center gap-1 py-2 px-1 rounded-xl hover:bg-white/10 transition-colors cursor-pointer text-[11px] font-medium whitespace-nowrap"
              style={{ color: "var(--gk-sub)" }}
            >
              <Copy size={17} />
              <span>Copy</span>
            </button>
            <button
              type="button"
              onClick={() => void handleShareAction()}
              className="flex flex-col items-center justify-center gap-1 py-2 px-1 rounded-xl hover:bg-white/10 transition-colors cursor-pointer text-[11px] font-medium whitespace-nowrap"
              style={{ color: "var(--gk-sub)" }}
            >
              <Share2 size={17} />
              <span>Share</span>
            </button>
            <button
              type="button"
              onClick={handleSelectAll}
              className="flex flex-col items-center justify-center gap-1 py-2 px-1 rounded-xl hover:bg-white/10 transition-colors cursor-pointer text-[11px] font-medium whitespace-nowrap"
              style={{ color: "var(--gk-sub)" }}
            >
              <SquareCheck size={17} />
              <span>Select all</span>
            </button>
            <button
              type="button"
              onClick={handleSpeakAction}
              className="flex flex-col items-center justify-center gap-1 py-2 px-1 rounded-xl hover:bg-white/10 transition-colors cursor-pointer text-[11px] font-medium whitespace-nowrap"
              style={{ color: isSpeaking ? "var(--gk-accent)" : "var(--gk-sub)" }}
            >
              {isSpeaking ? <VolumeX size={17} /> : <Volume2 size={17} />}
              <span>{isSpeaking ? "Stop" : "Speak"}</span>
            </button>
            <button
              type="button"
              onClick={handleUndo}
              className="flex flex-col items-center justify-center gap-1 py-2 px-1 rounded-xl hover:bg-white/10 transition-colors cursor-pointer text-[11px] font-medium whitespace-nowrap"
              style={{ color: "var(--gk-sub)" }}
            >
              <Undo2 size={17} />
              <span>Undo</span>
            </button>
            <button
              type="button"
              onClick={handleRedo}
              className="flex flex-col items-center justify-center gap-1 py-2 px-1 rounded-xl hover:bg-white/10 transition-colors cursor-pointer text-[11px] font-medium whitespace-nowrap"
              style={{ color: "var(--gk-sub)" }}
            >
              <Redo2 size={17} />
              <span>Redo</span>
            </button>
            <button
              type="button"
              onClick={handleClearAction}
              className="flex flex-col items-center justify-center gap-1 py-2 px-1 rounded-xl hover:bg-white/10 transition-colors cursor-pointer text-[11px] font-medium whitespace-nowrap"
              style={{ color: "var(--gk-sub)" }}
            >
              <Trash2 size={17} />
              <span>Clear</span>
            </button>
          </div>
        </section>

        {/* Quick Helpful Gesture Tip */}
        <p
          style={{ color: "var(--gk-sub)" }}
          className="mt-3.5 px-2 text-xs sm:text-[13px] leading-relaxed"
        >
          Type with the virtual keys or your physical keyboard, then{" "}
          <strong style={{ color: "var(--gk-text)" }}>Copy</strong> or{" "}
          <strong style={{ color: "var(--gk-text)" }}>Share</strong> anywhere. Hold a letter
          for accents, drag the space bar to move the cursor, or swipe left on backspace to
          delete words.
        </p>
      </div>

      {/* Collapsed Show-Keyboard Floating Trigger */}
      {!keyboardVisible && (
        <div className="fixed bottom-5 right-5 z-30">
          <button
            type="button"
            onClick={() => setKeyboardVisible(true)}
            style={{
              backgroundColor: "var(--gk-accent)",
              color: "var(--gk-onacc)",
            }}
            className="min-h-[46px] px-4 py-2.5 rounded-full shadow-xl font-semibold text-xs inline-flex items-center gap-2 cursor-pointer"
          >
            <KeyboardIcon size={16} />
            <span>Open Keyboard</span>
          </button>
        </div>
      )}

      {/* Docked Virtual Keyboard */}
      {keyboardVisible && (
        <div id="gk-kbwrap">
          <div id="gk-kb" ref={kbRef}>
            <canvas
              ref={canvasRef}
              className="absolute left-0 top-0 pointer-events-none z-[5]"
            />

            {/* Top Suggestions / Tools Strip */}
            <div className="flex items-center h-[42px] gap-1 mb-1.5 relative z-10">
              <div
                data-gk-key={JSON.stringify({ t: "strip" } satisfies KeyPayload)}
                data-key-id="strip-toggle"
                role="button"
                aria-label="Toggle keyboard tools"
                style={{ color: "var(--gk-sub)" }}
                className={`w-10 h-[38px] shrink-0 grid place-items-center rounded-xl cursor-pointer transition-colors ${
                  kbPressedId === "strip-toggle" ? "bg-[var(--gk-accent)] text-[var(--gk-onacc)]" : ""
                }`}
              >
                {stripMode === "sug" ? <MoreHorizontal size={18} /> : <X size={18} />}
              </div>

              {stripMode === "tools" ? (
                <div className="flex-1 flex items-center gap-1 min-w-0">
                  {[
                    { id: "clip", tip: "Clipboard", icon: <Clipboard size={19} /> },
                    { id: "snip", tip: "Snippets", icon: <Zap size={19} /> },
                    { id: "mic", tip: "Voice typing", icon: <Mic size={19} /> },
                    { id: "undo", tip: "Undo", icon: <Undo2 size={19} /> },
                    { id: "redo", tip: "Redo", icon: <Redo2 size={19} /> },
                    { id: "theme", tip: "Next theme", icon: <Palette size={19} /> },
                    { id: "hand", tip: "One-handed", icon: <Smartphone size={19} /> },
                    { id: "set", tip: "Settings", icon: <SlidersHorizontal size={19} /> },
                  ].map((item) => {
                    const isRec = item.id === "mic" && isVoiceActive;
                    const keyId = `tool-${item.id}`;
                    return (
                      <div
                        key={item.id}
                        title={item.tip}
                        data-gk-key={JSON.stringify({
                          t: "tool",
                          v: item.id,
                        } satisfies KeyPayload)}
                        data-key-id={keyId}
                        style={{
                          backgroundColor: isRec
                            ? "var(--gk-accent)"
                            : undefined,
                          color: isRec ? "var(--gk-onacc)" : "var(--gk-sub)",
                        }}
                        className={`flex-1 min-w-0 h-[38px] grid place-items-center rounded-xl cursor-pointer transition-colors ${
                          isRec ? "animate-pulse" : ""
                        } ${kbPressedId === keyId ? "bg-white/15 text-white" : ""}`}
                      >
                        {item.icon}
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="flex-1 flex items-center min-w-0">
                  {[0, 1, 2].map((i) => {
                    const cand = sugs[i] || "";
                    const keyId = `sug-${i}`;
                    return (
                      <div
                        key={i}
                        data-gk-key={
                          cand
                            ? JSON.stringify({ t: "sug", v: cand } satisfies KeyPayload)
                            : undefined
                        }
                        data-key-id={keyId}
                        style={{ borderColor: "var(--gk-line)" }}
                        className={`flex-[3] min-w-0 text-center py-2 px-1.5 truncate rounded-xl text-base border-l cursor-pointer ${
                          kbPressedId === keyId ? "bg-white/15" : ""
                        }`}
                      >
                        {cand}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Keys Grid or Emoji Picker */}
            {mode === "emoji" ? (
              <div className="relative z-10">
                <div className="gk-egrid">
                  {(emojiCat === 0
                    ? recentEmojis
                    : (EMOJI_CATS[emojiCat][2] || "").split(" ")
                  ).length === 0 ? (
                    <div
                      style={{ color: "var(--gk-sub)" }}
                      className="col-span-8 text-center py-8 text-sm"
                    >
                      No recent emoji yet
                    </div>
                  ) : (
                    (emojiCat === 0
                      ? recentEmojis
                      : (EMOJI_CATS[emojiCat][2] || "").split(" ")
                    ).map((em) => (
                      <button
                        key={em}
                        type="button"
                        onClick={() => {
                          insertAtCursor(em);
                          setRecentEmojis((prev) => {
                            const next = [em, ...prev.filter((x) => x !== em)].slice(0, 32);
                            lsSet("recent", next);
                            return next;
                          });
                          if (settings.haptic && navigator.vibrate) navigator.vibrate(6);
                        }}
                        className="gk-ec"
                      >
                        {em}
                      </button>
                    ))
                  )}
                </div>

                <div className="flex gap-1.5 h-[var(--gk-kh)] items-stretch">
                  <div
                    data-gk-key={JSON.stringify({ t: "mode", v: "abc" } satisfies KeyPayload)}
                    data-key-id="emoji-abc"
                    className={`gk-k sp wide ${kbPressedId === "emoji-abc" ? "on" : ""}`}
                  >
                    ABC
                  </div>
                  <div className="flex-[6] flex overflow-hidden">
                    {EMOJI_CATS.map((cat, idx) => (
                      <div
                        key={cat[1]}
                        data-gk-key={JSON.stringify({
                          t: "ecat",
                          idx,
                        } satisfies KeyPayload)}
                        data-key-id={`ecat-${idx}`}
                        title={cat[1]}
                        className={`flex-1 grid place-items-center text-[19px] rounded-[10px] cursor-pointer ${
                          idx === emojiCat ? "opacity-100 bg-white/15" : "opacity-55"
                        }`}
                      >
                        {cat[0]}
                      </div>
                    ))}
                  </div>
                  <div
                    data-gk-key={JSON.stringify({ t: "back" } satisfies KeyPayload)}
                    data-key-id="emoji-back"
                    className={`gk-k sp wide ${kbPressedId === "emoji-back" ? "on" : ""}`}
                  >
                    ⌫
                  </div>
                </div>
              </div>
            ) : (
              <div className="relative z-10">
                {/* Optional Number Row */}
                {!isSym && settings.numrow && (
                  <div className="gk-row num">
                    {NUM_ROW.map((n) => {
                      const alts = ALTS[n] ? ALTS[n].split("") : null;
                      const keyId = `num-${n}`;
                      return (
                        <div
                          key={n}
                          data-gk-key={JSON.stringify({
                            t: "ch",
                            v: n,
                            alts,
                          } satisfies KeyPayload)}
                          data-key-id={keyId}
                          className={`gk-k ${kbPressedId === keyId ? "on" : ""}`}
                        >
                          {n}
                        </div>
                      );
                    })}
                  </div>
                )}

                {/* Main Character Rows */}
                {activeRows.map((rowChars, rowIdx) => (
                  <div key={rowIdx} className="gk-row">
                    {rowIdx === 1 && !isSym && settings.lang === "en" && (
                      <div className="gk-k spacer" />
                    )}

                    {rowIdx === 2 &&
                      (isSym ? (
                        <div
                          data-gk-key={JSON.stringify({
                            t: "mode",
                            v: symIdx === 1 ? "sym0" : "sym1",
                          } satisfies KeyPayload)}
                          data-key-id="sym-page"
                          className={`gk-k sp wide ${kbPressedId === "sym-page" ? "on" : ""}`}
                        >
                          {symIdx === 1 ? "123" : "#+="}
                        </div>
                      ) : settings.lang === "en" ? (
                        <div
                          data-gk-key={JSON.stringify({ t: "shift" } satisfies KeyPayload)}
                          data-key-id="key-shift"
                          className={`gk-k sp wide ${shift === 2 ? "caps" : ""} ${
                            kbPressedId === "key-shift" ? "on" : ""
                          }`}
                        >
                          <svg
                            width="21"
                            height="21"
                            viewBox="0 0 24 24"
                            fill={shift > 0 ? "currentColor" : "none"}
                            stroke="currentColor"
                            strokeWidth="2"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          >
                            <path d="M12 4l8 9h-5v7H9v-7H4z" />
                          </svg>
                        </div>
                      ) : (
                        <div
                          data-gk-key={JSON.stringify({ t: "page" } satisfies KeyPayload)}
                          data-key-id="ta-page"
                          className={`gk-k sp wide ${kbPressedId === "ta-page" ? "on" : ""}`}
                        >
                          {taPage === 1 ? "க" : "அ"}
                        </div>
                      ))}

                    {rowChars.map((ch, colIdx) => {
                      const alts = ALTS[ch] ? ALTS[ch].split("") : null;
                      const keyId = `r${rowIdx}-c${colIdx}-${ch}`;
                      return (
                        <div
                          key={keyId}
                          data-gk-key={JSON.stringify({
                            t: "ch",
                            v: ch,
                            alts,
                          } satisfies KeyPayload)}
                          data-key-id={keyId}
                          className={`gk-k ${kbPressedId === keyId ? "on" : ""}`}
                        >
                          {formatKeyLabel(ch, settings.lang, mode, shift)}
                        </div>
                      );
                    })}

                    {rowIdx === 1 && !isSym && settings.lang === "en" && (
                      <div className="gk-k spacer" />
                    )}

                    {rowIdx === 2 && (
                      <div
                        data-gk-key={JSON.stringify({ t: "back" } satisfies KeyPayload)}
                        data-key-id="key-back"
                        className={`gk-k sp wide ${kbPressedId === "key-back" ? "on" : ""}`}
                      >
                        <svg
                          width="21"
                          height="21"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="2"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        >
                          <path d="M21 4H8l-7 8 7 8h13a2 2 0 0 0 2-2V6a2 2 0 0 0-2-2z" />
                          <line x1="18" y1="9" x2="12" y2="15" />
                          <line x1="12" y1="9" x2="18" y2="15" />
                        </svg>
                      </div>
                    )}
                  </div>
                ))}

                {/* Bottom Space & Control Row */}
                <div className="gk-row mb-0">
                  <div
                    data-gk-key={JSON.stringify({
                      t: "mode",
                      v: isSym ? "abc" : "sym0",
                    } satisfies KeyPayload)}
                    data-key-id="key-mode"
                    className={`gk-k sp wide ${kbPressedId === "key-mode" ? "on" : ""}`}
                  >
                    {isSym ? "ABC" : "?123"}
                  </div>
                  <div
                    data-gk-key={JSON.stringify({ t: "lang" } satisfies KeyPayload)}
                    data-key-id="key-lang"
                    title="Switch English / தமிழ்"
                    className={`gk-k sp ${kbPressedId === "key-lang" ? "on" : ""}`}
                  >
                    <Globe size={19} />
                  </div>
                  <div
                    data-gk-key={JSON.stringify({ t: "emoji" } satisfies KeyPayload)}
                    data-key-id="key-emoji"
                    title="Emoji Picker"
                    className={`gk-k sp ${kbPressedId === "key-emoji" ? "on" : ""}`}
                  >
                    <Smile size={19} />
                  </div>
                  <div
                    data-gk-key={JSON.stringify({ t: "space" } satisfies KeyPayload)}
                    data-key-id="key-space"
                    className={`gk-k space ${kbPressedId === "key-space" ? "on" : ""}`}
                  >
                    <span
                      style={{ color: "var(--gk-sub)" }}
                      className="text-xs tracking-[0.22em] font-bold"
                    >
                      GAMURA
                      <strong style={{ color: "var(--gk-accent)" }} className="ml-2 tracking-normal">
                        {settings.lang === "en" ? "EN" : "தமிழ்"}
                      </strong>
                    </span>
                  </div>
                  <div
                    data-gk-key={JSON.stringify({
                      t: "ch",
                      v: ".",
                      alts: ALTS["."].split(""),
                    } satisfies KeyPayload)}
                    data-key-id="key-dot"
                    className={`gk-k sp ${kbPressedId === "key-dot" ? "on" : ""}`}
                  >
                    .
                  </div>
                  <div
                    data-gk-key={JSON.stringify({ t: "enter" } satisfies KeyPayload)}
                    data-key-id="key-enter"
                    className={`gk-k enter wide ${kbPressedId === "key-enter" ? "on" : ""}`}
                  >
                    <svg
                      width="20"
                      height="20"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2.2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      <polyline points="9 10 4 15 9 20" />
                      <path d="M20 4v7a4 4 0 0 1-4 4H4" />
                    </svg>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Modal Bottom Sheet Overlay */}
      {activeSheet !== null && (
        <div
          onClick={() => setActiveSheet(null)}
          className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-end justify-center"
        >
          <div
            role="dialog"
            aria-modal="true"
            onClick={(e) => e.stopPropagation()}
            style={{
              backgroundColor: "var(--gk-pop)",
              borderColor: "var(--gk-line)",
              color: "var(--gk-text)",
            }}
            className="w-full max-w-[740px] max-h-[85dvh] rounded-t-[28px] border border-b-0 flex flex-col shadow-2xl overflow-hidden"
          >
            <div className="flex items-center justify-between px-5 pt-4 pb-2.5 border-b border-white/10">
              <h2 className="text-lg font-bold">
                {activeSheet === "settings"
                  ? "Settings"
                  : activeSheet === "clip"
                    ? "Clipboard"
                    : activeSheet === "snip"
                      ? "Snippets"
                      : activeSheet === "install"
                        ? "Install GAMURA Keyboard"
                        : "Welcome to GAMURA Keyboard"}
              </h2>
              <button
                type="button"
                onClick={() => setActiveSheet(null)}
                aria-label="Close modal"
                className="gk-hbtn w-9 h-9 rounded-full grid place-items-center cursor-pointer"
              >
                <X size={16} />
              </button>
            </div>

            <div className="overflow-y-auto px-5 pb-7 pt-2 space-y-4">
              {/* SETTINGS SHEET */}
              {activeSheet === "settings" && (
                <div className="space-y-4">
                  <div>
                    <div
                      style={{ color: "var(--gk-sub)" }}
                      className="text-xs font-bold uppercase tracking-wider mb-2"
                    >
                      Theme
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                      {Object.entries(KEYBOARD_THEMES).map(([id, t]) => (
                        <button
                          key={id}
                          type="button"
                          onClick={() => updateSettings({ theme: id })}
                          style={{
                            background: `radial-gradient(circle at 20% 20%,${t.b1},transparent 62%),radial-gradient(circle at 85% 30%,${t.b2},transparent 62%),radial-gradient(circle at 50% 95%,${t.b3},transparent 62%),${t.bg}`,
                            borderColor:
                              settings.theme === id ? activeAccent : "transparent",
                          }}
                          className="h-[70px] rounded-2xl border-2 flex items-end p-2 text-xs font-bold text-white drop-shadow cursor-pointer transition-transform active:scale-[0.97]"
                        >
                          {t.name}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <div
                      style={{ color: "var(--gk-sub)" }}
                      className="text-xs font-bold uppercase tracking-wider mb-2"
                    >
                      Accent color
                    </div>
                    <div className="flex flex-wrap gap-2.5">
                      {ACCENT_SWATCHES.map((c) => (
                        <button
                          key={c}
                          type="button"
                          onClick={() => updateSettings({ accent: c })}
                          aria-label={`Select accent ${c}`}
                          style={{
                            background:
                              c === "auto"
                                ? "conic-gradient(#f43f5e,#f59e0b,#22c55e,#06b6d4,#8b5cf6,#f43f5e)"
                                : c,
                            borderColor:
                              settings.accent === c ? "var(--gk-text)" : "transparent",
                          }}
                          className="w-8 h-8 rounded-full border-2 cursor-pointer"
                        />
                      ))}
                    </div>
                  </div>

                  <div className="space-y-2.5">
                    <div
                      style={{ color: "var(--gk-sub)" }}
                      className="text-xs font-bold uppercase tracking-wider"
                    >
                      Keys &amp; Layout
                    </div>

                    <div
                      style={{ borderColor: "var(--gk-line)" }}
                      className="flex items-center justify-between py-2.5 border-b"
                    >
                      <span className="text-sm font-medium">Key style</span>
                      <div
                        style={{ backgroundColor: "var(--gk-key2)" }}
                        className="flex p-0.5 rounded-xl gap-0.5"
                      >
                        {(
                          [
                            ["glass", "Glass"],
                            ["flat", "Flat"],
                            ["neon", "Neon"],
                          ] as Array<[KeyStyleMode, string]>
                        ).map(([val, label]) => (
                          <button
                            key={val}
                            type="button"
                            onClick={() => updateSettings({ ks: val })}
                            style={
                              settings.ks === val
                                ? {
                                    backgroundColor: "var(--gk-accent)",
                                    color: "var(--gk-onacc)",
                                  }
                                : { color: "var(--gk-sub)" }
                            }
                            className="px-3 py-1 rounded-lg text-xs font-semibold cursor-pointer"
                          >
                            {label}
                          </button>
                        ))}
                      </div>
                    </div>

                    {(
                      [
                        ["Key height", "kh", 40, 66, "px"],
                        ["Label size", "fs", 80, 135, "%"],
                        ["Corner radius", "radius", 4, 24, "px"],
                        ["Glass blur", "blur", 0, 40, "px"],
                      ] as const
                    ).map(([label, key, min, max, unit]) => (
                      <div
                        key={key}
                        style={{ borderColor: "var(--gk-line)" }}
                        className="flex items-center justify-between gap-4 py-2.5 border-b"
                      >
                        <span className="text-sm font-medium">
                          {label}{" "}
                          <span
                            style={{ color: "var(--gk-sub)" }}
                            className="text-xs tabular-nums"
                          >
                            ({settings[key]}
                            {unit})
                          </span>
                        </span>
                        <input
                          type="range"
                          min={min}
                          max={max}
                          value={settings[key]}
                          onChange={(e) =>
                            updateSettings({ [key]: Number(e.target.value) })
                          }
                          style={{ accentColor: activeAccent }}
                          className="w-44 sm:w-52 cursor-pointer"
                        />
                      </div>
                    ))}

                    <div
                      style={{ borderColor: "var(--gk-line)" }}
                      className="flex items-center justify-between py-2.5 border-b"
                    >
                      <span className="text-sm font-medium">One-handed mode</span>
                      <div
                        style={{ backgroundColor: "var(--gk-key2)" }}
                        className="flex p-0.5 rounded-xl gap-0.5"
                      >
                        {(
                          [
                            ["off", "Off"],
                            ["left", "Left"],
                            ["right", "Right"],
                          ] as Array<[HandMode, string]>
                        ).map(([val, label]) => (
                          <button
                            key={val}
                            type="button"
                            onClick={() => updateSettings({ hand: val })}
                            style={
                              settings.hand === val
                                ? {
                                    backgroundColor: "var(--gk-accent)",
                                    color: "var(--gk-onacc)",
                                  }
                                : { color: "var(--gk-sub)" }
                            }
                            className="px-3 py-1 rounded-lg text-xs font-semibold cursor-pointer"
                          >
                            {label}
                          </button>
                        ))}
                      </div>
                    </div>

                    {(
                      [
                        ["Number row", "numrow", "Show digits 1–0 above letters"],
                        ["Haptic vibration", "haptic", "Android tactile pulse"],
                        ["Key sound", "sound", "Synthesized soft glass tap"],
                        ["Key pop-up preview", "popup", "Floating preview bubble above keys"],
                        ["Glow trail", "trail", "Neon accent trail follows pointer"],
                        ["Suggestions", "suggest", "Predicts and learns your words locally"],
                        ["Auto-correct", "autocorrect", "Fix common English typos on space"],
                        ["Auto-capitalize", "autocap", "Capitalize after sentence punctuation"],
                        ["Double-space = period", "dspace", "Quickly end sentences on double tap"],
                      ] as const
                    ).map(([label, key, sub]) => {
                      const on = settings[key];
                      return (
                        <div
                          key={key}
                          style={{ borderColor: "var(--gk-line)" }}
                          className="flex items-center justify-between gap-4 py-2.5 border-b"
                        >
                          <div>
                            <div className="text-sm font-medium">{label}</div>
                            <div
                              style={{ color: "var(--gk-sub)" }}
                              className="text-xs"
                            >
                              {sub}
                            </div>
                          </div>
                          <button
                            type="button"
                            role="switch"
                            aria-checked={on}
                            onClick={() => updateSettings({ [key]: !on })}
                            className={`w-[50px] h-[30px] rounded-full relative transition-colors cursor-pointer shrink-0 ${
                              on ? "bg-emerald-500" : "bg-zinc-500/45"
                            }`}
                          >
                            <span
                              className={`block w-[26px] h-[26px] rounded-full bg-white shadow transition-transform ${
                                on ? "translate-x-[22px]" : "translate-x-[2px]"
                              }`}
                            />
                          </button>
                        </div>
                      );
                    })}
                  </div>

                  {/* Data Actions (Zero window.prompt) */}
                  <div className="space-y-2.5 pt-2">
                    <div
                      style={{ color: "var(--gk-sub)" }}
                      className="text-xs font-bold uppercase tracking-wider"
                    >
                      Data &amp; Backup
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        void copyToClipboard(JSON.stringify(settings));
                        showToast("Settings JSON copied ✓");
                      }}
                      style={{ backgroundColor: "var(--gk-key)" }}
                      className="w-full py-3 rounded-xl font-semibold text-sm cursor-pointer"
                    >
                      Copy settings as JSON
                    </button>

                    <button
                      type="button"
                      onClick={() => setImportOpen((v) => !v)}
                      style={{ backgroundColor: "var(--gk-key)" }}
                      className="w-full py-3 rounded-xl font-semibold text-sm cursor-pointer"
                    >
                      {importOpen ? "Close JSON importer" : "Import settings JSON"}
                    </button>

                    {importOpen && (
                      <div
                        style={{
                          backgroundColor: "var(--gk-key2)",
                          borderColor: "var(--gk-line)",
                        }}
                        className="p-3 rounded-2xl border space-y-2"
                      >
                        <textarea
                          value={importJsonText}
                          onChange={(e) => setImportJsonText(e.target.value)}
                          placeholder="Paste exported GAMURA Keyboard JSON here…"
                          rows={3}
                          className="w-full bg-transparent border border-white/15 rounded-xl p-2 text-xs outline-none"
                        />
                        <button
                          type="button"
                          onClick={() => {
                            try {
                              const parsed = JSON.parse(
                                importJsonText,
                              ) as Partial<KeyboardSettings>;
                              const merged = { ...DEFAULT_SETTINGS, ...parsed };
                              setSettings(merged);
                              lsSet("settings", merged);
                              setImportOpen(false);
                              setImportJsonText("");
                              showToast("Settings imported ✓");
                            } catch {
                              showToast("Invalid JSON format");
                            }
                          }}
                          style={{
                            backgroundColor: "var(--gk-accent)",
                            color: "var(--gk-onacc)",
                          }}
                          className="w-full py-2 rounded-xl text-xs font-bold cursor-pointer"
                        >
                          Apply Settings JSON
                        </button>
                      </div>
                    )}

                    <button
                      type="button"
                      onClick={() => {
                        uwRef.current = {};
                        bgRef.current = {};
                        lsSet("uw", {});
                        lsSet("bg", {});
                        computeSuggestions(text, text.length, text.length);
                        showToast("Learned words cleared");
                      }}
                      style={{ backgroundColor: "var(--gk-key)" }}
                      className="w-full py-3 rounded-xl font-semibold text-sm text-rose-400 cursor-pointer"
                    >
                      Forget learned words
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setSettings(DEFAULT_SETTINGS);
                        lsSet("settings", DEFAULT_SETTINGS);
                        setMode("abc");
                        setTaPage(0);
                        setShift(0);
                        setActiveSheet(null);
                        showToast("Settings reset to defaults");
                      }}
                      style={{ backgroundColor: "var(--gk-key)" }}
                      className="w-full py-3 rounded-xl font-semibold text-sm text-rose-400 cursor-pointer"
                    >
                      Reset all settings
                    </button>
                  </div>
                </div>
              )}

              {/* CLIPBOARD SHEET */}
              {activeSheet === "clip" && (
                <div className="space-y-3">
                  <button
                    type="button"
                    onClick={async () => {
                      try {
                        const pasted = await navigator.clipboard.readText();
                        if (pasted) {
                          addClipboardEntry(pasted);
                          showToast("Saved to clipboard history ✓");
                        } else {
                          showToast("Clipboard is empty");
                        }
                      } catch {
                        showToast("Allow clipboard access to paste");
                      }
                    }}
                    style={{
                      backgroundColor: "var(--gk-accent)",
                      color: "var(--gk-onacc)",
                    }}
                    className="w-full py-3 rounded-xl font-semibold text-sm cursor-pointer"
                  >
                    Paste from device clipboard
                  </button>

                  {clips.length === 0 ? (
                    <div
                      style={{ color: "var(--gk-sub)" }}
                      className="text-center py-8 text-sm"
                    >
                      Nothing saved yet. Copy from the editor or paste above.
                    </div>
                  ) : (
                    <div className="divide-y divide-white/10">
                      {[...clips]
                        .sort((a, b) => Number(b.pin) - Number(a.pin))
                        .map((item, idx) => (
                          <div
                            key={`${item.t}-${idx}`}
                            className="flex items-center gap-2.5 py-2.5"
                          >
                            <button
                              type="button"
                              onClick={() => {
                                insertAtCursor(item.t);
                                setActiveSheet(null);
                              }}
                              className="flex-1 text-left text-sm line-clamp-2 hover:underline cursor-pointer"
                            >
                              {item.t}
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setClips((prev) => {
                                  const next = prev.map((c) =>
                                    c.t === item.t ? { ...c, pin: !c.pin } : c,
                                  );
                                  lsSet("clip", next);
                                  return next;
                                });
                              }}
                              aria-label="Pin item"
                              className="w-8 h-8 grid place-items-center rounded-lg hover:bg-white/10 cursor-pointer"
                            >
                              <Star
                                size={15}
                                className={
                                  item.pin
                                    ? "text-amber-400 fill-amber-400"
                                    : "opacity-50"
                                }
                              />
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setClips((prev) => {
                                  const next = prev.filter((c) => c.t !== item.t);
                                  lsSet("clip", next);
                                  return next;
                                });
                              }}
                              aria-label="Delete clipboard entry"
                              className="w-8 h-8 grid place-items-center rounded-lg hover:bg-white/10 cursor-pointer opacity-70"
                            >
                              <X size={15} />
                            </button>
                          </div>
                        ))}
                    </div>
                  )}
                </div>
              )}

              {/* SNIPPETS SHEET */}
              {activeSheet === "snip" && (
                <div className="space-y-3">
                  <p style={{ color: "var(--gk-sub)" }} className="text-xs">
                    Type a shortcut (such as <strong>/gm</strong>) and press Space — it
                    expands automatically.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      let key = "/new";
                      let i = 1;
                      while (snippets[key] !== undefined) key = `/new${++i}`;
                      const next = { ...snippets, [key]: "Your text here" };
                      setSnippets(next);
                      lsSet("snips", next);
                    }}
                    style={{
                      backgroundColor: "var(--gk-accent)",
                      color: "var(--gk-onacc)",
                    }}
                    className="w-full py-3 rounded-xl font-semibold text-sm cursor-pointer"
                  >
                    Add snippet
                  </button>

                  <div className="space-y-2">
                    {Object.entries(snippets).map(([shortcut, val]) => (
                      <div
                        key={shortcut}
                        className="flex items-center gap-2 py-1.5 border-b border-white/10"
                      >
                        <input
                          defaultValue={shortcut}
                          onBlur={(e) => {
                            const nextKey = e.target.value.trim();
                            if (!nextKey || nextKey === shortcut) return;
                            const updated = { ...snippets };
                            const existingVal = updated[shortcut];
                            delete updated[shortcut];
                            updated[nextKey] = existingVal;
                            setSnippets(updated);
                            lsSet("snips", updated);
                          }}
                          style={{
                            backgroundColor: "var(--gk-key2)",
                            borderColor: "var(--gk-line)",
                          }}
                          className="w-[30%] border rounded-xl px-2.5 py-2 text-xs font-mono outline-none"
                        />
                        <input
                          value={val}
                          onChange={(e) => {
                            const updated = {
                              ...snippets,
                              [shortcut]: e.target.value,
                            };
                            setSnippets(updated);
                            lsSet("snips", updated);
                          }}
                          style={{
                            backgroundColor: "var(--gk-key2)",
                            borderColor: "var(--gk-line)",
                          }}
                          className="flex-1 border rounded-xl px-2.5 py-2 text-xs outline-none"
                        />
                        <button
                          type="button"
                          onClick={() => {
                            insertAtCursor(val);
                            setActiveSheet(null);
                          }}
                          title="Insert snippet"
                          className="w-8 h-8 grid place-items-center rounded-lg hover:bg-white/10 cursor-pointer text-xs"
                        >
                          ↵
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            const updated = { ...snippets };
                            delete updated[shortcut];
                            setSnippets(updated);
                            lsSet("snips", updated);
                          }}
                          title="Remove snippet"
                          className="w-8 h-8 grid place-items-center rounded-lg hover:bg-white/10 cursor-pointer opacity-70"
                        >
                          <X size={15} />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* INSTALL SHEET */}
              {activeSheet === "install" && (
                <div className="space-y-3 text-sm">
                  {(isIos
                    ? [
                        "Open this page in Safari.",
                        "Tap the Share button at the bottom bar.",
                        "Choose Add to Home Screen, then tap Add.",
                      ]
                    : [
                        "Open this page in Chrome.",
                        "Tap the browser menu icon (⋮).",
                        "Choose Install app (or Add to Home screen).",
                      ]
                  ).map((step, i) => (
                    <div key={step} className="flex items-center gap-3 py-1.5">
                      <span
                        style={{
                          backgroundColor: "var(--gk-accent)",
                          color: "var(--gk-onacc)",
                        }}
                        className="w-7 h-7 rounded-full grid place-items-center text-xs font-bold shrink-0"
                      >
                        {i + 1}
                      </span>
                      <span>{step}</span>
                    </div>
                  ))}
                  <p style={{ color: "var(--gk-sub)" }} className="text-xs pt-2">
                    Once installed, GAMURA Keyboard opens full-screen and saves your draft,
                    learned dictionary, clipboard pins, and snippets right on your device.
                  </p>
                </div>
              )}

              {/* WELCOME SHEET */}
              {activeSheet === "welcome" && (
                <div className="space-y-3.5 text-sm">
                  {[
                    [
                      "⌨️",
                      "Your typing studio",
                      "Type with the GAMURA virtual keyboard or hardware keys, then Copy or Share text into any app.",
                    ],
                    [
                      "🌏",
                      "English + தமிழ்",
                      "Tap the globe key to switch between English QWERTY and dual-page Tamil consonants & vowel markers.",
                    ],
                    [
                      "🎛",
                      "Make it yours",
                      "Open Settings for 8 themes, accent swatches, Glass/Flat/Neon keys, size sliders, haptics, and neon pointer trail.",
                    ],
                    [
                      "⚡",
                      "Smart tools & gestures",
                      "Hold keys for accents, drag spacebar to scrub the cursor, swipe left on backspace to delete words, or expand /gm snippets.",
                    ],
                  ].map(([icon, title, desc]) => (
                    <div key={title} className="flex items-start gap-3">
                      <span className="text-xl leading-none pt-0.5">{icon}</span>
                      <div>
                        <div className="font-bold">{title}</div>
                        <p style={{ color: "var(--gk-sub)" }} className="text-xs mt-0.5">
                          {desc}
                        </p>
                      </div>
                    </div>
                  ))}
                  <button
                    type="button"
                    onClick={() => setActiveSheet(null)}
                    style={{
                      backgroundColor: "var(--gk-accent)",
                      color: "var(--gk-onacc)",
                    }}
                    className="w-full py-3 rounded-xl font-bold text-sm cursor-pointer mt-2"
                  >
                    Start typing
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Floating Toast */}
      {toastMsg && (
        <div
          style={{
            backgroundColor: "var(--gk-pop)",
            borderColor: "var(--gk-line)",
            color: "var(--gk-text)",
          }}
          className="fixed left-1/2 -translate-x-1/2 top-5 z-[80] px-4 py-2 rounded-full border text-xs sm:text-sm font-semibold shadow-2xl whitespace-nowrap"
        >
          {toastMsg}
        </div>
      )}
    </div>
  );
}
