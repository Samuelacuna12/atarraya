import { test } from 'node:test'
import assert from 'node:assert/strict'
import { seed } from '../src/core/seed'
import { run } from '../src/core/engine'
import { byId } from '../src/core/format'
import * as L from '../src/modules/equipo/logic'
const s = seed(Date.parse('2026-12-25T15:30:00-04:00'))
test('Equipo · las sugerencias alivian la carga sin sobrecargar a quien recibe', () => {
  let x = s
  for (const t of L.tips(s))
    if (t.kind === 'mover')
      x = run(
        x,
        t.tasks.map((v) => ({ type: 'guardar', collection: 'tasks', value: { ...v, owner: t.to.id } })),
      )
  for (const p of x.people) assert.ok(L.load(x, p.id).total <= Math.max(L.capacity, L.load(s, p.id).total))
  assert.ok(L.load(x, 'U2').total < L.load(s, 'U2').total)
})
test('Equipo · cubrir turnos deja la tienda sin huecos', () => {
  let x = s
  for (let i = 0; i < 4 && L.gaps(x).length; i++)
    x = run(x, { type: 'extra', module: 'equipo', key: 'horarios', value: L.cover(x, L.gaps(x)[0])!.value })
  assert.equal(L.gaps(s).length, 2)
  assert.equal(L.gaps(x).length, 0)
})
test('Equipo · el auditor detiene pagos imposibles y el puntaje no inventa datos', () => {
  const pay = L.current(s)!
  assert.ok(!L.audit(s, pay).some((c) => c.stop && !c.ok))
  const p = byId(s.people, 'U3'),
    bad = run(s, { type: 'guardar', collection: 'people', value: { ...p, deduction: 9000000 } })
  assert.ok(L.audit(bad, L.current(bad)!).some((c) => c.stop && !c.ok))
  assert.equal(L.score(s, byId(s.people, 'U0')).value, null)
  const paid = run(s, { type: 'aprobar', id: 'A1' })
  assert.equal(L.savings(paid).open.length, 3)
})
test('Equipo · el manual cita los ajustes vigentes', () => {
  const x = run(s, { type: 'ajustes', value: { rate: 120 } })
  assert.equal(L.live(x, '{tasa}'), '120 Bs por dólar')
})
