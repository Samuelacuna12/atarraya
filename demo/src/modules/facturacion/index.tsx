import { useState } from 'react'
import {
  ArrowRight,
  BellRing,
  Check,
  CircleAlert,
  Copy,
  FileText,
  Link2,
  MessageCircle,
  Plus,
  ReceiptText,
  Send,
  ShieldCheck,
  Wallet,
  X,
} from 'lucide-react'
import {
  AIPrice,
  AdaptiveList,
  Avatar,
  Badge,
  Button,
  Card,
  Confirm,
  Empty,
  Field,
  Filter,
  Header,
  Heading,
  Meter,
  Metrics,
  Modal,
  OrderForm,
  PayForm,
  PhoneFrame,
  PrintDocument,
  ProductArt,
  Row,
  Select,
  Tabs,
  back,
  bolivars,
  byId,
  cents,
  copyText,
  date,
  day,
  dispatch,
  due,
  exportCSV,
  extra,
  getState,
  go,
  invoice,
  label,
  matches,
  methods,
  money,
  notify,
  number,
  paid,
  productOf,
  receiptStatus,
  scoped,
  setExtra,
  short,
  str,
  submit,
  sum,
  total,
  usePhone,
  useRemember,
  useRoute,
  useStore,
  variant,
} from '../../core'
import type { Action, Invoice, Line, Method, Order } from '../../core'
import {
  age,
  collectable,
  company,
  deadline2027,
  graceDays,
  leaks,
  pending,
  readChat,
  readiness,
  reports,
  status,
  taxes,
} from './logic'
import type { Report, Status } from './logic'
import './facturacion.css'

const tone: Record<Status, string> = { Pagada: 'mint', Pendiente: '', Vencida: 'amber', Anulada: 'gray' }
const defaults: Record<string, string> = {
  'Pago Móvil': 'Banco de Venezuela · 0000 000 0100 · J-00000000-0',
  Zelle: 'pagos@casalino.vlc · Casa Lino',
  Binance: 'Usuario casalino · USDT',
  Efectivo: 'Paga al retirar en la tienda',
}

function Document({ f }: { f: Invoice }) {
  const s = useStore(),
    o = byId(s.orders, f.order),
    client = byId(s.clients, o.client),
    c = company(s),
    amount = total(s, o),
    { base, tax } = taxes(amount, s.settings.tax)
  const payments = s.payments.filter((p) => p.order === o.id && !p.void)
  return (
    <PrintDocument invoice>
      <div className="bill">
        <header>
          <div>
            <h3>{c.name}</h3>
            <small>
              RIF {c.rif}
              <br />
              {c.address}
              <br />
              {c.phone}
            </small>
          </div>
          <div className="bill-id">
            <small>Factura</small>
            <b>{f.id}</b>
            <small>{date(f.at, { day: 'numeric', month: 'long', year: 'numeric' })}</small>
          </div>
        </header>
        <div className="bill-client">
          <small>Cliente</small>
          <b>{client.name}</b>
          <small>{client.phone || client.instagram}</small>
        </div>
        <div className="bill-lines">
          {o.lines.map((l, i) => (
            <div key={i}>
              <span>
                {l.qty} × {label(s, l.sku)}
              </span>
              <b>{money(l.qty * l.price)}</b>
            </div>
          ))}
          {o.discount > 0 && (
            <div>
              <span>Descuento {o.discount} %</span>
              <b>{money(-Math.round((sum(o.lines, (l) => l.qty * l.price) * o.discount) / 100))}</b>
            </div>
          )}
          {f.notes.map((n, i) => (
            <div key={'n' + i}>
              <span>
                Nota de {n.kind.toLowerCase()} · {n.reason}
              </span>
              <b>{money(n.kind === 'Crédito' ? -n.amount : n.amount)}</b>
            </div>
          ))}
        </div>
        <div className="bill-totals">
          <div>
            <span>Base imponible</span>
            <span>{money(base)}</span>
          </div>
          <div>
            <span>IVA {number(s.settings.tax)} %</span>
            <span>{money(tax)}</span>
          </div>
          <div className="bill-total">
            <span>Total</span>
            <b>{money(amount)}</b>
          </div>
          <small>
            {bolivars(amount, f.rate)} a la tasa de emisión de {number(f.rate)} Bs/$
          </small>
        </div>
        {payments.map((p) => (
          <div className="bill-pay" key={p.id}>
            <span>
              {p.method}
              {p.reference && ' · ' + p.reference}
            </span>
            <span>
              {money(p.amount)}
              {p.change > 0 && ' · Vuelto ' + money(p.change)}
            </span>
          </div>
        ))}
        {f.void && <strong className="stamp-void">Anulada</strong>}
      </div>
    </PrintDocument>
  )
}

function PayLink({ o, close }: { o: Order; close: () => void }) {
  const s = useStore(),
    client = byId(s.clients, o.client),
    accounts = extra(s, 'facturacion', 'cuentas', defaults),
    [method, set] = useState<Method>('Pago Móvil'),
    [edit, change] = useState(false),
    left = due(s, o),
    sent = reports(s).find((r) => r.order === o.id && r.status === 'Por confirmar'),
    url = 'https://atarraya.app/pagar/' + o.id
  const inBs = method === 'Pago Móvil'
  return (
    <Modal title={'Enlace de cobro · ' + o.id} close={close} wide>
      <div className="paylink">
        <div className="stack">
          <p>
            El cliente ve el monto a la tasa del día en que paga. Hoy son{' '}
            <b>{number(s.settings.rate)} Bs/$</b>.
          </p>
          <code>{url}</code>
          <Button
            onClick={async () =>
              notify((await copyText(url)) ? 'Enlace copiado' : 'Copia el enlace seleccionándolo.')
            }
          >
            <Copy />
            Copiar enlace
          </Button>
          {s.role === 'Dueño' && (
            <Button
              tone="primary"
              disabled={!client.consent}
              onClick={() =>
                dispatch(
                  {
                    type: 'mensaje',
                    value: {
                      client: client.id,
                      channel: client.phone ? 'WhatsApp' : 'Instagram',
                      kind: 'Respuesta',
                      text:
                        'Tu pedido ' +
                        o.id +
                        ' suma ' +
                        money(left) +
                        ' (' +
                        bolivars(left, s.settings.rate) +
                        ' hoy). Puedes pagarlo aquí: ' +
                        url,
                    },
                  },
                  'Enlace enviado a ' + client.name,
                )
              }
            >
              <Send />
              Enviar por {client.phone ? 'WhatsApp' : 'Instagram'}
            </Button>
          )}
          {!client.consent && <small className="warn">El cliente retiró el permiso de contacto.</small>}
          <Button tone="ghost" onClick={() => change(!edit)}>
            Editar datos para recibir pagos
          </Button>
          {edit && (
            <form
              onSubmit={submit((d) => {
                if (
                  setExtra(
                    'facturacion',
                    'cuentas',
                    Object.fromEntries(Object.keys(defaults).map((k) => [k, str(d, k)])),
                    'Datos de cobro guardados',
                  )
                )
                  change(false)
              })}
            >
              {Object.keys(defaults).map((k) => (
                <Field key={k} label={k} name={k} required defaultValue={accounts[k]} />
              ))}
              <Button type="submit">Guardar datos</Button>
            </form>
          )}
        </div>
        <PhoneFrame>
          <div className="customer stack">
            <b>{company(s).name}</b>
            <div>
              <small>Pedido {o.id}</small>
              <h2>{money(left)}</h2>
              <span>{bolivars(left, s.settings.rate)}</span>
            </div>
            {o.lines.map((l, i) => (
              <div className="row" key={i}>
                <ProductArt p={productOf(s, l.sku)} variant={l.sku} size={48} />
                <span className="grow">
                  <b>{productOf(s, l.sku).name}</b>
                  <small>
                    {l.qty} × {variant(l.sku)}
                  </small>
                </span>
              </div>
            ))}
            {sent || !left ? (
              <div className="inset stack">
                <Check />
                <b>{left ? 'Recibimos tu referencia ' + sent!.reference : 'Pago confirmado'}</b>
                <small>{left ? 'La tienda la confirma antes de entregar.' : 'Gracias por tu compra.'}</small>
              </div>
            ) : (
              <form
                onSubmit={submit((d) => {
                  setExtra(
                    'facturacion',
                    'reportados',
                    [
                      {
                        id: 'RP' + s.seq + '-' + reports(s).length,
                        order: o.id,
                        method,
                        amount: left,
                        reference: str(d, 'ref'),
                        at: s.now,
                        status: 'Por confirmar',
                      } satisfies Report,
                      ...reports(s),
                    ],
                    'Pago reportado. Falta confirmarlo.',
                  )
                })}
              >
                <div className="pick">
                  {Object.keys(defaults).map((k) => (
                    <button
                      key={k}
                      type="button"
                      aria-pressed={k === method}
                      onClick={() => set(k as Method)}
                    >
                      {k}
                    </button>
                  ))}
                </div>
                <div className="inset">
                  <b>{inBs ? bolivars(left, s.settings.rate) : money(left)}</b>
                  <small>{accounts[method]}</small>
                </div>
                <Field label="Referencia" name="ref" required minLength={5} />
                <Button type="submit" tone="primary">
                  Ya pagué
                </Button>
              </form>
            )}
          </div>
        </PhoneFrame>
      </div>
    </Modal>
  )
}

function NoteForm({ o, close }: { o: Order; close: () => void }) {
  const s = useStore()
  return (
    <Modal title="Nota de crédito o débito" close={close}>
      <p>
        Una nota de crédito baja lo que debe el cliente. Una de débito lo sube. Saldo actual:{' '}
        {money(due(s, o))}.
      </p>
      <form
        onSubmit={submit((d) => {
          if (
            dispatch(
              {
                type: 'notaFiscal',
                id: o.id,
                kind: str(d, 'kind') as 'Crédito',
                amount: cents(str(d, 'amount')),
                reason: str(d, 'reason'),
              },
              'Nota registrada',
            )
          )
            close()
        })}
      >
        <Select label="Tipo" name="kind">
          <option>Crédito</option>
          <option>Débito</option>
        </Select>
        <Field label="Importe en USD" name="amount" type="number" step=".01" min=".01" required />
        <Field label="Motivo" name="reason" required placeholder="Ajuste por prenda con detalle" />
        <Button type="submit" tone="primary">
          Emitir nota
        </Button>
      </form>
    </Modal>
  )
}

function Detail({ f }: { f: Invoice }) {
  const s = useStore(),
    o = byId(s.orders, f.order),
    st = status(s, f),
    [mode, set] = useState(''),
    open = o.stage === 'Pedido' && due(s, o) > 0
  return (
    <Modal side routed title={f.id} close={() => back('facturacion/facturas')}>
      <div className="spread">
        <div>
          <h2>{money(open ? due(s, o) : total(s, o))}</h2>
          <small>
            {open ? 'Por cobrar' : 'Total'} · {o.branch}
          </small>
        </div>
        <Badge className={tone[st]}>{st}</Badge>
      </div>
      {open && (
        <div className="row">
          <Button tone="primary" onClick={() => set('pay')}>
            <Wallet />
            Cobrar
          </Button>
          <Button onClick={() => set('link')}>
            <Link2 />
            Enlace de cobro
          </Button>
          <Button onClick={() => set('note')}>Emitir nota</Button>
        </div>
      )}
      <Document f={f} />
      <div className="row">
        <a className="btn" href={'#ventas/pedidos/' + o.id}>
          Ver pedido {o.id}
        </a>
        {s.role === 'Dueño' && (
          <a className="btn" href={'#crm/bandeja/' + o.client}>
            <MessageCircle />
            Abrir chat
          </a>
        )}
        {s.role === 'Dueño' && !f.void && (
          <Confirm
            label="Anular factura"
            action={() => dispatch({ type: 'anularPedido', id: o.id }, f.id + ' anulada')}
          >
            Se revierte todo: existencia, asientos, comisión, sello y recompra de {o.id}.
          </Confirm>
        )}
      </div>
      {mode === 'pay' && <PayForm o={o} close={() => set('')} />}
      {mode === 'link' && <PayLink o={o} close={() => set('')} />}
      {mode === 'note' && <NoteForm o={o} close={() => set('')} />}
    </Modal>
  )
}

function Invoices() {
  const s = useStore(),
    [q, set] = useRemember('facturas.q', ''),
    [only, choose] = useRemember('facturas.estado', ''),
    [max, more] = useRemember('facturas.max', 25)
  const list = s.invoices.filter((f) => {
    const o = byId(s.orders, f.order)
    return (
      scoped(s, [o]).length &&
      (!only || status(s, f) === only) &&
      matches(q, f.id, o.id, byId(s.clients, o.client).name)
    )
  })
  return (
    <Card className="stack">
      <div className="spread toolbar">
        <Filter value={q} onChange={set} placeholder="Factura, pedido o cliente" />
        <Select aria-label="Estado" value={only} onChange={(e) => choose(e.target.value)}>
          <option value="">Todas</option>
          {Object.keys(tone).map((k) => (
            <option key={k}>{k}</option>
          ))}
        </Select>
      </div>
      <AdaptiveList
        empty={<Empty title="Sin facturas con estos criterios" />}
        desktop={{
          heads: ['Factura', 'Cliente', 'Fecha', 'Estado', 'En bolívares', 'Total'],
          rows: list.slice(0, max).map((f) => {
            const o = byId(s.orders, f.order),
              st = status(s, f)
            return {
              key: f.id,
              cells: [
                <a className="link" href={'#facturacion/facturas/' + f.id}>
                  {f.id}
                </a>,
                byId(s.clients, o.client).name,
                short(f.at),
                <Badge className={tone[st]}>{st}</Badge>,
                <small>{bolivars(total(s, o), f.rate)}</small>,
                <b>{money(total(s, o))}</b>,
              ],
            }
          }),
        }}
        rows={list.slice(0, max).map((f) => {
          const o = byId(s.orders, f.order),
            st = status(s, f)
          return {
            key: f.id,
            title: byId(s.clients, o.client).name,
            description: f.id + ' · ' + date(f.at),
            value: (
              <>
                {money(total(s, o))}
                <small className={st === 'Vencida' ? 'warn' : ''}>{st}</small>
              </>
            ),
            href: '#facturacion/facturas/' + f.id,
          }
        })}
      />
      {list.length > max && <Button onClick={() => more(max + 25)}>Ver más facturas</Button>}
    </Card>
  )
}

const samples = [
  'Quiero 2 camisas de rayas talla M y una falda midi en S. Pago por Pago Móvil.',
  'Me llevo el vestido sol talla L, pago por Zelle',
  '¿Me apartas una chaqueta roma talla M?',
]
function FromChat() {
  const s = useStore(),
    people = scoped(s, s.clients).slice(0, 30),
    [id, choose] = useState(people[0].id),
    [text, write] = useState(samples[0]),
    [made, done] = useState(''),
    [pay, charge] = useState(false),
    [link, share] = useState(false),
    [own, adjust] = useState<Line[]>()
  const client = byId(s.clients, id),
    reading = readChat(s, client, text),
    lines = own ?? reading.lines,
    amount = sum(lines, (l) => productOf(s, l.sku).price * l.qty),
    order = made ? s.orders.find((o) => o.id === made) : undefined,
    f = order && invoice(s, order),
    step = !order ? 0 : order.stage === 'Pagado' ? 3 : 1
  function restart(next = id, message = text) {
    choose(next)
    write(message)
    done('')
    adjust(undefined)
  }
  function issue() {
    const orderId = 'P-' + (s.orders.length + 1001)
    const actions: Action[] = [
      { type: 'mensaje', value: { client: id, channel: 'WhatsApp', kind: 'Cliente', text } },
      {
        type: 'crearPedido',
        value: {
          client: id,
          branch: client.branch,
          seller: client.owner,
          lines,
          source: 'WhatsApp',
          stage: 'Pedido',
        },
      },
      { type: 'emitirFactura', id: orderId },
    ]
    if (dispatch(actions, 'Pedido y factura listos')) done(getState().orders[0].id)
  }
  return (
    <>
      <ol className="line-steps" aria-label="Avance">
        {['Mensaje', 'Factura', 'Pago', 'Todo al día'].map((x, i) => (
          <li key={x} className={i <= step ? 'on' : ''}>
            <i>{i < step || step === 3 ? <Check /> : i + 1}</i>
            {x}
          </li>
        ))}
      </ol>
      <div className="chat-bill">
        <section className="bubble-side stack">
          <div className="row">
            <Avatar name={client.name} />
            <Select
              aria-label="Cliente"
              className="grow"
              value={id}
              onChange={(e) => restart(e.target.value)}
            >
              {people.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </Select>
          </div>
          <label className="client-says">
            <span className="hidden-label">Mensaje del cliente</span>
            <textarea
              rows={4}
              value={text}
              disabled={!!order}
              onChange={(e) => restart(id, e.target.value)}
            />
          </label>
          <div className="stack found" aria-live="polite">
            {reading.found.map((x) => (
              <div className="row" key={x.sku}>
                <ProductArt p={productOf(s, x.sku)} variant={x.sku} size={42} />
                <span className="grow">
                  <b>
                    {x.qty} × {productOf(s, x.sku).name}
                  </b>
                  <small>
                    {x.why} · {x.available} disponibles
                  </small>
                </span>
              </div>
            ))}
            {reading.method && <small>Forma de pago del mensaje: {reading.method}</small>}
            {!order &&
              reading.missing.map((m) => (
                <small className="warn" key={m}>
                  <CircleAlert /> {m}
                </small>
              ))}
          </div>
          {!order && (
            <div className="row tries">
              {samples.map((t, i) => (
                <Button key={t} onClick={() => restart(id, t)}>
                  Mensaje {i + 1}
                </Button>
              ))}
            </div>
          )}
          <AIPrice />
        </section>
        <ArrowRight className="chat-arrow" />
        <section className="live-bill">
          {f && order ? (
            <div className="stack">
              <div className="spread">
                <h2>{f.id}</h2>
                <Badge className={tone[status(s, f)]}>{status(s, f)}</Badge>
              </div>
              <Document f={f} />
              {order.stage === 'Pagado' ? (
                <div className="chain stack">
                  <b>Con ese cobro también cambió:</b>
                  {[
                    ['Inventario', 'inventario/productos/' + productOf(s, order.lines[0].sku).id],
                    ['Cuentas', 'contable/diario'],
                    ['Comisión de ' + byId(s.people, order.seller).name.split(' ')[0], 'ventas/comisiones'],
                    ['Sello y próxima recompra', 'marketing/tarjeta/' + order.client],
                  ].map(([t, h]) => (
                    <a key={t} href={'#' + h}>
                      <Check />
                      {t}
                    </a>
                  ))}
                  <Button onClick={() => restart(id, samples[(samples.indexOf(text) + 1) % samples.length])}>
                    Facturar otro mensaje
                  </Button>
                </div>
              ) : (
                <div className="row">
                  <Button tone="primary" onClick={() => charge(true)}>
                    <Wallet />
                    Confirmar pago
                  </Button>
                  <Button onClick={() => share(true)}>
                    <Link2 />
                    Enlace de cobro
                  </Button>
                </div>
              )}
            </div>
          ) : (
            <div className="stack">
              <div className="spread">
                <h2>Factura preparada</h2>
                <Badge>Sin emitir</Badge>
              </div>
              {lines.length ? (
                lines.map((l, i) => (
                  <div className="spread bill-row" key={l.sku}>
                    <span className="grow">
                      <b>{productOf(s, l.sku).name}</b>
                      <small>{variant(l.sku)}</small>
                    </span>
                    <input
                      className="qty"
                      type="number"
                      inputMode="numeric"
                      min={1}
                      aria-label={'Cantidad de ' + productOf(s, l.sku).name}
                      value={l.qty || ''}
                      onChange={(e) =>
                        adjust(lines.map((x, j) => (i === j ? { ...x, qty: +e.target.value } : x)))
                      }
                    />
                    <b>{money(productOf(s, l.sku).price * l.qty)}</b>
                  </div>
                ))
              ) : (
                <Empty title="Escribe lo que pidió el cliente">
                  Por ejemplo, «quiero una camisa de lino talla M».
                </Empty>
              )}
              <div className="spread">
                <span>
                  <h2>{money(amount)}</h2>
                  <small>{bolivars(amount, s.settings.rate)}</small>
                </span>
                <Button tone="primary" disabled={!lines.length} onClick={issue}>
                  <ReceiptText />
                  Aprobar y facturar
                </Button>
              </div>
            </div>
          )}
        </section>
      </div>
      {pay && order && <PayForm o={order} close={() => charge(false)} />}
      {link && order && <PayLink o={order} close={() => share(false)} />}
    </>
  )
}

function ConfirmPayments() {
  const s = useStore(),
    all = reports(s).filter((r) => scoped(s, [byId(s.orders, r.order)]).length),
    list = all.filter((r) => r.status === 'Por confirmar'),
    past = all.filter((r) => r.status !== 'Por confirmar')
  function decide(r: Report, ok: boolean) {
    const value = reports(s).map((x) =>
      x.id === r.id ? { ...x, status: ok ? 'Confirmado' : 'Rechazado' } : x,
    )
    const o = byId(s.orders, r.order)
    const actions: Action[] = [{ type: 'extra', module: 'facturacion', key: 'reportados', value }]
    if (ok)
      actions.unshift({
        type: 'registrarPago',
        id: o.id,
        parts: [{ method: r.method, amount: r.amount, reference: r.reference }],
      })
    dispatch(actions, ok ? 'Pago confirmado' : 'Pago rechazado')
  }
  return (
    <div className="stack">
      {!list.length && (
        <Card>
          <Empty title="Todos los pagos están revisados">
            Aquí llegan las referencias que envían los clientes desde el enlace de cobro.
          </Empty>
        </Card>
      )}
      {list.map((r) => {
        const o = byId(s.orders, r.order),
          c = byId(s.clients, o.client),
          clash = s.payments.some((p) => p.reference === r.reference && !p.void)
        return (
          <Card key={r.id} className={'report ' + (clash ? 'risk' : '')}>
            <Avatar name={c.name} />
            <div className="grow">
              <h3>{c.name}</h3>
              <small>
                {r.method} · Ref. {r.reference} · {short(r.at)}
              </small>
              <p className={clash ? 'warn' : 'muted'}>
                {clash
                  ? receiptStatus(s, r.reference, c.id)
                  : 'Comprueba en tu banco que llegó el monto exacto con esta referencia.'}
              </p>
            </div>
            <div className="amount">
              <b>{money(r.amount)}</b>
              <small>
                {r.method === 'Pago Móvil' ? bolivars(r.amount, s.settings.rate) : 'Debe ' + money(due(s, o))}
              </small>
            </div>
            <div className="row">
              {!clash && (
                <Button tone="primary" onClick={() => decide(r, true)}>
                  <Check />
                  Ya llegó
                </Button>
              )}
              <Button tone={clash ? 'danger' : ''} onClick={() => decide(r, false)}>
                <X />
                Rechazar
              </Button>
              <a className="btn" href={'#facturacion/facturas/' + (invoice(s, o)?.id ?? '')}>
                Ver factura
              </a>
            </div>
          </Card>
        )
      })}
      {past.length > 0 && (
        <Card>
          <Heading title="Revisados" />
          {past.map((r) => (
            <Row
              key={r.id}
              title={r.order + ' · ' + money(r.amount)}
              description={r.method + ' · ' + r.reference}
              href={'#ventas/pedidos/' + r.order}
            >
              <Badge className={r.status === 'Rechazado' ? 'amber' : ''}>{r.status}</Badge>
            </Row>
          ))}
        </Card>
      )}
    </div>
  )
}

function Receivable() {
  const s = useStore(),
    list = pending(s),
    ready = collectable(s),
    days = graceDays(s),
    [order, pay] = useState<Order>()
  const groups = (
    [
      ['Hasta 7 días', 0, 7],
      ['De 8 a 15 días', 8, 15],
      ['Más de 15 días', 16, Infinity],
    ] as const
  ).map(([name, a, b]) => ({
    name,
    value: sum(
      list.filter((o) => {
        const n = age(s, invoice(s, o)!.at)
        return n >= a && n <= b
      }),
      (o) => due(s, o),
    ),
  }))
  const all = sum(list, (o) => due(s, o))
  const ask = (orders: Order[]) =>
    dispatch(
      orders.map((o) => ({
        type: 'solicitar',
        kind: 'Cobro',
        ref: o.id,
        title: 'Recordar pago a ' + byId(s.clients, o.client).name,
      })),
      orders.length === 1 ? 'Recordatorio en Por aprobar' : orders.length + ' recordatorios en Por aprobar',
    )
  return (
    <div className="two">
      <Card className="stack">
        <div>
          <small>Te deben</small>
          <h2 className="big">{money(all)}</h2>
        </div>
        <div
          className="aging"
          role="img"
          aria-label={groups.map((g) => g.name + ' ' + money(g.value)).join(', ')}
        >
          {groups.map(
            (g, i) => g.value > 0 && <i key={g.name} className={'a' + i} style={{ flex: g.value }} />,
          )}
        </div>
        <div className="spread aging-keys">
          {groups.map((g, i) => (
            <span key={g.name}>
              <i className={'a' + i} />
              {g.name}
              <b>{money(g.value)}</b>
            </span>
          ))}
        </div>
        {list.length ? (
          list.map((o) => {
            const f = invoice(s, o)!,
              c = byId(s.clients, o.client),
              asked = s.approvals.find(
                (a) => a.kind === 'Cobro' && a.ref === o.id && a.status !== 'Cancelada',
              )
            return (
              <div className="debt" key={o.id}>
                <Avatar name={c.name} />
                <a className="grow" href={'#facturacion/facturas/' + f.id}>
                  <b>{c.name}</b>
                  <small>
                    {f.id} · {age(s, f.at)} días
                    {paid(s, o) > 0 && ' · Abonó ' + money(paid(s, o))}
                    {asked && ' · Recordatorio ' + asked.status.toLowerCase()}
                    {!c.consent && ' · Sin permiso de contacto'}
                  </small>
                </a>
                <b>{money(due(s, o))}</b>
                <Button onClick={() => pay(o)}>Cobrar</Button>
              </div>
            )
          })
        ) : (
          <Empty title="Nadie te debe" />
        )}
      </Card>
      <section className="collector stack">
        <span className="row">
          <BellRing />
          Cobrador automático
        </span>
        <h2>
          {ready.length
            ? ready.length + (ready.length === 1 ? ' recordatorio listo' : ' recordatorios listos')
            : 'Todo al día'}
        </h2>
        <p>Prepara un mensaje amable para cada factura vencida. Ninguno sale sin que lo apruebes.</p>
        {ready[0] && (
          <blockquote>
            Te queda un saldo de {money(due(s, ready[0]))} en el pedido {ready[0].id}.
          </blockquote>
        )}
        <Select
          label="Recordar después de"
          value={days}
          onChange={(e) =>
            setExtra('facturacion', 'recordatorios', { days: +e.target.value }, 'Plazo actualizado')
          }
        >
          {[1, 3, 5, 7, 15].map((n) => (
            <option key={n} value={n}>
              {n} {n === 1 ? 'día' : 'días'}
            </option>
          ))}
        </Select>
        {ready.length > 0 && (
          <Button onClick={() => ask(ready)}>
            Preparar {money(sum(ready, (o) => due(s, o)))} <ArrowRight />
          </Button>
        )}
        <AIPrice />
      </section>
      {order && <PayForm o={order} close={() => pay(undefined)} />}
    </div>
  )
}

function Leaks() {
  const s = useStore(),
    list = leaks(s)
  return (
    <Card className="stack">
      <div className="spread">
        <div>
          <small>Dinero que se puede escapar</small>
          <h2 className="big">{money(sum(list, (l) => l.amount))}</h2>
        </div>
        <ShieldCheck className="seal" />
      </div>
      {list.length ? (
        list.map((l) => (
          <div className="debt" key={l.id}>
            <span className="tile amber">
              <CircleAlert />
            </span>
            <span className="grow">
              <b>{l.title}</b>
              <small>{l.detail}</small>
            </span>
            <b>{money(l.amount)}</b>
            <a className="btn" href={l.href}>
              {l.action}
            </a>
          </div>
        ))
      ) : (
        <Empty title="Sin fugas a la vista">
          Revisamos pedidos sin factura, cobros vencidos, descuentos y referencias repetidas.
        </Empty>
      )}
    </Card>
  )
}

function Ready() {
  const s = useStore(),
    { checks, score } = readiness(s),
    [edit, set] = useState(false),
    c = company(s),
    left = Math.ceil((deadline2027 - s.now) / day),
    done = extra<string[]>(s, 'facturacion', 'diagnostico', [])
  return (
    <div className="two">
      <Card className="stack">
        <Heading title="¿Tu negocio está listo?" />
        {checks.map((x) => (
          <div className="debt" key={x.key}>
            <span className={'tile ' + (x.ok ? '' : 'amber')}>{x.ok ? <Check /> : <CircleAlert />}</span>
            <span className="grow">
              <b>{x.title}</b>
              <small>{x.help}</small>
            </span>
            {x.key === 'datos' ? (
              <Button onClick={() => set(true)}>{x.ok ? 'Editar' : 'Completar'}</Button>
            ) : x.auto ? (
              <Badge className={x.ok ? '' : 'amber'}>{x.ok ? 'Listo' : 'Pendiente'}</Badge>
            ) : (
              <Button
                aria-pressed={x.ok}
                onClick={() =>
                  setExtra(
                    'facturacion',
                    'diagnostico',
                    x.ok ? done.filter((k) => k !== x.key) : [...done, x.key],
                  )
                }
              >
                {x.ok ? 'Desmarcar' : 'Marcar como listo'}
              </Button>
            )}
          </div>
        ))}
      </Card>
      <section className="collector stack">
        <span className="row">
          <FileText />
          Nuevo régimen de facturación
        </span>
        <h2>{left > 0 ? left + ' días' : 'Ya está vigente'}</h2>
        <p>Entra en vigor el 19 de abril de 2027 y la factura digital pasa a ser la vía principal.</p>
        <div>
          <div className="spread">
            <span>Preparación</span>
            <b>{score} %</b>
          </div>
          <Meter label="Preparación" value={score} />
        </div>
        <small>Esta revisión te orienta. Confirma con tu contador cómo aplica a tu empresa.</small>
      </section>
      {edit && (
        <Modal title="Datos fiscales" close={() => set(false)}>
          <form
            onSubmit={submit((d) => {
              if (
                setExtra(
                  'facturacion',
                  'empresa',
                  Object.fromEntries(['name', 'rif', 'address', 'phone', 'email'].map((k) => [k, str(d, k)])),
                  'Datos fiscales guardados',
                )
              )
                set(false)
            })}
          >
            <Field label="Nombre o razón social" name="name" required defaultValue={c.name} />
            <Field
              label="RIF"
              name="rif"
              required
              pattern="[JGVEPCjgvepc]-?[0-9]{8}-?[0-9]"
              title="Una letra, ocho números y el dígito final. Por ejemplo, J-12345678-9"
              defaultValue={c.rif}
            />
            <Field label="Dirección fiscal" name="address" required defaultValue={c.address} />
            <Field label="Teléfono" name="phone" type="tel" required defaultValue={c.phone} />
            <Field label="Correo" name="email" type="email" required defaultValue={c.email} />
            <Button type="submit" tone="primary">
              Guardar datos
            </Button>
          </form>
        </Modal>
      )}
    </div>
  )
}

function NewInvoice({ close }: { close: () => void }) {
  const s = useStore(),
    [scratch, set] = useState(false),
    list = scoped(s, s.orders).filter((o) => o.stage === 'Pedido' && !invoice(s, o))
  function issue(id: string) {
    if (dispatch({ type: 'emitirFactura', id }, 'Factura emitida')) {
      close()
      go('facturacion', 'facturas', getState().invoices[0].id)
    }
  }
  if (scratch) return <OrderForm close={close} onDone={issue} />
  return (
    <Modal title="Nueva factura" close={close}>
      <h3>Pedidos listos para facturar</h3>
      <div>
        {list.map((o) => (
          <Row
            key={o.id}
            title={byId(s.clients, o.client).name}
            description={o.id + ' · ' + label(s, o.lines[0].sku)}
            onClick={() => issue(o.id)}
          >
            <b>{money(total(s, o))}</b>
          </Row>
        ))}
        {!list.length && <small>Todos los pedidos ya tienen factura.</small>}
      </div>
      {s.role === 'Dueño' && (
        <Button tone="primary" onClick={() => set(true)}>
          <Plus />
          Factura desde cero
        </Button>
      )}
    </Modal>
  )
}

export default function Billing() {
  const s = useStore(),
    [, tab = 'facturas', id] = useRoute(),
    [creating, create] = useState(false),
    phone = usePhone(),
    owner = s.role === 'Dueño'
  const f = tab === 'facturas' ? s.invoices.find((x) => x.id === id || x.order === id) : undefined
  const month = s.payments.filter(
      (p) =>
        !p.void &&
        date(p.at, { month: 'numeric', year: 'numeric' }) ===
          date(s.now, { month: 'numeric', year: 'numeric' }) &&
        scoped(s, [byId(s.orders, p.order)]).length,
    ),
    owed = pending(s),
    waiting = reports(s).filter((r) => r.status === 'Por confirmar').length
  const tabs = {
    'facturacion/facturas': 'Facturas',
    ...(owner ? { 'facturacion/chat': 'Del chat a la factura' } : {}),
    'facturacion/confirmar': 'Confirmar pagos' + (waiting ? ' · ' + waiting : ''),
    'facturacion/cobrar': 'Por cobrar',
    'facturacion/fugas': 'Control de fugas',
    'facturacion/2027': 'Abril 2027',
  }
  function download() {
    exportCSV('facturas', [
      [
        'Factura',
        'Pedido',
        'Fecha',
        'Cliente',
        'Estado',
        'Base USD',
        'IVA USD',
        'Total USD',
        'Tasa',
        'Total Bs',
      ],
      ...s.invoices.map((x) => {
        const o = byId(s.orders, x.order),
          n = total(s, o),
          t = taxes(n, s.settings.tax)
        return [
          x.id,
          o.id,
          date(x.at, { day: '2-digit', month: '2-digit', year: 'numeric' }),
          byId(s.clients, o.client).name,
          status(s, x),
          t.base / 100,
          t.tax / 100,
          n / 100,
          x.rate,
          (n * x.rate) / 100,
        ]
      }),
    ])
    notify('Facturas exportadas')
  }
  return (
    <div className="billing">
      <Header
        title="Facturación"
        subtitle={phone ? money(sum(owed, (o) => due(s, o))) + ' por cobrar' : 'Del pedido al dinero en caja'}
        more={<Button onClick={download}>Exportar facturas</Button>}
      >
        <Button tone="primary" onClick={() => create(true)}>
          <Plus />
          Nueva factura
        </Button>
      </Header>
      <Tabs items={tabs} active={'facturacion/' + tab} />
      {tab === 'chat' && owner ? (
        <FromChat />
      ) : tab === 'confirmar' ? (
        <ConfirmPayments />
      ) : tab === 'cobrar' ? (
        <Receivable />
      ) : tab === 'fugas' ? (
        <Leaks />
      ) : tab === '2027' ? (
        <Ready />
      ) : (
        <>
          <Metrics
            items={[
              {
                label: 'Cobrado este mes',
                value: money(sum(month, (p) => p.amount - p.change)),
                hint: month.length + ' pagos',
              },
              {
                label: 'Por cobrar',
                value: money(sum(owed, (o) => due(s, o))),
                hint: owed.length + ' facturas',
                href: '#facturacion/cobrar',
              },
              {
                label: 'Pagos por confirmar',
                value: waiting,
                hint: waiting ? 'Revisa la referencia' : 'Al día',
                alert: waiting > 0,
                href: '#facturacion/confirmar',
              },
              {
                label: 'Método más usado',
                value: [...methods].sort(
                  (a, b) =>
                    month.filter((p) => p.method === b).length - month.filter((p) => p.method === a).length,
                )[0],
                hint: 'Este mes',
              },
            ]}
          />
          <Invoices />
        </>
      )}
      {f && <Detail key={f.id} f={f} />}
      {creating && <NewInvoice close={() => create(false)} />}
    </div>
  )
}
