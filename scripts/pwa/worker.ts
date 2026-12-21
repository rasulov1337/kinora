// The production build injects these constants before this script.
declare const revision: string;
declare const assets: string[];

const worker = self as unknown as ServiceWorkerGlobalScope;
const scopeURL = worker.registration.scope;
const prefix = "kinora:" + scopeURL + ":";
const cacheName = prefix + revision;
const urls = new Set(assets.map((file) => new URL(file, scopeURL).href));

worker.addEventListener("install", (event) => {
  // Let an update wait until open editors have closed before replacing their assets.
  event.waitUntil(
    caches
      .open(cacheName)
      .then((cache) =>
        cache.addAll(
          [...urls].map((url) => new Request(url, { cache: "reload" })),
        ),
      ),
  );
});

worker.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((names) =>
        Promise.all(
          names
            .filter((name) => name.startsWith(prefix) && name !== cacheName)
            .map((name) => caches.delete(name)),
        ),
      ),
  );
});

worker.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (request.mode === "navigate") {
    url.search = "";
    url.hash = "";
    if (url.href === scopeURL) url.pathname += "index.html";
  }
  if (!urls.has(url.href)) return;
  event.respondWith(
    caches.match(url.href, { cacheName }).then((hit) => hit ?? fetch(request)),
  );
});
