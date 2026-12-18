import { lazy, Suspense, useState, useRef } from 'react'
import { Brand, Dialog } from './common'
import { Home, Guide } from './Home'
import { sample, localPhoto, image, type Pair } from './photos'
import { create, type Memory } from './memory'
import { Editor } from './Editor'
import { Album } from './Album'
import { Reveal } from './Reveal'
const Invite = lazy(() => import('./Invite').then((m) => ({ default: m.Invite })))
const invitation = /^#join=([0-9a-f-]{36})\.([0-9a-f]{64})$/.exec(location.hash)?.slice(1)

export function App() {
  const editor = useRef<{ exit: () => void }>(null),
    destination = useRef('Studio')
  const [page, go] = useState('Studio'),
    [guide, show] = useState(false)
  const [demo, preview] = useState<{ pair: Pair; play: boolean }>()
  const [editing, edit] = useState<Memory>()
  const [error, warn] = useState(''),
    [working, busy] = useState(false),
    [join, invite] = useState(invitation)
  function open(m: Memory) {
    destination.current = page
    edit(m)
    window.scrollTo(0, 0)
  }
  async function load(fn: () => Promise<void>) {
    busy(true)
    try {
      await fn()
    } catch (e) {
      warn((e as Error).message)
    } finally {
      busy(false)
    }
  }
  function start(file: File) {
    show(false)
    load(async () => {
      const src = await localPhoto(file)
      const img = await image(src)
      const aspect = img.width / img.height
      if (aspect < 0.25 || aspect > 4)
        throw Error('Try a less extreme crop. Portrait, landscape and square photos work best.')
      open(create(src, aspect))
    })
  }
  function navigate(name: string) {
    if (name === 'How it works') {
      show(true)
      return
    }
    if (editing) {
      destination.current = name
      editor.current?.exit()
      return
    }
    go(name)
    window.scrollTo(0, 0)
  }
  return (
    <>
      <header>
        <div className="wrap bar">
          <button className="logo" onClick={() => navigate('Studio')}>
            <img width="50" height="44" src="mark.svg" alt="" />
            Reunion
          </button>
          <nav>
            {['Studio', 'My memories', 'How it works'].map((x) => (
              <button
                key={x}
                className={x === (editing ? 'Studio' : page) ? 'current' : ''}
                onClick={() => navigate(x)}
              >
                {x}
              </button>
            ))}
          </nav>
          <Brand />
        </div>
      </header>
      <main
        className="wrap"
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          e.preventDefault()
          if (!editing && e.dataTransfer.files[0]) start(e.dataTransfer.files[0])
        }}
      >
        {editing ? (
          <Editor
            ref={editor}
            initial={editing}
            leave={(back) => {
              go(back === undefined ? destination.current : back ? 'Studio' : 'My memories')
              edit(undefined)
              window.scrollTo(0, 0)
            }}
          />
        ) : page === 'Studio' ? (
          <Home
            start={start}
            preview={(id, play) => load(async () => preview({ pair: await sample(id), play }))}
          />
        ) : (
          <Album start={start} edit={open} />
        )}
      </main>
      <footer className="wrap">
        <span>
          Built by <Brand />
        </span>
        <a href="https://github.com/rahulwaskale99/reunion" target="_blank" rel="noopener noreferrer">
          View source ↗
        </a>
      </footer>
      {guide && (
        <Guide
          start={editing ? () => show(false) : start}
          close={() => show(false)}
          editing={!!editing}
        />
      )}
      {demo && <Reveal pairs={[demo.pair]} play={demo.play} close={() => preview(undefined)} />}
      {join && (
        <Suspense fallback={<p>Opening invite…</p>}>
          <Invite
            incoming={join}
            close={() => {
              invite(undefined)
              history.replaceState(null, '', location.pathname)
            }}
          />
        </Suspense>
      )}
      {error && (
        <Dialog label="Photo error" close={() => warn('')}>
          <h2>Couldn’t open photo</h2>
          <p role="alert">{error}</p>
        </Dialog>
      )}
      {working && (
        <div className="loader" role="status">
          Preparing photo…
        </div>
      )}
    </>
  )
}
