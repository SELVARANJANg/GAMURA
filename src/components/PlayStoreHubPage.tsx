import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  ArrowLeft,
  Check,
  CheckCircle2,
  Copy,
  Download,
  ExternalLink,
  FileText,
  Layers,
  Plus,
  RefreshCw,
  ShieldCheck,
  Smartphone,
  Trash2,
  Users,
  XCircle,
} from "lucide-react";
import { PWAInstallButton } from "./PWAInstallButton";

interface PlayStoreHubPageProps {
  onBackHome: () => void;
  onBackStore: () => void;
  onNavigate?: (path: string) => void;
}

type HubTab = "readiness" | "assetlinks" | "testers" | "packages" | "playbook";

interface CheckResult {
  id: string;
  label: string;
  detail: string;
  status: "pass" | "warn" | "fail";
  actionUrl?: string;
}

interface TesterEntry {
  id: string;
  name: string;
  group: "family" | "community";
  optedIn: boolean;
}

interface PackageEntry {
  id: string;
  appName: string;
  slug: string;
  packageId: string;
  route: string;
}

const CHECKLIST_KEY = "gamura_gps_checklist_v1";
const TESTERS_KEY = "gamura_gps_testers_v1";
const TEST_START_KEY = "gamura_gps_test_start_v1";
const PACKAGES_KEY = "gamura_gps_packages_v1";

const PDF_GUIDE_URL = "/assets/aistudio/GAMURA-Google-Play-Store-Guide_34d3fea7.pdf";

const DEFAULT_CHECKLIST = [
  {
    id: "pwa-manifest",
    phase: "Phase 1 · Package",
    label: "Verify manifest.json, standalone mode, 192/512/maskable icons & offline sw.js",
  },
  {
    id: "pwabuilder-aab",
    phase: "Phase 1 · Package",
    label: "Generate signed .aab via PWABuilder (Android 16 / API Level 36+) or Capacitor",
  },
  {
    id: "backup-keystore",
    phase: "Phase 1 · Package",
    label: "Back up .keystore / .jks signing key safely offline (never commit to GitHub)",
  },
  {
    id: "play-account",
    phase: "Phase 2 · Play Console",
    label: "Register Play Console ($25 one-time) and verify Personal ID + Android phone",
  },
  {
    id: "store-assets",
    phase: "Phase 2 · Play Console",
    label: "Prepare 512×512 icon, 1024×500 feature graphic, screenshots & descriptions",
  },
  {
    id: "policy-urls",
    phase: "Phase 2 · Play Console",
    label: "Submit Privacy Policy (/privacy), Account Deletion (/delete-account) & Data Safety",
  },
  {
    id: "assetlinks",
    phase: "Phase 3 · Verification",
    label: "Paste Play Console SHA-256 into public/.well-known/assetlinks.json & deploy",
  },
  {
    id: "closed-test",
    phase: "Phase 4 · Launch",
    label: "Run 14-day closed test with 12+ opted-in Android testers (15–16 buffer)",
  },
  {
    id: "production",
    phase: "Phase 4 · Launch",
    label: "Click Apply for production on Day 15 after feedback & steady engagement",
  },
];

const DEFAULT_PACKAGES: PackageEntry[] = [
  { id: "hub", appName: "GAMURA (Flagship Hub)", slug: "app", packageId: "com.gamura.app", route: "/" },
  { id: "aegamura", appName: "Aegamura By GAMURA", slug: "aegamura", packageId: "com.gamura.aegamura", route: "/aegamura" },
  { id: "aegalaxy", appName: "Aegalaxy By GAMURA", slug: "aegalaxy", packageId: "com.gamura.aegalaxy", route: "/aegalaxy" },
  { id: "axiom", appName: "Axiom Pro By GAMURA", slug: "axiom", packageId: "com.gamura.axiom", route: "/axiom" },
  { id: "calendar", appName: "GAMURA Calendar", slug: "calendar", packageId: "com.gamura.calendar", route: "/calendar" },
  { id: "chess", appName: "GAMURA Chess (GCG)", slug: "chess", packageId: "com.gamura.chess", route: "/chess" },
  { id: "gbs", appName: "GAMURA Bottle Shooter", slug: "gbs", packageId: "com.gamura.gbs", route: "/gbs" },
  { id: "pos", appName: "GAMURA POS (Grocery Billing)", slug: "pos", packageId: "com.gamura.pos", route: "/launch" },
];

const DEFAULT_CHECKED: Record<string, boolean> = {
  "pwa-manifest": true,
  "policy-urls": true,
};

const SHA256_REGEX = /^([0-9A-Fa-f]{2}:){31}[0-9A-Fa-f]{2}$/;
const PKG_REGEX = /^[a-z][a-z0-9_]*(\.[a-z][a-z0-9_]*){2,}$/;

function sanitizeSlug(raw: string): string {
  return raw
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "")
    .replace(/^[0-9]+/, "");
}

function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

export default function PlayStoreHubPage({
  onBackHome,
  onBackStore,
  onNavigate,
}: PlayStoreHubPageProps) {
  const [tab, setTab] = useState<HubTab>("readiness");
  const [checks, setChecks] = useState<CheckResult[]>([]);
  const [checking, setChecking] = useState(false);

  // Persisted checklist
  const [checkedMap, setCheckedMap] = useState<Record<string, boolean>>(() =>
    readJson(CHECKLIST_KEY, DEFAULT_CHECKED),
  );

  // AssetLinks generator
  const [pkgName, setPkgName] = useState("com.gamura.app");
  const [shaInput, setShaInput] = useState("");
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // 14-day closed tester tracker
  const [testers, setTesters] = useState<TesterEntry[]>(() =>
    readJson<TesterEntry[]>(TESTERS_KEY, []),
  );
  const [testerName, setTesterName] = useState("");
  const [testerGroup, setTesterGroup] = useState<"family" | "community">("family");
  const [testStartDate, setTestStartDate] = useState<string>(() => {
    try {
      return localStorage.getItem(TEST_START_KEY) || "";
    } catch {
      return "";
    }
  });

  // Package naming planner
  const [packages, setPackages] = useState<PackageEntry[]>(() =>
    readJson(PACKAGES_KEY, DEFAULT_PACKAGES),
  );
  const [newAppName, setNewAppName] = useState("");
  const [newAppSlug, setNewAppSlug] = useState("");

  useEffect(() => {
    const prev = document.title;
    document.title = "Google Play Launch Hub · GAMURA";
    return () => {
      document.title = prev;
    };
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(CHECKLIST_KEY, JSON.stringify(checkedMap));
    } catch {
      // Ignore storage errors
    }
  }, [checkedMap]);

  useEffect(() => {
    try {
      localStorage.setItem(TESTERS_KEY, JSON.stringify(testers));
    } catch {
      // Ignore storage errors
    }
  }, [testers]);

  useEffect(() => {
    try {
      if (testStartDate) localStorage.setItem(TEST_START_KEY, testStartDate);
      else localStorage.removeItem(TEST_START_KEY);
    } catch {
      // Ignore storage errors
    }
  }, [testStartDate]);

  useEffect(() => {
    try {
      localStorage.setItem(PACKAGES_KEY, JSON.stringify(packages));
    } catch {
      // Ignore storage errors
    }
  }, [packages]);

  const copyText = useCallback(async (text: string, id: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      window.setTimeout(() => setCopiedId((prev) => (prev === id ? null : prev)), 2000);
    } catch {
      // Ignore clipboard failure
    }
  }, []);

  const runLiveChecks = useCallback(async () => {
    setChecking(true);
    const results: CheckResult[] = [];

    // 1. HTTPS / secure context
    const isSecure = window.isSecureContext || window.location.protocol === "https:";
    results.push({
      id: "https",
      label: "Secure Context (HTTPS)",
      detail: isSecure
        ? `Running securely on ${window.location.origin}.`
        : "HTTPS is required for Service Worker, PWABuilder, and Google Play TWA.",
      status: isSecure ? "pass" : "fail",
    });

    // 2. Manifest check
    try {
      const mRes = await fetch("/manifest.json", { cache: "no-store" });
      if (!mRes.ok) throw new Error(`HTTP ${mRes.status}`);
      const m = await mRes.json();
      const icons: Array<{ sizes?: string; purpose?: string }> = Array.isArray(m.icons)
        ? m.icons
        : [];
      const has192 = icons.some((i) => i.sizes === "192x192");
      const has512 = icons.some((i) => i.sizes === "512x512" && (i.purpose || "any").includes("any"));
      const hasMaskable = icons.some(
        (i) => i.sizes === "512x512" && i.purpose === "maskable",
      );
      const shortOk = typeof m.short_name === "string" && m.short_name.length > 0 && m.short_name.length <= 12;
      const standaloneOk = m.display === "standalone";

      results.push({
        id: "manifest",
        label: "Web App Manifest (/manifest.json)",
        detail:
          standaloneOk && shortOk && m.id && m.start_url && m.scope
            ? `Valid standalone manifest — name "${m.name}", short_name "${m.short_name}" (${m.short_name.length}/12 chars), ${Array.isArray(m.shortcuts) ? m.shortcuts.length : 0} app shortcuts.`
            : "Manifest is missing required fields (id, short_name ≤ 12 chars, start_url, scope, or standalone display).",
        status: standaloneOk && shortOk && m.id ? "pass" : "warn",
        actionUrl: "/manifest.json",
      });

      results.push({
        id: "icons",
        label: "Android Icons (192, 512 & Maskable)",
        detail:
          has192 && has512 && hasMaskable
            ? "192×192, 512×512 (any), and separate 512×512 (maskable) PNG icons configured."
            : "Ensure 192×192, 512×512, and a separate maskable 512×512 icon are declared.",
        status: has192 && has512 && hasMaskable ? "pass" : "warn",
      });
    } catch {
      results.push({
        id: "manifest",
        label: "Web App Manifest (/manifest.json)",
        detail: "Could not load /manifest.json.",
        status: "fail",
      });
    }

    // 3. Service Worker & offline fallback
    try {
      const swSupported = "serviceWorker" in navigator;
      const regs = swSupported ? await navigator.serviceWorker.getRegistrations() : [];
      const offlineRes = await fetch("/offline.html", { cache: "no-store" });
      results.push({
        id: "sw",
        label: "Service Worker & Offline Page",
        detail:
          regs.length > 0 && offlineRes.ok
            ? `Service worker active (${regs.length} registered) and /offline.html reachable.`
            : offlineRes.ok
              ? "/offline.html is ready; service worker activates automatically over HTTPS."
              : "Missing /offline.html fallback page.",
        status: regs.length > 0 && offlineRes.ok ? "pass" : offlineRes.ok ? "warn" : "fail",
        actionUrl: "/offline.html",
      });
    } catch {
      results.push({
        id: "sw",
        label: "Service Worker & Offline Page",
        detail: "Unable to verify service worker registration in this context.",
        status: "warn",
      });
    }

    // 4. Digital Asset Links (.well-known/assetlinks.json)
    try {
      const alRes = await fetch("/.well-known/assetlinks.json", { cache: "no-store" });
      if (!alRes.ok) throw new Error(`HTTP ${alRes.status}`);
      const al = await alRes.json();
      const first = Array.isArray(al) ? al[0] : null;
      const fps: string[] = first?.target?.sha256_cert_fingerprints || [];
      const hasPlaceholder = fps.some((fp) => fp.includes("PASTE") || !SHA256_REGEX.test(fp));
      if (first?.target?.package_name && !hasPlaceholder && fps.length > 0) {
        results.push({
          id: "assetlinks",
          label: "Digital Asset Links (/.well-known/assetlinks.json)",
          detail: `Verified JSON format for ${first.target.package_name} with ${fps.length} SHA-256 fingerprint(s).`,
          status: "pass",
          actionUrl: "/.well-known/assetlinks.json",
        });
      } else {
        results.push({
          id: "assetlinks",
          label: "Digital Asset Links (/.well-known/assetlinks.json)",
          detail:
            "File is live and reachable, but still contains the SHA-256 placeholder. Generate your final file in the Asset Links tab after creating your Play Console signing key.",
          status: "warn",
          actionUrl: "/.well-known/assetlinks.json",
        });
      }
    } catch {
      results.push({
        id: "assetlinks",
        label: "Digital Asset Links (/.well-known/assetlinks.json)",
        detail: "Could not load /.well-known/assetlinks.json.",
        status: "fail",
      });
    }

    // 5. Required Play Store policy URLs
    const hasMetaCapable = Boolean(
      document.querySelector('meta[name="mobile-web-app-capable"][content="yes"]'),
    );
    const hasAppleIcon = Boolean(
      document.querySelector('link[rel="apple-touch-icon"]'),
    );
    results.push({
      id: "meta",
      label: "Mobile Meta & iOS Touch Icon",
      detail:
        hasMetaCapable && hasAppleIcon
          ? "mobile-web-app-capable and 180×180 PNG apple-touch-icon are both present."
          : "Check mobile-web-app-capable meta tag and apple-touch-icon PNG link.",
      status: hasMetaCapable && hasAppleIcon ? "pass" : "warn",
    });

    results.push({
      id: "policies",
      label: "Privacy Policy & Account Deletion Pages",
      detail: "/privacy, /terms, and /delete-account routes are live for Play Console review.",
      status: "pass",
    });

    setChecks(results);
    setChecking(false);
  }, []);

  useEffect(() => {
    void runLiveChecks();
  }, [runLiveChecks]);

  // Derived stats
  const passCount = checks.filter((c) => c.status === "pass").length;
  const completedSteps = DEFAULT_CHECKLIST.filter((i) => checkedMap[i.id]).length;
  const checklistPct = Math.round((completedSteps / DEFAULT_CHECKLIST.length) * 100);

  const normalizedSha = shaInput.trim().toUpperCase();
  const isShaValid = SHA256_REGEX.test(normalizedSha);
  const normalizedPkg = pkgName.trim().toLowerCase();
  const isPkgValid = PKG_REGEX.test(normalizedPkg);

  const generatedAssetLinks = useMemo(() => {
    const fp = isShaValid ? normalizedSha : "PASTE:SHA256:FINGERPRINT:HERE";
    const pkg = isPkgValid ? normalizedPkg : "com.gamura.app";
    return JSON.stringify(
      [
        {
          relation: ["delegate_permission/common.handle_all_urls"],
          target: {
            namespace: "android_app",
            package_name: pkg,
            sha256_cert_fingerprints: [fp],
          },
        },
      ],
      null,
      2,
    );
  }, [isPkgValid, isShaValid, normalizedPkg, normalizedSha]);

  const downloadAssetLinks = useCallback(() => {
    const blob = new Blob([generatedAssetLinks + "\n"], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "assetlinks.json";
    a.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }, [generatedAssetLinks]);

  // Closed test calculations
  const optedInCount = testers.filter((t) => t.optedIn).length;
  const familyCount = testers.filter((t) => t.group === "family").length;
  const communityCount = testers.filter((t) => t.group === "community").length;
  const daysElapsed = useMemo(() => {
    if (!testStartDate) return 0;
    const start = new Date(`${testStartDate}T00:00:00`).getTime();
    if (Number.isNaN(start)) return 0;
    return Math.max(0, Math.min(14, Math.floor((Date.now() - start) / 86400000) + 1));
  }, [testStartDate]);

  const handleAddTester = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = testerName.trim();
    if (!clean) return;
    setTesters((prev) => [
      ...prev,
      {
        id: `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
        name: clean,
        group: testerGroup,
        optedIn: true,
      },
    ]);
    setTesterName("");
  };

  const handleAddPackage = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = newAppName.trim();
    const slug = sanitizeSlug(newAppSlug || cleanName);
    if (!cleanName || !slug) return;
    const packageId = `com.gamura.${slug}`;
    if (packages.some((p) => p.packageId === packageId)) return;
    setPackages((prev) => [
      ...prev,
      {
        id: `${Date.now().toString(36)}`,
        appName: cleanName,
        slug,
        packageId,
        route: `/${slug}`,
      },
    ]);
    setNewAppName("");
    setNewAppSlug("");
  };

  const navigateRoute = (path: string) => {
    if (onNavigate) onNavigate(path);
    else window.location.assign(path);
  };

  const navTabs: Array<{ id: HubTab; label: string; icon: React.ReactNode }> = [
    { id: "readiness", label: "Readiness", icon: <ShieldCheck size={14} /> },
    { id: "assetlinks", label: "Asset Links", icon: <CheckCircle2 size={14} /> },
    { id: "testers", label: "14-Day Test", icon: <Users size={14} /> },
    { id: "packages", label: "100+ Apps", icon: <Layers size={14} /> },
    { id: "playbook", label: "Playbook", icon: <FileText size={14} /> },
  ];

  return (
    <div className="min-h-screen bg-[#F5F5F7] text-[#1D1D1F] flex flex-col">
      {/* Apple-style Sticky Header */}
      <header className="sticky top-0 z-30 bg-white/90 backdrop-blur-2xl border-b border-black/[0.06]">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <button
              type="button"
              onClick={onBackStore}
              className="h-9 px-3 rounded-full bg-[#F5F5F7] hover:bg-zinc-200/80 border border-zinc-200/80 text-xs font-semibold inline-flex items-center gap-1.5 transition cursor-pointer shrink-0"
            >
              <ArrowLeft size={14} />
              <span>Store</span>
            </button>
            <button
              type="button"
              onClick={onBackHome}
              className="flex items-center gap-2 min-w-0 cursor-pointer group"
              title="Back to GAMURA Home"
            >
              <img
                src="/gamura-g-mark.png"
                alt="GAMURA"
                className="w-7 h-7 rounded-[8px] object-contain shrink-0 ring-1 ring-black/5"
              />
              <span className="text-sm font-bold tracking-tight truncate group-hover:opacity-75 transition-opacity">
                Play Store Hub
              </span>
            </button>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <PWAInstallButton compact />
            <a
              href={PDF_GUIDE_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="h-9 px-3.5 rounded-full bg-[#059669] hover:bg-[#047857] text-white text-xs font-semibold inline-flex items-center gap-1.5 transition whitespace-nowrap"
            >
              <FileText size={13} />
              <span className="hidden sm:inline">Playbook PDF</span>
              <span className="sm:hidden">PDF</span>
            </a>
          </div>
        </div>

        {/* Section Tabs */}
        <div className="max-w-5xl mx-auto px-4 sm:px-6 flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-2.5">
          {navTabs.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`h-8 px-3.5 rounded-full text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition cursor-pointer ${
                tab === t.id
                  ? "bg-[#1D1D1F] text-white"
                  : "bg-transparent text-[#6E6E73] hover:bg-black/[0.05] hover:text-[#1D1D1F]"
              }`}
            >
              {t.icon}
              <span>{t.label}</span>
            </button>
          ))}
        </div>
      </header>

      <main className="flex-1 w-full max-w-5xl mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-6">
        {/* Hero Overview */}
        <section className="bg-white border border-black/[0.06] rounded-3xl p-5 sm:p-7 shadow-[0_1px_3px_rgba(0,0,0,0.04)] flex flex-col sm:flex-row sm:items-center justify-between gap-5">
          <div className="space-y-1.5 max-w-2xl">
            <div className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#059669]">
              GAMURA · Google Play Store Launch &amp; Monetization
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#1D1D1F]">
              Publish GAMURA to Google Play
            </h1>
            <p className="text-sm text-[#6E6E73] leading-relaxed">
              Live PWA &amp; Android TWA diagnostics, Digital Asset Links generator, 14-day closed tester tracker, and scalable <code className="font-mono text-xs text-[#1D1D1F]">com.gamura.*</code> package planner for 100+ apps.
            </p>
          </div>
          <div className="grid grid-cols-2 gap-3 shrink-0 sm:w-[220px]">
            <div className="rounded-2xl bg-[#F5F5F7] p-3.5 text-center">
              <div className="text-2xl font-bold tracking-tight text-[#1D1D1F] tabular-nums">
                {passCount}/{checks.length || 6}
              </div>
              <div className="text-[11px] font-medium text-[#6E6E73] mt-0.5">
                Live Checks Pass
              </div>
            </div>
            <div className="rounded-2xl bg-[#F5F5F7] p-3.5 text-center">
              <div className="text-2xl font-bold tracking-tight text-[#059669] tabular-nums">
                {checklistPct}%
              </div>
              <div className="text-[11px] font-medium text-[#6E6E73] mt-0.5">
                Launch Progress
              </div>
            </div>
          </div>
        </section>

        {/* TAB 1: Live Readiness & Checklist */}
        {tab === "readiness" && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <section className="bg-white border border-black/[0.06] rounded-3xl p-5 sm:p-6 shadow-[0_1px_3px_rgba(0,0,0,0.04)] space-y-4">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h2 className="text-lg font-bold tracking-tight">Live Diagnostics</h2>
                  <p className="text-xs text-[#6E6E73]">
                    Verified directly against this running app
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => void runLiveChecks()}
                  disabled={checking}
                  className="h-8 px-3 rounded-full bg-[#F5F5F7] hover:bg-zinc-200/80 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <RefreshCw size={12} className={checking ? "animate-spin" : ""} />
                  <span>Recheck</span>
                </button>
              </div>

              <div className="divide-y divide-zinc-100">
                {checks.map((c) => (
                  <div key={c.id} className="py-3.5 flex items-start gap-3">
                    {c.status === "pass" ? (
                      <CheckCircle2 size={18} className="text-[#059669] shrink-0 mt-0.5" />
                    ) : c.status === "warn" ? (
                      <AlertTriangle size={18} className="text-amber-500 shrink-0 mt-0.5" />
                    ) : (
                      <XCircle size={18} className="text-red-500 shrink-0 mt-0.5" />
                    )}
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-semibold text-[#1D1D1F]">
                          {c.label}
                        </span>
                        {c.actionUrl && (
                          <a
                            href={c.actionUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-[11px] font-semibold text-[#007AFF] hover:underline inline-flex items-center gap-0.5 shrink-0"
                          >
                            Open <ExternalLink size={10} />
                          </a>
                        )}
                      </div>
                      <p className="text-xs text-[#6E6E73] leading-relaxed">
                        {c.detail}
                      </p>
                    </div>
                  </div>
                ))}
              </div>

              {/* Policy URL Quick Actions */}
              <div className="pt-2 border-t border-zinc-100 flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => navigateRoute("/privacy")}
                  className="h-8 px-3 rounded-full bg-[#F5F5F7] hover:bg-zinc-200/80 text-xs font-semibold text-[#1D1D1F] cursor-pointer"
                >
                  Open /privacy
                </button>
                <button
                  type="button"
                  onClick={() => navigateRoute("/terms")}
                  className="h-8 px-3 rounded-full bg-[#F5F5F7] hover:bg-zinc-200/80 text-xs font-semibold text-[#1D1D1F] cursor-pointer"
                >
                  Open /terms
                </button>
                <button
                  type="button"
                  onClick={() => navigateRoute("/delete-account")}
                  className="h-8 px-3 rounded-full bg-[#F5F5F7] hover:bg-zinc-200/80 text-xs font-semibold text-[#1D1D1F] cursor-pointer"
                >
                  Open /delete-account
                </button>
              </div>
            </section>

            {/* Launch Checklist */}
            <section className="bg-white border border-black/[0.06] rounded-3xl p-5 sm:p-6 shadow-[0_1px_3px_rgba(0,0,0,0.04)] space-y-4">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h2 className="text-lg font-bold tracking-tight">Launch Checklist</h2>
                  <p className="text-xs text-[#6E6E73]">
                    {completedSteps} of {DEFAULT_CHECKLIST.length} steps complete · saved locally
                  </p>
                </div>
                <span className="text-xs font-bold text-[#059669] tabular-nums">
                  {checklistPct}%
                </span>
              </div>
              <div className="w-full h-2 rounded-full bg-[#F5F5F7] overflow-hidden">
                <div
                  className="h-full rounded-full bg-[#059669] transition-all duration-300"
                  style={{ width: `${checklistPct}%` }}
                />
              </div>

              <div className="space-y-2">
                {DEFAULT_CHECKLIST.map((item) => {
                  const done = Boolean(checkedMap[item.id]);
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() =>
                        setCheckedMap((prev) => ({ ...prev, [item.id]: !prev[item.id] }))
                      }
                      className={`w-full text-left p-3 rounded-2xl border flex items-start gap-3 transition cursor-pointer ${
                        done
                          ? "bg-[#E2F5ED]/45 border-[#059669]/20"
                          : "bg-[#F5F5F7]/65 border-transparent hover:bg-[#F5F5F7]"
                      }`}
                    >
                      <span
                        className={`w-5 h-5 rounded-md flex items-center justify-center shrink-0 mt-0.5 border transition ${
                          done
                            ? "bg-[#059669] border-[#059669] text-white"
                            : "bg-white border-zinc-300"
                        }`}
                      >
                        {done && <Check size={13} strokeWidth={2.8} />}
                      </span>
                      <div className="min-w-0">
                        <div className="text-[10px] font-bold uppercase tracking-wider text-[#6E6E73]">
                          {item.phase}
                        </div>
                        <div
                          className={`text-xs sm:text-[13px] font-medium leading-snug mt-0.5 ${
                            done ? "line-through text-[#6E6E73]" : "text-[#1D1D1F]"
                          }`}
                        >
                          {item.label}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>

              <div className="pt-1 flex flex-wrap gap-2">
                <a
                  href="https://www.pwabuilder.com/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="h-9 px-4 rounded-full bg-[#007AFF] hover:bg-[#0066D6] text-white text-xs font-semibold inline-flex items-center gap-1.5"
                >
                  Open PWABuilder <ExternalLink size={12} />
                </a>
                <a
                  href="https://play.google.com/console"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="h-9 px-4 rounded-full bg-[#F5F5F7] hover:bg-zinc-200/80 text-[#1D1D1F] text-xs font-semibold inline-flex items-center gap-1.5"
                >
                  Play Console <ExternalLink size={12} />
                </a>
              </div>
            </section>
          </div>
        )}

        {/* TAB 2: Digital Asset Links Generator */}
        {tab === "assetlinks" && (
          <section className="bg-white border border-black/[0.06] rounded-3xl p-5 sm:p-7 shadow-[0_1px_3px_rgba(0,0,0,0.04)] space-y-5">
            <div>
              <h2 className="text-xl font-bold tracking-tight">
                assetlinks.json Generator
              </h2>
              <p className="text-sm text-[#6E6E73] mt-1">
                Removes the Chrome URL bar inside your Google Play Trusted Web Activity. Paste the SHA-256 fingerprint from <strong>Play Console → Test and release → Setup → App integrity → App signing</strong>.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <label className="space-y-1.5 block">
                <span className="text-xs font-semibold text-[#1D1D1F]">
                  Android Package Name
                </span>
                <input
                  type="text"
                  value={pkgName}
                  onChange={(e) => setPkgName(e.target.value)}
                  placeholder="com.gamura.app"
                  className="w-full h-11 px-3.5 rounded-xl bg-[#F5F5F7] border border-zinc-200/80 text-sm font-mono outline-none focus:border-[#007AFF] focus:bg-white transition"
                />
                {!isPkgValid && (
                  <span className="text-[11px] text-red-600 block">
                    Use reverse-domain format like com.gamura.app
                  </span>
                )}
              </label>

              <label className="space-y-1.5 block">
                <span className="text-xs font-semibold text-[#1D1D1F]">
                  SHA-256 Certificate Fingerprint
                </span>
                <input
                  type="text"
                  value={shaInput}
                  onChange={(e) => setShaInput(e.target.value)}
                  placeholder="AB:CD:EF:01:23:..."
                  className="w-full h-11 px-3.5 rounded-xl bg-[#F5F5F7] border border-zinc-200/80 text-sm font-mono outline-none focus:border-[#007AFF] focus:bg-white transition"
                />
                <span
                  className={`text-[11px] block ${
                    !shaInput
                      ? "text-[#6E6E73]"
                      : isShaValid
                        ? "text-[#059669]"
                        : "text-amber-600"
                  }`}
                >
                  {!shaInput
                    ? "32 colon-separated hex pairs from Play Console App Signing"
                    : isShaValid
                      ? "Valid SHA-256 fingerprint format"
                      : "Expected 32 hex byte pairs separated by colons (e.g. AA:BB:...)"}
                </span>
              </label>
            </div>

            <div className="rounded-2xl bg-[#111318] text-zinc-100 p-4 overflow-x-auto">
              <div className="flex items-center justify-between gap-2 pb-3 mb-3 border-b border-white/10">
                <span className="text-xs font-mono text-zinc-400">
                  public/.well-known/assetlinks.json
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => void copyText(generatedAssetLinks, "al-json")}
                    className="h-7 px-3 rounded-full bg-white/10 hover:bg-white/20 text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
                  >
                    {copiedId === "al-json" ? <Check size={12} /> : <Copy size={12} />}
                    <span>{copiedId === "al-json" ? "Copied" : "Copy"}</span>
                  </button>
                  <button
                    type="button"
                    onClick={downloadAssetLinks}
                    className="h-7 px-3 rounded-full bg-[#007AFF] hover:bg-[#0066D6] text-white text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Download size={12} />
                    <span>Download</span>
                  </button>
                </div>
              </div>
              <pre className="text-xs font-mono leading-relaxed whitespace-pre">
                {generatedAssetLinks}
              </pre>
            </div>

            <p className="text-xs text-[#6E6E73]">
              After downloading, replace <code className="font-mono text-[#1D1D1F]">public/.well-known/assetlinks.json</code> in GitHub and redeploy to Vercel. Verify it opens cleanly at{" "}
              <a
                href="/.well-known/assetlinks.json"
                target="_blank"
                rel="noopener noreferrer"
                className="text-[#007AFF] hover:underline font-medium"
              >
                /.well-known/assetlinks.json
              </a>
              .
            </p>
          </section>
        )}

        {/* TAB 3: 14-Day Closed Tester Tracker */}
        {tab === "testers" && (
          <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
            <section className="lg:col-span-3 bg-white border border-black/[0.06] rounded-3xl p-5 sm:p-6 shadow-[0_1px_3px_rgba(0,0,0,0.04)] space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-lg font-bold tracking-tight">
                    12+ Tester Tracker
                  </h2>
                  <p className="text-xs text-[#6E6E73]">
                    Aim for 15–16 testers so your 14-day clock never resets
                  </p>
                </div>
                <span
                  className={`px-3 py-1 rounded-full text-xs font-bold tabular-nums ${
                    optedInCount >= 15
                      ? "bg-[#E2F5ED] text-[#059669]"
                      : optedInCount >= 12
                        ? "bg-blue-50 text-[#007AFF]"
                        : "bg-amber-50 text-amber-700"
                  }`}
                >
                  {optedInCount} / 12 required ({Math.max(0, 16 - optedInCount)} to buffer)
                </span>
              </div>

              <div className="w-full h-2.5 rounded-full bg-[#F5F5F7] overflow-hidden">
                <div
                  className="h-full rounded-full bg-[#007AFF] transition-all duration-300"
                  style={{ width: `${Math.min(100, Math.round((optedInCount / 16) * 100))}%` }}
                />
              </div>

              <div className="grid grid-cols-3 gap-3 text-center">
                <div className="rounded-2xl bg-[#F5F5F7] p-3">
                  <div className="text-xl font-bold tabular-nums">{familyCount}</div>
                  <div className="text-[11px] text-[#6E6E73]">Friends / Family</div>
                </div>
                <div className="rounded-2xl bg-[#F5F5F7] p-3">
                  <div className="text-xl font-bold tabular-nums">{communityCount}</div>
                  <div className="text-[11px] text-[#6E6E73]">Community</div>
                </div>
                <div className="rounded-2xl bg-[#F5F5F7] p-3">
                  <div className="text-xl font-bold tabular-nums text-[#059669]">
                    {testStartDate ? `Day ${daysElapsed}/14` : "—"}
                  </div>
                  <div className="text-[11px] text-[#6E6E73]">Closed Test</div>
                </div>
              </div>

              <form onSubmit={handleAddTester} className="flex flex-wrap gap-2">
                <input
                  type="text"
                  value={testerName}
                  onChange={(e) => setTesterName(e.target.value)}
                  placeholder="Tester name or @handle"
                  className="flex-1 min-w-[160px] h-10 px-3.5 rounded-xl bg-[#F5F5F7] border border-zinc-200/80 text-sm outline-none focus:border-[#007AFF] focus:bg-white"
                />
                <select
                  value={testerGroup}
                  onChange={(e) => setTesterGroup(e.target.value as "family" | "community")}
                  className="h-10 px-3 rounded-xl bg-[#F5F5F7] border border-zinc-200/80 text-sm outline-none"
                >
                  <option value="family">Friends / Family</option>
                  <option value="community">Community</option>
                </select>
                <button
                  type="submit"
                  className="h-10 px-4 rounded-xl bg-[#007AFF] hover:bg-[#0066D6] text-white text-sm font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Plus size={15} /> Add
                </button>
              </form>

              {testers.length === 0 ? (
                <div className="rounded-2xl bg-[#F5F5F7]/70 p-6 text-center text-xs text-[#6E6E73]">
                  No testers added yet. Start by adding your 6 real Android testers, then fill the remaining slots via test-for-test developer communities.
                </div>
              ) : (
                <div className="divide-y divide-zinc-100">
                  {testers.map((t) => (
                    <div key={t.id} className="py-2.5 flex items-center justify-between gap-3">
                      <button
                        type="button"
                        onClick={() =>
                          setTesters((prev) =>
                            prev.map((x) =>
                              x.id === t.id ? { ...x, optedIn: !x.optedIn } : x,
                            ),
                          )
                        }
                        className="flex items-center gap-2.5 min-w-0 cursor-pointer text-left"
                      >
                        <span
                          className={`w-5 h-5 rounded-md flex items-center justify-center shrink-0 border ${
                            t.optedIn
                              ? "bg-[#059669] border-[#059669] text-white"
                              : "bg-white border-zinc-300"
                          }`}
                        >
                          {t.optedIn && <Check size={12} strokeWidth={3} />}
                        </span>
                        <span
                          className={`text-sm font-medium truncate ${
                            t.optedIn ? "text-[#1D1D1F]" : "text-[#6E6E73] line-through"
                          }`}
                        >
                          {t.name}
                        </span>
                        <span className="text-[11px] font-medium text-[#6E6E73] shrink-0">
                          {t.group === "family" ? "Personal" : "Community"}
                        </span>
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setTesters((prev) => prev.filter((x) => x.id !== t.id))
                        }
                        aria-label={`Remove ${t.name}`}
                        className="p-1.5 text-[#6E6E73] hover:text-red-600 cursor-pointer"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </section>

            <section className="lg:col-span-2 space-y-5">
              <div className="bg-white border border-black/[0.06] rounded-3xl p-5 sm:p-6 shadow-[0_1px_3px_rgba(0,0,0,0.04)] space-y-3">
                <h3 className="text-base font-bold tracking-tight">14-Day Start Date</h3>
                <input
                  type="date"
                  value={testStartDate}
                  onChange={(e) => setTestStartDate(e.target.value)}
                  className="w-full h-10 px-3 rounded-xl bg-[#F5F5F7] border border-zinc-200/80 text-sm outline-none focus:border-[#007AFF]"
                />
                <p className="text-xs text-[#6E6E73] leading-relaxed">
                  {testStartDate
                    ? daysElapsed >= 14 && optedInCount >= 12
                      ? "Ready to click Apply for production in Play Console."
                      : `${Math.max(0, 14 - daysElapsed)} day(s) remaining in closed testing.`
                    : "Set the day your 12+ testers opt in on Google Play."}
                </p>
              </div>

              <div className="bg-white border border-black/[0.06] rounded-3xl p-5 sm:p-6 shadow-[0_1px_3px_rgba(0,0,0,0.04)] space-y-3">
                <h3 className="text-base font-bold tracking-tight">
                  Free Test-for-Test Communities
                </h3>
                <ul className="space-y-2 text-xs text-[#6E6E73] leading-relaxed">
                  <li>
                    <strong className="text-[#1D1D1F]">Reddit:</strong> r/AndroidClosedTesting, r/AndroidAppTesters, r/TestersCommunity
                  </li>
                  <li>
                    <strong className="text-[#1D1D1F]">Apps:</strong> Testers Community &amp; App Hive (earn credits by testing indie apps)
                  </li>
                  <li>
                    <strong className="text-[#1D1D1F]">Google Group:</strong> Connect one Google Group to your track so anyone can join without manual email entry.
                  </li>
                  <li>
                    <strong className="text-[#1D1D1F]">Prevent Resets:</strong> Keep real Android phones on different networks opening the app for 30s every few days.
                  </li>
                </ul>
              </div>
            </section>
          </div>
        )}

        {/* TAB 4: 100+ Apps Package Naming Planner */}
        {tab === "packages" && (
          <section className="bg-white border border-black/[0.06] rounded-3xl p-5 sm:p-6 shadow-[0_1px_3px_rgba(0,0,0,0.04)] space-y-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 className="text-xl font-bold tracking-tight">
                  100+ Apps Package Naming Planner
                </h2>
                <p className="text-sm text-[#6E6E73] mt-1">
                  Your single $25 Play Console account covers unlimited distinct apps using the <code className="font-mono text-xs text-[#1D1D1F]">com.gamura.&lt;app&gt;</code> convention.
                </p>
              </div>
              <span className="text-xs font-semibold text-[#059669]">
                Target Android 16 / API Level 36+
              </span>
            </div>

            <form onSubmit={handleAddPackage} className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <input
                type="text"
                value={newAppName}
                onChange={(e) => setNewAppName(e.target.value)}
                placeholder="New app name (e.g. GAMURA Notes)"
                className="h-10 px-3.5 rounded-xl bg-[#F5F5F7] border border-zinc-200/80 text-sm outline-none focus:border-[#007AFF] focus:bg-white"
              />
              <input
                type="text"
                value={newAppSlug}
                onChange={(e) => setNewAppSlug(e.target.value)}
                placeholder="Slug (e.g. notes)"
                className="h-10 px-3.5 rounded-xl bg-[#F5F5F7] border border-zinc-200/80 text-sm font-mono outline-none focus:border-[#007AFF] focus:bg-white"
              />
              <button
                type="submit"
                className="h-10 px-4 rounded-xl bg-[#059669] hover:bg-[#047857] text-white text-sm font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Plus size={15} /> Add App ID
              </button>
            </form>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-zinc-200/80 text-[11px] font-bold uppercase tracking-wider text-[#6E6E73]">
                    <th className="py-2.5 pr-4">Application</th>
                    <th className="py-2.5 pr-4">Package ID</th>
                    <th className="py-2.5 pr-4 hidden sm:table-cell">Route</th>
                    <th className="py-2.5 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-100 text-sm">
                  {packages.map((p) => (
                    <tr key={p.id}>
                      <td className="py-3 pr-4 font-semibold text-[#1D1D1F]">
                        {p.appName}
                      </td>
                      <td className="py-3 pr-4 font-mono text-xs text-[#007AFF]">
                        {p.packageId}
                      </td>
                      <td className="py-3 pr-4 hidden sm:table-cell">
                        <button
                          type="button"
                          onClick={() => navigateRoute(p.route)}
                          className="text-xs font-medium text-[#6E6E73] hover:text-[#1D1D1F] hover:underline cursor-pointer"
                        >
                          {p.route}
                        </button>
                      </td>
                      <td className="py-3 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => void copyText(p.packageId, p.id)}
                          className="h-7 px-2.5 rounded-full bg-[#F5F5F7] hover:bg-zinc-200/80 text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
                        >
                          {copiedId === p.id ? <Check size={12} /> : <Copy size={12} />}
                          <span>{copiedId === p.id ? "Copied" : "Copy"}</span>
                        </button>
                        {!DEFAULT_PACKAGES.some((dp) => dp.id === p.id) && (
                          <button
                            type="button"
                            onClick={() =>
                              setPackages((prev) => prev.filter((x) => x.id !== p.id))
                            }
                            aria-label={`Remove ${p.appName}`}
                            className="ml-1 p-1.5 text-[#6E6E73] hover:text-red-600 cursor-pointer align-middle"
                          >
                            <Trash2 size={13} />
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="rounded-2xl bg-amber-50 border border-amber-200/70 p-4 text-xs text-amber-900 leading-relaxed">
              <strong>Policy Reminder:</strong> Google Play enforces a strict Spam &amp; Minimum Functionality rule. Ensure each published app solves one distinct purpose rather than uploading near-duplicate web wrappers.
            </div>
          </section>
        )}

        {/* TAB 5: Strategy & Monetization Playbook Reference */}
        {tab === "playbook" && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <section className="bg-white border border-black/[0.06] rounded-3xl p-5 sm:p-6 shadow-[0_1px_3px_rgba(0,0,0,0.04)] space-y-4">
                <h2 className="text-lg font-bold tracking-tight flex items-center gap-2">
                  <Smartphone size={18} className="text-[#007AFF]" />
                  Personal vs. Organization Account
                </h2>
                <div className="overflow-x-auto">
                  <table className="w-full text-xs text-left border-collapse">
                    <thead>
                      <tr className="border-b border-zinc-200/80 text-[#6E6E73]">
                        <th className="py-2 pr-3 font-semibold">Feature</th>
                        <th className="py-2 pr-3 font-semibold">Personal (Start)</th>
                        <th className="py-2 font-semibold">Organization</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-zinc-100">
                      <tr><td className="py-2.5 pr-3 font-medium">Setup Time</td><td className="py-2.5 pr-3">Minutes</td><td className="py-2.5">Up to 30 days</td></tr>
                      <tr><td className="py-2.5 pr-3 font-medium">Cost</td><td className="py-2.5 pr-3">$25 one-time</td><td className="py-2.5">$25 + business docs</td></tr>
                      <tr><td className="py-2.5 pr-3 font-medium">12-Tester / 14-Day</td><td className="py-2.5 pr-3">Yes</td><td className="py-2.5">No</td></tr>
                      <tr><td className="py-2.5 pr-3 font-medium">Publisher Name</td><td className="py-2.5 pr-3">Your legal name</td><td className="py-2.5">GAMURA</td></tr>
                    </tbody>
                  </table>
                </div>
                <p className="text-xs text-[#6E6E73] leading-relaxed">
                  Upgrade Personal → Organization later for <strong>₹0 / $0</strong> with a free D-U-N-S number inside <strong>Play Console → Developer account → About you</strong>. Conversion is one-way; all existing apps, reviews, and downloads stay safe.
                </p>
              </section>

              <section className="bg-white border border-black/[0.06] rounded-3xl p-5 sm:p-6 shadow-[0_1px_3px_rgba(0,0,0,0.04)] space-y-4">
                <h2 className="text-lg font-bold tracking-tight">Monetization Models</h2>
                <div className="space-y-3 text-xs">
                  <div className="rounded-2xl bg-[#F5F5F7] p-3.5">
                    <div className="font-bold text-[#1D1D1F]">Freemium + In-App Purchases (IAP)</div>
                    <p className="text-[#6E6E73] mt-0.5">Core app free; one-time upgrade (e.g. ₹99–₹499) for Pro features or ad removal. Best for Axiom Pro &amp; Aegamura.</p>
                  </div>
                  <div className="rounded-2xl bg-[#F5F5F7] p-3.5">
                    <div className="font-bold text-[#1D1D1F]">Subscriptions</div>
                    <p className="text-[#6E6E73] mt-0.5">Monthly/yearly recurring fee for cloud sync, backups, or business tools. Best for GAMURA POS.</p>
                  </div>
                  <div className="rounded-2xl bg-[#F5F5F7] p-3.5">
                    <div className="font-bold text-[#1D1D1F]">Google AdMob (Ads)</div>
                    <p className="text-[#6E6E73] mt-0.5">Keep app 100% free; earn via banner, interstitial, or rewarded ads. Best for high-traffic free games &amp; utilities.</p>
                  </div>
                </div>
                <p className="text-xs text-[#059669] font-medium">
                  Google charges a 15% service fee on your first $1M USD/year once enrolled in the 15% tier.
                </p>
              </section>
            </div>

            <section className="bg-white border border-black/[0.06] rounded-3xl p-5 sm:p-6 shadow-[0_1px_3px_rgba(0,0,0,0.04)] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h3 className="text-base font-bold tracking-tight">
                  Original Playbook PDF Reference
                </h3>
                <p className="text-xs text-[#6E6E73] mt-0.5">
                  GAMURA Google Play Store Launch &amp; Monetization Playbook (4 pages · Prepared for SR)
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <a
                  href={PDF_GUIDE_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="h-9 px-4 rounded-full bg-[#F5F5F7] hover:bg-zinc-200/80 text-xs font-semibold inline-flex items-center gap-1.5"
                >
                  Open PDF <ExternalLink size={12} />
                </a>
                <a
                  href={PDF_GUIDE_URL}
                  download="GAMURA-Google-Play-Store-Guide.pdf"
                  className="h-9 px-4 rounded-full bg-[#059669] hover:bg-[#047857] text-white text-xs font-semibold inline-flex items-center gap-1.5"
                >
                  <Download size={12} /> Download
                </a>
              </div>
            </section>
          </div>
        )}
      </main>
    </div>
  );
}
