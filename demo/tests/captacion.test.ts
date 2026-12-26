import { test } from 'node:test'
import assert from 'node:assert/strict'
import { seed } from '../src/core/seed'
import { run } from '../src/core/engine'
import { byId } from '../src/core/format'
import { stock } from '../src/core/selectors'
import * as L from '../src/modules/captacion/logic'
const s = seed(Date.parse('2026-12-25T15:30:00-04:00')),
  I1 = byId(s.magnets, 'I1'),
  I2 = byId(s.magnets, 'I2')
test('Captación · cada resultado usa precio y existencia reales', () => {
  const r = L.outcome(s, I1, ['Vestidos', 'M'])
  assert.equal(r.product?.category, 'Vestidos')
  assert.equal(r.available, stock(s, r.sku!) > 0)
  assert.equal(L.outcome(s, I2, ['6', 'Este mes']).title, '$210')
  assert.ok('gentle' in L.outcome(s, I2, ['6', 'Solo estoy mirando']))
})
test('Captación · el filtro amable guarda el contacto sin crear trabajo', () => {
  const live = run(s, { type: 'guardar', collection: 'magnets', value: { ...I2, live: true } })
  const send = (answer: string) =>
    run(live, {
      type: 'responderIman',
      id: 'I2',
      name: 'Karina Peña',
      phone: '04145552839',
      answers: ['3', answer],
      consent: true,
    })
  assert.equal(send('Este mes').tasks.length, live.tasks.length + 1)
  const later = send('Solo estoy mirando')
  assert.equal(later.tasks.length, live.tasks.length)
  assert.deepEqual(later.clients[0].tags, ['Más adelante'])
})
test('Captación · detector de falsos y borradores válidos', () => {
  assert.equal(L.doubts(s, 'asdfgh', '1111111111').length, 2)
  assert.deepEqual(L.doubts(s, 'Karina Peña', '0414 555 2839'), [])
  for (const [idea, kind] of [
    ['un test de vestidos', 'Test'],
    ['cotizar uniformes', 'Cotizador'],
    ['descubrir si su clóset está listo', 'Diagnóstico'],
  ]) {
    const d = L.draft(s, idea)
    assert.equal(d.kind, kind)
    run(s, { type: 'guardar', collection: 'magnets', value: { id: 'IX', ...d } })
  }
})
test('Captación · el doctor señala primero a quien espera respuesta', () => {
  const x = run(s, {
    type: 'responderIman',
    id: 'I1',
    name: 'Karina Peña',
    phone: '04145552839',
    answers: ['Vestidos', 'M'],
    consent: true,
  })
  assert.equal(L.doctor(x).step, 2)
  assert.equal(L.doctor(x).href, '#crm/bandeja/' + x.leads[0].client)
})
