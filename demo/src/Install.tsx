import { useState } from 'react'
import { Download, Share, SquarePlus } from 'lucide-react'
import { BottomSheet, Button, Row, go, dispatch, getState, visibleAlerts } from './core'
interface Invite extends Event {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: string }>
}
let prompt: Invite | undefined
export function startApp() {
  window.addEventListener('beforeinstallprompt', (event) => {
    event.preventDefault()
    prompt = event as Invite
  })
  window.addEventListener('appinstalled', () => {
    prompt = undefined
  })
  if (!('serviceWorker' in navigator) || !import.meta.env.PROD) return
  const sw = navigator.serviceWorker
  let hadWorker = !!sw.controller
  let updating = false
  sw.addEventListener('controllerchange', () => {
    if (hadWorker && !updating) {
      updating = true
      location.reload()
    }
    hadWorker = true
  })
  sw.register('./sw.js', { scope: './', updateViaCache: 'none' })
    .then((r) => {
      document.addEventListener('visibilitychange', () => {
        if (!document.hidden) void r.update().catch(() => {})
      })
    })
    .catch(() => {})
  function open(id: string) {
    const n = visibleAlerts(getState()).find((x) => x.id === id)
    if (n) {
      dispatch({ type: 'leerAviso', id })
      go(n.path)
    }
  }
  sw.addEventListener('message', (e) => {
    if (e.data?.id) open(e.data.id)
  })
  const id = new URLSearchParams(location.search).get('aviso')
  if (id) {
    history.replaceState(history.state, '', location.pathname + location.hash)
    open(id)
  }
}
export function Install() {
  const [show, set] = useState(false)
  if (matchMedia('(display-mode: standalone)').matches) return null
  return (
    <>
      <Row title="Instala Atarraya en tu teléfono" icon={<Download />} onClick={() => set(true)} />
      {show && (
        <BottomSheet title="Instalar Atarraya" close={() => set(false)}>
          <p>
            Entra desde la pantalla de inicio. Después de abrir la aplicación puedes seguir trabajando sin
            conexión.
          </p>
          {prompt && (
            <Button
              tone="primary"
              onClick={async () => {
                const invite = prompt!
                await invite.prompt()
                await invite.userChoice
                prompt = undefined
                set(false)
              }}
            >
              Instalar ahora
            </Button>
          )}
          <h3>En iPhone</h3>
          <p>
            Abre esta página en Safari. Toca <Share /> Compartir y luego <SquarePlus /> Añadir a pantalla de
            inicio. Confirma con Añadir.
          </p>
          <h3>En Android</h3>
          <p>En el menú de Chrome elige Instalar aplicación o Añadir a pantalla de inicio.</p>
        </BottomSheet>
      )}
    </>
  )
}
