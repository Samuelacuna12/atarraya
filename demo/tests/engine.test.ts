import { test } from 'node:test'
import assert from 'node:assert/strict'
import { seed } from '../src/core/seed'
import { run } from '../src/core/engine'
import type { Action, State } from '../src/core/types'
import { branches, accounts } from '../src/core/types'
import { byId, sum, dateKey, day, bolivars } from '../src/core/format'
import {
  stock,
  stamps,
  paid,
  invoice,
  due,
  restock,
  profit,
  adStatus,
  adProfit,
  library,
  pageStatus,
  payrollTotal,
  balance,
  cash,
  audience,
  total,
  receiptStatus,
} from '../src/core/selectors'
const now = Date.parse('2026-12-25T15:30:00-04:00'),
  s = seed(now),
  branch = branches[0],
  sku = 'L101:M · Azul'
const order: Action = {
  type: 'crearPedido',
  value: { branch, client: 'C0', seller: 'U2', ad: 'AD0', lines: [{ sku, qty: 1 }] },
}
const pending = run(s, order),
  id = pending.orders[0].id
const pay: Action = {
  type: 'registrarPago',
  id,
  parts: [{ method: 'Zelle', amount: 3500, reference: 'NUEVO' }],
}
const sold = run(pending, pay)
function request(state: State, kind: State['approvals'][number]['kind'], ref: string) {
  return run(state, { type: 'solicitar', kind, ref, title: 'Revisar' })
}
function approveFirst(state: State) {
  return run(state, { type: 'aprobar', id: state.approvals[0].id })
}
test('Casa Lino · semilla estable, 90 días, existencias y ganancia calculadas', () => {
  assert.deepEqual(s, seed(now))
  assert.equal(s.people.length, 6)
  assert.equal(s.products.length, 28)
  assert.equal(s.clients.length, 45)
  assert.equal(new Set(s.orders.filter((o) => o.stage === 'Pagado').map((o) => dateKey(o.at))).size, 90)
  assert.equal(s.orders.filter((o) => o.stage === 'Pagado' && dateKey(o.at) === dateKey(now)).length, 5)
  assert.equal(s.products[0].price, 3500)
  assert.equal(stock(s, sku), 4)
  assert.equal(restock(s).length, 3)
  assert.equal(
    sum(restock(s), (x) => x.total),
    21000,
  )
  assert.equal(profit(s), 84200)
  assert.equal(profit(seed(Date.parse('2027-01-01T00:00:00-04:00'))), 84200)
  assert.equal(
    sum(accounts, (a) => balance(s, a)),
    0,
  )
  assert.ok(s.orders.every((o) => o.stage !== 'Pagado' || (paid(s, o) === total(s, o) && invoice(s, o))))
  for (const p of s.products)
    for (const v of p.variants) for (const b of branches) assert.ok(stock(s, p.id + ':' + v, b) >= 0)
})
test('pedido pagado → existencia, factura, asiento, caja, comisión, sello, anuncio y recompra', () => {
  const o = sold.orders[0]
  assert.equal(o.stage, 'Pagado')
  assert.equal(stock(sold, sku, branch), stock(s, sku, branch) - 1)
  assert.equal(invoice(sold, o)?.amount, 3500)
  assert.equal(invoice(sold, o)?.rate, 100)
  assert.equal(cash(sold) - cash(s), 3500)
  assert.equal(profit(sold) - profit(s), 1825)
  assert.equal(sold.commissions.find((x) => x.order === id)?.amount, 175)
  assert.equal(stamps(sold, 'C0'), stamps(s, 'C0') + 1)
  assert.equal(adProfit(sold, 'AD0') - adProfit(s, 'AD0'), 1825)
  assert.equal(sold.reminders.find((r) => r.order === id)?.due, now + 30 * day)
  assert.equal(sold.entries.filter((e) => e.ref === id).length, 5)
  assert.throws(() => run(sold, pay))
})
test('devolución → reverso íntegro, con historial y sin dobles devoluciones', () => {
  const x = run(sold, { type: 'anularPedido', id })
  for (const account of accounts) assert.equal(balance(x, account), balance(s, account))
  assert.equal(stock(x, sku), stock(s, sku))
  assert.equal(adProfit(x, 'AD0'), adProfit(s, 'AD0'))
  assert.equal(stamps(x, 'C0'), stamps(s, 'C0'))
  assert.equal(profit(x), profit(s))
  assert.deepEqual(x.commissions, s.commissions)
  assert.deepEqual(x.reminders, s.reminders)
  assert.equal(x.orders[0].stage, 'Anulado')
  assert.ok(x.payments[0].void && x.invoices[0].void)
  assert.throws(() => run(x, { type: 'anularPedido', id }))
})
test('agotado → página y campaña se detienen. La devolución recupera la disponibilidad', () => {
  const x = run(
    s,
    branches.map((branch) => ({
      type: 'moverInventario',
      branch,
      lines: s.products[0].variants
        .map((v) => ({ sku: 'L101:' + v, qty: -stock(s, 'L101:' + v, branch) }))
        .filter((l) => l.qty),
      reason: 'Salida',
    })),
  )
  assert.equal(pageStatus(x, 'PV1'), 'Agotado')
  assert.equal(adStatus(x, x.ads[0]), 'Sin existencia')
  assert.throws(() => run(x, { type: 'invertir', id: 'AD0', amount: 1 }))
  assert.throws(() => run(x, { type: 'comprarPagina', id: 'PV1', sku, client: 'C0', branch, qty: 1 }))
  const y = run(x, { type: 'moverInventario', branch, lines: [{ sku, qty: 1 }], reason: 'Devolución' })
  assert.equal(pageStatus(y, 'PV1'), 'Disponible')
  assert.equal(adStatus(y, y.ads[0]), 'Activa')
})
test('compra recibida → inventario, deuda y posterior pago', () => {
  const a = run(s, { type: 'comprar', branch, lines: [{ sku, qty: 5 }], supplier: 'Taller' }),
    id = a.purchases[0].id
  const b = run(a, { type: 'recibirCompra', id })
  assert.equal(stock(b, sku), 9)
  assert.equal(balance(b, 'Por pagar'), -7500)
  assert.equal(cash(s), cash(b))
  assert.throws(() => run(b, { type: 'recibirCompra', id }))
  const c = run(b, { type: 'pagarCompra', id })
  assert.equal(balance(c, 'Por pagar'), 0)
  assert.equal(cash(s) - cash(c), 7500)
})
test('aprobar nómina → recibos, asientos y caja con comisiones una sola vez', () => {
  const amount = payrollTotal(s, s.payrolls[0]),
    x = run(s, { type: 'aprobar', id: 'A1' })
  assert.equal(cash(s) - cash(x), amount)
  assert.equal(balance(x, 'Comisiones por pagar'), 0)
  assert.equal(x.payrolls[0].slips?.length, 6)
  assert.ok(
    x.commissions.every(
      (c) => c.payroll === (s.commissions.find((y) => y.order === c.order)?.payroll ?? 'N1'),
    ),
  )
  assert.equal(
    sum(accounts, (k) => balance(x, k)),
    0,
  )
  assert.throws(() => run(x, { type: 'aprobar', id: 'A1' }))
})
test('imán → prospecto, origen, conversación y tarea, sin duplicar identidad', () => {
  const a: Action = {
    type: 'responderIman',
    id: 'I1',
    name: 'Prueba',
    phone: '+00 004 999',
    consent: true,
    answers: ['Lino', 'M'],
    origin: 'QR',
  }
  const x = run(s, a)
  assert.equal(x.clients.length, 46)
  assert.equal(x.leads[0].origin, 'QR')
  assert.equal(x.clients[0].id, x.tasks[0].client)
  assert.equal(x.messages[0].client, x.clients[0].id)
  assert.equal(run(x, a).clients.length, 46)
  assert.throws(() => run(s, { ...a, answers: [] }))
})
test('pieza aprobada → biblioteca disponible en Anuncios, Marketing y Páginas', () => {
  const x = run(s, { type: 'aprobar', id: 'A2' })
  for (const k of ['anuncios', 'marketing', 'paginas'] as const) {
    assert.ok(!library(s, k).some((a) => a.id === 'B2'))
    assert.ok(library(x, k).some((a) => a.id === 'B2'))
  }
})
test('revocación → exclusión de promoción, espera, recompra, cobro y mensajes', () => {
  const x = run(request(run(sold, { type: 'espera', client: 'C0', sku }), 'Recompra', id), {
    type: 'consentimiento',
    id: 'C0',
    allow: false,
  })
  assert.equal(audience(x, ['C0']).length, 0)
  assert.ok(!x.reminders.some((r) => r.client === 'C0'))
  assert.ok(!x.waitlist.some((w) => w.client === 'C0'))
  assert.ok(!x.promos[0].clients.includes('C0'))
  assert.equal(x.approvals[0].status, 'Cancelada')
  assert.throws(() =>
    run(x, {
      type: 'mensaje',
      value: { client: 'C0', text: 'Hola', kind: 'Respuesta', channel: 'WhatsApp' },
    }),
  )
  const y = approveFirst(request(x, 'Promoción', 'PR1'))
  assert.equal(y.messages.length, x.messages.length + 1)
  assert.equal(y.messages[0].client, 'C1')
})
test('tasa → cambia el precio en Bs y conserva el original de la factura', () => {
  const x = run(sold, { type: 'ajustes', value: { rate: 123.5 } })
  assert.equal(bolivars(3500, x.settings.rate), 'Bs 4.322,50')
  assert.deepEqual(x.invoices, sold.invoices)
  assert.equal(bolivars(x.invoices[0].amount, x.invoices[0].rate), 'Bs 3.500')
  assert.throws(() => run(s, { type: 'ajustes', value: { rate: -1 } }))
})
test('pago parcial, nota, vuelto, referencia repetida y anulación', () => {
  const x = run(pending, [
    { type: 'emitirFactura', id },
    { type: 'notaFiscal', id, kind: 'Crédito', amount: 500, reason: 'Ajuste' },
    { type: 'registrarPago', id, parts: [{ method: 'Bs', amount: 900, reference: 'MOVIL1' }] },
  ])
  assert.equal(due(x, x.orders[0]), 2100)
  assert.equal(stock(x, sku), 4)
  assert.match(receiptStatus(x, 'MOVIL1', 'C3'), /fraude/)
  assert.throws(() =>
    run(x, { type: 'registrarPago', id, parts: [{ method: 'Bs', amount: 900, reference: 'MOVIL1' }] }),
  )
  const y = run(x, {
    type: 'registrarPago',
    id,
    parts: [
      { method: 'Pago Móvil', amount: 1000 },
      { method: 'Efectivo', amount: 1200 },
    ],
  })
  assert.equal(y.payments[0].change, 100)
  assert.equal(paid(y, y.orders[0]), 3000)
  assert.equal(y.invoices.length, s.invoices.length + 1)
  assert.equal(cash(run(y, { type: 'anularPedido', id })), cash(s))
})
test('sin existencia o líneas repetidas → operación atómica y estado inicial intacto', () => {
  const before = structuredClone(s)
  assert.throws(() =>
    run(s, [
      {
        ...order,
        value: {
          ...order.value,
          lines: [
            { sku, qty: 2 },
            { sku, qty: 2 },
          ],
        },
      },
      { type: 'registrarPago', id, parts: [{ amount: 14000, method: 'Bs' }] },
    ]),
  )
  assert.deepEqual(s, before)
})
test('traslado, lotes y receta de producción conservan las cantidades', () => {
  const x = run(s, {
    type: 'moverInventario',
    branch,
    to: branches[1],
    lot: 'A',
    lines: [{ sku, qty: 2 }],
    reason: 'Traslado',
  })
  assert.equal(stock(x, sku, branch), 0)
  assert.equal(stock(x, sku), 4)
  assert.equal(x.moves[0].lot, 'A')
  const target = 'L102:M · Arena'
  const y = run(s, [
    { type: 'ajustes', value: { recipes: true } },
    { type: 'guardar', collection: 'products', value: { ...s.products[1], recipe: [{ sku, qty: 2 }] } },
    { type: 'producir', sku: target, qty: 1, branch },
  ])
  assert.equal(stock(y, sku), 2)
  assert.equal(stock(y, target) - stock(s, target), 1)
})
test('roles → las restricciones se aplican también en el motor', () => {
  const v = run(s, { type: 'vista', role: 'Vendedor' }),
    c = run(s, { type: 'vista', role: 'Contador' })
  assert.throws(() => run(v, { type: 'aprobar', id: 'A1' }))
  assert.throws(() => run(v, { type: 'ajustes', value: { rate: 20 } }))
  assert.throws(() => run(c, order))
  assert.throws(() => run(v, { type: 'anularPedido', id: s.orders[0].id }))
  assert.equal(run(v, order).orders.length, s.orders.length + 1)
})
test('página → pedido, visitas y atribución', () => {
  const x = run(s, [
    { type: 'visita', id: 'PV1' },
    { type: 'comprarPagina', id: 'PV1', client: 'C0', branch, sku, qty: 1 },
  ])
  assert.equal(x.orders[0].source, 'PV1')
  assert.equal(x.pages[0].visits, s.pages[0].visits + 1)
})
test('publicidad → aprobación, tope, gasto y utilidad', () => {
  const x = run(s, [
    { type: 'aprobar', id: 'A3' },
    { type: 'invertir', id: 'AD3', amount: 800 },
  ])
  assert.equal(adProfit(x, 'AD3'), -800)
  assert.equal(cash(s) - cash(x), 800)
  assert.throws(() => run(x, { type: 'invertir', id: 'AD3', amount: x.ads[3].cap }))
})
test('Google → actualización de perfil y publicación de respuesta aprobada', () => {
  const x = approveFirst(
    request(run(s, { type: 'perfilGoogle', value: { web: 'Casa Lino' } }), 'Reseña', 'G1'),
  )
  assert.equal(x.google.web, 'Casa Lino')
  assert.equal(x.reviews[0].published, true)
})
test('diario, conciliación bancaria, cierre y sello canjeable', () => {
  const x = run(s, [
    {
      type: 'registrarAsiento',
      value: { debit: 'Gastos', credit: 'Caja', amount: 120, branch, memo: 'Bolsas' },
    },
    { type: 'conciliar', id: s.bank[0].id, entry: s.entries.find((e) => e.debit === 'Caja')!.id },
    { type: 'cerrarMes', period: '2026-10' },
  ])
  assert.equal(cash(s) - cash(x), 120)
  assert.ok(byId(x.entries, x.bank[0].entry!).matched)
  assert.throws(() => run(x, { type: 'cerrarMes', period: '2026-10' }))
  const y = run(
    s,
    Array.from({ length: 8 }, () => ({ type: 'sumarSello', id: 'C0' })),
  )
  assert.equal(stamps(run(y, { type: 'premio', id: 'C0' }), 'C0'), stamps(s, 'C0'))
})
test('saldo del cliente → pago combinado, restitución y recompra con precio actualizado', () => {
  const x = run(pending, {
    type: 'registrarPago',
    id,
    parts: [
      { method: 'Saldo a favor', amount: 1200 },
      { method: 'Efectivo', amount: 2300 },
    ],
  })
  assert.equal(balance(x, 'Saldo a favor'), 0)
  assert.equal(cash(x) - cash(s), 2300)
  const y = run(x, { type: 'anularPedido', id })
  assert.deepEqual(y.credits, s.credits)
  assert.equal(cash(y), cash(s))
  const z = run(sold, [
    { type: 'guardar', collection: 'products', value: { ...s.products[0], price: 4500 } },
    { type: 'repetirPedido', id },
  ])
  assert.equal(total(z, z.orders[0]), 4500)
  assert.equal(total(z, byId(z.orders, id)), 3500)
  assert.throws(() =>
    run(pending, { type: 'registrarPago', id, parts: [{ method: 'Saldo a favor', amount: 3500 }] }),
  )
})
test('reverso posterior a nómina conserva el recibo y compensa la comisión una vez', () => {
  const first = run(sold, { type: 'aprobar', id: 'A1' })
  const x = run(first, { type: 'anularPedido', id })
  assert.equal(x.adjustments[0].amount, 175)
  assert.deepEqual(x.payrolls, first.payrolls)
  const next = run(x, {
    type: 'guardar',
    collection: 'payrolls',
    value: { id: 'N2', period: '2027-01', people: ['U2'] },
  })
  const amount = payrollTotal(next, next.payrolls[0])
  const y = approveFirst(request(next, 'Nómina', 'N2'))
  assert.equal(cash(next) - cash(y), amount)
  assert.equal(balance(y, 'Comisiones por pagar'), 0)
  assert.equal(y.adjustments[0].payroll, 'N2')
})
test('vencimientos, promesa, cobro y recordatorio aprobables', () => {
  const client = 'C0',
    owner = 'U2'
  const x = run(sold, {
    type: 'crearTarea',
    value: { title: 'Revisar entrega', client, kind: 'Promesa', owner, due: now + day },
  })
  assert.equal(x.tasks[0].owner, owner)
  const a = request(x, 'Recompra', id)
  assert.throws(() => approveFirst(a))
  const y = run(a, { type: 'aprobar', id: a.approvals[0].id }, now + 31 * day)
  assert.equal(y.messages[0].client, client)
  assert.ok(y.reminders.find((r) => r.order === id)?.sent)
  const z = approveFirst(request(pending, 'Cobro', id))
  assert.ok(z.messages[0].text.includes('$35'))
})
test('guardar y publicar contenidos, trazabilidad y controles de acceso', () => {
  const x = run(s, [
    { type: 'guardar', collection: 'assets', value: { ...s.assets[0], id: 'pieza-nueva', approved: true } },
    { type: 'solicitar', kind: 'Pieza', ref: 'pieza-nueva', title: 'Nueva pieza' },
  ])
  assert.equal(x.assets[0].approved, false)
  const y = approveFirst(x)
  const z = run(y, [
    { type: 'guardar', collection: 'pages', value: { ...s.pages[0], asset: 'pieza-nueva' } },
    { type: 'guardar', collection: 'ads', value: { ...s.ads[0], asset: 'pieza-nueva' } },
    { type: 'guardar', collection: 'promos', value: { ...s.promos[0], asset: 'pieza-nueva' } },
  ])
  assert.ok([z.pages[0], z.ads[0], z.promos[0]].every((a) => a.asset === 'pieza-nueva'))
  assert.equal(z.ads[0].approved, false)
  assert.throws(() => run(z, { type: 'solicitar', kind: 'Pieza', ref: 'inexistente', title: 'Revisión' }))
  assert.throws(() =>
    run(z, { type: 'guardar', collection: 'magnets', value: { ...s.magnets[0], questions: [] } }),
  )
})
test('facturar no adelanta ganancia ni descuenta existencia', () => {
  const x = run(pending, { type: 'emitirFactura', id })
  assert.equal(balance(x, 'Por cobrar') - balance(s, 'Por cobrar'), 3500)
  assert.equal(profit(x), profit(s))
  assert.equal(stock(x, sku), stock(s, sku))
  assert.equal(profit(run(x, pay)), profit(sold))
})
test('lotes → venta por antigüedad, reverso al mismo lote y bloqueo de faltantes', () => {
  const x = run(s, [
    { type: 'ajustes', value: { lots: true } },
    { type: 'moverInventario', lines: [{ sku, qty: 4 }], reason: 'Entrada', lot: 'A1', branch },
  ])
  assert.throws(() =>
    run(x, { type: 'moverInventario', branch, lines: [{ sku, qty: -5 }], reason: 'Salida', lot: 'A1' }),
  )
  const y = run(x, [
    { ...order, value: { ...order.value, lines: [{ sku, qty: 3 }] } },
    { type: 'registrarPago', id, parts: [{ amount: 10500, method: 'Efectivo' }] },
  ])
  assert.deepEqual(
    y.moves.filter((m) => m.ref === id).map((m) => [m.lot, m.qty]),
    [
      ['A1', -1],
      ['General', -2],
    ],
  )
  const z = run(y, { type: 'anularPedido', id })
  assert.equal(stock(z, sku, branch), 6)
})
