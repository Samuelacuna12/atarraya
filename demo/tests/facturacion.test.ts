import { test } from 'node:test'
import assert from 'node:assert/strict'
import { seed } from '../src/core/seed'
import { run } from '../src/core/engine'
import { byId, sum } from '../src/core/format'
import { due, invoice } from '../src/core/selectors'
import { readChat, leaks, collectable, readiness, status, taxes } from '../src/modules/facturacion/logic'
const s = seed(Date.parse('2026-12-25T15:30:00-04:00'))
test('Facturación · el mensaje se convierte en líneas con talla y método', () => {
  const r = readChat(
    s,
    s.clients.find((c) => c.id === 'C0')!,
    'Quiero 2 camisas de rayas talla M y una falda midi en S. Pago por Pago Móvil.',
  )
  assert.equal(r.lines.length, 2)
  assert.equal(r.lines[0].qty, 2)
  assert.match(r.lines[0].sku, /:M /)
  assert.match(r.lines[1].sku, /:S /)
  assert.equal(r.method, 'Pago Móvil')
})
test('Facturación · fugas y cobros salen de las facturas reales', () => {
  assert.ok(leaks(s).length >= 3)
  const list = collectable(s)
  assert.ok(list.length)
  const o = s.orders.find((x) => x.stage === 'Pedido' && invoice(s, x))!
  const paid = run(s, { type: 'registrarPago', id: o.id, parts: [{ method: 'Efectivo', amount: due(s, o) }] })
  assert.ok(sum(leaks(paid), (x) => x.amount) < sum(leaks(s), (x) => x.amount))
  assert.equal(status(paid, invoice(paid, byId(paid.orders, o.id))!), 'Pagada')
})
test('Facturación · el IVA incluido no cambia el total y la guía 2027 responde a los datos', () => {
  const t = taxes(12200, 16)
  assert.equal(t.base + t.tax, 12200)
  assert.ok(readiness(s).checks.some((x) => x.ok) && readiness(s).checks.some((x) => !x.ok))
})
