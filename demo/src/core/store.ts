import { useSyncExternalStore } from 'react'
import { go, clearPositions } from './navigation'
import { visibleAlerts, resting, defaultPreferences, collect } from './alerts'
import { seed } from './seed'
import { run } from './engine'
import type { State, Action } from './types'
const key = 'atarraya.demo.v2'
let memory = false
function read(): State {
  try {
    const raw = localStorage.getItem(key)
    if (raw) {
      const s = JSON.parse(raw)
      if (
        (s.version === 2 || s.version === 3) &&
        s.data?.products?.length &&
        s.data?.clients?.length &&
        s.data?.settings &&
        s.data?.events &&
        s.data?.credits &&
        s.data?.adjustments
      ) {
        const data: State = s.data
        if (s.version === 2) {
          data.alerts = []
          data.preferences = defaultPreferences()
          const fresh = seed()
          data.people.forEach((p, i) => {
            if (p.salary === [480, 420, 280, 280, 340, 380][i] * 100) p.salary = fresh.people[i].salary
          })
          data.clients.forEach((c) => (c.instagram = c.instagram.replace('.ejemplo', '.vlc')))
          collect(data)
        }
        return run(data, { type: 'reloj' }, Date.now())
      }
    }
  } catch {
    memory = true
  }
  return seed()
}
let state = read()
function persist() {
  try {
    localStorage.setItem(key, JSON.stringify({ version: 3, data: state }))
    memory = false
  } catch {
    memory = true
  }
}
persist()
const listeners = new Set<() => void>()
function subscribe(cb: () => void) {
  listeners.add(cb)
  return () => {
    listeners.delete(cb)
  }
}
export const getState = () => state
export const useStore = () => useSyncExternalStore(subscribe, getState)
export const memoryOnly = () => memory
export const notify = (text: string, error = false) =>
  window.dispatchEvent(new CustomEvent('notice', { detail: { text, error } }))
export function dispatch(a: Action | Action[], success?: string) {
  const prev = state
  try {
    state = run(state, a, Date.now())
  } catch (e) {
    notify((e as Error).message, true)
    return false
  }
  persist()
  listeners.forEach((f) => f())
  const added = visibleAlerts(state).filter(
    (n) => !prev.alerts.some((x) => x.id === n.id) && !n.read.includes(state.role),
  )
  if (added.length && !resting(state)) {
    const n = added.find((x) => x.kind === 'Pago recibido') ?? added[0]
    const text = n.title + (added.length > 1 ? ' · +' + (added.length - 1) : '')
    window.dispatchEvent(new CustomEvent('notice', { detail: { text, path: n.path, id: n.id } }))
    if (
      state.preferences[state.role].system &&
      'Notification' in window &&
      Notification.permission === 'granted' &&
      'serviceWorker' in navigator
    )
      navigator.serviceWorker
        .getRegistration()
        .then((reg) =>
          reg?.showNotification('Casa Lino', {
            body: text,
            data: { path: n.path, id: n.id },
            tag: n.kind,
            icon: new URL('icon-192.png', location.href).href,
          }),
        )
        .catch(() => {})
  } else if (success) notify(success)
  return true
}
export function reset() {
  clearPositions()
  state = seed()
  persist()
  listeners.forEach((f) => f())
  go('inicio')
  notify('Datos restablecidos')
}
function hashSubscribe(cb: () => void) {
  window.addEventListener('hashchange', cb)
  return () => window.removeEventListener('hashchange', cb)
}
export const useRoute = () =>
  useSyncExternalStore(hashSubscribe, () => location.hash.slice(1) || 'inicio').split('/')
window.addEventListener('storage', (e) => {
  if (e.key !== key || !e.newValue) return
  state = read()
  listeners.forEach((update) => update())
})
function tick() {
  const next = run(state, { type: 'reloj' }, Date.now())
  if (next.alerts.length !== state.alerts.length) {
    dispatch({ type: 'reloj' })
    return
  }
  state = next
  listeners.forEach((update) => update())
}
setInterval(tick, 60000)
document.addEventListener('visibilitychange', () => {
  if (!document.hidden) tick()
})
