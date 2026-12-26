import type { State, Skill } from './types'
import { stock } from './selectors'
import { normalize, money, bolivars, byId } from './format'
const rules: [RegExp, Skill][] = [
  [/supervisor|encargado|queja/, 'Supervisor'],
  [/descuent|rebaja|%|menos|oferta/, 'Negociador'],
  [/mayor|docena|unidades/, 'Mayorista'],
  [/cambio|cambiar|devol|garantia/, 'Posventa'],
  [/amig|referi|invitar/, 'Referidos'],
  [/combin|recomiend|asesor/, 'Asesor'],
  [/atiendo|entren|aprend/, 'Entrenador'],
  [/cotiz|abandone|sin pagar/, 'Recuperador'],
  [/manana|escrib|recordar|luego/, 'Seguimiento'],
  [/precio|cuesta|talla|compr|hola|tienen|disponible/, 'Vendedor'],
]
export function simulate(s: State, id: string, q: string) {
  const agent = s.agent,
    t = normalize(q)
  const p = s.products.find((x) => t.includes(normalize(x.name))) ?? byId(s.products, id)
  const size = t.match(/\b(xl|s|m|l)\b/)?.[0].toUpperCase()
  const n = p.variants
    .filter((v) => !size || v.startsWith(size + ' '))
    .reduce((a, v) => a + stock(s, p.id + ':' + v, s.scope), 0)
  const skill = rules.find(([pattern]) => pattern.test(t))?.[1]
  const result = (text: string) => ({ text, skill: skill ?? 'Consulta', q })
  if (agent.paused) return result('La atención automática está en pausa.')
  if (!skill) return result('No tengo ese dato. ¿Quieres consultar precio, talla o disponibilidad?')
  if (!agent.active.includes(skill))
    return result('La habilidad «' + skill + '» está desactivada. Esta consulta pasa al equipo.')
  const percent = Math.min(agent.limit, Number(t.match(/\d+/)?.[0] ?? agent.limit))
  const suggestion = s.products.find((x) => x.category !== p.category && stock(s, x.id, s.scope) > 0)
  const quantity = Number(t.match(/\d+/)?.[0] ?? 12)
  const answers: Record<Skill, string> = {
    Vendedor:
      p.name +
      ' cuesta ' +
      money(p.price) +
      ' (' +
      bolivars(p.price, s.settings.rate) +
      '). ' +
      (n
        ? 'Quedan ' +
          n +
          (size
            ? ' en ' + size
            : '. Tallas disponibles · ' +
              p.variants.filter((v) => stock(s, p.id + ':' + v, s.scope) > 0).join(', ')) +
          '. ¿Te aparto una?'
        : 'Se agotó. ¿Te apunto en la lista de espera?'),
    Negociador: !n
      ? 'Se agotó ese modelo. Puedo ofrecerte otra prenda.'
      : percent
        ? 'Puedo ofrecerte un ' +
          percent +
          ' % en ' +
          p.name +
          '. Quedaría en ' +
          money(Math.round((p.price * (100 - percent)) / 100)) +
          '.'
        : 'El precio está protegido. Cuesta ' + money(p.price) + '.',
    Asesor: suggestion
      ? 'Te sugiero ' +
        suggestion.name +
        ' por ' +
        money(suggestion.price) +
        '. Juntos suman ' +
        money(p.price + suggestion.price) +
        '.'
      : 'No veo otra prenda disponible para combinar.',
    Seguimiento: 'Claro. ¿A qué hora prefieres que te escribamos y por qué canal?',
    Recuperador: 'Revisemos tu cotización. ¿Me das el número para confirmar el saldo y la disponibilidad?',
    Posventa: 'Con gusto revisamos el cambio. ¿Qué número de pedido tienes y qué talla necesitas?',
    Referidos: 'Puedes compartir el nombre de la tienda y pedirle que nos escriba directamente.',
    Mayorista:
      quantity <= n
        ? 'Tenemos las ' +
          quantity +
          ' unidades. El precio de lista suma ' +
          money(p.price * quantity) +
          '. ¿Quieres una cotización?'
        : 'Quedan ' + n + ' unidades. Podemos consultar al proveedor por las restantes.',
    Supervisor: 'Una persona del equipo puede revisar el caso. ¿Me cuentas qué ocurrió?',
    Entrenador:
      'Primero confirma la talla y la sucursal. Revisa la existencia y el precio antes de reservar.',
  }
  return result(answers[skill])
}
