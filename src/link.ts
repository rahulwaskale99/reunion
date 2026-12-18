import { Peer, type DataConnection } from 'peerjs'
import { localPhoto } from './photos'
const encoder = new TextEncoder()

export const randomKey = () =>
  Array.from(crypto.getRandomValues(new Uint8Array(32)), (n) => n.toString(16).padStart(2, '0')).join('')

async function secret(code: string) {
  const raw = Uint8Array.from(code.match(/../g)!, (x) => parseInt(x, 16))
  const key = await crypto.subtle.importKey('raw', raw, 'AES-GCM', false, ['encrypt', 'decrypt'])
  return {
    async encrypt(text: string) {
      const iv = crypto.getRandomValues(new Uint8Array(12))
      const data = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, encoder.encode(text))
      const packet = new Uint8Array(12 + data.byteLength)
      packet.set(iv)
      packet.set(new Uint8Array(data), 12)
      return packet.buffer
    },
    async decrypt(packet: unknown) {
      // PeerJS reassembles chunked messages as typed views. Preserve their offsets.
      if (ArrayBuffer.isView(packet) && packet.byteLength <= 9_000_000)
        packet = new Uint8Array(packet.buffer, packet.byteOffset, packet.byteLength).slice().buffer
      if (!(packet instanceof ArrayBuffer) || packet.byteLength < 28 || packet.byteLength > 9_000_000)
        throw Error('Invalid photo transfer')
      const clear = await crypto.subtle.decrypt(
        { name: 'AES-GCM', iv: packet.slice(0, 12) },
        key,
        packet.slice(12),
      )
      return new TextDecoder().decode(clear)
    },
  }
}
async function clean(data: string) {
  if (!data.startsWith('data:image/jpeg;base64,')) throw Error('Expected a JPEG')
  const bytes = Uint8Array.from(atob(data.slice(23)), (ch) => ch.charCodeAt(0))
  return localPhoto(new File([bytes], 'shot.jpg', { type: 'image/jpeg' }), 1800)
}
type State = 'starting' | 'waiting' | 'linked' | 'received' | 'failed'
type Handlers = { state: (s: State) => void; photo: (src: string) => void }
export function room(id: string, code: string, events: Handlers, reference?: string) {
  const peer = reference ? new Peer(id) : new Peer()
  const cipher = secret(code)
  let closed = false,
    finished = false,
    channel: DataConnection | undefined
  const fail = () => {
    if (!closed && !finished) events.state('failed')
  }
  let timer = window.setTimeout(fail, 18000)
  const bind = (conn: DataConnection) => {
    conn.on('error', fail)
    conn.on('close', () => {
      if (channel === conn) fail()
    })
    conn.on('data', async (packet) => {
      try {
        if (closed || finished || (channel && channel !== conn)) return
        const key = await cipher
        const message = await key.decrypt(packet)
        if (closed || finished || (channel && channel !== conn)) return
        if (reference && message === 'join' && !channel) {
          channel = conn
          await conn.send(await key.encrypt(reference))
          events.state('linked')
        } else if (!reference && message === 'saved' && channel === conn) {
          finished = true
          events.state('received')
        } else if (channel === conn) {
          const src = await clean(message)
          if (closed || finished) return
          if (reference) {
            finished = true
            await conn.send(await key.encrypt('saved'))
          }
          events.photo(src)
          window.clearTimeout(timer)
          events.state(reference ? 'received' : 'linked')
        }
      } catch {
        conn.close()
        if (!reference || channel === conn) fail()
      }
    })
  }
  peer.on('open', () => {
    if (closed) return
    if (reference) {
      window.clearTimeout(timer)
      events.state('waiting')
    } else {
      const conn = peer.connect(id, { reliable: true })
      channel = conn
      bind(conn)
      conn.on('open', async () => {
        try {
          await conn.send(await (await cipher).encrypt('join'))
        } catch {
          fail()
        }
      })
    }
  })
  peer.on('connection', (conn) => {
    if (reference && !channel && !finished) bind(conn)
    else conn.close()
  })
  peer.on('error', fail)
  return {
    async send(src: string) {
      if (!channel?.open) throw Error('Room closed')
      await channel.send(await (await cipher).encrypt(src))
      timer = window.setTimeout(fail, 20000)
    },
    stop() {
      closed = true
      window.clearTimeout(timer)
      peer.destroy()
    },
  }
}
