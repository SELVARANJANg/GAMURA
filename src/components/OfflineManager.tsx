import React, { useCallback, useEffect, useRef, useState } from "react";
import { WifiOff, RefreshCw, Plane, Check } from "lucide-react";

const OFFLINE_MODE_KEY = "gamura_offline_mode";
const GAMURA_MARK_SRC = "/gamura-g-mark.png";

async function probeConnectivity(): Promise<boolean> {
  if (typeof window === "undefined") return true;
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), 3500);
  try {
    const res = await fetch(`/manifest.json?_probe=${Date.now()}`, {
      method: "GET",
      cache: "no-store",
      headers: { "x-gamura-probe": "1" },
      signal: controller.signal,
    });
    return res.ok;
  } catch {
    return false;
  } finally {
    window.clearTimeout(timer);
  }
}

function readInitialOfflineMode(): boolean {
  if (typeof window === "undefined") return false;
  try {
    const params = new URLSearchParams(window.location.search);
    if (params.get("offline") === "1") {
      localStorage.setItem(OFFLINE_MODE_KEY, "1");
      return true;
    }
    return localStorage.getItem(OFFLINE_MODE_KEY) === "1";
  } catch {
    return false;
  }
}

function warmServiceWorkerCache() {
  if (typeof window === "undefined" || !("serviceWorker" in navigator)) return;
  const send = () => {
    const controller = navigator.serviceWorker.controller;
    if (!controller) return;
    try {
      const origin = window.location.origin;
      const entries = performance.getEntriesByType("resource") as PerformanceResourceTiming[];
      const urls = entries
        .map((e) => e.name)
        .filter((u) => {
          if (!u.startsWith(origin)) return false;
          if (u.includes("/api/") || u.includes("_probe=")) return false;
          return true;
        });
      // Always include the current document URL and key icons
      urls.unshift(
        "/",
        "/offline.html",
        "/manifest.json",
        "/gamura-g-mark.png",
        "/icons/icon-192.png",
        "/icons/icon-512.png"
      );
      controller.postMessage({ type: "CACHE_APP_SHELL", urls });
    } catch {
      // Ignore cache warmup failures
    }
  };

  if (navigator.serviceWorker.controller) {
    send();
  } else {
    navigator.serviceWorker.ready.then(() => {
      window.setTimeout(send, 800);
    }).catch(() => {});
  }
}

/**
 * Apple-style offline resilience controller mounted once at the app root.
 * - Silently warms Service Worker cache while online so routes stay usable offline.
 * - Keeps the live app working seamlessly in Offline Mode (local tools, games, drafts).
 * - Provides one-tap Retry and an Apple-style full-screen No Internet Connection view.
 */
export const OfflineManager: React.FC = () => {
  const [isOnline, setIsOnline] = useState<boolean>(() =>
    typeof navigator !== "undefined" ? navigator.onLine : true
  );
  const [enteredOfflineMode, setEnteredOfflineMode] = useState<boolean>(() =>
    readInitialOfflineMode()
  );
  const [showFullScreen, setShowFullScreen] = useState<boolean>(false);
  const [checking, setChecking] = useState<boolean>(false);
  const [retryMessage, setRetryMessage] = useState<string>("");
  const [showBackOnline, setShowBackOnline] = useState<boolean>(false);
  const [logoFailed, setLogoFailed] = useState<boolean>(false);
  const wasOfflineRef = useRef<boolean>(!isOnline);
  const backOnlineTimerRef = useRef<number | null>(null);

  const clearOfflineFlag = useCallback(() => {
    setEnteredOfflineMode(false);
    setShowFullScreen(false);
    setRetryMessage("");
    try {
      localStorage.removeItem(OFFLINE_MODE_KEY);
      const url = new URL(window.location.href);
      if (url.searchParams.has("offline")) {
        url.searchParams.delete("offline");
        window.history.replaceState({}, "", url.pathname + url.search + url.hash);
      }
    } catch {
      // Ignore history/storage restrictions
    }
  }, []);

  const flashBackOnline = useCallback(() => {
    setShowBackOnline(true);
    if (backOnlineTimerRef.current) window.clearTimeout(backOnlineTimerRef.current);
    backOnlineTimerRef.current = window.setTimeout(() => {
      setShowBackOnline(false);
    }, 2600);
  }, []);

  useEffect(() => {
    const onOnline = async () => {
      const reallyOnline = await probeConnectivity();
      if (!reallyOnline) return;
      setIsOnline(true);
      if (wasOfflineRef.current || enteredOfflineMode) {
        clearOfflineFlag();
        flashBackOnline();
      }
      wasOfflineRef.current = false;
      warmServiceWorkerCache();
    };

    const onOffline = () => {
      wasOfflineRef.current = true;
      setIsOnline(false);
      setShowBackOnline(false);
      setRetryMessage("");
    };

    window.addEventListener("online", onOnline);
    window.addEventListener("offline", onOffline);

    // Warm SW cache shortly after initial online load
    let warmTimer: number | null = null;
    if (navigator.onLine) {
      warmTimer = window.setTimeout(warmServiceWorkerCache, 1800);
      // If page was opened with ?offline=1 while actually online, verify cleanly
      if (readInitialOfflineMode()) {
        probeConnectivity().then((ok) => {
          if (ok) {
            setIsOnline(true);
          } else {
            wasOfflineRef.current = true;
            setIsOnline(false);
          }
        });
      }
    } else {
      wasOfflineRef.current = true;
      setIsOnline(false);
    }

    return () => {
      window.removeEventListener("online", onOnline);
      window.removeEventListener("offline", onOffline);
      if (warmTimer) window.clearTimeout(warmTimer);
      if (backOnlineTimerRef.current) window.clearTimeout(backOnlineTimerRef.current);
    };
  }, [clearOfflineFlag, enteredOfflineMode, flashBackOnline]);

  const handleRetry = useCallback(async () => {
    setChecking(true);
    setRetryMessage("Checking connection...");
    const ok = await probeConnectivity();
    setChecking(false);
    if (ok) {
      setIsOnline(true);
      wasOfflineRef.current = false;
      clearOfflineFlag();
      flashBackOnline();
      warmServiceWorkerCache();
    } else {
      setIsOnline(false);
      setRetryMessage("Still offline. Continue using cached apps anytime.");
    }
  }, [clearOfflineFlag, flashBackOnline]);

  const handleEnterOfflineMode = useCallback(() => {
    setEnteredOfflineMode(true);
    setShowFullScreen(false);
    setRetryMessage("");
    try {
      localStorage.setItem(OFFLINE_MODE_KEY, "1");
    } catch {
      // Ignore storage errors
    }
  }, []);

  // Full-screen Apple-style No Internet Connection view (matches reference design)
  if (showFullScreen) {
    return (
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="gamura-offline-heading"
        className="fixed inset-0 z-[9999] flex items-center justify-center p-6 text-center select-none"
        style={{
          background:
            "radial-gradient(900px 640px at 50% 24%, #FFFFFF 0%, #F7F8FB 58%, #F2F3F7 100%)",
          color: "#111113",
          fontFamily:
            '-apple-system, BlinkMacSystemFont, "SF Pro Display", "SF Pro Text", "Helvetica Neue", Helvetica, Arial, sans-serif',
        }}
      >
        <div className="w-full max-w-[420px] flex flex-col items-center">
          <div className="relative w-[122px] h-[122px] mb-[18px]">
            <div
              className="w-full h-full rounded-[28px] bg-white flex items-center justify-center overflow-hidden p-2 border border-black/5"
              style={{
                boxShadow:
                  "0 18px 40px -16px rgba(17,17,19,0.18), 0 4px 12px -4px rgba(17,17,19,0.08)",
              }}
            >
              {!logoFailed ? (
                <img
                  src={GAMURA_MARK_SRC}
                  alt="GAMURA"
                  className="w-full h-full object-contain"
                  onError={() => setLogoFailed(true)}
                />
              ) : (
                <span className="text-5xl font-extrabold tracking-tight bg-gradient-to-br from-rose-600 via-blue-600 to-emerald-500 bg-clip-text text-transparent">
                  G
                </span>
              )}
            </div>
            <div
              className="absolute -right-2 -bottom-2 w-[44px] h-[44px] rounded-full flex items-center justify-center text-white"
              style={{
                backgroundColor: "#A0A4AB",
                border: "4px solid #F9FAFC",
                boxShadow: "0 6px 14px -6px rgba(17,17,19,0.25)",
              }}
              aria-hidden="true"
            >
              <WifiOff className="w-5 h-5" strokeWidth={2.2} />
            </div>
          </div>

          <div className="text-[23px] font-extrabold tracking-[0.015em] text-[#0D0D10] mb-[18px]">
            GAMURA
          </div>
          <h2
            id="gamura-offline-heading"
            className="text-[28px] sm:text-[31px] font-bold tracking-[-0.025em] leading-[1.15] text-[#0D0D10] mb-[10px] text-balance"
          >
            No Internet Connection
          </h2>
          <p className="text-[16.5px] leading-[1.42] text-[#5C5E64] max-w-[310px] mb-[30px]">
            Gamura is currently offline. Check your connection and try again.
          </p>

          <div className="w-full max-w-[332px] flex flex-col gap-[13px]">
            <button
              type="button"
              onClick={handleRetry}
              disabled={checking}
              className="w-full h-[54px] rounded-full bg-[#007AFF] hover:bg-[#0066D6] active:scale-[0.98] disabled:opacity-75 text-white text-[16.5px] font-semibold tracking-[-0.01em] flex items-center justify-center px-6 whitespace-nowrap transition-all cursor-pointer"
              style={{
                boxShadow: "0 10px 26px -10px rgba(0, 122, 255, 0.55)",
              }}
            >
              <RefreshCw
                className={`w-5 h-5 shrink-0 ${checking ? "animate-spin" : ""}`}
                strokeWidth={2.2}
              />
              <span className="w-px h-5 mx-4 bg-white/30 shrink-0" aria-hidden="true" />
              <span>{checking ? "Checking..." : "Retry"}</span>
            </button>

            <button
              type="button"
              onClick={handleEnterOfflineMode}
              className="w-full h-[54px] rounded-full bg-[#EBEDF0] hover:bg-[#E0E3E7] active:scale-[0.98] text-[#111113] text-[16.5px] font-semibold tracking-[-0.01em] flex items-center justify-center px-6 whitespace-nowrap transition-all cursor-pointer"
            >
              <Plane className="w-5 h-5 shrink-0 fill-current" />
              <span className="w-px h-5 mx-4 bg-black/15 shrink-0" aria-hidden="true" />
              <span>Enter in Offline Mode</span>
            </button>
          </div>

          <div
            className="min-h-[22px] mt-4 text-[13.5px] font-medium text-[#8A8D94]"
            role="status"
            aria-live="polite"
          >
            {retryMessage}
          </div>
        </div>
      </div>
    );
  }

  // Brief confirmation when reconnected
  if (showBackOnline) {
    return (
      <div
        role="status"
        aria-live="polite"
        className="fixed top-4 left-1/2 -translate-x-1/2 z-[9990] flex items-center gap-2 h-10 px-4 rounded-full bg-white/95 backdrop-blur-xl text-[#111113] text-[13.5px] font-semibold border border-black/8 shadow-[0_10px_28px_-12px_rgba(17,17,19,0.22)] whitespace-nowrap"
      >
        <Check className="w-4 h-4 text-[#16A34A]" strokeWidth={2.5} />
        <span>Back Online</span>
      </div>
    );
  }

  // Compact Apple-style offline mode bar while using cached apps offline
  if (!isOnline || enteredOfflineMode) {
    return (
      <div
        role="status"
        aria-live="polite"
        className="fixed top-3 left-1/2 -translate-x-1/2 z-[9990] flex items-center gap-2.5 h-11 pl-3.5 pr-1.5 rounded-full bg-white/92 backdrop-blur-xl text-[#111113] border border-black/10 shadow-[0_12px_30px_-14px_rgba(17,17,19,0.25)] max-w-[calc(100vw-24px)]"
      >
        <WifiOff className="w-4 h-4 text-[#6B7280] shrink-0" strokeWidth={2.2} />
        <button
          type="button"
          onClick={() => setShowFullScreen(true)}
          className="text-[13px] font-semibold text-[#111113] whitespace-nowrap truncate hover:opacity-75 transition-opacity cursor-pointer"
          title="Open connection screen"
        >
          Offline Mode
        </button>
        <span className="text-[#D1D5DB] text-xs select-none" aria-hidden="true">·</span>
        <button
          type="button"
          onClick={handleRetry}
          disabled={checking}
          className="h-8 px-3.5 rounded-full bg-[#007AFF] hover:bg-[#0066D6] active:scale-[0.97] disabled:opacity-75 text-white text-[12.5px] font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-all cursor-pointer"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${checking ? "animate-spin" : ""}`} strokeWidth={2.4} />
          <span>{checking ? "Checking" : "Retry"}</span>
        </button>
      </div>
    );
  }

  return null;
};
