export const day = 86400000
export const dateKey = (time: number) => new Date(time - 4 * 3600000).toISOString().slice(0, 10)
export const localInput = (time: number) => new Date(time - 4 * 3600000).toISOString().slice(0, 16)
export const fromInput = (datetime: string) => Date.parse(datetime + '-04:00')
export const date = (
  time: number,
  options: Intl.DateTimeFormatOptions = { day: 'numeric', month: 'short' },
) => new Date(time).toLocaleString('es-VE', { timeZone: 'America/Caracas', ...options })
export const hour = (time: number) => date(time, { hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })
export const short = (time: number) => date(time) + ' · ' + hour(time)
export const cents = (v: number | string) => Math.round((Number(v) + Number.EPSILON) * 100)
export const number = (v: number) =>
  v.toLocaleString('es-VE', { maximumFractionDigits: 2, minimumFractionDigits: Number.isInteger(v) ? 0 : 2 })
export const money = (v: number) => (v < 0 ? '−' : '') + '$' + number(Math.abs(v) / 100)
export const bolivars = (v: number, rate: number) => 'Bs ' + number(Math.round(v * rate) / 100)
export const normalize = (s: string) =>
  s
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()
export function matches(q: string, ...parts: string[]) {
  return normalize(parts.join(' ')).includes(normalize(q))
}
export const sum = <T>(items: readonly T[], fn: (x: T) => number) => items.reduce((n, x) => n + fn(x), 0)
export function byId<T extends { id: string }>(list: T[], id: string) {
  const obj = list.find((x) => x.id === id)
  if (!obj) throw Error('No encontramos el registro. Vuelve a seleccionarlo.')
  return obj
}
