import { useState } from 'react'
import { Check, ArrowRight, Settings, LogOut, Search } from 'lucide-react'
import {
  useStore,
  dispatch,
  reset,
  Modal,
  Button,
  Select,
  Field,
  Row,
  Badge,
  Empty,
  Confirm,
  submit,
  str,
  Header,
  Card,
  Heading,
  ProductArt,
  byId,
  stock,
  profit,
  cash,
  receivable,
  restock,
  stamps,
  short,
  normalize,
  matches,
  money,
  number,
  sum,
  bolivars,
  day,
  dateKey,
  total,
  library,
  scoped,
  adStatus,
  adProfit,
  pageStatus,
  payrollTotal,
  access,
  branches,
  go,
} from './core'
import type { State, Approval, ModuleId, Role, Scope, Settings as Config } from './core'
import { directory } from './modules'
import { Events } from './Home'
export type Panel =
  | ModuleId
  | 'buscar'
  | 'avisos'
  | 'aprobar'
  | 'asistente'
  | 'ajustes'
  | 'cuenta'
  | 'tasa'
  | 'tiendas'
  | 'menú'
export function Overview({ id, open }: { id: ModuleId; open: (p: Panel) => void }) {
  const s = useStore()
  return (
    <>
      <Header title={directory[id][0]} subtitle="Casa Lino · Datos conectados al resumen" />
      <Card>
        <Heading
          title={id === 'facturacion' ? 'Facturas · Ejemplo, sin validez fiscal' : 'Actividad de la empresa'}
        >
          <Badge>Simulado</Badge>
        </Heading>
        <Records id={id} open={open} />
      </Card>
      {(id === 'paginas' || id === 'anuncios' || id === 'marketing') && (
        <Card className="library">
          <Heading title="Piezas aprobadas" />
          <div className="row">
            {library(s, id).map((a) => (
              <a className="row inset" key={a.id} href={'#inventario/productos/' + a.product}>
                <ProductArt p={byId(s.products, a.product)} />
                <span>
                  {a.name}
                  <small>
                    {a.format} · {a.copy}
                  </small>
                </span>
              </a>
            ))}
          </div>
        </Card>
      )}
    </>
  )
}
function Records({ id, open }: { id: ModuleId; open: (p: Panel) => void }) {
  const s = useStore()
  switch (id) {
    case 'contable':
      return (
        <>
          <Row title="Ganancia de los últimos 7 días">{money(profit(s))}</Row>
          <Row title="Caja">{money(cash(s))}</Row>
          {scoped(s, s.entries)
            .slice(0, 30)
            .map((e) => (
              <Row
                key={e.id}
                title={e.memo}
                description={short(e.at) + ' · Debe ' + e.debit + ' · Haber ' + e.credit}
              >
                {money(e.amount)}
              </Row>
            ))}
        </>
      )
    case 'anuncios':
      return s.ads.map((a) => (
        <Row
          key={a.id}
          title={a.name}
          description={a.network + ' · ' + adStatus(s, a) + ' · Ganancia ' + money(adProfit(s, a.id))}
          href={'#inventario/productos/' + a.product}
        >
          Tope {money(a.cap)}
        </Row>
      ))
    case 'facturacion':
      return scoped(s, s.orders)
        .filter((o) => s.invoices.some((f) => f.order === o.id))
        .map((o) => {
          const f = s.invoices.find((f) => f.order === o.id)!
          return (
            <Row
              key={o.id}
              title={f.id + ' · ' + byId(s.clients, o.client).name}
              description={o.stage + ' · ' + bolivars(f.amount, f.rate)}
              href={'#ventas/pedidos/' + o.id}
            >
              {money(f.amount)}
            </Row>
          )
        })
    case 'marketing':
      return (
        <>
          {s.promos.map((p) => (
            <Row key={p.id} title={p.name} description={p.text}>
              {short(p.due)}
            </Row>
          ))}
          {s.reminders
            .slice()
            .reverse()
            .slice(0, 25)
            .map((r) => (
              <Row
                key={r.order + r.product}
                title={byId(s.clients, r.client).name}
                description={byId(s.products, r.product).name + ' · ' + stamps(s, r.client) + ' sellos'}
                href={'#crm/bandeja/' + r.client}
              >
                Recompra · {short(r.due)}
              </Row>
            ))}
        </>
      )
    case 'captacion':
      return (
        <>
          {s.magnets.map((m) => (
            <Row key={m.id} title={m.name} description={m.kind + ' · ' + m.origin}>
              {s.leads.filter((x) => x.magnet === m.id).length} prospectos
            </Row>
          ))}
          {s.leads.map((l, i) => (
            <Row
              key={i}
              title={byId(s.clients, l.client).name}
              description={l.answers.join(' · ')}
              href={'#crm/bandeja/' + l.client}
            />
          ))}
        </>
      )
    case 'paginas':
      return s.pages.map((p) => (
        <Row
          key={p.id}
          icon={<ProductArt p={byId(s.products, p.product)} />}
          title={p.name}
          description={p.visits + ' visitas · ' + pageStatus(s, p.id)}
          href={'#inventario/productos/' + p.product}
        >
          {money(byId(s.products, p.product).price)}
        </Row>
      ))
    case 'imagenes':
      return s.assets.map((p) => (
        <Row
          key={p.id}
          icon={<ProductArt p={byId(s.products, p.product)} />}
          title={p.name}
          description={p.format + ' · ' + (p.approved ? 'Aprobada' : 'Borrador')}
          href={'#inventario/productos/' + p.product}
        />
      ))
    case 'google':
      return (
        <>
          <Row title={s.google.name} description={s.google.address + ' · ' + s.google.hours} />
          {s.reviews.map((r) => (
            <Row key={r.id} title={r.author + ' · ' + r.stars + '/5'} description={r.text} />
          ))}
        </>
      )
    case 'equipo':
      return (
        <>
          <p>Nómina · Valores de ejemplo</p>
          {s.payrolls.map((x) => (
            <Row
              key={x.id}
              title={x.period + ' · ' + (x.paidAt ? 'Pagada' : 'Pendiente')}
              description={money(payrollTotal(s, x))}
              onClick={!x.paidAt && s.role === 'Dueño' ? () => open('aprobar') : undefined}
            />
          ))}
          {scoped(s, s.people).map((p) => (
            <Row key={p.id} title={p.name} description={p.job + ' · ' + p.shift}>
              {money(p.salary)}
            </Row>
          ))}
        </>
      )
  }
  return null
}
function find(s: State, q: string) {
  const ids = access[s.role]
  const catalog = ids.map((k) => [directory[k][0], k, 'Módulo'])
  const items = [
    ...catalog,
    ...s.products.map((p) => [p.name, 'inventario/productos/' + p.id, p.id + ' · ' + money(p.price)]),
    ...(ids.includes('crm')
      ? scoped(s, s.clients).map((c) => [c.name, 'crm/bandeja/' + c.id, c.phone + ' · ' + c.instagram])
      : []),
    ...scoped(s, s.orders).map((o) => [
      o.id + ' · ' + byId(s.clients, o.client).name,
      'ventas/pedidos/' + o.id,
      o.stage + ' · ' + (s.invoices.find((f) => f.order === o.id)?.id ?? ''),
    ]),
  ]
  return items.filter((x) => matches(q, x[0], x[2])).slice(0, 25)
}
function SearchBox({ close }: { close: () => void }) {
  const s = useStore(),
    [q, set] = useState(''),
    results = find(s, q)
  return (
    <>
      <form
        onSubmit={submit(() => {
          if (results.length) {
            go(results[0][1])
            close()
          }
        })}
      >
        <Field
          label="Clientes, productos, pedidos y módulos"
          data-focus
          type="search"
          value={q}
          onChange={(e) => set(e.target.value)}
          placeholder="Camisa de lino"
        />
      </form>
      <div>
        {results.map(([title, path, desc]) => (
          <Row
            key={path}
            title={title}
            description={desc}
            href={'#' + path}
            onClick={close}
            icon={<Search />}
          />
        ))}
        {!results.length && <Empty />}
      </div>
    </>
  )
}
function answer(s: State, text: string) {
  const q = normalize(text),
    seller = s.role === 'Vendedor'
  if (/hoy/.test(q) && /venta|vendi|vendimos/.test(q)) {
    const orders = scoped(s, s.orders).filter(
      (o) => o.stage === 'Pagado' && dateKey(o.paidAt!) === dateKey(s.now),
    )
    return [
      'Hoy se pagaron ' + orders.length + ' pedidos por ' + money(sum(orders, (o) => total(s, o))) + '.',
      'ventas/hoy',
    ]
  }
  if (!seller && /ganancia|gane|ganamos|mas vendido/.test(q) && !/(mes|ayer|anuncio|ano|anterior)/.test(q)) {
    const period = q.includes('hoy') ? 1 : 7,
      first = dateKey(s.now - (period - 1) * day)
    const lines = scoped(s, s.orders)
      .filter((o) => o.stage === 'Pagado' && dateKey(o.paidAt!) >= first)
      .flatMap((o) => o.lines)
    const best = s.products
      .map((p) => ({ p, n: sum(lines, (l) => (l.sku.startsWith(p.id + ':') ? l.qty : 0)) }))
      .sort((a, b) => b.n - a.n)[0]
    return [
      'La ganancia de ' +
        (period === 1 ? 'hoy' : 'los últimos siete días') +
        ' es ' +
        money(profit(s, period)) +
        '. ' +
        (best.n ? 'El producto más vendido fue ' + best.p.name + ' con ' + best.n + ' unidades.' : ''),
      'contable',
    ]
  }
  if (!seller && q.includes('nomina')) {
    const pay = s.payrolls.find((p) => !p.paidAt)
    return [
      pay
        ? 'La nómina pendiente de toda la empresa suma ' +
          money(payrollTotal(s, pay)) +
          '. Valores de ejemplo.'
        : 'La nómina está al día.',
      'equipo',
    ]
  }
  if (!seller && q.includes('caja')) return ['El saldo en caja es ' + money(cash(s)) + '.', 'contable']
  if (/por cobrar|me deben/.test(q))
    return ['Queda por cobrar ' + money(receivable(s)) + '.', 'ventas/pendientes']
  if (/reponer|reposicion/.test(q)) {
    const list = restock(s)
    return [
      list.length
        ? 'Repondría ' +
          list.map((x) => x.p.name + ' (' + x.qty + ')').join(', ') +
          '.' +
          (seller
            ? ''
            : ' Costo total de ' +
              money(sum(list, (x) => x.total)) +
              '. ' +
              (cash(s) >= sum(list, (x) => x.total) ? 'La caja alcanza.' : 'Falta dinero en caja.'))
        : 'No hay faltantes.',
      seller ? 'inventario/productos' : 'inventario/comprador',
    ]
  }
  const p = s.products.find((p) => q.includes(normalize(p.name)))
  if (p) {
    const size = q.match(/\b(xl|l|s|m)\b/)?.[0]?.toUpperCase()
    const n = sum(
      p.variants.filter((v) => !size || v.split(' ')[0] === size),
      (v) => stock(s, p.id + ':' + v, s.scope),
    )
    return [
      p.name +
        ' cuesta ' +
        money(p.price) +
        ' (' +
        bolivars(p.price, s.settings.rate) +
        '). Quedan ' +
        n +
        ' unidades' +
        (size ? ' en ' + size : '') +
        '.',
      'inventario/productos/' + p.id,
    ]
  }
  if (/tasa|dolar/.test(q))
    return ['La tasa del ejemplo es ' + number(s.settings.rate) + ' Bs/$.', 'inventario']
  return ['No tengo ese dato. Puedo consultar existencias, precios, reposición y cobros pendientes.', '']
}
function Assistant({ close }: { close: () => void }) {
  const s = useStore(),
    [messages, set] = useState<string[]>([]),
    [q, write] = useState('')
  function ask(t: string) {
    if (t.trim()) {
      set([t, ...messages])
      write('')
    }
  }
  return (
    <>
      <div className="ask-card">
        <span>
          <b>Hola, soy Marino.</b>Consulto los datos de {s.scope === 'Todas' ? 'Casa Lino' : s.scope}.
        </span>
        <img src="../img/marino-chat.webp" alt="" />
      </div>
      <Badge>Asistente simulado</Badge>
      <form className="row" onSubmit={submit(() => ask(q))}>
        <input
          className="grow"
          aria-label="Pregunta"
          data-focus
          placeholder="Escribe tu pregunta"
          value={q}
          onChange={(e) => write(e.target.value)}
          required
        />
        <Button type="submit" tone="primary" aria-label="Preguntar">
          <ArrowRight />
        </Button>
      </form>
      <div className="row">
        {[
          s.role === 'Vendedor' ? '¿Cuánto hay por cobrar?' : '¿Cuánto gané esta semana?',
          '¿Qué debo reponer?',
          '¿Hay camisa de lino en M?',
        ].map((x) => (
          <Button key={x} onClick={() => ask(x)}>
            {x}
          </Button>
        ))}
      </div>
      <div aria-live="polite" className="stack">
        {messages.map((m, i) => {
          const [reply, path] = answer(s, m)
          return (
            <div className="inset stack" key={i}>
              <strong>{m}</strong>
              <p>{reply}</p>
              {path && (
                <a className="link" href={'#' + path} onClick={close}>
                  Ver origen <ArrowRight />
                </a>
              )}
            </div>
          )
        })}
      </div>
    </>
  )
}
function approvalInfo(s: State, a: Approval) {
  switch (a.kind) {
    case 'Nómina': {
      const p = byId(s.payrolls, a.ref)
      return (
        p.period +
        ' · ' +
        p.people.length +
        ' personas · ' +
        money(payrollTotal(s, p)) +
        ' de caja · Valores de ejemplo'
      )
    }
    case 'Anuncio': {
      const ad = byId(s.ads, a.ref)
      return ad.network + ' · ' + ad.copy + ' · Tope ' + money(ad.cap)
    }
    case 'Pieza': {
      const p = byId(s.assets, a.ref)
      return p.name + ' · ' + p.copy
    }
    case 'Reseña':
      return byId(s.reviews, a.ref).reply
    case 'Promoción':
      return byId(s.promos, a.ref).text
    default:
      return a.ref + ' · ' + byId(s.clients, byId(s.orders, a.ref).client).name
  }
}
function Decisions() {
  const s = useStore(),
    pending = s.approvals.filter((a) => a.status === 'Pendiente')
  return (
    <>
      <small>Simulado · Cada decisión modifica el ejemplo.</small>
      {pending.map((a) => (
        <div key={a.id} className="stack inset">
          <h3>{a.title}</h3>
          <p>{approvalInfo(s, a)}</p>
          <div className="row">
            <Button
              tone="primary"
              onClick={() => dispatch({ type: 'aprobar', id: a.id }, 'Aprobación registrada')}
            >
              <Check />
              Aprobar
            </Button>
            <Confirm
              label="Rechazar"
              action={() => dispatch({ type: 'rechazar', id: a.id }, 'Solicitud rechazada')}
            >
              Se retirará la solicitud de la lista pendiente.
            </Confirm>
          </div>
        </div>
      ))}
      {!pending.length && <Empty title="Estás al día">Ya revisaste todas las solicitudes.</Empty>}
      {s.approvals
        .filter((a) => a.status !== 'Pendiente')
        .map((a) => (
          <Row key={a.id} title={a.title} description={a.status} />
        ))}
    </>
  )
}
function SettingsForm({ close, rateOnly }: { close: () => void; rateOnly: boolean }) {
  const s = useStore()
  const fields = {
    rate: 'Tasa del día (Bs/$)',
    tax: 'Impuesto (%)',
    commission: 'Comisión (%)',
    benefits: 'Reserva para utilidades (%)',
    severance: 'Prestaciones (%)',
  }
  return (
    <>
      <form
        onSubmit={submit((d) => {
          const value: Partial<Config> = rateOnly
            ? { rate: +str(d, 'rate') }
            : {
                ...Object.fromEntries(Object.keys(fields).map((k) => [k, +str(d, k)])),
                lots: d.has('lots'),
                recipes: d.has('recipes'),
              }
          if (dispatch({ type: 'ajustes', value }, 'Ajustes guardados')) close()
        })}
      >
        <small>Valores de ejemplo · Las facturas conservan su tasa original.</small>
        {Object.entries(fields)
          .filter(([k]) => !rateOnly || k === 'rate')
          .map(([k, label]) => (
            <Field
              required
              key={k}
              type="number"
              step=".01"
              min={k === 'rate' ? 0.01 : 0}
              max={k === 'rate' ? undefined : 100}
              label={label}
              name={k}
              defaultValue={s.settings[k as keyof typeof fields]}
            />
          ))}
        {!rateOnly && (
          <>
            <Field type="checkbox" name="lots" label="Control por lotes" defaultChecked={s.settings.lots} />
            <Field
              type="checkbox"
              name="recipes"
              label="Producción por recetas"
              defaultChecked={s.settings.recipes}
            />
          </>
        )}
        <Button type="submit" tone="primary">
          Guardar cambios
        </Button>
      </form>
      {!rateOnly && (
        <Confirm
          label="Restablecer ejemplo"
          action={() => {
            reset()
            close()
          }}
        >
          Se borrarán los cambios de esta demo en este navegador y volverás a los datos iniciales de Casa
          Lino.
        </Confirm>
      )}
    </>
  )
}
export function Panels({
  panel,
  close,
  open,
  nav,
}: {
  panel: Panel
  close: () => void
  open: (p: Panel) => void
  nav: React.ReactNode
}) {
  const s = useStore()
  const titles = {
    buscar: 'Buscar en Casa Lino',
    asistente: 'Pregúntale a tu negocio',
    avisos: 'Notificaciones',
    aprobar: 'Por aprobar',
    ajustes: 'Ajustes',
    cuenta: 'Cambiar de vista',
    tasa: 'Tasa del día',
    tiendas: 'Sucursal',
    menú: 'Menú',
  }
  const title = panel in directory ? directory[panel as ModuleId][0] : titles[panel as keyof typeof titles]
  return (
    <Modal title={title} close={close} side={panel !== 'buscar' && panel !== 'tasa' && panel !== 'tiendas'}>
      {panel === 'menú' && nav}
      {panel === 'buscar' && <SearchBox close={close} />}
      {panel === 'avisos' && (
        <>
          <Button onClick={() => dispatch({ type: 'leer', id: '*' }, 'Notificaciones leídas')}>
            Marcar todas como leídas
          </Button>
          <Events all close={close} />
        </>
      )}
      {panel === 'asistente' && <Assistant close={close} />}
      {panel === 'aprobar' && <Decisions />}
      {(panel === 'tasa' || panel === 'ajustes') && (
        <SettingsForm close={close} rateOnly={panel === 'tasa'} />
      )}
      {panel === 'tiendas' && (
        <Select
          label="Ver datos de"
          value={s.scope}
          onChange={(e) => {
            dispatch({ type: 'vista', scope: e.target.value as Scope })
            close()
          }}
        >
          {['Todas', ...branches].map((x) => (
            <option key={x}>{x}</option>
          ))}
        </Select>
      )}
      {panel === 'cuenta' && (
        <>
          {(['Dueño', 'Contador', 'Vendedor'] as Role[]).map((r) => (
            <Row
              key={r}
              title={r}
              description={
                {
                  Dueño: 'Todas las áreas y aprobaciones',
                  Contador: 'Cobros, libros, inventario y nómina',
                  Vendedor: 'Clientes, pedidos y existencias',
                }[r]
              }
              onClick={() => {
                dispatch({ type: 'vista', role: r })
                go('inicio')
                close()
              }}
            >
              {s.role === r && <Check />}
            </Row>
          ))}
          {s.role === 'Dueño' && (
            <Button onClick={() => open('ajustes')}>
              <Settings />
              Ajustes
            </Button>
          )}
          <Button onClick={() => open('tiendas')}>Sucursal · {s.scope}</Button>
          <a href="../" className="btn">
            <LogOut />
            Cerrar sesión
          </a>
        </>
      )}
      {panel in directory && <Records id={panel as ModuleId} open={open} />}
    </Modal>
  )
}
