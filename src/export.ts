import { clamp, cover, download, ease, image, surface, type Pair } from './photos'

function paper(ctx: CanvasRenderingContext2D) {
  ctx.fillStyle = '#faf9f4'
  ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height)
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
}
function label(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  size: number,
  width: number,
  ink = false,
) {
  ctx.font = ink ? '500 ' + size + 'px Caveat' : '760 ' + size + 'px "Manrope Variable"'
  ctx.fillStyle = ink ? '#244df4' : '#191b20'
  ctx.fillText(text, x, y, width)
}
export async function postcard(pair: Pair) {
  const shots = await Promise.all([image(pair.then), image(pair.now)])
  const horizontal = pair.aspect < 1.08
  const w = horizontal ? 1100 : 2160,
    h = Math.min(2450, w / pair.aspect)
  const W = horizontal ? 2 * w + 150 : w + 100,
    H = horizontal ? h + 320 : 2 * h + 440
  const ctx = surface(W, H)
  paper(ctx)
  label(ctx, pair.title, W / 2, 96, 104, W - 120, true)
  shots.forEach((shot, i) => {
    const x = 50 + (horizontal ? i * (w + 50) : 0),
      y = 185 + (horizontal ? 0 : i * (h + 130))
    cover(ctx, shot, x, y, w, h)
    label(ctx, i ? pair.to : pair.from, x + w / 2, y + h + 62, 48, w)
  })
  download(ctx.canvas.toDataURL('image/jpeg', 0.96), 'reunion-' + pair.from + '-' + pair.to + '.jpg')
}

// Use one real-time canvas stream so a phone can record the reveal without an encoder download.
export async function record(pairs: Pair[], update: (n: number) => void, signal: AbortSignal) {
  const type = ['video/mp4;codecs=avc1.420028', 'video/webm;codecs=vp9', 'video/webm', 'video/mp4'].find(
    (t) => MediaRecorder.isTypeSupported(t),
  )
  if (!type) throw Error('Try recording in Chrome or Safari.')
  const ctx = surface(1080, 1920)
  const frames = await Promise.all(
    pairs.map(async (p) => ({ p, before: await image(p.then), after: await image(p.now) })),
  )
  if (signal.aborted) return
  const stream = ctx.canvas.captureStream(30)
  try {
    const recorder = new MediaRecorder(stream, { mimeType: type, videoBitsPerSecond: 8000000 })
    const chunks: Blob[] = []
    const blob = await new Promise<Blob>((resolve, reject) => {
      let tick = 0
      const stop = () => {
        cancelAnimationFrame(tick)
        if (recorder.state !== 'inactive') recorder.stop()
      }
      signal.addEventListener('abort', stop, { once: true })
      recorder.ondataavailable = (e) => {
        if (e.data.size) chunks.push(e.data)
      }
      recorder.onerror = () => {
        stop()
        reject(Error('Recording failed. Try another browser.'))
      }
      recorder.onstop = () => {
        signal.removeEventListener('abort', stop)
        resolve(new Blob(chunks, { type: recorder.mimeType }))
      }
      recorder.start()
      const start = performance.now(),
        duration = frames.length === 1 ? 7000 : 4600
      function render() {
        const elapsed = (performance.now() - start) / duration
        const scene = Math.min(frames.length - 1, Math.floor(elapsed))
        const { p, before, after } = frames[scene],
          t = clamp(elapsed - scene)
        const progress = ease((t - 0.24) / 0.5)
        const w = Math.min(978, 1330 * p.aspect),
          h = w / p.aspect,
          x = (1080 - w) / 2,
          y = (1920 - h) / 2
        // A soft, overscanned copy fills the frame behind the uncropped print.
        ctx.save()
        ctx.filter = 'blur(42px) brightness(0.65)'
        cover(ctx, before, -120, -120, 1320, 2160, 1 + t * 0.09)
        ctx.globalAlpha = progress
        cover(ctx, after, -120, -120, 1320, 2160, 1 + t * 0.09)
        ctx.restore()
        ctx.save()
        ctx.translate(540, 960)
        ctx.scale(0.955 + t * 0.045, 0.955 + t * 0.045)
        ctx.rotate((0.5 - t) * 0.045)
        ctx.translate(-540, -960)
        ctx.fillStyle = '#fff'
        ctx.fillRect(x - 20, y - 134, w + 40, h + 273)
        ctx.textAlign = 'center'
        ctx.textBaseline = 'middle'
        label(ctx, t < 0.5 ? p.from : p.to, 540, y - 67, 52, w)
        cover(ctx, after, x, y, w, h)
        const edge = x + w * (1 - progress)
        ctx.save()
        ctx.beginPath()
        ctx.rect(x, y, edge - x, h)
        ctx.clip()
        cover(ctx, before, x, y, w, h)
        ctx.restore()
        if (progress > 0 && progress < 1) {
          ctx.fillStyle = '#fff'
          ctx.fillRect(edge - 3, y, 6, h)
        }
        label(ctx, p.title, 540, y + h + 70, 84, w - 10, true)
        ctx.restore()
        update(clamp(elapsed / frames.length))
        if (elapsed >= frames.length) stop()
        else tick = requestAnimationFrame(render)
      }
      render()
    })
    if (!signal.aborted) {
      if (!blob.size) throw Error('No frames recorded. Keep this tab visible.')
      const url = URL.createObjectURL(blob)
      download(url, 'reunion.' + (type.startsWith('video/mp4') ? 'mp4' : 'webm'))
      window.setTimeout(() => URL.revokeObjectURL(url), 60000)
    }
  } finally {
    stream.getTracks().forEach((t) => t.stop())
  }
}
