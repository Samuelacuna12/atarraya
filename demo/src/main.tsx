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
  ArrowLeft,
  Plus,
  LayoutGrid,
  MessageCircle,
  ShoppingBag,
  ReceiptText,
  Wallet,
  LogOut,
  Sparkles,
  ArrowLeftRight,
} from 'lucide-react'
import {
  useStore,
  useRoute,
  access,
  IconButton,
  Notice,
  number,
  counters,
  back,
  startNavigation,
  restorePosition,
  usePhone,
  Card,
  Row,
  Empty,
} from './core'
import { Install, startApp } from './Install'
import { Create } from './Create'
import { DailySummary, Preferences } from './Alerts'
import { Decisions } from './Panels'

import { directory, groups, modules } from './modules'
import { Panels } from './Panels'
import type { Panel } from './Panels'
import Home from './Home'
import '@fontsource-variable/urbanist'
import './style.css'
import './phone.css'
startNavigation()
startApp()
function App() {
  const s = useStore(),
    route = useRoute(),
    [path, section] = route,
    phone = usePhone(),
    [creating, create] = useState(false),
    [prefs, edit] = useState(false),
    [panel, set] = useState<Panel>(),
    main = useRef<HTMLElement>(null)
  const visible = access[s.role],
    id = visible.find((x) => x === path),
    Screen = id && modules[id]
  const close = () => set(undefined)
  const { pending, chats, alerts: unread } = counters(s)
  const second = s.role === 'Contador' ? 'facturacion' : 'crm',
    fourth = s.role === 'Dueño' ? 'aprobar' : s.role === 'Contador' ? 'contable' : 'ventas'
  const active = path === second ? second : path === fourth ? fourth : path === 'inicio' ? 'inicio' : 'mas'
  const last = useRef<Record<string, string>>({})
  if (!['avisos', 'nuevo'].includes(path) && section !== 'nuevo')
    last.current[s.role + path] = route.slice(0, path === 'crm' ? 3 : 2).join('/')
  const dest = (k: string) =>
    '#' +
    (k === 'mas'
      ? 'mas'
      : active === k
        ? k === 'ventas'
          ? 'ventas/pedidos'
          : k
        : (last.current[s.role + k] ?? (k === 'ventas' ? 'ventas/pedidos' : k)))
  const title = id
    ? directory[id][0]
    : path === 'mas'
      ? 'Más'
      : path === 'aprobar'
        ? 'Por aprobar'
        : 'Casa Lino'
  useEffect(() => {
    function shortcut(e: KeyboardEvent) {
      if (document.querySelector('dialog[open]')) return
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        set('buscar')
      }
    }
    function navigate() {
      close()
      create(false)
      edit(false)
      restorePosition()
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
    document.title = (title === 'Casa Lino' ? 'Resumen' : title) + ' · Casa Lino | Atarraya'
  }, [title])
  const nav = (
    <nav className="nav" aria-label="Módulos">
      <a href="#inicio" onClick={close} aria-current={path === 'inicio' ? 'page' : undefined}>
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
                <a
                  href={'#' + (phone ? (last.current[s.role + k] ?? k) : k)}
                  key={k}
                  aria-current={id === k ? 'page' : undefined}
                  onClick={close}
                >
                  <Icon />
                  {title}
                  {k === 'crm' && chats > 0 && <span className="counter">{chats}</span>}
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
  // Lo que ve el cliente al escanear un QR o abrir un enlace: sin menús ni avisos del negocio.
  const Public = section === 'publico' ? modules[path as keyof typeof modules] : undefined
  if (Public)
    return (
      <main className="public" id="main" ref={main} tabIndex={-1}>
        <Suspense fallback={<p role="status">Cargando…</p>}>
          <Public />
        </Suspense>
        {history.state?.level > 0 && (
          <button className="public-back" onClick={() => back()}>
            <ArrowLeft />
            Volver a Atarraya
          </button>
        )}
      </main>
    )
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
        {phone ? (
          <div className="appbar">
            {path === 'inicio' ? (
              <button
                className="profile"
                aria-label={
                  'Cambiar de vista · ' + (s.role === 'Dueño' ? 'ER' : s.role === 'Contador' ? 'CM' : 'MT')
                }
                onClick={() => set('cuenta')}
              >
                <span aria-hidden="true" className="avatar">
                  {s.role === 'Dueño' ? 'ER' : s.role === 'Contador' ? 'CM' : 'MT'}
                </span>
              </button>
            ) : (
              <IconButton label="Volver" onClick={() => back()}>
                <ArrowLeft />
              </IconButton>
            )}
            <button className="grow app-title" onClick={() => set('tiendas')}>
              <strong>{title}</strong>
              <small>
                {s.scope === 'Todas' ? 'Todas las sucursales' : s.scope}
                <ChevronDown />
              </small>
            </button>
            <IconButton label="Pregúntale a Marino" onClick={() => set('asistente')}>
              <Sparkles />
            </IconButton>
            <IconButton label="Buscar" onClick={() => set('buscar')}>
              <Search />
            </IconButton>
            <IconButton label={'Notificaciones · ' + unread + ' sin leer'} onClick={() => set('avisos')}>
              <Bell />
              {unread > 0 && <b aria-hidden="true">{unread}</b>}
            </IconButton>
          </div>
        ) : (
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
            <IconButton label={'Notificaciones · ' + unread + ' sin leer'} onClick={() => set('avisos')}>
              <Bell />
              {unread > 0 && (
                <span className="counter" aria-hidden="true">
                  {unread}
                </span>
              )}
            </IconButton>
            <button className="profile" title="Cambiar de vista" onClick={() => set('cuenta')}>
              <span className="sr-text">Cambiar de vista · </span>
              <span aria-hidden="true" className="avatar">
                {s.role === 'Dueño' ? 'ER' : s.role === 'Contador' ? 'CM' : 'MT'}
              </span>{' '}
              <span className="view-name">{s.role}</span>
              <ChevronDown />
            </button>
          </div>
        )}
        <main tabIndex={-1} id="main" ref={main} key={s.scope + s.role + path}>
          <Suspense fallback={<p role="status">Cargando…</p>}>
            {path === 'mas' ? (
              <div className="more-page stack">
                <Card>{nav}</Card>
                <Card>
                  <Row
                    title="Casa Lino"
                    description={s.role + ' · Cambiar de vista'}
                    onClick={() => set('cuenta')}
                  />
                  <Row title="Sucursal" description={s.scope} onClick={() => set('tiendas')} />
                  {s.role === 'Dueño' && (
                    <Row
                      title="Tasa del día"
                      description={number(s.settings.rate) + ' Bs/$'}
                      onClick={() => set('tasa')}
                    />
                  )}
                  <Row title="Preferencias de avisos" onClick={() => edit(true)} />
                  <Install />
                </Card>
              </div>
            ) : path === 'aprobar' && s.role === 'Dueño' ? (
              <Card className="stack">
                <Decisions selected={section} />
              </Card>
            ) : Screen ? (
              <Screen />
            ) : path in modules ? (
              <Empty title="Esta sección es del dueño">
                <a className="btn" href="#inicio">
                  Volver al inicio
                </a>
              </Empty>
            ) : (
              <Home open={set} />
            )}
          </Suspense>
        </main>
      </div>
      {phone && (
        <nav className="bottom" aria-label="Navegación móvil">
          <a href={dest('inicio')} aria-current={active === 'inicio' ? 'page' : undefined}>
            <House />
            Inicio
          </a>
          <a href={dest(second)} aria-current={active === second ? 'page' : undefined}>
            {second === 'crm' ? (
              <>
                <MessageCircle />
                Chats{chats > 0 && <b>{chats}</b>}
              </>
            ) : (
              <>
                <ReceiptText />
                Facturas
              </>
            )}
          </a>
          <button className="create" onClick={() => create(true)}>
            <span>
              <Plus />
            </span>
            Crear
          </button>
          <a href={dest(fourth)} aria-current={active === fourth ? 'page' : undefined}>
            {fourth === 'aprobar' ? (
              <>
                <ClipboardCheck />
                Aprobar{pending > 0 && <b>{pending}</b>}
              </>
            ) : fourth === 'contable' ? (
              <>
                <Wallet />
                Cuentas
              </>
            ) : (
              <>
                <ShoppingBag />
                Pedidos
              </>
            )}
          </a>
          <a href={dest('mas')} aria-current={active === 'mas' ? 'page' : undefined}>
            <LayoutGrid />
            Más
          </a>
        </nav>
      )}
      {creating && <Create close={() => create(false)} />}
      {prefs && <Preferences close={() => edit(false)} />}
      {path === 'inicio' && section === 'cierre' && <DailySummary />}
      <Notice />
      {panel && <Panels key={panel} panel={panel} open={set} close={close} />}
    </>
  )
}
createRoot(document.getElementById('root')!).render(<App />)
