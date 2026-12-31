import React, { useCallback, useEffect, useRef, useState } from "react";
import { ArrowLeft, Maximize2, Minimize2, RotateCw } from "lucide-react";
import { AEGAMURA_LOGO_URL } from "../utils/gamuraStoreApps";

interface AegamuraPageProps {
  onBackHome: () => void;
  onBackStore: () => void;
}

const APP_SRC = "/assets/aistudio/aegamura-by-gamura-v2_c076852b.html";

export default function AegamuraPage({
  onBackHome,
  onBackStore,
}: AegamuraPageProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const iframeRef = useRef<HTMLIFrameElement | null>(null);
  const [iframeKey, setIframeKey] = useState(1);
  const [isLoaded, setIsLoaded] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);

  useEffect(() => {
    const prevTitle = document.title;
    document.title = "AEGAMURA by GAMURA";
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
      className="fixed inset-0 z-40 flex flex-col w-full h-[100dvh] bg-[#06080d] text-white overflow-hidden select-none"
    >
      {/* Sleek obsidian slate top bar matching Aegamura's dark aesthetic */}
      <header className="h-11 shrink-0 px-2.5 sm:px-4 bg-[#0d1018]/95 backdrop-blur-xl border-b border-white/[0.08] flex items-center justify-between gap-2 z-20">
        <div className="flex items-center gap-2 min-w-0">
          <button
            type="button"
            onClick={onBackStore}
            aria-label="Back to Launch Store"
            className="h-8 px-2.5 rounded-full bg-white/[0.08] hover:bg-white/[0.14] active:scale-[0.97] text-white/95 text-xs font-semibold inline-flex items-center gap-1.5 transition cursor-pointer shrink-0"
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
              src={AEGAMURA_LOGO_URL}
              alt="Aegamura by GAMURA"
              className="w-6 h-6 rounded-[6px] object-contain shrink-0 ring-1 ring-white/15"
            />
            <span className="text-[13px] font-semibold tracking-tight text-white/95 truncate group-hover:text-white transition-colors">
              Aegamura
            </span>
            <span className="hidden sm:inline text-[11px] font-semibold tracking-wide text-blue-300/75 shrink-0">
              by GAMURA
            </span>
          </button>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={handleReload}
            aria-label="Reload Aegamura"
            title="Reload"
            className="w-8 h-8 rounded-full bg-white/[0.08] hover:bg-white/[0.14] active:scale-[0.96] text-white/85 flex items-center justify-center transition cursor-pointer"
          >
            <RotateCw size={14} strokeWidth={2.1} />
          </button>
          <button
            type="button"
            onClick={handleToggleFullscreen}
            aria-label={isFullscreen ? "Exit fullscreen" : "Enter fullscreen"}
            title={isFullscreen ? "Exit fullscreen" : "Fullscreen"}
            className="w-8 h-8 rounded-full bg-white/[0.08] hover:bg-white/[0.14] active:scale-[0.96] text-white/85 flex items-center justify-center transition cursor-pointer"
          >
            {isFullscreen ? (
              <Minimize2 size={14} strokeWidth={2.1} />
            ) : (
              <Maximize2 size={14} strokeWidth={2.1} />
            )}
          </button>
        </div>
      </header>

      {/* Full Aegamura workspace */}
      <main className="relative flex-1 w-full min-h-0 bg-[#06080d] overflow-hidden">
        {!isLoaded && (
          <div className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-3 bg-[#06080d] text-center px-6">
            <img
              src={AEGAMURA_LOGO_URL}
              alt="Aegamura by GAMURA"
              className="w-16 h-16 rounded-[22%] object-contain shadow-[0_12px_36px_rgba(59,130,246,0.28)] ring-1 ring-white/15"
            />
            <div className="text-sm font-semibold tracking-tight text-white">
              Loading Aegamura…
            </div>
            <div className="w-28 h-1 rounded-full bg-white/10 overflow-hidden">
              <div className="w-1/2 h-full rounded-full bg-gradient-to-r from-[#ef4444] via-[#3b82f6] to-[#10b981] animate-pulse" />
            </div>
          </div>
        )}

        <iframe
          ref={iframeRef}
          key={iframeKey}
          src={APP_SRC}
          title="AEGAMURA by GAMURA"
          onLoad={handleLoad}
          allow="clipboard-write; fullscreen"
          className="block w-full h-full border-0 bg-[#06080d]"
        />
      </main>
    </div>
  );
}
