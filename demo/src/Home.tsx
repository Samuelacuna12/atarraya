import { useState } from 'react'
import {
  ArrowUpRight,
  ArrowRight,
  ChevronRight,
  Layers,
  Wallet,
  PackageOpen,
  ChartSpline,
  Check,
  CalendarClock,
  ShoppingBag,
  Users,
  Route,
  Clock3,
  ReceiptText,
  MessageCircle,
  Gift,
  Store,
  TrendingUp,
} from 'lucide-react'
import {
  go,
  useStore,
  Header,
  Card,
  Heading,
  Button,
  Row,
  Badge,
  Modal,
  Select,
  ProductArt,
  Empty,
  byId,
  date,
  day,
  short,
  number,
  useRemember,
  money,
  sum,
  profit,
  cash,
  receivable,
  restock,
  scoped,
  adStatus,
  payrollTotal,
  stock,
  branches,
  dispatch,
  getState,
  stamps,
  invoice,
  total,
  cost,
  variant,
  access,
  within,
  dateKey,
} from './core'
import type { State, Order, Branch } from './core'
import { directory } from './modules'
import type { Panel } from './Panels'
type Open = { open: (panel: Panel) => void }
export function Events({ all = false, close }: { all?: boolean; close?: () => void }) {
  const s = useStore(),
    events = s.events.filter(
      (e) => access[s.role].includes(e.module) && (!e.branch || within(s.scope, e.branch)),
    )
  return (
    <div className="events">
      {events.slice(0, all ? 50 : 5).map((e) => {
        const [title, Icon] = directory[e.module]
        const path =
          e.module === 'ventas'
            ? 'ventas/pedidos/' + e.ref
            : e.module === 'inventario' && e.ref?.startsWith('L')
              ? 'inventario/productos/' + e.ref
              : e.module === 'crm'
                ? 'crm/bandeja/' + e.ref
                : e.module
        return (
          <a
            key={e.id}
            className="list-row"
            href={'#' + path}
            onClick={() => {
              dispatch({ type: 'leer', id: e.id })
              close?.()
            }}
          >
            <span className="tile">
              <Icon />
            </span>
            <span className="grow">
              <strong>{e.title}</strong>
              <small>
                {title} · {short(e.at)}
              </small>
            </span>
            {!e.read && <i className="dot" title="Sin leer" />}
            <ChevronRight className="chev" />
          </a>
        )
      })}
      {!events.length && <Empty title="Sin actividad">Las novedades aparecerán aquí.</Empty>}
    </div>
  )
}
function Trend() {
  const s = useStore(),
    [period, set] = useRemember('periodo', 7),
    [point, focus] = useState<number>()
  const count = period === 30 ? 10 : 7,
    days = period / count
  const series = (offset: number) =>
    Array.from({ length: count }, (_, i) => profit(s, days, offset + (count - i - 1) * days))
  const current = series(0),
    prev = series(period),
    high = Math.max(...current, ...prev, 1),
    low = Math.min(0, ...current, ...prev)
  const x = (i: number) => (i * 600) / (count - 1),
    y = (n: number) => 122 - ((n - low) * 105) / (high - low)
  function line(data: number[]) {
    return data
      .map((v, i) =>
        i
          ? 'C' +
            (x(i) - x(1) * 0.5) +
            ' ' +
            y(data[i - 1]) +
            ' ' +
            (x(i) - x(1) * 0.5) +
            ' ' +
            y(v) +
            ' ' +
            x(i) +
            ' ' +
            y(v)
          : 'M0 ' + y(v),
      )
      .join(' ')
  }
  const net = profit(s, period),
    before = profit(s, period, period),
    index = point ?? count - 1
  return (
    <div className="trend">
      <div className="spread">
        <span className="row">
          <ChartSpline />
          {period === 7 ? 'Ganancia semanal' : 'Ganancia neta'}
        </span>
        <Select
          aria-label="Periodo de ganancia"
          value={period}
          onChange={(e) => {
            set(+e.target.value)
            focus(undefined)
          }}
        >
          <option value={7}>Últimos 7 días</option>
          <option value={30}>Últimos 30 días</option>
        </Select>
      </div>
      <div className="row baseline">
        <strong>{money(net)}</strong>
        {before > 0 && (
          <span className="delta">
            {net >= before ? '↗' : '↘'} {number(Math.abs(Math.round(((net - before) / before) * 100)))} %
          </span>
        )}
        <span>vs. periodo anterior</span>
      </div>
      <div className="plot" onMouseLeave={() => focus(undefined)}>
        <svg viewBox="0 0 600 130" preserveAspectRatio="none" aria-hidden="true">
          <defs>
            <linearGradient id="fill" x2="0" y2="1">
              <stop stopColor="#b2e6ff" stopOpacity=".5" />
              <stop offset="1" stopColor="#b2e6ff" stopOpacity=".01" />
            </linearGradient>
          </defs>
          {[20, 55, 90, 125].map((n) => (
            <path key={n} d={'M0 ' + n + 'H600'} stroke="#ffffff29" strokeDasharray="3 4" />
          ))}
          <path d={line(prev)} fill="none" stroke="#bdcfff" strokeWidth="2" strokeDasharray="5 6" />
          <path d={line(current) + ' L600 130 H0Z'} fill="url(#fill)" />
          <path
            d={line(current)}
            stroke="white"
            fill="none"
            strokeWidth="3"
            vectorEffect="non-scaling-stroke"
          />
          <path
            d={'M' + x(index) + ' ' + y(current[index]) + 'V130'}
            stroke="#ffffffa1"
            strokeDasharray="3 3"
          />
        </svg>
        {current.map((v, i) => {
          const d = date(s.now - (count - i - 1) * days * day, { day: 'numeric', month: 'short' })
          return (
            <button
              key={i}
              style={{ left: (i * 100) / (count - 1) + '%', top: y(v) / 1.3 + '%' }}
              aria-label={d + ' · ' + money(v)}
              onFocus={() => focus(i)}
              onBlur={() => focus(undefined)}
              onMouseEnter={() => focus(i)}
              onClick={() => focus(i)}
              className={index === i ? 'chosen' : ''}
            >
              {point === i && <span>{money(v)}</span>}
            </button>
          )
        })}
      </div>
      <div className="spread axis">
        {current.map((_, i) => (
          <span key={i}>
            {date(
              s.now - (count - i - 1) * days * day,
              period === 7 ? { weekday: 'short' } : { day: 'numeric' },
            )}
          </span>
        ))}
      </div>
    </div>
  )
}
function Tour({ close }: { close: () => void }) {
  const s = useStore(),
    [step, set] = useState(0),
    [id, identify] = useState(''),
    [initial, remember] = useState(0)
  const o = s.orders.find((x) => x.id === id)
  const p = o
    ? byId(s.products, o.lines[0].sku.split(':')[0])
    : s.products.find((x) => stock(s, x.id, s.scope) > 0)
  const c = scoped(s, s.clients).find((x) => x.consent) ?? s.clients.find((x) => x.consent) ?? s.clients[0]
  if (!p)
    return (
      <Modal title="Sin existencia" close={close}>
        <a href="#inventario/comprador" onClick={close}>
          Reponer productos
        </a>
      </Modal>
    )
  const target = o ? byId(s.clients, o.client) : c
  const sku = o?.lines[0].sku ?? p.variants.map((v) => p.id + ':' + v).find((k) => stock(s, k, s.scope) > 0)!
  const branch: Branch = o?.branch ?? branches.find((b) => within(s.scope, b) && stock(s, sku, b))!
  const ad = s.ads.find((a) => a.product === p.id && adStatus(s, a) === 'Activa')
  const details = o ? tourDetails(s, o, initial) : []
  const scenes = [
    ['CRM', 'Llega una consulta', MessageCircle],
    ['Ventas', 'Prepara el pedido', ShoppingBag],
    ['Cobro', 'Confirma el pago', Wallet],
    ['Facturación', 'Factura emitida', ReceiptText],
    ['Inventario', 'Existencia actualizada', Store],
    ['Contable y equipo', 'Ganancia y comisión', TrendingUp],
    ['Marketing', 'La siguiente compra', Gift],
  ] as const
  const [area, title, Icon] = scenes[step]
  const next = () => {
    if (step === 0) {
      const channel = target.phone ? 'WhatsApp' : 'Instagram'
      if (
        !dispatch([
          {
            type: 'mensaje',
            value: {
              client: target.id,
              kind: 'Cliente',
              channel,
              text: '¿Tienen ' + p.name + ' en ' + variant(sku) + '?',
            },
          },
          {
            type: 'crearPedido',
            value: {
              client: target.id,
              branch,
              seller: target.owner,
              ad: ad?.id,
              source: channel,
              stage: 'Contacto',
              lines: [{ sku, qty: 1 }],
            },
          },
        ])
      )
        return
      identify(getState().orders[0].id)
      remember(stock(s, sku))
    }
    if (step === 1 && !dispatch({ type: 'etapa', id, stage: 'Pedido' })) return
    if (
      step === 2 &&
      !dispatch({ type: 'registrarPago', id, parts: [{ method: 'Efectivo', amount: total(s, o!) }] })
    )
      return
    if (step === 6) {
      close()
      location.hash = 'ventas/pedidos/' + id
      return
    }
    set(step + 1)
  }
  return (
    <Modal title="La línea completa" close={close}>
      <div className="progress">
        {scenes.map(([name], i) => (
          <i key={name} className={i <= step ? 'on' : ''} />
        ))}
      </div>
      <div className="row">
        <Icon />
        <strong>
          {step + 1} de 7 · {area}
        </strong>
      </div>
      <div className="tour inset stack">
        {step === 6 ? (
          <img src="../img/marino-celebra.webp" width="120" alt="" />
        ) : (
          <ProductArt p={p} variant={sku} size={110} />
        )}
        <h2>{title}</h2>
        <p>
          {step === 0
            ? target.name +
              ' pregunta por ' +
              p.name +
              ' en ' +
              variant(sku) +
              '. Quedan ' +
              stock(s, sku, branch) +
              ' en ' +
              branch +
              '.'
            : details[step]}
        </p>
        <Badge>{money(o ? total(s, o) : p.price)}</Badge>
      </div>
      <small>
        {step < 3
          ? 'El pedido y el pago quedarán guardados en Casa Lino.'
          : 'Puedes anular esta venta desde el pedido.'}
      </small>
      <Button tone="primary" onClick={next}>
        {
          [
            'Registrar contacto',
            'Crear pedido',
            'Confirmar pago',
            'Ver existencia',
            'Ver las cuentas',
            'Ver recompra',
            'Abrir pedido',
          ][step]
        }
        <ArrowRight />
      </Button>
    </Modal>
  )
}
function tourDetails(s: State, o: Order, previous: number) {
  const f = invoice(s, o),
    comm = s.commissions.find((c) => c.order === o.id)?.amount ?? 0,
    r = s.reminders.find((x) => x.order === o.id)
  return [
    '',
    o.id +
      ' · ' +
      byId(s.clients, o.client).name +
      ' · ' +
      o.branch +
      '. ' +
      (o.ad ? 'Origen · ' + byId(s.ads, o.ad).name : 'Venta directa'),
    o.id + ' está listo. Cobra en efectivo para activar los demás módulos.',
    f?.id + ' · ' + f?.rate + ' Bs/$.',
    variant(o.lines[0].sku) +
      ' pasó de ' +
      previous +
      ' a ' +
      stock(s, o.lines[0].sku) +
      ' unidades entre las dos tiendas.',
    money(total(s, o) - cost(o) - comm) +
      ' de ganancia después de costos y ' +
      money(comm) +
      ' de comisión. ' +
      s.entries.filter((e) => e.ref === o.id).length +
      ' asientos registrados.',
    stamps(s, o.client) +
      ' sellos acumulados. ' +
      (r ? 'Recompra prevista para el ' + date(r.due) + '.' : 'Sin permiso para avisos.'),
  ]
}
export default function Home({ open }: Open) {
  const s = useStore(),
    owner = s.role === 'Dueño',
    seller = s.role === 'Vendedor',
    [activity, showActivity] = useState(false),
    [tour, setTour] = useState(false)
  const stockList = restock(s),
    need = sum(stockList, (x) => x.total)
  const pending = s.approvals.filter((a) => a.status === 'Pendiente')
  const pay = s.payrolls.find((p) => !p.paidAt)
  const tasks = s.tasks
    .filter(
      (t) =>
        !t.done && t.kind !== 'Tarea' && (!t.client || within(s.scope, byId(s.clients, t.client).branch)),
    )
    .sort((a, b) => a.due - b.due)
  const orders = scoped(s, s.orders),
    today = orders.filter((o) => o.stage === 'Pagado' && dateKey(o.paidAt!) === dateKey(s.now))
  const campaigns = s.ads.filter((a) => adStatus(s, a) === 'Activa')
  return (
    <>
      <Header
        title="Resumen de tu empresa"
        subtitle={
          'Casa Lino · ' + date(s.now, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })
        }
      >
        {owner && (
          <Button tone="primary" onClick={() => setTour(true)}>
            <Route />
            Ver la línea completa
          </Button>
        )}
        {seller && (
          <a className="btn primary" href="#ventas/nuevo">
            Nueva venta
          </a>
        )}
      </Header>
      <div className="dashboard">
        <div className="card figures">
          {seller ? (
            <div className="trend seller">
              <h2>Ventas de hoy</h2>
              <strong>{money(sum(today, (o) => total(s, o)))}</strong>
              <p>{today.length} pedidos pagados</p>
            </div>
          ) : (
            <Trend />
          )}
          <div className="fig-row">
            {!seller ? (
              <button onClick={() => go('contable')}>
                <span>
                  <Wallet />
                  Caja
                </span>
                <b>{money(cash(s))}</b>
              </button>
            ) : (
              <a href="#crm/agenda">
                <span>
                  <CalendarClock />
                  Agenda
                </span>
                <b>{tasks.length}</b>
              </a>
            )}
            <a href="#ventas/pendientes">
              <span>
                <ReceiptText />
                Por cobrar
              </span>
              <b>{money(receivable(s))}</b>
            </a>
            <a href={seller ? '#inventario/productos' : '#inventario/comprador'}>
              <span>
                <PackageOpen />
                Por reponer
              </span>
              <b>
                {stockList.length} <small>productos</small>
              </b>
            </a>
          </div>
        </div>
        <Card className="decisions">
          <Heading title={owner ? 'Decide hoy' : 'Para hoy'}>
            <Clock3 />
          </Heading>
          <Row
            icon={
              <span className="tile amber">
                <PackageOpen />
              </span>
            }
            title={stockList.length ? 'Reponer ' + stockList.length + ' productos' : 'Revisar inventario'}
            description={
              seller
                ? 'Ver tallas y colores'
                : stockList.length
                  ? 'Compra sugerida · ' + money(need)
                  : 'Sin faltantes'
            }
            href={seller ? '#inventario/productos' : '#inventario/comprador'}
          />
          {owner &&
            pending
              .slice(0, 2)
              .map((a) => (
                <Row
                  key={a.id}
                  icon={
                    <span className={'tile ' + (a.kind === 'Nómina' ? 'mint' : 'lavender')}>
                      {a.kind === 'Nómina' ? <Users /> : <Layers />}
                    </span>
                  }
                  title={a.title}
                  description={
                    a.kind === 'Nómina' && pay
                      ? money(payrollTotal(s, pay)) + ' · ' + pay.people.length + ' personas'
                      : a.kind + ' · Por aprobar'
                  }
                  href={'#aprobar/' + a.id}
                />
              ))}
          {!owner && (
            <Row
              icon={
                <span className="tile mint">
                  <ReceiptText />
                </span>
              }
              title="Revisar cobros"
              description={money(receivable(s)) + ' pendientes'}
              href="#ventas/pendientes"
            />
          )}
          {s.role !== 'Contador' && tasks[0] && (
            <Row
              href={'#crm/agenda/' + tasks[0].id}
              icon={
                <span className="tile rose">
                  <CalendarClock />
                </span>
              }
              title={tasks[0].title}
              description={tasks[0].kind + ' · ' + short(tasks[0].due)}
            />
          )}
          {owner && (
            <Button tone="ghost" onClick={() => open('aprobar')}>
              Ver solicitudes ({pending.length}) <ArrowRight />
            </Button>
          )}
        </Card>
        <Card>
          <Heading
            title={
              <span className="row">
                <i className="live" />
                Actividad reciente
              </span>
            }
          >
            {activity && (
              <Modal title="Actividad reciente" side close={() => showActivity(false)}>
                <Events all close={() => showActivity(false)} />
              </Modal>
            )}
            <Button tone="ghost" onClick={() => showActivity(true)}>
              Ver todo <ArrowUpRight />
            </Button>
          </Heading>
          <Events />
        </Card>
        <div className="stack">
          <button className="ask-card" onClick={() => open('asistente')}>
            <span>
              <b>Pregúntale a tu negocio</b>
              <span>
                Hablar con Marino <ArrowRight />
              </span>
            </span>
            <img src="../img/marino-chat.webp" alt="" />
          </button>
          <Card>
            <Heading title="En marcha" />
            <Row icon={<ShoppingBag />} title="Ventas de hoy" href="#ventas/hoy">
              {today.length}
            </Row>
            {owner && (
              <Row icon={<TrendingUp />} title="Campañas activas" onClick={() => go('anuncios')}>
                {campaigns.length}
              </Row>
            )}
            {s.role !== 'Contador' && (
              <Row icon={<Check />} title="Promesas abiertas" href="#crm/agenda">
                {tasks.filter((t) => t.kind === 'Promesa').length}
              </Row>
            )}
            {!seller && (
              <Row icon={<Users />} title="Nómina" onClick={() => go('equipo', 'nomina')}>
                {pay ? money(payrollTotal(s, pay)) : 'Al día'}
              </Row>
            )}
          </Card>
        </div>
      </div>
      {tour && <Tour close={() => setTour(false)} />}
    </>
  )
}
