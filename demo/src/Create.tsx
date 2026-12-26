import { useState } from 'react'
import { Wallet, ShoppingBag, ReceiptText, UserPlus, CalendarPlus } from 'lucide-react'
import {
  useStore,
  scoped,
  byId,
  money,
  due,
  PayForm,
  Button,
  Field,
  Select,
  submit,
  str,
  cents,
  branches,
  dispatch,
  fromInput,
  localInput,
  BottomSheet,
  Row,
  go,
  Filter,
  matches,
  Empty,
  OrderForm,
} from './core'
import type { Branch, Order } from './core'
export function Create({ close }: { close: () => void }) {
  const s = useStore(),
    [mode, set] = useState(''),
    [q, write] = useState(''),
    [order, choose] = useState<Order>()
  const list = scoped(s, s.orders).filter(
    (o) => o.stage === 'Pedido' && due(s, o) > 0 && matches(q, o.id, byId(s.clients, o.client).name),
  )
  function done() {
    set('')
    close()
  }
  return (
    <BottomSheet title="Crear" close={close}>
      <div className="create-list">
        {s.role !== 'Contador' && <Row icon={<ShoppingBag />} title="Venta" onClick={() => set('Venta')} />}
        <Row icon={<Wallet />} title="Cobro" onClick={() => set('Cobro')} />
        {s.role !== 'Vendedor' && <Row icon={<ReceiptText />} title="Gasto" onClick={() => set('Gasto')} />}
        {s.role !== 'Contador' && (
          <Row
            icon={<UserPlus />}
            title="Cliente"
            onClick={() => {
              close()
              go('crm', 'nuevo')
            }}
          />
        )}
        <Row icon={<CalendarPlus />} title="Tarea" onClick={() => set('Tarea')} />
      </div>
      {mode === 'Venta' && <OrderForm close={done} />}
      {mode === 'Cobro' && (
        <BottomSheet title="Cobrar un pedido" close={() => set('')}>
          <Filter placeholder="Nombre o pedido" value={q} onChange={write} />
          {list.map((o) => (
            <Row
              key={o.id}
              title={byId(s.clients, o.client).name}
              description={o.id}
              onClick={() => choose(o)}
            >
              {money(due(s, o))}
            </Row>
          ))}
          {!list.length && <Empty title="Sin pedidos por cobrar" />}
          {order && <PayForm o={order} close={() => choose(undefined)} />}
        </BottomSheet>
      )}
      {mode === 'Gasto' && (
        <BottomSheet title="Registrar gasto" close={() => set('')}>
          <form
            onSubmit={submit((d) => {
              if (
                dispatch(
                  {
                    type: 'registrarAsiento',
                    value: {
                      memo: str(d, 'memo'),
                      amount: cents(str(d, 'amount')),
                      branch: str(d, 'branch') as Branch,
                      debit: 'Gastos',
                      credit: 'Caja',
                    },
                  },
                  'Gasto registrado en caja',
                )
              )
                done()
            })}
          >
            <Field label="Concepto" name="memo" required maxLength={90} placeholder="Transporte" />
            <Field label="Importe en USD" name="amount" type="number" step=".01" min=".01" required />
            <Select label="Sucursal" name="branch" defaultValue={s.scope === 'Todas' ? branches[0] : s.scope}>
              {branches.map((b) => (
                <option key={b}>{b}</option>
              ))}
            </Select>
            <Button type="submit" tone="primary">
              Confirmar gasto
            </Button>
          </form>
        </BottomSheet>
      )}
      {mode === 'Tarea' && (
        <BottomSheet title="Nueva tarea" close={() => set('')}>
          <form
            onSubmit={submit((d) => {
              if (
                dispatch(
                  {
                    type: 'crearTarea',
                    value: {
                      title: str(d, 'title'),
                      due: fromInput(str(d, 'due')),
                      owner: str(d, 'owner'),
                      kind: 'Tarea',
                    },
                  },
                  'Tarea creada',
                )
              )
                done()
            })}
          >
            <Field label="Tarea" name="title" required />
            <Field
              label="Vence"
              name="due"
              type="datetime-local"
              defaultValue={localInput(s.now + 3600000)}
              required
            />
            <Select
              label="Responsable"
              name="owner"
              defaultValue={s.role === 'Contador' ? 'U1' : s.role === 'Vendedor' ? 'U2' : 'U0'}
            >
              {s.people.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </Select>
            <Button type="submit" tone="primary">
              Guardar tarea
            </Button>
          </form>
        </BottomSheet>
      )}
    </BottomSheet>
  )
}
