import type { ReactNode } from 'react'
import type { ModuleId, State } from './types'
import { dispatch } from './store'
import { qr, qrPath } from './qr'

export const extra = <T,>(s: State, module: ModuleId, key: string, fallback: T) =>
  (s.extras[module + '.' + key] as T | undefined) ?? fallback
export const setExtra = (module: ModuleId, key: string, value: unknown, message?: string) =>
  dispatch({ type: 'extra', module, key, value }, message)

export type Metric = { label: string; value: ReactNode; hint?: ReactNode; href?: string; alert?: boolean }
export function Metrics({ items }: { items: Metric[] }) {
  return (
    <section className="card metrics">
      {items.map((m) => {
        const body = (
          <>
            <span>{m.label}</span>
            <b>{m.value}</b>
            {m.hint && <small className={m.alert ? 'warn' : ''}>{m.hint}</small>}
          </>
        )
        return m.href ? (
          <a key={m.label} href={m.href}>
            {body}
          </a>
        ) : (
          <div key={m.label}>{body}</div>
        )
      })}
    </section>
  )
}
export function Meter({ value, max = 100, label }: { value: number; max?: number; label: string }) {
  const n = max > 0 ? Math.max(0, Math.min(100, (value * 100) / max)) : 0
  return (
    <span
      className="meter"
      role="meter"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={max}
      aria-valuenow={value}
    >
      <i style={{ width: n + '%' }} />
    </span>
  )
}
export function QR({ text, size = 180 }: { text: string; size?: number }) {
  const n = qr(text).length
  return (
    <svg
      className="qr"
      role="img"
      aria-label="Código QR"
      width={size}
      height={size}
      viewBox={'-4 -4 ' + (n + 8) + ' ' + (n + 8)}
      shapeRendering="crispEdges"
    >
      <rect x="-4" y="-4" width={n + 8} height={n + 8} fill="#fff" />
      <path d={qrPath(text)} fill="#0a1552" />
    </svg>
  )
}
export async function copyText(text: string) {
  try {
    await navigator.clipboard.writeText(text)
    return true
  } catch {
    return false
  }
}
export const percent = (part: number, whole: number) => (whole ? Math.round((part * 100) / whole) : 0)

export function Segment<T extends string>({
  value,
  onChange,
  options,
  label,
}: {
  value: T
  onChange: (v: T) => void
  options: readonly (readonly [T, ReactNode])[]
  label: string
}) {
  return (
    <div className="segment" role="group" aria-label={label}>
      {options.map(([k, text]) => (
        <button key={k} type="button" aria-pressed={k === value} onClick={() => onChange(k)}>
          {text}
        </button>
      ))}
    </div>
  )
}
