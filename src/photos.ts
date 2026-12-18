export interface Pair {
  then: string
  now: string
  title: string
  from: string
  to: string
  aspect: number
}
export const scenes = [
  {
    title: 'Summer of ’06',
    from: '2006',
    to: '2026',
    aspect: 1.51,
    asset: 'beach.webp',
    column: 0,
    columns: 1,
  },
  {
    title: 'Garden giggles',
    from: '2001',
    to: '2026',
    aspect: 4 / 3,
    asset: 'scenes.webp',
    column: 0,
    columns: 3,
  },
  {
    title: 'Still climbing',
    from: '1976',
    to: '2026',
    aspect: 4 / 3,
    asset: 'scenes.webp',
    column: 1,
    columns: 3,
  },
  {
    title: 'Growing up with Max',
    from: '2015',
    to: '2026',
    aspect: 4 / 3,
    asset: 'scenes.webp',
    column: 2,
    columns: 3,
  },
]
export const clamp = (value: number, min = 0, max = 1) => Math.min(max, Math.max(min, value))
export const ease = (value: number) => 0.5 - 0.5 * Math.cos(Math.PI * clamp(value))
export function surface(w: number, h: number) {
  const c = document.createElement('canvas')
  c.width = Math.max(1, Math.round(w))
  c.height = Math.max(1, Math.round(h))
  return c.getContext('2d')!
}
export function image(url: string) {
  const i = new Image()
  i.src = url
  return i.decode().then(() => i)
}
export async function sample(id: number): Promise<Pair> {
  const s = scenes[id]
  const i = await image(s.asset)
  const w = Math.floor(i.width / s.columns) - 4,
    h = Math.floor(i.height / 2) - 4
  function frame(row: number) {
    const ctx = surface(w, h)
    ctx.drawImage(
      i,
      Math.round((i.width * s.column) / s.columns) + 2,
      Math.round((i.height * row) / 2) + 2,
      w,
      h,
      0,
      0,
      w,
      h,
    )
    return ctx.canvas.toDataURL('image/jpeg', 0.97)
  }
  return { ...s, then: frame(0), now: frame(1), aspect: w / h }
}
export async function localPhoto(file: File, limit = 2400) {
  if (file.size > 40 * 1024 * 1024 || !/^image\/(jpeg|webp|png|avif|gif|heic|heif)$/.test(file.type))
    throw Error('Choose a photo under 40 MB. JPG, PNG and WebP work best.')
  const url = URL.createObjectURL(file)
  try {
    const img = await image(url)
    const scale = Math.min(1, limit / Math.max(img.width, img.height))
    const ctx = surface(img.width * scale, img.height * scale)
    ctx.fillStyle = '#fff'
    ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height)
    ctx.drawImage(img, 0, 0, ctx.canvas.width, ctx.canvas.height)
    return ctx.canvas.toDataURL('image/jpeg', 0.94)
  } catch {
    throw Error('This file didn’t open. Try a JPG or PNG photo.')
  } finally {
    URL.revokeObjectURL(url)
  }
}
export function download(url: string, name: string) {
  const a = document.createElement('a')
  a.href = url
  a.download = name
  document.body.append(a)
  a.click()
  a.remove()
}
export function cover(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement | HTMLVideoElement,
  x: number,
  y: number,
  w: number,
  h: number,
  zoom = 1,
  dx = 0,
  dy = 0,
) {
  const iw = img instanceof HTMLVideoElement ? img.videoWidth : img.width
  const ih = img instanceof HTMLVideoElement ? img.videoHeight : img.height
  if (!iw || !ih) return
  const scale = Math.max(w / iw, h / ih) * zoom
  ctx.save()
  ctx.beginPath()
  ctx.rect(x, y, w, h)
  ctx.clip()
  ctx.drawImage(
    img,
    x + (w - iw * scale) * (0.5 + dx),
    y + (h - ih * scale) * (0.5 + dy),
    iw * scale,
    ih * scale,
  )
  ctx.restore()
}
