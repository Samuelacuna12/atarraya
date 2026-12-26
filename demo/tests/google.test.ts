import { test } from 'node:test'
import assert from 'node:assert/strict'
import { seed } from '../src/core/seed'
import { run } from '../src/core/engine'
import * as G from '../src/modules/google/logic'
const s = seed(Date.parse('2026-12-25T15:30:00-04:00'))
test('Google · el puntaje suma 100 y sube al arreglar', () => {
  assert.equal(
    G.checks(s).reduce((n, c) => n + c.max, 0),
    100,
  )
  const x = run(s, { type: 'extra', module: 'google', key: 'preguntas', value: G.suggestAnswers(s) })
  assert.equal(G.score(x), G.score(s) + 10)
})
test('Google · un producto agotado deja de mostrarse', () => {
  const p = s.products.find((x) => x.id === 'L103')!
  const y = structuredClone(s)
  y.moves = y.moves.filter((m) => !m.sku.startsWith(p.id + ':'))
  assert.ok(!G.visible(y, p))
  assert.ok(!G.search(y, 'vestido alba').shown.includes(p))
})
test('Google · la reseña se publica solo al aprobarla', () => {
  const r = s.reviews.find((x) => x.id === 'G2')!
  const a = run(s, { type: 'guardar', collection: 'reviews', value: { ...r, reply: G.suggestReply(s, r) } })
  const b = run(a, { type: 'solicitar', kind: 'Reseña', ref: 'G2', title: 'Responder' })
  assert.equal(b.reviews.find((x) => x.id === 'G2')!.published, false)
  const c = run(b, { type: 'aprobar', id: b.approvals[0].id })
  assert.ok(c.reviews.find((x) => x.id === 'G2')!.published)
  assert.ok(G.score(c) > G.score(s))
})
test('Google · busca en el catálogo y no inventa respuestas', () => {
  assert.ok(G.search(s, 'camisa lino valencia').found.length)
  assert.equal(G.search(s, 'zapatos deportivos').status, 'No lo vendes')
  assert.equal(G.assistant(s, '¿Venden zapatos deportivos?'), undefined)
  assert.ok(G.askable(s).every((x) => x.c.consent))
  assert.ok(G.suggestSearch(s, s.products[0]).titles.every((t) => t.length <= 30))
})
