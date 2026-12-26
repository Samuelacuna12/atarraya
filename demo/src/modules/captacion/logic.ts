import type { Magnet, State } from '../../core/types'
import { byId, money, normalize, sum } from '../../core/format'
import { matchMagnet, total } from '../../core/selectors'

const extra = <T>(s: State, key: string, fallback: T) =>
  (s.extras['captacion.' + key] as T | undefined) ?? fallback
export const kinds = ['Test', 'Cotizador', 'Diagnóstico'] as const
export type Kind = Magnet['kind']
export const about: Record<Kind, { title: string; text: string; gives: string }> = {
  Test: {
    title: 'Test de estilo',
    text: 'Responden unas preguntas y reciben la prenda que va con ellos.',
    gives: 'Una recomendación con precio y talla',
  },
  Cotizador: {
    title: 'Cotizador',
    text: 'Eligen cantidad y fecha, y ven el total al instante.',
    gives: 'Un precio calculado con tu lista',
  },
  Diagnóstico: {
    title: 'Diagnóstico',
    text: 'Descubren cómo está su caso y qué les conviene hacer.',
    gives: 'Un resultado según sus respuestas',
  },
}
export const origins = ['QR de tienda', 'Instagram', 'Etiqueta de la prenda', 'Volante', 'WhatsApp']

/** Resultado que ve la persona. Precio y existencia salen del inventario. */
export function outcome(s: State, m: Magnet, answers: string[]) {
  if (m.gentle && answers.includes(m.gentle.answer))
    return { title: 'Gracias por contarnos', text: m.gentle.text, gentle: true as const }
  const f = matchMagnet(s, m, answers)
  if (m.kind === 'Cotizador') {
    const n = Math.max(1, ...answers.map((a) => (/^\d+/.test(a.trim()) ? parseInt(a) : 0)))
    return {
      title: money(f.p.price * n),
      text:
        n + (n === 1 ? ' prenda' : ' prendas') + ' de ' + f.p.name + ' a ' + money(f.p.price) + ' cada una.',
      product: f.p,
      sku: f.sku,
      available: f.available >= n,
      ask: 'Quiero ' + n + ' de ' + f.p.name + ' por ' + money(f.p.price * n) + '.',
    }
  }
  if (m.kind === 'Diagnóstico') {
    const points = sum(answers, (a) => {
        const i = m.questions.findIndex((_, q) => m.options?.[q]?.includes(a) && answers[q] === a),
          list = m.options?.[i] ?? []
        return list.length > 1 ? list.indexOf(a) / (list.length - 1) : 0
      }),
      level = Math.min(2, Math.floor((points / Math.max(1, m.questions.length)) * 3)),
      text = m.results?.[level] || 'Te conviene conversar con nosotros para elegir bien.'
    return {
      title: ['Estás empezando', 'Vas por buen camino', 'Ya lo tienes claro'][level],
      text,
      level,
      product: f.p,
      sku: f.sku,
      available: f.available > 0,
      ask: 'Hice el diagnóstico «' + m.name + '». Quiero ver ' + f.p.name + '.',
    }
  }
  return {
    title: f.p.name,
    text:
      f.available > 0
        ? 'Cuesta ' + money(f.p.price) + (f.size ? ' y hay en talla ' + f.size : '') + '.'
        : 'Se agotó' + (f.size ? ' en talla ' + f.size : '') + '. Te avisamos apenas vuelva.',
    product: f.p,
    sku: f.sku,
    available: f.available > 0,
    ask:
      f.available > 0
        ? 'Quiero ' + f.p.name + (f.size ? ' en talla ' + f.size : '') + '.'
        : 'Avísenme cuando vuelva ' + f.p.name + (f.size ? ' en talla ' + f.size : '') + '.',
  }
}

/** Convierte una idea escrita en un imán editable. */
export function draft(s: State, idea: string, kind?: Kind): Omit<Magnet, 'id'> {
  const q = normalize(idea),
    pick =
      kind ??
      (/cotiz|precio|cuanto|presupuesto|mayor|uniforme|equipo/.test(q)
        ? 'Cotizador'
        : /diagnos|descubr|saber si|error|como esta/.test(q)
          ? 'Diagnóstico'
          : 'Test'),
    stem = (w: string) =>
      normalize(w)
        .split(' ')[0]
        .replace(/(es|s)$/, ''),
    p =
      s.products.find((x) => q.includes(normalize(x.name))) ??
      s.products.find((x) => q.includes(stem(x.category)) || q.includes(stem(x.name))),
    categories = [...new Set(s.products.map((x) => x.category))].slice(0, 5),
    sizes = ['S', 'M', 'L', 'XL'],
    base = { live: false, origin: 'QR de tienda', kind: pick }
  if (pick === 'Cotizador')
    return {
      ...base,
      name: p ? 'Cotiza tu ' + p.name.toLowerCase() : 'Cotiza en un minuto',
      intro: 'Elige la cantidad y mira el total al instante.',
      product: (p ?? s.products[0]).id,
      questions: ['¿Cuántas prendas necesitas?', '¿Para cuándo las necesitas?'],
      options: [
        ['1', '3', '6', '12'],
        ['Esta semana', 'Este mes', 'Solo estoy mirando'],
      ],
      gentle: {
        answer: 'Solo estoy mirando',
        text: 'Sin apuro. Escríbenos cuando te haga falta y respetamos tu consulta.',
      },
    }
  if (pick === 'Diagnóstico')
    return {
      ...base,
      name: '¿Tu clóset está listo para el calor?',
      intro: 'Tres preguntas para saber qué te falta.',
      product: p?.id,
      questions: [
        '¿Cuántas prendas frescas usas en la semana?',
        '¿Sabes cuál es tu talla exacta?',
        '¿Tus prendas combinan entre sí?',
      ],
      options: [
        ['Ninguna', 'Dos o tres', 'Casi todas'],
        ['No', 'Más o menos', 'Sí'],
        ['Casi nunca', 'A veces', 'Siempre'],
      ],
      results: [
        'Empieza por una prenda ligera que combine con lo que ya tienes.',
        'Te falta una pieza que una todo. Una camisa neutra resuelve varios días.',
        'Tu clóset funciona. Puedes sumar un color de la nueva colección.',
      ],
    }
  return {
    ...base,
    name: p
      ? '¿Qué ' + p.category.toLowerCase().replace(/(es|s)$/, '') + ' va contigo?'
      : 'Encuentra tu prenda ideal',
    intro: 'Responde y te mostramos la que va contigo.',
    questions: p ? ['¿Cuál te gusta más?', '¿Qué talla usas?'] : ['¿Qué estás buscando?', '¿Qué talla usas?'],
    options: [
      p
        ? s.products
            .filter((x) => x.category === p.category)
            .slice(0, 4)
            .map((x) => x.name)
        : categories,
      sizes,
    ],
  }
}

export interface Doubt {
  id: string
  magnet: string
  name: string
  phone: string
  answers: string[]
  origin: string
  at: number
}
/** Señales de un contacto falso. Siempre se explica por qué y una persona decide. */
export function doubts(s: State, name: string, phone: string) {
  const out: string[] = [],
    digits = phone.replace(/\D/g, ''),
    q = normalize(name).replace(/\s/g, '')
  if (digits.length < 10) out.push('El teléfono tiene menos de 10 dígitos')
  else if (new Set(digits.slice(-7)).size < 2) out.push('El teléfono repite el mismo número')
  else if (
    '01234567890123456789'.includes(digits.slice(-7)) ||
    '98765432109876543210'.includes(digits.slice(-7))
  )
    out.push('El teléfono es una secuencia')
  if (
    q.length < 3 ||
    !/[aeiouy]/.test(q) ||
    /asdf|qwer|zxcv|prueba|test/.test(q) ||
    /(.)\1\1/.test(q) ||
    /\d/.test(q)
  )
    out.push('El nombre no parece real')
  const other = s.clients.find(
    (c) => c.phone.replace(/\D/g, '') === digits && normalize(c.name) !== normalize(name),
  )
  if (other) out.push('Ese teléfono ya es de ' + other.name)
  return out
}
export const suspicious = (s: State) => extra<Doubt[]>(s, 'dudosos', [])

type Visits = Record<string, Record<string, number>>
export const visits = (s: State, id?: string, origin?: string) =>
  sum(Object.entries(extra<Visits>(s, 'visitas', {})), ([m, by]) =>
    !id || m === id ? sum(Object.entries(by), ([o, n]) => (!origin || o === origin ? n : 0)) : 0,
  )
export const visited = (s: State, id: string, origin: string): Visits => {
  const all = extra<Visits>(s, 'visitas', {})
  return { ...all, [id]: { ...all[id], [origin]: (all[id]?.[origin] ?? 0) + 1 } }
}
/** Ventas pagadas después de responder el imán. */
export const salesAfter = (s: State, leads: State['leads']) =>
  s.orders.filter((o) => o.stage === 'Pagado' && leads.some((l) => l.client === o.client && o.paidAt! > l.at))
export function answered(s: State, l: State['leads'][number]) {
  return s.messages.some((m) => m.client === l.client && m.kind === 'Respuesta' && m.at > l.at)
}
export function funnel(s: State, id?: string) {
  const leads = s.leads.filter((l) => !id || l.magnet === id),
    replied = leads.filter((l) => answered(s, l)),
    sales = salesAfter(s, leads),
    buyers = new Set(sales.map((o) => o.client)).size
  return {
    leads,
    sales,
    money: sum(sales, (o) => total(s, o)),
    steps: [
      { label: 'Abrieron', value: Math.max(visits(s, id), leads.length) },
      { label: 'Respondieron', value: leads.length },
      { label: 'Recibieron respuesta', value: replied.length },
      { label: 'Compraron', value: buyers },
    ],
  }
}
/** Encuentra el paso donde más gente se queda y propone un solo arreglo. */
export function doctor(s: State, id?: string) {
  const f = funnel(s, id),
    [seen, done, replied, bought] = f.steps.map((x) => x.value)
  const m = id ? byId(s.magnets, id) : (s.magnets.find((x) => x.live) ?? s.magnets[0])
  if (!seen)
    return {
      step: 0,
      title: 'Nadie lo ha abierto todavía',
      why: 'El imán funciona, pero falta mostrarlo.',
      fix: 'Pon el QR junto a la caja y compártelo en tu historia.',
      action: 'Ver QR',
      href: '#captacion/qr/' + (m?.id ?? ''),
    }
  const losses = [
    { step: 1, lost: 1 - done / seen },
    { step: 2, lost: done ? 1 - replied / done : 0 },
    { step: 3, lost: replied ? 1 - bought / replied : 0 },
  ].sort((a, b) => b.lost - a.lost || b.step - a.step)
  const step = done && replied < done ? 2 : losses[0].step
  const waiting = f.leads.find((l) => !answered(s, l))
  if (step === 2)
    return {
      step,
      title: done - replied + (done - replied > 1 ? ' personas esperan' : ' persona espera') + ' respuesta',
      why: 'Ya dejaron su teléfono. Es la venta más cercana que tienes.',
      fix: 'Escríbeles hoy con la prenda que les salió.',
      action: 'Responder ahora',
      href: '#crm/bandeja/' + waiting!.client,
    }
  if (step === 3)
    return {
      step,
      title: 'Conversan, pero todavía no compran',
      why: 'De ' + replied + ' que recibieron respuesta compraron ' + bought + '.',
      fix: 'Envía una cotización con la talla ya apartada.',
      action: 'Ver embudo de ventas',
      href: '#ventas',
    }
  return {
    step: 1,
    title: 'Muchos abren y pocos terminan',
    why: 'De ' + seen + ' personas respondieron ' + done + '.',
    fix:
      m.questions.length > 2
        ? 'Quita una pregunta y deja solo las que cambian el resultado.'
        : 'Cuenta en la primera pantalla qué van a recibir al terminar.',
    action: 'Editar imán',
    href: '#captacion/fabrica/' + m.id,
  }
}
export function plan(s: State) {
  const live = s.magnets.find((m) => m.live),
    leads = s.leads,
    f = funnel(s),
    marks = extra<number[]>(s, 'hechos', []),
    first = live ?? s.magnets[0],
    id = first?.id ?? 'nuevo'
  const days = [
    {
      title: 'Elige qué vas a regalar',
      how: 'Un test, un cotizador o un diagnóstico. Empieza por el que responde la duda más repetida de tus chats.',
      href: 'captacion/fabrica/nuevo',
      auto: s.magnets.length > 0,
    },
    {
      title: 'Deja dos preguntas',
      how: 'Menos preguntas, más respuestas. Pregunta solo lo que cambia el resultado.',
      href: 'captacion/fabrica/' + id,
      auto: !!first && first.questions.length <= 3,
    },
    {
      title: 'Publícalo',
      how: 'Revisa la vista del cliente y actívalo.',
      href: 'captacion/fabrica/' + id,
      auto: !!live,
    },
    {
      title: 'Ponlo donde te ven',
      how: 'Imprime el QR para la caja y la vitrina. Usa un código distinto por lugar.',
      href: 'captacion/qr/' + id,
      auto: visits(s) > 0,
    },
    {
      title: 'Pide a 10 clientes que lo prueben',
      how: 'Escribe a quienes ya te compran y tienen permiso de contacto.',
      href: 'crm',
      auto: leads.length >= 10,
    },
    {
      title: 'Responde a cada persona',
      how: 'Todos los que respondieron merecen un mensaje el mismo día.',
      href: 'captacion/prospectos',
      auto: leads.length > 0 && leads.every((l) => answered(s, l)),
    },
    {
      title: 'Mira qué lugar trajo ventas',
      how: 'Compara orígenes y repite el que más vendió.',
      href: 'captacion/resultados',
      auto: f.sales.length > 0,
    },
  ]
  return days.map((d, i) => ({ ...d, done: d.auto || marks.includes(i) }))
}
