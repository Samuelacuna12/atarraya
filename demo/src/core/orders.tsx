import { useState } from 'react'
import { Plus, Trash2 } from 'lucide-react'
import { branches, methods } from './types'
import type { Branch, Action, Order, Method, Line, DraftOrder } from './types'
import { money, bolivars, byId, sum, cents } from './format'
import { productOf, stock, due, invoice, variant, credit } from './selectors'
import { useStore, dispatch, getState } from './store'
import { Button, Field, Select, Modal, submit, str, IconButton } from './ui'
import { go, replaceRoute } from './navigation'
import { Steps } from './kit'
import { ProductArt } from './product'

export function SkuOptions() {
  const s = useStore()
  return s.products.map((p) => (
    <optgroup key={p.id} label={p.name}>
      {p.variants.map((v) => (
        <option key={v} value={p.id + ':' + v}>
          {p.name} · {v}
        </option>
      ))}
    </optgroup>
  ))
}
export function OrderForm({
  close,
  order,
  customer,
  sku,
  stage = 'Pedido',
  charge = false,
  routed = false,
  source,
  ad,
  onDone,
  initial,
}: {
  close: () => void
  order?: Order
  customer?: string
  sku?: string
  stage?: DraftOrder['stage']
  charge?: boolean
  routed?: boolean
  source?: string
  ad?: string
  onDone?: (id: string) => void
  initial?: Line[]
}) {
  const s = useStore()
  const [client, setClient] = useState(order?.client ?? customer ?? s.clients[0].id)
  const c = byId(s.clients, client),
    p = byId(s.products, c.interest)
  const [branch, setBranch] = useState(order?.branch ?? (s.scope === 'Todas' ? c.branch : s.scope))
  const [lines, setLines] = useState<Line[]>(
    order?.lines ??
      initial ?? [
        {
          sku: sku ?? p.id + ':' + (p.variants.find((v) => v.startsWith(c.size + ' ')) ?? p.variants[0]),
          qty: 1,
        },
      ],
  )
  const [discount, setDiscount] = useState(order?.discount ?? 0)
  const [phase, setPhase] = useState(order?.stage ?? stage)
  const amount = Math.round((sum(lines, (l) => productOf(s, l.sku).price * l.qty) * (100 - discount)) / 100)
  function update(i: number, patch: Partial<Line>) {
    setLines(lines.map((l, j) => (j === i ? { ...l, ...patch } : l)))
  }
  function save(d: FormData) {
    const value: DraftOrder = {
      client,
      branch,
      seller: str(d, 'seller'),
      lines,
      stage: phase as DraftOrder['stage'],
      discount,
      source: source ?? order?.source ?? 'Tienda',
      note: str(d, 'note'),
      ad: str(d, 'ad') || undefined,
    }
    const id = order?.id ?? 'P-' + (s.orders.length + 1001)
    const actions: Action[] = [order ? { type: 'editarPedido', id, value } : { type: 'crearPedido', value }]
    if (charge)
      actions.push({
        type: 'registrarPago',
        id,
        parts: [{ amount, method: str(d, 'method') as Method, reference: str(d, 'ref') }],
      })
    if (
      dispatch(
        actions,
        charge ? 'Pago registrado' : phase + (phase === 'Cotización' ? ' guardada · ' : ' guardado · ') + id,
      )
    ) {
      if (onDone) return onDone(order?.id ?? getState().orders[0].id)
      if (!routed) close()
      ;(routed ? replaceRoute : go)('ventas', 'pedidos', order?.id ?? getState().orders[0].id)
    }
  }
  return (
    <Modal
      title={charge ? 'Crear y cobrar' : order ? 'Editar ' + order.id : 'Nueva venta'}
      close={close}
      wide
      routed={routed}
    >
      <form onSubmit={submit(save)}>
        <Steps phoneOnly labels={['Cliente y tienda', 'Productos', charge ? 'Cobro' : 'Confirmación']}>
          <div className="grid2">
            <Select label="Cliente" value={client} onChange={(e) => setClient(e.target.value)}>
              {s.clients.map((x) => (
                <option key={x.id} value={x.id}>
                  {x.name}
                </option>
              ))}
            </Select>
            <Select label="Sucursal" value={branch} onChange={(e) => setBranch(e.target.value as Branch)}>
              {branches.map((b) => (
                <option key={b}>{b}</option>
              ))}
            </Select>
            <Select label="Responsable" name="seller" defaultValue={order?.seller ?? c.owner} key={client}>
              {s.people.map((x) => (
                <option key={x.id} value={x.id}>
                  {x.name}
                </option>
              ))}
            </Select>
            {!charge && (
              <Select
                label="Etapa"
                value={phase}
                onChange={(e) => setPhase(e.target.value as Order['stage'])}
              >
                {['Contacto', 'Cotización', 'Pedido'].map((b) => (
                  <option key={b}>{b}</option>
                ))}
              </Select>
            )}
          </div>
          <>
            {lines.map((l, i) => {
              const prod = productOf(s, l.sku),
                n = stock(s, l.sku, branch)
              return (
                <div key={i} className="inset stack">
                  <div className="row">
                    <ProductArt p={prod} variant={l.sku} />
                    <div className="grow">
                      <Select
                        aria-label={'Producto ' + (i + 1)}
                        value={l.sku}
                        onChange={(e) => update(i, { sku: e.target.value })}
                      >
                        <SkuOptions />
                      </Select>
                    </div>
                    <input
                      className="qty"
                      inputMode="numeric"
                      aria-label={'Unidades ' + (i + 1)}
                      required
                      type="number"
                      min={1}
                      value={l.qty || ''}
                      onChange={(e) => update(i, { qty: +e.target.value })}
                    />
                    {lines.length > 1 && (
                      <IconButton
                        label="Quitar producto"
                        onClick={() => setLines(lines.filter((_, j) => j !== i))}
                      >
                        <Trash2 />
                      </IconButton>
                    )}
                  </div>
                  <div className="spread">
                    <small>
                      {prod.name} · {variant(l.sku)} · {n} disponibles
                    </small>
                    <strong>{money(prod.price * l.qty)}</strong>
                  </div>
                </div>
              )
            })}
            <Button
              onClick={() =>
                setLines([...lines, { sku: s.products[0].id + ':' + s.products[0].variants[0], qty: 1 }])
              }
            >
              <Plus />
              Agregar producto
            </Button>
          </>
          <>
            <div className="grid2">
              <Field
                label="Descuento (%)"
                type="number"
                min={0}
                max={s.role === 'Dueño' ? 99 : s.agent.limit}
                value={discount}
                onChange={(e) => setDiscount(+e.target.value)}
              />
              <Select name="ad" label="Anuncio de origen" defaultValue={ad ?? order?.ad}>
                <option value="">Sin anuncio</option>
                {s.ads
                  .filter((a) => lines.some((l) => productOf(s, l.sku).id === a.product))
                  .map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.name}
                    </option>
                  ))}
              </Select>
            </div>
            <Field label="Nota del pedido" name="note" defaultValue={order?.note} />
            {charge && (
              <div className="grid2">
                <Select label="Método de pago" name="method">
                  {methods.map((m) => (
                    <option key={m}>{m}</option>
                  ))}
                </Select>
                <Field label="Referencia" name="ref" />
              </div>
            )}
            <div className="spread">
              <h3>
                {money(amount)} · {bolivars(amount, s.settings.rate)}
              </h3>
              <Button type="submit" tone="primary">
                {charge ? 'Confirmar cobro' : order ? 'Guardar cambios' : 'Crear ' + phase.toLowerCase()}
              </Button>
            </div>
          </>
        </Steps>
      </form>
    </Modal>
  )
}
export function PayForm({ o, close }: { o: Order; close: () => void }) {
  const s = useStore(),
    balance = due(s, o)
  const [parts, set] = useState([{ method: methods[0] as Method, amount: balance / 100, reference: '' }])
  const values = parts.map((x) => ({
    ...x,
    amount: cents(x.amount / (['Bs', 'Pago Móvil'].includes(x.method) ? s.settings.rate : 1)),
  }))
  const left = balance - sum(values, (x) => x.amount)
  return (
    <Modal title={'Cobrar ' + o.id} close={close}>
      <h3>
        {money(balance)} · {bolivars(balance, s.settings.rate)}
      </h3>
      <p>
        Saldo a favor de {money(credit(s, o.client))} · Original a {invoice(s, o)?.rate ?? s.settings.rate}{' '}
        Bs/$ · Cobro a {s.settings.rate} Bs/$
      </p>
      <form
        onSubmit={submit(() => {
          if (dispatch({ type: 'registrarPago', id: o.id, parts: values }, 'Pago registrado')) close()
        })}
      >
        {parts.map((x, i) => {
          const update = (v: Partial<typeof x>) =>
            set(parts.map((part, j) => (i === j ? { ...part, ...v } : part)))
          return (
            <div key={i} className="inset stack">
              <div className="grid2">
                <Select
                  label="Método"
                  value={x.method}
                  onChange={(e) => {
                    const method = e.target.value as Method
                    update({
                      method,
                      amount:
                        Math.round(
                          values[i].amount * (['Bs', 'Pago Móvil'].includes(method) ? s.settings.rate : 1),
                        ) / 100,
                    })
                  }}
                >
                  {methods.map((m) => (
                    <option key={m}>{m}</option>
                  ))}
                </Select>
                <Field
                  label={'Importe ' + (['Bs', 'Pago Móvil'].includes(x.method) ? 'en Bs' : 'en USD')}
                  type="number"
                  step=".01"
                  min=".01"
                  required
                  value={x.amount || ''}
                  onChange={(e) => update({ amount: +e.target.value })}
                />
              </div>
              <Field
                label="Referencia (opcional)"
                value={x.reference}
                onChange={(e) => update({ reference: e.target.value })}
              />
              {parts.length > 1 && (
                <Button onClick={() => set(parts.filter((_, j) => i !== j))}>Quitar método</Button>
              )}
            </div>
          )
        })}
        <Button
          onClick={() =>
            set([...parts, { method: 'Efectivo', amount: Math.max(0, left) / 100, reference: '' }])
          }
        >
          Dividir pago
        </Button>
        <strong>
          {left < 0 ? 'Vuelto ' : 'Saldo pendiente '}
          {money(Math.abs(left))}
        </strong>
        <Button tone="primary" type="submit">
          Confirmar pago
        </Button>
      </form>
    </Modal>
  )
}
