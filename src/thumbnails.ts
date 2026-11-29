// Small-icon versions of character art (see tools/make_thumbnails.py).
// thumbnailFor(src) is only safe where the image box, including any animated
// or hover scale, stays within 128x128 CSS px at every breakpoint.
// Each thumbnail keeps a 400px shorter side (lossless WebP), which still beats
// the screen at devicePixelRatio 3 for any image drawn within that box.

// Only art that the build already ships (globbed or imported elsewhere), so no
// new PNG reaches dist. Keep in sync with SINGLE_SOURCES in the script.
const SOURCES = import.meta.glob<string>([
  './assets/ryuryu-hd.png', './assets/suketto-hd.png', './assets/ellie-hd.png', './assets/gakuyukai-oni-hd.png', './assets/american-boy.png',
  './assets/gyoretsu-dragon.png', './assets/gyoretsu-dragon-standing.png', './assets/gakuyukai-tako.png',
  './assets/shisai-committee-button-uniform-v4.png', './assets/shisai-headquarters-member.png', './assets/shisai-internal-member.png',
  './assets/shisai-external-member.png', './assets/shisai-publicity-member.png',
  './assets/enemies/*.png',
], { eager: true, import: 'default', query: '?url' })
const THUMBS = import.meta.glob<string>('./assets/thumbs/**/*.webp', { eager: true, import: 'default', query: '?url' })

// Keyed by the same URL a plain `import img from './assets/x.png'` yields (dev and build).
// Party members first, so the earliest icons are preloaded first.
const THUMBNAILS = new Map<string, string>(Object.entries(SOURCES)
  .sort(([a], [b]) => Number(a.includes('/enemies/')) - Number(b.includes('/enemies/')))
  .flatMap(([path, url]) => {
    const thumb = THUMBS[path.replace('./assets/', './assets/thumbs/').replace(/\.png$/, '.webp')]
    return thumb ? [[url, thumb] as const] : []
  }))

// Thumbnails whose preload has finished. Until then the source itself is used,
// exactly as before, so a thumbnail never has to be fetched while it is shown.
const ready = new Set<string>()
// The first answer per source is kept, so a shown image never switches files.
const chosen = new Map<string, string>()

export function thumbnailFor(src: string): string {
  let url = chosen.get(src)
  if (url === undefined) {
    const thumb = THUMBNAILS.get(src)
    url = thumb && ready.has(thumb) ? thumb : src
    chosen.set(src, url)
  }
  return url
}

// A thumbnail is a new URL, so its first appearance would otherwise wait on the
// network and pop in. Download all of them once the page is idle, one or two at
// a time at low priority, and keep the Image objects so the browser can show
// them as soon as an icon mounts. Download only; decoding still happens on paint.
const PRELOAD_CONCURRENCY = 2
const preloaded: HTMLImageElement[] = []

function preloadThumbnails() {
  const queue = [...new Set(THUMBNAILS.values())]
  const whenIdle = (task: () => void) => 'requestIdleCallback' in window ? requestIdleCallback(task, { timeout: 1000 }) : setTimeout(task, 200)
  const next = (waits = 0) => whenIdle(() => {
    // Yield while the page is still loading images it shows (bounded per thumbnail, so a stuck image never stalls this).
    if (waits < 40 && Array.from(document.images).some(image => !image.complete && image.loading !== 'lazy')) {
      setTimeout(() => next(waits + 1), 500)
      return
    }
    const url = queue.shift()
    if (!url) return
    const image = new Image()
    image.setAttribute('fetchpriority', 'low')
    image.onload = () => {
      if (image.naturalWidth > 0) ready.add(url)
      next()
    }
    image.onerror = () => next()
    image.src = url
    preloaded.push(image)
  })
  for (let i = 0; i < PRELOAD_CONCURRENCY; i++) next()
}

if (typeof window !== 'undefined' && typeof document !== 'undefined') {
  const start = () => setTimeout(preloadThumbnails, 0)
  if (document.readyState === 'complete') start()
  else window.addEventListener('load', start, { once: true })
}
