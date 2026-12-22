// Bewaart de app op de telefoon zodat hij zonder internet werkt.
// Verhoog VERSION bij elke wijziging, dan haalt de telefoon de nieuwe versie op.
const VERSION = 'puzzels-v26';
const FILES = ['./', 'index.html', 'tectonic.html', 'binair.html', 'binair-engine.js', 'binair-worker.js', 'lingo.html', 'lingo-words.js', 'shell.js', 'shell.css', 'zoom.js', 'booklet.js', 'boekje.html', 'geschiedenis.html', 'filippine.html', 'filippine-data.js', 'hashi.html', 'hashi-engine.js', 'hashi-worker.js', 'hanjie.html', 'hanjie-engine.js', 'hanjie-worker.js', 'bijenkorf.html', 'bee-words.js', 'codekraker.html', 'codekraker-words.js', 'codekraker-engine.js', 'codekraker-worker.js', 'zeeslag.html', 'zeeslag-engine.js', 'zeeslag-worker.js', 'sudoku.html', 'sudoku-engine.js', 'sudoku-worker.js', 'moord.html', 'moord-engine.js', 'moord-worker.js', 'tent.html', 'tent-engine.js', 'tent-worker.js', 'kakuro.html', 'kakuro-engine.js', 'kakuro-worker.js', 'calcudoku.html', 'calcudoku-engine.js', 'calcudoku-worker.js', 'paardensprong.html', 'paard-data.js', 'paard-engine.js', 'paard-worker.js', 'manifest.webmanifest', 'ui.js', 'intro.js', 'ui.css', 'fonts/lexend-latin-400-normal.woff2', 'fonts/lexend-latin-500-normal.woff2', 'fonts/lexend-latin-700-normal.woff2', 'icon-180.png', 'icon-192.png', 'icon-512.png', 'icon-maskable-512.png'];

self.addEventListener('install', e => {
  // cache: 'reload' zodat we niet een oude kopie uit de browsercache opslaan.
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(FILES.map(f => new Request(f, {cache: 'reload'})))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});

// Het beginscherm vraagt of alles klaar staat voor offline gebruik.
self.addEventListener('message', e => {
  if (!e.data || e.data.type !== 'status') return;
  e.waitUntil(caches.open(VERSION).then(c => Promise.all(FILES.map(f => c.match(f)))).then(r => {
    e.source.postMessage({type: 'status', version: VERSION.replace('puzzels-', ''), have: r.filter(Boolean).length, total: FILES.length});
  }));
});

// Alleen echte antwoorden van onze eigen site bewaren. Wifi in het vliegtuig, trein of hotel stuurt
// vaak een inlogpagina (redirect of HTML) terug; die mag nooit een puzzelbestand overschrijven.
async function goodResponse(req, res) {
  if (!res || !res.ok || res.redirected || res.type !== 'basic') return false;
  const isPage = req.mode === 'navigate' || /(\/|\.html)$/.test(new URL(req.url).pathname);
  const type = res.headers.get('content-type') || '';
  if (!isPage) return !type.includes('text/html');
  // Al onze pagina's linken naar manifest.webmanifest; een inlogpagina niet.
  try { return (await res.clone().text()).includes('manifest.webmanifest'); } catch (_) { return false; }
}

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  // Lettertype van Google: uit de cache als het kan, anders ophalen en bewaren.
  if (url.host.includes('fonts.googleapis.com') || url.host.includes('fonts.gstatic.com')) {
    e.respondWith(caches.open(VERSION).then(c => c.match(req).then(hit => hit || fetch(req).then(res => { if (res.ok) c.put(req, res.clone()); return res; }).catch(() => hit))));
    return;
  }
  if (url.origin !== location.origin) return;
  // Eigen bestanden: meteen de opgeslagen versie tonen (werkt ook bij traag of nep-internet),
  // en op de achtergrond een nieuwe kopie ophalen voor de volgende keer.
  e.respondWith((async () => {
    const cache = await caches.open(VERSION);
    const hit = await cache.match(req, {ignoreSearch: true});
    const net = fetch(req).then(async res => {
      if (await goodResponse(req, res)) { await cache.put(req, res.clone()); return res; }
      return hit ? null : res;
    }).catch(() => null);
    if (hit) { e.waitUntil(net); return hit; }
    const res = await net;
    if (res) return res;
    return (req.mode === 'navigate' && await cache.match('index.html')) || Response.error();
  })());
});
