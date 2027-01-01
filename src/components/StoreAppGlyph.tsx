import React, { useState } from "react";
import {
  Globe,
  Code2,
  FileText,
  Music,
  Calculator,
  Palette,
  Sparkles,
  TrendingUp,
  StickyNote,
  User,
  Camera,
  Hash,
  FolderOpen,
  ShoppingBag,
  Link2,
  FileCheck2,
  Presentation,
  LayoutTemplate,
  HeartPulse,
  ShieldCheck,
  Leaf,
  CreditCard,
  Wallet,
  Paintbrush,
  Gift,
} from "lucide-react";
import type { StoreAppItem } from "../utils/gamuraStoreApps";

export default function StoreAppGlyph({
  app,
  sizeClass = "w-14 h-14",
  iconPx = 28,
}: {
  app: StoreAppItem;
  sizeClass?: string;
  iconPx?: number;
}) {
  // stage 0 -> primary logoUrl, stage 1 -> logoFallbackUrl, stage 2 -> vector glyph fallback
  const [imgStage, setImgStage] = useState(0);

  const activeImgSrc =
    imgStage === 0
      ? app.logoUrl
      : imgStage === 1
        ? app.logoFallbackUrl
        : undefined;

  if (activeImgSrc) {
    const isCover = app.logoFit === "cover";
    return (
      <div
        style={app.logoBg ? { backgroundColor: app.logoBg } : undefined}
        className={`${sizeClass} rounded-[22%] ${app.logoBg ? "" : "bg-white"} border border-black/[0.08] ${isCover ? "p-0" : "p-1"} flex items-center justify-center shadow-[0_4px_14px_rgba(0,0,0,0.08)] shrink-0 select-none overflow-hidden`}
      >
        <img
          src={activeImgSrc}
          alt={app.name}
          referrerPolicy="no-referrer"
          loading="lazy"
          onError={() => {
            if (imgStage === 0 && app.logoFallbackUrl) {
              setImgStage(1);
            } else {
              setImgStage(2);
            }
          }}
          className={`w-full h-full ${isCover ? "object-cover scale-[1.06]" : "object-contain rounded-[16%]"}`}
        />
      </div>
    );
  }

  const renderMark = () => {
    switch (app.iconKind) {
      case "g-outline":
        return (
          <div className="w-[62%] h-[62%] rounded-full border-[3px] border-white flex items-center justify-center shadow-xs">
            <span className="font-bold text-white leading-none text-[1.15em]">
              G
            </span>
          </div>
        );
      case "orbit":
        return (
          <svg
            width={iconPx}
            height={iconPx}
            viewBox="0 0 36 36"
            fill="none"
            className="text-white"
          >
            <ellipse
              cx="18"
              cy="18"
              rx="13"
              ry="6"
              transform="rotate(-24 18 18)"
              stroke="currentColor"
              strokeWidth="2.8"
            />
            <circle cx="21" cy="16" r="3" fill="currentColor" />
          </svg>
        );
      case "code":
        return <Code2 size={iconPx} strokeWidth={2.5} className="text-white" />;
      case "globe":
        return <Globe size={iconPx} strokeWidth={2.1} className="text-white" />;
      case "pdf":
        return (
          <FileText size={iconPx} strokeWidth={2.1} className="text-white" />
        );
      case "music":
        return <Music size={iconPx} strokeWidth={2.2} className="text-white" />;
      case "calc":
        return (
          <Calculator size={iconPx} strokeWidth={2.1} className="text-white" />
        );
      case "art":
        return (
          <Palette size={iconPx} strokeWidth={2.1} className="text-white" />
        );
      case "sparkles":
        return (
          <Sparkles size={iconPx} strokeWidth={2.1} className="text-white" />
        );
      case "chart":
        return (
          <TrendingUp size={iconPx} strokeWidth={2.2} className="text-white" />
        );
      case "notes":
        return (
          <StickyNote size={iconPx} strokeWidth={2.1} className="text-white" />
        );
      case "user":
        return <User size={iconPx} strokeWidth={2.2} className="text-white" />;
      case "camera":
        return <Camera size={iconPx} strokeWidth={2.2} className="text-white" />;
      case "numbers":
        return <Hash size={iconPx} strokeWidth={2.4} className="text-white" />;
      case "gfiles":
        return (
          <FolderOpen size={iconPx} strokeWidth={2.1} className="text-white" />
        );
      case "buysell":
        return (
          <ShoppingBag size={iconPx} strokeWidth={2.1} className="text-white" />
        );
      case "links":
        return (
          <Link2 size={iconPx} strokeWidth={2.3} className="text-white" />
        );
      case "resume":
        return (
          <FileCheck2 size={iconPx} strokeWidth={2.1} className="text-white" />
        );
      case "pb1":
        return (
          <div className="flex flex-col items-center justify-center leading-none text-white select-none">
            <span className="font-extrabold tracking-tighter text-[0.95em]">
              PB<sup className="text-[0.6em] font-bold ml-0.5">1</sup>
            </span>
          </div>
        );
      case "pb2":
        return (
          <div className="flex flex-col items-center justify-center leading-none text-white select-none">
            <span className="font-extrabold tracking-tighter text-[0.95em]">
              PB<sup className="text-[0.6em] font-bold ml-0.5">2</sup>
            </span>
          </div>
        );
      case "pptcred":
        return (
          <Presentation
            size={iconPx}
            strokeWidth={2.1}
            className="text-white"
          />
        );
      case "covergened":
        return (
          <LayoutTemplate
            size={iconPx}
            strokeWidth={2.1}
            className="text-white"
          />
        );
      case "lifeline":
        return (
          <HeartPulse
            size={iconPx}
            strokeWidth={2.2}
            className="text-white"
          />
        );
      case "gshield":
        return (
          <ShieldCheck
            size={iconPx}
            strokeWidth={2.2}
            className="text-white"
          />
        );
      case "gfresh":
        return (
          <Leaf
            size={iconPx}
            strokeWidth={2.2}
            className="text-white"
          />
        );
      case "gcard":
        return (
          <CreditCard
            size={iconPx}
            strokeWidth={2.1}
            className="text-white"
          />
        );
      case "gwallet":
        return (
          <Wallet
            size={iconPx}
            strokeWidth={2.1}
            className="text-white"
          />
        );
      case "gb":
        return (
          <div className="w-[74%] h-[74%] rounded-[24%] bg-[#F5F4EE] flex items-center justify-center shadow-xs">
            <svg
              width={Math.round(iconPx * 0.86)}
              height={Math.round(iconPx * 0.86)}
              viewBox="0 0 26 26"
              fill="none"
              strokeWidth="4"
              strokeLinecap="round"
            >
              <path d="M13 3A10 10 0 0 0 3 13" stroke="#D93025" />
              <path d="M3 13A10 10 0 0 0 13 23" stroke="#1E8E3E" />
              <path d="M13 23A10 10 0 0 0 23 13H14" stroke="#F2B600" />
              <path d="M13 3A10 10 0 0 1 22 8" stroke="#1A5FB4" />
            </svg>
          </div>
        );
      case "redesign":
        return (
          <Paintbrush
            size={iconPx}
            strokeWidth={2.2}
            className="text-white"
          />
        );
      case "greetings":
        return (
          <Gift
            size={iconPx}
            strokeWidth={2.1}
            className="text-white"
          />
        );
      case "operator":
        return (
          <svg
            width={iconPx}
            height={iconPx}
            viewBox="0 0 36 36"
            fill="none"
            className="text-white"
          >
            <rect
              x="10.5"
              y="4.5"
              width="15"
              height="27"
              rx="5"
              stroke="currentColor"
              strokeWidth="2.4"
            />
            <circle cx="18" cy="12" r="3.2" fill="currentColor" />
            <circle cx="15" cy="20" r="1.4" fill="currentColor" />
            <circle cx="21" cy="20" r="1.4" fill="currentColor" />
            <circle cx="15" cy="25" r="1.4" fill="currentColor" />
            <circle cx="21" cy="25" r="1.4" fill="currentColor" />
          </svg>
        );
      case "virus":
        return (
          <ShieldCheck
            size={iconPx}
            strokeWidth={2.2}
            className="text-white"
          />
        );
      case "keyboard":
        return (
          <svg
            width={iconPx}
            height={iconPx}
            viewBox="0 0 36 36"
            fill="none"
            className="text-white"
          >
            <rect
              x="4.5"
              y="8.5"
              width="27"
              height="19"
              rx="4.5"
              stroke="currentColor"
              strokeWidth="2.4"
            />
            <rect x="8.5" y="13" width="3" height="3" rx="0.8" fill="currentColor" />
            <rect x="13.5" y="13" width="3" height="3" rx="0.8" fill="currentColor" />
            <rect x="18.5" y="13" width="3" height="3" rx="0.8" fill="currentColor" />
            <rect x="23.5" y="13" width="4" height="3" rx="0.8" fill="currentColor" />
            <rect x="8.5" y="18" width="4" height="2.8" rx="0.8" fill="currentColor" />
            <rect x="14" y="18" width="8.5" height="2.8" rx="0.8" fill="currentColor" />
            <rect x="24" y="18" width="3.5" height="2.8" rx="0.8" fill="currentColor" />
            <rect x="11.5" y="22.5" width="13" height="2.4" rx="1.2" fill="currentColor" />
          </svg>
        );
      case "gchat":
        return (
          <svg
            width={iconPx}
            height={iconPx}
            viewBox="0 0 36 36"
            fill="none"
            className="text-white"
          >
            <path
              d="M18 6C11.4 6 6 10.9 6 17c0 2.7 1.1 5.2 2.9 7.1L7.3 29.5l5.9-1.9c1.5.5 3.1.8 4.8.8 6.6 0 12-4.9 12-11.4C30 10.9 24.6 6 18 6Z"
              fill="currentColor"
            />
            <path
              d="M21.8 14.3a5 5 0 1 0 1.4 3.5h-4.4"
              stroke="#EA580C"
              strokeWidth="2.6"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <path d="M29.5 6.5l1 2.2 2.2 1-2.2 1-1 2.2-1-2.2-2.2-1 2.2-1 1-2.2Z" fill="currentColor" />
          </svg>
        );
      case "messenger":
        return (
          <svg
            width={iconPx}
            height={iconPx}
            viewBox="0 0 76 76"
            fill="none"
            className="text-white"
          >
            <path
              d="M38 15c-12.7 0-23 8.8-23 19.7 0 6.1 3.3 11.6 8.4 15.2L21.5 60l10.6-5.7c1.9.4 3.9.7 5.9.7 12.7 0 23-8.8 23-19.7S50.7 15 38 15z"
              fill="currentColor"
            />
            <rect x="30" y="31" width="16" height="12.5" rx="3.2" fill="#c4151f" />
            <path
              d="M33 31v-3.5a5 5 0 0 1 10 0V31"
              stroke="#c4151f"
              strokeWidth="2.8"
              strokeLinecap="round"
            />
          </svg>
        );
      case "clip":
        return (
          <svg
            width={iconPx}
            height={iconPx}
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.4"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="text-white"
          >
            <rect x="8" y="3" width="12" height="14" rx="3" />
            <path d="M16 21H7a3 3 0 0 1-3-3V8" />
          </svg>
        );
      case "gainosor":
        return (
          <svg
            width={iconPx}
            height={iconPx}
            viewBox="0 0 36 36"
            fill="none"
            className="text-white"
          >
            <path
              d="M9 26L14 10L20 17L27 9L25 26H9Z"
              stroke="currentColor"
              strokeWidth="2.5"
              strokeLinejoin="round"
            />
            <circle cx="21" cy="13" r="1.8" fill="currentColor" />
          </svg>
        );
      case "gigor":
        return (
          <svg
            width={iconPx}
            height={iconPx}
            viewBox="0 0 36 36"
            fill="none"
            className="text-white"
          >
            <path
              d="M20 6L10 20H18L16 30L26 16H18L20 6Z"
              stroke="currentColor"
              strokeWidth="2.5"
              strokeLinejoin="round"
            />
          </svg>
        );
      case "sense":
        return (
          <svg
            width={iconPx}
            height={iconPx}
            viewBox="0 0 36 36"
            fill="none"
            className="text-white"
          >
            <circle
              cx="18"
              cy="18"
              r="12"
              stroke="currentColor"
              strokeOpacity="0.45"
              strokeWidth="1.6"
            />
            <circle
              cx="18"
              cy="18"
              r="8"
              stroke="currentColor"
              strokeOpacity="0.72"
              strokeWidth="1.8"
            />
            <circle
              cx="18"
              cy="18"
              r="4.2"
              stroke="currentColor"
              strokeWidth="2"
            />
            <circle cx="18" cy="18" r="1.8" fill="currentColor" />
            <circle cx="26.5" cy="9.5" r="2.6" fill="#ff375f" />
          </svg>
        );
      case "loom":
        return (
          <svg
            width={iconPx}
            height={iconPx}
            viewBox="0 0 36 36"
            fill="none"
          >
            <path
              d="M6.5 11.5C12.5 11.5 13 24.5 18 24.5C23 24.5 23.5 11.5 29.5 11.5"
              stroke="#C4B5FD"
              strokeWidth="3.2"
              strokeLinecap="round"
            />
            <path
              d="M6.5 24.5C12.5 24.5 13 11.5 18 11.5C23 11.5 23.5 24.5 29.5 24.5"
              stroke="#5EEAD4"
              strokeWidth="2.9"
              strokeLinecap="round"
            />
            <circle cx="18" cy="18" r="2.2" fill="#FFFFFF" />
          </svg>
        );
      case "carom":
        return (
          <svg
            width={iconPx}
            height={iconPx}
            viewBox="0 0 36 36"
            fill="none"
          >
            <rect
              x="5"
              y="5"
              width="26"
              height="26"
              rx="6"
              stroke="currentColor"
              strokeWidth="2.4"
            />
            <circle cx="9.5" cy="9.5" r="2.2" fill="currentColor" />
            <circle cx="26.5" cy="9.5" r="2.2" fill="currentColor" />
            <circle cx="9.5" cy="26.5" r="2.2" fill="currentColor" />
            <circle cx="26.5" cy="26.5" r="2.2" fill="currentColor" />
            <circle cx="18" cy="18" r="5" stroke="currentColor" strokeWidth="1.8" />
            <circle cx="18" cy="18" r="2.2" fill="#EF4444" />
          </svg>
        );
      case "chess":
        return (
          <svg
            width={iconPx}
            height={iconPx}
            viewBox="0 0 36 36"
            fill="none"
            className="text-white"
          >
            <path
              d="M16.8 5h2.4v3.4h3v2.4h-3v3.8h-2.4v-3.8h-3V8.4h3V5Z"
              fill="currentColor"
            />
            <path
              d="M11.5 26.5C5.2 19.6 8.4 13.8 13.4 14.4c2.1.2 3.7 2.2 4.6 4.2.9-2 2.5-4 4.6-4.2 5-.6 8.2 5.2 1.9 12.1H11.5Z"
              stroke="currentColor"
              strokeWidth="2.2"
              strokeLinejoin="round"
            />
            <rect x="9" y="27.5" width="18" height="3.8" rx="1.6" fill="currentColor" />
          </svg>
        );
      case "bottle":
        return (
          <svg
            width={iconPx}
            height={iconPx}
            viewBox="0 0 36 36"
            fill="none"
          >
            <circle cx="18" cy="19" r="10.5" stroke="#FBBF24" strokeWidth="2.2" />
            <path
              d="M15.6 7h4.8v4.2l2.8 4.1V27a2 2 0 0 1-2 2h-6.4a2 2 0 0 1-2-2V15.3l2.8-4.1V7Z"
              fill="#34D399"
            />
            <rect x="13" y="18.5" width="10" height="4.8" rx="0.8" fill="#FFFFFF" />
            <line x1="18" y1="29.5" x2="18" y2="32.5" stroke="#F59E0B" strokeWidth="2.2" strokeLinecap="round" />
            <line x1="4.5" y1="19" x2="8" y2="19" stroke="#F59E0B" strokeWidth="2.2" strokeLinecap="round" />
            <line x1="28" y1="19" x2="31.5" y2="19" stroke="#F59E0B" strokeWidth="2.2" strokeLinecap="round" />
          </svg>
        );
      case "axiom":
        return (
          <svg width={iconPx} height={iconPx} viewBox="0 0 64 64" fill="none">
            <path d="M32 10L12 50H24L32 33V10Z" fill="#FFB340" />
            <path d="M32 10L52 50H40L32 33V10Z" fill="#C75D00" />
            <circle cx="32" cy="42.5" r="3.6" fill="#FFE89E" />
          </svg>
        );
      case "aegamura":
        return (
          <svg width={iconPx} height={iconPx} viewBox="0 0 64 64" fill="none">
            <path d="M12 46L28.5 14H35.5L26 34.5H34.5L31.5 41H23L20.5 46H12Z" fill="#60A5FA" />
            <path d="M35.5 14L52 46H43.5L38.2 35.5H45.2L41.8 29H35L31.2 21.5L35.5 14Z" fill="#10B981" />
            <circle cx="32" cy="44" r="3" fill="#FFFFFF" />
          </svg>
        );
      case "aegalaxy":
        return (
          <svg width={iconPx} height={iconPx} viewBox="0 0 64 64" fill="none">
            <ellipse cx="32" cy="30" rx="22" ry="7.5" transform="rotate(-18 32 30)" stroke="#FFFFFF" strokeOpacity="0.7" strokeWidth="2.4" />
            <path d="M21 44L32 16L43 44M25.5 34.5H38.5" stroke="#FFFFFF" strokeWidth="4.2" strokeLinecap="round" strokeLinejoin="round" />
            <circle cx="50" cy="19" r="2.6" fill="#FFFFFF" />
          </svg>
        );
      case "calendar":
        return (
          <svg width={iconPx} height={iconPx} viewBox="0 0 64 64" fill="none">
            <rect x="10" y="13" width="44" height="41" rx="9" fill="#FFFFFF" />
            <path d="M10 22C10 17.0294 14.0294 13 19 13H45C49.9706 13 54 17.0294 54 22V25H10V22Z" fill="#FF3B30" />
            <rect x="20" y="9" width="5" height="9" rx="2.5" fill="#1D1D1F" fillOpacity="0.22" />
            <rect x="39" y="9" width="5" height="9" rx="2.5" fill="#1D1D1F" fillOpacity="0.22" />
            <circle cx="23" cy="36" r="3" fill="#007AFF" />
            <circle cx="32" cy="36" r="3" fill="#FF9500" />
            <circle cx="41" cy="36" r="3" fill="#34C759" />
            <circle cx="23" cy="45" r="3" fill="#1D1D1F" fillOpacity="0.18" />
            <circle cx="32" cy="45" r="3" fill="#1D1D1F" fillOpacity="0.18" />
            <circle cx="41" cy="45" r="3" fill="#1D1D1F" fillOpacity="0.18" />
          </svg>
        );
      default:
        return (
          <span className="font-bold text-white leading-none">
            {app.name.trim().charAt(0).toUpperCase() || "G"}
          </span>
        );
    }
  };

  return (
    <div
      style={{
        background: `linear-gradient(155deg, ${app.c1}, ${app.c2})`,
      }}
      className={`${sizeClass} rounded-[22%] flex items-center justify-center text-white shadow-[0_4px_14px_rgba(0,0,0,0.12)] shrink-0 select-none`}
    >
      {renderMark()}
    </div>
  );
}
