export type StoreIconKind =
  | "g-outline"
  | "orbit"
  | "code"
  | "globe"
  | "pdf"
  | "gainosor"
  | "gigor"
  | "music"
  | "calc"
  | "art"
  | "sparkles"
  | "chart"
  | "notes"
  | "user"
  | "clip"
  | "camera"
  | "messenger"
  | "numbers"
  | "gfiles"
  | "buysell"
  | "links"
  | "resume"
  | "pb1"
  | "pb2"
  | "pptcred"
  | "covergened"
  | "lifeline"
  | "gshield"
  | "gfresh"
  | "gcard"
  | "gwallet"
  | "gb"
  | "redesign"
  | "greetings"
  | "operator"
  | "virus"
  | "keyboard"
  | "gchat"
  | "sense"
  | "loom"
  | "carom"
  | "chess"
  | "bottle"
  | "axiom"
  | "aegamura"
  | "aegalaxy"
  | "calendar"
  | "letter";

export interface StoreAppItem {
  id: string;
  name: string;
  cat: string;
  tag: string;
  desc: string;
  url: string;
  c1: string;
  c2: string;
  iconKind?: StoreIconKind;
  logoUrl?: string;
  logoFallbackUrl?: string;
  logoBg?: string;
  logoFit?: "contain" | "cover";
  rating: number;
  version?: string;
  age?: string;
  chart?: string;
  dl: string;
  size: string;
  isBuiltin?: boolean;
  installedAt?: number;
}

export type UniverseAppCategory =
  | "Tools"
  | "Productivity"
  | "Games"
  | "Social"
  | "Creative"
  | "Lifestyle";

export const UNIVERSE_CATEGORIES: UniverseAppCategory[] = [
  "Tools",
  "Productivity",
  "Games",
  "Social",
  "Creative",
  "Lifestyle",
];

export interface UniverseInstallMetaEntry {
  installedAt: number;
  category?: UniverseAppCategory;
}

export const UNIVERSE_APPS_KEY = "gamura_universe_apps_v1";
export const UNIVERSE_INSTALL_META_KEY = "gamura_universe_install_meta_v1";
export const MOBILE_APPS_KEY = "gamura_mobile_apps_v1";
export const CUSTOM_STORE_APPS_KEY = "gs_custom";
export const LEGACY_INSTALLED_KEY = "gs_inst";
export const UNIVERSE_APPS_EVENT = "gamura-universe-apps-updated";
export const APP_RATINGS_KEY = "gamura_store_app_ratings_v1";
export const APP_RATINGS_EVENT = "gamura-store-ratings-updated";
export const GAMURA_VEO_LOGO_URL =
  "/assets/aistudio/IMG_20261115_083802_9866b1da.png";
export const GAMURA_VEO_LOGO_FALLBACK =
  "https://lh3.googleusercontent.com/d/1FqBAdXuyDDSSuYtd3iZzf9x5PM8orKrd";
export const GAMURA_CALC_LOGO_URL =
  "/assets/aistudio/gamura-calc-logo_d6aec2f0.png";
export const GAMURA_CALC_LOGO_FALLBACK =
  "https://lh3.googleusercontent.com/d/19GM0X_7lRgIlwQ-PJP8uAJzVqkDOE2s_=w512";
export const GAMURA_CAMERA_LOGO_URL =
  "/assets/aistudio/1794885573140_43c1db18.png";
export const GAMURA_CAMERA_LOGO_FALLBACK =
  "https://lh3.googleusercontent.com/d/1joiKBbYSqZSH-rcuixhuHd5lWWxqisW6=w512";
export const GAMURA_BUYSELL_LOGO_URL =
  "/assets/aistudio/1795024263692_cd59eb3c.png";
export const GAMURA_BUYSELL_LOGO_FALLBACK =
  "https://lh3.googleusercontent.com/d/1mVAD61FkOS6C6rUiOLTLnDEgfeLI9qaR=w512";
export const GAMURA_REDESIGN_LOGO_URL =
  "/assets/aistudio/1795456868131_0736331e.png";
export const GAMURA_REDESIGN_LOGO_FALLBACK =
  "https://lh3.googleusercontent.com/d/1jE1hxAugpuUSwjVHnQFoiimyOLLseAso=w512";
export const GAMURA_OPERATOR_LOGO_URL =
  "/assets/aistudio/icon_5f4bc6ca.svg";
export const GAMURA_KEYBOARD_LOGO_URL =
  "/assets/aistudio/icon-512_f66055ac.png";
export const GAMURA_KEYBOARD_LOGO_FALLBACK =
  "/assets/aistudio/icon-192_96ab5163.png";
export const GAMURA_CHAT_LOGO_URL =
  "/assets/aistudio/1795968442315_c901eb26.png";
export const GAMURA_CHAT_LOGO_FALLBACK =
  "https://lh3.googleusercontent.com/d/1s7EhFf1ofsFOYIzTS-EekAwFGneR55CR=w512";
export const GAMURA_SENSE_LOGO_URL =
  "/assets/aistudio/icon-512_c2fc002f.png";
export const GAMURA_SENSE_LOGO_FALLBACK =
  "/assets/aistudio/icon-192_41a6cbcc.png";
export const GAMURA_CAROM_LOGO_URL =
  "/assets/aistudio/IMG_20261223_204316_42ee0a95.png";
export const GAMURA_CHESS_LOGO_URL =
  "/assets/aistudio/IMG_20261227_081519_1b0e6878.png";
export const GAMURA_CHESS_LOGO_FALLBACK =
  "https://lh3.googleusercontent.com/d/1E6-7GRYqg59Dop2aa5lkKqLeBdXRJ-Sp=w512";
export const GAMURA_BOTTLE_SHOOTER_LOGO_URL =
  "/gamura-bottle-shooter-logo.png";
export const AXIOM_PRO_LOGO_URL = "/axiom-pro-logo.svg";
export const AEGAMURA_LOGO_URL = "/aegamura-logo.svg";
export const AEGALAXY_LOGO_URL = "/aegalaxy-logo.svg";
export const GAMURA_CALENDAR_LOGO_URL = "/gamura-calendar-logo.svg";

const driveLogo = (id: string) => ({
  logoUrl: `https://lh3.googleusercontent.com/d/${id}=w512`,
  logoFallbackUrl: `https://drive.google.com/thumbnail?id=${id}&sz=w512`,
});

export const BUILTIN_STORE_APPS: StoreAppItem[] = [
  {
    id: "gamura",
    name: "GAMURA",
    cat: "Platform",
    tag: "The home of everything Gamura",
    desc: "Gamura is the main hub of the ecosystem: gaming, tools and creator features in one fast web experience. Explore features and jump into every Gamura app from one place.",
    url: "https://gamura.vercel.app/",
    c1: "#34d399",
    c2: "#059669",
    iconKind: "g-outline",
    ...driveLogo("1K0M7bYtdycSjgmTQoUH3NLkT1zxisZ6x"),
    rating: 0,
    version: "3.4",
    age: "3+",
    dl: "0",
    size: "Web · 2 MB",
    isBuiltin: true,
  },
  {
    id: "gamura-ai",
    name: "GAMURA AI",
    cat: "AI",
    tag: "Intelligent assistant & creation suite",
    desc: "GAMURA AI brings smart generation, fast answers, and productivity workflows together in one clean web experience.",
    url: "https://gamura.netlify.app/",
    c1: "#38bdf8",
    c2: "#2563eb",
    iconKind: "sparkles",
    ...driveLogo("13tcEyolbVvBRSozc2-J-NcPQYQGDCcoC"),
    rating: 0,
    version: "3.1",
    age: "3+",
    dl: "0",
    size: "Web · 2 MB",
    isBuiltin: true,
  },
  {
    id: "gcp",
    name: "GAMURA CODE PREVIEW (GCP)",
    cat: "Developer tools",
    tag: "Write code. See it live.",
    desc: "Gamura Code Preview (GCP) lets you write HTML, CSS and JavaScript and instantly preview the result in your browser. Built for students and developers who ship fast.",
    url: "https://gamuracp.vercel.app/",
    c1: "#fbbf24",
    c2: "#d97706",
    iconKind: "code",
    ...driveLogo("1m5BQU-4xvdapNsi4tos5iM2cFmasKfGc"),
    rating: 0,
    version: "2.6",
    age: "3+",
    dl: "0",
    size: "Web · 1 MB",
    isBuiltin: true,
  },
  {
    id: "bububai",
    name: "BUBUBAI",
    cat: "AI",
    tag: "Friendly conversational AI companion",
    desc: "BUBUBAI is an approachable web companion for quick brainstorming, study help, and everyday questions.",
    url: "https://bububai.vercel.app/",
    c1: "#a78bfa",
    c2: "#6d28d9",
    iconKind: "sparkles",
    ...driveLogo("1YQ_yqbUkfjuIDrM6rH1IYThahwYLReZw"),
    rating: 0,
    version: "2.1",
    age: "3+",
    dl: "0",
    size: "Web · 2 MB",
    isBuiltin: true,
  },
  {
    id: "gainosor",
    name: "GAINOSOR",
    cat: "Games",
    tag: "High-speed arcade survival adventure",
    desc: "Play GAINOSOR directly from Gamura Launch Store. Fast-paced responsive arcade action engineered for mobile and desktop browsers.",
    url: "https://gainosor.vercel.app/",
    c1: "#10b981",
    c2: "#065f46",
    iconKind: "gainosor",
    ...driveLogo("1b9yNo3yTx-NTOmcmmzhLfFSKtI9P-_y9"),
    rating: 0,
    version: "1.8",
    age: "3+",
    dl: "0",
    size: "Web · 2 MB",
    isBuiltin: true,
  },
  {
    id: "gigor",
    name: "GIGOR",
    cat: "Games",
    tag: "Kinetic reflex & precision challenge game",
    desc: "Play GIGOR directly from Gamura Launch Store. Test your reflexes, climb high scores, and install straight to your Universe Apps dock or mobile home.",
    url: "https://gigor.vercel.app/",
    c1: "#f97316",
    c2: "#dc2626",
    iconKind: "gigor",
    rating: 0,
    version: "1.5",
    age: "3+",
    dl: "0",
    size: "Web · 2 MB",
    isBuiltin: true,
  },
  {
    id: "musong",
    name: "MUSONG",
    cat: "Music & Audio",
    tag: "Stream & vibe to your favorite tracks",
    desc: "MUSONG delivers fast music playback, clean controls, and curated listening directly from your browser.",
    url: "https://musong.vercel.app/",
    c1: "#ec4899",
    c2: "#7e22ce",
    iconKind: "music",
    rating: 0,
    age: "3+",
    dl: "0",
    size: "Web · 2 MB",
    isBuiltin: true,
  },
  {
    id: "world",
    name: "GAMURA WORLD",
    cat: "Platform",
    tag: "Every Gamura venture. One world.",
    desc: "Gamura World is the unified project hub that connects all Gamura ventures: apps, games, tools and news in one world.",
    url: "https://gamuraworld.vercel.app/",
    c1: "#f87171",
    c2: "#9f1239",
    iconKind: "globe",
    rating: 0,
    age: "3+",
    dl: "0",
    size: "Web · 2 MB",
    isBuiltin: true,
  },
  {
    id: "only-calc",
    name: "ONLY CALC",
    cat: "Utilities",
    tag: "Fast, distraction-free smart calculator",
    desc: "ONLY CALC gives you instant arithmetic and scientific calculations in a clean, minimal interface.",
    url: "https://onlycalc.netlify.app/",
    c1: "#0ea5e9",
    c2: "#0369a1",
    iconKind: "calc",
    rating: 0,
    age: "3+",
    dl: "0",
    size: "Web · 1 MB",
    isBuiltin: true,
  },
  {
    id: "sr-portfolio",
    name: "SR PORTFOLIO",
    cat: "Portfolio",
    tag: "Official Selvaranjan showcase & works",
    desc: "Explore Selvaranjan's portfolio, creations, applications, and developer milestones on the official web experience.",
    url: "https://selvaranjan.netlify.app/",
    c1: "#334155",
    c2: "#0f172a",
    iconKind: "user",
    ...driveLogo("1mpwHuKJMbXaOgnIAXVZNFrVW8Pmp-g-K"),
    rating: 0,
    age: "3+",
    dl: "0",
    size: "Web · 2 MB",
    isBuiltin: true,
  },
  {
    id: "gamura-art",
    name: "GAMURA ART",
    cat: "Creative",
    tag: "Digital canvas, illustrations & art studio",
    desc: "Create artwork, sketch ideas, and explore visual art pieces in the GAMURA ART web studio.",
    url: "https://artgamura.vercel.app/",
    c1: "#f43f5e",
    c2: "#9333ea",
    iconKind: "art",
    rating: 0,
    age: "3+",
    dl: "0",
    size: "Web · 2 MB",
    isBuiltin: true,
  },
  {
    id: "galaxy",
    name: "GAMURA GALAXY",
    cat: "Games",
    tag: "Explore the Gamura universe",
    desc: "Gamura Galaxy is the gaming universe of Gamura. Discover games, challenges and community content inside a glowing galaxy-style interface.",
    url: "https://gamuragalaxy.vercel.app/",
    c1: "#60a5fa",
    c2: "#1d4ed8",
    iconKind: "orbit",
    ...driveLogo("1TqxgExM7o866SAgpNri0R-mx0sZtCtc3"),
    rating: 0,
    age: "3+",
    dl: "0",
    size: "Web · 3 MB",
    isBuiltin: true,
  },
  {
    id: "gro-gamura-rollout",
    name: "GRO GAMURA ROLLOUT",
    cat: "Platform",
    tag: "New releases, rollouts & live updates",
    desc: "Track every Gamura feature rollout, launch milestone, and upcoming web release in real time.",
    url: "https://gamuraro.vercel.app/",
    c1: "#14b8a6",
    c2: "#0f766e",
    iconKind: "orbit",
    ...driveLogo("1EdWkXkqrPiigNUdHmDIOLg8kU8fDFSV3"),
    rating: 0,
    age: "3+",
    dl: "0",
    size: "Web · 2 MB",
    isBuiltin: true,
  },
  {
    id: "gtrade",
    name: "GAMURA TRADE (Gtrade)",
    cat: "Finance",
    tag: "Market insights & smart trading hub",
    desc: "GAMURA TRADE (Gtrade) provides clean market tracking, live metrics, and portfolio tools in your browser.",
    url: "https://gamuratrade.netlify.app/",
    c1: "#22c55e",
    c2: "#15803d",
    iconKind: "chart",
    ...driveLogo("14cikzfsCYvY3Vf3JdyiF9U9V6BwMnUe3"),
    rating: 0,
    age: "3+",
    dl: "0",
    size: "Web · 2 MB",
    isBuiltin: true,
  },
  {
    id: "gamura-notes",
    name: "GAMURA NOTES",
    cat: "Productivity",
    tag: "Fast notes, checklists & ideas notebook",
    desc: "Capture quick thoughts, organize notebooks, and stay productive anywhere with GAMURA NOTES.",
    url: "https://gnotebook.netlify.app/",
    c1: "#eab308",
    c2: "#ca8a04",
    iconKind: "notes",
    ...driveLogo("1f5bGh0tLZcDMa8Yjv7No0hu6YCJgWByz"),
    rating: 0,
    age: "3+",
    dl: "0",
    size: "Web · 1 MB",
    isBuiltin: true,
  },
  {
    id: "goakok",
    name: "GO ASK OKAY (GOAKOK)",
    cat: "AI",
    tag: "Ask anything and get clear answers fast",
    desc: "GO ASK OKAY (GOAKOK) helps you ask quick questions, explore topics, and find helpful answers immediately.",
    url: "https://goakok.vercel.app/",
    c1: "#6366f1",
    c2: "#4338ca",
    iconKind: "sparkles",
    ...driveLogo("1iD1_ju6b7X3Djp1x6PIY_pOvUhPD7ivL"),
    rating: 0,
    age: "3+",
    dl: "0",
    size: "Web · 2 MB",
    isBuiltin: true,
  },
  {
    id: "gamura-clip",
    name: "GAMURA CLIP",
    cat: "Utilities",
    tag: "Copy here. Paste there across devices.",
    desc: "Send text, links, images and files between your phone and laptop with a six-letter room code. Add a PIN for AES-256 encryption, QR sharing, auto-expiring clips, and Firebase room sync.",
    url: "/clip",
    c1: "#34d399",
    c2: "#0f9f6e",
    iconKind: "clip",
    rating: 0,
    version: "2.2",
    age: "3+",
    dl: "0",
    size: "Web · 1 MB",
    isBuiltin: true,
  },
  {
    id: "gpdf",
    name: "Gamura PDF Studio",
    cat: "Productivity",
    tag: "Create, edit, merge & compress PDFs",
    desc: "Gamura PDF Studio gives you five fast browser-side PDF tools: PDF Creator, PDF Editor, Merge & Convert, Compress, and Ultra Modifier canvas studio.",
    url: "/gpdf",
    c1: "#10b981",
    c2: "#047857",
    iconKind: "pdf",
    rating: 0,
    version: "2.9",
    age: "3+",
    dl: "0",
    size: "Web · 2 MB",
    isBuiltin: true,
  },
  {
    id: "veo",
    name: "Gamura Veo",
    cat: "Creative",
    tag: "Create, edit & export videos with Motion FX",
    desc: "Gamura Veo is the full browser video studio inside Gamura. Merge clips, trim, convert photos to motion videos, apply Aura looks, add captions, music, voiceover, and export in MP4, WebM, MOV, MKV, GIF, WAV, PNG & JPEG.",
    url: "/veo",
    c1: "#34d399",
    c2: "#0284c7",
    logoUrl: GAMURA_VEO_LOGO_URL,
    logoFallbackUrl: GAMURA_VEO_LOGO_FALLBACK,
    rating: 0,
    version: "3.0",
    age: "3+",
    dl: "0",
    size: "Web · 2 MB",
    isBuiltin: true,
  },
  {
    id: "gamura-calculator",
    name: "GAMURA CALCULATOR",
    cat: "Utilities",
    tag: "Scientific calculator, 13 converters, finance & math lab",
    desc: "GAMURA CALCULATOR delivers a full scientific keypad with memory and history, 13 unit converters, Finance calculators (Currency, GST, Investment/SIP, Loan/EMI), and an interactive Math Lab with live function graphing, equation solvers, statistics, and physics constants.",
    url: "/calculator",
    c1: "#3a3a3c",
    c2: "#1c1c1e",
    iconKind: "calc",
    logoUrl: GAMURA_CALC_LOGO_URL,
    logoFallbackUrl: GAMURA_CALC_LOGO_FALLBACK,
    rating: 0,
    version: "2.4",
    age: "3+",
    dl: "0",
    size: "Web · 1 MB",
    isBuiltin: true,
  },
  {
    id: "gamura-camera",
    name: "GAMURA CAMERA",
    cat: "Creative",
    tag: "Pro live camera, 26 filters, RAW-grade adjust & video",
    desc: "GAMURA CAMERA (CG PIC) delivers a pro browser camera & Apple-grade photo studio: live 26-filter viewfinder, HDR, grid level, timer, 1x-3x zoom, video recording, 11 tonal adjustments, Auto Enhance, straighten, aspect crops, frames, watermark & full-resolution export.",
    url: "/camera",
    c1: "#30d158",
    c2: "#050b08",
    iconKind: "camera",
    logoUrl: GAMURA_CAMERA_LOGO_URL,
    logoFallbackUrl: GAMURA_CAMERA_LOGO_FALLBACK,
    rating: 0,
    version: "2.5",
    age: "3+",
    dl: "0",
    size: "Web · 2 MB",
    isBuiltin: true,
  },
  {
    id: "gamura-messenger",
    name: "GAMURA MESSENGER",
    cat: "Communication",
    tag: "End-to-end encrypted chats, calls & AES-256 Vault",
    desc: "Every message is sealed on your device using ECDH P-256 key exchange and AES-256-GCM encryption. Enjoy private chats with safety number verification, voice and video calls, disappearing messages, and an offline PBKDF2 AES-256 Vault.",
    url: "/messenger",
    c1: "#ff3b47",
    c2: "#c4151f",
    iconKind: "messenger",
    rating: 0,
    version: "2.0",
    age: "12+",
    dl: "0",
    size: "Web · 1 MB",
    isBuiltin: true,
  },
  {
    id: "gamura-numbers",
    name: "GAMURA NUMBERS",
    cat: "Utilities",
    tag: "Explore numbers, primes, sequences & live math insights",
    desc: "GAMURA NUMBERS lets you explore mathematical numbers, factorizations, number systems, conversions, and numerical patterns cleanly in your browser.",
    url: "https://gamuranumbers.netlify.app/",
    c1: "#10b981",
    c2: "#047857",
    iconKind: "numbers",
    rating: 0,
    version: "2.0",
    age: "3+",
    dl: "0",
    size: "Web · 1 MB",
    isBuiltin: true,
  },
  {
    id: "gfiles",
    name: "Gfiles",
    cat: "Utilities",
    tag: "Gamura File Manager System (GMS) · Browse, clean & vault",
    desc: "Gfiles (Gamura File Manager System · GMS) brings Apple Files simplicity to your browser: browse internal folders, preview images/video/audio/PDFs, edit text files, lock Private Files behind a 4-digit PIN, recover Trash for 30 days, and optimize storage locally.",
    url: "/gfiles",
    c1: "#0a84ff",
    c2: "#0055d4",
    iconKind: "gfiles",
    rating: 0,
    version: "1.0",
    age: "3+",
    dl: "0",
    size: "Web · 1 MB",
    isBuiltin: true,
  },
  {
    id: "buysell",
    name: "BUYSELL",
    cat: "Marketplace",
    tag: "Buy, sell & trade seamlessly in the Gamura marketplace",
    desc: "BUYSELL (GS Marketplace) lets you discover curated listings, post items for sale, connect with buyers and sellers, and manage deals fast inside an Apple-clean marketplace web experience.",
    url: "https://gbuysell.vercel.app/",
    c1: "#27272a",
    c2: "#09090b",
    iconKind: "buysell",
    logoUrl: GAMURA_BUYSELL_LOGO_URL,
    logoFallbackUrl: GAMURA_BUYSELL_LOGO_FALLBACK,
    logoBg: "#0a0b0e",
    logoFit: "cover",
    rating: 0,
    version: "1.0",
    age: "12+",
    dl: "0",
    size: "Web · 2 MB",
    isBuiltin: true,
  },
  {
    id: "gamura-links",
    name: "LINKS (GAMURA LINKS)",
    cat: "Utilities",
    tag: "Short links, QR codes & live click insights",
    desc: "LINKS (GAMURA LINKS) creates clean short links (gamura.vercel.app/x/...), scannable QR codes with PNG export, and real-time analytics showing weekly clicks, devices, and countries.",
    url: "/links",
    c1: "#0fa874",
    c2: "#0a7d57",
    iconKind: "links",
    rating: 0,
    version: "1.0",
    age: "3+",
    dl: "0",
    size: "Web · 1 MB",
    isBuiltin: true,
  },
  {
    id: "gamura-resume",
    name: "RESUME MAKER (GAMURA RESUME)",
    cat: "Productivity",
    tag: "Live A4 resume builder, templates & PDF export",
    desc: "RESUME MAKER (GAMURA RESUME) gives you live A4 preview as you type across Aurora, Clean, and Classic serif templates, accent color swatches, AI-style bullet sharpening, resume strength scoring, and clean PDF export.",
    url: "/resume",
    c1: "#10b981",
    c2: "#047857",
    iconKind: "resume",
    rating: 0,
    version: "1.0",
    age: "3+",
    dl: "0",
    size: "Web · 1 MB",
    isBuiltin: true,
  },
  {
    id: "gamura-pb1",
    name: "PORTFOLIO BUILDER ¹ (PB¹)",
    cat: "Portfolio",
    tag: "Apple-style personal portfolio, showcase & gallery builder",
    desc: "PORTFOLIO BUILDER ¹ (PB¹) lets you create an Apple-grade personal portfolio with live Edit & Preview modes, custom accent colors, photo compression for projects & certificates, an image/video masonry gallery with lightbox zoom, automatic/light/dark appearance, and one-click HTML export.",
    url: "/pb1",
    c1: "#0071e3",
    c2: "#bf5af2",
    iconKind: "pb1",
    rating: 0,
    version: "1.0",
    age: "3+",
    dl: "0",
    size: "Web · 1 MB",
    isBuiltin: true,
  },
  {
    id: "gamura-pb2",
    name: "PORTFOLIO BUILDER²(PB²)",
    cat: "Portfolio",
    tag: "Multi-page visual block portfolio & modular site studio",
    desc: "PORTFOLIO BUILDER²(PB²) lets you build multi-page Apple-style portfolio websites right on the canvas: add/reorder/edit modular Hero, Text, Skills, Cards, Gallery, Links & Contact sections, manage custom pages and URL slugs, customize fonts, radius corners, accent colors & themes, and export a full multi-page site.",
    url: "/pb2",
    c1: "#5e5ce6",
    c2: "#bf5af2",
    iconKind: "pb2",
    rating: 0,
    version: "2.0",
    age: "3+",
    dl: "0",
    size: "Web · 1 MB",
    isBuiltin: true,
  },
  {
    id: "gamura-ppt-cred",
    name: "PPT CRED",
    cat: "Productivity",
    tag: "GAMURA PPT Creator & Editor · Slides, themes & .pptx export",
    desc: "PPT CRED (GAMURA PPT Creator & Editor) lets you design 16:9 presentations right in the browser with glassmorphic stage controls, drag/resize/rotate objects, inline text editing, curated slide themes, layouts, grid snap, fullscreen presenter mode, JSON project save/load, and native .pptx export.",
    url: "/ppt-cred",
    c1: "#10b981",
    c2: "#0a84ff",
    iconKind: "pptcred",
    rating: 0,
    version: "1.0",
    age: "3+",
    dl: "0",
    size: "Web · 2 MB",
    isBuiltin: true,
  },
  {
    id: "gamura-cover-gened",
    name: "COVER GENED",
    cat: "Creative",
    tag: "GAMURA Cover Generator & Editor · 16 social sizes & 2× PNG/JPG",
    desc: "COVER GENED (GAMURA Cover Generator & Editor) designs banners, thumbnails, posts, and covers for Facebook, Instagram, YouTube, LinkedIn, X, WhatsApp, TikTok & Pinterest with live high-DPI canvas editing, gradients & photos, safe-zone & snap center guides, starter templates, and crisp 1×/2× PNG/JPG export.",
    url: "/cover-gened",
    c1: "#0a84ff",
    c2: "#ff375f",
    iconKind: "covergened",
    rating: 0,
    version: "1.0",
    age: "3+",
    dl: "0",
    size: "Web · 1 MB",
    isBuiltin: true,
  },
  {
    id: "gamura-lifeline",
    name: "Glifeline (GAMURA LIFELINE)",
    cat: "Health & Safety",
    tag: "One-tap SOS, emergency medical card, CPR metronome & numbers",
    desc: "Glifeline (GAMURA LIFELINE) is your offline-ready emergency & safety companion: one-tap pulsing SOS with flashing rescue screen, local Emergency Medical Card, interactive 110 BPM CPR metronome, First Aid step-by-step guides, GPS location sharing, and tap-to-call international emergency numbers.",
    url: "/glifeline",
    c1: "#ff3b30",
    c2: "#c4170d",
    iconKind: "lifeline",
    rating: 0,
    version: "1.0",
    age: "3+",
    dl: "0",
    size: "Web · 1 MB",
    isBuiltin: true,
  },
  {
    id: "gamura-shield",
    name: "Gshield (GAMURA SHIELD)",
    cat: "Security & Privacy",
    tag: "Instant on-device scam check, link inspector & risk gauge",
    desc: "Gshield (GAMURA SHIELD) lets you paste any suspicious SMS, WhatsApp forward, email, or link for an instant on-device scam risk score (0–100), brand impersonation & URL check, red-flag breakdown, common scam education, and private local history.",
    url: "/gshield",
    c1: "#34d399",
    c2: "#059669",
    iconKind: "gshield",
    rating: 0,
    version: "1.0",
    age: "3+",
    dl: "0",
    size: "Web · 1 MB",
    isBuiltin: true,
  },
  {
    id: "gamura-fresh",
    name: "Gfresh (GAMURA FRESH)",
    cat: "Lifestyle",
    tag: "Use-first pantry expiry tracker, shopping list & waste insights",
    desc: "Gfresh (GAMURA FRESH) helps you cut food waste and save money: spotlight what expires first across Fridge, Freezer & Pantry, auto-populate your Shopping checklist when items are used up, and track your live Zero-Waste score.",
    url: "/gfresh",
    c1: "#10b981",
    c2: "#047857",
    iconKind: "gfresh",
    rating: 0,
    version: "1.0",
    age: "3+",
    dl: "0",
    size: "Web · 1 MB",
    isBuiltin: true,
  },
  {
    id: "gamura-gcard",
    name: "GAMURA CARD (Gcard)",
    cat: "Productivity",
    tag: "Digital business card, 3D flip studio, QR & live Gwallet sync",
    desc: "Design your interactive 3D digital business card with 6 layouts, 6 expressive fonts, 12 vector patterns, doodle & photo back stickers, QR sharing, vCard export, card collection, and real-time 1-tap Connect with Gwallet.",
    url: "/gcard",
    c1: "#0a8f5a",
    c2: "#064e3b",
    iconKind: "gcard",
    rating: 0,
    version: "1.0",
    age: "3+",
    dl: "0",
    size: "Web · 1 MB",
    isBuiltin: true,
  },
  {
    id: "gamura-gwallet",
    name: "Gwallet (GAMURA WALLET)",
    cat: "Finance",
    tag: "Smart passes, cards, NFC Tap-to-Pay, PIN lock & live Gcard sync",
    desc: "Keep your payment cards, IDs, transit passes, keys, and loyalty cards in one holographic Apple-style digital wallet. Features INR balance ledger, simulated NFC Tap-to-Pay, 4-digit PIN security, and real-time 1-tap Connect with GAMURA CARD (Gcard).",
    url: "/gwallet",
    c1: "#10b981",
    c2: "#05150f",
    iconKind: "gwallet",
    rating: 0,
    version: "1.0",
    age: "3+",
    dl: "0",
    size: "Web · 1 MB",
    isBuiltin: true,
  },
  {
    id: "gamura-for-business",
    name: "GAMURA FOR BUSINESS (GB)",
    cat: "Business",
    tag: "21 interactive business courses, video lessons, badges & certificates",
    desc: "GAMURA FOR BUSINESS (GB) is your interactive academy with 21 structured courses (84 lessons) spanning Business Fundamentals, Startups, Finance, Marketing, Sales, Leadership, Strategy, Operations, AI for Business & Personal Branding. Embed YouTube video lessons, complete practice tasks, unlock 6 badges, and export high-resolution PNG certificates.",
    url: "/gamura-for-business",
    c1: "#D97757",
    c2: "#8F4228",
    iconKind: "gb",
    rating: 0,
    version: "1.0",
    age: "3+",
    dl: "0",
    size: "Web · 2 MB",
    isBuiltin: true,
  },
  {
    id: "gamura-redesign",
    name: "GAMURA REDESIGN",
    cat: "Creative",
    tag: "Visual redesign studio & modern UI transformation hub",
    desc: "GAMURA REDESIGN brings modern UI/UX transformations, creative brand makeovers, and expressive visual redesign concepts together in a sleek web studio.",
    url: "https://gamuraredesign.vercel.app/",
    c1: "#0096C7",
    c2: "#023E8A",
    iconKind: "redesign",
    logoUrl: GAMURA_REDESIGN_LOGO_URL,
    logoFallbackUrl: GAMURA_REDESIGN_LOGO_FALLBACK,
    logoBg: "#FFFFFF",
    logoFit: "contain",
    rating: 0,
    version: "1.0",
    age: "3+",
    dl: "0",
    size: "Web · 2 MB",
    isBuiltin: true,
  },
  {
    id: "gamura-greetings",
    name: "GAMURA GREETINGS",
    cat: "Creative",
    tag: "Birthday, greeting, GAMURA ID & QR vCard studio",
    desc: "Create custom birthday & occasion greeting cards, gift vouchers, GAMURA identity ID cards, and digital business vCards with scannable QR codes, photo uploads, 8 metallic finishes, Front/Back view, My Cards library, QR scanner, and crisp PNG export.",
    url: "/gamura-greetings",
    c1: "#2f5bea",
    c2: "#e4372f",
    iconKind: "greetings",
    rating: 0,
    version: "1.0",
    age: "3+",
    dl: "0",
    size: "Web · 2 MB",
    isBuiltin: true,
  },
  {
    id: "gamura-operator",
    name: "GAMURA OPERATOR",
    cat: "Utilities",
    tag: "Apple-style universal remote for TV, PC, lights, fans & phones",
    desc: "Control Roku & Samsung Smart TVs, Windows/Linux/Mac PCs (precision multi-touch trackpad, keyboard, media & power), Home Assistant devices, Tasmota/Shelly/ESP32 HTTP plugs, Bluetooth LE gadgets, and live simulated devices in an Apple-style Control Center.",
    url: "/gamura-operator",
    c1: "#1D1D1F",
    c2: "#5E5CE6",
    iconKind: "operator",
    logoUrl: GAMURA_OPERATOR_LOGO_URL,
    logoBg: "#0b0b12",
    logoFit: "cover",
    rating: 0,
    version: "1.0",
    age: "3+",
    dl: "0",
    size: "Web · 1 MB",
    isBuiltin: true,
  },
  {
    id: "gamura-virus",
    name: "GAMURA VIRUS / AVAST",
    cat: "Utilities",
    tag: "On-device file malware scanner & phishing link safety checker",
    desc: "Analyze files, folders, and URLs directly on your device with zero uploads. Computes SHA-256 hashes, detects EICAR & disguised executables, inspects macros, PDF scripts, PowerShell payloads, punycode look-alike domains, and phishing links.",
    url: "/gamura-virus",
    c1: "#0071E3",
    c2: "#1F8A3B",
    iconKind: "virus",
    rating: 0,
    version: "1.0",
    age: "3+",
    dl: "0",
    size: "Web · 1 MB",
    isBuiltin: true,
  },
  {
    id: "gamura-keyboard",
    name: "GAMURA KEYBOARD",
    cat: "Utilities",
    tag: "Aurora glassmorphic bilingual EN + தமிழ் typing studio & virtual keyboard",
    desc: "Type smoothly with an interactive multi-theme virtual keyboard featuring English QWERTY & dual-page Tamil (தமிழ்) layouts, 8 atmospheric Aurora themes, Neon Canvas Glow Trail, long-press accents, spacebar cursor scrubbing, clipboard history with pins, custom snippets, and voice typing.",
    url: "/Gkeyboard",
    c1: "#7C3AED",
    c2: "#06B6D4",
    iconKind: "keyboard",
    logoUrl: GAMURA_KEYBOARD_LOGO_URL,
    logoFallbackUrl: "/assets/aistudio/icon-192_96ab5163.png",
    logoBg: "#4f46e5",
    logoFit: "cover",
    rating: 0,
    version: "1.0",
    age: "3+",
    dl: "0",
    size: "Web · 1 MB",
    isBuiltin: true,
  },
  {
    id: "gamura-chat",
    name: "GAMURA CHAT (Gchat)",
    cat: "Social",
    tag: "Fast real-time messaging & community hub",
    desc: "Connect, message, and collaborate in real time with GAMURA CHAT (Gchat) — a sleek instant messaging experience across the Gamura ecosystem.",
    url: "https://gamurachat.vercel.app/",
    c1: "#FBBF24",
    c2: "#EA580C",
    iconKind: "gchat",
    logoUrl: GAMURA_CHAT_LOGO_URL,
    logoFallbackUrl: GAMURA_CHAT_LOGO_FALLBACK,
    logoBg: "#F5EFE3",
    logoFit: "contain",
    rating: 0,
    version: "1.0",
    age: "3+",
    dl: "0",
    size: "Web · 1 MB",
    isBuiltin: true,
  },
  {
    id: "gamura-sense",
    name: "GAMURA SENSE",
    cat: "Utilities",
    tag: "Apple-style pocket instrument lab: sound meter, level, compass, g-force & latency",
    desc: "Measure your real world with five precision hardware instruments: real-time dB sound spectrum analyzer, calibrated bullseye bubble level, 360-degree rotating compass, 3-axis g-force & shake detector, and live device network/latency diagnostics in 6 languages.",
    url: "/gamura-sense",
    c1: "#14141F",
    c2: "#FF375F",
    iconKind: "sense",
    logoUrl: GAMURA_SENSE_LOGO_URL,
    logoFallbackUrl: GAMURA_SENSE_LOGO_FALLBACK,
    logoBg: "#0d0d16",
    logoFit: "cover",
    rating: 0,
    version: "1.0",
    age: "3+",
    dl: "0",
    size: "Web · 1 MB",
    isBuiltin: true,
  },
  {
    id: "gamura-loom",
    name: "GAMURA LOOM",
    cat: "Design",
    tag: "Apple-style diagram & whiteboard studio with smart flow connectors",
    desc: "Sketch flowcharts, system architectures, mind maps, and freehand concepts on an infinite dot-grid canvas. Switch across 5 curated themes (Aurora, Paper, Blueprint, Neon, Sunset), drop images, animate flowing connectors, apply hand-drawn sketch styling, and export high-res PNG, vector SVG, or JSON projects.",
    url: "/gamura-loom",
    c1: "#0D0B21",
    c2: "#7C5CFF",
    iconKind: "loom",
    rating: 0,
    version: "1.0",
    age: "3+",
    dl: "0",
    size: "Web · 1 MB",
    isBuiltin: true,
  },
  {
    id: "gamura-carom",
    name: "GAMURA CAROM BOARD",
    cat: "Games",
    tag: "Classic carrom board arcade with crisp striker physics & pockets",
    desc: "Play GAMURA Carom Board right in your browser — smooth striker control, realistic puck collisions, corner pockets, queen scoring, and classic wooden board aesthetics.",
    url: "https://caromboard.vercel.app/",
    c1: "#0F3D8A",
    c2: "#D97706",
    iconKind: "carom",
    logoUrl: GAMURA_CAROM_LOGO_URL,
    logoBg: "#FFFFFF",
    logoFit: "contain",
    rating: 0,
    version: "1.0",
    age: "3+",
    dl: "0",
    size: "Web · 1 MB",
    isBuiltin: true,
  },
  {
    id: "gamura-chess",
    name: "GAMURA CHESS (GCG)",
    cat: "Games",
    tag: "Play chess vs 7 AI bots, 20 career levels, 30 mate puzzles & 2-player local mode",
    desc: "Apple-style chess studio with a fast Web Worker AI engine (7 skill levels), 20-level career star ladder, 30 mate-in-1 and mate-in-2 puzzles, daily tasks, 8 handcrafted board themes, 6 piece sets including coin style, live chess clocks, move review, FEN import/export, and 2-player pass-and-play.",
    url: "/chess",
    c1: "#1D3A5C",
    c2: "#0A6CFF",
    iconKind: "chess",
    logoUrl: GAMURA_CHESS_LOGO_URL,
    logoFallbackUrl: GAMURA_CHESS_LOGO_FALLBACK,
    logoBg: "#FFFFFF",
    logoFit: "contain",
    rating: 0,
    version: "1.0",
    age: "3+",
    dl: "0",
    size: "Web · 1 MB",
    isBuiltin: true,
  },
  {
    id: "gamura-bottle-shooter",
    name: "GAMURA Bottle Shooter (GBS)",
    cat: "Games",
    tag: "3D bottle shooting arcade with 150 levels, 11 tools, 9 modes & local saves",
    desc: "Fast WebGL2 bottle shooter featuring 150 levels across 15 chapters and 6 arenas, 11 unlockable tools from slingshot to sniper and plasma, 12 equipment power-ups, 9 game modes including survival, boss rush, 2-player pass-and-play, clay shoot, and shooting ranges, with offline support and automatic local progress saving.",
    url: "/bottle-shooter",
    c1: "#3B379D",
    c2: "#141019",
    iconKind: "bottle",
    logoUrl: GAMURA_BOTTLE_SHOOTER_LOGO_URL,
    logoBg: "#141019",
    logoFit: "cover",
    rating: 0,
    version: "1.0",
    age: "7+",
    dl: "0",
    size: "Web · 0.2 MB",
    isBuiltin: true,
  },
  {
    id: "axiom-pro",
    name: "Axiom Pro By GAMURA",
    cat: "Tools",
    tag: "Scientific calculator, graphing plotter, programmer mode, EMI/GST, units & BMI",
    desc: "Titanium-dark precision math studio featuring a scientific calculator with DEG/RAD and memory, live 2D glowing function grapher, programmer base converter & bitwise ops, Loan EMI donut breakdown and GST slab calculator, interactive unit converter sliders, radial BMI gauge, history sheet, and light/dark theme toggle.",
    url: "/axiom",
    c1: "#2D2D32",
    c2: "#C75D00",
    iconKind: "axiom",
    logoUrl: AXIOM_PRO_LOGO_URL,
    logoBg: "#121214",
    logoFit: "cover",
    rating: 0,
    version: "1.0",
    age: "3+",
    dl: "0",
    size: "Web · 0.1 MB",
    isBuiltin: true,
  },
  {
    id: "aegamura",
    name: "Aegamura By GAMURA",
    cat: "Tools",
    tag: "21 zero-storage privacy, design, focus, logic & utility tools in your browser",
    desc: "All-in-one client-side suite with 21 tools across Privacy (PassForge, DiffGuard, ExifWipe, StegoVault, HashCore), Design (GlassLab, SVGOpt, TypeScale, IconForge, ColorSim), Focus (Ambience, PulsePace, ReactLab, BPMTap), Logic (RegexLens, DataFlow, ZoneWheel, UnitWatt), and Utility (CodeGrid QR, SpritzRead, DecideX). Zero storage, zero API keys, instant RAM wipe on close.",
    url: "/aegamura",
    c1: "#171C28",
    c2: "#3B82F6",
    iconKind: "aegamura",
    logoUrl: AEGAMURA_LOGO_URL,
    logoBg: "#0b0d12",
    logoFit: "cover",
    rating: 0,
    version: "2.0",
    age: "3+",
    dl: "0",
    size: "Web · 0.15 MB",
    isBuiltin: true,
  },
  {
    id: "aegalaxy",
    name: "Aegalaxy By GAMURA",
    cat: "Tools",
    tag: "74 free everyday tools across Money, Convert, Study, Text, Time, Security, Create, Fun & Calm",
    desc: "Fast, zero-storage toolbox with 74 browser-side utilities including Fair Split, EMI Planner, Compound Growth, Scientific Calculator, Unit & Base Converters, CGPA & Attendance Planners, Photo Shrinker, SHA Fingerprint, Password Maker, Sketch Pad, Pomodoro, Focus Noise, Read Aloud, and more. No account, no API keys, nothing saved.",
    url: "/aegalaxy",
    c1: "#0B1026",
    c2: "#B4307A",
    iconKind: "aegalaxy",
    logoUrl: AEGALAXY_LOGO_URL,
    logoBg: "#0b1026",
    logoFit: "cover",
    rating: 0,
    version: "1.0",
    age: "3+",
    dl: "0",
    size: "Web · 0.05 MB",
    isBuiltin: true,
  },
  {
    id: "gamura-calendar",
    name: "GAMURA Calendar",
    cat: "Productivity",
    tag: "Month, week, day, year & festival calendar with 24h ring, quick add, world clock & .ics sync",
    desc: "Apple-style calendar designed for speed and offline reliability. Switch between Month, Week, Day, Year, Agenda, and Tamil/India/World Festival views, add events with natural quick-add phrases, drag to reschedule, track your day on the 24-hour ring, check world clocks, use built-in date tools and focus timer, and export or import .ics and JSON backups.",
    url: "/calendar",
    c1: "#FF5A4E",
    c2: "#FF3B30",
    iconKind: "calendar",
    logoUrl: GAMURA_CALENDAR_LOGO_URL,
    logoBg: "#FFFFFF",
    logoFit: "cover",
    rating: 0,
    version: "3.0",
    age: "3+",
    dl: "0",
    size: "Web · 0.05 MB",
    isBuiltin: true,
  },
];

export function getAppVersion(app: StoreAppItem): string {
  if (app.version && app.version.trim()) return app.version.trim();
  return app.isBuiltin ? "2.0" : "1.0";
}

export function readStoreJson<T>(key: string, fallback: T): T {
  if (typeof window === "undefined") return fallback;
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

export function writeStoreJson(key: string, val: unknown) {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(key, JSON.stringify(val));
  } catch {
    // ignore storage errors
  }
}

export function getDefaultUniverseCategory(
  app: Pick<StoreAppItem, "cat" | "name" | "tag">,
): UniverseAppCategory {
  const catLower = (app.cat || "").trim().toLowerCase();

  if (catLower === "games" || catLower === "game") return "Games";
  if (
    catLower === "social" ||
    catLower === "communication" ||
    catLower === "marketplace"
  ) {
    return "Social";
  }
  if (catLower === "creative" || catLower === "music & audio") {
    return "Creative";
  }
  if (
    catLower === "productivity" ||
    catLower === "portfolio" ||
    catLower === "finance" ||
    catLower === "business"
  ) {
    return "Productivity";
  }
  if (catLower === "lifestyle" || catLower === "health & safety") {
    return "Lifestyle";
  }
  if (
    catLower === "utilities" ||
    catLower === "developer tools" ||
    catLower === "security & privacy" ||
    catLower === "platform" ||
    catLower === "ai"
  ) {
    return "Tools";
  }

  const combined = `${app.cat || ""} ${app.name || ""} ${app.tag || ""}`;
  if (/\b(game|arcade|play|puzzle|reflex|galaxy)\b/i.test(combined)) {
    return "Games";
  }
  if (/\b(social|chat|messeng|communit|friend|market)\b/i.test(combined)) {
    return "Social";
  }
  if (
    /\b(art|photo|camera|video|music|audio|design|cover|greeting)\b/i.test(
      combined,
    )
  ) {
    return "Creative";
  }
  if (
    /\b(note|pdf|resume|portfolio|slide|ppt|trade|wallet|card|business|work)\b/i.test(
      combined,
    )
  ) {
    return "Productivity";
  }
  if (/\b(fresh|food|health|life|fitness|safety)\b/i.test(combined)) {
    return "Lifestyle";
  }
  return "Tools";
}

export function getUniverseInstallMeta(): Record<
  string,
  UniverseInstallMetaEntry
> {
  return readStoreJson<Record<string, UniverseInstallMetaEntry>>(
    UNIVERSE_INSTALL_META_KEY,
    {},
  );
}

export function getUniverseCategory(
  app: StoreAppItem,
  metaMap?: Record<string, UniverseInstallMetaEntry>,
): UniverseAppCategory {
  const map = metaMap ?? getUniverseInstallMeta();
  const override = map[app.id]?.category;
  if (override && UNIVERSE_CATEGORIES.includes(override)) {
    return override;
  }
  return getDefaultUniverseCategory(app);
}

export function setUniverseAppCategoryOverride(
  appId: string,
  category: UniverseAppCategory | null,
) {
  const meta = getUniverseInstallMeta();
  const prev = meta[appId] || { installedAt: Date.now() };
  const nextEntry: UniverseInstallMetaEntry = {
    installedAt: prev.installedAt || Date.now(),
  };
  if (category) {
    nextEntry.category = category;
  }
  writeStoreJson(UNIVERSE_INSTALL_META_KEY, {
    ...meta,
    [appId]: nextEntry,
  });
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent(UNIVERSE_APPS_EVENT));
  }
}

export function formatInstalledDate(ms?: number): string {
  if (!ms || Number.isNaN(ms)) return "Installed recently";
  const d = new Date(ms);
  const now = new Date();
  const startOfToday = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate(),
  ).getTime();
  const startOfItemDay = new Date(
    d.getFullYear(),
    d.getMonth(),
    d.getDate(),
  ).getTime();
  const diffDays = Math.round((startOfToday - startOfItemDay) / 86400000);
  if (diffDays <= 0) return "Installed today";
  if (diffDays === 1) return "Installed yesterday";
  return `Installed ${d.toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    year: d.getFullYear() !== now.getFullYear() ? "numeric" : undefined,
  })}`;
}

export function getAllStoreApps(): StoreAppItem[] {
  const custom = readStoreJson<StoreAppItem[]>(CUSTOM_STORE_APPS_KEY, []);
  return [...BUILTIN_STORE_APPS, ...custom];
}

export function getUniverseInstalledApps(): StoreAppItem[] {
  const rawApps = readStoreJson<StoreAppItem[]>(UNIVERSE_APPS_KEY, []);
  if (rawApps.length === 0) return [];

  const meta = getUniverseInstallMeta();
  let metaDirty = false;
  const baseNow = Date.now();

  const hydrated = rawApps.map((app, idx) => {
    const existingTs = meta[app.id]?.installedAt ?? app.installedAt;
    if (typeof existingTs === "number" && Number.isFinite(existingTs)) {
      if (!meta[app.id]) {
        meta[app.id] = { installedAt: existingTs };
        metaDirty = true;
      }
      return { ...app, installedAt: existingTs };
    }
    const fallbackTs = baseNow - idx * 60000;
    meta[app.id] = {
      ...(meta[app.id] || {}),
      installedAt: fallbackTs,
    };
    metaDirty = true;
    return { ...app, installedAt: fallbackTs };
  });

  if (metaDirty) {
    writeStoreJson(UNIVERSE_INSTALL_META_KEY, meta);
  }
  return hydrated;
}

export function addAppToUniverse(app: StoreAppItem): StoreAppItem[] {
  const existing = getUniverseInstalledApps();
  const now = Date.now();
  const meta = getUniverseInstallMeta();
  const prevMeta = meta[app.id];
  const installedAt = prevMeta?.installedAt || app.installedAt || now;
  writeStoreJson(UNIVERSE_INSTALL_META_KEY, {
    ...meta,
    [app.id]: {
      ...(prevMeta || {}),
      installedAt,
    },
  });

  const stampedApp: StoreAppItem = { ...app, installedAt };
  const next = [stampedApp, ...existing.filter((x) => x.id !== app.id)];
  writeStoreJson(UNIVERSE_APPS_KEY, next);
  window.dispatchEvent(new CustomEvent(UNIVERSE_APPS_EVENT));
  return next;
}

export function removeAppFromUniverse(appId: string): StoreAppItem[] {
  const existing = getUniverseInstalledApps();
  const next = existing.filter((x) => x.id !== appId);
  writeStoreJson(UNIVERSE_APPS_KEY, next);
  window.dispatchEvent(new CustomEvent(UNIVERSE_APPS_EVENT));
  return next;
}

export function getMobileInstalledIds(): string[] {
  return readStoreJson<string[]>(MOBILE_APPS_KEY, []);
}

export function addMobileInstalledId(appId: string): string[] {
  const existing = getMobileInstalledIds();
  const next = existing.includes(appId) ? existing : [...existing, appId];
  writeStoreJson(MOBILE_APPS_KEY, next);
  return next;
}

export function removeMobileInstalledId(appId: string): string[] {
  const existing = getMobileInstalledIds();
  const next = existing.filter((x) => x !== appId);
  writeStoreJson(MOBILE_APPS_KEY, next);
  return next;
}

export function downloadStandaloneAppPackage(app: StoreAppItem) {
  if (typeof window === "undefined") return;
  const resolvedUrl = app.url.startsWith("/")
    ? `${window.location.origin}${app.url}`
    : app.url;
  const safeName = app.name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
  const logoMarkup = app.logoUrl
    ? `<div class="ic" style="background:#fff;border:1px solid rgba(0,0,0,.08);padding:8px;box-sizing:border-box"><img src="${app.logoUrl}" alt="${app.name}" referrerpolicy="no-referrer" style="width:100%;height:100%;object-fit:contain" /></div>`
    : `<div class="ic">${app.name.trim().charAt(0).toUpperCase()}</div>`;
  const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
  <title>${app.name} · Gamura App</title>
  <style>
    body{margin:0;min-height:100vh;display:grid;place-items:center;background:#F5F5F7;font-family:-apple-system,BlinkMacSystemFont,"SF Pro Display",sans-serif;color:#1D1D1F;padding:24px}
    .card{max-width:400px;width:100%;background:#fff;border-radius:28px;padding:32px;text-align:center;box-shadow:0 20px 50px rgba(0,0,0,.08);border:1px solid rgba(0,0,0,.06)}
    .ic{width:76px;height:76px;border-radius:20px;margin:0 auto 18px;display:grid;place-items:center;color:#fff;font-size:32px;font-weight:700;background:linear-gradient(145deg,${app.c1},${app.c2})}
    h1{margin:0 0 6px;font-size:22px;letter-spacing:-.02em}
    p{margin:0 0 24px;color:#6E6E73;font-size:14px;line-height:1.45}
    a{display:inline-block;width:100%;padding:13px 20px;border-radius:999px;background:#059669;color:#fff;font-weight:600;font-size:15px;text-decoration:none;box-sizing:border-box}
  </style>
</head>
<body>
  <div class="card">
    ${logoMarkup}
    <h1>${app.name}</h1>
    <p>${app.tag}</p>
    <a href="${resolvedUrl}" rel="noopener noreferrer">Launch ${app.name}</a>
  </div>
</body>
</html>`;

  const blob = new Blob([html], { type: "text/html;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `${safeName || "gamura"}-app.html`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 4000);
}

interface StoredRatingMap {
  [appId: string]: number;
}

export function getAppRatingStats(app: StoreAppItem): {
  average: number;
  totalVotes: number;
  userRating: number;
} {
  const ratings = readStoreJson<StoredRatingMap>(APP_RATINGS_KEY, {});
  const userRating = Number(ratings[app.id] || 0);
  const baseVotes = app.isBuiltin ? 120 : 12;
  if (userRating > 0) {
    const weighted = Number(
      (((app.rating || 4.8) * baseVotes + userRating) / (baseVotes + 1)).toFixed(1),
    );
    return {
      average: weighted,
      totalVotes: baseVotes + 1,
      userRating,
    };
  }
  return {
    average: Number((app.rating || 4.8).toFixed(1)),
    totalVotes: baseVotes,
    userRating: 0,
  };
}

export function rateStoreApp(app: StoreAppItem, stars: number) {
  const clamped = Math.max(1, Math.min(5, Math.round(stars)));
  const current = readStoreJson<StoredRatingMap>(APP_RATINGS_KEY, {});
  const next = { ...current, [app.id]: clamped };
  writeStoreJson(APP_RATINGS_KEY, next);
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent(APP_RATINGS_EVENT));
  }
  return getAppRatingStats(app);
}
