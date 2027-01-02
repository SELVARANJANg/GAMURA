const CACHE = "gamura-v9";
const SHELL_KEY = "/";
const OFFLINE_URL = "/offline.html";
const PRECACHE_ASSETS = [
  OFFLINE_URL,
  "/manifest.json",
  "/site.webmanifest",
  "/gamura-g-mark.png",
  "/gamura-bottle-shooter-logo.png",
  "/gbs-game.html",
  "/axiom-pro-logo.svg",
  "/assets/aistudio/axiom-pro-gamura-final_242bbd04.html",
  "/aegamura-logo.svg",
  "/assets/aistudio/aegamura-by-gamura-v2_c076852b.html",
  "/aegalaxy-logo.svg",
  "/assets/aistudio/index__6__1db85883.html",
  "/gamura-calendar-logo.svg",
  "/assets/aistudio/GAMURA-Calendar__1__a18db026.html",
  "/icons/icon-192.png",
  "/icons/icon-512.png",
  "/apple-touch-icon.png",
  "/favicon.svg",
  SHELL_KEY,
];

function shouldBypass(url, req) {
  if (req.method !== "GET") return true;
  if (url.protocol !== "http:" && url.protocol !== "https:") return true;
  // Real connectivity probe must always hit the network directly
  if (url.searchParams.has("_probe") || req.headers.get("x-gamura-probe") === "1") {
    return true;
  }
  // Never cache API routes, Digital Asset Links verification, auth, or live cloud database streams
  if (url.pathname.startsWith("/api/") || url.pathname.startsWith("/.well-known/")) return true;
  const host = url.hostname;
  if (
    host.includes("firestore.googleapis.com") ||
    host.includes("identitytoolkit.googleapis.com") ||
    host.includes("securetoken.googleapis.com") ||
    host.includes("firebaseio.com") ||
    host.includes("firebaseinstallations.googleapis.com") ||
    host.includes("google-analytics.com") ||
    host.includes("js.puter.com")
  ) {
    return true;
  }
  return false;
}

function safeCachePut(cache, key, res) {
  if (!res || !res.ok || res.status !== 200 || res.type === "opaque") return Promise.resolve();
  return cache.put(key, res.clone()).catch(() => {});
}

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE).then(async (cache) => {
      await Promise.allSettled(
        PRECACHE_ASSETS.map(async (assetUrl) => {
          try {
            const res = await fetch(assetUrl, { cache: "no-cache" });
            if (res && res.ok) {
              await cache.put(assetUrl, res);
            }
          } catch {
            // Skip unreachable asset so install still completes
          }
        })
      );
    })
  );
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener("message", (event) => {
  const data = event.data;
  if (!data || typeof data !== "object") return;
  if (data.type === "SKIP_WAITING") {
    self.skipWaiting();
    return;
  }
  if (data.type === "CACHE_APP_SHELL" && Array.isArray(data.urls)) {
    event.waitUntil(
      caches.open(CACHE).then(async (cache) => {
        const seen = new Set();
        const batch = data.urls
          .filter((u) => typeof u === "string" && u.length > 0 && !seen.has(u) && seen.add(u))
          .slice(0, 80);
        await Promise.allSettled(
          batch.map(async (rawUrl) => {
            try {
              const parsed = new URL(rawUrl, self.location.origin);
              if (parsed.origin !== self.location.origin) return;
              if (parsed.pathname.startsWith("/api/")) return;
              if (await cache.match(parsed.href)) return;
              const res = await fetch(parsed.href, { credentials: "same-origin" });
              await safeCachePut(cache, parsed.href, res);
            } catch {
              // Ignore individual warmup errors
            }
          })
        );
      })
    );
  }
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  let url;
  try {
    url = new URL(req.url);
  } catch {
    return;
  }

  if (shouldBypass(url, req)) return;

  // Navigation requests (full page loads & reloads)
  if (req.mode === "navigate") {
    const wantsOfflineApp = url.searchParams.get("offline") === "1";

    if (wantsOfflineApp) {
      // Explicit "Enter in Offline Mode": serve cached full app shell immediately
      event.respondWith(
        caches.open(CACHE).then(async (cache) => {
          const cachedShell =
            (await cache.match(SHELL_KEY, { ignoreSearch: true })) ||
            (await cache.match(req, { ignoreSearch: true }));
          if (cachedShell) return cachedShell;
          try {
            const netRes = await fetch(req);
            await safeCachePut(cache, SHELL_KEY, netRes);
            return netRes;
          } catch {
            return (await cache.match(OFFLINE_URL)) || Response.error();
          }
        })
      );
      return;
    }

    // Standard navigation: network first, update cached shell, fallback to Apple-style offline.html
    event.respondWith(
      fetch(req)
        .then((res) => {
          if (res && res.ok && res.headers.get("content-type")?.includes("text/html")) {
            caches.open(CACHE).then((cache) => safeCachePut(cache, SHELL_KEY, res));
          }
          return res;
        })
        .catch(async () => {
          const cache = await caches.open(CACHE);
          return (
            (await cache.match(OFFLINE_URL)) ||
            (await cache.match(SHELL_KEY, { ignoreSearch: true })) ||
            Response.error()
          );
        })
    );
    return;
  }

  // Google Fonts: Cache-first for smooth offline typography
  if (
    url.hostname === "fonts.googleapis.com" ||
    url.hostname === "fonts.gstatic.com"
  ) {
    event.respondWith(
      caches.open(CACHE).then(async (cache) => {
        const cached = await cache.match(req);
        if (cached) return cached;
        try {
          const res = await fetch(req);
          if (res && (res.ok || res.type === "opaque")) {
            cache.put(req, res.clone()).catch(() => {});
          }
          return res;
        } catch {
          return cached || Response.error();
        }
      })
    );
    return;
  }

  // Same-origin static assets & JS/CSS chunks: network-first with cache fallback
  if (url.origin === self.location.origin) {
    event.respondWith(
      fetch(req)
        .then((res) => {
          if (res && res.ok) {
            caches.open(CACHE).then((cache) => safeCachePut(cache, req, res));
          }
          return res;
        })
        .catch(async () => {
          const cache = await caches.open(CACHE);
          return (
            (await cache.match(req)) ||
            (await cache.match(req, { ignoreSearch: true })) ||
            Response.error()
          );
        })
    );
  }
});
