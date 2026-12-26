import { useSyncExternalStore, useRef, useEffect, useState } from 'react'

const phone = matchMedia('(max-width:1100px)')
export const usePhone = () =>
  useSyncExternalStore(
    (cb) => {
      phone.addEventListener('change', cb)
      return () => phone.removeEventListener('change', cb)
    },
    () => phone.matches,
  )
const saved = new Map<string, unknown>()
export function useRemember<T>(key: string, initial: T) {
  const [value, set] = useState<T>(() => (saved.has(key) ? (saved.get(key) as T) : initial))
  useEffect(() => {
    saved.set(key, value)
  }, [key, value])
  return [value, set] as const
}
const positions = new Map<string, number>()
let current = location.hash,
  depth = 0
export function clearPositions() {
  saved.clear()
  positions.clear()
}
export function rememberPosition() {
  positions.set(current, scrollY)
}
export function restorePosition() {
  current = location.hash
  const target = positions.get(current) ?? 0
  window.scrollTo(0, target)
  if (target) requestAnimationFrame(() => window.scrollTo(0, target))
}
export function back(fallback = 'inicio') {
  if (history.state?.level > 0) history.back()
  else go(fallback)
}
function change(link: string) {
  if (location.hash === link) return
  rememberPosition()
  const next = { level: (history.state?.level ?? 0) + 1 }
  if (history.state?.layer) history.replaceState(next, '', link)
  else history.pushState(next, '', link)
  window.dispatchEvent(new HashChangeEvent('hashchange'))
}
export function go(...path: string[]) {
  change('#' + path.join('/'))
}
export function replaceRoute(...path: string[]) {
  history.replaceState({ level: history.state?.level ?? 0 }, '', '#' + path.join('/'))
  window.dispatchEvent(new HashChangeEvent('hashchange'))
}
export function startNavigation() {
  history.scrollRestoration = 'manual'
  history.replaceState({ level: 0 }, '')
  document.addEventListener('click', (e) => {
    if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button) return
    const href = (e.target as Element).closest('a')?.getAttribute('href')
    if (href?.startsWith('#')) {
      e.preventDefault()
      change(href)
    }
  })
  window.addEventListener('popstate', () => {
    if (location.hash !== current) rememberPosition()
    if (history.state?.layer && !stack.includes(history.state.layer)) history.back()
  })
  const viewport = window.visualViewport
  function resize() {
    document.documentElement.style.setProperty('--view', (viewport?.height ?? innerHeight) + 'px')
    document.documentElement.classList.toggle('typing', !!viewport && innerHeight - viewport.height > 110)
    if (document.activeElement?.matches('input,textarea'))
      document.activeElement.scrollIntoView({ block: 'nearest' })
  }
  resize()
  viewport?.addEventListener('resize', resize)
}
const stack: number[] = []
export function useLayer(close: () => void, routed = false) {
  const action = useRef(close)
  action.current = close
  useEffect(() => {
    if (routed) return
    const layer = ++depth,
      hash = location.hash
    stack.push(layer)
    history.pushState({ level: history.state?.level ?? 0, layer }, '')
    const pop = () => {
      if (stack.at(-1) === layer && history.state?.layer !== layer) action.current()
    }
    window.addEventListener('popstate', pop)
    return () => {
      stack.splice(stack.indexOf(layer), 1)
      window.removeEventListener('popstate', pop)
      queueMicrotask(() => {
        if (history.state?.layer === layer && location.hash === hash) history.back()
      })
    }
  }, [routed])
}
