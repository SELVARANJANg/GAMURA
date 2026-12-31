import React, { useCallback, useEffect, useRef, useState } from "react";
import { ArrowLeft, Maximize2, Minimize2, RotateCw } from "lucide-react";
import { AXIOM_PRO_LOGO_URL } from "../utils/gamuraStoreApps";

interface AxiomProPageProps {
  onBackHome: () => void;
  onBackStore: () => void;
}

const APP_SRC = "/assets/aistudio/axiom-pro-gamura-final_242bbd04.html";

export default function AxiomProPage({
  onBackHome,
  onBackStore,
}: AxiomProPageProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const iframeRef = useRef<HTMLIFrameElement | null>(null);
  const [iframeKey, setIframeKey] = useState(1);
  const [isLoaded, setIsLoaded] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);

  useEffect(() => {
    const prevTitle = document.title;
    document.title = "Axiom Pro by GAMURA";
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
      className="fixed inset-0 z-40 flex flex-col w-full h-[100dvh] bg-[#070709] text-white overflow-hidden select-none"
    >
      {/* Sleek brushed titanium & amber top bar matching Axiom Pro */}
      <header className="h-11 shrink-0 px-2.5 sm:px-4 bg-[#0b0b0e]/95 backdrop-blur-xl border-b border-white/[0.08] flex items-center justify-between gap-2 z-20">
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
              src={AXIOM_PRO_LOGO_URL}
              alt="Axiom Pro by GAMURA"
              className="w-6 h-6 rounded-[6px] object-contain shrink-0 ring-1 ring-[#ffb340]/30"
            />
            <span className="text-[13px] font-semibold tracking-tight text-white/95 truncate group-hover:text-white transition-colors">
              Axiom Pro
            </span>
            <span className="hidden sm:inline text-[11px] font-semibold tracking-wide text-[#ffd073]/75 shrink-0">
              by GAMURA
            </span>
          </button>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={handleReload}
            aria-label="Reload Axiom Pro"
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

      {/* Full Axiom Pro workspace */}
      <main className="relative flex-1 w-full min-h-0 bg-[#070709] overflow-hidden">
        {!isLoaded && (
          <div className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-3 bg-[#070709] text-center px-6">
            <img
              src={AXIOM_PRO_LOGO_URL}
              alt="Axiom Pro by GAMURA"
              className="w-16 h-16 rounded-[22%] object-contain shadow-[0_12px_32px_rgba(255,159,10,0.22)] ring-1 ring-[#ffb340]/30"
            />
            <div className="text-sm font-semibold tracking-tight text-white">
              Loading Axiom Pro…
            </div>
            <div className="w-28 h-1 rounded-full bg-white/10 overflow-hidden">
              <div className="w-1/2 h-full rounded-full bg-[#ff9f0a] animate-pulse" />
            </div>
          </div>
        )}

        <iframe
          ref={iframeRef}
          key={iframeKey}
          src={APP_SRC}
          title="Axiom Pro by GAMURA"
          onLoad={handleLoad}
          allow="clipboard-write; fullscreen"
          className="block w-full h-full border-0 bg-[#070709]"
        />
      </main>
    </div>
  );
}
