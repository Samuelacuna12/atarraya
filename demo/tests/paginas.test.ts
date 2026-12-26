import { test } from 'node:test'
import assert from 'node:assert/strict'
import { seed } from '../src/core/seed'
import { run } from '../src/core/engine'
import * as L from '../src/modules/paginas/logic'
const s = seed(Date.parse('2026-12-25T15:30:00-04:00'))
const talk =
  'Quiero vender la blusa nube. Es fresca, no se arruga y combina con todo. Ideal para la oficina. Hacemos envíos en Valencia el mismo día.'
const page = { id: 'PVX', ...L.compose(s, talk) }
test('Páginas · un dictado se vuelve una página completa y publicable', () => {
  assert.equal(page.product, s.products.find((p) => p.name === 'Blusa Nube')!.id)
  assert.match(page.sections![0].title, /para la oficina/)
  assert.match(page.sections!.find((x) => x.kind === 'Entrega')!.text, /Valencia/)
  assert.equal(L.problems(L.review(s, page)).filter((c) => c.stop).length, 0)
  const x = run(s, { type: 'guardar', collection: 'pages', value: L.toSave({ ...page, live: true }) })
  assert.ok(x.pages.some((p) => p.id === 'PVX' && p.live))
})
test('Páginas · conversar cambia, mueve y protege la compra', () => {
  assert.equal(L.converse(s, page, 'fondo oscuro').page?.theme, 'Noche')
  assert.equal(
    L.converse(s, page, 'cambia el título a «Lista para el calor»').page?.sections![0].title,
    'Lista para el calor',
  )
  assert.equal(
    L.converse(s, page, 'quita las preguntas').page?.sections!.some((x) => x.kind === 'Preguntas'),
    false,
  )
  assert.equal(L.converse(s, page, 'quita el precio').page, undefined)
  assert.equal(L.converse(s, page, 'pon las opiniones de primero').page?.sections![0].kind, 'Opiniones')
  assert.equal(L.converse(s, page, 'cámbiala para que venda la falda midi').page?.product, 'L108')
})
test('Páginas · la revisión detiene un precio viejo', () => {
  const bad = { ...page, sections: [...page.sections!, L.section('Texto', 'Oferta', 'Hoy a $12')] }
  assert.ok(L.review(s, bad).some((c) => c.stop && !c.ok && /Precio/.test(c.title)))
})
test('Páginas · las ventas de cada página salen de los pedidos', () => {
  const n = L.stats(s, 'PV1')
  assert.equal(n.orders, s.orders.filter((o) => o.source === 'PV1' && o.stage !== 'Anulado').length)
  assert.ok(n.visits >= n.orders)
})
