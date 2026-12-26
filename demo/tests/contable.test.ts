import { test } from 'node:test'
import assert from 'node:assert/strict'
import { seed } from '../src/core/seed'
import { run } from '../src/core/engine'
import { sum } from '../src/core/format'
import { cash, profit } from '../src/core/selectors'
import * as L from '../src/modules/contable/logic'
const s = seed(Date.parse('2026-12-25T15:30:00-04:00'))
test('Contable · el balance cuadra y los 7 días dan la ganancia del resumen', () => {
  const [a, d, e] = L.sheet(s).totals
  assert.equal(a, d + e)
  assert.equal(L.results(s, L.range(s, 'semana')).net, profit(s))
  assert.equal(L.results(s, L.range(s, 'semana')).net, 84200)
})
test('Contable · entiende gastos en dólares y bolívares y no inventa montos', () => {
  const read = (t: string) => L.readExpense(s, t, 'El Viñedo')
  assert.equal(read('Pagué 12 dólares de taxi a La Trigaleña').amount, 1200)
  assert.equal(read('Pagué 12 dólares de taxi a La Trigaleña').branch, 'La Trigaleña')
  assert.equal(read('Se fueron 4.500 bolívares en el internet').amount, 4500)
  assert.equal(read('bolsas y etiquetas 18,50 $').amount, 1850)
  assert.equal(read('compré bolsas').amount, 0)
})
test('Contable · emparejar banco una sola vez y cerrar el mes bloquea asientos', () => {
  const pairs = L.suggestions(s)
  assert.equal(new Set(pairs.map((p) => p.entry)).size, 6)
  const done = run(
    s,
    pairs.map((p) => ({ type: 'conciliar', id: p.bank, entry: p.entry })),
  )
  assert.equal(L.suggestions(done).length, 0)
  assert.ok(L.closing(s, '2026-11').checks.every((c) => c.ok || c.soft))
  const lines = L.readBank('24/12/2026, Comisión bancaria, -2.50\nmal\n2026-12-23;Depósito;40')
  assert.deepEqual(
    lines.map((l) => l.amount),
    [-250, 4000],
  )
})
test('Contable · impuestos por diferencia y compromisos restados de la caja', () => {
  const t = L.tax(s, L.range(s, 'mes'))
  assert.equal(t.due, Math.max(0, t.debit - t.credit))
  const saved = run(s, {
    type: 'extra',
    module: 'equipo',
    key: 'ahorro',
    value: [{ period: '2026-11', amount: 9900 }],
  })
  assert.equal(sum(L.commitments(saved), (x) => x.value) - sum(L.commitments(s), (x) => x.value), 9900)
  assert.equal(cash(saved), cash(s))
})
