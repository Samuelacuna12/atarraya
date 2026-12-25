import { useEffect, useId, useRef, useState } from 'react'
import type {
  ReactNode,
  ButtonHTMLAttributes,
  InputHTMLAttributes,
  SelectHTMLAttributes,
  FormEvent,
} from 'react'
import { createPortal } from 'react-dom'
import { CheckCircle2, Search, X, AlertCircle, ChevronRight } from 'lucide-react'
type Content = { children?: ReactNode; className?: string }
export function Button({
  className = '',
  tone = '',
  type = 'button',
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { tone?: 'primary' | 'danger' | 'subtle' | 'ghost' | '' }) {
  return <button type={type} className={'btn ' + tone + ' ' + className} {...props} />
}
export function IconButton({ label, ...props }: ButtonHTMLAttributes<HTMLButtonElement> & { label: string }) {
  return <Button className="icon-btn" tone="ghost" aria-label={label} title={label} {...props} />
}
export function Badge({ children, className = '' }: Content) {
  return <span className={'badge ' + className}>{children}</span>
}
export function Card({ children, className = '' }: Content) {
  return <section className={'card ' + className}>{children}</section>
}
export function Header({ title, subtitle, children }: Content & { title: string; subtitle?: ReactNode }) {
  return (
    <header className="page-title spread">
      <div>
        <h1>{title}</h1>
        {subtitle && <p>{subtitle}</p>}
      </div>
      <div className="row">{children}</div>
    </header>
  )
}
export function Heading({ title, children }: Content & { title: ReactNode }) {
  return (
    <div className="spread heading">
      <h2>{title}</h2>
      {children}
    </div>
  )
}
export function Tabs({ items, active }: { items: Record<string, string>; active: string }) {
  return (
    <nav className="tabs" aria-label="Secciones">
      {Object.entries(items).map(([href, text]) => (
        <a key={href} href={'#' + href} aria-current={active === href ? 'page' : undefined}>
          {text}
        </a>
      ))}
    </nav>
  )
}
export function Empty({ children, title = 'Sin resultados' }: Content & { title?: string }) {
  return (
    <div className="empty">
      <img src="../img/marino-chat.webp" alt="" />
      <h3>{title}</h3>
      {children || 'Prueba con otra búsqueda o quita los filtros.'}
    </div>
  )
}
export function Field({ label, ...p }: InputHTMLAttributes<HTMLInputElement> & { label: string }) {
  return (
    <label className={p.type === 'checkbox' ? 'check' : 'field'}>
      {p.type !== 'checkbox' && label}
      <input {...p} />
      {p.type === 'checkbox' && label}
    </label>
  )
}
export function Select({
  label,
  children,
  ...props
}: SelectHTMLAttributes<HTMLSelectElement> & { label?: string }) {
  const el = <select {...props}>{children}</select>
  return label ? (
    <label className="field">
      {label}
      {el}
    </label>
  ) : (
    el
  )
}
export function Filter({
  value,
  onChange,
  placeholder = 'Buscar',
}: {
  value: string
  onChange: (v: string) => void
  placeholder?: string
}) {
  return (
    <label className="filter">
      <Search />
      <input
        type="search"
        aria-label={placeholder}
        value={value}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value)}
      />
    </label>
  )
}
export function Avatar({ name }: { name: string }) {
  return (
    <span aria-hidden="true" className={'avatar av' + (name.charCodeAt(0) % 6)}>
      {name
        .split(' ')
        .slice(0, 2)
        .map((n) => n[0])
        .join('')}
    </span>
  )
}
export function Row({
  title,
  description,
  icon,
  children,
  onClick,
  href,
}: Content & {
  title: ReactNode
  description?: ReactNode
  icon?: ReactNode
  onClick?: () => void
  href?: string
}) {
  const content = (
    <>
      {icon}
      <span className="grow">
        <strong>{title}</strong>
        {description && <small>{description}</small>}
      </span>
      {children}
      {(onClick || href) && <ChevronRight className="chev" />}
    </>
  )
  return href ? (
    <a href={href} className="list-row">
      {content}
    </a>
  ) : onClick ? (
    <button className="list-row" onClick={onClick}>
      {content}
    </button>
  ) : (
    <div className="list-row">{content}</div>
  )
}
export function Table({
  heads,
  rows,
  empty,
}: {
  heads: string[]
  rows: { key: string; cells: ReactNode[] }[]
  empty?: ReactNode
}) {
  if (!rows.length) return empty || <Empty />
  return (
    <table>
      <thead>
        <tr>
          {heads.map((h) => (
            <th key={h} scope="col">
              {h}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {rows.map((row) => (
          <tr key={row.key}>
            {row.cells.map((cell, i) => (
              <td key={i} data-label={heads[i]}>
                {cell}
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  )
}
export function Modal({
  title,
  children,
  close,
  side = false,
  wide = false,
}: Content & { title: string; close: () => void; side?: boolean; wide?: boolean }) {
  const ref = useRef<HTMLDialogElement>(null),
    id = useId()
  useEffect(() => {
    const el = ref.current!
    el.showModal()
    el.querySelector<HTMLElement>('[data-focus]')?.focus()
    return () => el.close()
  }, [])
  return createPortal(
    <dialog
      ref={ref}
      aria-labelledby={id}
      className={side ? 'drawer' : wide ? 'wide' : ''}
      onCancel={(e) => {
        e.preventDefault()
        close()
      }}
      onClick={(e) => {
        if (e.target === ref.current) close()
      }}
    >
      <div className="sheet">
        <div className="spread sheet-title">
          <h2 id={id}>{title}</h2>
          <IconButton label="Cerrar" onClick={close}>
            <X />
          </IconButton>
        </div>
        {children}
        <Notice />
      </div>
    </dialog>,
    document.body,
  )
}
export function Confirm({ label, children, action }: Content & { label: string; action: () => void }) {
  const [open, set] = useState(false)
  return (
    <>
      <Button tone="danger" onClick={() => set(true)}>
        {label}
      </Button>
      {open && (
        <Modal title={label} close={() => set(false)}>
          <p>{children}</p>
          <div className="row end">
            <Button onClick={() => set(false)}>Cancelar</Button>
            <Button
              tone="danger"
              onClick={() => {
                set(false)
                action()
              }}
            >
              {label}
            </Button>
          </div>
        </Modal>
      )}
    </>
  )
}
export function submit(fn: (data: FormData) => void) {
  return (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    fn(new FormData(e.currentTarget))
  }
}
export const str = (d: FormData, k: string) => String(d.get(k) ?? '').trim()
export function Notice() {
  const [note, set] = useState<{ text: string; error: boolean }>()
  useEffect(() => {
    let timer: number
    const f = (e: Event) => {
      clearTimeout(timer)
      const data = (e as CustomEvent).detail
      set(data)
      if (!data.error) timer = window.setTimeout(() => set(undefined), 2900)
    }
    window.addEventListener('notice', f)
    return () => {
      clearTimeout(timer)
      window.removeEventListener('notice', f)
    }
  }, [])
  return (
    <div role={note?.error ? 'alert' : 'status'} className={'notice ' + (note?.error ? 'bad' : '')}>
      {note && (
        <>
          {note.error ? <AlertCircle /> : <CheckCircle2 />}
          {note.text}
          <IconButton label="Descartar aviso" onClick={() => set(undefined)}>
            <X />
          </IconButton>
        </>
      )}
    </div>
  )
}
