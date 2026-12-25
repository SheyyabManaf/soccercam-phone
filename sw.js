// 1. Adds the two headers that let the ball finder use several cores (GitHub Pages can't send them).
// 2. Keeps a copy of the page, so it opens at a field with no signal.
const CACHE = 'soccercam-page-v2'
const WAIT_MS = 4000
const PAGE = ['./', 'main.js', 'detector.worker.js', 'store.worker.js', 'style.css', 'boot.js',
              'ort/ort-wasm-simd-threaded.asyncify.wasm', 'ort/ort-wasm-simd-threaded.asyncify.mjs']

self.addEventListener('install', ev => {
  self.skipWaiting()
  ev.waitUntil(caches.open(CACHE).then(c => Promise.all(PAGE.map(u => c.add(new Request(u, { cache: 'reload' }))))))
})
self.addEventListener('activate', ev => ev.waitUntil(self.clients.claim()))

function withHeaders(res) {
  if (res.status === 0) return res
  const headers = new Headers(res.headers)
  headers.set('Cross-Origin-Opener-Policy', 'same-origin')
  headers.set('Cross-Origin-Embedder-Policy', 'require-corp')
  headers.set('Cross-Origin-Resource-Policy', 'same-origin')
  return new Response(res.body, { status: res.status, statusText: res.statusText, headers })
}

const key = url => { const u = new URL(url); u.search = ''; return u.href }

async function answer(req) {
  const cache = await caches.open(CACHE)
  const kept = () => cache.match(key(req.url))
  if (req.url.includes('/ort/')) {   // big and never changes under the same name
    const hit = await kept()
    if (hit) return hit
  }
  const net = fetch(req).then(res => {
    if (res.status === 200) return cache.put(key(req.url), res.clone()).then(() => res, () => res)
    return res
  })
  try {
    const slow = new Promise((_, no) => setTimeout(() => no(new Error('slow')), WAIT_MS))
    const res = await Promise.race([net, slow])
    if (res.ok) return res
    return (await kept()) ?? res
  } catch {
    return (await kept()) ?? net
  }
}

self.addEventListener('fetch', ev => {
  const { request } = ev
  const url = new URL(request.url)
  if (request.method !== 'GET' || url.origin !== self.location.origin) return
  const plain = url.pathname.includes('/model/') || url.pathname.endsWith('.mp4') || url.pathname.endsWith('.crt')
  ev.respondWith((plain ? fetch(request) : answer(request)).then(withHeaders))
})
