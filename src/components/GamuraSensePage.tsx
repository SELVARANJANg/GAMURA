import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Activity,
  ArrowLeft,
  Compass,
  Gauge,
  Home,
  Mic,
  Moon,
  Radio,
  Share2,
  SlidersHorizontal,
  Smartphone,
  Sun,
} from "lucide-react";

export interface GamuraSensePageProps {
  onBackHome: () => void;
  onBackStore?: () => void;
}

type TabId = "sound" | "level" | "compass" | "motion" | "device";
type LangCode = "en" | "es" | "fr" | "hi" | "ta" | "zh";
type AppearanceMode = "auto" | "light" | "dark";

interface ExtendedOrientationEvent extends DeviceOrientationEvent {
  webkitCompassHeading?: number;
}

interface PermissionRequestableEvent {
  requestPermission?: () => Promise<"granted" | "denied">;
}

interface NetworkInfoLike {
  effectiveType?: string;
  downlink?: number;
  rtt?: number;
  saveData?: boolean;
}

interface BatteryLike {
  level: number;
  charging: boolean;
  addEventListener: (type: string, listener: () => void) => void;
  removeEventListener: (type: string, listener: () => void) => void;
}

interface NavigatorSenseExt extends Navigator {
  standalone?: boolean;
  connection?: NetworkInfoLike;
  deviceMemory?: number;
  getBattery?: () => Promise<BatteryLike>;
}

const ACCENTS: Record<TabId, string> = {
  sound: "#ff375f",
  level: "#30d158",
  compass: "#ff9f0a",
  motion: "#bf5af2",
  device: "#0a84ff",
};

const TABS: TabId[] = ["sound", "level", "compass", "motion", "device"];
const SENSOR_TABS: TabId[] = ["level", "compass", "motion"];

const CARDINALS = [
  "N",
  "NNE",
  "NE",
  "ENE",
  "E",
  "ESE",
  "SE",
  "SSE",
  "S",
  "SSW",
  "SW",
  "WSW",
  "W",
  "WNW",
  "NW",
  "NNW",
];

const LANG_NAMES: Record<LangCode, string> = {
  en: "English",
  es: "Español",
  fr: "Français",
  hi: "हिन्दी",
  ta: "தமிழ்",
  zh: "中文",
};

const TRANSLATIONS: Record<LangCode, Record<string, string>> = {
  en: {
    sound: "Sound",
    level: "Level",
    compass: "Compass",
    motion: "Motion",
    device: "Device",
    start: "Start",
    stop: "Stop",
    reset: "Reset",
    share: "Share",
    calibrate: "Calibrate",
    min: "Min",
    avg: "Avg",
    max: "Max",
    peak: "Peak",
    shakes: "Shakes",
    enable: "Enable motion sensors",
    gateText: "This tool needs motion & orientation access.",
    soundNote:
      "Approximate, uncalibrated reading from your microphone. Audio never leaves your device and is never recorded.",
    levelNote:
      "Lay your phone flat. Tap Calibrate to set zero on any surface.",
    compassNote:
      "Hold flat, away from magnets and metal. Move in a figure-8 to calibrate.",
    motionNote: "Measures acceleration in g. At rest ≈ 1.00 g. Free fall ≈ 0 g.",
    quiet: "Quiet",
    normal: "Normal",
    loud: "Loud",
    harmful: "Harmful with long exposure",
    level_ok: "Level",
    off_level: "Off level",
    still: "Still",
    moving: "Moving",
    freefall: "Free fall!",
    shaking: "Shaking",
    ping: "Test latency",
    language: "Language",
    privacy: "Privacy",
    privacyText:
      "Everything runs on your device. No accounts, no analytics, no storage, no API keys. Close the app and every reading is gone.",
    online: "Online",
    offline: "Offline",
    copied: "Copied to clipboard",
    denied: "Permission denied",
    unsupported: "No hardware sensor detected",
    tapStart: "Tap Start",
  },
  es: {
    sound: "Sonido",
    level: "Nivel",
    compass: "Brújula",
    motion: "Movimiento",
    device: "Dispositivo",
    start: "Iniciar",
    stop: "Detener",
    reset: "Reiniciar",
    share: "Compartir",
    calibrate: "Calibrar",
    min: "Mín",
    avg: "Prom",
    max: "Máx",
    peak: "Pico",
    shakes: "Sacudidas",
    enable: "Activar sensores",
    gateText: "Esta herramienta necesita acceso a los sensores de movimiento.",
    soundNote:
      "Lectura aproximada y sin calibrar del micrófono. El audio nunca sale de tu dispositivo ni se graba.",
    levelNote:
      "Coloca el teléfono plano. Toca Calibrar para fijar el cero en cualquier superficie.",
    compassNote:
      "Mantén el teléfono plano y lejos de imanes y metales. Haz un 8 en el aire para calibrar.",
    motionNote:
      "Mide la aceleración en g. En reposo ≈ 1,00 g. Caída libre ≈ 0 g.",
    quiet: "Silencio",
    normal: "Normal",
    loud: "Ruidoso",
    harmful: "Dañino con exposición prolongada",
    level_ok: "Nivelado",
    off_level: "Inclinado",
    still: "Quieto",
    moving: "En movimiento",
    freefall: "¡Caída libre!",
    shaking: "Sacudiendo",
    ping: "Probar latencia",
    language: "Idioma",
    privacy: "Privacidad",
    privacyText:
      "Todo se ejecuta en tu dispositivo. Sin cuentas, analíticas, almacenamiento ni claves API. Al cerrar la app, todo se borra.",
    online: "En línea",
    offline: "Sin conexión",
    copied: "Copiado",
    denied: "Permiso denegado",
    unsupported: "No compatible con este dispositivo",
    tapStart: "Toca Iniciar",
  },
  fr: {
    sound: "Son",
    level: "Niveau",
    compass: "Boussole",
    motion: "Mouvement",
    device: "Appareil",
    start: "Démarrer",
    stop: "Arrêter",
    reset: "Réinitialiser",
    share: "Partager",
    calibrate: "Calibrer",
    min: "Min",
    avg: "Moy",
    max: "Max",
    peak: "Pic",
    shakes: "Secousses",
    enable: "Activer les capteurs",
    gateText: "Cet outil a besoin d’accéder aux capteurs de mouvement.",
    soundNote:
      "Mesure approximative et non calibrée du micro. L’audio ne quitte jamais votre appareil et n’est jamais enregistré.",
    levelNote:
      "Posez le téléphone à plat. Touchez Calibrer pour définir le zéro sur n’importe quelle surface.",
    compassNote:
      "Tenez-le à plat, loin des aimants et du métal. Faites un 8 dans l’air pour calibrer.",
    motionNote:
      "Mesure l’accélération en g. Au repos ≈ 1,00 g. Chute libre ≈ 0 g.",
    quiet: "Calme",
    normal: "Normal",
    loud: "Bruyant",
    harmful: "Nocif en cas d’exposition prolongée",
    level_ok: "De niveau",
    off_level: "Incliné",
    still: "Immobile",
    moving: "En mouvement",
    freefall: "Chute libre !",
    shaking: "Secoué",
    ping: "Tester la latence",
    language: "Langue",
    privacy: "Confidentialité",
    privacyText:
      "Tout s’exécute sur votre appareil. Aucun compte, aucune analyse, aucun stockage, aucune clé API. Fermez l’app et tout disparaît.",
    online: "En ligne",
    offline: "Hors ligne",
    copied: "Copié",
    denied: "Autorisation refusée",
    unsupported: "Non pris en charge sur cet appareil",
    tapStart: "Touchez Démarrer",
  },
  hi: {
    sound: "ध्वनि",
    level: "लेवल",
    compass: "कम्पास",
    motion: "गति",
    device: "डिवाइस",
    start: "शुरू",
    stop: "रोकें",
    reset: "रीसेट",
    share: "शेयर",
    calibrate: "कैलिब्रेट",
    min: "न्यूनतम",
    avg: "औसत",
    max: "अधिकतम",
    peak: "शिखर",
    shakes: "झटके",
    enable: "मोशन सेंसर चालू करें",
    gateText: "इस टूल को मोशन और ओरिएंटेशन एक्सेस चाहिए।",
    soundNote:
      "माइक्रोफ़ोन से अनुमानित, बिना कैलिब्रेशन वाली रीडिंग। ऑडियो आपके डिवाइस से बाहर नहीं जाता और रिकॉर्ड नहीं होता।",
    levelNote:
      "फ़ोन को सपाट रखें। किसी भी सतह पर शून्य सेट करने के लिए कैलिब्रेट दबाएँ।",
    compassNote:
      "फ़ोन को सपाट पकड़ें, चुंबक और धातु से दूर। कैलिब्रेट करने के लिए हवा में 8 बनाएँ।",
    motionNote: "g में त्वरण मापता है। स्थिर ≈ 1.00 g। मुक्त पतन ≈ 0 g।",
    quiet: "शांत",
    normal: "सामान्य",
    loud: "तेज़",
    harmful: "लंबे समय तक सुनने पर हानिकारक",
    level_ok: "बराबर",
    off_level: "झुका हुआ",
    still: "स्थिर",
    moving: "हिल रहा है",
    freefall: "मुक्त पतन!",
    shaking: "हिलाया जा रहा है",
    ping: "लेटेंसी जाँचें",
    language: "भाषा",
    privacy: "गोपनीयता",
    privacyText:
      "सब कुछ आपके डिवाइस पर चलता है। कोई अकाउंट, एनालिटिक्स, स्टोरेज या API कुंजी नहीं। ऐप बंद करते ही सारी रीडिंग मिट जाती है।",
    online: "ऑनलाइन",
    offline: "ऑफ़लाइन",
    copied: "कॉपी हो गया",
    denied: "अनुमति अस्वीकृत",
    unsupported: "इस डिवाइस पर समर्थित नहीं",
    tapStart: "शुरू दबाएँ",
  },
  ta: {
    sound: "ஒலி",
    level: "சமநிலை",
    compass: "திசைகாட்டி",
    motion: "இயக்கம்",
    device: "சாதனம்",
    start: "தொடங்கு",
    stop: "நிறுத்து",
    reset: "மீட்டமை",
    share: "பகிர்",
    calibrate: "அளவுசீர்",
    min: "குறைந்தது",
    avg: "சராசரி",
    max: "அதிகம்",
    peak: "உச்சம்",
    shakes: "குலுக்கல்",
    enable: "இயக்க உணரிகளை இயக்கு",
    gateText: "இந்த கருவிக்கு இயக்கம் மற்றும் திசை அணுகல் தேவை.",
    soundNote:
      "மைக்ரோஃபோனில் இருந்து தோராய, அளவுசீர் செய்யப்படாத அளவீடு. ஒலி உங்கள் சாதனத்தை விட்டு வெளியேறாது, பதிவு செய்யப்படாது.",
    levelNote:
      "தொலைபேசியை தட்டையாக வைக்கவும். எந்த மேற்பரப்பிலும் பூஜ்யம் அமைக்க அளவுசீர் அழுத்தவும்.",
    compassNote:
      "தட்டையாகப் பிடிக்கவும், காந்தம் மற்றும் உலோகத்திலிருந்து விலகி. அளவுசீர் செய்ய காற்றில் 8 வரையவும்.",
    motionNote:
      "g அலகில் முடுக்கத்தை அளக்கிறது. ஓய்வில் ≈ 1.00 g. சுதந்திர வீழ்ச்சி ≈ 0 g.",
    quiet: "அமைதி",
    normal: "இயல்பு",
    loud: "சத்தம்",
    harmful: "நீண்ட நேரம் கேட்டால் தீங்கு",
    level_ok: "சமநிலை",
    off_level: "சாய்வு",
    still: "அசைவற்றது",
    moving: "நகர்கிறது",
    freefall: "சுதந்திர வீழ்ச்சி!",
    shaking: "குலுக்கப்படுகிறது",
    ping: "தாமதம் சோதி",
    language: "மொழி",
    privacy: "தனியுரிமை",
    privacyText:
      "எல்லாம் உங்கள் சாதனத்திலேயே இயங்கும். கணக்கு, பகுப்பாய்வு, சேமிப்பு, API விசைகள் இல்லை. செயலியை மூடினால் அனைத்தும் அழியும்.",
    online: "இணையத்தில்",
    offline: "இணைப்பில்லை",
    copied: "நகலெடுக்கப்பட்டது",
    denied: "அனுமதி மறுக்கப்பட்டது",
    unsupported: "இந்த சாதனத்தில் ஆதரவில்லை",
    tapStart: "தொடங்கு அழுத்தவும்",
  },
  zh: {
    sound: "声音",
    level: "水平仪",
    compass: "指南针",
    motion: "运动",
    device: "设备",
    start: "开始",
    stop: "停止",
    reset: "重置",
    share: "分享",
    calibrate: "校准",
    min: "最小",
    avg: "平均",
    max: "最大",
    peak: "峰值",
    shakes: "摇晃",
    enable: "启用运动传感器",
    gateText: "此工具需要运动与方向传感器权限。",
    soundNote:
      "来自麦克风的近似、未校准读数。音频不会离开你的设备，也不会被录制。",
    levelNote: "将手机平放。点按“校准”可在任意表面设为零点。",
    compassNote:
      "请平持手机，远离磁铁和金属。在空中画 8 字进行校准。",
    motionNote: "以 g 为单位测量加速度。静止 ≈ 1.00 g，自由落体 ≈ 0 g。",
    quiet: "安静",
    normal: "正常",
    loud: "吵闹",
    harmful: "长时间暴露有害",
    level_ok: "水平",
    off_level: "倾斜",
    still: "静止",
    moving: "移动中",
    freefall: "自由落体！",
    shaking: "摇晃中",
    ping: "测试延迟",
    language: "语言",
    privacy: "隐私",
    privacyText:
      "一切都在你的设备上运行。没有账号、没有分析、没有存储、没有 API 密钥。关闭应用后所有读数都会消失。",
    online: "在线",
    offline: "离线",
    copied: "已复制",
    denied: "权限被拒绝",
    unsupported: "此设备不支持",
    tapStart: "点按开始",
  },
};

const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
const mod = (a: number, n: number) => ((a % n) + n) % n;
const sleep = (ms: number) => new Promise((r) => window.setTimeout(r, ms));

function drawRoundedBar(
  c: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  const rad = Math.min(r, w / 2, h / 2);
  c.beginPath();
  c.moveTo(x + rad, y);
  c.arcTo(x + w, y, x + w, y + h, rad);
  c.arcTo(x + w, y + h, x, y + h, rad);
  c.arcTo(x, y + h, x, y, rad);
  c.arcTo(x, y, x + w, y, rad);
  c.closePath();
}

function fitCanvas(canvas: HTMLCanvasElement) {
  const r = canvas.getBoundingClientRect();
  const d = Math.min(window.devicePixelRatio || 1, 3);
  const w = Math.max(1, Math.round(r.width * d));
  const h = Math.max(1, Math.round(r.height * d));
  if (canvas.width !== w || canvas.height !== h) {
    canvas.width = w;
    canvas.height = h;
  }
  return [canvas.getContext("2d"), w, h, d] as const;
}

export default function GamuraSensePage({
  onBackHome,
  onBackStore,
}: GamuraSensePageProps) {
  const [activeTab, setActiveTab] = useState<TabId>(() => {
    if (typeof window !== "undefined") {
      const h = window.location.hash.replace("#", "") as TabId;
      if (TABS.includes(h)) return h;
    }
    return "sound";
  });

  const [lang, setLang] = useState<LangCode>(() => {
    if (typeof navigator !== "undefined") {
      const candidates = (navigator.languages || [navigator.language || "en"]).map(
        (l) => l.slice(0, 2).toLowerCase() as LangCode,
      );
      const hit = candidates.find((c) => Boolean(TRANSLATIONS[c]));
      if (hit) return hit;
    }
    return "en";
  });

  const [appearance, setAppearance] = useState<AppearanceMode>("dark");
  const [systemDark, setSystemDark] = useState<boolean>(() =>
    typeof window !== "undefined"
      ? window.matchMedia("(prefers-color-scheme: dark)").matches
      : true,
  );
  const isDark =
    appearance === "dark" || (appearance === "auto" && systemDark);

  const t = useCallback(
    (key: string) => TRANSLATIONS[lang]?.[key] || TRANSLATIONS.en[key] || key,
    [lang],
  );

  // Toast state
  const [toastMsg, setToastMsg] = useState("");
  const [toastShow, setToastShow] = useState(false);
  const toastTimerRef = useRef<number | null>(null);

  const showToast = useCallback((msg: string) => {
    setToastMsg(msg);
    setToastShow(true);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToastShow(false), 2200);
  }, []);

  // Desktop / no-sensor interactive preview simulator
  const [simEnabled, setSimEnabled] = useState(false);
  const simPhaseRef = useRef(0);

  // Motion sensor permission state (iOS)
  const needsGate = useMemo(() => {
    if (typeof window === "undefined") return false;
    const dm = window.DeviceMotionEvent as unknown as PermissionRequestableEvent | undefined;
    const dor = window.DeviceOrientationEvent as unknown as PermissionRequestableEvent | undefined;
    return Boolean(
      (dm && typeof dm.requestPermission === "function") ||
        (dor && typeof dor.requestPermission === "function"),
    );
  }, []);
  const [sensorAttached, setSensorAttached] = useState<boolean>(() => !needsGate);

  // Shared hardware sensor refs (in memory only)
  const sensorRef = useRef<{
    ori: DeviceOrientationEvent | null;
    abs: DeviceOrientationEvent | null;
    mot: DeviceMotionEvent | null;
    iosHeading: number | null;
  }>({ ori: null, abs: null, mot: null, iosHeading: null });

  // Sound state & refs
  const [soundRunning, setSoundRunning] = useState(false);
  const [soundDb, setSoundDb] = useState<string>("--");
  const [soundLabel, setSoundLabel] = useState<string>(() => t("tapStart"));
  const [soundColor, setSoundColor] = useState<string>("");
  const [soundPct, setSoundPct] = useState<number>(0);
  const [soundMin, setSoundMin] = useState<string>("--");
  const [soundAvg, setSoundAvg] = useState<string>("--");
  const [soundMax, setSoundMax] = useState<string>("--");

  const specCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const fbufRef = useRef<Uint8Array<ArrayBuffer> | null>(null);
  const tbufRef = useRef<Float32Array<ArrayBuffer> | null>(null);
  const soundStatsRef = useRef({
    running: false,
    db: 0,
    min: Infinity,
    max: -Infinity,
    sum: 0,
    n: 0,
    started: 0,
  });

  // Level state & refs
  const [lvAngle, setLvAngle] = useState("--");
  const [lvX, setLvX] = useState("--");
  const [lvY, setLvY] = useState("--");
  const [lvLabel, setLvLabel] = useState("");
  const [lvOk, setLvOk] = useState(false);
  const [lvBubblePos, setLvBubblePos] = useState({ cx: 0, cy: 0 });
  const lvRef = useRef({ offB: 0, offG: 0, sx: 0, sy: 0, ok: false });

  // Compass state & refs
  const [cpDeg, setCpDeg] = useState("--");
  const [cpCard, setCpCard] = useState("");
  const [cpDialRot, setCpDialRot] = useState(0);
  const cpCurRef = useRef<number | null>(null);

  // Motion state & refs
  const [mgG, setMgG] = useState("--");
  const [mgLabel, setMgLabel] = useState("");
  const [mgPeak, setMgPeak] = useState("--");
  const [mgShakes, setMgShakes] = useState(0);
  const mgCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const mgRef = useRef({
    hist: [] as number[],
    peak: 0,
    shakes: 0,
    lastShake: 0,
    gs: 1,
  });

  // Device diagnostics state
  const [batteryInfo, setBatteryInfo] = useState<{
    level: number;
    charging: boolean;
  } | null>(null);
  const [pingTxt, setPingTxt] = useState("");
  const [isPinging, setIsPinging] = useState(false);
  const [isOnline, setIsOnline] = useState(() =>
    typeof navigator !== "undefined" ? navigator.onLine : true,
  );

  // Wake lock refs
  const wakeRef = useRef<{ release: () => Promise<void> } | null>(null);
  const wantAwakeRef = useRef(false);

  const keepAwake = useCallback(async (on: boolean) => {
    wantAwakeRef.current = on;
    const nav = navigator as NavigatorSenseExt;
    try {
      if (on && nav.wakeLock && !wakeRef.current) {
        const sentinel = await nav.wakeLock.request("screen");
        wakeRef.current = sentinel;
        sentinel.addEventListener("release", () => {
          wakeRef.current = null;
        });
      } else if (!on && wakeRef.current) {
        await wakeRef.current.release();
        wakeRef.current = null;
      }
    } catch {
      // wakeLock optional
    }
  }, []);

  // Sync document title + system color scheme listener
  useEffect(() => {
    const prevTitle = document.title;
    document.title = "GAMURA Sense";
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    const onMq = (e: MediaQueryListEvent) => setSystemDark(e.matches);
    mq.addEventListener("change", onMq);
    return () => {
      document.title = prevTitle;
      mq.removeEventListener("change", onMq);
    };
  }, []);

  const stopSound = useCallback(() => {
    const wasRunning = soundStatsRef.current.running;
    soundStatsRef.current.running = false;
    setSoundRunning(false);
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((tr) => tr.stop());
      streamRef.current = null;
    }
    if (audioCtxRef.current) {
      audioCtxRef.current.close().catch(() => {});
      audioCtxRef.current = null;
    }
    analyserRef.current = null;
    setSoundDb("--");
    setSoundLabel(t("tapStart"));
    setSoundColor("");
    setSoundPct(0);
    if (wasRunning) void keepAwake(false);
  }, [keepAwake, t]);

  const startOrToggleSound = useCallback(async () => {
    if (soundStatsRef.current.running) {
      stopSound();
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: false,
          noiseSuppression: false,
          autoGainControl: false,
        },
      });
      const AudioCtor =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext })
          .webkitAudioContext;
      const ctx = new AudioCtor();
      if (ctx.state === "suspended") await ctx.resume();
      const an = ctx.createAnalyser();
      an.fftSize = 2048;
      an.smoothingTimeConstant = 0.75;
      ctx.createMediaStreamSource(stream).connect(an);

      streamRef.current = stream;
      audioCtxRef.current = ctx;
      analyserRef.current = an;
      tbufRef.current = new Float32Array(new ArrayBuffer(an.fftSize * 4));
      fbufRef.current = new Uint8Array(new ArrayBuffer(an.frequencyBinCount));
      soundStatsRef.current = {
        running: true,
        db: 0,
        min: Infinity,
        max: -Infinity,
        sum: 0,
        n: 0,
        started: performance.now(),
      };
      setSoundMin("--");
      setSoundAvg("--");
      setSoundMax("--");
      setSoundRunning(true);
      void keepAwake(true);
    } catch {
      showToast(t("denied"));
    }
  }, [keepAwake, showToast, stopSound, t]);

  const resetSoundStats = () => {
    soundStatsRef.current.min = Infinity;
    soundStatsRef.current.max = -Infinity;
    soundStatsRef.current.sum = 0;
    soundStatsRef.current.n = 0;
    setSoundMin("--");
    setSoundAvg("--");
    setSoundMax("--");
  };

  // Attach hardware motion/orientation events when permitted
  useEffect(() => {
    if (!sensorAttached) return;
    const onOri = (e: DeviceOrientationEvent) => {
      const ext = e as ExtendedOrientationEvent;
      sensorRef.current.ori = e;
      if (typeof ext.webkitCompassHeading === "number") {
        sensorRef.current.iosHeading = ext.webkitCompassHeading;
      }
    };
    const onAbs = (e: DeviceOrientationEvent) => {
      sensorRef.current.abs = e;
    };
    const onMot = (e: DeviceMotionEvent) => {
      sensorRef.current.mot = e;
    };
    window.addEventListener("deviceorientation", onOri);
    window.addEventListener("deviceorientationabsolute", onAbs as EventListener);
    window.addEventListener("devicemotion", onMot);
    return () => {
      window.removeEventListener("deviceorientation", onOri);
      window.removeEventListener(
        "deviceorientationabsolute",
        onAbs as EventListener,
      );
      window.removeEventListener("devicemotion", onMot);
    };
  }, [sensorAttached]);

  // Battery & online listeners
  useEffect(() => {
    const nav = navigator as NavigatorSenseExt;
    let batObj: BatteryLike | null = null;
    const updateBat = () => {
      if (batObj) {
        setBatteryInfo({ level: batObj.level, charging: batObj.charging });
      }
    };
    if (nav.getBattery) {
      nav
        .getBattery()
        .then((b) => {
          batObj = b;
          updateBat();
          b.addEventListener("levelchange", updateBat);
          b.addEventListener("chargingchange", updateBat);
        })
        .catch(() => {});
    }
    const onOnline = () => setIsOnline(true);
    const onOffline = () => setIsOnline(false);
    window.addEventListener("online", onOnline);
    window.addEventListener("offline", onOffline);
    return () => {
      if (batObj) {
        batObj.removeEventListener("levelchange", updateBat);
        batObj.removeEventListener("chargingchange", updateBat);
      }
      window.removeEventListener("online", onOnline);
      window.removeEventListener("offline", onOffline);
    };
  }, []);

  // Visibility guard: stop mic if backgrounded, cleanup all on unmount
  useEffect(() => {
    const onVis = () => {
      if (document.hidden && soundStatsRef.current.running) {
        stopSound();
      }
      if (!document.hidden && wantAwakeRef.current) {
        void keepAwake(true);
      }
    };
    document.addEventListener("visibilitychange", onVis);
    return () => {
      document.removeEventListener("visibilitychange", onVis);
      stopSound();
      void keepAwake(false);
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    };
  }, [keepAwake, stopSound]);

  // Main animation frame loop for active instrument
  useEffect(() => {
    let rafId = 0;

    const drawSpectrum = (col: string | null) => {
      const cv = specCanvasRef.current;
      if (!cv) return;
      const [c, w, h, d] = fitCanvas(cv);
      if (!c) return;
      c.clearRect(0, 0, w, h);
      const fbuf = fbufRef.current;
      const N = 36;
      const gap = 4 * d;
      const bw = (w - gap * (N - 1)) / N;
      for (let i = 0; i < N; i++) {
        let v = 0;
        if (col && fbuf) {
          const lo = Math.floor(Math.pow(fbuf.length, i / N));
          const hi = Math.max(
            lo + 1,
            Math.floor(Math.pow(fbuf.length, (i + 1) / N)),
          );
          let m = 0;
          for (let k = lo; k < hi && k < fbuf.length; k++) {
            m = Math.max(m, fbuf[k]);
          }
          v = m / 255;
        } else if (simEnabled && activeTab === "sound") {
          v =
            0.18 +
            0.55 *
              Math.abs(Math.sin(simPhaseRef.current * 2.4 + i * 0.35)) *
              Math.cos(i * 0.14 + simPhaseRef.current);
          v = clamp(v, 0.05, 0.92);
        }
        const bh = Math.max(4 * d, v * h);
        c.fillStyle =
          col ||
          (simEnabled && activeTab === "sound"
            ? ACCENTS.sound
            : "rgba(128,128,128,0.28)");
        drawRoundedBar(c, i * (bw + gap), h - bh, bw, bh, 6 * d);
        c.fill();
      }
    };

    const drawMotionGraph = () => {
      const cv = mgCanvasRef.current;
      if (!cv) return;
      const [c, w, h, d] = fitCanvas(cv);
      if (!c) return;
      c.clearRect(0, 0, w, h);
      const Y = (g: number) => h - clamp(g / 3, 0, 1) * h;
      c.strokeStyle = "rgba(128,128,128,0.4)";
      c.lineWidth = d;
      c.setLineDash([6 * d, 6 * d]);
      c.beginPath();
      c.moveTo(0, Y(1));
      c.lineTo(w, Y(1));
      c.stroke();
      c.setLineDash([]);
      const hist = mgRef.current.hist;
      if (hist.length < 2) return;
      c.strokeStyle = "#bf5af2";
      c.lineWidth = 2.5 * d;
      c.lineJoin = "round";
      c.lineCap = "round";
      c.beginPath();
      hist.forEach((g, i) => {
        const x = (i / 199) * w;
        if (i === 0) c.moveTo(x, Y(g));
        else c.lineTo(x, Y(g));
      });
      c.stroke();
    };

    const step = () => {
      rafId = window.requestAnimationFrame(step);
      if (document.hidden) return;
      simPhaseRef.current += 0.032;

      if (activeTab === "sound") {
        const st = soundStatsRef.current;
        if (st.running && analyserRef.current && tbufRef.current && fbufRef.current) {
          analyserRef.current.getFloatTimeDomainData(tbufRef.current);
          let sumSq = 0;
          for (let i = 0; i < tbufRef.current.length; i++) {
            sumSq += tbufRef.current[i] * tbufRef.current[i];
          }
          const inst = clamp(
            20 * Math.log10(Math.sqrt(sumSq / tbufRef.current.length) || 1e-8) +
              90,
            0,
            120,
          );
          st.db += (inst - st.db) * 0.25;
          analyserRef.current.getByteFrequencyData(fbufRef.current);
          const lv =
            st.db < 45
              ? "quiet"
              : st.db < 70
                ? "normal"
                : st.db < 85
                  ? "loud"
                  : "harmful";
          const col = `hsl(${clamp(140 - st.db * 1.4, 0, 140)} 85% 55%)`;
          setSoundDb(String(Math.round(st.db)));
          setSoundLabel(t(lv));
          setSoundColor(col);
          setSoundPct((st.db / 120) * 100);
          if (performance.now() - st.started > 600) {
            st.min = Math.min(st.min, st.db);
            st.max = Math.max(st.max, st.db);
            st.sum += st.db;
            st.n += 1;
            setSoundMin(String(Math.round(st.min)));
            setSoundAvg(String(Math.round(st.sum / st.n)));
            setSoundMax(String(Math.round(st.max)));
          }
          drawSpectrum(col);
        } else if (simEnabled) {
          const simDb =
            52 +
            16 * Math.sin(simPhaseRef.current * 1.3) +
            8 * Math.cos(simPhaseRef.current * 3.1);
          const col = `hsl(${clamp(140 - simDb * 1.4, 0, 140)} 85% 55%)`;
          const lv = simDb < 45 ? "quiet" : simDb < 70 ? "normal" : "loud";
          setSoundDb(String(Math.round(simDb)));
          setSoundLabel(`${t(lv)} · Sim`);
          setSoundColor(col);
          setSoundPct((simDb / 120) * 100);
          drawSpectrum(col);
        } else {
          drawSpectrum(null);
        }
      } else if (activeTab === "level") {
        const o = sensorRef.current.ori;
        let beta: number | null = o?.beta ?? null;
        let gamma: number | null = o?.gamma ?? null;
        if ((beta == null || gamma == null) && simEnabled) {
          beta = Math.sin(simPhaseRef.current * 0.7) * 4.5;
          gamma = Math.cos(simPhaseRef.current * 0.9) * 5.2;
        }
        if (beta == null || gamma == null) {
          setLvAngle("--");
          setLvX("--");
          setLvY("--");
          setLvLabel(t("unsupported"));
          setLvOk(false);
        } else {
          const st = lvRef.current;
          st.sx += (gamma - st.offG - st.sx) * 0.2;
          st.sy += (beta - st.offB - st.sy) * 0.2;
          const a = Math.hypot(st.sx, st.sy);
          const k = 78 / 25;
          let bx = -st.sx * k;
          let by = -st.sy * k;
          const mag = Math.hypot(bx, by);
          if (mag > 78) {
            bx *= 78 / mag;
            by *= 78 / mag;
          }
          const nowOk = a < 0.6;
          if (nowOk && !st.ok && navigator.vibrate) {
            navigator.vibrate(12);
          }
          st.ok = nowOk;
          setLvAngle(a.toFixed(1));
          setLvX(`${st.sx.toFixed(1)}°`);
          setLvY(`${st.sy.toFixed(1)}°`);
          setLvBubblePos({ cx: Number(bx.toFixed(1)), cy: Number(by.toFixed(1)) });
          setLvOk(nowOk);
          setLvLabel(nowOk ? t("level_ok") : t("off_level"));
        }
      } else if (activeTab === "compass") {
        const s = sensorRef.current;
        let h: number | null = null;
        if (s.iosHeading != null) h = s.iosHeading;
        else if (s.abs && s.abs.alpha != null) h = mod(360 - s.abs.alpha, 360);
        else if (s.ori && s.ori.absolute && s.ori.alpha != null)
          h = mod(360 - s.ori.alpha, 360);
        else if (simEnabled) {
          h = mod(45 + Math.sin(simPhaseRef.current * 0.45) * 32, 360);
        }

        if (h == null) {
          setCpDeg("--");
          setCpCard(t("unsupported"));
        } else {
          if (cpCurRef.current == null) cpCurRef.current = h;
          cpCurRef.current = mod(
            cpCurRef.current + (mod(h - cpCurRef.current + 540, 360) - 180) * 0.15,
            360,
          );
          const degVal = Math.round(cpCurRef.current) % 360;
          setCpDialRot(-cpCurRef.current);
          setCpDeg(String(degVal));
          setCpCard(CARDINALS[Math.round(cpCurRef.current / 22.5) % 16]);
        }
      } else if (activeTab === "motion") {
        const m = sensorRef.current.mot;
        const a = m?.accelerationIncludingGravity;
        let gVal: number | null = null;
        if (a && a.x != null && a.y != null && a.z != null) {
          gVal = Math.hypot(a.x, a.y, a.z) / 9.80665;
        } else if (simEnabled) {
          gVal =
            1.0 +
            0.14 * Math.sin(simPhaseRef.current * 2.1) +
            0.08 * Math.cos(simPhaseRef.current * 5.2);
        }

        if (gVal == null) {
          setMgG("--");
          setMgLabel(t("unsupported"));
          drawMotionGraph();
        } else {
          const st = mgRef.current;
          st.gs += (gVal - st.gs) * 0.35;
          st.hist.push(gVal);
          if (st.hist.length > 200) st.hist.shift();
          st.peak = Math.max(st.peak, gVal);
          const now = performance.now();
          if (Math.abs(gVal - 1) > 1.2 && now - st.lastShake > 500) {
            st.shakes += 1;
            st.lastShake = now;
          }
          const dv = Math.abs(gVal - 1);
          const statusKey =
            gVal < 0.35
              ? "freefall"
              : dv > 0.6
                ? "shaking"
                : dv > 0.08
                  ? "moving"
                  : "still";
          setMgG(st.gs.toFixed(2));
          setMgLabel(t(statusKey));
          setMgPeak(st.peak.toFixed(2));
          setMgShakes(st.shakes);
          drawMotionGraph();
        }
      }
    };

    rafId = window.requestAnimationFrame(step);
    return () => window.cancelAnimationFrame(rafId);
  }, [activeTab, simEnabled, t]);

  const handleTabChange = (tab: TabId) => {
    if (activeTab === "sound" && tab !== "sound") {
      stopSound();
    }
    setActiveTab(tab);
    void keepAwake(SENSOR_TABS.includes(tab));
    try {
      window.history.replaceState(null, "", `#${tab}`);
    } catch {
      // ignore
    }
  };

  const handleRequestSensorPermission = async () => {
    try {
      const dm = window.DeviceMotionEvent as unknown as PermissionRequestableEvent | undefined;
      const dor = window.DeviceOrientationEvent as unknown as PermissionRequestableEvent | undefined;
      const target = dm && dm.requestPermission ? dm : dor;
      if (target && target.requestPermission) {
        const res = await target.requestPermission();
        if (res !== "granted") throw new Error("denied");
      }
      setSensorAttached(true);
    } catch {
      showToast(t("denied"));
    }
  };

  const handlePing = async () => {
    if (isPinging) return;
    setIsPinging(true);
    const out: number[] = [];
    for (let i = 0; i < 6; i++) {
      const s = performance.now();
      try {
        await fetch(`/assets/aistudio/manifest_19216ea5.webmanifest?p=${Date.now()}${i}`, {
          cache: "no-store",
        });
        out.push(performance.now() - s);
      } catch {
        break;
      }
      await sleep(120);
    }
    setIsPinging(false);
    if (!out.length) {
      setPingTxt(t("offline"));
      return;
    }
    const avg = out.reduce((a, b) => a + b, 0) / out.length;
    let jit = 0;
    for (let i = 1; i < out.length; i++) jit += Math.abs(out[i] - out[i - 1]);
    jit /= Math.max(1, out.length - 1);
    const q = avg < 50 ? "Excellent" : avg < 120 ? "Good" : avg < 250 ? "Fair" : "Poor";
    setPingTxt(`${Math.round(avg)} ms · ±${Math.round(jit)} · ${q}`);
  };

  const handleShare = async () => {
    let text = "GAMURA Sense";
    if (activeTab === "sound") {
      text = `GAMURA Sense · ${t("sound")}: ${soundDb} dB (${soundLabel}) · ${t("min")} ${soundMin} / ${t("avg")} ${soundAvg} / ${t("max")} ${soundMax}`;
    } else if (activeTab === "level") {
      text = `GAMURA Sense · ${t("level")}: ${lvAngle}° (X ${lvX}, Y ${lvY})`;
    } else if (activeTab === "compass") {
      text = `GAMURA Sense · ${t("compass")}: ${cpDeg}° ${cpCard}`;
    } else if (activeTab === "motion") {
      text = `GAMURA Sense · ${t("motion")}: ${mgG} g · ${t("peak")} ${mgPeak} · ${t("shakes")} ${mgShakes}`;
    }

    try {
      if (navigator.share) {
        await navigator.share({ title: "GAMURA Sense", text });
      } else {
        await navigator.clipboard.writeText(text);
        showToast(t("copied"));
      }
    } catch {
      try {
        await navigator.clipboard.writeText(text);
        showToast(t("copied"));
      } catch {
        // user cancelled
      }
    }
  };

  const accent = ACCENTS[activeTab];

  // Build Device diagnostic rows
  const deviceRows = useMemo(() => {
    const nav = navigator as NavigatorSenseExt;
    const c = nav.connection || {};
    let tz = "";
    try {
      tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
    } catch {
      // ignore
    }
    const standalone =
      window.matchMedia("(display-mode: standalone)").matches ||
      nav.standalone === true;
    return [
      ["Status", isOnline ? t("online") : t("offline")],
      ["Network", c.effectiveType ? c.effectiveType.toUpperCase() : null],
      ["Downlink", c.downlink != null ? `${c.downlink} Mb/s` : null],
      ["RTT", c.rtt != null ? `${c.rtt} ms` : null],
      ["Data saver", c.saveData ? "On" : null],
      ["Latency", pingTxt || null],
      [
        "Battery",
        batteryInfo
          ? `${Math.round(batteryInfo.level * 100)}%${batteryInfo.charging ? " ⚡" : ""}`
          : null,
      ],
      [
        "Screen",
        `${window.screen.width}×${window.screen.height} @${window.devicePixelRatio}x`,
      ],
      ["CPU cores", nav.hardwareConcurrency || null],
      ["Memory", nav.deviceMemory ? `≥ ${nav.deviceMemory} GB` : null],
      ["Language", navigator.language],
      ["Time zone", tz || null],
      ["Display mode", standalone ? "Installed app" : "Browser"],
    ].filter((row): row is [string, string | number] => row[1] != null);
  }, [batteryInfo, isOnline, pingTxt, t]);

  // Compass dial ticks (precomputed)
  const dialTicks = useMemo(() => {
    const list: Array<{ a: number; major: boolean }> = [];
    for (let a = 0; a < 360; a += 5) {
      list.push({ a, major: a % 30 === 0 });
    }
    return list;
  }, []);

  const hasMissingHardwareSensor =
    (activeTab === "level" && !sensorRef.current.ori && !simEnabled) ||
    (activeTab === "compass" &&
      sensorRef.current.iosHeading == null &&
      !sensorRef.current.abs &&
      !(sensorRef.current.ori && sensorRef.current.ori.absolute) &&
      !simEnabled) ||
    (activeTab === "motion" &&
      !sensorRef.current.mot?.accelerationIncludingGravity &&
      !simEnabled);

  return (
    <div
      className={`min-h-screen relative overflow-x-hidden pb-28 transition-colors duration-300 font-sans ${
        isDark ? "bg-black text-white" : "bg-[#f2f2f7] text-black"
      }`}
    >
      {/* Dynamic Apple Ambient Glow synced to active instrument */}
      <div
        aria-hidden="true"
        style={{
          background: `radial-gradient(60% 60% at 50% 0%, ${accent}, transparent 70%)`,
          opacity: isDark ? 0.28 : 0.2,
        }}
        className="pointer-events-none fixed inset-x-[-20%] -top-[20%] h-[58vh] blur-[34px] z-0 transition-all duration-500"
      />

      {/* Top Apple Navigation Bar */}
      <header className="relative z-10 max-w-2xl mx-auto px-4 sm:px-5 pt-4 pb-2 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          {onBackStore && (
            <button
              type="button"
              onClick={onBackStore}
              className={`min-h-[40px] px-3 rounded-full border backdrop-blur-xl text-xs font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                isDark
                  ? "bg-zinc-900/75 border-white/15 text-zinc-200 hover:bg-zinc-800"
                  : "bg-white/75 border-black/10 text-zinc-800 hover:bg-white"
              }`}
            >
              <ArrowLeft size={14} />
              <span>Store</span>
            </button>
          )}
          <button
            type="button"
            onClick={onBackHome}
            aria-label="Back to GAMURA Home"
            className={`min-h-[40px] px-3 rounded-full border backdrop-blur-xl text-xs font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              isDark
                ? "bg-zinc-900/75 border-white/15 text-zinc-200 hover:bg-zinc-800"
                : "bg-white/75 border-black/10 text-zinc-800 hover:bg-white"
            }`}
          >
            <Home size={13} />
            <span className="hidden sm:inline">Home</span>
          </button>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {activeTab !== "device" && (
            <button
              type="button"
              onClick={() => setSimEnabled((prev) => !prev)}
              className={`min-h-[36px] px-3 rounded-full border backdrop-blur-xl text-[11px] font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                simEnabled
                  ? "text-white border-transparent"
                  : isDark
                    ? "bg-zinc-900/75 border-white/15 text-zinc-300 hover:bg-zinc-800"
                    : "bg-white/75 border-black/10 text-zinc-700 hover:bg-white"
              }`}
              style={simEnabled ? { backgroundColor: accent } : undefined}
              title="Toggle interactive sensor simulation for desktop testing"
            >
              <SlidersHorizontal size={12} />
              <span>{simEnabled ? "Live Sim On" : "Demo Sim"}</span>
            </button>
          )}

          <button
            type="button"
            onClick={() =>
              setAppearance((prev) =>
                prev === "dark" ? "light" : "dark",
              )
            }
            aria-label="Toggle Light or Dark Appearance"
            className={`w-10 h-10 rounded-full border backdrop-blur-xl flex items-center justify-center transition-colors shrink-0 cursor-pointer ${
              isDark
                ? "bg-zinc-900/75 border-white/15 text-amber-300 hover:bg-zinc-800"
                : "bg-white/75 border-black/10 text-zinc-700 hover:bg-white"
            }`}
          >
            {isDark ? <Sun size={15} /> : <Moon size={15} />}
          </button>
        </div>
      </header>

      {/* Main Title + On-Device Chip Header */}
      <div className="relative z-10 max-w-2xl mx-auto px-5 pt-2 pb-2 flex items-end justify-between gap-3">
        <div>
          <p
            style={{ color: accent }}
            className="text-[11px] font-bold tracking-[0.18em] uppercase m-0"
          >
            GAMURA SENSE
          </p>
          <h1 className="mt-0.5 text-[34px] sm:text-[38px] font-bold tracking-tight leading-none [text-wrap:balance]">
            {t(activeTab)}
          </h1>
        </div>
        <div
          className={`inline-flex items-center gap-2 text-xs font-semibold px-3 py-1.5 rounded-full border backdrop-blur-xl shrink-0 ${
            isDark
              ? "bg-zinc-900/70 border-white/15 text-zinc-300"
              : "bg-white/75 border-black/10 text-zinc-600"
          }`}
        >
          <img
            src="/assets/aistudio/icon-180_b8cae008.png"
            alt="GAMURA Sense"
            className="w-4 h-4 rounded-full object-cover"
          />
          <span>On-device</span>
        </div>
      </div>

      {/* Main Workspace */}
      <main className="relative z-10 max-w-2xl mx-auto px-4 sm:px-5 pt-1 space-y-3">
        {/* iOS Sensor Permission Gate */}
        {needsGate && !sensorAttached && SENSOR_TABS.includes(activeTab) && (
          <div
            className={`rounded-[26px] border backdrop-blur-2xl p-5 text-center space-y-3.5 ${
              isDark
                ? "bg-zinc-900/75 border-white/15"
                : "bg-white/80 border-black/10 shadow-sm"
            }`}
          >
            <p className={isDark ? "text-zinc-300 text-sm" : "text-zinc-600 text-sm"}>
              {t("gateText")}
            </p>
            <button
              type="button"
              onClick={handleRequestSensorPermission}
              style={{ backgroundColor: accent }}
              className="w-full py-3.5 px-4 rounded-2xl text-white font-semibold text-sm cursor-pointer active:scale-[0.98] transition-transform"
            >
              {t("enable")}
            </button>
          </div>
        )}

        {/* SOUND VIEW */}
        {activeTab === "sound" && (
          <section className="space-y-3">
            <div
              className={`rounded-[26px] border backdrop-blur-2xl p-5 pt-7 text-center shadow-[0_12px_40px_rgba(0,0,0,0.08)] ${
                isDark
                  ? "bg-zinc-900/72 border-white/15"
                  : "bg-white/75 border-black/10"
              }`}
            >
              <div className="text-[84px] sm:text-[92px] font-bold tracking-[-0.045em] leading-none tabular-nums">
                <span>{soundDb}</span>
                <small
                  className={`text-[26px] font-semibold ml-1 tracking-normal ${
                    isDark ? "text-zinc-400" : "text-zinc-500"
                  }`}
                >
                  dB
                </small>
              </div>
              <div
                style={{ color: soundColor || accent }}
                className="mt-2.5 text-lg font-semibold min-h-[28px]"
              >
                {soundLabel}
              </div>
              <div
                className={`h-2.5 rounded-full overflow-hidden my-4 ${
                  isDark ? "bg-white/15" : "bg-black/10"
                }`}
              >
                <div
                  style={{
                    width: `${soundPct}%`,
                    backgroundColor: soundColor || accent,
                  }}
                  className="h-full rounded-full transition-[width] duration-100"
                />
              </div>
              <canvas
                ref={specCanvasRef}
                aria-label="Live spectrum"
                className="block w-full h-[140px]"
              />
            </div>

            <div className="grid grid-cols-3 gap-2.5">
              {[
                { val: soundMin, label: t("min") },
                { val: soundAvg, label: t("avg") },
                { val: soundMax, label: t("max") },
              ].map((stat) => (
                <div
                  key={stat.label}
                  className={`rounded-[20px] border backdrop-blur-xl py-3.5 px-2 text-center ${
                    isDark
                      ? "bg-zinc-900/72 border-white/15"
                      : "bg-white/75 border-black/10"
                  }`}
                >
                  <b className="block text-2xl font-bold tabular-nums">
                    {stat.val}
                  </b>
                  <span
                    className={`text-xs font-semibold tracking-wide ${
                      isDark ? "text-zinc-400" : "text-zinc-500"
                    }`}
                  >
                    {stat.label}
                  </span>
                </div>
              ))}
            </div>

            <div className="flex gap-2.5 flex-wrap">
              <button
                type="button"
                onClick={startOrToggleSound}
                style={{ backgroundColor: accent }}
                className="flex-1 min-w-[100px] py-3.5 px-4 rounded-[18px] text-white font-semibold text-base active:scale-[0.97] transition-transform cursor-pointer whitespace-nowrap"
              >
                {soundRunning ? t("stop") : t("start")}
              </button>
              <button
                type="button"
                onClick={resetSoundStats}
                className={`flex-1 min-w-[96px] py-3.5 px-4 rounded-[18px] border font-semibold text-base active:scale-[0.97] transition-transform cursor-pointer whitespace-nowrap ${
                  isDark
                    ? "bg-zinc-900/75 border-white/15 text-white"
                    : "bg-white/80 border-black/10 text-black"
                }`}
              >
                {t("reset")}
              </button>
              <button
                type="button"
                onClick={handleShare}
                className={`flex-1 min-w-[96px] py-3.5 px-4 rounded-[18px] border font-semibold text-base inline-flex items-center justify-center gap-1.5 active:scale-[0.97] transition-transform cursor-pointer whitespace-nowrap ${
                  isDark
                    ? "bg-zinc-900/75 border-white/15 text-white"
                    : "bg-white/80 border-black/10 text-black"
                }`}
              >
                <Share2 size={15} />
                <span>{t("share")}</span>
              </button>
            </div>

            <p
              className={`text-[13px] leading-relaxed px-2 ${
                isDark ? "text-zinc-400" : "text-zinc-600"
              }`}
            >
              {t("soundNote")}
            </p>
          </section>
        )}

        {/* LEVEL VIEW */}
        {activeTab === "level" && (
          <section className="space-y-3">
            <div
              className={`rounded-[26px] border backdrop-blur-2xl p-5 pt-7 text-center shadow-[0_12px_40px_rgba(0,0,0,0.08)] ${
                isDark
                  ? "bg-zinc-900/72 border-white/15"
                  : "bg-white/75 border-black/10"
              }`}
            >
              <div className="w-[min(76vw,300px)] mx-auto mb-3.5">
                <svg
                  viewBox="-100 -100 200 200"
                  role="img"
                  aria-label="Bubble level"
                  className="w-full h-auto overflow-visible"
                >
                  <circle
                    r="96"
                    fill="none"
                    stroke={isDark ? "rgba(255,255,255,0.22)" : "rgba(0,0,0,0.16)"}
                    strokeWidth="1.5"
                  />
                  <circle
                    r="64"
                    fill="none"
                    stroke={isDark ? "rgba(255,255,255,0.22)" : "rgba(0,0,0,0.16)"}
                    strokeWidth="1.5"
                  />
                  <circle
                    r="32"
                    fill="none"
                    stroke={isDark ? "rgba(255,255,255,0.22)" : "rgba(0,0,0,0.16)"}
                    strokeWidth="1.5"
                  />
                  <line
                    x1="-96"
                    x2="96"
                    stroke={isDark ? "rgba(255,255,255,0.18)" : "rgba(0,0,0,0.12)"}
                    strokeWidth="1.5"
                  />
                  <line
                    y1="-96"
                    y2="96"
                    stroke={isDark ? "rgba(255,255,255,0.18)" : "rgba(0,0,0,0.12)"}
                    strokeWidth="1.5"
                  />
                  <circle
                    r="10"
                    fill="none"
                    stroke={isDark ? "rgba(255,255,255,0.45)" : "rgba(0,0,0,0.35)"}
                    strokeWidth="1.2"
                    strokeDasharray="3 3"
                  />
                  <circle
                    r="16"
                    cx={lvBubblePos.cx}
                    cy={lvBubblePos.cy}
                    fill={lvOk ? "#30d158" : accent}
                    opacity="0.92"
                    className="transition-[fill] duration-200"
                  />
                </svg>
              </div>

              <div className="text-[76px] sm:text-[86px] font-bold tracking-[-0.045em] leading-none tabular-nums">
                <span>{lvAngle}</span>
                <small
                  className={`text-[26px] font-semibold ml-1 ${
                    isDark ? "text-zinc-400" : "text-zinc-500"
                  }`}
                >
                  °
                </small>
              </div>
              <div
                style={{ color: lvOk ? "#30d158" : accent }}
                className="mt-2.5 text-lg font-semibold min-h-[28px]"
              >
                {lvLabel || "\u00A0"}
              </div>
              {hasMissingHardwareSensor && (
                <button
                  type="button"
                  onClick={() => setSimEnabled(true)}
                  style={{ color: accent }}
                  className="mt-1 text-xs font-semibold underline cursor-pointer"
                >
                  Preview with Demo Simulator
                </button>
              )}
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              {[
                { val: lvX, label: "X" },
                { val: lvY, label: "Y" },
              ].map((stat) => (
                <div
                  key={stat.label}
                  className={`rounded-[20px] border backdrop-blur-xl py-3.5 px-2 text-center ${
                    isDark
                      ? "bg-zinc-900/72 border-white/15"
                      : "bg-white/75 border-black/10"
                  }`}
                >
                  <b className="block text-2xl font-bold tabular-nums">
                    {stat.val}
                  </b>
                  <span
                    className={`text-xs font-semibold ${
                      isDark ? "text-zinc-400" : "text-zinc-500"
                    }`}
                  >
                    {stat.label}
                  </span>
                </div>
              ))}
            </div>

            <div className="flex gap-2.5 flex-wrap">
              <button
                type="button"
                onClick={() => {
                  const o = sensorRef.current.ori;
                  if (o && o.beta != null && o.gamma != null) {
                    lvRef.current.offB = o.beta;
                    lvRef.current.offG = o.gamma;
                    lvRef.current.sx = 0;
                    lvRef.current.sy = 0;
                    showToast("Calibrated zero point");
                  } else if (simEnabled) {
                    lvRef.current.offB = Math.sin(simPhaseRef.current * 0.7) * 4.5;
                    lvRef.current.offG = Math.cos(simPhaseRef.current * 0.9) * 5.2;
                    showToast("Calibrated simulator zero");
                  }
                }}
                style={{ backgroundColor: accent }}
                className="flex-1 min-w-[100px] py-3.5 px-4 rounded-[18px] text-white font-semibold text-base active:scale-[0.97] transition-transform cursor-pointer whitespace-nowrap"
              >
                {t("calibrate")}
              </button>
              <button
                type="button"
                onClick={() => {
                  lvRef.current.offB = 0;
                  lvRef.current.offG = 0;
                }}
                className={`flex-1 min-w-[96px] py-3.5 px-4 rounded-[18px] border font-semibold text-base active:scale-[0.97] transition-transform cursor-pointer whitespace-nowrap ${
                  isDark
                    ? "bg-zinc-900/75 border-white/15 text-white"
                    : "bg-white/80 border-black/10 text-black"
                }`}
              >
                {t("reset")}
              </button>
              <button
                type="button"
                onClick={handleShare}
                className={`flex-1 min-w-[96px] py-3.5 px-4 rounded-[18px] border font-semibold text-base inline-flex items-center justify-center gap-1.5 active:scale-[0.97] transition-transform cursor-pointer whitespace-nowrap ${
                  isDark
                    ? "bg-zinc-900/75 border-white/15 text-white"
                    : "bg-white/80 border-black/10 text-black"
                }`}
              >
                <Share2 size={15} />
                <span>{t("share")}</span>
              </button>
            </div>

            <p
              className={`text-[13px] leading-relaxed px-2 ${
                isDark ? "text-zinc-400" : "text-zinc-600"
              }`}
            >
              {t("levelNote")}
            </p>
          </section>
        )}

        {/* COMPASS VIEW */}
        {activeTab === "compass" && (
          <section className="space-y-3">
            <div
              className={`rounded-[26px] border backdrop-blur-2xl p-5 pt-7 text-center shadow-[0_12px_40px_rgba(0,0,0,0.08)] ${
                isDark
                  ? "bg-zinc-900/72 border-white/15"
                  : "bg-white/75 border-black/10"
              }`}
            >
              <div className="w-[min(76vw,300px)] mx-auto mb-3.5">
                <svg
                  viewBox="-100 -100 200 200"
                  role="img"
                  aria-label="Compass"
                  className="w-full h-auto overflow-visible"
                >
                  <g transform={`rotate(${cpDialRot.toFixed(1)})`}>
                    {dialTicks.map((tk) => (
                      <line
                        key={tk.a}
                        x1="0"
                        x2="0"
                        y1={tk.major ? -84 : -89}
                        y2="-96"
                        transform={`rotate(${tk.a})`}
                        stroke={
                          tk.major
                            ? isDark
                              ? "#ffffff"
                              : "#000000"
                            : isDark
                              ? "rgba(255,255,255,0.45)"
                              : "rgba(0,0,0,0.35)"
                        }
                        strokeWidth={tk.major ? 1.6 : 1}
                      />
                    ))}
                    {(
                      [
                        ["N", 0],
                        ["E", 90],
                        ["S", 180],
                        ["W", 270],
                      ] as const
                    ).map(([label, angle]) => (
                      <text
                        key={label}
                        y="-62"
                        textAnchor="middle"
                        transform={`rotate(${angle})`}
                        fill={
                          label === "N"
                            ? "#ff453a"
                            : isDark
                              ? "#ffffff"
                              : "#000000"
                        }
                        fontSize={label === "N" ? 18 : 15}
                        fontWeight="700"
                      >
                        {label}
                      </text>
                    ))}
                  </g>
                  <path d="M0 -102 L7 -90 L-7 -90 Z" fill={accent} />
                </svg>
              </div>

              <div className="text-[76px] sm:text-[86px] font-bold tracking-[-0.045em] leading-none tabular-nums">
                <span>{cpDeg}</span>
                <small
                  className={`text-[26px] font-semibold ml-1 ${
                    isDark ? "text-zinc-400" : "text-zinc-500"
                  }`}
                >
                  °
                </small>
              </div>
              <div
                style={{ color: accent }}
                className="mt-2.5 text-lg font-semibold min-h-[28px]"
              >
                {cpCard || "\u00A0"}
              </div>
              {hasMissingHardwareSensor && (
                <button
                  type="button"
                  onClick={() => setSimEnabled(true)}
                  style={{ color: accent }}
                  className="mt-1 text-xs font-semibold underline cursor-pointer"
                >
                  Preview with Demo Simulator
                </button>
              )}
            </div>

            <div className="flex gap-2.5">
              <button
                type="button"
                onClick={handleShare}
                className={`flex-1 py-3.5 px-4 rounded-[18px] border font-semibold text-base inline-flex items-center justify-center gap-1.5 active:scale-[0.97] transition-transform cursor-pointer ${
                  isDark
                    ? "bg-zinc-900/75 border-white/15 text-white"
                    : "bg-white/80 border-black/10 text-black"
                }`}
              >
                <Share2 size={15} />
                <span>{t("share")}</span>
              </button>
            </div>

            <p
              className={`text-[13px] leading-relaxed px-2 ${
                isDark ? "text-zinc-400" : "text-zinc-600"
              }`}
            >
              {t("compassNote")}
            </p>
          </section>
        )}

        {/* MOTION VIEW */}
        {activeTab === "motion" && (
          <section className="space-y-3">
            <div
              className={`rounded-[26px] border backdrop-blur-2xl p-5 pt-7 text-center shadow-[0_12px_40px_rgba(0,0,0,0.08)] ${
                isDark
                  ? "bg-zinc-900/72 border-white/15"
                  : "bg-white/75 border-black/10"
              }`}
            >
              <div className="text-[76px] sm:text-[86px] font-bold tracking-[-0.045em] leading-none tabular-nums">
                <span>{mgG}</span>
                <small
                  className={`text-[26px] font-semibold ml-1 ${
                    isDark ? "text-zinc-400" : "text-zinc-500"
                  }`}
                >
                  g
                </small>
              </div>
              <div
                style={{ color: accent }}
                className="mt-2.5 text-lg font-semibold min-h-[28px]"
              >
                {mgLabel || "\u00A0"}
              </div>
              {hasMissingHardwareSensor && (
                <button
                  type="button"
                  onClick={() => setSimEnabled(true)}
                  style={{ color: accent }}
                  className="mb-2 text-xs font-semibold underline cursor-pointer"
                >
                  Preview with Demo Simulator
                </button>
              )}
              <canvas
                ref={mgCanvasRef}
                aria-label="Acceleration graph"
                className="block w-full h-[140px] mt-2"
              />
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              {[
                { val: mgPeak, label: t("peak") },
                { val: String(mgShakes), label: t("shakes") },
              ].map((stat) => (
                <div
                  key={stat.label}
                  className={`rounded-[20px] border backdrop-blur-xl py-3.5 px-2 text-center ${
                    isDark
                      ? "bg-zinc-900/72 border-white/15"
                      : "bg-white/75 border-black/10"
                  }`}
                >
                  <b className="block text-2xl font-bold tabular-nums">
                    {stat.val}
                  </b>
                  <span
                    className={`text-xs font-semibold ${
                      isDark ? "text-zinc-400" : "text-zinc-500"
                    }`}
                  >
                    {stat.label}
                  </span>
                </div>
              ))}
            </div>

            <div className="flex gap-2.5 flex-wrap">
              <button
                type="button"
                onClick={() => {
                  mgRef.current.hist = [];
                  mgRef.current.peak = 0;
                  mgRef.current.shakes = 0;
                  setMgPeak("--");
                  setMgShakes(0);
                }}
                style={{ backgroundColor: accent }}
                className="flex-1 min-w-[100px] py-3.5 px-4 rounded-[18px] text-white font-semibold text-base active:scale-[0.97] transition-transform cursor-pointer whitespace-nowrap"
              >
                {t("reset")}
              </button>
              <button
                type="button"
                onClick={handleShare}
                className={`flex-1 min-w-[96px] py-3.5 px-4 rounded-[18px] border font-semibold text-base inline-flex items-center justify-center gap-1.5 active:scale-[0.97] transition-transform cursor-pointer whitespace-nowrap ${
                  isDark
                    ? "bg-zinc-900/75 border-white/15 text-white"
                    : "bg-white/80 border-black/10 text-black"
                }`}
              >
                <Share2 size={15} />
                <span>{t("share")}</span>
              </button>
            </div>

            <p
              className={`text-[13px] leading-relaxed px-2 ${
                isDark ? "text-zinc-400" : "text-zinc-600"
              }`}
            >
              {t("motionNote")}
            </p>
          </section>
        )}

        {/* DEVICE VIEW */}
        {activeTab === "device" && (
          <section className="space-y-3">
            <ul
              className={`rounded-[26px] border backdrop-blur-2xl px-5 py-1.5 list-none m-0 shadow-[0_12px_40px_rgba(0,0,0,0.08)] ${
                isDark
                  ? "bg-zinc-900/72 border-white/15"
                  : "bg-white/75 border-black/10"
              }`}
            >
              {deviceRows.map(([k, v], idx) => (
                <li
                  key={k}
                  className={`flex justify-between items-center gap-3.5 py-3 text-[15px] ${
                    idx < deviceRows.length - 1
                      ? isDark
                        ? "border-b border-white/12"
                        : "border-b border-black/10"
                      : ""
                  }`}
                >
                  <span className={isDark ? "text-zinc-400" : "text-zinc-600"}>
                    {k}
                  </span>
                  <b className="font-semibold text-right tabular-nums">{v}</b>
                </li>
              ))}
            </ul>

            <button
              type="button"
              disabled={isPinging}
              onClick={handlePing}
              style={{ backgroundColor: accent }}
              className="w-full py-3.5 px-4 rounded-[18px] text-white font-semibold text-base disabled:opacity-60 active:scale-[0.98] transition-transform cursor-pointer"
            >
              {isPinging ? "Testing…" : t("ping")}
            </button>

            <div
              className={`rounded-[26px] border backdrop-blur-2xl p-5 ${
                isDark
                  ? "bg-zinc-900/72 border-white/15"
                  : "bg-white/75 border-black/10"
              }`}
            >
              <label className="flex justify-between items-center gap-3 font-semibold text-[15px]">
                <span>{t("language")}</span>
                <select
                  aria-label="Language"
                  value={lang}
                  onChange={(e) => setLang(e.target.value as LangCode)}
                  className={`rounded-xl px-3 py-2 text-[15px] font-semibold outline-none cursor-pointer ${
                    isDark
                      ? "bg-white/15 text-white"
                      : "bg-black/8 text-black"
                  }`}
                >
                  {(Object.entries(LANG_NAMES) as Array<[LangCode, string]>).map(
                    ([code, label]) => (
                      <option
                        key={code}
                        value={code}
                        className="text-black bg-white"
                      >
                        {label}
                      </option>
                    ),
                  )}
                </select>
              </label>
            </div>

            <div
              className={`rounded-[26px] border backdrop-blur-2xl p-5 ${
                isDark
                  ? "bg-zinc-900/72 border-white/15"
                  : "bg-white/75 border-black/10"
              }`}
            >
              <h2 className="text-[17px] font-semibold m-0 mb-2">
                {t("privacy")}
              </h2>
              <p
                className={`text-sm leading-relaxed m-0 ${
                  isDark ? "text-zinc-400" : "text-zinc-600"
                }`}
              >
                {t("privacyText")}
              </p>
            </div>
          </section>
        )}
      </main>

      {/* Floating Apple Glass 5-Tab Pill Dock */}
      <nav
        role="tablist"
        aria-label="Instruments"
        className={`fixed left-3 right-3 bottom-3 max-w-[560px] mx-auto grid grid-cols-5 gap-0.5 p-1.5 rounded-[30px] border backdrop-blur-2xl shadow-[0_12px_40px_rgba(0,0,0,0.2)] z-30 ${
          isDark
            ? "bg-zinc-900/80 border-white/15"
            : "bg-white/82 border-black/10"
        }`}
      >
        {(
          [
            { id: "sound", Icon: Mic },
            { id: "level", Icon: Gauge },
            { id: "compass", Icon: Compass },
            { id: "motion", Icon: Activity },
            { id: "device", Icon: Smartphone },
          ] as const
        ).map(({ id, Icon }) => {
          const selected = activeTab === id;
          return (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={selected}
              onClick={() => handleTabChange(id)}
              style={
                selected
                  ? {
                      color: ACCENTS[id],
                      backgroundColor: `${ACCENTS[id]}24`,
                    }
                  : undefined
              }
              className={`flex flex-col items-center justify-center gap-0.5 min-h-[48px] py-1.5 px-1 rounded-[24px] text-[10px] font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                selected
                  ? ""
                  : isDark
                    ? "text-zinc-400 hover:text-zinc-200"
                    : "text-zinc-600 hover:text-black"
              }`}
            >
              <Icon size={20} strokeWidth={1.9} />
              <span>{t(id)}</span>
            </button>
          );
        })}
      </nav>

      {/* Top Floating Toast */}
      <div
        role="status"
        aria-live="polite"
        className={`fixed left-1/2 top-4 -translate-x-1/2 py-2.5 px-4.5 rounded-full border backdrop-blur-2xl font-semibold text-sm pointer-events-none transition-all duration-300 z-40 ${
          isDark
            ? "bg-zinc-900/90 border-white/15 text-white"
            : "bg-white/90 border-black/10 text-black shadow-md"
        } ${
          toastShow
            ? "opacity-100 translate-y-0"
            : "opacity-0 -translate-y-8"
        }`}
      >
        <span className="inline-flex items-center gap-1.5">
          <Radio size={13} style={{ color: accent }} />
          <span>{toastMsg}</span>
        </span>
      </div>
    </div>
  );
}
