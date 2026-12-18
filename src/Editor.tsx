import { type Ref, useImperativeHandle, useEffect, useRef, useState, lazy, Suspense } from 'react'
import {
  ArrowLeft,
  ArrowRight,
  Bookmark,
  Camera as Lens,
  Check,
  ImagePlus,
  Move,
  Plus,
  ScanFace,
  Trash2,
  UserPlus,
  Users,
  Wallpaper,
} from 'lucide-react'
import { Camera } from './Camera'
import { PickPhoto, Dialog } from './common'
import { clamp, image, localPhoto } from './photos'
import { type Memory, type Slot, slot, cutout, panels, composite, save } from './memory'
import { Reveal } from './Reveal'
const Invite = lazy(() => import('./Invite').then((m) => ({ default: m.Invite })))

type Props = { initial: Memory; leave: (back?: boolean) => void; ref: Ref<{ exit: () => void }> }
export function Editor({ initial, leave, ref: editorRef }: Props) {
  const [m, set] = useState(initial)
  const [target, select] = useState(initial.slots[0].id)
  const [tool, open] = useState<'camera' | 'invite' | 'reveal' | 'exit' | ''>('')
  const [ref, guide] = useState(''),
    [preview, show] = useState(''),
    [showOld, toggle] = useState(true)
  const [scanning, scan] = useState(false),
    [feedback, say] = useState(''),
    [error, warn] = useState(''),
    [dirty, change] = useState(!initial.saved)
  const [working, busy] = useState(false)
  const frame = useRef<HTMLDivElement>(null)
  const back = useRef<boolean | undefined>(undefined)

  function askLeave(studio?: boolean) {
    back.current = studio
    if (dirty) open('exit')
    else leave(studio)
  }
  useImperativeHandle(editorRef, () => ({ exit: () => askLeave(undefined) }))
  const isGroup = m.mode === 'group'
  const parts = panels(m),
    selected = parts.find((p) => p.person.id === target) || parts[0]
  const person = selected.person
  const complete = parts.every((p) => p.person.photo)
  const valid = m.title.trim() && /^\d{4}$/.test(m.from) && /^\d{4}$/.test(m.to)
  const update = (patch: Partial<Memory>) => {
    set((old) => ({ ...old, ...patch, now: '' }))
    change(true)
    warn('')
  }
  function adjust(patch: Partial<Slot>, id = person.id) {
    if (isGroup) update({ slots: m.slots.map((s) => (s.id === id ? { ...s, ...patch } : s)) })
    else update({ whole: { ...m.whole, ...patch } })
  }
  useEffect(() => {
    let ignore = false
    const t = window.setTimeout(() => {
      composite(m, 1120)
        .then((src) => {
          if (!ignore) show(src)
        })
        .catch(() => {
          if (!ignore) warn('Couldn’t render this image.')
        })
    }, 25)
    return () => {
      ignore = true
      clearTimeout(t)
    }
  }, [m.then, m.whole, m.slots, m.mode])
  useEffect(() => {
    if (!dirty) return
    const protect = (e: BeforeUnloadEvent) => {
      e.preventDefault()
      e.returnValue = true
    }
    window.addEventListener('beforeunload', protect)
    return () => window.removeEventListener('beforeunload', protect)
  }, [dirty])
  async function detect() {
    scan(true)
    try {
      const [vision, img] = await Promise.all([import('./vision'), image(m.then)])
      const people = await vision.locate(img)
      if (people.length) {
        const found = people.map((p) => slot(p.x, clamp(p.y - 0.23, 0.06, 0.9)))
        update({ slots: found })
        select(found[0].id)
        say(people.length + ' found. Drag pins to adjust each spot.')
      } else say('No clear faces found. Place the pins by hand.')
    } catch {
      say('Auto-detection unavailable. Place the pins by hand.')
    } finally {
      scan(false)
    }
  }
  function mode(group: boolean) {
    if (isGroup === group) return
    update({ mode: group ? 'group' : 'whole' })
    toggle(true)
    if (group && !feedback && !initial.saved && !m.slots.some((s) => s.photo)) detect()
  }
  function add() {
    say('Drag each pin to the right spot.')
    const ordered = [0, ...parts.map((p) => p.person.x), 1]
    let lo = 0,
      hi = 0
    for (let i = 1; i < ordered.length; i++) {
      if (ordered[i] - ordered[i - 1] > hi - lo) {
        lo = ordered[i - 1]
        hi = ordered[i]
      }
    }
    const next = slot((hi + lo) / 2)
    update({ slots: [...m.slots, next] })
    select(next.id)
    toggle(true)
  }
  function remove() {
    say('Drag each pin to the right spot.')
    const slots = m.slots.filter((s) => s.id !== person.id)
    update({ slots })
    select(slots[0].id)
    toggle(true)
  }
  function take(src: string) {
    adjust({ photo: src, zoom: 1, dx: 0, dy: 0 })
    open('')
    toggle(false)
  }
  async function upload(file: File) {
    open('')
    busy(true)
    try {
      take(await localPhoto(file, isGroup ? 1700 : 2400))
    } catch (e) {
      warn((e as Error).message)
    } finally {
      busy(false)
    }
  }
  async function share(method: 'camera' | 'invite') {
    try {
      guide(cutout(await image(m.then), m, person.id))
      open(method)
    } catch {
      warn('Could not prepare this spot. Move its pin and retry.')
    }
  }
  async function store() {
    await save({ ...m, now: complete ? m.now || (await composite(m)) : '' })
    change(false)
  }
  async function reveal() {
    if (!valid) {
      warn('Add a title and enter two four-digit years.')
      return
    }
    busy(true)
    try {
      const now = await composite(m)
      set({ ...m, now })
      open('reveal')
    } catch {
      warn('Couldn’t make your reveal. Try a smaller photo.')
    } finally {
      busy(false)
    }
  }
  const index = parts.indexOf(selected) + 1
  return (
    <section className="editor">
      <div className="section-title">
        <button className="text-btn" onClick={() => askLeave(!initial.saved)}>
          <ArrowLeft />
          {initial.saved ? 'My memories' : 'Studio'}
        </button>
        <button
          className="text-btn"
          disabled={!dirty || working || scanning}
          onClick={() =>
            store().catch(() => warn('Device storage full or unavailable. Export a copy instead.'))
          }
        >
          {dirty ? <Bookmark /> : <Check />}
          {dirty ? 'Save memory' : 'Saved on this device'}
        </button>
      </div>
      <div className="workspace">
        <section className="canvas-side">
          <div className="fields">
            <input
              className="title-input"
              aria-label="Memory title"
              maxLength={45}
              placeholder="Name your memory"
              value={m.title}
              onChange={(e) => update({ title: e.target.value })}
            />
            <input
              aria-label="Original year"
              className="year"
              inputMode="numeric"
              maxLength={4}
              value={m.from}
              onChange={(e) => update({ from: e.target.value.replace(/\D/g, '') })}
            />
            <ArrowRight size={17} />
            <input
              aria-label="New year"
              className="year"
              inputMode="numeric"
              maxLength={4}
              value={m.to}
              onChange={(e) => update({ to: e.target.value.replace(/\D/g, '') })}
            />
          </div>
          <div className="mat">
            <div
              ref={frame}
              className="picture"
              style={{ aspectRatio: m.aspect, width: 'min(100%, ' + m.aspect * 57 + 'dvh)' }}
            >
              <img
                src={showOld ? m.then : preview || m.then}
                draggable={false}
                alt={showOld ? 'Then' : 'Now'}
              />
              {isGroup &&
                parts.map(({ person: p, left, width }, i) => (
                  <div key={p.id}>
                    <span
                      className={'region ' + (p === person ? 'chosen' : '')}
                      style={{ left: left * 100 + '%', width: width * 100 + '%' }}
                    />
                    {showOld && (
                      <button
                        className={'pin ' + (p === person ? 'selected' : '')}
                        aria-label={'Move person ' + (i + 1)}
                        style={{ left: p.x * 100 + '%', top: p.y * 100 + '%' }}
                        onPointerDown={(e) => {
                          e.currentTarget.setPointerCapture(e.pointerId)
                          select(p.id)
                        }}
                        onPointerMove={(e) => {
                          if (!e.currentTarget.hasPointerCapture(e.pointerId)) return
                          const rect = frame.current!.getBoundingClientRect()
                          const x = clamp(
                            (e.clientX - rect.left) / rect.width,
                            (parts[i - 1]?.person.x ?? -0.03) + 0.055,
                            (parts[i + 1]?.person.x ?? 1.03) - 0.055,
                          )
                          adjust({ x, y: clamp((e.clientY - rect.top) / rect.height, 0.04, 0.96) }, p.id)
                        }}
                        onKeyDown={(e) => {
                          const dir = ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].indexOf(e.key)
                          if (dir < 0) return
                          e.preventDefault()
                          adjust(
                            dir < 2
                              ? {
                                  x: clamp(
                                    p.x + (dir ? 1 : -1) * 0.02,
                                    (parts[i - 1]?.person.x ?? -0.03) + 0.055,
                                    (parts[i + 1]?.person.x ?? 1.03) - 0.055,
                                  ),
                                }
                              : { y: clamp(p.y + (dir === 2 ? -1 : 1) * 0.02, 0.04, 0.96) },
                            p.id,
                          )
                        }}
                        onClick={() => select(p.id)}
                      >
                        {i + 1}
                      </button>
                    )}
                  </div>
                ))}
            </div>
          </div>
          <div className="switcher">
            <button aria-pressed={showOld} onClick={() => toggle(true)}>
              Then · {m.from}
            </button>
            <button aria-pressed={!showOld} onClick={() => toggle(false)}>
              Now · {m.to}
            </button>
          </div>
        </section>
        <aside>
          <div className="kicker">Reunion studio</div>
          <h2>Recreate the shot</h2>
          <div className="modes">
            <button aria-pressed={!isGroup} disabled={scanning} onClick={() => mode(false)}>
              <Wallpaper />
              One photo
            </button>
            <button aria-pressed={isGroup} disabled={scanning} onClick={() => mode(true)}>
              <Users />
              With friends
            </button>
          </div>
          {isGroup ? (
            <>
              <p className="hint" role="status">
                {scanning
                  ? 'Finding faces on this device…'
                  : feedback || 'Each pin has its own vertical strip. Drag pins to align them.'}
              </p>
              <div className="slots">
                {parts.map(({ person: p }, i) => (
                  <button
                    key={p.id}
                    aria-pressed={p === person}
                    aria-label={'Person ' + (i + 1)}
                    onClick={() => select(p.id)}
                  >
                    {p.photo ? <Check size={16} /> : i + 1}
                  </button>
                ))}
                <button
                  className="icon"
                  disabled={scanning || parts.length >= 8}
                  onClick={add}
                  aria-label="Add person"
                >
                  <Plus />
                </button>
                <button
                  className="icon"
                  aria-label="Remove selected person"
                  disabled={scanning || parts.length === 1}
                  onClick={remove}
                >
                  <Trash2 />
                </button>
              </div>
              <h3>
                Person {index}{' '}
                <small>
                  {parts.filter((p) => p.person.photo).length} of {parts.length} ready
                </small>
              </h3>
            </>
          ) : (
            <p className="hint">Use a recent photo or line up with the original through your camera.</p>
          )}
          <fieldset disabled={working || scanning} className="tools">
            <PickPhoto kind="secondary" onPick={upload}>
              <ImagePlus />
              {person.photo ? 'Replace photo' : 'Add photo'}
            </PickPhoto>
            <button className="secondary" onClick={() => share('camera')}>
              <Lens />
              Camera
            </button>
            {isGroup && (
              <button className="secondary span" onClick={() => share('invite')}>
                <UserPlus />
                Invite friend
              </button>
            )}
          </fieldset>
          {person.photo ? (
            <div className="adjust">
              <h3>
                <Move size={16} />
                Adjust framing
              </h3>
              {(['zoom', 'dx', 'dy'] as const).map((k, i) => (
                <label key={k} className="slider">
                  {['Zoom', 'Horizontal', 'Vertical'][i]}
                  <input
                    type="range"
                    min={i ? -0.5 : 1}
                    max={i ? 0.5 : 3}
                    step={0.01}
                    value={person[k]}
                    onChange={(e) => {
                      adjust({ [k]: +e.target.value })
                      toggle(false)
                    }}
                  />
                </label>
              ))}
            </div>
          ) : (
            isGroup && (
              <p className="hint">
                <ScanFace size={15} /> Choose one person per strip, left to right.
              </p>
            )
          )}
          {error && <p role="alert">{error}</p>}
          <button className="primary finish" disabled={!complete || working} onClick={reveal}>
            {working ? 'Preparing…' : 'Reveal memory'}
            <ArrowRight />
          </button>
        </aside>
      </div>
      {tool === 'camera' && (
        <Camera reference={ref} close={() => open('')} upload={upload} take={take} />
      )}
      {tool === 'invite' && (
        <Suspense fallback={<p>Opening invite…</p>}>
          <Invite reference={ref} close={() => open('')} take={take} />
        </Suspense>
      )}
      {tool === 'reveal' && <Reveal pairs={[m]} play close={() => open('')} save={store} />}
      {tool === 'exit' && (
        <Dialog label="Unsaved memory" close={() => open('')}>
          <h2>Keep this memory?</h2>
          <p>Save a draft in this browser so you can finish it later.</p>
          <div className="actions">
            <button
              className="primary"
              onClick={() =>
                store()
                  .then(() => leave(back.current))
                  .catch(() => {
                    open('')
                    warn('Unable to save this draft.')
                  })
              }
            >
              Save and leave
            </button>
            <button className="secondary" onClick={() => leave(back.current)}>
              Discard changes
            </button>
          </div>
        </Dialog>
      )}
    </section>
  )
}
