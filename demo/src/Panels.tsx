import { findRecords, answer, approvalInfo } from './core'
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
  Empty,
  Confirm,
  submit,
  str,
  Header,
  Card,
  Heading,
  ProductArt,
  byId,
  profit,
  cash,
  stamps,
  short,
  money,
  bolivars,
  library,
  scoped,
  adStatus,
  adProfit,
  pageStatus,
  payrollTotal,
  branches,
  go,
} from './core'
import type { ModuleId, Role, Scope, Settings as Config } from './core'
import { directory } from './modules'
import { AIPrice, SwipeActions, useRoute } from './core'
import { Alerts, Preferences } from './Alerts'
export type Panel =
  ModuleId | 'buscar' | 'avisos' | 'aprobar' | 'asistente' | 'ajustes' | 'cuenta' | 'tasa' | 'tiendas'

export function Overview({ id, open }: { id: ModuleId; open: (p: Panel) => void }) {
  const s = useStore()
  return (
    <>
      <Header title={directory[id][0]} subtitle="Casa Lino" />
      <Card>
        <Heading title={id === 'facturacion' ? 'Facturas' : 'Actividad de la empresa'}></Heading>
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
  const s = useStore(),
    [, , ref] = useRoute()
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
      return s.ads
        .filter((a) => !ref || a.id === ref)
        .map((a) => (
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
          {!ref &&
            s.promos.map((p) => (
              <Row key={p.id} title={p.name} description={p.text}>
                {short(p.due)}
              </Row>
            ))}
          {s.reminders
            .filter((r) => !ref || r.order === ref)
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
          {s.reviews
            .filter((r) => !ref || r.id === ref)
            .map((r) => (
              <Row key={r.id} title={r.author + ' · ' + r.stars + '/5'} description={r.text} />
            ))}
        </>
      )
    case 'equipo':
      return (
        <>
          {!ref &&
            s.tasks
              .filter((t) => !t.client && !t.done)
              .map((t) => (
                <Row
                  key={t.id}
                  title={t.title}
                  description={short(t.due) + ' · ' + byId(s.people, t.owner).name}
                />
              ))}
          {!ref && <p>Nómina</p>}
          {!ref &&
            s.payrolls.map((x) => (
              <Row
                key={x.id}
                title={x.period + ' · ' + (x.paidAt ? 'Pagada' : 'Pendiente')}
                description={money(payrollTotal(s, x))}
                onClick={!x.paidAt && s.role === 'Dueño' ? () => open('aprobar') : undefined}
              />
            ))}
          {scoped(s, s.people)
            .filter((x) => !ref || x.id === ref)
            .map((p) => (
              <Row key={p.id} title={p.name} description={p.job + ' · ' + p.shift}>
                {money(p.salary)}
              </Row>
            ))}
        </>
      )
  }
  return null
}
function SearchBox({ close }: { close: () => void }) {
  const s = useStore(),
    [q, set] = useState(''),
    results = findRecords(s, q, (k) => directory[k][0])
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
      <AIPrice />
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
export function Decisions({ selected }: { selected?: string }) {
  const s = useStore(),
    pending = s.approvals
      .filter((a) => a.status === 'Pendiente')
      .sort((a, b) => Number(b.id === selected) - Number(a.id === selected))
  return (
    <>
      {pending.map((a) => (
        <SwipeActions
          key={a.id}
          label="Aprobar"
          onAction={() => dispatch({ type: 'aprobar', id: a.id }, 'Aprobación registrada')}
        >
          <div className={'stack inset decision ' + (a.id === selected ? 'chosen' : '')}>
            <h3>{a.title}</h3>
            <p>{approvalInfo(s, a)}</p>
            <div className="row">
              <Confirm
                label="Rechazar"
                action={() => dispatch({ type: 'rechazar', id: a.id }, 'Solicitud rechazada')}
              >
                Se retirará la solicitud de la lista pendiente.
              </Confirm>
            </div>
          </div>
        </SwipeActions>
      ))}
      {!pending.length && <Empty title="Estás al día">Ya revisaste todas las solicitudes.</Empty>}
      {s.approvals
        .filter((a) => a.status !== 'Pendiente')
        .sort((a, b) => Number(b.id === selected) - Number(a.id === selected))
        .map((a) => (
          <Row key={a.id} title={a.title} description={a.status} />
        ))}
    </>
  )
}
function SettingsForm({ close, rateOnly }: { close: () => void; rateOnly: boolean }) {
  const s = useStore()
  const [prefs, edit] = useState(false)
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
        <small>Las facturas conservan su tasa original.</small>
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
        <>
          <AIPrice />
          <Button onClick={() => edit(true)}>Preferencias de avisos</Button>
          {prefs && <Preferences close={() => edit(false)} />}
        </>
      )}
      {!rateOnly && (
        <Confirm
          label="Restablecer"
          action={() => {
            reset()
            close()
          }}
        >
          Se borrarán los cambios locales en este navegador y volverás a los datos iniciales de Casa Lino.
        </Confirm>
      )}
    </>
  )
}
export function Panels({
  panel,
  close,
  open,
}: {
  panel: Panel
  close: () => void
  open: (p: Panel) => void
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
  }
  const title = panel in directory ? directory[panel as ModuleId][0] : titles[panel as keyof typeof titles]
  return (
    <Modal title={title} close={close} side={panel !== 'buscar' && panel !== 'tasa' && panel !== 'tiendas'}>
      {panel === 'avisos' && <Alerts close={close} />}
      {panel === 'buscar' && <SearchBox close={close} />}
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
