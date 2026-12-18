import { useState, useEffect, useRef } from 'react'
import { Download, Film, Check, Bookmark } from 'lucide-react'
import { Compare } from './Compare'
import { Dialog } from './common'
import { postcard, record } from './export'
import type { Pair } from './photos'

export function Reveal({
  pairs,
  play,
  close,
  save,
}: {
  pairs: Pair[]
  play: boolean
  close: () => void
  save?: () => Promise<void>
}) {
  const [busy, progress] = useState<number>(),
    [error, warn] = useState(''),
    [saved, done] = useState(false),
    [scene, select] = useState(0)
  const task = useRef<AbortController>(undefined)
  useEffect(() => () => task.current?.abort(), [])
  async function film() {
    if (!window.MediaRecorder || !HTMLCanvasElement.prototype.captureStream) {
      warn('Video export needs a browser with canvas recording. You can still save a photo.')
      return
    }
    warn('')
    progress(0)
    task.current = new AbortController()
    try {
      await record(pairs, progress, task.current.signal)
    } catch {
      warn('Couldn’t record. Keep this tab visible and try Chrome or Safari.')
    } finally {
      progress(undefined)
    }
  }
  const pair = pairs[scene]
  return (
    <Dialog label="Memory reveal" wide close={close}>
      <div className="cinema" style={{ maxWidth: 'min(900px, ' + pair.aspect * 58 + 'dvh)' }}>
        <Compare key={scene} pair={pair} play={play} />
      </div>
      {pairs.length > 1 && (
        <div className="filmstrip">
          {pairs.map((p, i) => (
            <button key={i} aria-pressed={scene === i} onClick={() => select(i)}>
              {p.from} – {p.to}
            </button>
          ))}
        </div>
      )}
      {error && <p role="alert">{error}</p>}
      <div className="actions exports">
        {save && (
          <button
            className="secondary"
            disabled={saved}
            onClick={() =>
              save()
                .then(() => done(true))
                .catch(() => warn('Device storage unavailable. Download your work before closing.'))
            }
          >
            {saved ? <Check /> : <Bookmark />}
            {saved ? 'Saved' : 'Save memory'}
          </button>
        )}
        <button
          className="secondary"
          onClick={() => postcard(pair).catch(() => warn('Could not prepare this photo.'))}
        >
          <Download />
          Save photo
        </button>
        <button
          className="primary"
          onClick={() => (busy === undefined ? film() : task.current?.abort())}
        >
          <Film />
          {busy === undefined
            ? pairs.length > 1
              ? 'Export timeline'
              : 'Export reel'
            : 'Cancel · ' + Math.floor(100 * busy) + '%'}
        </button>
      </div>
      {busy !== undefined && <progress value={busy} max={1} />}
    </Dialog>
  )
}
