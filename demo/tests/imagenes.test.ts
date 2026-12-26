import { test } from 'node:test'
import assert from 'node:assert/strict'
import { seed } from '../src/core/seed'
import { run } from '../src/core/engine'
import { library } from '../src/core/selectors'
import * as L from '../src/modules/imagenes/logic'
const s = seed(Date.parse('2026-12-25T15:30:00-04:00'))
test('Imágenes · una pieza solo se puede usar después de aprobarla', () => {
  const value = { ...s.assets[0], id: 'BX', copy: 'Nueva', base: 'B1' }
  const a = run(s, { type: 'guardar', collection: 'assets', value })
  assert.ok(!library(a, 'paginas').some((x) => x.id === 'BX'))
  assert.equal(
    L.statusOf(
      a,
      a.assets.find((x) => x.id === 'BX')!,
    ),
    'Borrador',
  )
  const b = run(a, { type: 'solicitar', kind: 'Pieza', ref: 'BX', title: 'Revisar' })
  assert.equal(
    L.statusOf(
      b,
      b.assets.find((x) => x.id === 'BX')!,
    ),
    'Por aprobar',
  )
  const c = run(b, { type: 'aprobar', id: b.approvals[0].id })
  assert.ok(library(c, 'paginas').some((x) => x.id === 'BX'))
  assert.equal(
    L.versionsOf(
      c,
      c.assets.find((x) => x.id === 'BX')!,
    ).length,
    2,
  )
})
test('Imágenes · detecta un precio viejo escrito en el texto', () => {
  assert.equal(L.oldPrice(s, { product: 'L101', copy: 'Camisa a $30' }), 3000)
  assert.equal(L.oldPrice(s, { product: 'L101', copy: 'Camisa a $35' }), undefined)
})
test('Imágenes · muestra dónde se usa y el calendario del día', () => {
  assert.ok(L.usedIn(s, 'B1').length >= 2)
  assert.equal(L.week(s)[0].list[0].asset, 'B1')
  assert.ok(L.slots(s).every((x) => s.assets.find((a) => a.id === x.asset)?.approved))
})
