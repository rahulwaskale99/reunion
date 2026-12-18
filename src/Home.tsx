import { useState } from 'react'
import { ArrowLeft, ArrowRight, Upload, LockKeyhole, Play, ScanFace, Images, Film } from 'lucide-react'
import { scenes } from './photos'
import { Compare, PrintImage } from './Compare'
import { Dialog, PickPhoto } from './common'

type Props = { start: (f: File) => void; preview: (id: number, play: boolean) => void }
export function Home({ start, preview }: Props) {
  const [id, set] = useState(0)
  function select(n: number) {
    set((n + scenes.length) % scenes.length)
    const el = document.querySelector('.landing-print')!
    if (el.getBoundingClientRect().top < 10) el.scrollIntoView({ behavior: 'smooth', block: 'center' })
  }
  return (
    <>
      <section className="hero">
        <div className="intro">
          <div className="kicker">
            <svg width="26" height="24" viewBox="0 0 26 24" fill="currentColor">
              <path d="M10 2Q11 12 20 13Q11 14 10 24Q9 14 0 13Q9 12 10 2M21 0Q21 5 26 5.5Q21 6 21 11Q20 6 16 5.5Q20 5 21 0" />
            </svg>
            Photo time machine
          </div>
          <h1>
            Years apart.
            <br />
            <em>
              Together again.
              <svg viewBox="0 0 270 24" fill="none" preserveAspectRatio="none">
                <path
                  d="M4 18 Q97 -3 230 6 Q246 7 261 12 Q167 3 62 19"
                  stroke="currentColor"
                  strokeWidth="4"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </em>
          </h1>
          <p>
            Recreate an old photo with the people you love, from anywhere. Slide between then and now.
          </p>
          <div className="actions">
            <PickPhoto onPick={start}>
              <Upload />
              Upload a photo
            </PickPhoto>
            <button className="secondary" onClick={() => preview(id, true)}>
              <Play size={17} fill="currentColor" />
              Play demo
            </button>
          </div>
          <div className="safe">
            <LockKeyhole size={15} />
            Private by default. No account needed.
          </div>
        </div>
        <div className="stack">
          <Compare key={id} home id={id} open={() => preview(id, false)} />
        </div>
      </section>
      <section className="reel">
        <div className="section-title">
          <h2>Memory reel</h2>
          <div className="arrows">
            <button className="icon" aria-label="Previous memory" onClick={() => select(id - 1)}>
              <ArrowLeft />
            </button>
            <button className="icon" aria-label="Next memory" onClick={() => select(id + 1)}>
              <ArrowRight />
            </button>
          </div>
        </div>
        <div className="gallery">
          {scenes.map((s, i) => (
            <button
              key={s.title}
              className={'story ' + (id === i ? 'active' : '')}
              onClick={() => select(i)}
              aria-pressed={id === i}
            >
              <div className="thumb">
                <div style={{ aspectRatio: s.aspect }}>
                  <PrintImage id={i} />
                </div>
                <div className="after" style={{ aspectRatio: s.aspect }}>
                  <PrintImage id={i} after />
                </div>
                <i />
                {id === i && (
                  <span className="equalizer">
                    <b />
                    <b />
                    <b />
                    <b />
                  </span>
                )}
              </div>
              <div className="details">
                <strong>{s.title}</strong>
                <small>
                  {s.from} — {s.to}
                </small>
              </div>
            </button>
          ))}
        </div>
      </section>
    </>
  )
}
export function Guide({
  close,
  start,
  editing,
}: {
  close: () => void
  start: (f: File) => void
  editing: boolean
}) {
  return (
    <Dialog close={close} label="How it works">
      <div className="kicker">Reunion studio</div>
      <h2>How it works</h2>
      {(
        [
          [
            Images,
            'Start with an old photo',
            'Choose a picture from your device. Your photos stay on this device unless you share them.',
          ],
          [
            ScanFace,
            'Get everyone in position',
            'Add a recent photo, match your pose with the camera or invite friends to fill their spots remotely.',
          ],
          [
            Film,
            'Make your reveal',
            'Drag through the years. Save a comparison image or record a vertical film to share.',
          ],
        ] as const
      ).map(([Art, title, text]) => {
        return (
          <div className="step" key={title}>
            <Art />
            <div>
              <strong>{title}</strong>
              <p>{text}</p>
            </div>
          </div>
        )
      })}
      {editing ? (
        <button className="primary" onClick={close}>
          Back to editor
        </button>
      ) : (
        <PickPhoto onPick={start}>
          <Upload />
          Upload a photo
        </PickPhoto>
      )}
    </Dialog>
  )
}
