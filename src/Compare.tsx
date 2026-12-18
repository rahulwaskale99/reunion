import { useEffect, useRef, useState } from 'react'
import { ChevronLeft, ChevronRight, Maximize2, MoveHorizontal, Pause, Play } from 'lucide-react'
import { ease, scenes, type Pair } from './photos'

type Props = { pair?: Pair; id?: number; play?: boolean; open?: () => void; home?: boolean }

export function PrintImage({ id, after = false }: { id: number; after?: boolean }) {
  const s = scenes[id]
  return (
    <img
      draggable={false}
      alt=""
      src={s.asset}
      style={{
        position: 'absolute',
        height: '201%',
        width: 100.6 * s.columns + '%',
        maxWidth: 'none',
        left: -(100.6 * s.column + 0.3) + '%',
        top: after ? '-100.5%' : '-.5%',
      }}
    />
  )
}

export function Compare({ pair, id = 0, play = false, open, home = false }: Props) {
  const scene = pair || scenes[id]
  const [position, move] = useState(id === 0 ? 52 : 50)
  const [playing, setPlaying] = useState(play)
  const request = useRef(0)
  const elapsed = useRef(0)
  useEffect(() => {
    if (!playing) return
    const start = performance.now() - elapsed.current
    const frame = (time: number) => {
      elapsed.current = Math.max(0, time - start)
      const t = (elapsed.current % 9600) / 9600
      move(100 * (1 - ease((t - 0.1) * 3) + ease((t - 0.6) * 3)))
      request.current = requestAnimationFrame(frame)
    }
    request.current = requestAnimationFrame(frame)
    return () => cancelAnimationFrame(request.current)
  }, [playing])
  return (
    <div className={'print ' + (home ? 'landing-print' : '')}>
      {home && <div className="tape" />}
      <div className="split" style={{ aspectRatio: home ? '1.49' : scene.aspect }}>
        <div className="frame" style={{ aspectRatio: scene.aspect }}>
          {pair ? <img src={pair.now} alt="Recreated photo" /> : <PrintImage id={id} after />}
        </div>
        <div className="clip" style={{ clipPath: 'inset(0 ' + (100 - position) + '% 0 0)' }}>
          <div className="frame" style={{ aspectRatio: scene.aspect }}>
            {pair ? <img src={pair.then} alt="Original photo" /> : <PrintImage id={id} />}
          </div>
        </div>
        <span className="stamp old" style={{ opacity: position < 19 ? 0 : 1 }}>
          {scene.from}
        </span>
        <span className="stamp new" style={{ opacity: position > (home ? 81 : 70) ? 0 : 1 }}>
          {scene.to}
        </span>
        <span className="line" style={{ left: position + '%' }}>
          {!playing && (
            <b>
              <ChevronLeft />
              <ChevronRight />
            </b>
          )}
        </span>
        <input
          className="scrubber"
          type="range"
          aria-label="Drag to compare years"
          value={position}
          min="0"
          max="100"
          step=".1"
          onPointerDown={() => setPlaying(false)}
          onChange={(e) => {
            setPlaying(false)
            move(+e.target.value)
          }}
        />
      </div>
      <div className="caption">
        <div className="writing">
          <span>{scene.title}</span>
          <svg
            width="29"
            height="27"
            viewBox="0 0 35 32"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.6"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M16 28C-10 7 5-4 15 13C19-1 35-1 30 10Q27 18 16 28L15 30" />
          </svg>
        </div>
        <button
          className="compare-btn"
          onClick={() => setPlaying(!playing)}
          aria-label={playing ? 'Pause comparison' : 'Play comparison'}
        >
          {playing ? <Pause size={17} /> : home ? <MoveHorizontal size={19} /> : <Play size={17} />}
          <span>{playing ? 'Pause' : home ? 'Drag to compare' : 'Play'}</span>
        </button>
        {open && (
          <button aria-label="Expand photo" className="icon expand" onClick={open}>
            <Maximize2 size={19} />
          </button>
        )}
      </div>
    </div>
  )
}
