import { set, values, del, createStore } from 'idb-keyval'
import { cover, image, surface, type Pair } from './photos'

export type Slot = {
  id: string
  x: number
  y: number
  photo?: string
  zoom: number
  dx: number
  dy: number
}
export interface Memory extends Pair {
  id: string
  saved: number
  mode: 'whole' | 'group'
  slots: Slot[]
  whole: Slot
}
export const slot = (x = 0.5, y = 0.5): Slot => ({
  id: crypto.randomUUID(),
  x,
  y,
  zoom: 1,
  dx: 0,
  dy: 0,
})
export const create = (then: string, aspect: number): Memory => ({
  then,
  now: '',
  title: 'Together again',
  from: String(new Date().getFullYear() - 20),
  to: String(new Date().getFullYear()),
  aspect,
  id: crypto.randomUUID(),
  saved: 0,
  mode: 'whole',
  slots: [slot(0.25), slot(0.75)],
  whole: slot(),
})
const storage = createStore('reunion-studio-v1', 'memories')
export const save = (m: Memory) => set(m.id, { ...m, saved: Date.now() }, storage)
export const forget = (id: string) => del(id, storage)
export const list = () => values<Memory>(storage).then((ms) => ms.sort((a, b) => b.saved - a.saved))

// Adjacent people own the vertical area up to the midpoint between their pins.
export function panels(m: Memory) {
  const slots = m.mode === 'whole' ? [m.whole] : [...m.slots].sort((a, b) => a.x - b.x)
  return slots.map((person, i) => {
    const left = i === 0 ? 0 : (slots[i - 1].x + person.x) / 2
    const right = i === slots.length - 1 ? 1 : (slots[i + 1].x + person.x) / 2
    return { person, left, right, width: right - left }
  })
}
export function cutout(src: HTMLImageElement, m: Memory, id: string) {
  const part = panels(m).find((p) => p.person.id === id)!
  const scale = Math.min(1, 1100 / src.height, 1200 / (src.width * part.width))
  const out = surface(src.width * part.width * scale, src.height * scale)
  out.drawImage(
    src,
    src.width * part.left,
    0,
    src.width * part.width,
    src.height,
    0,
    0,
    out.canvas.width,
    out.canvas.height,
  )
  return out.canvas.toDataURL('image/jpeg', 0.88)
}
export async function composite(m: Memory, limit = 2400) {
  const src = await image(m.then)
  const scale = Math.min(1, limit / Math.max(src.width, src.height))
  const ctx = surface(src.width * scale, src.height * scale)
  const { width: w, height: h } = ctx.canvas
  const parts = panels(m)
  const sources = await Promise.all(
    parts.map(({ person }) => (person.photo ? image(person.photo) : undefined)),
  )
  for (const [index, { person, left, right }] of parts.entries()) {
    const x = Math.round(left * w),
      width = Math.round(right * w) - x
    const shot = sources[index]
    if (shot) cover(ctx, shot, x, 0, width, h, person.zoom, person.dx, person.dy)
    else {
      ctx.drawImage(src, x / scale, 0, width / scale, src.height, x, 0, width, h)
      ctx.fillStyle = '#18215166'
      ctx.fillRect(x, 0, width, h)
    }
    if (index) {
      ctx.fillStyle = '#ffffffd4'
      ctx.fillRect(x - 1, 0, Math.max(1, w / 550), h)
    }
  }
  return ctx.canvas.toDataURL('image/jpeg', 0.94)
}
