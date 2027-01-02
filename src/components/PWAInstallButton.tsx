import React, { useState } from "react";
import { Download, Share, X } from "lucide-react";
import { usePWAInstall } from "../hooks/usePWAInstall";

interface PWAInstallButtonProps {
  className?: string;
  label?: string;
  compact?: boolean;
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({
  className = "",
  label = "Install App",
  compact = false,
}) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) return null;

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={() => void install()}
        className={
          className ||
          `inline-flex items-center gap-1.5 rounded-full bg-[#007AFF] hover:bg-[#0066D6] active:scale-[0.97] text-white font-semibold transition cursor-pointer whitespace-nowrap shrink-0 ${
            compact ? "min-h-[38px] px-3 py-1.5 text-xs" : "h-10 px-4 text-sm"
          }`
        }
      >
        <Download size={compact ? 13 : 15} strokeWidth={2.2} />
        <span>{label}</span>
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          className={
            className ||
            `inline-flex items-center gap-1.5 rounded-full bg-[#F5F5F7] hover:bg-zinc-200/80 border border-zinc-200/80 text-[#1D1D1F] font-semibold transition cursor-pointer whitespace-nowrap shrink-0 ${
              compact ? "min-h-[38px] px-3 py-1.5 text-xs" : "h-10 px-4 text-sm"
            }`
          }
        >
          <Share size={compact ? 13 : 15} strokeWidth={2.2} />
          <span>{compact ? "Install" : "Install on iOS"}</span>
        </button>

        {showIOSGuide && (
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Install GAMURA on iPhone or iPad"
            className="fixed inset-0 z-[100] flex items-center justify-center bg-black/45 backdrop-blur-sm p-4"
            onClick={() => setShowIOSGuide(false)}
          >
            <div
              className="w-full max-w-sm rounded-3xl bg-white p-6 shadow-2xl border border-black/[0.06] text-left space-y-4"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h3 className="text-lg font-bold tracking-tight text-[#1D1D1F]">
                    Install GAMURA
                  </h3>
                  <p className="text-xs text-[#6E6E73] mt-0.5">
                    Add to your iPhone or iPad Home Screen
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setShowIOSGuide(false)}
                  aria-label="Close install instructions"
                  className="w-8 h-8 rounded-full bg-[#F5F5F7] hover:bg-zinc-200/80 flex items-center justify-center text-[#1D1D1F] cursor-pointer"
                >
                  <X size={15} />
                </button>
              </div>
              <ol className="space-y-2.5 text-sm text-[#1D1D1F]">
                <li className="flex items-start gap-2.5">
                  <span className="w-5 h-5 rounded-full bg-[#007AFF]/10 text-[#007AFF] text-xs font-bold flex items-center justify-center shrink-0 mt-0.5">
                    1
                  </span>
                  <span>
                    Tap the <strong>Share</strong> button in the Safari toolbar.
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <span className="w-5 h-5 rounded-full bg-[#007AFF]/10 text-[#007AFF] text-xs font-bold flex items-center justify-center shrink-0 mt-0.5">
                    2
                  </span>
                  <span>
                    Scroll down and tap <strong>Add to Home Screen</strong>.
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <span className="w-5 h-5 rounded-full bg-[#007AFF]/10 text-[#007AFF] text-xs font-bold flex items-center justify-center shrink-0 mt-0.5">
                    3
                  </span>
                  <span>
                    Tap <strong>Add</strong> to launch GAMURA full-screen.
                  </span>
                </li>
              </ol>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="w-full h-11 rounded-full bg-[#007AFF] hover:bg-[#0066D6] text-white text-sm font-semibold transition cursor-pointer"
              >
                Got it
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
};
