import { useEffect, useRef, useState } from 'react'
import { Camera as Lens, Copy, Share2, Download, Link2, Send, Upload, Check } from 'lucide-react'
import { Dialog, PickPhoto } from './common'
import { localPhoto, download } from './photos'
import { Camera } from './Camera'
import { randomKey, room } from './link'

type Props = { incoming?: string[]; reference?: string; take?: (s: string) => void; close: () => void }
export function Invite({ incoming, reference, take, close }: Props) {
  const [[id, code]] = useState(() => incoming || [crypto.randomUUID(), randomKey()])
  const [status, state] = useState('idle'),
    [attempt, retry] = useState(0)
  const [ref, setRef] = useState(reference),
    [photo, select] = useState(''),
    [camera, show] = useState(false)
  const [copied, mark] = useState(false),
    [warning, error] = useState('')
  const link = useRef<ReturnType<typeof room> | null>(null)
  const url = location.href.split('#')[0] + '#join=' + id + '.' + code
  const host = !!reference
  useEffect(() => {
    if (!attempt) return
    state('starting')
    let connection: ReturnType<typeof room>
    try {
      connection = room(
        id,
        code,
        { state, photo: (src) => (host ? select(src) : setRef(src)) },
        reference,
      )
      link.current = connection
    } catch {
      state('failed')
      return
    }
    return () => connection.stop()
  }, [attempt])
  async function upload(f: File) {
    show(false)
    try {
      select(await localPhoto(f, 1600))
      error('')
    } catch (e) {
      error((e as Error).message)
    }
  }
  return (
    <Dialog close={close} label="Private invite">
      <div className="kicker">Private invite</div>
      <h2>{host ? 'Invite a friend' : 'Join the reunion'}</h2>
      {ref && (
        <div className="two-photos">
          <img src={ref} alt="Shared pose reference" />
          {photo && <img src={photo} alt="New contribution" />}
        </div>
      )}
      {status === 'idle' && (
        <>
          <p>
            {host
              ? 'Share only this crop. Check who else is visible before inviting a friend.'
              : 'A friend wants to recreate an old photo with you. Connect to see your part of the picture.'}
          </p>
          <p>
            Keep both tabs open. This uses PeerJS signaling and an encrypted WebRTC connection. Your
            network address may be visible to your peer. Only share the link with someone you trust.
          </p>
        </>
      )}
      {['idle', 'failed'].includes(status) && (
        <>
          {status === 'failed' && (
            <p role="alert">
              Couldn’t connect. Keep the invite open on both devices or exchange the photo files
              directly.
            </p>
          )}
          <button className="primary" onClick={() => retry(attempt + 1)}>
            <Link2 />
            {status === 'failed'
              ? 'Retry connection'
              : host
                ? 'Create private link'
                : 'Connect to friend'}
          </button>
        </>
      )}
      {status === 'starting' && <p role="status">Connecting…</p>}
      {host && status === 'waiting' && (
        <>
          <p>Send this one-use link privately. Keep this window open while your friend joins.</p>
          <input
            aria-label="Invite link"
            className="field"
            value={url}
            onFocus={(e) => e.target.select()}
            readOnly
          />
          <button
            className="primary"
            onClick={async () => {
              try {
                await navigator.clipboard.writeText(url)
                mark(true)
              } catch {
                error('Select the link above and copy it manually.')
              }
            }}
          >
            {copied ? <Check /> : <Copy />}
            {copied ? 'Copied' : 'Copy invite link'}
          </button>
          {typeof navigator.share === 'function' && (
            <button
              className="text-btn"
              onClick={() => navigator.share({ title: 'Join my Reunion', url }).catch(() => {})}
            >
              <Share2 size={16} />
              Share privately
            </button>
          )}
        </>
      )}
      {host && status === 'linked' && <p role="status">Friend connected. Waiting for a photo…</p>}
      {!host && status === 'linked' && (
        <>
          <p>Match the pose, then check your photo before sending.</p>
          <div className="actions">
            <PickPhoto kind="secondary" onPick={upload}>
              <Upload />
              Upload
            </PickPhoto>
            <button className="secondary" onClick={() => show(true)}>
              <Lens />
              Camera
            </button>
          </div>
          {photo && (
            <button
              className="primary"
              onClick={async () => {
                state('sending')
                try {
                  await link.current!.send(photo)
                } catch {
                  state('failed')
                }
              }}
            >
              <Send />
              Send photo
            </button>
          )}
        </>
      )}
      {status === 'sending' && <p>Sending…</p>}
      {status === 'received' && (
        <>
          <p>
            {host
              ? 'Photo received. Use this shot in the selected spot?'
              : 'Photo delivered. You can close this window.'}
          </p>
          <button className="primary" onClick={() => (host ? take!(photo) : close())}>
            <Check />
            {host ? 'Use photo' : 'Done'}
          </button>
        </>
      )}
      {((host && ref) || photo) && (
        <button
          className="text-btn"
          onClick={() =>
            download(host ? ref! : photo, host ? 'reunion-reference.jpg' : 'reunion-reply.jpg')
          }
        >
          <Download size={16} />
          {host ? 'Download reference instead' : 'Download photo'}
        </button>
      )}
      {warning && <p role="alert">{warning}</p>}
      {camera && ref && (
        <Camera
          reference={ref}
          close={() => show(false)}
          upload={upload}
          take={(src) => {
            select(src)
            show(false)
          }}
        />
      )}
    </Dialog>
  )
}
