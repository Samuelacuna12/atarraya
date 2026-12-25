import { useSyncExternalStore } from 'react'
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
        s.version === 2 &&
        s.data?.products?.length &&
        s.data?.clients?.length &&
        s.data?.settings &&
        s.data?.events &&
        s.data?.credits &&
        s.data?.adjustments
      )
        return { ...s.data, now: Date.now() }
    }
  } catch {
    memory = true
  }
  return seed()
}
let state = read()
function persist() {
  try {
    localStorage.setItem(key, JSON.stringify({ version: 2, data: state }))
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
  try {
    state = run(state, a, Date.now())
  } catch (e) {
    notify((e as Error).message, true)
    return false
  }
  persist()
  listeners.forEach((f) => f())
  if (success) notify(success)
  return true
}
export function reset() {
  state = seed()
  persist()
  listeners.forEach((f) => f())
  go('inicio')
  notify('Ejemplo restablecido')
}
function hashSubscribe(cb: () => void) {
  window.addEventListener('hashchange', cb)
  return () => window.removeEventListener('hashchange', cb)
}
export const useRoute = () =>
  useSyncExternalStore(hashSubscribe, () => location.hash.slice(1) || 'inicio').split('/')
export function go(...path: string[]) {
  location.hash = path.join('/')
}
setInterval(() => {
  state = { ...state, now: Date.now() }
  listeners.forEach((f) => f())
}, 60000)
