import { useEffect, useState } from 'react'
import { Bookmark, Film, PenLine, Trash2, Upload } from 'lucide-react'
import { Dialog, PickPhoto } from './common'
import { list, forget, type Memory } from './memory'
import { Reveal } from './Reveal'

export function Album({ start, edit }: { start: (f: File) => void; edit: (m: Memory) => void }) {
  const [all, set] = useState<Memory[]>([]),
    [loaded, ready] = useState(false),
    [error, warn] = useState('')
  const [selected, remove] = useState<Memory>()
  const [show, reveal] = useState<Memory[]>([])
  useEffect(() => {
    list()
      .then(set)
      .catch(() => warn('Local storage is unavailable in this browser.'))
      .finally(() => ready(true))
  }, [])
  const timeline = all.filter((m) => m.now).sort((a, b) => Number(a.from) - Number(b.from))
  return (
    <section className="album">
      <div className="section-title">
        <div>
          <div className="kicker">On this device</div>
          <h2>My memories</h2>
        </div>
        <div className="actions">
          {timeline.length > 1 && (
            <button className="secondary" onClick={() => reveal(timeline)}>
              <Film />
              Timeline
            </button>
          )}
          <PickPhoto onPick={start}>
            <Upload />
            New memory
          </PickPhoto>
        </div>
      </div>
      <p className="hint">Stored only in this browser. Export a copy before clearing site data.</p>
      {error && <p role="alert">{error}</p>}
      {loaded && !error && !all.length && (
        <div className="empty">
          <Bookmark />
          <h2>Your album starts here</h2>
          <p>Save a draft or a finished reunion to revisit it here.</p>
          <PickPhoto onPick={start}>
            <Upload />
            Upload a photo
          </PickPhoto>
        </div>
      )}
      <div className="collection">
        {all.map((m) => (
          <article key={m.id}>
            <button className="saved" onClick={() => (m.now ? reveal([m]) : edit(m))}>
              <img src={m.then} alt="" />
              {m.now && <img className="after" src={m.now} alt="" />}
              <span className="stamp old">{m.now ? m.from + ' — ' + m.to : 'Draft'}</span>
            </button>
            <div className="caption">
              <div className="writing">
                <span>{m.title || 'Untitled'}</span>
              </div>
              <button className="icon" aria-label="Edit memory" onClick={() => edit(m)}>
                <PenLine />
              </button>
              <button className="icon" aria-label="Delete memory" onClick={() => remove(m)}>
                <Trash2 />
              </button>
            </div>
          </article>
        ))}
      </div>
      {selected && (
        <Dialog label="Delete memory" close={() => remove(undefined)}>
          <h2>Delete this memory?</h2>
          <p>“{selected.title}” will be removed from this browser. This can’t be undone.</p>
          <div className="actions">
            <button className="secondary" onClick={() => remove(undefined)}>
              Cancel
            </button>
            <button
              className="secondary"
              onClick={() =>
                forget(selected.id)
                  .then(() => {
                    set(all.filter((m) => m !== selected))
                    remove(undefined)
                  })
                  .catch(() => {
                    warn('Unable to delete this memory.')
                    remove(undefined)
                  })
              }
            >
              Delete
            </button>
          </div>
        </Dialog>
      )}
      {show.length > 0 && <Reveal pairs={show} play close={() => reveal([])} />}
    </section>
  )
}
