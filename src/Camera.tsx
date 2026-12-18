import { useEffect, useRef, useState } from 'react'
import { Camera as Lens, SwitchCamera } from 'lucide-react'
import { cover, image, surface } from './photos'
import { Dialog, PickPhoto } from './common'

type Props = {
  reference: string
  take: (src: string) => void
  close: () => void
  upload: (f: File) => void
}
export function Camera({ reference, take, close, upload }: Props) {
  const camera = useRef<HTMLVideoElement>(null)
  const [alpha, blend] = useState(0.35),
    [facing, flip] = useState('user')
  const [aspect, ratio] = useState(1),
    [ready, setReady] = useState(false),
    [hint, update] = useState('Starting camera…'),
    [failed, error] = useState(false)
  function frame(size: number, aspectRatio = aspect) {
    const ctx = surface(size * Math.min(1, aspectRatio), size / Math.max(1, aspectRatio))
    if (facing === 'user') {
      ctx.translate(ctx.canvas.width, 0)
      ctx.scale(-1, 1)
    }
    cover(ctx, camera.current!, 0, 0, ctx.canvas.width, ctx.canvas.height)
    return ctx.canvas
  }
  useEffect(() => {
    let dead = false,
      stream: MediaStream | undefined,
      timer = 0
    const video = camera.current!
    async function open() {
      setReady(false)
      error(false)
      try {
        const photo = await image(reference)
        if (dead) return
        ratio(photo.width / photo.height)
        stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: facing, width: { ideal: 1920 }, height: { ideal: 1080 } },
          audio: false,
        })
        if (dead) {
          stream.getTracks().forEach((t) => t.stop())
          return
        }
        video.srcObject = stream
        await video.play()
        if (dead) return
        setReady(true)
        update('Match the faded photo')
        try {
          const { guide } = await import('./vision')
          const match = await guide(photo)
          if (dead || !match) return
          timer = window.setInterval(() => {
            if (!dead && video.readyState >= 2) {
              try {
                update(match(frame(480, photo.width / photo.height)))
              } catch {
                window.clearInterval(timer)
                update('Match the faded photo')
              }
            }
          }, 280)
        } catch {
          /* The adjustable reference still works when pose inference is unavailable. */
        }
      } catch {
        if (!dead) {
          error(true)
          update('Allow camera access in your browser, or choose a photo below.')
        }
      }
    }
    open()
    return () => {
      dead = true
      window.clearInterval(timer)
      stream?.getTracks().forEach((t) => t.stop())
      video.srcObject = null
    }
    // The matching loop uses the reference dimensions directly.
  }, [reference, facing])
  return (
    <Dialog label="Pose camera" close={close}>
      <div className="kicker">Pose camera</div>
      <h2>Line up your shot</h2>
      <div
        className="camera"
        style={{ aspectRatio: aspect, width: 'min(100%, ' + aspect * 48 + 'dvh)' }}
      >
        <video
          ref={camera}
          muted
          playsInline
          style={{ transform: facing === 'user' ? 'scaleX(-1)' : '' }}
        />
        <img style={{ opacity: ready ? alpha : 1 }} src={reference} alt="Pose guide" />
      </div>
      <p role="status">{hint}</p>
      {!failed && (
        <>
          <label className="slider">
            Overlay
            <input
              type="range"
              aria-label="Overlay"
              min={0}
              max={0.85}
              step={0.01}
              value={alpha}
              onChange={(e) => blend(+e.target.value)}
            />
          </label>
          <div className="actions">
            <button
              className="secondary"
              aria-label="Switch camera"
              onClick={() => flip(facing === 'user' ? 'environment' : 'user')}
            >
              <SwitchCamera />
            </button>
            <button
              disabled={!ready}
              className="primary"
              onClick={() => take(frame(1800).toDataURL('image/jpeg', 0.94))}
            >
              <Lens />
              Take photo
            </button>
          </div>
        </>
      )}
      {failed && <PickPhoto onPick={upload}>Choose photo</PickPhoto>}
    </Dialog>
  )
}
