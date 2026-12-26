import { test } from 'node:test'
import assert from 'node:assert/strict'
import { seed } from '../src/core/seed'
import { run } from '../src/core/engine'
import { adProfit } from '../src/core/selectors'
import * as L from '../src/modules/anuncios/logic'
const s = seed(Date.parse('2026-12-25T15:30:00-04:00'))
test('Anuncios · la ganancia descuenta ropa, comisión y publicidad', () => {
  const r = L.result(s, 'AD0')
  assert.equal(r.sold - r.goods - r.commissions - r.ad.spend, r.profit)
  assert.equal(r.profit, adProfit(s, 'AD0'))
})
test('Anuncios · el cálculo previo usa margen, existencia y caja reales', () => {
  const p = s.products[0],
    f = L.forecast(s, p.id, 3000)
  assert.equal(f.each, p.price - p.cost - Math.round((p.price * s.settings.commission) / 100))
  assert.ok(f.needed * f.each >= 3000 && (f.needed - 1) * f.each < 3000)
})
test('Anuncios · el freno detecta lo que pierde y nada más', () => {
  assert.equal(L.toBrake(s).length, 0)
  const x = structuredClone(s)
  x.ads.find((a) => a.id === 'AD4')!.paused = false
  assert.deepEqual(
    L.toBrake(x).map((a) => a.id),
    ['AD4'],
  )
})
test('Anuncios · la prueba elige por ganancia y la lección llega a la próxima campaña', () => {
  const [t] = L.tests(s)
  assert.ok(t.ready)
  assert.equal(t.list[0].ad.id, 'AD1')
  const c = L.copies(s, s.products[1], L.suggestProfile(L.analyze(s)[0]))
  assert.equal(c.find((x) => x.angle === 'Precio')!.lesson?.works, false)
  assert.ok(L.autopsy(s, 'AD4').causes.some((x) => /mensaje/.test(x.text)))
})
test('Anuncios · nada sale sin aprobación y subir el tope la vuelve a pedir', () => {
  const ad = s.ads[0],
    x = run(s, { type: 'guardar', collection: 'ads', value: { ...ad, cap: ad.cap + 100 } })
  assert.equal(x.ads.find((a) => a.id === ad.id)!.approved, false)
  assert.throws(() => run(x, { type: 'invertir', id: ad.id, amount: 100 }))
})
