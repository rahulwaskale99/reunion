import { useEffect, useRef, type ReactNode } from 'react'
import { ArrowUpRight, X } from 'lucide-react'

export function Brand() {
  return (
    <a
      className="brand"
      href="https://github.com/rahulwaskale99"
      target="_blank"
      rel="noopener noreferrer"
    >
      <svg width="21" height="21" viewBox="0 0 24 24" fill="currentColor">
        <path d="M12 .7a11.6 11.6 0 0 0-3.67 22.6c.59.1.8-.25.8-.56l-.02-2.16c-3.27.71-3.96-1.39-3.96-1.39-.54-1.36-1.31-1.72-1.31-1.72-1.07-.73.08-.72.08-.72 1.19.08 1.81 1.22 1.81 1.22 1.05 1.81 2.76 1.29 3.43.99.1-.77.41-1.29.75-1.58-2.61-.3-5.36-1.3-5.36-5.81 0-1.28.46-2.33 1.21-3.16-.12-.3-.52-1.49.12-3.12 0 0 .99-.32 3.24 1.21a11.29 11.29 0 0 1 5.9 0c2.24-1.53 3.23-1.21 3.23-1.21.64 1.63.24 2.82.12 3.12.75.83 1.21 1.88 1.21 3.16 0 4.53-2.76 5.51-5.39 5.81.43.37.8 1.08.8 2.18l-.01 3.18c0 .31.21.67.81.56A11.6 11.6 0 0 0 12 .7Z" />
      </svg>
      waskel_ji <ArrowUpRight size={16} />
    </a>
  )
}
export function Dialog({
  children,
  close,
  label,
  wide = false,
}: {
  children: ReactNode
  close: () => void
  label: string
  wide?: boolean
}) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const el = ref.current!
    el.showModal()
    return () => el.close()
  }, [])
  return (
    <dialog
      aria-label={label}
      className={wide ? 'wide' : ''}
      ref={ref}
      onCancel={(e) => {
        e.preventDefault()
        close()
      }}
      onClick={(e) => {
        if (e.target === ref.current) close()
      }}
    >
      <div className="modal">
        <button className="icon close" aria-label="Close" onClick={close}>
          <X size={20} />
        </button>
        {children}
      </div>
    </dialog>
  )
}
export function PickPhoto({
  onPick,
  children,
  kind = 'primary',
}: {
  onPick: (f: File) => void
  children: ReactNode
  kind?: string
}) {
  const ref = useRef<HTMLInputElement>(null)
  return (
    <>
      <button className={kind} onClick={() => ref.current?.click()}>
        {children}
      </button>
      <input
        ref={ref}
        hidden
        type="file"
        accept="image/jpeg,image/png,image/webp,image/heic,image/avif"
        onChange={(e) => {
          const f = e.target.files?.[0]
          if (f) onPick(f)
          e.target.value = ''
        }}
      />
    </>
  )
}
