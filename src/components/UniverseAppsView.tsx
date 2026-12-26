import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  ArrowUpRight,
  Cloud,
  Info,
  LayoutGrid,
  RefreshCw,
  Search,
  Sparkles,
  Star,
  Trash2,
  X,
} from "lucide-react";
import { onAuthStateChanged, type User as FirebaseUser } from "firebase/auth";
import { doc, getDoc } from "firebase/firestore";
import { auth, db } from "../firebase";
import StoreAppGlyph from "./StoreAppGlyph";
import {
  APP_RATINGS_EVENT,
  APP_RATINGS_KEY,
  CUSTOM_STORE_APPS_KEY,
  MOBILE_APPS_KEY,
  StoreAppItem,
  UNIVERSE_APPS_EVENT,
  UNIVERSE_APPS_KEY,
  UNIVERSE_CATEGORIES,
  type UniverseAppCategory,
  type UniverseInstallMetaEntry,
  formatInstalledDate,
  getAppVersion,
  getUniverseCategory,
  getUniverseInstallMeta,
  getUniverseInstalledApps,
  rateStoreApp,
  readStoreJson,
  removeAppFromUniverse,
  setUniverseAppCategoryOverride,
  writeStoreJson,
} from "../utils/gamuraStoreApps";
import {
  type StoreReviewDoc,
  computeCombinedAppRatingStats,
  saveAppReviewToCloud,
  subscribeStoreReviews,
  subscribeUserInstalledApps,
  syncInstalledAppsToCloud,
} from "../utils/gamuraCloudSync";

interface UniverseAppsViewProps {
  showToast: (
    ic: string,
    title: string,
    content: string,
    type?: "success" | "error" | "info" | "warning",
  ) => void;
  accentColor?: string;
}

type CategoryFilter = "All" | UniverseAppCategory;
type SortField = "date" | "name" | "category" | "rating";
type SortDirection = "asc" | "desc";

interface UniverseAppsPrefs {
  sortField: SortField;
  sortDirection: SortDirection;
}

const PREFS_KEY = "gamura_universe_apps_prefs_v1";

const DEFAULT_DIRECTIONS: Record<SortField, SortDirection> = {
  date: "desc",
  name: "asc",
  category: "asc",
  rating: "desc",
};

function getDirectionLabel(field: SortField, dir: SortDirection): string {
  if (field === "date") return dir === "desc" ? "Newest" : "Oldest";
  if (field === "rating") return dir === "desc" ? "Highest" : "Lowest";
  return dir === "asc" ? "A to Z" : "Z to A";
}

function SkeletonAppCard() {
  return (
    <div
      aria-hidden="true"
      className="bg-white border border-zinc-200/80 rounded-[22px] p-4 flex flex-col gap-3 shadow-xs animate-pulse"
    >
      <div className="flex items-center gap-3.5">
        <div className="w-12 h-12 rounded-[13px] bg-zinc-200/80 shrink-0" />
        <div className="flex-1 min-w-0 space-y-2">
          <div className="h-3.5 w-32 rounded-md bg-zinc-200/85" />
          <div className="h-3 w-44 max-w-full rounded-md bg-zinc-100" />
          <div className="h-2.5 w-36 max-w-full rounded-md bg-zinc-100" />
        </div>
        <div className="flex items-center gap-1.5 shrink-0">
          <div className="w-8 h-8 rounded-full bg-zinc-100" />
          <div className="w-14 h-7 rounded-full bg-zinc-200/80" />
          <div className="w-8 h-8 rounded-full bg-zinc-100" />
        </div>
      </div>

      <div className="pt-2.5 border-t border-zinc-100 flex items-center justify-between gap-2">
        <div className="flex items-center gap-1">
          {[0, 1, 2, 3, 4].map((idx) => (
            <div key={idx} className="w-3.5 h-3.5 rounded-sm bg-zinc-200/75" />
          ))}
        </div>
        <div className="h-3 w-20 rounded-md bg-zinc-100" />
      </div>
    </div>
  );
}

export default function UniverseAppsView({
  showToast,
  accentColor = "#0071E3",
}: UniverseAppsViewProps) {
  const savedPrefs = useMemo(
    () =>
      readStoreJson<UniverseAppsPrefs>(PREFS_KEY, {
        sortField: "date",
        sortDirection: "desc",
      }),
    [],
  );

  const [apps, setApps] = useState<StoreAppItem[]>(() =>
    getUniverseInstalledApps(),
  );
  const [installMeta, setInstallMeta] = useState<
    Record<string, UniverseInstallMetaEntry>
  >(() => getUniverseInstallMeta());
  const [localRatingsMap, setLocalRatingsMap] = useState<
    Record<string, number>
  >(() => readStoreJson<Record<string, number>>(APP_RATINGS_KEY, {}));
  const [storeReviews, setStoreReviews] = useState<StoreReviewDoc[]>([]);
  const [authUser, setAuthUser] = useState<FirebaseUser | null>(
    () => auth.currentUser,
  );
  const [gamuraHandle, setGamuraHandle] = useState<string>("");

  const [selectedCategory, setSelectedCategory] =
    useState<CategoryFilter>("All");
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [sortField, setSortField] = useState<SortField>(
    savedPrefs.sortField || "date",
  );
  const [sortDirection, setSortDirection] = useState<SortDirection>(
    savedPrefs.sortDirection || "desc",
  );

  const [isInitialLoading, setIsInitialLoading] = useState<boolean>(true);
  const [isSyncing, setIsSyncing] = useState<boolean>(false);
  const [hoveredAppId, setHoveredAppId] = useState<string | null>(null);
  const [pinnedTooltipId, setPinnedTooltipId] = useState<string | null>(null);

  const mountTimeRef = useRef<number>(Date.now());
  const settleTimerRef = useRef<number | null>(null);

  const finishInitialLoading = useCallback(() => {
    const elapsed = Date.now() - mountTimeRef.current;
    const remaining = Math.max(0, 240 - elapsed);
    if (settleTimerRef.current) window.clearTimeout(settleTimerRef.current);
    settleTimerRef.current = window.setTimeout(() => {
      setIsInitialLoading(false);
    }, remaining);
  }, []);

  // Persist sort preferences
  useEffect(() => {
    writeStoreJson(PREFS_KEY, { sortField, sortDirection });
  }, [sortField, sortDirection]);

  // Safety cap so initial skeleton never hangs
  useEffect(() => {
    const safety = window.setTimeout(() => {
      setIsInitialLoading(false);
    }, 1200);
    return () => {
      window.clearTimeout(safety);
      if (settleTimerRef.current) window.clearTimeout(settleTimerRef.current);
    };
  }, []);

  useEffect(() => {
    const unsubAuth = onAuthStateChanged(auth, async (user) => {
      setAuthUser(user);
      if (user) {
        try {
          const userSnap = await getDoc(doc(db, "users", user.uid));
          if (userSnap.exists()) {
            const d = userSnap.data();
            const handle =
              (typeof d.username === "string" && d.username) ||
              (typeof d.nickname === "string" && d.nickname) ||
              user.displayName ||
              user.email ||
              "Gamura Member";
            setGamuraHandle(handle);
          } else {
            setGamuraHandle(user.displayName || user.email || "Gamura Member");
          }
        } catch {
          setGamuraHandle(user.displayName || user.email || "Gamura Member");
        }
      } else {
        setGamuraHandle("");
        finishInitialLoading();
      }
    });
    return () => unsubAuth();
  }, [finishInitialLoading]);

  useEffect(() => {
    if (!authUser) return;
    const unsubCloud = subscribeUserInstalledApps(
      authUser.uid,
      gamuraHandle || authUser.displayName || authUser.email,
      () => {
        setApps(getUniverseInstalledApps());
        setInstallMeta(getUniverseInstallMeta());
        finishInitialLoading();
      },
    );
    return () => unsubCloud();
  }, [authUser, gamuraHandle, finishInitialLoading]);

  useEffect(() => {
    const unsubReviews = subscribeStoreReviews((reviews) => {
      setStoreReviews(reviews);
    });
    return () => unsubReviews();
  }, []);

  useEffect(() => {
    const syncApps = () => {
      setApps(getUniverseInstalledApps());
      setInstallMeta(getUniverseInstallMeta());
    };
    const syncRatings = () => {
      setLocalRatingsMap(
        readStoreJson<Record<string, number>>(APP_RATINGS_KEY, {}),
      );
    };

    const handleStorage = (e: StorageEvent) => {
      if (
        e.key === null ||
        e.key === UNIVERSE_APPS_KEY ||
        e.key === "gamura_universe_install_meta_v1"
      ) {
        syncApps();
      }
      if (e.key === null || e.key === APP_RATINGS_KEY) {
        syncRatings();
      }
    };

    window.addEventListener("storage", handleStorage);
    window.addEventListener(UNIVERSE_APPS_EVENT, syncApps);
    window.addEventListener(APP_RATINGS_EVENT, syncRatings);
    return () => {
      window.removeEventListener("storage", handleStorage);
      window.removeEventListener(UNIVERSE_APPS_EVENT, syncApps);
      window.removeEventListener(APP_RATINGS_EVENT, syncRatings);
    };
  }, []);

  const appCategoriesById = useMemo(() => {
    const map = new Map<string, UniverseAppCategory>();
    apps.forEach((app) => {
      map.set(app.id, getUniverseCategory(app, installMeta));
    });
    return map;
  }, [apps, installMeta]);

  const categoryCounts = useMemo(() => {
    const counts: Record<CategoryFilter, number> = {
      All: apps.length,
      Tools: 0,
      Productivity: 0,
      Games: 0,
      Social: 0,
      Creative: 0,
      Lifestyle: 0,
    };
    apps.forEach((app) => {
      const cat = appCategoriesById.get(app.id) || "Tools";
      counts[cat] += 1;
    });
    return counts;
  }, [apps, appCategoriesById]);

  const statsByAppId = useMemo(() => {
    const map = new Map<
      string,
      ReturnType<typeof computeCombinedAppRatingStats>
    >();
    apps.forEach((app) => {
      map.set(
        app.id,
        computeCombinedAppRatingStats(
          app,
          storeReviews,
          authUser?.uid,
          localRatingsMap[app.id] || 0,
        ),
      );
    });
    return map;
  }, [apps, storeReviews, authUser, localRatingsMap]);

  const displayedApps = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const filtered = apps.filter((app) => {
      const uCat = appCategoriesById.get(app.id) || "Tools";
      if (selectedCategory !== "All" && uCat !== selectedCategory) {
        return false;
      }
      if (!q) return true;
      return (
        app.name.toLowerCase().includes(q) ||
        app.tag.toLowerCase().includes(q) ||
        app.cat.toLowerCase().includes(q) ||
        uCat.toLowerCase().includes(q)
      );
    });

    const factor = sortDirection === "asc" ? 1 : -1;
    return [...filtered].sort((a, b) => {
      if (sortField === "name") {
        return a.name.localeCompare(b.name, undefined, { sensitivity: "base" }) * factor;
      }
      if (sortField === "category") {
        const catA = appCategoriesById.get(a.id) || "Tools";
        const catB = appCategoriesById.get(b.id) || "Tools";
        const catCmp = catA.localeCompare(catB) * factor;
        if (catCmp !== 0) return catCmp;
        return a.name.localeCompare(b.name, undefined, { sensitivity: "base" });
      }
      if (sortField === "rating") {
        const avgA = statsByAppId.get(a.id)?.hasRatings
          ? (statsByAppId.get(a.id)?.average ?? 0)
          : 0;
        const avgB = statsByAppId.get(b.id)?.hasRatings
          ? (statsByAppId.get(b.id)?.average ?? 0)
          : 0;
        const diff = (avgA - avgB) * factor;
        if (diff !== 0) return diff;
        return a.name.localeCompare(b.name, undefined, { sensitivity: "base" });
      }
      // sortField === "date"
      const dateA = installMeta[a.id]?.installedAt ?? a.installedAt ?? 0;
      const dateB = installMeta[b.id]?.installedAt ?? b.installedAt ?? 0;
      const diff = (dateA - dateB) * factor;
      if (diff !== 0) return diff;
      return a.name.localeCompare(b.name, undefined, { sensitivity: "base" });
    });
  }, [
    apps,
    searchQuery,
    selectedCategory,
    sortField,
    sortDirection,
    appCategoriesById,
    statsByAppId,
    installMeta,
  ]);

  const handleSortFieldChange = (nextField: SortField) => {
    setSortField(nextField);
    setSortDirection(DEFAULT_DIRECTIONS[nextField]);
  };

  const handleManualSync = async () => {
    if (isSyncing) return;
    setIsSyncing(true);
    setHoveredAppId(null);
    setPinnedTooltipId(null);
    const start = Date.now();
    try {
      const localApps = getUniverseInstalledApps();
      setApps(localApps);
      setInstallMeta(getUniverseInstallMeta());
      setLocalRatingsMap(
        readStoreJson<Record<string, number>>(APP_RATINGS_KEY, {}),
      );

      if (authUser) {
        await syncInstalledAppsToCloud({
          uid: authUser.uid,
          gamuraHandle: gamuraHandle || authUser.displayName || authUser.email,
          universeAppIds: localApps.map((x) => x.id),
          mobileAppIds: readStoreJson<string[]>(MOBILE_APPS_KEY, []),
          customApps: readStoreJson<StoreAppItem[]>(CUSTOM_STORE_APPS_KEY, []),
        });
      }
      const elapsed = Date.now() - start;
      if (elapsed < 380) {
        await new Promise((r) => window.setTimeout(r, 380 - elapsed));
      }
      showToast(
        "🔄",
        authUser ? "Universe Apps Synced" : "Library Refreshed",
        authUser
          ? "Installed apps, categories, and ratings are up to date with Gamura Cloud."
          : "Installed apps and ratings refreshed from this device.",
        "success",
      );
    } catch {
      showToast(
        "⚠️",
        "Sync Partially Completed",
        "Local library refreshed; cloud sync will retry automatically.",
        "warning",
      );
    } finally {
      setIsSyncing(false);
    }
  };

  const handleUninstall = async (app: StoreAppItem) => {
    const next = removeAppFromUniverse(app.id);
    setApps(next);
    if (hoveredAppId === app.id) setHoveredAppId(null);
    if (pinnedTooltipId === app.id) setPinnedTooltipId(null);
    if (authUser) {
      await syncInstalledAppsToCloud({
        uid: authUser.uid,
        gamuraHandle: gamuraHandle || authUser.displayName || authUser.email,
        universeAppIds: next.map((x) => x.id),
        mobileAppIds: readStoreJson<string[]>(MOBILE_APPS_KEY, []),
        customApps: readStoreJson<StoreAppItem[]>(CUSTOM_STORE_APPS_KEY, []),
      });
    }
    showToast(
      "🗑️",
      `${app.name} Uninstalled`,
      authUser
        ? "Removed from Universe Apps and synced across your Gamura ID devices."
        : "Removed from your Universe Apps workspace.",
      "info",
    );
  };

  const handleQuickRate = async (app: StoreAppItem, stars: number) => {
    rateStoreApp(app, stars);
    setLocalRatingsMap(
      readStoreJson<Record<string, number>>(APP_RATINGS_KEY, {}),
    );
    if (authUser) {
      const existingReview = statsByAppId.get(app.id)?.userReview;
      await saveAppReviewToCloud({
        appId: app.id,
        userId: authUser.uid,
        authorName:
          gamuraHandle || authUser.displayName || authUser.email || "Gamura Member",
        authorPhoto: authUser.photoURL,
        rating: stars,
        comment: existingReview?.comment || "",
      });
    }
    showToast(
      "⭐",
      `Rated ${app.name} ${stars}/5`,
      authUser
        ? "Your star rating synced live to Gamura Cloud."
        : "Your star rating synced with Gamura Launch Store.",
      "success",
    );
  };

  const handleCategoryReassign = (
    app: StoreAppItem,
    nextCategory: UniverseAppCategory,
  ) => {
    setUniverseAppCategoryOverride(app.id, nextCategory);
    setInstallMeta(getUniverseInstallMeta());
    showToast(
      "🗂️",
      `Moved to ${nextCategory}`,
      `${app.name} is now categorized under ${nextCategory}.`,
      "success",
    );
  };

  const showSkeletons = isInitialLoading || isSyncing;
  const skeletonCount = apps.length > 0 ? Math.min(Math.max(apps.length, 2), 6) : 4;

  return (
    <div className="space-y-4">
      {/* Header & Organization Toolbar */}
      <div className="bg-white border border-zinc-200/80 rounded-[22px] p-4 sm:p-5 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-[#F5F5F7] border border-zinc-200/70 flex items-center justify-center text-zinc-800 shrink-0">
              <LayoutGrid size={18} />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-base font-semibold text-zinc-900 tracking-tight">
                  Universe Apps
                </h2>
                {authUser && (
                  <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700">
                    <Cloud size={12} />
                    <span>Cloud Sync Active</span>
                  </span>
                )}
              </div>
              <p className="text-xs text-zinc-500 mt-0.5 tabular-nums">
                {showSkeletons
                  ? "Syncing installed applications..."
                  : apps.length === 0
                    ? "Empty until you install apps from Gamura Launch Store."
                    : `${displayedApps.length} of ${apps.length} installed ${apps.length === 1 ? "app" : "apps"} · Hover or tap Info for version & category`}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0 flex-wrap">
            <button
              type="button"
              onClick={handleManualSync}
              disabled={showSkeletons}
              aria-label="Sync and refresh Universe Apps"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-[#F5F5F7] hover:bg-zinc-200/80 disabled:opacity-60 text-zinc-800 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <RefreshCw
                size={13}
                className={showSkeletons ? "animate-spin" : ""}
              />
              <span>{isSyncing ? "Syncing" : "Sync"}</span>
            </button>
            <a
              href="/launch"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-full bg-zinc-900 hover:bg-zinc-800 text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0"
            >
              <span>Get Apps in Launch</span>
              <ArrowUpRight size={14} />
            </a>
          </div>
        </div>

        {/* Category Filter Tabs + Search & Sort Controls */}
        {(apps.length > 0 || showSkeletons) && (
          <div className="pt-3.5 border-t border-zinc-100 space-y-3">
            {/* Search & Sort Row */}
            <div className="flex flex-col md:flex-row md:items-center gap-2.5">
              <div className="relative flex-1 min-w-0">
                <Search
                  size={14}
                  className="absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-400 pointer-events-none"
                />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search installed apps by name, category, or tag..."
                  aria-label="Search installed apps"
                  className="w-full h-10 pl-9 pr-9 rounded-xl bg-[#F5F5F7] border border-transparent focus:bg-white focus:border-zinc-300 text-xs text-zinc-900 placeholder:text-zinc-400 outline-none transition-colors"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery("")}
                    aria-label="Clear search"
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 w-6 h-6 rounded-full hover:bg-zinc-200/80 text-zinc-500 flex items-center justify-center cursor-pointer"
                  >
                    <X size={13} />
                  </button>
                )}
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <div className="flex items-center gap-1.5 h-10 px-3 rounded-xl bg-[#F5F5F7] border border-zinc-200/60">
                  <ArrowUpDown size={13} className="text-zinc-500 shrink-0" />
                  <label
                    htmlFor="universe-sort-select"
                    className="text-[11px] font-medium text-zinc-500 whitespace-nowrap"
                  >
                    Sort:
                  </label>
                  <select
                    id="universe-sort-select"
                    value={sortField}
                    onChange={(e) =>
                      handleSortFieldChange(e.target.value as SortField)
                    }
                    className="bg-transparent text-xs font-semibold text-zinc-900 outline-none cursor-pointer pr-1"
                  >
                    <option value="date">Date Installed</option>
                    <option value="name">Name</option>
                    <option value="category">Category</option>
                    <option value="rating">Rating</option>
                  </select>
                </div>

                <button
                  type="button"
                  onClick={() =>
                    setSortDirection((prev) => (prev === "asc" ? "desc" : "asc"))
                  }
                  aria-label={`Toggle sort direction, currently ${getDirectionLabel(sortField, sortDirection)}`}
                  className="h-10 px-3 rounded-xl bg-[#F5F5F7] hover:bg-zinc-200/80 border border-zinc-200/60 text-xs font-semibold text-zinc-800 inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {sortDirection === "asc" ? (
                    <ArrowUp size={13} />
                  ) : (
                    <ArrowDown size={13} />
                  )}
                  <span>{getDirectionLabel(sortField, sortDirection)}</span>
                </button>
              </div>
            </div>

            {/* Category Filter Strip */}
            <div
              role="tablist"
              aria-label="Filter installed apps by category"
              className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5"
            >
              {(["All", ...UNIVERSE_CATEGORIES] as CategoryFilter[]).map(
                (cat) => {
                  const isActive = selectedCategory === cat;
                  const count = categoryCounts[cat];
                  return (
                    <button
                      key={cat}
                      type="button"
                      role="tab"
                      aria-selected={isActive}
                      onClick={() => setSelectedCategory(cat)}
                      style={
                        isActive
                          ? { backgroundColor: accentColor, color: "#ffffff" }
                          : undefined
                      }
                      className={`h-9 px-3.5 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                        isActive
                          ? "shadow-xs"
                          : "bg-[#F5F5F7] hover:bg-zinc-200/80 text-zinc-700"
                      }`}
                    >
                      <span>{cat}</span>
                      <span
                        className={`text-[11px] tabular-nums ${
                          isActive ? "text-white/85" : "text-zinc-400"
                        }`}
                      >
                        {count}
                      </span>
                    </button>
                  );
                },
              )}
            </div>
          </div>
        )}
      </div>

      {/* Main Content Area: Skeletons / Empty / Filtered Empty / Populated Grid */}
      {showSkeletons ? (
        <div
          aria-busy="true"
          aria-label="Loading installed Universe Apps"
          className="grid grid-cols-1 sm:grid-cols-2 gap-3.5"
        >
          {Array.from({ length: skeletonCount }).map((_, idx) => (
            <SkeletonAppCard key={idx} />
          ))}
        </div>
      ) : apps.length === 0 ? (
        <div className="bg-white border border-zinc-200/80 rounded-[26px] px-6 py-14 text-center shadow-xs flex flex-col items-center">
          <div className="w-14 h-14 rounded-2xl bg-[#F5F5F7] border border-zinc-200/80 flex items-center justify-center text-zinc-400 mb-4">
            <Sparkles size={24} />
          </div>
          <h3 className="text-base font-semibold text-zinc-900 tracking-tight">
            No Apps Installed Yet
          </h3>
          <p className="text-xs text-zinc-500 max-w-sm mt-1.5 leading-relaxed">
            Your Apps library is empty. Download any app in Gamura Launch Store
            and select{" "}
            <span className="font-semibold text-zinc-700">In Universe Page</span>{" "}
            to add it here.
          </p>
          <a
            href="/launch"
            target="_blank"
            rel="noopener noreferrer"
            className="mt-5 inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-[#E2F5ED] hover:bg-[#D1EFE3] text-[#059669] text-xs font-bold tracking-tight transition-colors whitespace-nowrap"
          >
            <span>Open Gamura Launch Store</span>
            <ArrowUpRight size={14} />
          </a>
        </div>
      ) : displayedApps.length === 0 ? (
        <div className="bg-white border border-zinc-200/80 rounded-[26px] px-6 py-12 text-center shadow-xs flex flex-col items-center">
          <div className="w-12 h-12 rounded-2xl bg-[#F5F5F7] border border-zinc-200/80 flex items-center justify-center text-zinc-400 mb-3.5">
            <Search size={20} />
          </div>
          <h3 className="text-base font-semibold text-zinc-900 tracking-tight">
            {searchQuery
              ? `No apps matching "${searchQuery}"`
              : `No installed apps in ${selectedCategory}`}
          </h3>
          <p className="text-xs text-zinc-500 max-w-sm mt-1 leading-relaxed">
            Try switching categories, clearing your search, or moving an
            installed app into {selectedCategory} via its Info card.
          </p>
          <button
            type="button"
            onClick={() => {
              setSelectedCategory("All");
              setSearchQuery("");
            }}
            className="mt-4 inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-zinc-900 hover:bg-zinc-800 text-white text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer"
          >
            <span>Show All Apps ({apps.length})</span>
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 overflow-visible">
          {displayedApps.map((app) => {
            const stats =
              statsByAppId.get(app.id) ??
              computeCombinedAppRatingStats(
                app,
                storeReviews,
                authUser?.uid,
                localRatingsMap[app.id] || 0,
              );
            const userRating =
              stats.userReview?.rating || localRatingsMap[app.id] || 0;
            const activeStarDisplay =
              userRating > 0
                ? userRating
                : stats.hasRatings
                  ? Math.round(stats.average)
                  : 0;
            const isPopular = stats.totalVotes > 0 && stats.average >= 4.5;
            const versionLabel = getAppVersion(app);
            const universeCat = appCategoriesById.get(app.id) || "Tools";
            const installedLabel = formatInstalledDate(
              installMeta[app.id]?.installedAt ?? app.installedAt,
            );
            const isPopoverOpen =
              hoveredAppId === app.id || pinnedTooltipId === app.id;

            return (
              <div
                key={app.id}
                onMouseEnter={() => setHoveredAppId(app.id)}
                onMouseLeave={() =>
                  setHoveredAppId((prev) => (prev === app.id ? null : prev))
                }
                onFocus={() => setHoveredAppId(app.id)}
                onBlur={(e) => {
                  if (!e.currentTarget.contains(e.relatedTarget as Node)) {
                    setHoveredAppId((prev) => (prev === app.id ? null : prev));
                    setPinnedTooltipId((prev) => (prev === app.id ? null : prev));
                  }
                }}
                tabIndex={0}
                className="relative overflow-visible bg-white border border-zinc-200/80 rounded-[22px] p-4 flex flex-col gap-3 shadow-xs hover:shadow-md transition-shadow focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/30"
                style={
                  isPopoverOpen
                    ? { zIndex: 35, borderColor: "rgba(0,113,227,0.28)" }
                    : undefined
                }
              >
                {/* Hover-Activated Apple-Style Popover Tooltip */}
                <AnimatePresence>
                  {isPopoverOpen && (
                    <motion.div
                      role="tooltip"
                      initial={{ opacity: 0, y: 6, scale: 0.97 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: 4, scale: 0.97 }}
                      transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
                      className="pointer-events-auto absolute left-3 right-3 bottom-full mb-2.5 z-40 rounded-2xl bg-white/95 backdrop-blur-xl border border-zinc-200/90 shadow-[0_18px_42px_rgba(0,0,0,0.14)] p-3.5 text-left"
                    >
                      <div className="flex items-start justify-between gap-2.5">
                        <div className="min-w-0">
                          <div className="text-xs font-bold text-[#1D1D1F] truncate">
                            {app.name}
                          </div>
                          <div className="text-[11px] text-[#6E6E73] mt-0.5 flex items-center gap-1.5 flex-wrap tabular-nums">
                            <span
                              className="font-semibold"
                              style={{ color: accentColor }}
                            >
                              Version {versionLabel}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span>{universeCat}</span>
                            <span aria-hidden="true">·</span>
                            <span>{app.size}</span>
                          </div>
                        </div>
                        <span className="text-[11px] font-semibold text-[#1D1D1F] tabular-nums shrink-0">
                          {stats.hasRatings
                            ? `★ ${stats.average.toFixed(1)}`
                            : "No ratings"}
                        </span>
                      </div>

                      <p className="text-xs text-[#424245] leading-relaxed mt-2 line-clamp-3">
                        {app.desc || app.tag}
                      </p>

                      {/* Smart Universe Category Picker */}
                      <div className="mt-2.5 pt-2 border-t border-zinc-100 flex items-center justify-between gap-2 text-[11px]">
                        <label
                          htmlFor={`cat-assign-${app.id}`}
                          className="text-[#6E6E73] font-medium whitespace-nowrap"
                        >
                          Universe Category
                        </label>
                        <select
                          id={`cat-assign-${app.id}`}
                          value={universeCat}
                          onClick={(e) => e.stopPropagation()}
                          onChange={(e) =>
                            handleCategoryReassign(
                              app,
                              e.target.value as UniverseAppCategory,
                            )
                          }
                          className="h-7 px-2 rounded-lg bg-[#F5F5F7] border border-zinc-200/70 text-[11px] font-semibold text-zinc-800 outline-none cursor-pointer"
                        >
                          {UNIVERSE_CATEGORIES.map((c) => (
                            <option key={c} value={c}>
                              {c}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div className="mt-2 pt-2 border-t border-zinc-100 flex items-center justify-between text-[11px] text-[#6E6E73] tabular-nums">
                        <span>
                          {installedLabel} · Rated {app.age || "3+"}
                        </span>
                        <a
                          href={app.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="font-semibold hover:underline inline-flex items-center gap-0.5 whitespace-nowrap"
                          style={{ color: accentColor }}
                        >
                          <span>Launch</span>
                          <ArrowUpRight size={11} />
                        </a>
                      </div>

                      {/* Subtle Apple Popover Caret */}
                      <span
                        aria-hidden="true"
                        className="absolute left-7 -bottom-1.5 w-3 h-3 rotate-45 bg-white/95 border-r border-b border-zinc-200/90"
                      />
                    </motion.div>
                  )}
                </AnimatePresence>

                <div className="flex items-center gap-3.5">
                  <StoreAppGlyph app={app} sizeClass="w-12 h-12" iconPx={24} />

                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <h3 className="text-sm font-semibold text-zinc-900 truncate tracking-tight">
                        {app.name}
                      </h3>
                      {isPopular && (
                        <span className="text-[10px] font-semibold text-amber-700 shrink-0 whitespace-nowrap">
                          Top Rated
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-zinc-500 truncate mt-0.5">
                      {app.tag}
                    </p>
                    <div className="flex items-center gap-1.5 text-[11px] font-medium text-zinc-400 mt-0.5 tabular-nums truncate">
                      <span className="text-zinc-600 font-semibold">
                        {universeCat}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>v{versionLabel}</span>
                      <span aria-hidden="true">·</span>
                      <span className="truncate">{installedLabel}</span>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setPinnedTooltipId((prev) =>
                          prev === app.id ? null : app.id,
                        );
                      }}
                      className="w-8 h-8 rounded-full bg-[#F5F5F7] hover:bg-zinc-200/80 text-zinc-600 flex items-center justify-center transition-colors cursor-pointer"
                      aria-label={`App info, category and version for ${app.name}`}
                      title={`Version ${versionLabel} & category details`}
                    >
                      <Info size={14} />
                    </button>
                    <a
                      href={app.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-3.5 py-1.5 rounded-full bg-[#E2F5ED] hover:bg-[#D1EFE3] text-[#059669] text-xs font-bold tracking-tight transition-colors whitespace-nowrap"
                    >
                      Open
                    </a>
                    <button
                      type="button"
                      onClick={() => handleUninstall(app)}
                      className="w-8 h-8 rounded-full bg-zinc-100 hover:bg-red-50 text-zinc-500 hover:text-red-600 flex items-center justify-center transition-colors cursor-pointer"
                      aria-label={`Uninstall ${app.name}`}
                      title={`Uninstall ${app.name}`}
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>

                {/* Apple-Style Star Rating Footer inside Card */}
                <div className="pt-2.5 border-t border-zinc-100 flex items-center justify-between gap-2">
                  <div
                    className="flex items-center gap-0.5"
                    role="group"
                    aria-label={`Rate ${app.name}`}
                  >
                    {[1, 2, 3, 4, 5].map((starNum) => {
                      const filled = starNum <= activeStarDisplay;
                      return (
                        <button
                          key={starNum}
                          type="button"
                          onClick={() => handleQuickRate(app, starNum)}
                          aria-label={`Rate ${app.name} ${starNum} stars`}
                          className="p-0.5 rounded-md hover:scale-110 transition-transform cursor-pointer"
                        >
                          <Star
                            size={13}
                            className={
                              filled
                                ? "text-amber-500 fill-amber-500"
                                : "text-zinc-300"
                            }
                          />
                        </button>
                      );
                    })}
                  </div>

                  <div className="flex items-center gap-1.5 text-[11px] tabular-nums">
                    <span className="font-bold text-zinc-900">
                      {stats.average.toFixed(1)}
                    </span>
                    <span className="text-zinc-400">({stats.totalVotes})</span>
                    {userRating > 0 && (
                      <span className="text-[10px] font-semibold text-[#059669]">
                        · You rated {userRating}★
                      </span>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
