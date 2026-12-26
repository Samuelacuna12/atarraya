import { Children, useEffect, useId, useRef, useState } from 'react'
import type { ReactNode, ComponentProps } from 'react'
import { ArrowLeft, ArrowRight, Printer, Send, Sparkles } from 'lucide-react'
import { Button, IconButton, Modal, Field, Select, Empty, Table, Notice } from './ui'
import { useStore } from './store'
import { usePhone } from './navigation'
import { scoped } from './selectors'
import { money, number } from './format'

export { Notice as Notification }
export function AIPrice() {
  return (
    <small className="ai-price">
      <Sparkles />
      Función con IA. Se cobra aparte. Precio por confirmar
    </small>
  )
}
export function BottomSheet(p: Omit<ComponentProps<typeof Modal>, 'side'>) {
  return <Modal {...p} />
}
export function Steps({
  labels,
  children,
  phoneOnly = false,
}: {
  labels: string[]
  children: ReactNode
  phoneOnly?: boolean
}) {
  const phone = usePhone(),
    [index, set] = useState(0),
    ref = useRef<HTMLDivElement>(null)
  const show = !phoneOnly || phone
  const items = Children.toArray(children)
  const step = Math.min(index, items.length - 1)
  function next() {
    const el = ref.current?.querySelector<HTMLInputElement>('[data-step]:not([hidden]) :invalid')
    if (el) {
      el.reportValidity()
      return
    }
    set(step + 1)
  }
  useEffect(() => {
    const root = ref.current
    if (!root || !show) return
    const dialog = root.closest('dialog')
    if (dialog) dialog.scrollTop = 0
    const form = root.closest('form')
    if (!form) return
    const handler = (event: Event) => {
      if (step < items.length - 1) {
        event.preventDefault()
        event.stopPropagation()
        next()
      }
    }
    form.addEventListener('submit', handler, true)
    const enter = (e: KeyboardEvent) => {
      if (e.key === 'Enter' && step < items.length - 1 && e.target instanceof HTMLInputElement) {
        e.preventDefault()
        next()
      }
    }
    form.addEventListener('keydown', enter)
    return () => {
      form.removeEventListener('submit', handler, true)
      form.removeEventListener('keydown', enter)
    }
  }, [step, show, items.length])
  if (!show) return <>{children}</>
  return (
    <div className="steps stack" ref={ref}>
      <div className="spread">
        <strong aria-live="polite">{labels[step]}</strong>
        <small>
          {step + 1} de {items.length}
        </small>
      </div>
      <progress max={items.length} value={step + 1} />
      {items.map((item, i) => (
        <div key={i} data-step={i} hidden={i !== step} className="stack">
          {item}
        </div>
      ))}
      <div className="step-buttons row">
        {step > 0 && (
          <Button onClick={() => set(step - 1)}>
            <ArrowLeft />
            Atrás
          </Button>
        )}
        {step < items.length - 1 && (
          <Button tone="primary" onClick={next}>
            Continuar
            <ArrowRight />
          </Button>
        )}
      </div>
    </div>
  )
}
export function SwipeActions({
  label,
  onAction,
  children,
  icon,
}: {
  label: string
  onAction: () => void
  children: ReactNode
  icon?: ReactNode
}) {
  const start = useRef([0, 0]),
    [dx, set] = useState(0)
  return (
    <div className="swipe">
      <div
        className="swipe-body"
        style={{ transform: 'translateX(' + dx + 'px)' }}
        onTouchStart={(e) => {
          start.current = [e.touches[0].clientX, e.touches[0].clientY]
        }}
        onTouchMove={(e) => {
          const x = e.touches[0].clientX - start.current[0],
            y = e.touches[0].clientY - start.current[1]
          if (Math.abs(x) > Math.abs(y) * 1.5) set(Math.max(-145, Math.min(0, x)))
        }}
        onTouchEnd={() => {
          if (dx < -95) onAction()
          set(0)
        }}
        onTouchCancel={() => set(0)}
      >
        {children}
      </div>
      <button
        type="button"
        title={label}
        aria-label={label}
        className={dx < -35 ? 'revealed' : ''}
        onClick={onAction}
      >
        {icon}
        {(!icon || dx < -35) && label}
      </button>
    </div>
  )
}
type ListRow = {
  key: string
  title: ReactNode
  description?: ReactNode
  value: ReactNode
  icon?: ReactNode
  href?: string
  onClick?: () => void
  action?: { label: string; onAction: () => void; icon?: ReactNode }
}
export function AdaptiveList({
  rows,
  desktop,
  empty,
}: {
  rows: ListRow[]
  desktop?: ComponentProps<typeof Table>
  empty?: ReactNode
}) {
  const phone = usePhone()
  if (!phone && desktop) return <Table {...desktop} />
  if (!rows.length) return empty ?? <Empty />
  return (
    <div className="adaptive">
      {rows.map((r) => {
        const content = (
          <>
            {r.icon}
            <span className="grow">
              <b>{r.title}</b>
              <small>{r.description}</small>
            </span>
            <strong>{r.value}</strong>
          </>
        )
        const item = r.href ? (
          <a href={r.href}>{content}</a>
        ) : r.onClick ? (
          <button type="button" onClick={r.onClick}>
            {content}
          </button>
        ) : (
          <div>{content}</div>
        )
        return (
          <div key={r.key} className="adaptive-row">
            {r.action ? <SwipeActions {...r.action}>{item}</SwipeActions> : item}
          </div>
        )
      })}
    </div>
  )
}
type ChartProps = {
  label: string
  data: { label: string; value: number }[]
  format?: (v: number) => string
  onSelect?: (i: number) => void
}
function Chart({
  label,
  data,
  format = number,
  onSelect,
  mode,
}: ChartProps & { mode: 'bar' | 'line' | 'donut' }) {
  const [point, select] = useState(0),
    index = Math.min(point, data.length - 1)
  if (!data.length) return <Empty />
  const colors = ['#1230e0', '#6084fc', '#162964', '#579da5', '#b1c6fd', '#7285ac']
  const max = Math.max(0, ...data.map((d) => d.value)),
    min = Math.min(0, ...data.map((d) => d.value)),
    sum = data.reduce((n, d) => n + Math.max(0, d.value), 0)
  const x = (i: number) => ((i + 0.5) * 300) / data.length,
    y = (n: number) => 101 - ((n - min) * 94) / (max - min || 1)
  function choose(i: number) {
    select(i)
    onSelect?.(i)
  }
  let offset = 0
  return (
    <figure className="kit-chart" aria-label={label}>
      <figcaption>
        {label} ·{' '}
        <strong aria-live="polite">
          {data[index].label} {format(data[index].value)}
        </strong>
      </figcaption>
      <svg viewBox="0 0 300 110" aria-hidden="true">
        {mode === 'line' && (
          <polyline
            fill="none"
            stroke="var(--blue)"
            strokeWidth={2}
            points={data.map((d, i) => x(i) + ',' + y(d.value)).join(' ')}
          />
        )}
        {data.map((d, i) => {
          const length = (Math.max(0, d.value) * 100) / (sum || 1),
            start = offset
          offset += length
          return mode === 'donut' ? (
            <circle
              key={i}
              cx="150"
              cy="55"
              r="40"
              fill="none"
              transform="rotate(-90 150 55)"
              pathLength={100}
              strokeWidth={i === index ? 21 : 16}
              stroke={colors[i % colors.length]}
              strokeDasharray={length + ' ' + (100 - length)}
              strokeDashoffset={-start}
              onClick={() => choose(i)}
            />
          ) : (
            <g key={i}>
              {mode === 'line' ? (
                <circle cx={x(i)} cy={y(d.value)} r={index === i ? 5 : 3} fill="var(--blue)" />
              ) : (
                <rect
                  x={x(i) - 92 / data.length}
                  width={184 / data.length}
                  y={Math.min(y(d.value), y(0))}
                  rx="3"
                  height={Math.abs(y(d.value) - y(0))}
                  fill={i === index ? '#1230e0' : '#98b3ff'}
                />
              )}
              <rect
                x={x(i) - 150 / data.length}
                y={0}
                width={300 / data.length}
                height={110}
                fill="transparent"
                onClick={() => choose(i)}
              />
            </g>
          )
        })}
      </svg>
      <div className="chart-keys">
        {data.map((d, i) => (
          <button
            key={i}
            type="button"
            onClick={() => choose(i)}
            aria-pressed={i === index}
            aria-label={d.label + ' ' + format(d.value)}
          >
            {mode === 'donut' && <i style={{ background: colors[i % colors.length] }} />}
            {d.label}
          </button>
        ))}
      </div>
    </figure>
  )
}
export const BarChart = (p: ChartProps) => <Chart mode="bar" {...p} />
export const LineChart = (p: ChartProps) => <Chart mode="line" {...p} />
export const DonutChart = (p: ChartProps) => <Chart mode="donut" {...p} />
export function Chat({
  messages,
  onSend,
  placeholder = 'Mensaje',
}: {
  messages: { id: string; mine: boolean; text: string }[]
  onSend: (v: string) => void
  placeholder?: string
}) {
  const log = useRef<HTMLDivElement>(null)
  useEffect(() => {
    log.current!.scrollTop = log.current!.scrollHeight
  }, [messages.length])
  return (
    <div className="kit-chat">
      <div tabIndex={0} role="log" ref={log}>
        {messages.map((m) => (
          <p className={m.mine ? 'mine' : ''} key={m.id}>
            {m.text}
          </p>
        ))}
      </div>
      <form
        onSubmit={(e) => {
          e.preventDefault()
          const input = e.currentTarget.elements.namedItem('message') as HTMLInputElement
          if (input.value.trim()) {
            onSend(input.value.trim())
            input.value = ''
          }
        }}
      >
        <input name="message" placeholder={placeholder} aria-label={placeholder} enterKeyHint="send" />
        <IconButton type="submit" label="Enviar">
          <Send />
        </IconButton>
      </form>
    </div>
  )
}
export function EditorTools({ children }: { children: ReactNode }) {
  return (
    <div className="editor-tools" role="group" aria-label="Herramientas">
      {children}
    </div>
  )
}
export function PhoneFrame({ children }: { children: ReactNode }) {
  return <div className="phone-frame">{children}</div>
}
export function PrintDocument({ children, invoice = false }: { children: ReactNode; invoice?: boolean }) {
  const id = useId()
  return (
    <>
      <article id={id} className="print-document">
        {children}
        {invoice && (
          <footer>
            <small>Sin validez fiscal</small>
          </footer>
        )}
      </article>
      <Button
        onClick={() => {
          const root = document.createElement('div')
          root.className = 'print-copy'
          root.append(document.getElementById(id)!.cloneNode(true))
          document.body.append(root)
          try {
            window.print()
          } finally {
            root.remove()
          }
        }}
      >
        <Printer />
        Imprimir
      </Button>
    </>
  )
}
function save(blob: Blob, name: string) {
  const a = document.createElement('a')
  a.href = URL.createObjectURL(blob)
  a.download = name
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 30000)
}
export function exportCSV(name: string, rows: (string | number)[][]) {
  const csv = rows
    .map((row) =>
      row
        .map(
          (v) =>
            '"' +
            (typeof v === 'string' && /^[\s]*[=@+\-]/.test(v) ? "'" : '') +
            String(v).replaceAll('"', '""') +
            '"',
        )
        .join(','),
    )
    .join('\r\n')
  save(new Blob(['\uFEFF', csv], { type: 'text/csv;charset=utf-8' }), name + '.csv')
}
export function exportPNG(name: string, canvas: HTMLCanvasElement) {
  return new Promise<void>((resolve, reject) =>
    canvas.toBlob((b) => {
      if (!b) return reject(Error('No se pudo exportar la imagen.'))
      save(b, name + '.png')
      resolve()
    }, 'image/png'),
  )
}
export function DatePicker(p: ComponentProps<typeof Field>) {
  return <Field type="date" {...p} />
}
export function ClientPicker(p: ComponentProps<typeof Select>) {
  const s = useStore()
  return (
    <Select label="Cliente" name="client" {...p}>
      {scoped(s, s.clients).map((c) => (
        <option value={c.id} key={c.id}>
          {c.name}
        </option>
      ))}
    </Select>
  )
}
export function ProductPicker(p: ComponentProps<typeof Select>) {
  const s = useStore()
  return (
    <Select label="Producto" name="product" {...p}>
      {s.products.map((c) => (
        <option value={c.id} key={c.id}>
          {c.name} · {money(c.price)}
        </option>
      ))}
    </Select>
  )
}
