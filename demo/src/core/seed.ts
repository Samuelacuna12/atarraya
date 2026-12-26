import { branches, skills } from './types'
import type { State, Product, Client, Action, Branch, Person } from './types'
import { byId, day, dateKey, fromInput } from './format'
import { replay } from './engine'

const catalog = [
  ['Camisa de lino', 'Camisas', 35, 15, '#bdd1e7'],
  ['Pantalón recto', 'Pantalones', 48, 20, '#b5a390'],
  ['Vestido Alba', 'Vestidos', 52, 25, '#da978f'],
  ['Blusa Nube', 'Camisas', 34, 13, '#c0b2dd'],
  ['Camisa Riviera', 'Camisas', 45, 18, '#b3cebe'],
  ['Pantalón Siena', 'Pantalones', 55, 24, '#505b7d'],
  ['Vestido Sol', 'Vestidos', 60, 27, '#ebb85f'],
  ['Falda midi', 'Faldas', 38, 15, '#bf7c65'],
  ['Camiseta esencial', 'Camisetas', 25, 10, '#b5c2d5'],
  ['Chaqueta ligera', 'Chaquetas', 70, 30, '#8f9a78'],
  ['Vestido Brisa', 'Vestidos', 62, 26, '#98bbce'],
  ['Conjunto Palma', 'Conjuntos', 78, 38, '#c49170'],
  ['Camisa Oxford', 'Camisas', 46, 22, '#93a6d2'],
  ['Falda de lino', 'Faldas', 42, 20, '#cbbfb1'],
  ['Top Arena', 'Camisetas', 22, 9, '#e4c69c'],
  ['Pantalón Capri', 'Pantalones', 39, 16, '#acb2a4'],
  ['Camiseta Polo', 'Camisetas', 30, 13, '#c6919a'],
  ['Vestido Bahía', 'Vestidos', 58, 23, '#82aea7'],
  ['Blusa Coral', 'Camisas', 38, 14, '#f09d88'],
  ['Chaqueta Roma', 'Chaquetas', 75, 36, '#aca0a5'],
  ['Camisa de rayas', 'Camisas', 42, 20, '#90abd0'],
  ['Falda Oliva', 'Faldas', 36, 14, '#919b69'],
  ['Conjunto Mar', 'Conjuntos', 88, 40, '#799bbe'],
  ['Top Luna', 'Camisetas', 28, 11, '#aab3bb'],
  ['Pantalón amplio', 'Pantalones', 45, 21, '#7d8099'],
  ['Vestido Flora', 'Vestidos', 54, 22, '#d397a6'],
  ['Chaqueta Índigo', 'Chaquetas', 69, 29, '#6474a3'],
  ['Blusa Duna', 'Camisas', 35, 15, '#c7a681'],
] as const
const names =
  'Valentina Mateo Sofía Gabriel Camila Alejandro Andrea Santiago Isabella Ricardo Lucía Mariana Gabriel Daniela José Elena Luis Paula Miguel Diego Amanda Natalia Simón Laura Elisa Manuel Claudia Hugo Fabiola Juan Victoria Martín Amanda Emilia Rafael Rosa Jimena Pedro Ana Esteban Teresa Mario Julia Luis Fabiana'.split(
    ' ',
  )
const surnames =
  'Rojas León Silva Castro Medina Torres Herrera Pérez García Díaz Soto Gil Mora Suárez Vera León Ruiz Méndez Campos Ortiz Gómez Bello Salas Bravo Rivas Ríos Duarte Paz Parra Reyes Vega Serrano Meza Fuentes Molina Araque Navarro Pinto Ávila Marín Cordero Espinoza León Guevara Costa'.split(
    ' ',
  )
import { collect, defaultPreferences } from './alerts'
export function seed(now = Date.now()): State {
  const today = fromInput(dateKey(now) + 'T00:00')
  const products: Product[] = catalog.map(([name, category, price, cost, color], i) => ({
    id: 'L' + (101 + i),
    name,
    category,
    price: price * 100,
    cost: cost * 100,
    color,
    min: i < 3 ? 6 : 4,
    target: [10, 9, 6][i] ?? 16,
    days: 30 + (i % 4) * 5,
    supplier: i < 10 ? 'Textiles Valencia' : 'Taller Horizonte',
    variants: ['M', 'S', 'L', 'XL'].map(
      (v, j) =>
        v + ' · ' + (j === 3 ? 'Blanco' : ['Azul', 'Arena', 'Coral', 'Lavanda', 'Verde', 'Índigo'][i % 6]),
    ),
  }))
  const people: Person[] = [
    'Elena Ríos',
    'Carlos Méndez',
    'María Torres',
    'Andrés Gil',
    'Lucía Soto',
    'Daniel Ruiz',
  ].map((name, i) => ({
    id: 'U' + i,
    name,
    job: ['Dueña', 'Contador', 'Vendedora', 'Vendedor', 'Diseñadora', 'Encargado'][i],
    branch: branches[i % 2],
    salary: [150, 120, 90, 90, 100, 110][i] * 100,
    goal: (i + 5) * 50000,
    bonus: i === 2 ? 1500 : 0,
    deduction: 0,
    shift: i % 2 ? '11:00 – 19:00' : '09:00 – 17:00',
  }))
  const clients: Client[] = names.map((first, i) => ({
    id: 'C' + i,
    name: first + ' ' + surnames[i],
    phone: '+00 000 000 ' + String(1000 + i),
    instagram: '@' + first.toLowerCase() + '.vlc' + i,
    branch: branches[i % 2],
    owner: 'U' + (2 + (i % 2)),
    tags: [['Frecuente', 'VIP', 'Nueva colección', 'Mayorista'][i % 4]],
    size: ['M', 'S', 'L'][i % 3],
    tastes: ['Lino, tonos claros', 'Corte recto, beige', 'Vestidos frescos', 'Tonos pastel'][i % 4],
    consent: i % 8 !== 7,
    origin: i % 2 ? 'Instagram' : 'WhatsApp',
    interest: products[i % products.length].id,
    unread: i < 6,
  }))
  const s: State = {
    now,
    alerts: [],
    preferences: defaultPreferences(),
    seq: 100,
    role: 'Dueño',
    scope: 'Todas',
    settings: { rate: 100, tax: 16, commission: 5, benefits: 15, severance: 10, lots: false, recipes: false },
    clients,
    people,
    products,
    messages: [],
    tasks: [],
    moves: [],
    purchases: [],
    orders: [],
    payments: [],
    invoices: [],
    entries: [],
    commissions: [],
    payrolls: [{ id: 'N1', period: dateKey(now).slice(0, 7), people: people.map((p) => p.id) }],
    stamps: [],
    reminders: [],
    waitlist: [],
    agent: { name: 'Alma', paused: false, active: skills.slice(0, 6), limit: 10 },
    magnets: [
      {
        id: 'I1',
        name: 'Encuentra tu estilo',
        kind: 'Test',
        intro: 'Dos preguntas y te mostramos la prenda que va contigo.',
        questions: ['¿Qué tipo de prenda buscas?', '¿Qué talla usas?'],
        options: [
          ['Camisas', 'Pantalones', 'Vestidos', 'Faldas'],
          ['S', 'M', 'L', 'XL'],
        ],
        live: true,
        origin: 'QR de tienda',
      },
      {
        id: 'I2',
        name: 'Arma tu conjunto',
        kind: 'Cotizador',
        intro: 'Calcula cuánto cuesta vestir a tu equipo.',
        questions: ['¿Cuántas prendas necesitas?', '¿Para cuándo?'],
        options: [
          ['1', '3', '6', '12'],
          ['Esta semana', 'Este mes', 'Solo estoy mirando'],
        ],
        product: 'L101',
        gentle: {
          answer: 'Solo estoy mirando',
          text: 'Sin apuro. Guarda este precio y escríbenos cuando te haga falta.',
        },
        live: false,
        origin: 'Instagram',
      },
    ],
    leads: [],
    pages: [
      {
        id: 'PV1',
        name: 'Lino para todos los días',
        product: 'L101',
        profile: 'Clientes frecuentes',
        blocks: ['Lino para todos los días', 'Ligera y fresca para el clima de Valencia.'],
        sections: [
          {
            id: 's1',
            kind: 'Portada',
            title: 'Lino para todos los días',
            text: 'Ligera y fresca para el clima de Valencia.',
          },
          { id: 's2', kind: 'Precio', title: 'Llévatela hoy', text: '' },
          {
            id: 's3',
            kind: 'Beneficios',
            title: 'Por qué te va a gustar',
            text: 'Tela que respira\nVa de la oficina al paseo\nSe lava en casa',
          },
          { id: 's4', kind: 'Opiniones', title: 'Lo que dicen en la tienda', text: '' },
          {
            id: 's5',
            kind: 'Entrega',
            title: 'Recíbela como prefieras',
            text: 'Retira en El Viñedo o La Trigaleña. También coordinamos envíos en Valencia.',
          },
        ],
        theme: 'Claro',
        live: true,
        visits: 152,
        asset: 'B1',
      },
      {
        id: 'PV2',
        name: 'Falda midi de temporada',
        product: 'L108',
        profile: 'Primera compra',
        blocks: ['La falda que combina con todo', 'Corte midi, cómoda desde la mañana.'],
        sections: [
          {
            id: 's1',
            kind: 'Portada',
            title: 'La falda que combina con todo',
            text: 'Corte midi, cómoda desde la mañana.',
          },
          {
            id: 's2',
            kind: 'Beneficios',
            title: 'Hecha para moverte',
            text: 'Caída suave\nCintura cómoda\nTres maneras de usarla',
          },
          { id: 's3', kind: 'Precio', title: 'Elige tu talla', text: '' },
          {
            id: 's4',
            kind: 'Preguntas',
            title: 'Antes de comprar',
            text: '¿Puedo cambiar la talla?\nSí, tráela con su etiqueta.',
          },
        ],
        theme: 'Arena',
        live: true,
        visits: 86,
      },
    ],
    assets: (
      [
        ['Imagen', 'De la oficina al paseo', 'Clientes frecuentes', 'Editorial', 0],
        ['Historia', 'Un pantalón, tres planes', 'Clientes frecuentes', 'Cartel', 1],
        ['Historia', 'Lista para el fin de semana', 'Primera compra', 'Vitrina', 2],
        ['Video', 'Tu próxima falda favorita', 'Primera compra', 'Editorial', 7],
        ['Carrusel', 'Estrena de pies a cabeza', 'Todos', 'Vitrina', 22],
        ['Imagen', 'Siempre fresca', 'Todos', 'Cartel', 4],
      ] as const
    ).map(([format, copy, profile, look, p], i) => ({
      id: 'B' + (i + 1),
      name: products[p].name + ' · ' + format,
      product: products[p].id,
      copy,
      format,
      profile,
      look,
      approved: ![1, 2].includes(i),
    })),
    ads: products.slice(0, 5).map((product, i) => ({
      id: 'AD' + i,
      name: [
        'Lino en Valencia',
        'Siluetas de verano',
        'Colección Alba',
        'Estrena este viernes',
        'Pantalón al mejor precio',
      ][i],
      network: i === 2 ? 'Google' : 'Meta',
      audience: 'Ropa fresca en Valencia',
      product: (i === 4 ? products[1] : product).id,
      spend: 0,
      cap: 10000 + i * 5000,
      approved: i !== 3,
      paused: false,
      copy: [
        'Tan fresca que se te olvida el calor',
        'Un pantalón para todo el fin de semana',
        'El vestido que resuelve cualquier plan',
        'Llegó tu blusa favorita',
        'Pantalón recto a $48',
      ][i],
      angle: ['Comodidad', 'Ocasión', 'Ocasión', 'Novedad', 'Precio'][i],
      test: i === 1 || i === 4 ? 'T1' : undefined,
      asset: i === 0 ? 'B1' : undefined,
    })),
    promos: [
      {
        id: 'PR1',
        name: 'Viernes de lino',
        clients: ['C0', 'C1', 'C2'],
        control: ['C2'],
        due: now + day,
        text: 'Ven a probar nuestra colección de lino.',
      },
      {
        id: 'PR0',
        name: 'Semana de vestidos',
        clients: clients.filter((c) => c.consent).map((c) => c.id),
        control: clients
          .filter((c) => c.consent)
          .filter((_, i) => i % 5 === 1)
          .map((c) => c.id),
        due: now - 9 * day,
        sent: now - 9 * day,
        text: 'Llegaron vestidos nuevos. ¿Te apartamos el tuyo?',
      },
    ],
    google: {
      name: 'Casa Lino',
      hours: 'Lunes a sábado de 9 a 19',
      address: 'El Viñedo, Valencia',
      phone: '+00 000 000 0100',
      photos: ['B1'],
      web: '',
      queries: ['camisa lino valencia', 'ropa fresca cerca', 'vestidos en Valencia'],
    },
    reviews: [
      {
        id: 'G1',
        author: clients[1].name,
        stars: 5,
        text: 'Me guardaron la talla hasta la tarde.',
        reply: 'Gracias por visitarnos. Nos alegra que encontraras tu talla.',
        published: false,
      },
      {
        id: 'G2',
        author: clients[7].name,
        stars: 3,
        text: 'La camisa es linda, pero tardaron en responderme por WhatsApp.',
        reply: '',
        published: false,
      },
      {
        id: 'G3',
        author: clients[4].name,
        stars: 5,
        text: 'El vestido me quedó perfecto y me ayudaron con la talla.',
        reply: 'Qué alegría leerte. Te esperamos cuando quieras.',
        published: true,
      },
      {
        id: 'G4',
        author: clients[11].name,
        stars: 4,
        text: 'Buena tela y buen trato. El estacionamiento es pequeño.',
        reply: 'Gracias por contarnos. Si vienes en carro, escríbenos y te orientamos.',
        published: true,
      },
    ],
    closed: [],
    bank: [],
    approvals: [],
    events: [],
    credits: [],
    adjustments: [],
    extras: {
      'equipo.manual': [
        {
          title: 'Apertura de tienda',
          for: 'Todos',
          text: 'Todo listo antes del primer cliente. Abrimos {horario}.',
          steps: [
            'Cuenta el efectivo de la caja y anótalo.',
            'Revisa las reservas y promesas de hoy.',
            'Confirma la tasa del día: {tasa}.',
          ],
          question: '¿Qué confirmas antes de atender al primer cliente?',
          options: ['La tasa del día y las reservas', 'Solo la música de la tienda', 'Las ventas del mes'],
        },
        {
          title: 'Entrega segura',
          for: 'Ventas',
          text: 'Una prenda sale de la tienda cuando el abono está confirmado.',
          steps: [
            'Pide la referencia completa del pago.',
            'Compruébala en el banco, no en la captura.',
            'Registra el pago y entrega el pedido.',
          ],
          question: 'El cliente te envía una captura. ¿Qué haces?',
          options: ['Compruebo la referencia en el banco', 'Entrego y reviso luego', 'Le pido otra captura'],
        },
        {
          title: 'Descuentos y cambios',
          for: 'Ventas',
          text: 'Puedes ofrecer hasta {descuento} sin consultar.',
          steps: [
            'Ofrece primero una prenda parecida.',
            'Si hace falta, usa un descuento de hasta {descuento}.',
            'Para algo mayor, pide aprobación.',
          ],
          question: 'Un cliente pide un descuento mayor al permitido. ¿Qué haces?',
          options: ['Pido aprobación', 'Lo aplico para no perderlo', 'Cambio el precio del producto'],
        },
        {
          title: 'Conteo de inventario',
          for: 'Tienda',
          text: 'Cinco minutos al día evitan sorpresas a fin de mes.',
          steps: [
            'Abre el conteo del día en Inventario.',
            'Cuenta sin mirar la cifra del sistema.',
            'Explica cada diferencia antes de guardar.',
          ],
          question: '¿Cuándo miras la cifra del sistema?',
          options: ['Después de contar', 'Antes de contar', 'Nunca'],
        },
      ],
      'equipo.reconocimientos': [
        { person: 'U2', text: 'Seguimiento de las reservas en tienda', at: now - day },
      ],
      'marketing.afiliados': [{ client: 'C0', code: 'LINO01', percent: 5 }],
      'marketing.premio': { name: '$5 de saldo', amount: 500 },
      'marketing.reposicion': [
        { id: 'R1', client: 'C8', sku: 'L109:M · Coral', qty: 2, every: 60, next: now + 2 * day },
      ],
      'marketing.buscados': [
        { client: 'C11', text: 'Sandalias de cuero', at: now - 2 * day },
        { client: 'C23', text: 'Sandalias de cuero', at: now - 4 * day },
        { client: 'C5', text: 'Bolso tejido', at: now - 6 * day },
        { client: 'C36', text: 'Sandalias de cuero', at: now - 9 * day },
      ],
      'anuncios.autonomia': 'Pedir aprobación',
      'anuncios.perfiles': [
        {
          name: 'Profesionales de Valencia',
          interest: 'Ropa de lino, oficina y almuerzos',
          exclude: 'Buscan ropa deportiva',
          category: 'Camisas',
        },
        {
          name: 'Salidas de fin de semana',
          interest: 'Vestidos, playa y planes con amigas',
          exclude: 'Ya compraron en los últimos 14 días',
          category: 'Vestidos',
        },
      ],
      'anuncios.diario': [
        { at: now - 5 * day, text: 'Colección Alba empezó con tope de $200.', ad: 'AD2' },
        {
          at: now - 19 * day,
          text: 'Frené Pantalón al mejor precio: gastó $18 y no trajo ventas.',
          ad: 'AD4',
        },
      ],
      'anuncios.aprendizajes': [
        {
          ad: 'AD4',
          product: 'L102',
          angle: 'Precio',
          works: false,
          text: 'Hablar solo del precio no vendió este pantalón.',
        },
      ],
      'imagenes.calendario': [
        { id: 'K1', asset: 'B1', date: dateKey(now), channel: 'Instagram', done: false },
        { id: 'K2', asset: 'B4', date: dateKey(now + 2 * day), channel: 'Historias', done: false },
        { id: 'K3', asset: 'B5', date: dateKey(now + 4 * day), channel: 'Instagram', done: false },
      ],
      'imagenes.marca': { name: 'Casa Lino', color: '#273e5c', accent: '#e7d3b3', font: 'Urbanist' },
      'paginas.versiones': [
        { page: 'PV1', profile: 'Primera compra', title: 'Descubre la colección de lino' },
      ],
      'google.catalogo': ['L101', 'L102', 'L103', 'L108'],
      'google.anuncios': {
        AD2: {
          titles: ['Vestidos en Valencia', 'Vestido Alba disponible', 'Pruébatelo en El Viñedo'],
          words: ['vestidos en valencia', 'vestido fresco', 'tienda de vestidos'],
          exclude: ['gratis', 'usado', 'alquiler'],
        },
      },
      'google.webAnterior': 'Casa Lino. Ropa de temporada.',
      'contable.calendario': [{ name: 'Revisión de impuestos', due: now + 5 * day }],
      'captacion.visitas': { I1: { 'QR de tienda': 17, Instagram: 9 } },
      'captacion.dudosos': [
        {
          id: 'X1',
          magnet: 'I1',
          name: 'asdfgh',
          phone: '1111111111',
          answers: ['Vestidos', 'M'],
          origin: 'Instagram',
          at: now - 5 * 3600000,
        },
      ],
      'facturacion.recordatorios': { days: 3 },
    },
  }
  const history: { at: number; actions: Action[] }[] = []
  const add = (at: number, ...actions: Action[]) => history.push({ at, actions })
  const start = today - 89 * day
  let random = 247
  const pick = (n: number) => Math.floor(((random = (random * 16807) % 2147483647) / 2147483647) * n)
  const levels = new Map<string, number>()
  const sku = (i: number, j = 0) => products[i].id + ':' + products[i].variants[j]
  const level = (b: Branch, key: string) => b + '|' + key
  let receipt = 1001
  add(today - 24 * day, { type: 'invertir', id: 'AD4', amount: 1800 })
  for (let d = 89; d >= 0; d--) {
    const n = d > 6 ? 1 + pick(3) : [5, 7, 4, 6, 4, 6, 4][d]
    for (let j = 0; j < n; j++) {
      const i = d > 6 ? pick(d > 30 ? 28 : 25) : [0, 1, 2, 4, 5, 6, 7, 9][(j + d * 3) % 8]
      const qty = d > 0 && d <= 6 && i === 0 ? 2 : 1
      const k = sku(i, pick(4)),
        branch = branches[pick(2)]
      levels.set(level(branch, k), (levels.get(level(branch, k)) ?? 0) + qty)
      add(
        today - d * day + (d ? (9 + j) * 3600000 : Math.floor(((now - today) * (j + 1)) / (n + 1))),
        {
          type: 'crearPedido',
          value: {
            client: 'C' + pick(45),
            seller: 'U' + (2 + branches.indexOf(branch)),
            branch,
            lines: [{ sku: k, qty }],
            ad: i < 3 ? 'AD' + i : undefined,
            // Parte de las compras llega por las páginas publicadas.
            source:
              i === 0 && d > 0 && d <= 30
                ? 'PV1'
                : i === 7 && d > 0 && d <= 45
                  ? 'PV2'
                  : i === 9 && d > 0 && d <= 60
                    ? 'Referido LINO01'
                    : i < 3
                      ? 'Anuncio'
                      : 'Tienda',
          },
        },
        {
          type: 'registrarPago',
          id: '',
          parts: [
            {
              amount: products[i].price * qty,
              method: j % 2 ? 'Pago Móvil' : 'Efectivo',
              reference: 'CL' + receipt++,
            },
          ],
        },
      )
    }
  }
  for (const branch of branches) {
    const lines = products.flatMap((_, i) =>
      [0, 1, 2, 3]
        .map((j) => {
          const k = sku(i, j),
            remaining = i === 0 ? [2, 1, 0, 0][j] : i < 3 ? [1, 0, 1, 0][j] : 2 + pick(4)
          return { sku: k, qty: remaining + (levels.get(level(branch, k)) ?? 0) }
        })
        .filter((l) => l.qty),
    )
    add(
      start,
      { type: 'moverInventario', branch, reason: 'Inventario inicial', lines },
      {
        type: 'registrarAsiento',
        value: { branch, debit: 'Caja', credit: 'Capital', amount: 120000, memo: 'Apertura' },
      },
    )
  }
  add(today - 10 * day, {
    type: 'abonarSaldo',
    client: 'C0',
    amount: 1200,
    reason: 'Anticipo para reserva',
    branch: branches[0],
  })
  for (let i = 0; i < 3; i++)
    add(today - (6 - i) * day, { type: 'invertir', id: 'AD' + i, amount: [2500, 1800, 1200][i] })
  add(today - day, {
    type: 'registrarAsiento',
    value: { branch: branches[1], debit: 'Gastos', credit: 'Caja', memo: 'Envíos locales', amount: 10000 },
  })
  for (let i = 0; i < 12; i++) {
    add(
      today - (12 - i) * day,
      {
        type: 'crearPedido',
        value: {
          client: 'C' + i,
          branch: branches[i % 2],
          seller: 'U' + (2 + (i % 2)),
          lines: [{ sku: sku(i), qty: i < 3 ? 1 : 1 + (i % 2) }],
          stage: i < 4 ? 'Pedido' : i < 8 ? 'Cotización' : 'Contacto',
          source: i % 2 ? 'Instagram' : 'WhatsApp',
          ad: i < 3 ? 'AD' + i : undefined,
        },
      },
      ...(i < 3 ? [{ type: 'emitirFactura', id: '' } as const] : []),
    )
  }
  for (let i = 0; i < 3; i++)
    add(today - 8 * day + i * day, {
      type: 'responderIman',
      id: 'I1',
      name: clients[i].name,
      phone: clients[i].phone,
      answers: [products[i].category, clients[i].size],
      consent: true,
    })
  history.sort((a, b) => a.at - b.at)
  // La numeración sigue el orden temporal de la venta, incluidas las que siguen abiertas.
  let sequence = 1001
  for (const { actions } of history)
    if (actions[0].type === 'crearPedido') {
      const id = 'P-' + sequence++
      for (const a of actions) if (a.type === 'emitirFactura' || a.type === 'registrarPago') a.id = id
    }
  // Dos cortes anteriores liquidan las comisiones en su propio periodo.
  for (const days of [60, 30]) {
    const at = today - days * day,
      id = 'N-' + days
    s.payrolls.push({
      id,
      period: new Date(Date.UTC(+dateKey(now).slice(0, 4), +dateKey(now).slice(5, 7) - 1 - days / 30, 1))
        .toISOString()
        .slice(0, 7),
      people: people.map((p) => p.id),
    })
    s.approvals.push({ id, kind: 'Nómina', ref: id, title: 'Pago mensual', status: 'Pendiente' })
    add(at, { type: 'aprobar', id })
  }
  history.sort((a, b) => a.at - b.at)
  const state = replay(s, history)
  state.now = now
  state.events.forEach((e, i) => (e.read = i >= 4))
  state.bank = state.entries
    .filter((e) => e.debit === 'Caja')
    .slice(0, 6)
    .map((e, i) => ({ id: 'BC' + i, memo: e.memo, at: e.at, amount: e.amount }))
  state.tasks.unshift(
    ...clients.slice(0, 7).map((c, i) => ({
      id: 'T' + i,
      client: c.id,
      owner: c.owner,
      kind: (['Promesa', 'Reclamo', 'Cita'] as const)[i % 3],
      title: [
        'Apartar camisa talla M',
        'Revisar cambio de talla',
        'Ajuste de vestido',
        'Enviar opciones de color',
        'Confirmar entrega',
        'Retiro en tienda',
        'Confirmar reserva',
      ][i],
      due: now + (i === 1 ? -1 : i * 4 + 1) * 3600000,
      done: false,
    })),
  )
  byId(state.ads, 'AD4').paused = true
  state.waitlist.push({ id: 'W1', client: 'C4', sku: sku(0, 2), notified: false })
  for (const [i, c] of clients.entries()) {
    const channel = i % 2 ? 'Instagram' : 'WhatsApp',
      at = now - (i * 19 + 2) * 60000
    const p = products[i % products.length]
    state.messages.push(
      {
        id: 'm' + i,
        client: c.id,
        at,
        kind: 'Cliente',
        channel,
        text:
          [
            '¿Todavía tienen la camisa de lino en M? Me gustaría pasar hoy.',
            'El pantalón me quedó grande. ¿Puedo cambiarlo?',
            '¿Me confirman mi cita de hoy?',
            '¿La blusa viene en otro color?',
            '¿Cuándo llega mi pedido?',
            '¿Puedo retirar esta tarde?',
          ][i] ?? '¿Tienen ' + p.name.toLowerCase() + ' en talla ' + c.size + '?',
      },
      {
        id: 'r' + i,
        client: c.id,
        at: at - 3600000,
        kind: 'Respuesta',
        channel,
        text: '¡Hola, ' + c.name.split(' ')[0] + '! Claro, te ayudo a elegir.',
      },
      {
        id: 'p' + i,
        client: c.id,
        at: at - 3700000,
        kind: 'Cliente',
        channel: i % 3 === 0 ? 'Instagram' : channel,
        text: 'Hola, vi la nueva colección. ¿Me ayudas con una talla?',
      },
    )
  }
  state.messages.push({
    id: 'comprobante',
    client: 'C4',
    kind: 'Comprobante',
    at: now - 3600000,
    channel: 'WhatsApp',
    text: 'Te envío la referencia de pago.',
    reference: state.payments.find((p) => state.orders.find((o) => o.id === p.order)?.client !== 'C4')!
      .reference,
  })
  state.messages.sort((a, b) => b.at - a.at)
  state.approvals = [
    { id: 'A1', title: 'Autorizar la nómina', kind: 'Nómina', ref: 'N1', status: 'Pendiente' },
    { id: 'A2', title: 'Revisar historia de la colección', kind: 'Pieza', ref: 'B2', status: 'Pendiente' },
    { id: 'A3', title: 'Activar Estrena este viernes', kind: 'Anuncio', ref: 'AD3', status: 'Pendiente' },
  ]
  const waiting = state.orders.filter(
    (o) => o.stage === 'Pedido' && state.invoices.some((f) => f.order === o.id),
  )
  state.extras['facturacion.reportados'] = waiting.slice(0, 2).map((o, i) => ({
    id: 'RP' + i,
    order: o.id,
    method: i ? 'Zelle' : 'Pago Móvil',
    amount: o.lines.reduce((n, l) => n + l.price * l.qty, 0),
    // La segunda referencia ya figura en otra venta y debe detectarse.
    reference: i ? state.payments[4].reference : 'PM-58213',
    at: now - (i + 1) * 2400000,
    status: 'Por confirmar',
  }))
  collect(state)
  return state
}
