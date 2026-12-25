import { Suspense, useState, useEffect, useRef } from 'react'
import { createRoot } from 'react-dom/client'
import {
  Bell,
  Search,
  ChevronsUpDown,
  ChevronDown,
  House,
  Settings,
  Store,
  ClipboardCheck,
  Menu,
  LogOut,
  Sparkles,
  ArrowLeftRight,
} from 'lucide-react'
import { useStore, useRoute, access, IconButton, Notice, within, memoryOnly, number } from './core'
import type { ModuleId } from './core'
import { directory, groups, modules } from './modules'
import { Panels, Overview } from './Panels'
import type { Panel } from './Panels'
import Home from './Home'
import '@fontsource-variable/urbanist'
import './style.css'
function App() {
  const s = useStore(),
    [path] = useRoute(),
    [panel, set] = useState<Panel>(),
    main = useRef<HTMLElement>(null)
  const visible = access[s.role],
    id = visible.find((x) => x === path),
    Screen = id && modules[id]
  const close = () => set(undefined)
  const pending = s.approvals.filter((a) => a.status === 'Pendiente').length,
    unread = s.events.filter(
      (e) => !e.read && visible.includes(e.module) && (!e.branch || within(s.scope, e.branch)),
    ).length
  useEffect(() => {
    function shortcut(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        set('buscar')
      }
    }
    function navigate() {
      close()
      window.scrollTo(0, 0)
      main.current?.focus({ preventScroll: true })
    }
    window.addEventListener('keydown', shortcut)
    window.addEventListener('hashchange', navigate)
    return () => {
      window.removeEventListener('keydown', shortcut)
      window.removeEventListener('hashchange', navigate)
    }
  }, [])
  useEffect(() => {
    document.title = (id ? directory[id][0] : 'Resumen') + ' · Casa Lino | Atarraya'
  }, [id])
  const nav = (
    <nav className="nav" aria-label="Módulos">
      <a href="#inicio" onClick={close} aria-current={!id ? 'page' : undefined}>
        <House />
        Inicio
      </a>
      {groups.map(([name, ids]) => {
        const list = ids.filter((x) => visible.includes(x))
        return list.length ? (
          <div key={name}>
            <h3>{name}</h3>
            {list.map((k) => {
              const [title, Icon] = directory[k]
              return (
                <a href={'#' + k} key={k} aria-current={id === k ? 'page' : undefined} onClick={close}>
                  <Icon />
                  {title}
                  {k === 'crm' && s.clients.some((x) => x.unread) && (
                    <span className="counter">{s.clients.filter((x) => x.unread).length}</span>
                  )}
                </a>
              )
            })}
          </div>
        ) : null
      })}
      {s.role === 'Dueño' && (
        <button onClick={() => set('ajustes')}>
          <Settings />
          Ajustes
        </button>
      )}
      <a href="../">
        <LogOut />
        Cerrar sesión
      </a>
    </nav>
  )
  const mobile = ['crm', 'ventas', 'inventario'].filter((k) => visible.includes(k as ModuleId)) as ModuleId[]
  return (
    <>
      <a
        className="skip btn"
        href="#main"
        onClick={(e) => {
          e.preventDefault()
          main.current?.focus()
        }}
      >
        Saltar al contenido
      </a>
      <aside className="rail">
        <a className="logo" href="#inicio">
          <img width="152" alt="Atarraya" src="../marca/atarraya-horizontal-cobalto.svg" />
        </a>
        <button className="company" onClick={() => set('tiendas')}>
          <span className="monogram">CL</span>
          <span className="grow">
            <b>Casa Lino</b>
            <small>Valencia, VE</small>
          </span>
          <ChevronsUpDown />
        </button>
        {nav}
        <button className="marino" onClick={() => set('asistente')}>
          <img src="../img/marino-chat.webp" alt="" />
          Pregúntale a Marino
          <Sparkles />
        </button>
      </aside>
      <div className="shell">
        <div className="topbar">
          <button className="searchbox" aria-label="Buscar en Atarraya ⌘ K" onClick={() => set('buscar')}>
            <Search />
            <span>Buscar en Atarraya</span>
            <kbd>⌘ K</kbd>
          </button>
          <span className="spacer" />
          <button
            className="branch"
            onClick={() => set('tiendas')}
            aria-label={'Sucursal · ' + (s.scope === 'Todas' ? 'Todas las sucursales' : s.scope)}
          >
            <Store />
            <span>{s.scope === 'Todas' ? 'Todas las sucursales' : s.scope}</span>
            <ChevronDown />
          </button>
          {s.role === 'Dueño' ? (
            <button
              aria-label={'Tasa del día · ' + number(s.settings.rate) + ' Bs/$'}
              className="rate"
              onClick={() => set('tasa')}
            >
              <ArrowLeftRight />
              {number(s.settings.rate)} Bs/$
            </button>
          ) : (
            <span className="rate">{number(s.settings.rate)} Bs/$</span>
          )}
          {s.role === 'Dueño' && (
            <button onClick={() => set('aprobar')}>
              <ClipboardCheck />
              <span className="approval-label">Por aprobar</span> <span className="counter">{pending}</span>
            </button>
          )}
          <IconButton label="Notificaciones" onClick={() => set('avisos')}>
            <Bell />
            {unread > 0 && <i className="dot" />}
          </IconButton>
          <button className="profile" title="Cambiar de vista" onClick={() => set('cuenta')}>
            <span className="sr-text">Cambiar de vista · </span>
            <span className="avatar">
              {s.role === 'Dueño' ? 'ER' : s.role === 'Contador' ? 'CM' : 'MT'}
            </span>{' '}
            <span className="view-name">{s.role}</span>
            <ChevronDown />
          </button>
        </div>
        <div className="trial">
          <i />
          Versión de prueba · Datos de ejemplo{memoryOnly() ? ' · Solo en memoria' : ''}
        </div>
        <main tabIndex={-1} id="main" ref={main} key={s.scope + s.role + (id ?? '')}>
          <Suspense fallback={<p role="status">Cargando…</p>}>
            {Screen ? <Screen /> : id ? <Overview id={id} open={set} /> : <Home open={set} />}
          </Suspense>
        </main>
      </div>
      <nav className="bottom" aria-label="Navegación móvil">
        <a href="#inicio" aria-current={!id ? 'page' : undefined}>
          <House />
          Inicio
        </a>
        {mobile.map((k) => {
          const [name, Icon] = directory[k]
          return (
            <a href={'#' + k} key={k} aria-current={id === k ? 'page' : undefined}>
              <Icon />
              {name}
            </a>
          )
        })}
        <button onClick={() => set('asistente')}>
          <Sparkles />
          Marino
        </button>
        <button onClick={() => set('menú')}>
          <Menu />
          Menú
        </button>
      </nav>
      <Notice />
      {panel && <Panels key={panel} panel={panel} open={set} close={close} nav={nav} />}
    </>
  )
}
createRoot(document.getElementById('root')!).render(<App />)
