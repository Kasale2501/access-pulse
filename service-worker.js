const CACHE = "access-pulse-v30";
const APP_FILES = [
  "./",
  "./index.html",
  "./styles.css",
  "./app.js",
  "./matching.js",
  "./i18n.js",
  "./manifest.webmanifest",
  "./assets/icon.svg",
  "./assets/access-pulse-logo.svg"
];

self.addEventListener("install", event => {
  event.waitUntil(
    caches.open(CACHE).then(cache => cache.addAll(APP_FILES))
  );
  self.skipWaiting();
});

self.addEventListener("activate", event => {
  event.waitUntil(
    caches.keys().then(keys =>
      Promise.all(
        keys
          .filter(key => key.startsWith("access-pulse-") && key !== CACHE)
          .map(key => caches.delete(key))
      )
    )
  );
  self.clients.claim();
});

self.addEventListener("fetch", event => {
  const request = event.request;

  // Never cache POST requests or requests to Supabase/other external services.
  if (request.method !== "GET") return;

  const url = new URL(request.url);

  // API and third-party requests always go directly to the network.
  if (url.origin !== self.location.origin) return;

  // For page navigation, prefer fresh content and use the app shell only offline.
  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request).catch(() => caches.match("./index.html"))
    );
    return;
  }

  // Cache only the app's known static files, never arbitrary GET responses.
  const isAppFile = APP_FILES.some(file => {
    const fileUrl = new URL(file, self.registration.scope);
    return fileUrl.pathname === url.pathname;
  });

  if (!isAppFile) return;

  // Prefer the newest app files while online; use the cache only when offline.
  event.respondWith(
    fetch(request).then(response => {
      if (!response || !response.ok) return response;

      const copy = response.clone();
      caches.open(CACHE).then(cache => cache.put(request, copy));
      return response;
    }).catch(() => caches.match(request))
  );
});
