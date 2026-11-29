// The dark smoke with its CSS blur already applied (tools/make_magic_smoke.py), keyed by element size.
const smokeArt = import.meta.glob<string>('./assets/magic-smoke/*.webp', { eager: true, import: 'default', query: '?url' })
const smokeImages = new Map<string, Promise<HTMLImageElement>>()

export const smokeUrl = (name: string) => smokeArt[`./assets/magic-smoke/${name}.webp`]

/** The decoded image. A failed load is forgotten, so the next mount fetches it again. */
export function smokeImage(src: string) {
  let image = smokeImages.get(src)
  if (!image) {
    const element = new Image()
    element.src = src
    image = element.decode().then(() => element, () => { smokeImages.delete(src); return element })
    smokeImages.set(src, image)
  }
  return image
}

/** Fetch and decode the smoke art ahead of the eruption, so its canvases are filled on the first frame. */
export function preloadMagicSmoke() { Object.values(smokeArt).forEach(src => void smokeImage(src)) }
