import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";

export interface GamuraFeedbackPageProps {
  onBackHome: () => void;
  onBackAbout: () => void;
}

type ThemeMode = "auto" | "light" | "dark";
type FeedbackType = "issue" | "suggestion";
type ViewName = "feedback" | "services" | "reports" | "logs" | "aid";
type ReportFilter = "all" | "issue" | "suggestion";
type LogTypeId = "network" | "display" | "perf" | "storage" | "battery" | "errors";

interface ServiceDef {
  id: string;
  name: string;
  desc: string;
  icon: "bubble" | "kbd" | "remote" | "shield" | "spark" | "user" | "gear";
  gradient: string;
}

interface VideoAttachment {
  name: string;
  size: number;
  url?: string;
}

interface FeedbackReport {
  id: string;
  ts: string;
  type: FeedbackType;
  text: string;
  item: string;
  issue: string | null;
  time: string | null;
  contact: string;
  images: string[];
  videos: Array<{ name: string; size: number }>;
  logs: string | null;
}

interface QuickCheckRow {
  status: "ok" | "warn" | "info";
  title: string;
  detail: string;
}

interface NetworkInformationLike {
  effectiveType?: string;
  downlink?: number;
  rtt?: number;
  addEventListener?: (type: string, listener: () => void) => void;
  removeEventListener?: (type: string, listener: () => void) => void;
}

interface BatteryManagerLike {
  level: number;
  charging: boolean;
  onlevelchange: (() => void) | null;
  onchargingchange: (() => void) | null;
}

interface NavigatorExtended extends Navigator {
  connection?: NetworkInformationLike;
  deviceMemory?: number;
  getBattery?: () => Promise<BatteryManagerLike>;
}

interface PerformanceExtended extends Performance {
  memory?: {
    usedJSHeapSize: number;
  };
}

type SheetState =
  | { kind: "item" }
  | { kind: "issue" }
  | { kind: "time" }
  | { kind: "privacy" }
  | { kind: "about" }
  | { kind: "saved"; reportId: string; note: string }
  | { kind: "detail"; report: FeedbackReport }
  | null;

const SERVICES: ServiceDef[] = [
  {
    id: "chat",
    name: "GAMURA Chat",
    desc: "Messaging, profiles and unique IDs",
    icon: "bubble",
    gradient: "from-[#ffc233] to-[#ee5a00]",
  },
  {
    id: "keyboard",
    name: "GAMURA Keyboard",
    desc: "Installable keyboard with themes",
    icon: "kbd",
    gradient: "from-[#5ac8fa] to-[#0a6cff]",
  },
  {
    id: "remote",
    name: "GAMURA Remote",
    desc: "Control TV, PC, fan and lights",
    icon: "remote",
    gradient: "from-[#bf5af2] to-[#5e5ce6]",
  },
  {
    id: "clearscan",
    name: "Clearscan",
    desc: "Malware scan and link safety",
    icon: "shield",
    gradient: "from-[#3ddc84] to-[#0a9d6a]",
  },
  {
    id: "feedback",
    name: "GAMURA Feedback",
    desc: "This app",
    icon: "spark",
    gradient: "from-[#ff8a5c] to-[#e0372b]",
  },
  {
    id: "account",
    name: "Account and profile",
    desc: "Sign-in, ID and privacy",
    icon: "user",
    gradient: "from-[#9a9aa3] to-[#48484d]",
  },
  {
    id: "system",
    name: "Device and system",
    desc: "Battery, performance, display",
    icon: "gear",
    gradient: "from-[#64d2ff] to-[#3a6fe0]",
  },
];

const ISSUES: Record<string, string[]> = {
  chat: [
    "Messages are not sending",
    "Cannot register or sign in",
    "Profile or unique ID problem",
    "Notifications are missing",
    "App crashes or freezes",
    "Other",
  ],
  keyboard: [
    "Keys do not respond",
    "Theme or layout problem",
    "Cannot install",
    "Wrong suggestions",
    "Other",
  ],
  remote: [
    "Device not found",
    "Connection keeps dropping",
    "Buttons do not work",
    "Pairing fails",
    "Other",
  ],
  clearscan: [
    "Scan gets stuck",
    "False detection",
    "Link checker is wrong",
    "Scan is slow",
    "Other",
  ],
  feedback: [
    "Cannot send a report",
    "Attachment fails",
    "Reports are missing",
    "Other",
  ],
  account: [
    "Cannot sign in",
    "Profile will not save",
    "Privacy setting problem",
    "Other",
  ],
  system: [
    "Battery drains during normal usage",
    "App is slow",
    "Screen or display problem",
    "Network problem",
    "Other",
  ],
  other: ["Other"],
};

const LOG_TYPES: Array<{ id: LogTypeId; name: string; desc: string }> = [
  { id: "network", name: "Network and connection", desc: "Online state and connection quality" },
  { id: "display", name: "Display and orientation", desc: "Screen size, rotation, theme" },
  { id: "perf", name: "Performance", desc: "Responsiveness and memory" },
  { id: "storage", name: "Storage", desc: "Space available to the app" },
  { id: "battery", name: "Battery", desc: "Level and charging state" },
  { id: "errors", name: "App errors", desc: "Script errors and failed tasks" },
];

const TITLES: Record<ViewName, string> = {
  feedback: "GAMURA Feedback",
  services: "Services",
  reports: "My reports",
  logs: "Logs",
  aid: "First aid",
};

const PH_ISSUE =
  "Describe the issue you've encountered.\n1. In which service or on which screen did it happen?\n2. What did you do right before it appeared?\n3. Anything else that helps us fix it?";
const PH_SUGGESTION = "Tell us how you'd like to improve GAMURA.";

const store = {
  get<T>(key: string, fallback: T): T {
    try {
      const raw = localStorage.getItem(key);
      return raw == null ? fallback : (JSON.parse(raw) as T);
    } catch {
      return fallback;
    }
  },
  set(key: string, value: unknown): boolean {
    try {
      localStorage.setItem(key, JSON.stringify(value));
      return true;
    } catch {
      return false;
    }
  },
  del(key: string): void {
    try {
      localStorage.removeItem(key);
    } catch {
      // ignore storage errors
    }
  },
};

function fmt(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "Unknown";
  return d.toLocaleString(undefined, {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

function p2(n: number): string {
  return String(n).padStart(2, "0");
}

function dstr(d: Date): string {
  return `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`;
}

function validContact(c: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(c) || /^\+?[0-9\s\-()]{7,18}$/.test(c);
}

function makeReportId(): string {
  return (
    "GF-" +
    Date.now().toString(36).toUpperCase().slice(-5) +
    Math.random().toString(36).toUpperCase().slice(2, 4)
  );
}

function readCompressedImage(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const fr = new FileReader();
    fr.onerror = () => reject(new Error("Read failed"));
    fr.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error("Image decode failed"));
      img.onload = () => {
        const k = Math.min(1, 900 / Math.max(img.width, img.height));
        const c = document.createElement("canvas");
        c.width = Math.max(1, Math.round(img.width * k));
        c.height = Math.max(1, Math.round(img.height * k));
        const ctx = c.getContext("2d");
        if (!ctx) {
          reject(new Error("Canvas unavailable"));
          return;
        }
        ctx.drawImage(img, 0, 0, c.width, c.height);
        resolve(c.toDataURL("image/jpeg", 0.72));
      };
      img.src = String(fr.result || "");
    };
    fr.readAsDataURL(file);
  });
}

async function copyTextToClipboard(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.setAttribute("readonly", "");
    ta.className = "fixed top-0 left-0 opacity-0 pointer-events-none";
    document.body.appendChild(ta);
    ta.select();
    let ok = false;
    try {
      ok = document.execCommand("copy");
    } catch {
      ok = false;
    }
    ta.remove();
    return ok;
  }
}

function FeedbackLogoMark({ className = "w-[58px] h-[58px] rounded-[13px]" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 120 120"
      role="img"
      aria-label="GAMURA Feedback logo"
      className={`${className} shrink-0 shadow-[0_6px_16px_rgba(242,106,0,0.32)]`}
    >
      <defs>
        <linearGradient id="gfLg1" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#ffc233" />
          <stop offset="0.55" stopColor="#ff8f0f" />
          <stop offset="1" stopColor="#ee5a00" />
        </linearGradient>
        <linearGradient id="gfLg2" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fff" stopOpacity="0.38" />
          <stop offset="0.5" stopColor="#fff" stopOpacity="0" />
        </linearGradient>
      </defs>
      <rect width="120" height="120" rx="27" fill="url(#gfLg1)" />
      <rect width="120" height="120" rx="27" fill="url(#gfLg2)" />
      <path
        d="M81.3 43.1A26 26 0 1 0 86 58H64"
        fill="none"
        stroke="#fff"
        strokeWidth="10"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M38 79l-9 15 22-8z"
        fill="#fff"
        stroke="#fff"
        strokeWidth="4"
        strokeLinejoin="round"
      />
      <path
        d="M94 22l2.6 7.2 7.2 2.6-7.2 2.6L94 41.6l-2.6-7.2-7.2-2.6 7.2-2.6z"
        fill="#fff"
      />
    </svg>
  );
}

function Glyph({
  name,
  className = "w-6 h-6",
}: {
  name:
    | "chev"
    | "back"
    | "more"
    | "plus"
    | "minus"
    | "x"
    | "check"
    | "film"
    | "bubble"
    | "grid"
    | "tray"
    | "pulse"
    | "aid"
    | "info"
    | "bug"
    | "bulb"
    | "kbd"
    | "remote"
    | "shield"
    | "user"
    | "gear"
    | "spark"
    | "sun";
  className?: string;
}) {
  if (name === "more") {
    return (
      <svg viewBox="0 0 24 24" className={`${className} shrink-0 fill-current`} aria-hidden="true">
        <circle cx="12" cy="5" r="1.7" />
        <circle cx="12" cy="12" r="1.7" />
        <circle cx="12" cy="19" r="1.7" />
      </svg>
    );
  }
  const common = `${className} shrink-0 fill-none stroke-current stroke-[1.8] [stroke-linecap:round] [stroke-linejoin:round]`;
  switch (name) {
    case "chev":
      return (
        <svg viewBox="0 0 24 24" className={common} aria-hidden="true">
          <path d="M9 5l7 7-7 7" />
        </svg>
      );
    case "back":
      return (
        <svg viewBox="0 0 24 24" className={common} aria-hidden="true">
          <path d="M15 5l-7 7 7 7" />
        </svg>
      );
    case "plus":
      return (
        <svg viewBox="0 0 24 24" className={common} aria-hidden="true">
          <path d="M12 5v14M5 12h14" />
        </svg>
      );
    case "minus":
      return (
        <svg viewBox="0 0 24 24" className={common} aria-hidden="true">
          <path d="M6 12h12" />
        </svg>
      );
    case "x":
      return (
        <svg viewBox="0 0 24 24" className={common} aria-hidden="true">
          <path d="M6 6l12 12M18 6L6 18" />
        </svg>
      );
    case "check":
      return (
        <svg viewBox="0 0 24 24" className={common} aria-hidden="true">
          <path d="M5 12.5l4.5 4.5L19 7.5" />
        </svg>
      );
    case "film":
      return (
        <svg viewBox="0 0 24 24" className={common} aria-hidden="true">
          <rect x="4" y="5" width="16" height="14" rx="2.5" />
          <path d="M10.5 9.5v5l4-2.5z" />
        </svg>
      );
    case "bubble":
      return (
        <svg viewBox="0 0 24 24" className={common} aria-hidden="true">
          <path d="M5 5h14a1 1 0 011 1v9a1 1 0 01-1 1h-9l-4.5 3.5V16H5a1 1 0 01-1-1V6a1 1 0 011-1z" />
        </svg>
      );
    case "grid":
      return (
        <svg viewBox="0 0 24 24" className={common} aria-hidden="true">
          <rect x="4" y="4" width="7" height="7" rx="2" />
          <rect x="13" y="4" width="7" height="7" rx="2" />
          <rect x="4" y="13" width="7" height="7" rx="2" />
          <rect x="13" y="13" width="7" height="7" rx="2" />
        </svg>
      );
    case "tray":
      return (
        <svg viewBox="0 0 24 24" className={common} aria-hidden="true">
          <path d="M4 13l2.5-7h11L20 13v5a1 1 0 01-1 1H5a1 1 0 01-1-1v-5zM4 13h4.5l1 2h5l1-2H20" />
        </svg>
      );
    case "pulse":
      return (
        <svg viewBox="0 0 24 24" className={common} aria-hidden="true">
          <path d="M3 12h4l2.5-6 4 12 2.5-6H21" />
        </svg>
      );
    case "aid":
      return (
        <svg viewBox="0 0 24 24" className={common} aria-hidden="true">
          <rect x="4" y="4" width="16" height="16" rx="4" />
          <path d="M12 8v8M8 12h8" />
        </svg>
      );
    case "info":
      return (
        <svg viewBox="0 0 24 24" className={common} aria-hidden="true">
          <circle cx="12" cy="12" r="8.5" />
          <path d="M12 11v5M12 8h.01" />
        </svg>
      );
    case "bug":
      return (
        <svg viewBox="0 0 24 24" className={common} aria-hidden="true">
          <path d="M12 8c2.8 0 4.5 2 4.5 4.6S14.8 18 12 18s-4.5-2.8-4.5-5.4S9.2 8 12 8zM9 7l-2-2M15 7l2-2M7.5 12H4M16.5 12H20M8 16l-3 2M16 16l3 2M12 8v10" />
        </svg>
      );
    case "bulb":
      return (
        <svg viewBox="0 0 24 24" className={common} aria-hidden="true">
          <path d="M9 18h6M10 21h4M12 3a6 6 0 00-3.6 10.8c.6.5.9 1.1.9 1.7V16h5.4v-.5c0-.6.3-1.2.9-1.7A6 6 0 0012 3z" />
        </svg>
      );
    case "kbd":
      return (
        <svg viewBox="0 0 24 24" className={common} aria-hidden="true">
          <rect x="3" y="7" width="18" height="11" rx="2.5" />
          <path d="M7 11h.01M11 11h.01M15 11h.01M7 15h10" />
        </svg>
      );
    case "remote":
      return (
        <svg viewBox="0 0 24 24" className={common} aria-hidden="true">
          <rect x="8" y="3" width="8" height="18" rx="4" />
          <circle cx="12" cy="8" r="1" />
          <path d="M10.5 13h3M10.5 16.5h3" />
        </svg>
      );
    case "shield":
      return (
        <svg viewBox="0 0 24 24" className={common} aria-hidden="true">
          <path d="M12 3l7 3v5.5c0 4.2-2.9 7.6-7 9.5-4.1-1.9-7-5.3-7-9.5V6l7-3z" />
          <path d="M9 12l2.2 2.2L15.5 10" />
        </svg>
      );
    case "user":
      return (
        <svg viewBox="0 0 24 24" className={common} aria-hidden="true">
          <circle cx="12" cy="8.5" r="3.5" />
          <path d="M5 20c.8-3.6 3.6-5.5 7-5.5s6.2 1.9 7 5.5" />
        </svg>
      );
    case "gear":
      return (
        <svg viewBox="0 0 24 24" className={common} aria-hidden="true">
          <circle cx="12" cy="12" r="3" />
          <path d="M12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2.1 2.1M16.3 16.3l2.1 2.1M18.4 5.6l-2.1 2.1M7.7 16.3l-2.1 2.1" />
        </svg>
      );
    case "spark":
      return (
        <svg viewBox="0 0 24 24" className={common} aria-hidden="true">
          <path d="M12 3l2 6 6 2-6 2-2 6-2-6-6-2 6-2z" />
        </svg>
      );
    case "sun":
      return (
        <svg viewBox="0 0 24 24" className={common} aria-hidden="true">
          <circle cx="12" cy="12" r="4" />
          <path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6L7 7M17 17l1.4 1.4M18.4 5.6L17 7M7 17l-1.4 1.4" />
        </svg>
      );
  }
}

export default function GamuraFeedbackPage({
  onBackHome,
  onBackAbout,
}: GamuraFeedbackPageProps) {
  const initialDraft = useMemo(
    () =>
      store.get<{
        type?: FeedbackType;
        text?: string;
        item?: string | null;
        issue?: string | null;
        time?: string | null;
        images?: string[];
        logsOn?: boolean;
        logs?: string | null;
      } | null>("gf.draft", null),
    [],
  );

  const [view, setView] = useState<ViewName>("feedback");
  const [tabView, setTabView] = useState<Exclude<ViewName, "logs" | "aid">>("feedback");
  const [theme, setTheme] = useState<ThemeMode>(() => store.get<ThemeMode>("gf.theme", "auto"));
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  const [type, setType] = useState<FeedbackType>(initialDraft?.type || "issue");
  const [text, setText] = useState<string>(initialDraft?.text || "");
  const [item, setItem] = useState<string | null>(initialDraft?.item ?? null);
  const [issue, setIssue] = useState<string | null>(initialDraft?.issue ?? null);
  const [time, setTime] = useState<string | null>(initialDraft?.time ?? null);
  const [contact, setContact] = useState<string>(() => store.get<string>("gf.contact", ""));
  const [images, setImages] = useState<string[]>(
    Array.isArray(initialDraft?.images) ? initialDraft.images : [],
  );
  const [videos, setVideos] = useState<VideoAttachment[]>([]);
  const [logsOn, setLogsOn] = useState<boolean>(Boolean(initialDraft?.logsOn));
  const [logs, setLogs] = useState<string | null>(initialDraft?.logs ?? null);

  const [bannerOff, setBannerOff] = useState<boolean>(() =>
    Boolean(store.get<boolean>("gf.bannerOff", false)),
  );
  const [reports, setReports] = useState<FeedbackReport[]>(() =>
    store.get<FeedbackReport[]>("gf.reports", []),
  );
  const [filter, setFilter] = useState<ReportFilter>("all");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [sendShake, setSendShake] = useState(false);

  const [sheet, setSheet] = useState<SheetState>(null);
  const [sheetVisible, setSheetVisible] = useState(false);

  // Picker/sheet transient states
  const [tempDate, setTempDate] = useState("");
  const [tempTime, setTempTime] = useState("");
  const [timeErr, setTimeErr] = useState("");
  const [dontShowPolicyAgain, setDontShowPolicyAgain] = useState(false);
  const [deleteArmed, setDeleteArmed] = useState(false);
  const [deleteAllArmed, setDeleteAllArmed] = useState(false);

  // Logs engine state
  const [logActive, setLogActive] = useState<Record<LogTypeId, boolean>>({
    network: false,
    display: false,
    perf: false,
    storage: false,
    battery: false,
    errors: false,
  });
  const [logLines, setLogLines] = useState<string[]>([]);

  // First aid state
  const [checking, setChecking] = useState(false);
  const [checkResults, setCheckResults] = useState<QuickCheckRow[] | null>(null);
  const [hasCheckedOnce, setHasCheckedOnce] = useState(false);

  // Toast state
  const [toastMsg, setToastMsg] = useState("");
  const [toastOn, setToastOn] = useState(false);

  const toastTimerRef = useRef<number | null>(null);
  const draftTimerRef = useRef<number | null>(null);
  const deleteAllTimerRef = useRef<number | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const menuWrapRef = useRef<HTMLDivElement | null>(null);
  const errTextRef = useRef<HTMLDivElement | null>(null);
  const errItemRef = useRef<HTMLDivElement | null>(null);
  const errIssueRef = useRef<HTMLDivElement | null>(null);
  const errTimeRef = useRef<HTMLDivElement | null>(null);
  const errContactRef = useRef<HTMLDivElement | null>(null);

  const logActiveRef = useRef(logActive);
  logActiveRef.current = logActive;
  const logTimersRef = useRef<{ perf?: number; storage?: number }>({});
  const videosRef = useRef<VideoAttachment[]>(videos);
  videosRef.current = videos;

  // Document title sync & cleanup
  useEffect(() => {
    const prevTitle = document.title;
    document.title = "GAMURA Feedback";
    return () => {
      document.title = prevTitle;
      document.body.style.overflow = "";
    };
  }, []);

  // Revoke any video object URLs on unmount
  useEffect(() => {
    return () => {
      videosRef.current.forEach((v) => {
        if (v.url) {
          try {
            URL.revokeObjectURL(v.url);
          } catch {
            // ignore
          }
        }
      });
    };
  }, []);

  // Scroll listener for sticky glass nav hairline + title fade
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 48);
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // Body scroll lock while sheet is open
  useEffect(() => {
    if (sheet) {
      document.body.style.overflow = "hidden";
      const raf = requestAnimationFrame(() => setSheetVisible(true));
      return () => {
        cancelAnimationFrame(raf);
        document.body.style.overflow = "";
      };
    } else {
      document.body.style.overflow = "";
      setSheetVisible(false);
    }
  }, [sheet]);

  const showToast = useCallback((msg: string) => {
    setToastMsg(msg);
    setToastOn(true);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => {
      setToastOn(false);
    }, 2400);
  }, []);

  const closeSheet = useCallback(() => {
    setSheetVisible(false);
    window.setTimeout(() => {
      setSheet(null);
      setDeleteArmed(false);
      setTimeErr("");
    }, 220);
  }, []);

  // Close menu on outside click & Escape key
  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (menuWrapRef.current && !menuWrapRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setMenuOpen(false);
        if (sheet) closeSheet();
      }
    };
    document.addEventListener("click", onDocClick);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("click", onDocClick);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [sheet, closeSheet]);

  // Persist draft with debounce
  useEffect(() => {
    if (draftTimerRef.current) window.clearTimeout(draftTimerRef.current);
    draftTimerRef.current = window.setTimeout(() => {
      const payload = {
        type,
        text,
        item,
        issue,
        time,
        images,
        logsOn,
        logs,
      };
      if (!store.set("gf.draft", payload)) {
        store.set("gf.draft", { ...payload, images: [] });
      }
    }, 300);
    return () => {
      if (draftTimerRef.current) window.clearTimeout(draftTimerRef.current);
    };
  }, [type, text, item, issue, time, images, logsOn, logs]);

  // Logs helpers
  const appendLogLine = useCallback((logId: LogTypeId, message: string) => {
    const stamp = new Date().toISOString().slice(11, 23);
    const entry = `${stamp} [${logId}] ${message}`;
    setLogLines((prev) => {
      const next = [...prev, entry];
      if (next.length > 800) next.shift();
      return next;
    });
  }, []);

  const sampleLog = useCallback(
    (logId: LogTypeId) => {
      const nav = navigator as NavigatorExtended;
      const c = nav.connection || {};
      if (logId === "network") {
        appendLogLine(
          "network",
          `online=${navigator.onLine} type=${c.effectiveType || "n/a"} down=${c.downlink ?? "n/a"}Mbps rtt=${c.rtt ?? "n/a"}ms`,
        );
      } else if (logId === "display") {
        appendLogLine(
          "display",
          `viewport=${window.innerWidth}x${window.innerHeight} screen=${window.screen.width}x${window.screen.height} dpr=${window.devicePixelRatio} dark=${window.matchMedia("(prefers-color-scheme: dark)").matches}`,
        );
      } else if (logId === "storage" && navigator.storage?.estimate) {
        navigator.storage
          .estimate()
          .then((est) => {
            appendLogLine(
              "storage",
              `used=${Math.round((est.usage || 0) / 1048576)}MB quota=${Math.round((est.quota || 0) / 1048576)}MB`,
            );
          })
          .catch(() => {});
      }
    },
    [appendLogLine],
  );

  const stopLogType = useCallback(
    (id: LogTypeId) => {
      setLogActive((prev) => ({ ...prev, [id]: false }));
      if (id === "perf" && logTimersRef.current.perf) {
        window.clearInterval(logTimersRef.current.perf);
        logTimersRef.current.perf = undefined;
      }
      if (id === "storage" && logTimersRef.current.storage) {
        window.clearInterval(logTimersRef.current.storage);
        logTimersRef.current.storage = undefined;
      }
      appendLogLine(id, "recording stopped");
    },
    [appendLogLine],
  );

  const startLogType = useCallback(
    (id: LogTypeId) => {
      setLogActive((prev) => ({ ...prev, [id]: true }));
      appendLogLine(id, "recording started");
      sampleLog(id);

      if (id === "perf") {
        let last = performance.now();
        if (logTimersRef.current.perf) window.clearInterval(logTimersRef.current.perf);
        logTimersRef.current.perf = window.setInterval(() => {
          const now = performance.now();
          const lag = Math.max(0, now - last - 1000);
          last = now;
          const perfExt = performance as PerformanceExtended;
          const mem = perfExt.memory
            ? ` heap=${Math.round(perfExt.memory.usedJSHeapSize / 1048576)}MB`
            : "";
          appendLogLine("perf", `event-loop lag=${lag.toFixed(0)}ms${mem}`);
        }, 1000);
      } else if (id === "storage") {
        if (logTimersRef.current.storage) window.clearInterval(logTimersRef.current.storage);
        logTimersRef.current.storage = window.setInterval(() => sampleLog("storage"), 5000);
      } else if (id === "battery") {
        const nav = navigator as NavigatorExtended;
        if (!nav.getBattery) {
          appendLogLine("battery", "Battery status is not available in this browser.");
        } else {
          nav
            .getBattery()
            .then((b) => {
              const reportBattery = () =>
                appendLogLine(
                  "battery",
                  `level=${Math.round(b.level * 100)}% charging=${b.charging}`,
                );
              reportBattery();
              b.onlevelchange = () => {
                if (logActiveRef.current.battery) reportBattery();
              };
              b.onchargingchange = () => {
                if (logActiveRef.current.battery) reportBattery();
              };
            })
            .catch(() => appendLogLine("battery", "Battery status was blocked."));
        }
      }
    },
    [appendLogLine, sampleLog],
  );

  // Global event hooks for active log samplers
  useEffect(() => {
    const nav = navigator as NavigatorExtended;
    const onOnline = () => {
      if (logActiveRef.current.network) sampleLog("network");
    };
    const onOffline = () => {
      if (logActiveRef.current.network) sampleLog("network");
    };
    const onConnChange = () => {
      if (logActiveRef.current.network) sampleLog("network");
    };
    const onResize = () => {
      if (logActiveRef.current.display) sampleLog("display");
    };
    const onError = (e: ErrorEvent) => {
      if (logActiveRef.current.errors) {
        appendLogLine(
          "errors",
          `${e.message} (${(e.filename || "").split("/").pop()}:${e.lineno || 0})`,
        );
      }
    };
    const onRejection = (e: PromiseRejectionEvent) => {
      if (logActiveRef.current.errors) {
        const reason =
          e.reason && typeof e.reason === "object" && "message" in e.reason
            ? String((e.reason as { message: unknown }).message)
            : String(e.reason);
        appendLogLine("errors", `unhandled rejection: ${reason}`);
      }
    };

    window.addEventListener("online", onOnline);
    window.addEventListener("offline", onOffline);
    window.addEventListener("resize", onResize);
    window.addEventListener("error", onError);
    window.addEventListener("unhandledrejection", onRejection);
    nav.connection?.addEventListener?.("change", onConnChange);

    return () => {
      window.removeEventListener("online", onOnline);
      window.removeEventListener("offline", onOffline);
      window.removeEventListener("resize", onResize);
      window.removeEventListener("error", onError);
      window.removeEventListener("unhandledrejection", onRejection);
      nav.connection?.removeEventListener?.("change", onConnChange);
      if (logTimersRef.current.perf) window.clearInterval(logTimersRef.current.perf);
      if (logTimersRef.current.storage) window.clearInterval(logTimersRef.current.storage);
    };
  }, [appendLogLine, sampleLog]);

  const buildLogsSnapshot = useCallback(
    (extraLines?: string[]) => {
      const nav = navigator as NavigatorExtended;
      const c = nav.connection || {};
      const sysInfo = [
        "App: GAMURA Feedback 1.0",
        `Captured: ${new Date().toString()}`,
        `Platform: ${nav.platform || "n/a"}`,
        `User agent: ${nav.userAgent}`,
        `Language: ${nav.language}`,
        `Screen: ${window.screen.width}x${window.screen.height} @${window.devicePixelRatio}x`,
        `Viewport: ${window.innerWidth}x${window.innerHeight}`,
        `Online: ${nav.onLine}`,
        `Connection: ${c.effectiveType || "n/a"}`,
        `Device memory: ${nav.deviceMemory ?? "n/a"} GB`,
        `CPU cores: ${nav.hardwareConcurrency ?? "n/a"}`,
        `Appearance: ${window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light"}`,
      ].join("\n");
      const lines = extraLines ?? logLines;
      return sysInfo + (lines.length ? `\n\n${lines.join("\n")}` : "");
    },
    [logLines],
  );

  const navigateView = useCallback((nextView: ViewName) => {
    setView(nextView);
    if (nextView !== "logs" && nextView !== "aid") {
      setTabView(nextView);
    }
    setMenuOpen(false);
    window.scrollTo(0, 0);
  }, []);

  const clearErr = useCallback((field: string) => {
    setErrors((prev) => {
      if (!prev[field]) return prev;
      const copy = { ...prev };
      delete copy[field];
      return copy;
    });
  }, []);

  const handleToggleLogsSwitch = () => {
    if (logsOn && logs) {
      setLogsOn(false);
      setLogs(null);
      return;
    }
    if (store.get<boolean>("gf.policy", false)) {
      setLogs(buildLogsSnapshot());
      setLogsOn(true);
      showToast("Diagnostics attached");
      return;
    }
    setDontShowPolicyAgain(false);
    setSheet({ kind: "privacy" });
  };

  const handleFilePick = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    e.target.value = "";
    let totalCount = images.length + videos.length;
    const addedImages: string[] = [];
    const addedVideos: VideoAttachment[] = [];

    for (const file of files) {
      if (totalCount >= 6) {
        showToast("You can attach up to 6 files.");
        break;
      }
      if (file.type.startsWith("image/")) {
        try {
          const dataUrl = await readCompressedImage(file);
          addedImages.push(dataUrl);
          totalCount++;
        } catch {
          showToast(`Could not read ${file.name}`);
        }
      } else if (file.type.startsWith("video/")) {
        if (file.size > 100 * 1048576) {
          showToast(`${file.name} is over 100 MB.`);
          continue;
        }
        addedVideos.push({
          name: file.name,
          size: file.size,
          url: URL.createObjectURL(file),
        });
        totalCount++;
      } else {
        showToast("Only images and videos can be attached.");
      }
    }

    if (addedImages.length) setImages((prev) => [...prev, ...addedImages]);
    if (addedVideos.length) setVideos((prev) => [...prev, ...addedVideos]);
  };

  const handleOpenTimeSheet = () => {
    const base = time ? new Date(time) : new Date();
    const validBase = Number.isNaN(base.getTime()) ? new Date() : base;
    setTempDate(dstr(validBase));
    setTempTime(`${p2(validBase.getHours())}:${p2(validBase.getMinutes())}`);
    setTimeErr("");
    setSheet({ kind: "time" });
  };

  const handleConfirmTime = () => {
    if (!tempDate || !tempTime) {
      setTimeErr("Enter both a date and a time.");
      return;
    }
    const candidate = `${tempDate}T${tempTime}`;
    if (new Date(candidate) > new Date(Date.now() + 60000)) {
      setTimeErr("That time is in the future.");
      return;
    }
    setTime(candidate);
    clearErr("time");
    closeSheet();
  };

  const handleSend = () => {
    const nextErrors: Record<string, string> = {};
    if (text.trim().length < 10) {
      nextErrors.text = "Describe it in at least 10 characters.";
    }
    if (!item) {
      nextErrors.item = "Choose the service this is about.";
    }
    if (type === "issue") {
      if (item && !issue) {
        nextErrors.issue = "Choose what went wrong.";
      }
      if (!time) {
        nextErrors.time = "Choose when it happened.";
      } else if (new Date(time) > new Date(Date.now() + 60000)) {
        nextErrors.time = "That time is in the future.";
      }
    }
    const trimmedContact = contact.trim();
    if (trimmedContact && !validContact(trimmedContact)) {
      nextErrors.contact = "Enter a valid email address or phone number.";
    }

    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) {
      const firstRef =
        (nextErrors.text && errTextRef.current) ||
        (nextErrors.item && errItemRef.current) ||
        (nextErrors.issue && errIssueRef.current) ||
        (nextErrors.time && errTimeRef.current) ||
        (nextErrors.contact && errContactRef.current);
      if (firstRef) {
        firstRef.scrollIntoView({ block: "center", behavior: "smooth" });
      }
      setSendShake(false);
      requestAnimationFrame(() => setSendShake(true));
      window.setTimeout(() => setSendShake(false), 380);
      return;
    }

    const isIssue = type === "issue";
    const newReport: FeedbackReport = {
      id: makeReportId(),
      ts: new Date().toISOString(),
      type,
      text: text.trim(),
      item: item!,
      issue: isIssue ? issue : null,
      time: isIssue ? time : null,
      contact: trimmedContact,
      images: images.slice(),
      videos: videos.map((v) => ({ name: v.name, size: v.size })),
      logs: isIssue && logsOn ? logs : null,
    };

    const nextReports = [newReport, ...reports];
    let note = "";
    if (!store.set("gf.reports", nextReports)) {
      const reportNoImages: FeedbackReport = { ...newReport, images: [] };
      const fallbackReports = [reportNoImages, ...reports];
      if (!store.set("gf.reports", fallbackReports)) {
        showToast("This browser blocked saving. Copy the report text instead.");
        return;
      }
      setReports(fallbackReports);
      note = "Images were left out because storage is full.";
    } else {
      setReports(nextReports);
    }

    store.set("gf.contact", trimmedContact);
    videos.forEach((v) => {
      if (v.url) {
        try {
          URL.revokeObjectURL(v.url);
        } catch {
          // ignore
        }
      }
    });

    setText("");
    setItem(null);
    setIssue(null);
    setTime(null);
    setImages([]);
    setVideos([]);
    setLogsOn(false);
    setLogs(null);
    store.del("gf.draft");
    setErrors({});
    setSheet({ kind: "saved", reportId: newReport.id, note });
  };

  const handleFinishLogs = () => {
    LOG_TYPES.forEach((t) => {
      if (logActiveRef.current[t.id]) {
        stopLogType(t.id);
      }
    });
    const snapshot = buildLogsSnapshot();
    setLogs(snapshot);
    setLogsOn(true);
    showToast("Diagnostics attached to your report");
    navigateView("feedback");
  };

  const handleRunQuickCheck = async () => {
    setChecking(true);
    const out: QuickCheckRow[] = [];
    const add = (status: QuickCheckRow["status"], title: string, detail: string) =>
      out.push({ status, title, detail });

    if (navigator.onLine) {
      add("ok", "Connection", "You are online.");
    } else {
      add("warn", "Connection", "You are offline. Reports still save on this device.");
    }

    try {
      localStorage.setItem("gf.t", "1");
      localStorage.removeItem("gf.t");
      add("ok", "Saving", "Reports can be saved in this browser.");
    } catch {
      add("warn", "Saving", "Storage is blocked here. Copy reports before you leave this page.");
    }

    if (navigator.storage?.estimate) {
      try {
        const est = await navigator.storage.estimate();
        const free = (est.quota || 0) - (est.usage || 0);
        if (free > 50 * 1048576) {
          add("ok", "Storage", `${Math.round(free / 1048576)} MB available.`);
        } else {
          add("warn", "Storage", "Under 50 MB available. Delete old reports or free up space.");
        }
      } catch {
        add("info", "Storage", "Could not be read.");
      }
    } else {
      add("info", "Storage", "This browser does not report free space.");
    }

    const nav = navigator as NavigatorExtended;
    if (nav.getBattery) {
      try {
        const b = await nav.getBattery();
        const level = Math.round(b.level * 100);
        if (level >= 15 || b.charging) {
          add("ok", "Battery", `${level}%${b.charging ? " and charging" : ""}.`);
        } else {
          add("warn", "Battery", `${level}%. Charge soon so reports are not interrupted.`);
        }
      } catch {
        add("info", "Battery", "Could not be read.");
      }
    } else {
      add("info", "Battery", "Not reported by this browser.");
    }

    setCheckResults(out);
    setHasCheckedOnce(true);
    setChecking(false);
  };

  const formatReportText = (r: FeedbackReport) => {
    const s = SERVICES.find((x) => x.id === r.item);
    return [
      `GAMURA Feedback report ${r.id}`,
      `Type: ${r.type === "issue" ? "Issue" : "Suggestion"}`,
      `Service: ${s ? s.name : r.item}`,
      r.issue ? `Issue: ${r.issue}` : null,
      r.time ? `Happened: ${fmt(r.time)}` : null,
      `Sent: ${fmt(r.ts)}`,
      `Contact: ${r.contact || "not given"}`,
      "",
      "Description:",
      r.text,
      "",
      `Attachments: ${r.images.length} image(s), ${r.videos.length} video(s)${
        r.videos.length ? ` (${r.videos.map((v) => v.name).join(", ")})` : ""
      }`,
      r.logs ? `\n--- Diagnostics ---\n${r.logs}` : null,
    ]
      .filter((x) => x !== null)
      .join("\n");
  };

  const selectedService = SERVICES.find((s) => s.id === item) || null;
  const pushed = view === "logs" || view === "aid";
  const totalAttachments = images.length + videos.length;
  const filteredReports = reports.filter((r) => filter === "all" || r.type === filter);
  const logLineCount = logs ? logs.split("\n").length : 0;

  return (
    <div
      data-gf-theme={theme}
      className="gf-root min-h-screen bg-[var(--gf-bg)] text-[var(--gf-fg)] font-sans text-[17px] leading-[1.35] antialiased selection:bg-[var(--gf-accent-soft)] selection:text-[var(--gf-accent-ink)]"
    >
      {/* Sticky Apple Glass Navigation Bar */}
      <header
        className={`sticky top-0 z-20 bg-[var(--gf-glass)] backdrop-blur-xl border-b transition-colors duration-200 ${
          scrolled ? "border-[var(--gf-line)]" : "border-transparent"
        }`}
      >
        <div className="max-w-[560px] mx-auto px-4 h-12 grid grid-cols-[1fr_auto_1fr] items-center relative">
          <div className="justify-self-start flex items-center">
            {pushed ? (
              <button
                type="button"
                onClick={() => navigateView(tabView)}
                aria-label="Back"
                className="h-11 px-2 -ml-2 rounded-xl flex items-center gap-0.5 text-[var(--gf-accent)] font-medium text-[16px] hover:bg-black/5 dark:hover:bg-white/5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Glyph name="back" className="w-6 h-6" />
                <span>Back</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={onBackAbout}
                aria-label="Back to GAMURA About"
                className="h-11 px-2 -ml-2 rounded-xl flex items-center gap-0.5 text-[var(--gf-accent)] font-medium text-[15px] hover:bg-black/5 dark:hover:bg-white/5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Glyph name="back" className="w-5 h-5" />
                <span>About</span>
              </button>
            )}
          </div>

          <div
            className={`text-center font-semibold text-[17px] whitespace-nowrap overflow-hidden text-ellipsis transition-opacity duration-200 ${
              scrolled || pushed ? "opacity-100" : "opacity-0 pointer-events-none"
            }`}
          >
            {TITLES[view]}
          </div>

          <div ref={menuWrapRef} className="justify-self-end relative">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setMenuOpen((prev) => !prev);
              }}
              aria-label="More options"
              aria-haspopup="menu"
              aria-expanded={menuOpen}
              className="w-11 h-11 -mr-2 rounded-xl grid place-items-center text-[var(--gf-fg)] hover:bg-black/5 dark:hover:bg-white/5 transition-colors cursor-pointer"
            >
              <Glyph name="more" className="w-6 h-6" />
            </button>

            {menuOpen && (
              <div
                role="menu"
                className="absolute right-0 top-[46px] min-w-[236px] bg-[var(--gf-surface)] rounded-[14px] shadow-[var(--gf-shadow)] p-1.5 z-30 border border-[var(--gf-line)]"
              >
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => navigateView("logs")}
                  className="flex w-full items-center gap-3 p-3 rounded-[10px] text-left text-[16px] hover:bg-[var(--gf-field)] transition-colors cursor-pointer"
                >
                  <Glyph name="pulse" className="w-6 h-6" />
                  <span>Logs</span>
                </button>
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => navigateView("aid")}
                  className="flex w-full items-center gap-3 p-3 rounded-[10px] text-left text-[16px] hover:bg-[var(--gf-field)] transition-colors cursor-pointer"
                >
                  <Glyph name="aid" className="w-6 h-6" />
                  <span>First aid</span>
                </button>
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    const nextTheme: Record<ThemeMode, ThemeMode> = {
                      auto: "light",
                      light: "dark",
                      dark: "auto",
                    };
                    const updated = nextTheme[theme];
                    setTheme(updated);
                    store.set("gf.theme", updated);
                  }}
                  className="flex w-full items-center gap-3 p-3 rounded-[10px] text-left text-[16px] hover:bg-[var(--gf-field)] transition-colors cursor-pointer"
                >
                  <Glyph name="sun" className="w-6 h-6" />
                  <span>Appearance</span>
                  <small className="ml-auto text-[var(--gf-muted)] text-[14px] capitalize">
                    {theme}
                  </small>
                </button>
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setMenuOpen(false);
                    setSheet({ kind: "about" });
                  }}
                  className="flex w-full items-center gap-3 p-3 rounded-[10px] text-left text-[16px] hover:bg-[var(--gf-field)] transition-colors cursor-pointer"
                >
                  <Glyph name="info" className="w-6 h-6" />
                  <span>About Feedback</span>
                </button>
                <div className="my-1 border-t border-[var(--gf-line)]" />
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setMenuOpen(false);
                    onBackHome();
                  }}
                  className="flex w-full items-center gap-3 p-3 rounded-[10px] text-left text-[15px] text-[var(--gf-accent-ink)] font-medium hover:bg-[var(--gf-field)] transition-colors cursor-pointer"
                >
                  <Glyph name="back" className="w-5 h-5" />
                  <span>Return to GAMURA Home</span>
                </button>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Main Content Shell */}
      <main className="max-w-[560px] mx-auto px-4 pt-2.5 pb-28">
        {/* FEEDBACK TAB VIEW */}
        {view === "feedback" && (
          <section aria-label="Send Feedback">
            <div className="flex items-center gap-3.5 mt-1 mb-4.5">
              <FeedbackLogoMark />
              <div>
                <h1 className="text-[30px] leading-[1.1] font-bold tracking-[-0.02em] m-0 [text-wrap:balance]">
                  GAMURA Feedback
                </h1>
                <p className="mt-1 mb-0 text-[var(--gf-muted)] text-[15px]">
                  Services &amp; Feedback
                </p>
              </div>
            </div>

            {!bannerOff && (
              <div className="flex gap-2.5 items-start bg-[var(--gf-accent-soft)] text-[var(--gf-accent-ink)] rounded-[14px] py-3 px-3 pl-4 text-[15px] mb-4">
                <p className="m-0 flex-1">
                  Report a problem every time you see it. Clear reports get fixed faster.
                </p>
                <button
                  type="button"
                  aria-label="Dismiss tip"
                  onClick={() => {
                    store.set("gf.bannerOff", true);
                    setBannerOff(true);
                  }}
                  className="w-6 h-6 rounded-full bg-[#787880]/20 text-[var(--gf-muted)] grid place-items-center shrink-0 cursor-pointer"
                >
                  <Glyph name="x" className="w-3.5 h-3.5" />
                </button>
              </div>
            )}

            {/* Sliding Segmented Control: Issues / Suggestions */}
            <div
              role="radiogroup"
              aria-label="Report type"
              className="grid grid-cols-2 bg-[var(--gf-field)] rounded-[10px] p-0.5 relative mb-4"
            >
              <span
                aria-hidden="true"
                className={`absolute top-0.5 bottom-0.5 left-0.5 w-[calc(50%-2px)] bg-[var(--gf-surface)] rounded-[8px] shadow-[0_1px_3px_rgba(0,0,0,0.18)] transition-transform duration-250 ease-out ${
                  type === "issue" ? "translate-x-0" : "translate-x-full"
                }`}
              />
              <button
                type="button"
                role="radio"
                aria-checked={type === "issue"}
                onClick={() => {
                  if (type === "issue") return;
                  setType("issue");
                }}
                className="relative z-10 h-[34px] text-[14px] font-semibold rounded-[8px] cursor-pointer whitespace-nowrap"
              >
                Issues
              </button>
              <button
                type="button"
                role="radio"
                aria-checked={type === "suggestion"}
                onClick={() => {
                  if (type === "suggestion") return;
                  setType("suggestion");
                  setErrors((prev) => {
                    const copy = { ...prev };
                    delete copy.issue;
                    delete copy.time;
                    return copy;
                  });
                }}
                className="relative z-10 h-[34px] text-[14px] font-semibold rounded-[8px] cursor-pointer whitespace-nowrap"
              >
                Suggestions
              </button>
            </div>

            {/* Description & Attachments Box */}
            <div
              className={`bg-[var(--gf-surface)] rounded-[14px] overflow-hidden px-4 pt-3.5 pb-3 ${
                errors.text ? "outline outline-[1.5px] outline-[var(--gf-danger)]" : ""
              }`}
            >
              <textarea
                rows={6}
                maxLength={1000}
                value={text}
                aria-label="Describe your report"
                placeholder={type === "issue" ? PH_ISSUE : PH_SUGGESTION}
                onChange={(e) => {
                  const nextVal = e.target.value;
                  setText(nextVal);
                  if (nextVal.trim().length >= 10) clearErr("text");
                }}
                className="w-full border-0 bg-transparent resize-none outline-none leading-[1.35] min-h-[132px] block placeholder:text-[var(--gf-muted)] placeholder:opacity-85"
              />
              <div className="text-right text-[var(--gf-muted)] text-[12px] tabular-nums pb-2 border-b border-[var(--gf-line)]">
                {text.length}/1000
              </div>
              <div className="flex items-center gap-2.5 flex-wrap pt-3">
                {images.map((src, idx) => (
                  <div
                    key={`img-${idx}`}
                    className="relative w-16 h-16 rounded-[10px] bg-[var(--gf-field)] grid place-items-center"
                  >
                    <img
                      src={src}
                      alt={`Attachment ${idx + 1}`}
                      className="w-full h-full object-cover rounded-[10px]"
                    />
                    <button
                      type="button"
                      aria-label={`Remove image ${idx + 1}`}
                      onClick={() => setImages((prev) => prev.filter((_, i) => i !== idx))}
                      className="absolute -top-[7px] -right-[7px] w-[22px] h-[22px] rounded-full border-2 border-[var(--gf-surface)] bg-[var(--gf-danger)] text-white grid place-items-center cursor-pointer"
                    >
                      <Glyph name="minus" className="w-3 h-3 stroke-[2.6]" />
                    </button>
                  </div>
                ))}

                {videos.map((vid, idx) => (
                  <div
                    key={`vid-${idx}`}
                    className="relative w-16 h-16 rounded-[10px] bg-[var(--gf-field)] grid place-items-center text-center text-[var(--gf-muted)] text-[10px] p-1 leading-[1.1]"
                  >
                    <div className="overflow-hidden w-full">
                      <Glyph name="film" className="w-[22px] h-[22px] block mx-auto mb-0.5" />
                      <span className="block truncate">
                        {vid.name.length > 12 ? `${vid.name.slice(0, 11)}…` : vid.name}
                      </span>
                    </div>
                    <button
                      type="button"
                      aria-label={`Remove video ${idx + 1}`}
                      onClick={() => {
                        if (vid.url) {
                          try {
                            URL.revokeObjectURL(vid.url);
                          } catch {
                            // ignore
                          }
                        }
                        setVideos((prev) => prev.filter((_, i) => i !== idx));
                      }}
                      className="absolute -top-[7px] -right-[7px] w-[22px] h-[22px] rounded-full border-2 border-[var(--gf-surface)] bg-[var(--gf-danger)] text-white grid place-items-center cursor-pointer"
                    >
                      <Glyph name="minus" className="w-3 h-3 stroke-[2.6]" />
                    </button>
                  </div>
                ))}

                {totalAttachments < 6 && (
                  <button
                    type="button"
                    aria-label="Add an image or short video"
                    onClick={() => fileInputRef.current?.click()}
                    className="w-16 h-16 rounded-[10px] border-[1.5px] border-dashed border-[var(--gf-muted)] bg-transparent text-[var(--gf-muted)] grid place-items-center hover:opacity-80 transition-opacity cursor-pointer"
                  >
                    <Glyph name="plus" className="w-[30px] h-[30px] stroke-[1.4]" />
                  </button>
                )}

                {totalAttachments === 0 && (
                  <span className="text-[var(--gf-muted)] text-[15px]">
                    Add an image or short video
                  </span>
                )}
              </div>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*,video/*"
                multiple
                onChange={handleFilePick}
                className="hidden"
              />
            </div>
            {errors.text && (
              <div ref={errTextRef} className="text-[var(--gf-danger)] text-[13px] mt-1.5 mx-4">
                {errors.text}
              </div>
            )}

            {/* Grouped Pickers: Select item / Select issue / Time */}
            <div className="h-4" />
            <div className="bg-[var(--gf-surface)] rounded-[14px] overflow-hidden">
              <button
                type="button"
                onClick={() => setSheet({ kind: "item" })}
                className="flex items-center gap-3 min-h-[52px] px-4 w-full text-left cursor-pointer hover:bg-black/[0.02] dark:hover:bg-white/[0.03] transition-colors"
              >
                <span className="flex-1 min-w-0">Select item</span>
                <span
                  className={`text-right min-w-0 overflow-hidden text-ellipsis whitespace-nowrap max-w-[60%] ${
                    errors.item
                      ? "text-[var(--gf-danger)]"
                      : selectedService
                        ? "text-[var(--gf-fg)]"
                        : "text-[var(--gf-muted)]"
                  }`}
                >
                  {selectedService ? selectedService.name : "Required"}
                </span>
                <Glyph name="chev" className="w-4 h-4 text-[var(--gf-muted)] opacity-70" />
              </button>

              {type === "issue" && (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      if (!item) {
                        showToast("Select an item first.");
                        return;
                      }
                      setSheet({ kind: "issue" });
                    }}
                    className="flex items-center gap-3 min-h-[52px] px-4 w-full text-left border-t border-[var(--gf-line)] cursor-pointer hover:bg-black/[0.02] dark:hover:bg-white/[0.03] transition-colors"
                  >
                    <span className="flex-1 min-w-0">Select issue</span>
                    <span
                      className={`text-right min-w-0 overflow-hidden text-ellipsis whitespace-nowrap max-w-[60%] ${
                        errors.issue
                          ? "text-[var(--gf-danger)]"
                          : issue
                            ? "text-[var(--gf-fg)]"
                            : "text-[var(--gf-muted)]"
                      }`}
                    >
                      {issue || "Required"}
                    </span>
                    <Glyph name="chev" className="w-4 h-4 text-[var(--gf-muted)] opacity-70" />
                  </button>

                  <button
                    type="button"
                    onClick={handleOpenTimeSheet}
                    className="flex items-center gap-3 min-h-[52px] px-4 w-full text-left border-t border-[var(--gf-line)] cursor-pointer hover:bg-black/[0.02] dark:hover:bg-white/[0.03] transition-colors"
                  >
                    <span className="flex-1 min-w-0">Time</span>
                    <span
                      className={`text-right min-w-0 overflow-hidden text-ellipsis whitespace-nowrap max-w-[60%] ${
                        errors.time
                          ? "text-[var(--gf-danger)]"
                          : time
                            ? "text-[var(--gf-fg)]"
                            : "text-[var(--gf-muted)]"
                      }`}
                    >
                      {time ? fmt(time) : "Required"}
                    </span>
                    <Glyph name="chev" className="w-4 h-4 text-[var(--gf-muted)] opacity-70" />
                  </button>
                </>
              )}
            </div>

            {errors.item && (
              <div ref={errItemRef} className="text-[var(--gf-danger)] text-[13px] mt-1.5 mx-4">
                {errors.item}
              </div>
            )}
            {errors.issue && (
              <div ref={errIssueRef} className="text-[var(--gf-danger)] text-[13px] mt-1.5 mx-4">
                {errors.issue}
              </div>
            )}
            {errors.time && (
              <div ref={errTimeRef} className="text-[var(--gf-danger)] text-[13px] mt-1.5 mx-4">
                {errors.time}
              </div>
            )}

            {/* Contact Field */}
            <div className="h-4" />
            <div
              className={`bg-[var(--gf-surface)] rounded-[14px] overflow-hidden px-4 flex items-center min-h-[52px] ${
                errors.contact ? "outline outline-[1.5px] outline-[var(--gf-danger)]" : ""
              }`}
            >
              <input
                type="text"
                inputMode="email"
                autoComplete="email"
                value={contact}
                placeholder="Phone number/Email"
                aria-label="Phone number or email"
                onChange={(e) => {
                  setContact(e.target.value);
                  clearErr("contact");
                }}
                onBlur={() => store.set("gf.contact", contact.trim())}
                className="w-full border-0 bg-transparent outline-none h-[50px] placeholder:text-[var(--gf-muted)] placeholder:opacity-85"
              />
            </div>
            {errors.contact && (
              <div ref={errContactRef} className="text-[var(--gf-danger)] text-[13px] mt-1.5 mx-4">
                {errors.contact}
              </div>
            )}
            <div className="text-[var(--gf-muted)] text-[13px] mt-1.5 mx-4">
              Optional. Used only to reply about this report.
            </div>

            {/* Add Logs Switch + Manage Diagnostics Row */}
            {type === "issue" && (
              <>
                <div className="h-4" />
                <div className="bg-[var(--gf-surface)] rounded-[14px] overflow-hidden">
                  <div className="flex items-center gap-3 min-h-[52px] px-4 w-full">
                    <span className="flex-1 min-w-0">Add logs</span>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={logsOn && Boolean(logs)}
                      aria-label="Add logs"
                      onClick={handleToggleLogsSwitch}
                      className={`w-[51px] h-[31px] rounded-2xl relative transition-colors duration-200 shrink-0 cursor-pointer ${
                        logsOn && Boolean(logs) ? "bg-[var(--gf-accent)]" : "bg-[var(--gf-field)]"
                      }`}
                    >
                      <span
                        className={`block absolute top-0.5 left-0.5 w-[27px] h-[27px] rounded-full bg-white shadow-[0_2px_4px_rgba(0,0,0,0.25)] transition-transform duration-200 ${
                          logsOn && Boolean(logs) ? "translate-x-5" : "translate-x-0"
                        }`}
                      />
                    </button>
                  </div>

                  {logsOn && logs && (
                    <button
                      type="button"
                      onClick={() => navigateView("logs")}
                      className="flex items-center gap-3 min-h-[52px] px-4 w-full text-left border-t border-[var(--gf-line)] cursor-pointer hover:bg-black/[0.02] dark:hover:bg-white/[0.03] transition-colors"
                    >
                      <span className="flex-1 min-w-0">
                        Diagnostics attached · {logLineCount} lines
                      </span>
                      <span className="text-[var(--gf-accent-ink)] font-medium shrink-0">
                        Manage
                      </span>
                      <Glyph name="chev" className="w-4 h-4 text-[var(--gf-muted)] opacity-70" />
                    </button>
                  )}
                </div>
              </>
            )}

            <div className="mt-6">
              <button
                type="button"
                onClick={handleSend}
                className={`flex items-center justify-center gap-2 w-full h-[52px] rounded-[14px] bg-[var(--gf-accent)] text-[var(--gf-on-accent)] font-semibold text-[17px] active:brightness-90 transition-all cursor-pointer ${
                  sendShake ? "animate-gf-shake" : ""
                }`}
              >
                Send
              </button>
            </div>
          </section>
        )}

        {/* SERVICES TAB VIEW */}
        {view === "services" && (
          <section aria-label="Services">
            <div className="mt-1.5 mb-4.5">
              <h1 className="text-[34px] leading-[1.1] font-bold tracking-[-0.02em] m-0 [text-wrap:balance]">
                Services
              </h1>
              <p className="mt-1 mb-0 text-[var(--gf-muted)] text-[15px]">
                Pick a GAMURA service to report on.
              </p>
            </div>

            <div className="bg-[var(--gf-surface)] rounded-[14px] overflow-hidden">
              {SERVICES.map((s, idx) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => {
                    if (item !== s.id) {
                      setItem(s.id);
                      setIssue(null);
                    }
                    clearErr("item");
                    navigateView("feedback");
                    showToast(`${s.name} selected`);
                  }}
                  className={`flex items-center gap-3.5 w-full py-3 px-4 text-left cursor-pointer hover:bg-black/[0.02] dark:hover:bg-white/[0.03] transition-colors ${
                    idx > 0 ? "border-t border-[var(--gf-line)]" : ""
                  }`}
                >
                  <span
                    className={`w-11 h-11 rounded-[11px] grid place-items-center text-white shrink-0 bg-gradient-to-br ${s.gradient}`}
                  >
                    <Glyph name={s.icon} className="w-[23px] h-[23px]" />
                  </span>
                  <span className="flex-1 min-w-0">
                    <b className="block font-semibold">{s.name}</b>
                    <small className="block text-[var(--gf-muted)] text-[14px]">{s.desc}</small>
                  </span>
                  <Glyph name="chev" className="w-4 h-4 text-[var(--gf-muted)] opacity-70" />
                </button>
              ))}
            </div>
          </section>
        )}

        {/* MY REPORTS TAB VIEW */}
        {view === "reports" && (
          <section aria-label="My reports">
            <div className="mt-1.5 mb-4.5">
              <h1 className="text-[34px] leading-[1.1] font-bold tracking-[-0.02em] m-0 [text-wrap:balance]">
                My reports
              </h1>
              <p className="mt-1 mb-0 text-[var(--gf-muted)] text-[15px]">
                {reports.length
                  ? `${reports.length} saved on this device.`
                  : "Saved on this device."}
              </p>
            </div>

            {reports.length > 0 && (
              <div
                role="radiogroup"
                aria-label="Filter reports"
                className="grid grid-cols-3 bg-[var(--gf-field)] rounded-[10px] p-0.5 relative mb-4"
              >
                <span
                  aria-hidden="true"
                  className={`absolute top-0.5 bottom-0.5 left-0.5 w-[calc(33.3333%-1.33px)] bg-[var(--gf-surface)] rounded-[8px] shadow-[0_1px_3px_rgba(0,0,0,0.18)] transition-transform duration-250 ease-out ${
                    filter === "all"
                      ? "translate-x-0"
                      : filter === "issue"
                        ? "translate-x-full"
                        : "translate-x-[200%]"
                  }`}
                />
                {(["all", "issue", "suggestion"] as ReportFilter[]).map((f) => (
                  <button
                    key={f}
                    type="button"
                    role="radio"
                    aria-checked={filter === f}
                    onClick={() => setFilter(f)}
                    className="relative z-10 h-[34px] text-[14px] font-semibold rounded-[8px] cursor-pointer whitespace-nowrap"
                  >
                    {f === "all" ? "All" : f === "issue" ? "Issues" : "Suggestions"}
                  </button>
                ))}
              </div>
            )}

            {filteredReports.length === 0 ? (
              <div className="grid justify-items-center text-center gap-2.5 py-20 px-6 text-[var(--gf-muted)]">
                <Glyph name="bubble" className="w-14 h-14 stroke-[1.2] opacity-60" />
                <b className="text-[var(--gf-fg)] text-[19px]">
                  {reports.length ? "Nothing here" : "No reports yet"}
                </b>
                <p className="m-0 max-w-[30ch]">
                  {reports.length
                    ? "No reports match this filter."
                    : "Reports you send show up here."}
                </p>
              </div>
            ) : (
              <div className="bg-[var(--gf-surface)] rounded-[14px] overflow-hidden">
                {filteredReports.map((r, idx) => {
                  const s = SERVICES.find((x) => x.id === r.item);
                  return (
                    <button
                      key={r.id}
                      type="button"
                      onClick={() => {
                        setDeleteArmed(false);
                        setSheet({ kind: "detail", report: r });
                      }}
                      className={`flex gap-3 w-full py-3.5 px-4 text-left items-start cursor-pointer hover:bg-black/[0.02] dark:hover:bg-white/[0.03] transition-colors ${
                        idx > 0 ? "border-t border-[var(--gf-line)]" : ""
                      }`}
                    >
                      <span
                        className={`w-9 h-9 rounded-full grid place-items-center shrink-0 ${
                          r.type === "issue"
                            ? "bg-[#d70015]/12 text-[var(--gf-danger)]"
                            : "bg-[var(--gf-accent-soft)] text-[var(--gf-accent-ink)]"
                        }`}
                      >
                        <Glyph
                          name={r.type === "issue" ? "bug" : "bulb"}
                          className="w-[19px] h-[19px]"
                        />
                      </span>
                      <span className="flex-1 min-w-0">
                        <b className="block font-semibold">
                          {r.issue || (s ? s.name : "Suggestion")}
                        </b>
                        <span className="block text-[var(--gf-muted)] text-[13px]">
                          {s ? s.name : r.item} · {fmt(r.ts)}
                        </span>
                        <p className="text-[var(--gf-muted)] text-[15px] mt-1 mb-0 line-clamp-2">
                          {r.text}
                        </p>
                      </span>
                      <Glyph
                        name="chev"
                        className="w-4 h-4 text-[var(--gf-muted)] opacity-70 self-center"
                      />
                    </button>
                  );
                })}
              </div>
            )}
          </section>
        )}

        {/* LOGS PUSHED VIEW */}
        {view === "logs" && (
          <section aria-label="Logs">
            <div className="mt-1.5 mb-4.5">
              <h1 className="text-[34px] leading-[1.1] font-bold tracking-[-0.02em] m-0 [text-wrap:balance]">
                Logs
              </h1>
              <p className="mt-1 mb-0 text-[var(--gf-muted)] text-[15px]">
                Record what happens on this device while you reproduce a problem.
              </p>
            </div>

            <div className="text-[13px] uppercase tracking-[0.05em] text-[var(--gf-muted)] mb-2 mx-4">
              Log types
            </div>
            <div className="bg-[var(--gf-surface)] rounded-[14px] overflow-hidden">
              {LOG_TYPES.map((t, idx) => {
                const count = logLines.filter((l) => l.includes(`[${t.id}]`)).length;
                const active = logActive[t.id];
                return (
                  <div
                    key={t.id}
                    className={`flex items-center gap-3 min-h-[52px] py-2.5 px-4 ${
                      idx > 0 ? "border-t border-[var(--gf-line)]" : ""
                    }`}
                  >
                    <span className="flex-1 min-w-0">
                      <span className="block">{t.name}</span>
                      <small className="block text-[var(--gf-muted)] text-[13px]">
                        {t.desc} · <span className="tabular-nums">{count}</span> lines
                      </small>
                    </span>
                    <button
                      type="button"
                      onClick={() => (active ? stopLogType(t.id) : startLogType(t.id))}
                      className={`rounded-full py-2 px-4.5 min-w-[76px] font-semibold text-[15px] transition-colors shrink-0 whitespace-nowrap cursor-pointer ${
                        active
                          ? "bg-[var(--gf-accent)] text-[var(--gf-on-accent)]"
                          : "bg-[var(--gf-accent-soft)] text-[var(--gf-accent-ink)]"
                      }`}
                    >
                      {active ? "Stop" : "Start"}
                    </button>
                  </div>
                );
              })}
            </div>

            <div className="text-[13px] uppercase tracking-[0.05em] text-[var(--gf-muted)] mt-6 mb-2 mx-4">
              How to generate logs
            </div>
            <ol className="m-0 pl-9 pr-4 text-[var(--gf-muted)] text-[15px] list-decimal space-y-1">
              <li>Tap Start on the log types that match your problem.</li>
              <li>Reproduce the issue you ran into.</li>
              <li>Come back here and tap Finish and attach.</li>
            </ol>

            <div className="mt-6">
              <button
                type="button"
                onClick={handleFinishLogs}
                className="flex items-center justify-center gap-2 w-full h-[52px] rounded-[14px] bg-[var(--gf-accent)] text-[var(--gf-on-accent)] font-semibold text-[17px] active:brightness-90 transition-all cursor-pointer"
              >
                Finish and attach
              </button>
              <button
                type="button"
                onClick={() => {
                  setLogLines([]);
                  showToast("Recorded lines cleared");
                }}
                className="block mx-auto mt-3.5 text-[var(--gf-accent-ink)] font-semibold text-[16px] cursor-pointer"
              >
                Clear recorded lines
              </button>
            </div>
          </section>
        )}

        {/* FIRST AID PUSHED VIEW */}
        {view === "aid" && (
          <section aria-label="First aid">
            <div className="mt-1.5 mb-4.5">
              <h1 className="text-[34px] leading-[1.1] font-bold tracking-[-0.02em] m-0 [text-wrap:balance]">
                First aid
              </h1>
              <p className="mt-1 mb-0 text-[var(--gf-muted)] text-[15px]">
                Check this device and fix common problems.
              </p>
            </div>

            <button
              type="button"
              disabled={checking}
              onClick={handleRunQuickCheck}
              className="flex items-center justify-center gap-2 w-full h-[52px] rounded-[14px] bg-[var(--gf-accent)] text-[var(--gf-on-accent)] font-semibold text-[17px] disabled:opacity-55 active:brightness-90 transition-all cursor-pointer"
            >
              {checking
                ? "Checking…"
                : hasCheckedOnce
                  ? "Run quick check again"
                  : "Run quick check"}
            </button>

            {checkResults && (
              <div className="mt-4 bg-[var(--gf-surface)] rounded-[14px] overflow-hidden">
                {checkResults.map((row, idx) => (
                  <div
                    key={row.title}
                    className={`flex gap-3 items-start py-3 px-4 ${
                      idx > 0 ? "border-t border-[var(--gf-line)]" : ""
                    }`}
                  >
                    <Glyph
                      name={row.status === "ok" ? "check" : "info"}
                      className={`w-[22px] h-[22px] mt-0.5 ${
                        row.status === "ok"
                          ? "text-[var(--gf-ok)]"
                          : row.status === "warn"
                            ? "text-[var(--gf-warn)]"
                            : "text-[var(--gf-muted)]"
                      }`}
                    />
                    <span>
                      <b className="block font-semibold">{row.title}</b>
                      <small className="text-[var(--gf-muted)] text-[14px]">{row.detail}</small>
                    </span>
                  </div>
                ))}
              </div>
            )}

            <div className="text-[13px] uppercase tracking-[0.05em] text-[var(--gf-muted)] mt-6 mb-2 mx-4">
              Common problems
            </div>
            <div className="space-y-3">
              <details className="bg-[var(--gf-surface)] rounded-[12px] py-2.5 px-3.5">
                <summary className="font-medium cursor-pointer">Send does nothing</summary>
                <p className="text-[var(--gf-muted)] text-[15px] mt-2 mb-0">
                  A red message under a field means that field needs attention. Description needs at
                  least 10 characters, and item, issue and time are required for issues.
                </p>
              </details>
              <details className="bg-[var(--gf-surface)] rounded-[12px] py-2.5 px-3.5">
                <summary className="font-medium cursor-pointer">
                  An attachment will not add
                </summary>
                <p className="text-[var(--gf-muted)] text-[15px] mt-2 mb-0">
                  You can add up to 6 files. Images are shrunk and saved with the report. Videos up
                  to 100 MB are listed by name only, so attach them when you share the report.
                </p>
              </details>
              <details className="bg-[var(--gf-surface)] rounded-[12px] py-2.5 px-3.5">
                <summary className="font-medium cursor-pointer">My reports are missing</summary>
                <p className="text-[var(--gf-muted)] text-[15px] mt-2 mb-0">
                  Reports live in this browser. Private windows and cleared site data remove them,
                  so copy a report from its detail screen to keep a backup.
                </p>
              </details>
            </div>

            <div className="text-[13px] uppercase tracking-[0.05em] text-[var(--gf-muted)] mt-6 mb-2 mx-4">
              Reset
            </div>
            <div className="bg-[var(--gf-surface)] rounded-[14px] overflow-hidden">
              <button
                type="button"
                onClick={() => {
                  videos.forEach((v) => {
                    if (v.url) {
                      try {
                        URL.revokeObjectURL(v.url);
                      } catch {
                        // ignore
                      }
                    }
                  });
                  setText("");
                  setItem(null);
                  setIssue(null);
                  setTime(null);
                  setImages([]);
                  setVideos([]);
                  setLogsOn(false);
                  setLogs(null);
                  store.del("gf.draft");
                  setErrors({});
                  showToast("Draft cleared");
                }}
                className="flex items-center gap-3 min-h-[52px] px-4 w-full text-left cursor-pointer hover:bg-black/[0.02] dark:hover:bg-white/[0.03] transition-colors"
              >
                <span className="flex-1 min-w-0">Clear unsent draft</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  if (!deleteAllArmed) {
                    setDeleteAllArmed(true);
                    if (deleteAllTimerRef.current) window.clearTimeout(deleteAllTimerRef.current);
                    deleteAllTimerRef.current = window.setTimeout(() => {
                      setDeleteAllArmed(false);
                    }, 4000);
                    return;
                  }
                  if (deleteAllTimerRef.current) window.clearTimeout(deleteAllTimerRef.current);
                  setDeleteAllArmed(false);
                  store.del("gf.reports");
                  setReports([]);
                  showToast("All reports deleted");
                }}
                className="flex items-center gap-3 min-h-[52px] px-4 w-full text-left border-t border-[var(--gf-line)] cursor-pointer hover:bg-black/[0.02] dark:hover:bg-white/[0.03] transition-colors"
              >
                <span className="flex-1 min-w-0 text-[var(--gf-danger)]">
                  {deleteAllArmed ? "Tap again to delete every report" : "Delete all reports"}
                </span>
              </button>
            </div>
          </section>
        )}
      </main>

      {/* Bottom Glass Tab Bar */}
      {!pushed && (
        <nav
          aria-label="Main"
          className="fixed left-0 right-0 bottom-0 z-20 bg-[var(--gf-glass)] backdrop-blur-xl border-t border-[var(--gf-line)]"
        >
          <div className="max-w-[560px] mx-auto px-4 grid grid-cols-3">
            {(
              [
                { id: "feedback", label: "Feedback", icon: "bubble" },
                { id: "services", label: "Services", icon: "grid" },
                { id: "reports", label: "My reports", icon: "tray" },
              ] as const
            ).map((tab) => {
              const active = tabView === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  aria-current={active ? "page" : "false"}
                  onClick={() => navigateView(tab.id)}
                  className={`grid justify-items-center gap-0.5 pt-2 pb-1.5 text-[11px] font-medium relative cursor-pointer ${
                    active ? "text-[var(--gf-accent)]" : "text-[var(--gf-muted)]"
                  }`}
                >
                  <Glyph name={tab.icon} className="w-[26px] h-[26px]" />
                  <span>{tab.label}</span>
                  {tab.id === "reports" && reports.length > 0 && (
                    <span className="absolute top-1 left-[calc(50%+8px)] min-w-[18px] h-[18px] px-[5px] rounded-[9px] bg-[var(--gf-danger)] text-white text-[11px] font-semibold grid place-items-center tabular-nums">
                      {reports.length}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </nav>
      )}

      {/* Bottom Sheet Modal Layer */}
      {sheet && (
        <div className="fixed inset-0 z-50">
          <div
            onClick={closeSheet}
            className={`absolute inset-0 bg-black/45 transition-opacity duration-250 ${
              sheetVisible ? "opacity-100" : "opacity-0"
            }`}
          />
          <div
            role="dialog"
            aria-modal="true"
            className={`absolute left-1/2 bottom-0 w-[min(100%,560px)] max-h-[88%] overflow-auto bg-[var(--gf-surface)] rounded-t-[22px] pt-2 px-4 pb-5 transition-transform duration-300 ease-out ${
              sheetVisible ? "-translate-x-1/2 translate-y-0" : "-translate-x-1/2 translate-y-full"
            }`}
          >
            <div className="w-[38px] h-[5px] rounded-[3px] bg-[var(--gf-line)] mx-auto mt-1 mb-3" />

            {/* Select Item Sheet */}
            {sheet.kind === "item" && (
              <>
                <h3 className="text-center text-[17px] font-semibold mt-0 mb-3.5">Select item</h3>
                <div className="grid">
                  {SERVICES.map((s, idx) => (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => {
                        if (item !== s.id) {
                          setItem(s.id);
                          setIssue(null);
                        }
                        clearErr("item");
                        closeSheet();
                      }}
                      className={`flex items-center gap-3 py-3 px-1 w-full text-left rounded-[10px] cursor-pointer hover:bg-black/[0.02] dark:hover:bg-white/[0.03] ${
                        idx > 0 ? "border-t border-[var(--gf-line)]" : ""
                      }`}
                    >
                      <span
                        className={`w-11 h-11 rounded-[11px] grid place-items-center text-white shrink-0 bg-gradient-to-br ${s.gradient}`}
                      >
                        <Glyph name={s.icon} className="w-[23px] h-[23px]" />
                      </span>
                      <span className="flex-1 min-w-0">
                        <b className="block font-medium">{s.name}</b>
                        <small className="block text-[var(--gf-muted)] text-[14px]">{s.desc}</small>
                      </span>
                      {item === s.id && (
                        <Glyph name="check" className="w-[22px] h-[22px] text-[var(--gf-accent)]" />
                      )}
                    </button>
                  ))}
                </div>
              </>
            )}

            {/* Select Issue Sheet */}
            {sheet.kind === "issue" && (
              <>
                <h3 className="text-center text-[17px] font-semibold mt-0 mb-3.5">Select issue</h3>
                <div className="grid">
                  {(ISSUES[item || "other"] || ISSUES.other).map((issueName, idx) => (
                    <button
                      key={issueName}
                      type="button"
                      onClick={() => {
                        setIssue(issueName);
                        clearErr("issue");
                        closeSheet();
                      }}
                      className={`flex items-center gap-3 py-3 px-1 w-full text-left rounded-[10px] cursor-pointer hover:bg-black/[0.02] dark:hover:bg-white/[0.03] ${
                        idx > 0 ? "border-t border-[var(--gf-line)]" : ""
                      }`}
                    >
                      <span className="flex-1 min-w-0">
                        <b className="block font-medium">{issueName}</b>
                      </span>
                      {issue === issueName && (
                        <Glyph name="check" className="w-[22px] h-[22px] text-[var(--gf-accent)]" />
                      )}
                    </button>
                  ))}
                </div>
              </>
            )}

            {/* Time Picker Sheet */}
            {sheet.kind === "time" && (
              <>
                <h3 className="text-center text-[17px] font-semibold mt-0 mb-3.5">
                  When did it happen?
                </h3>
                <div className="bg-[var(--gf-bg)] rounded-[14px] overflow-hidden">
                  <label className="flex items-center gap-3 min-h-[52px] px-4 w-full">
                    <span className="flex-1 min-w-0">Date</span>
                    <input
                      type="date"
                      value={tempDate}
                      max={dstr(new Date())}
                      onChange={(e) => {
                        setTempDate(e.target.value);
                        setTimeErr("");
                      }}
                      className="border-0 bg-[var(--gf-field)] rounded-[8px] py-2 px-2.5 text-[16px]"
                    />
                  </label>
                  <label className="flex items-center gap-3 min-h-[52px] px-4 w-full border-t border-[var(--gf-line)]">
                    <span className="flex-1 min-w-0">Time</span>
                    <input
                      type="time"
                      value={tempTime}
                      onChange={(e) => {
                        setTempTime(e.target.value);
                        setTimeErr("");
                      }}
                      className="border-0 bg-[var(--gf-field)] rounded-[8px] py-2 px-2.5 text-[16px]"
                    />
                  </label>
                </div>
                {timeErr && (
                  <div className="text-[var(--gf-danger)] text-[13px] mt-1.5 mx-4">{timeErr}</div>
                )}
                <div className="grid grid-cols-2 gap-3 mt-4">
                  <button
                    type="button"
                    onClick={closeSheet}
                    className="h-[52px] rounded-[14px] bg-[var(--gf-field)] text-[var(--gf-fg)] font-semibold text-[17px] cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={handleConfirmTime}
                    className="h-[52px] rounded-[14px] bg-[var(--gf-accent)] text-[var(--gf-on-accent)] font-semibold text-[17px] cursor-pointer"
                  >
                    OK
                  </button>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    const n = new Date();
                    setTempDate(dstr(n));
                    setTempTime(`${p2(n.getHours())}:${p2(n.getMinutes())}`);
                    setTimeErr("");
                  }}
                  className="block mx-auto mt-3.5 text-[var(--gf-accent-ink)] font-semibold text-[16px] cursor-pointer"
                >
                  Use current time
                </button>
              </>
            )}

            {/* Privacy Consent Sheet */}
            {sheet.kind === "privacy" && (
              <>
                <h3 className="text-center text-[17px] font-semibold mt-0 mb-3.5">Privacy</h3>
                <p className="text-[var(--gf-muted)] text-[16px] mt-0 mb-3.5">
                  Your report, with attachments (if any) and logs, stays on this device. It is
                  shared only when you copy it. Logs can include device details such as browser,
                  screen size and connection type. Choose Agree to attach them.
                </p>
                <label className="flex gap-2.5 items-center text-[var(--gf-muted)] text-[15px] mt-1.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={dontShowPolicyAgain}
                    onChange={(e) => setDontShowPolicyAgain(e.target.checked)}
                    className="w-5 h-5 accent-[var(--gf-accent)]"
                  />
                  <span>Don&apos;t show again</span>
                </label>
                <div className="grid grid-cols-2 gap-3 mt-4">
                  <button
                    type="button"
                    onClick={closeSheet}
                    className="h-[52px] rounded-[14px] bg-[var(--gf-field)] text-[var(--gf-fg)] font-semibold text-[17px] cursor-pointer"
                  >
                    Don&apos;t agree
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (dontShowPolicyAgain) store.set("gf.policy", true);
                      closeSheet();
                      setLogs(buildLogsSnapshot());
                      setLogsOn(true);
                      showToast("Diagnostics attached");
                    }}
                    className="h-[52px] rounded-[14px] bg-[var(--gf-accent)] text-[var(--gf-on-accent)] font-semibold text-[17px] cursor-pointer"
                  >
                    Agree
                  </button>
                </div>
              </>
            )}

            {/* About Feedback Sheet */}
            {sheet.kind === "about" && (
              <>
                <div className="grid justify-items-center text-center gap-1.5 pt-2 pb-1">
                  <FeedbackLogoMark className="w-[76px] h-[76px] rounded-[17px]" />
                  <h3 className="mt-2 mb-0 text-[22px] font-bold">GAMURA Feedback</h3>
                  <p className="mt-1 mb-0 text-[var(--gf-muted)] text-[15px]">
                    Services &amp; Feedback · Version 1.0
                  </p>
                </div>
                <p className="text-[var(--gf-muted)] text-[16px] text-center mt-3.5 mb-3.5">
                  One place to report problems and share ideas for every GAMURA service. Reports
                  and diagnostics stay on this device until you copy and share them.
                </p>
                <button
                  type="button"
                  onClick={closeSheet}
                  className="w-full h-[52px] rounded-[14px] bg-[var(--gf-field)] text-[var(--gf-fg)] font-semibold text-[17px] cursor-pointer"
                >
                  Close
                </button>
              </>
            )}

            {/* Report Saved Confirmation Sheet */}
            {sheet.kind === "saved" && (
              <>
                <div className="grid justify-items-center text-center gap-1.5 pt-2 pb-1">
                  <div className="w-[68px] h-[68px] rounded-full bg-[var(--gf-ok)] text-white grid place-items-center animate-gf-pop">
                    <Glyph name="check" className="w-9 h-9 stroke-[2.6]" />
                  </div>
                  <h3 className="mt-2 mb-0 text-[22px] font-bold">Report saved</h3>
                  <p className="mt-1 mb-0 text-[var(--gf-muted)] text-[15px] font-mono">
                    {sheet.reportId}
                  </p>
                </div>
                <p className="text-[var(--gf-muted)] text-[16px] text-center mt-3 mb-3.5">
                  {sheet.note ||
                    "Find it under My reports. Copy it from there to share with the GAMURA team."}
                </p>
                <div className="grid grid-cols-2 gap-3 mt-4">
                  <button
                    type="button"
                    onClick={closeSheet}
                    className="h-[52px] rounded-[14px] bg-[var(--gf-field)] text-[var(--gf-fg)] font-semibold text-[17px] cursor-pointer"
                  >
                    Done
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      closeSheet();
                      navigateView("reports");
                    }}
                    className="h-[52px] rounded-[14px] bg-[var(--gf-accent)] text-[var(--gf-on-accent)] font-semibold text-[17px] cursor-pointer"
                  >
                    View reports
                  </button>
                </div>
              </>
            )}

            {/* Report Detail Sheet */}
            {sheet.kind === "detail" && (
              <>
                {(() => {
                  const r = sheet.report;
                  const s = SERVICES.find((x) => x.id === r.item);
                  return (
                    <>
                      <div className="flex items-center gap-2 flex-wrap">
                        <span
                          className={`inline-block text-[12px] font-semibold rounded-full py-[3px] px-2.5 ${
                            r.type === "issue"
                              ? "bg-[#d70015]/12 text-[var(--gf-danger)]"
                              : "bg-[var(--gf-accent-soft)] text-[var(--gf-accent-ink)]"
                          }`}
                        >
                          {r.type === "issue" ? "Issue" : "Suggestion"}
                        </span>
                        <span className="inline-block text-[12px] font-semibold rounded-full py-[3px] px-2.5 bg-[#787880]/16 text-[var(--gf-muted)]">
                          Saved on this device
                        </span>
                        <span className="ml-auto font-mono text-[13px] text-[var(--gf-muted)]">
                          {r.id}
                        </span>
                      </div>

                      <dl className="grid grid-cols-[auto_1fr] gap-y-2 gap-x-4 my-3 text-[15px]">
                        <dt className="text-[var(--gf-muted)]">Service</dt>
                        <dd className="m-0 text-right min-w-0 break-words">
                          {s ? s.name : r.item}
                        </dd>
                        {r.issue && (
                          <>
                            <dt className="text-[var(--gf-muted)]">Issue</dt>
                            <dd className="m-0 text-right min-w-0 break-words">{r.issue}</dd>
                          </>
                        )}
                        {r.time && (
                          <>
                            <dt className="text-[var(--gf-muted)]">Happened</dt>
                            <dd className="m-0 text-right min-w-0 break-words">{fmt(r.time)}</dd>
                          </>
                        )}
                        <dt className="text-[var(--gf-muted)]">Sent</dt>
                        <dd className="m-0 text-right min-w-0 break-words">{fmt(r.ts)}</dd>
                        <dt className="text-[var(--gf-muted)]">Contact</dt>
                        <dd className="m-0 text-right min-w-0 break-words">
                          {r.contact || "Not given"}
                        </dd>
                      </dl>

                      <p className="whitespace-pre-wrap break-words bg-[var(--gf-bg)] rounded-[12px] py-3 px-3.5 mt-0 mb-3 text-[16px]">
                        {r.text}
                      </p>

                      {r.images.length > 0 && (
                        <div className="flex gap-2 flex-wrap mb-3">
                          {r.images.map((src, i) => (
                            <img
                              key={i}
                              src={src}
                              alt={`Attachment ${i + 1}`}
                              className="w-[84px] h-[84px] object-cover rounded-[10px]"
                            />
                          ))}
                        </div>
                      )}

                      {r.videos.length > 0 && (
                        <p className="text-[var(--gf-muted)] text-[16px] mt-0 mb-3">
                          Videos: {r.videos.map((v) => v.name).join(", ")}
                        </p>
                      )}

                      {r.logs && (
                        <details className="bg-[var(--gf-bg)] rounded-[12px] py-2.5 px-3.5 mb-3">
                          <summary className="font-medium cursor-pointer">
                            Diagnostics ({r.logs.split("\n").length} lines)
                          </summary>
                          <pre className="bg-[var(--gf-surface)] rounded-[10px] p-3 text-[11px] leading-[1.4] max-h-[180px] overflow-auto whitespace-pre-wrap break-words mt-2 mb-0 font-mono">
                            {r.logs}
                          </pre>
                        </details>
                      )}

                      <div className="grid grid-cols-2 gap-3 mt-4">
                        <button
                          type="button"
                          onClick={() => {
                            if (!deleteArmed) {
                              setDeleteArmed(true);
                              return;
                            }
                            const next = reports.filter((x) => x.id !== r.id);
                            store.set("gf.reports", next);
                            setReports(next);
                            closeSheet();
                            showToast("Report deleted");
                          }}
                          className={`h-[52px] rounded-[14px] font-semibold text-[16px] transition-colors cursor-pointer ${
                            deleteArmed
                              ? "bg-[var(--gf-danger)] text-white"
                              : "bg-[var(--gf-field)] text-[var(--gf-fg)]"
                          }`}
                        >
                          {deleteArmed ? "Tap again to delete" : "Delete"}
                        </button>
                        <button
                          type="button"
                          onClick={async () => {
                            const ok = await copyTextToClipboard(formatReportText(r));
                            showToast(
                              ok
                                ? "Report copied"
                                : "Copy was blocked. Select the text and copy it.",
                            );
                          }}
                          className="h-[52px] rounded-[14px] bg-[var(--gf-accent)] text-[var(--gf-on-accent)] font-semibold text-[17px] cursor-pointer"
                        >
                          Copy report
                        </button>
                      </div>
                    </>
                  );
                })()}
              </>
            )}
          </div>
        </div>
      )}

      {/* Floating Toast */}
      <div
        role="status"
        aria-live="polite"
        className={`fixed left-1/2 bottom-[86px] -translate-x-1/2 bg-[#28282c]/95 text-white py-[11px] px-[18px] rounded-full text-[15px] font-medium pointer-events-none transition-all duration-250 z-60 max-w-[calc(100%-32px)] text-center shadow-[var(--gf-shadow)] ${
          toastOn ? "opacity-100 translate-y-0" : "opacity-0 translate-y-5"
        }`}
      >
        {toastMsg}
      </div>
    </div>
  );
}
