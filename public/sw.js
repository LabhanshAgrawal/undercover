// Keeps a copy of the game on the device so it opens without a connection.
const CACHE = "undercover-v1";

// Saves the page with every script, style and font it uses, then drops files
// left over from older versions.
async function savePage(response) {
  const cache = await caches.open(CACHE);
  const html = await response.clone().text();
  const assets = new Set(html.match(/\/_next\/static\/[^"'\\\s]+/g) || []);

  const save = async (url) => {
    const saved = await cache.match(url);
    if (saved) return saved;
    const fetched = await fetch(url);
    if (!fetched.ok) throw new Error(`Could not save ${url}`);
    await cache.put(url, fetched.clone());
    return fetched;
  };

  await Promise.all(
    [...assets].map(async (url) => {
      const file = await save(url);
      if (!url.endsWith(".css")) return;
      const css = await file.clone().text();
      const fonts = css.match(/\/_next\/static\/media\/[^)"'\s]+/g) || [];
      fonts.forEach((font) => assets.add(font));
      await Promise.all(fonts.map(save));
    })
  );

  // Last, so the saved page never points at files that failed to download.
  await cache.put("/", response);
  const keys = await cache.keys();
  await Promise.all(
    keys
      .filter(({ url }) => {
        const { pathname } = new URL(url);
        return pathname !== "/" && !assets.has(pathname);
      })
      .map((request) => cache.delete(request))
  );
}

self.addEventListener("install", (event) => {
  self.skipWaiting();
  event.waitUntil(
    fetch("/", { cache: "no-store" }).then((response) => {
      if (!response.ok) throw new Error("Could not load the game");
      return savePage(response);
    })
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((names) =>
        Promise.all(names.filter((n) => n !== CACHE).map((n) => caches.delete(n)))
      )
      .then(() => self.clients.claim())
  );
});

// Newest version when online, saved version when offline or on a dead network.
async function openPage(event) {
  const fetched = fetch(event.request).then((response) => {
    if (response.ok && !response.redirected) {
      event.waitUntil(savePage(response.clone()).catch(() => {}));
    }
    return response;
  });
  const saved = await caches.match("/");
  if (!saved) return fetched;
  const timeout = new Promise((resolve) =>
    setTimeout(() => resolve(saved), 3000)
  );
  return Promise.race([fetched.catch(() => saved), timeout]);
}

self.addEventListener("fetch", (event) => {
  const { request } = event;
  const url = new URL(request.url);
  if (request.method !== "GET" || url.origin !== self.location.origin) return;

  if (request.mode === "navigate" && url.pathname === "/") {
    event.respondWith(openPage(event));
  } else if (url.pathname.startsWith("/_next/static/")) {
    event.respondWith(
      caches.match(request).then((saved) => saved || fetch(request))
    );
  }
});
