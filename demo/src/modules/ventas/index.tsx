import { filteredOrders } from '../../core'
import { SlidersHorizontal } from 'lucide-react'
import { useState } from 'react'
import { Plus, GripVertical, Check, ArrowUpRight, Send, Clock3, Sparkles, ShoppingBag } from 'lucide-react'
import {
  useStore,
  IconButton,
  useRoute,
  AdaptiveList,
  back,
  useRemember,
  usePhone,
  dispatch,
  getState,
  go,
  byId,
  dateKey,
  short,
  day,
  matches,
  money,
  bolivars,
  scoped,
  total,
  cost,
  due,
  paid,
  invoice,
  productOf,
  stock,
  label,
  adProfit,
  Header,
  Heading,
  Tabs,
  Row,
  Button,
  Filter,
  Select,
  Table,
  Card,
  Avatar,
  ProductArt,
  Badge,
  Empty,
  Modal,
  Confirm,
  OrderForm,
  PayForm,
  stages,
  SkuOptions,
  submit,
  str,
  sum,
  within,
} from '../../core'
import type { Order, Stage } from '../../core'
import { AgentView } from './Agent'
import './sales.css'
const tabs = {
  'ventas/embudo': 'Embudo',
  'ventas/pedidos': 'Pedidos',
  'ventas/cotizaciones': 'Cotizaciones',
  'ventas/hoy': 'Ventas de hoy',
  'ventas/agente': 'Empleado digital',
  'ventas/espera': 'Lista de espera',
  'ventas/comisiones': 'Comisiones',
}
const status = (o: Order) => (
  <Badge
    className={
      o.stage === 'Pagado'
        ? 'mint'
        : o.stage === 'Anulado'
          ? 'rose'
          : o.stage === 'Cotización'
            ? 'lavender'
            : ''
    }
  >
    {o.stage}
  </Badge>
)
function OrderDetail({ o, close }: { o: Order; close: () => void }) {
  const s = useStore(),
    [mode, set] = useState(''),
    f = invoice(s, o),
    ad = s.ads.find((a) => a.id === o.ad),
    client = byId(s.clients, o.client),
    person = byId(s.people, o.seller)
  const comm = s.commissions.find((c) => c.order === o.id)
  const completed = o.stage === 'Pagado',
    editable = !f && o.stage !== 'Anulado',
    owner = s.role === 'Dueño',
    sales = s.role !== 'Contador'
  const suggestion = s.products.find(
    (p) => !o.lines.some((l) => productOf(s, l.sku).id === p.id) && stock(s, p.id, o.branch) > 0,
  )
  const repeat = s.reminders.filter((r) => r.order === o.id)
  return (
    <Modal title={'Pedido ' + o.id} close={close} side routed>
      <div className="spread">
        {status(o)}
        <small>
          {short(o.at)} · {o.branch}
        </small>
      </div>
      <Row
        title={client.name}
        description={'Atiende ' + person.name}
        icon={<Avatar name={client.name} />}
        href={sales ? '#crm/bandeja/' + client.id : undefined}
      />
      <div>
        {o.lines.map((l, i) => (
          <Row
            key={i}
            title={label(s, l.sku)}
            description={l.qty + ' × ' + money(l.price)}
            icon={<ProductArt p={productOf(s, l.sku)} variant={l.sku} />}
          >
            {money(l.qty * l.price)}
          </Row>
        ))}
      </div>
      {o.note && <p>{o.note}</p>}
      <div className="inset stack">
        <div className="spread">
          <h3>Total {o.discount ? '(−' + o.discount + ' %)' : ''}</h3>
          <h2>{money(total(s, o))}</h2>
        </div>
        <small>
          {bolivars(total(s, o), f?.rate ?? s.settings.rate)} · Tasa {f?.rate ?? s.settings.rate} Bs/$
        </small>
        {o.stage !== 'Anulado' && (
          <div className="spread">
            <span>Cobrado {money(paid(s, o))}</span>
            <b>Pendiente {money(due(s, o))}</b>
          </div>
        )}
        {f && (
          <small>
            Factura {f.id}
            {f.void ? ' · Anulada' : ''}
          </small>
        )}
      </div>
      <div className="row">
        {completed && sales && (
          <Button
            onClick={() => {
              if (dispatch({ type: 'repetirPedido', id: o.id }, 'Nuevo pedido creado con precios de hoy'))
                go('ventas', 'pedidos', getState().orders[0].id)
            }}
          >
            Repetir compra
          </Button>
        )}
        {o.stage === 'Pedido' && (
          <Button tone="primary" onClick={() => set('pay')}>
            Registrar pago
          </Button>
        )}
        {sales && editable && o.stage !== 'Pedido' && (
          <Button
            tone="primary"
            onClick={() => dispatch({ type: 'etapa', id: o.id, stage: 'Pedido' }, 'Pedido listo para cobrar')}
          >
            Convertir en pedido
          </Button>
        )}
        {editable && sales && <Button onClick={() => set('edit')}>Editar</Button>}
        {editable && s.role !== 'Vendedor' && o.stage === 'Pedido' && (
          <Button onClick={() => dispatch({ type: 'emitirFactura', id: o.id }, 'Factura emitida')}>
            Emitir factura
          </Button>
        )}
        {sales && o.stage === 'Cotización' && (
          <Button onClick={() => dispatch({ type: 'seguimiento', id: o.id }, 'Seguimiento enviado')}>
            <Send />
            Rescatar cotización
          </Button>
        )}
        {owner && o.stage !== 'Anulado' && (
          <Confirm
            label={completed ? 'Devolver y anular' : 'Anular pedido'}
            action={() => dispatch({ type: 'anularPedido', id: o.id }, 'Pedido anulado')}
          >
            Se revertirán el cobro, la factura y todos los movimientos vinculados a {o.id}.
          </Confirm>
        )}
      </div>
      {suggestion && sales && o.stage !== 'Anulado' && (
        <div className="inset">
          <h3>
            <Sparkles /> Venta sugerida
          </h3>
          <Row
            icon={<ProductArt p={suggestion} />}
            title={suggestion.name}
            description={'Disponible en ' + o.branch}
            onClick={() => set('suggest')}
          >
            {money(suggestion.price)}
          </Row>
        </div>
      )}
      <div className="history">
        <h3>Del origen a la recompra</h3>
        <Row
          title={ad ? ad.name : (s.pages.find((p) => p.id === o.source)?.name ?? o.source)}
          description={ad && owner ? 'Ganancia del anuncio · ' + money(adProfit(s, ad.id)) : client.origin}
        />
        <Row title={o.id + ' · ' + o.stage} description={short(o.at)} />
        {f && <Row title={f.id + ' · ' + money(f.amount)} description={short(f.at)} />}
        {s.payments
          .filter((p) => p.order === o.id)
          .map((p) => (
            <Row
              key={p.id}
              title={p.method + ' · ' + money(p.amount - p.change) + (p.void ? ' · Revertido' : '')}
              description={
                short(p.at) + ' ' + (p.reference || '') + (p.change ? ' · Vuelto ' + money(p.change) : '')
              }
            />
          ))}
        {s.moves
          .filter((m) => m.ref === o.id)
          .map((m) => (
            <Row key={m.id} title={m.reason + ' · ' + m.qty + ' unidades'} description={label(s, m.sku)} />
          ))}
        {comm && (s.role !== 'Vendedor' || comm.person === 'U2') && (
          <Row title={'Comisión · ' + money(comm.amount)} description={person.name} />
        )}
        {completed && s.role !== 'Vendedor' && (
          <Row
            title={'Ganancia · ' + money(total(s, o) - cost(o) - (comm?.amount ?? 0))}
            description={s.entries.filter((e) => e.ref === o.id).length + ' asientos contables'}
          />
        )}
        {completed && (
          <Row
            title="Sello registrado"
            description={
              repeat.length
                ? 'Recompra · ' + repeat.map((r) => short(r.due)).join(', ')
                : 'Sin avisos de recompra'
            }
          />
        )}
      </div>
      {mode === 'pay' && <PayForm o={o} close={() => set('')} />}
      {mode === 'edit' && <OrderForm order={o} close={() => set('')} />}
      {mode === 'suggest' && suggestion && (
        <OrderForm
          customer={client.id}
          sku={
            suggestion.id +
            ':' +
            suggestion.variants.find((v) => stock(s, suggestion.id + ':' + v, o.branch) > 0)
          }
          source={'Sugerencia de ' + o.id}
          close={() => set('')}
        />
      )}
    </Modal>
  )
}
function Board({ orders }: { orders: Order[] }) {
  const s = useStore(),
    phone = usePhone(),
    [column, select] = useRemember('embudo', 'Contacto'),
    [drag, set] = useState(''),
    [pay, choose] = useState<Order>()
  function move(id: string, stage: Stage) {
    const o = orders.find((o) => o.id === id)
    if (!o || o.stage === stage || o.stage === 'Pagado' || stage === 'Anulado') return
    if (stage === 'Pagado') {
      choose(o)
      return
    }
    if (dispatch({ type: 'etapa', id, stage }, 'Etapa actualizada'))
      requestAnimationFrame(() => document.querySelector<HTMLElement>('[data-move="' + id + '"]')?.focus())
  }
  return (
    <div className="board">
      {phone && (
        <div className="columns">
          {stages.slice(0, 4).map((k) => (
            <button key={k} aria-pressed={column === k} onClick={() => select(k)}>
              {k}
            </button>
          ))}
        </div>
      )}
      <span className="sr-text" id="move-key">
        Con el selector enfocado, usa las flechas izquierda y derecha para mover el pedido.
      </span>
      {stages.slice(0, 4).map((k) => {
        const list = orders.filter(
          (o) => o.stage === k && (k !== 'Pagado' || dateKey(o.paidAt!) === dateKey(s.now)),
        )
        return (
          <section
            hidden={phone && column !== k}
            data-stage={k}
            key={k}
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault()
              move(drag, k)
              set('')
            }}
          >
            <div className="spread">
              <h3>{k === 'Pagado' ? 'Pagado hoy' : k}</h3>
              <Badge>{list.length}</Badge>
            </div>
            <b>{money(sum(list, (o) => total(s, o)))}</b>
            {list.map((o) => {
              const c = byId(s.clients, o.client),
                can = k !== 'Pagado' && !invoice(s, o)
              return (
                <div
                  key={o.id}
                  className="deal"
                  draggable={can}
                  onDragStart={(e) => {
                    set(o.id)
                    e.dataTransfer.setData('text/plain', o.id)
                  }}
                  onDragEnd={() => set('')}
                >
                  <a href={'#ventas/pedidos/' + o.id}>
                    <div className="row">
                      <Avatar name={c.name} />
                      <b className="grow">{c.name}</b>
                      {can ? <GripVertical /> : <Check />}
                    </div>
                    <small>
                      {productOf(s, o.lines[0].sku).name}
                      {o.lines.length > 1 ? ' +' + (o.lines.length - 1) : ''}
                    </small>
                    <div className="spread">
                      <h3>{money(total(s, o))}</h3>
                      <small>{o.id}</small>
                    </div>
                  </a>
                  {can ? (
                    <Select
                      data-move={o.id}
                      aria-describedby="move-key"
                      title="Mover con ← o →"
                      onKeyDown={(e) => {
                        if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return
                        e.preventDefault()
                        const next = stages[stages.indexOf(o.stage) + (e.key === 'ArrowRight' ? 1 : -1)]
                        if (next) move(o.id, next)
                      }}
                      aria-label={'Mover ' + o.id}
                      value={o.stage}
                      onChange={(e) => move(o.id, e.target.value as Stage)}
                    >
                      {stages.slice(0, 4).map((stage) => (
                        <option key={stage} disabled={stage === 'Pagado' && o.stage !== 'Pedido'}>
                          {stage}
                        </option>
                      ))}
                    </Select>
                  ) : o.stage === 'Pedido' ? (
                    <Button tone="ghost" onClick={() => choose(o)}>
                      Cobrar {money(due(s, o))}
                    </Button>
                  ) : (
                    <Badge className="mint">Cobrado</Badge>
                  )}
                </div>
              )
            })}
            {!list.length && <small>Sin pedidos en esta etapa</small>}
          </section>
        )
      })}
      {pay &&
        (pay.stage === 'Pedido' ? (
          <PayForm o={pay} close={() => choose(undefined)} />
        ) : (
          <Modal title="Confirmar etapa" close={() => choose(undefined)}>
            <p>Convierte {pay.id} en pedido para cobrarlo.</p>
            <Button
              onClick={() => {
                move(pay.id, 'Pedido')
                choose(undefined)
              }}
            >
              Convertir en pedido
            </Button>
          </Modal>
        ))}
    </div>
  )
}
function Waitlist() {
  const s = useStore(),
    [show, set] = useState(false),
    [q, write] = useState('')
  const rows = s.waitlist.filter((w) => matches(q, label(s, w.sku), byId(s.clients, w.client).name))
  return (
    <Card className="stack">
      <div className="spread">
        <Filter value={q} onChange={write} />
        <Button onClick={() => set(true)}>
          <Plus />
          Agregar a la lista
        </Button>
      </div>
      {rows.map((w) => (
        <Row
          key={w.id}
          title={byId(s.clients, w.client).name}
          description={label(s, w.sku) + ' · ' + stock(s, w.sku) + ' disponibles'}
        >
          {w.notified ? (
            'Aviso enviado'
          ) : stock(s, w.sku) ? (
            <Button onClick={() => dispatch({ type: 'avisarEspera', id: w.id }, 'Aviso enviado')}>
              Avisar
            </Button>
          ) : (
            <a
              className="link"
              href={
                s.role === 'Vendedor'
                  ? '#inventario/productos/' + productOf(s, w.sku).id
                  : '#inventario/comprador'
              }
            >
              {s.role === 'Vendedor' ? 'Ver ficha' : 'Reponer'}
            </a>
          )}
        </Row>
      ))}
      {!rows.length && <Empty />}
      {show && (
        <Modal title="Agregar a la lista" close={() => set(false)}>
          <form
            onSubmit={submit((d) => {
              if (
                dispatch(
                  { type: 'espera', client: str(d, 'client'), sku: str(d, 'sku') },
                  'Cliente en espera',
                )
              )
                set(false)
            })}
          >
            <Select label="Cliente con permiso" name="client">
              {s.clients
                .filter((c) => c.consent)
                .map((c) => (
                  <option value={c.id} key={c.id}>
                    {c.name}
                  </option>
                ))}
            </Select>
            <Select label="Producto y talla" name="sku">
              <SkuOptions />
            </Select>
            <Button type="submit" tone="primary">
              Guardar
            </Button>
          </form>
        </Modal>
      )}
    </Card>
  )
}
function Commissions() {
  const s = useStore(),
    phone = usePhone(),
    [max, more] = useState(20),
    [person, choose] = useState(s.role === 'Vendedor' ? 'U2' : '')
  const rows = s.commissions
    .filter((c) => (!person || c.person === person) && within(s.scope, byId(s.orders, c.order).branch))
    .reverse()
  return (
    <Card className="stack">
      <Heading title={'Comisiones · ' + money(sum(rows, (c) => c.amount))}>
        {s.role !== 'Vendedor' && (
          <Select aria-label="Responsable" value={person} onChange={(e) => choose(e.target.value)}>
            <option value="">Todo el equipo</option>
            {s.people.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </Select>
        )}
      </Heading>
      {phone ? (
        <>
          <AdaptiveList
            rows={rows.slice(0, max).map((c) => ({
              key: c.order,
              title: byId(s.people, c.person).name,
              description:
                c.order +
                ' · ' +
                money(total(s, byId(s.orders, c.order))) +
                ' · ' +
                (c.payroll ?? 'Pendiente'),
              value: money(c.amount),
              href: '#ventas/pedidos/' + c.order,
            }))}
          />
          {rows.length > max && <Button onClick={() => more(max + 20)}>Ver más comisiones</Button>}
        </>
      ) : (
        <Table
          heads={['Pedido', 'Responsable', 'Venta', 'Nómina', 'Comisión']}
          rows={rows.map((c) => ({
            key: c.order,
            cells: [
              <a className="link" href={'#ventas/pedidos/' + c.order}>
                {c.order}
              </a>,
              byId(s.people, c.person).name,
              money(total(s, byId(s.orders, c.order))),
              c.payroll ?? 'Pendiente',
              <b>{money(c.amount)}</b>,
            ],
          }))}
        />
      )}
    </Card>
  )
}
function Orders({ tab, list }: { tab: string; list: Order[] }) {
  const s = useStore(),
    phone = usePhone(),
    [pay, charge] = useState<Order>(),
    [max, expand] = useRemember('ventas.max', 30)
  return (
    <Card>
      <Heading
        title={
          (tab === 'hoy'
            ? 'Ventas de hoy'
            : tab === 'pendientes'
              ? 'Por cobrar'
              : tab === 'cotizaciones'
                ? 'Cotizaciones'
                : 'Pedidos') +
          ' · ' +
          list.length
        }
      >
        <strong>
          {money(
            sum(
              list.filter((o) => o.stage !== 'Anulado'),
              (o) => (tab === 'pendientes' ? due(s, o) : total(s, o)),
            ),
          )}
        </strong>
      </Heading>
      {pay && <PayForm o={pay} close={() => charge(undefined)} />}
      {phone ? (
        <AdaptiveList
          rows={list.slice(0, max).map((o) => ({
            key: o.id,
            href: '#ventas/pedidos/' + o.id,
            title: byId(s.clients, o.client).name,
            description: o.id + ' · ' + short(o.at),
            value: (
              <>
                {money(tab === 'pendientes' ? due(s, o) : total(s, o))}
                <small>{o.stage}</small>
              </>
            ),
            action:
              o.stage === 'Pedido' && due(s, o) > 0
                ? { label: 'Cobrar', onAction: () => charge(o) }
                : tab === 'cotizaciones' && !o.followUp && s.role !== 'Contador'
                  ? {
                      label: 'Rescatar',
                      onAction: () => dispatch({ type: 'seguimiento', id: o.id }, 'Mensaje enviado'),
                    }
                  : undefined,
          }))}
        />
      ) : (
        <Table
          heads={['Cliente', 'Pedido', 'Fecha', 'Etapa', 'Sucursal', 'Importe', 'Detalle']}
          rows={list.slice(0, max).map((o) => {
            const c = byId(s.clients, o.client),
              href = '#ventas/pedidos/' + o.id
            return {
              key: o.id,
              cells: [
                <a className="row" href={href}>
                  <Avatar name={c.name} />
                  <strong>{c.name}</strong>
                </a>,
                o.id,
                short(o.paidAt ?? o.at),
                status(o),
                o.branch,
                <b>{money(tab === 'pendientes' ? due(s, o) : total(s, o))}</b>,
                <span className="row end">
                  {tab === 'cotizaciones' &&
                    s.role !== 'Contador' &&
                    (o.followUp ? (
                      <Badge>Contactado</Badge>
                    ) : (
                      <Button
                        tone="ghost"
                        onClick={() => dispatch({ type: 'seguimiento', id: o.id }, 'Mensaje enviado')}
                      >
                        <Send />
                        Rescatar
                      </Button>
                    ))}
                  <a className="link" aria-label={'Ver ' + o.id} href={href}>
                    Ver <ArrowUpRight />
                  </a>
                </span>,
              ],
            }
          })}
        />
      )}
      {max < list.length && <Button onClick={() => expand(max + 30)}>Ver más pedidos</Button>}
    </Card>
  )
}
export default function Sales() {
  const s = useStore(),
    [, section, id] = useRoute(),
    tab = section === 'nuevo' || !section ? (s.role === 'Contador' ? 'pedidos' : 'embudo') : section
  const [q, write] = useRemember('ventas.q.' + s.role, ''),
    [stage, set] = useRemember('ventas.stage.' + s.role, ''),
    phone = usePhone(),
    [filters, setFilters] = useState(false),
    [creating, show] = useState(false)
  const selector = (
    <Select aria-label="Etapa" value={stage} onChange={(e) => set(e.target.value)}>
      <option value="">Todas las etapas</option>
      {stages.map((k) => (
        <option key={k}>{k}</option>
      ))}
    </Select>
  )
  const list = filteredOrders(s, tab, q, tab === 'pedidos' ? stage : '')
  const detail = s.orders.find((o) => o.id === id)
  const options = Object.fromEntries(
    Object.entries(tabs).filter(
      ([k]) => s.role !== 'Contador' || !['ventas/embudo', 'ventas/agente', 'ventas/espera'].includes(k),
    ),
  )
  const open = scoped(s, s.orders).filter(
    (o) => o.stage === 'Cotización' && !o.followUp && s.now - o.at > day,
  )
  return (
    <div className="sales">
      <Header
        title="Ventas"
        subtitle={
          phone
            ? scoped(s, s.orders).filter((o) => o.stage === 'Pagado' && dateKey(o.paidAt!) === dateKey(s.now))
                .length + ' ventas hoy'
            : 'Del primer contacto a la recompra'
        }
      >
        {s.role !== 'Contador' && (
          <Button tone="primary" onClick={() => show(true)}>
            <Plus />
            Nueva venta
          </Button>
        )}
      </Header>
      <Tabs items={options} active={'ventas/' + (tab === 'pendientes' ? 'pedidos' : tab)} />
      {tab === 'agente' && s.role !== 'Contador' ? (
        <AgentView />
      ) : tab === 'espera' && s.role !== 'Contador' ? (
        <Waitlist />
      ) : tab === 'comisiones' ? (
        <Commissions />
      ) : (
        <div className="stack">
          <div className="spread">
            <Filter
              placeholder={phone ? 'Buscar pedidos' : 'Cliente, pedido o producto'}
              value={q}
              onChange={write}
            />
            {tab === 'pedidos' &&
              (phone ? (
                <>
                  <IconButton label="Filtrar por etapa" onClick={() => setFilters(true)}>
                    <SlidersHorizontal />
                    {stage && <i className="dot" />}
                  </IconButton>
                  {filters && (
                    <Modal title="Filtrar pedidos" close={() => setFilters(false)}>
                      {selector}
                      <Button tone="primary" onClick={() => setFilters(false)}>
                        Ver pedidos
                      </Button>
                    </Modal>
                  )}
                </>
              ) : (
                selector
              ))}
            {tab === 'embudo' && open.length > 0 && (
              <a className="link" href="#ventas/cotizaciones">
                <Clock3 />
                {open.length} cotizaciones por rescatar
              </a>
            )}
            {tab === 'pendientes' && (
              <a className="link" href="#ventas/pedidos">
                <ShoppingBag />
                Todos los pedidos
              </a>
            )}
          </div>
          {tab === 'embudo' && s.role !== 'Contador' ? (
            <Board orders={list} />
          ) : (
            <Orders tab={tab} list={list} />
          )}
        </div>
      )}
      {detail && <OrderDetail key={detail.id} o={detail} close={() => back('ventas/pedidos')} />}
      {(creating || section === 'nuevo') && s.role !== 'Contador' && (
        <OrderForm
          routed={section === 'nuevo'}
          stage={tab === 'cotizaciones' ? 'Cotización' : 'Pedido'}
          close={() => {
            show(false)
            if (section === 'nuevo') back('ventas/embudo')
          }}
        />
      )}
    </div>
  )
}
