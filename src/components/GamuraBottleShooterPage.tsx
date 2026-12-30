import React, { useCallback, useEffect, useRef, useState } from "react";
import { ArrowLeft, Maximize2, Minimize2, RotateCw } from "lucide-react";
import { GAMURA_BOTTLE_SHOOTER_LOGO_URL } from "../utils/gamuraStoreApps";

interface GamuraBottleShooterPageProps {
  onBackHome: () => void;
  onBackStore: () => void;
}

const GAME_SRC = "/assets/aistudio/index_c8bbc1b3.html";

export default function GamuraBottleShooterPage({
  onBackHome,
  onBackStore,
}: GamuraBottleShooterPageProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const iframeRef = useRef<HTMLIFrameElement | null>(null);
  const [iframeKey, setIframeKey] = useState(1);
  const [isLoaded, setIsLoaded] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);

  useEffect(() => {
    const prevTitle = document.title;
    document.title = "GAMURA Bottle Shooter (GBS)";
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
      className="fixed inset-0 z-40 flex flex-col w-full h-[100dvh] bg-[#141019] text-white overflow-hidden select-none"
    >
      {/* Compact single-line Apple-style bar sitting cleanly above the game viewport */}
      <header className="h-11 shrink-0 px-2.5 sm:px-4 bg-[#141019]/95 backdrop-blur-xl border-b border-white/[0.08] flex items-center justify-between gap-2 z-20">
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
              src={GAMURA_BOTTLE_SHOOTER_LOGO_URL}
              alt="GAMURA Bottle Shooter"
              className="w-6 h-6 rounded-[6px] object-cover shrink-0 ring-1 ring-white/15"
            />
            <span className="text-[13px] font-semibold tracking-tight text-white/95 truncate group-hover:text-white transition-colors">
              GAMURA Bottle Shooter
            </span>
            <span className="hidden sm:inline text-[11px] font-medium text-white/45 shrink-0">
              GBS
            </span>
          </button>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={handleReload}
            aria-label="Reload game"
            title="Reload game"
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

      {/* Full playable WebGL2 / Canvas game area */}
      <main className="relative flex-1 w-full min-h-0 bg-[#141019] overflow-hidden">
        {!isLoaded && (
          <div className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-3 bg-[#141019] text-center px-6">
            <img
              src={GAMURA_BOTTLE_SHOOTER_LOGO_URL}
              alt="GAMURA Bottle Shooter"
              className="w-16 h-16 rounded-[22%] object-cover shadow-[0_12px_32px_rgba(0,0,0,0.45)] ring-1 ring-white/15"
            />
            <div className="text-sm font-semibold tracking-tight text-white">
              Loading GAMURA Bottle Shooter…
            </div>
            <div className="w-28 h-1 rounded-full bg-white/10 overflow-hidden">
              <div className="w-1/2 h-full rounded-full bg-[#30d158] animate-pulse" />
            </div>
          </div>
        )}

        <iframe
          ref={iframeRef}
          key={iframeKey}
          src={GAME_SRC}
          title="GAMURA Bottle Shooter (GBS)"
          onLoad={handleLoad}
          allow="autoplay; fullscreen; gamepad; vibration"
          className="block w-full h-full border-0 bg-[#141019]"
        />
      </main>
    </div>
  );
}
