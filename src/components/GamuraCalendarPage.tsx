import React, { useCallback, useEffect, useRef, useState } from "react";
import { ArrowLeft, Maximize2, Minimize2, RotateCw } from "lucide-react";
import { GAMURA_CALENDAR_LOGO_URL } from "../utils/gamuraStoreApps";

interface GamuraCalendarPageProps {
  onBackHome: () => void;
  onBackStore: () => void;
}

const APP_SRC = "/assets/aistudio/GAMURA-Calendar__1__a18db026.html";

export default function GamuraCalendarPage({
  onBackHome,
  onBackStore,
}: GamuraCalendarPageProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const iframeRef = useRef<HTMLIFrameElement | null>(null);
  const [iframeKey, setIframeKey] = useState(1);
  const [isLoaded, setIsLoaded] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);

  useEffect(() => {
    const prevTitle = document.title;
    document.title = "GAMURA Calendar";
    return () => {
      document.title = prevTitle;
    };
  }, []);

  useEffect(() => {
    const handleFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener("fullscreenchange", handleFsChange);
    return () => {
      document.removeEventListener("fullscreenchange", handleFsChange);
    };
  }, []);

  const handleToggleFullscreen = useCallback(() => {
    const el = containerRef.current;
    if (!el) return;
    try {
      if (!document.fullscreenElement) {
        void el.requestFullscreen?.();
      } else {
        void document.exitFullscreen?.();
      }
    } catch {
      // Fullscreen may be restricted in certain embedded webviews
    }
  }, []);

  const handleReload = useCallback(() => {
    setIsLoaded(false);
    setIframeKey((k) => k + 1);
  }, []);

  const handleLoad = useCallback(() => {
    setIsLoaded(true);
    try {
      iframeRef.current?.contentWindow?.focus?.();
    } catch {
      // Ignore focus restrictions
    }
  }, []);

  return (
    <div
      ref={containerRef}
      className="fixed inset-0 z-40 flex flex-col w-full h-[100dvh] bg-[#f5f5f7] dark:bg-black text-[#1d1d1f] dark:text-white overflow-hidden select-none"
    >
      {/* Clean Apple-style adaptive top bar matching GAMURA Calendar */}
      <header className="h-11 shrink-0 px-2.5 sm:px-4 bg-white/90 dark:bg-[#1c1c1e]/95 backdrop-blur-xl border-b border-black/[0.08] dark:border-white/[0.1] flex items-center justify-between gap-2 z-20">
        <div className="flex items-center gap-2 min-w-0">
          <button
            type="button"
            onClick={onBackStore}
            aria-label="Back to Launch Store"
            className="h-8 px-2.5 rounded-full bg-black/[0.06] hover:bg-black/[0.1] dark:bg-white/[0.1] dark:hover:bg-white/[0.16] active:scale-[0.97] text-[#1d1d1f] dark:text-white/95 text-xs font-semibold inline-flex items-center gap-1.5 transition cursor-pointer shrink-0"
          >
            <ArrowLeft size={14} strokeWidth={2.2} />
            <span className="hidden xs:inline sm:inline">Store</span>
          </button>

          <button
            type="button"
            onClick={onBackHome}
            className="flex items-center gap-2 min-w-0 cursor-pointer group"
            title="Go to GAMURA Home"
          >
            <img
              src={GAMURA_CALENDAR_LOGO_URL}
              alt="GAMURA Calendar"
              className="w-6 h-6 rounded-[6px] object-contain shrink-0 ring-1 ring-black/10 dark:ring-white/15"
            />
            <span className="text-[13px] font-semibold tracking-tight text-[#1d1d1f] dark:text-white/95 truncate group-hover:opacity-80 transition-opacity">
              GAMURA Calendar
            </span>
          </button>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={handleReload}
            aria-label="Reload GAMURA Calendar"
            title="Reload"
            className="w-8 h-8 rounded-full bg-black/[0.06] hover:bg-black/[0.1] dark:bg-white/[0.1] dark:hover:bg-white/[0.16] active:scale-[0.96] text-[#1d1d1f]/80 dark:text-white/85 flex items-center justify-center transition cursor-pointer"
          >
            <RotateCw size={14} strokeWidth={2.1} />
          </button>
          <button
            type="button"
            onClick={handleToggleFullscreen}
            aria-label={isFullscreen ? "Exit fullscreen" : "Enter fullscreen"}
            title={isFullscreen ? "Exit fullscreen" : "Fullscreen"}
            className="w-8 h-8 rounded-full bg-black/[0.06] hover:bg-black/[0.1] dark:bg-white/[0.1] dark:hover:bg-white/[0.16] active:scale-[0.96] text-[#1d1d1f]/80 dark:text-white/85 flex items-center justify-center transition cursor-pointer"
          >
            {isFullscreen ? (
              <Minimize2 size={14} strokeWidth={2.1} />
            ) : (
              <Maximize2 size={14} strokeWidth={2.1} />
            )}
          </button>
        </div>
      </header>

      {/* Full GAMURA Calendar workspace */}
      <main className="relative flex-1 w-full min-h-0 bg-[#f5f5f7] dark:bg-black overflow-hidden">
        {!isLoaded && (
          <div className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-3 bg-[#f5f5f7] dark:bg-black text-center px-6">
            <img
              src={GAMURA_CALENDAR_LOGO_URL}
              alt="GAMURA Calendar"
              className="w-16 h-16 rounded-[22%] object-contain shadow-[0_12px_32px_rgba(255,59,48,0.2)] ring-1 ring-black/5 dark:ring-white/15"
            />
            <div className="text-sm font-semibold tracking-tight text-[#1d1d1f] dark:text-white">
              Loading Calendar…
            </div>
            <div className="w-28 h-1 rounded-full bg-black/10 dark:bg-white/10 overflow-hidden">
              <div className="w-1/2 h-full rounded-full bg-[#ff3b30] animate-pulse" />
            </div>
          </div>
        )}

        <iframe
          ref={iframeRef}
          key={iframeKey}
          src={APP_SRC}
          title="GAMURA Calendar"
          onLoad={handleLoad}
          allow="clipboard-write; fullscreen"
          className="block w-full h-full border-0 bg-[#f5f5f7] dark:bg-black"
        />
      </main>
    </div>
  );
}
