import { groups, modules } from './content.js'
import { icon, repeat, graph, shirt } from './previews.js'

// Los índices son los mismos del catálogo y el selector de precios.
const routes = [
  [[1, 6], 'Cada cliente con su historia.'],
  [[0, 3, 2], 'Cada pedido, con existencia y precio reales.'],
  [[1, 4], 'Cada venta, lista para facturar.'],
  [[1, 4, 8], 'No anuncias lo que se agotó.'],
  [[2, 3, 5], 'Tu ganancia real, con todo incluido.'],
  [[1, 4], 'Comisiones que salen de ventas reales.'],
  [[0, 9], 'Promociones para quien sí las quiere.'],
  [[0, 1], 'Cada interesado llega con contexto.'],
  [[1, 3, 4], 'Sabes qué anuncio dejó ganancia.'],
  [[6, 8, 10], 'Una foto sirve para todo.'],
  [[3, 1], 'Tu página vende solo lo que tienes.'],
  [[10, 7], 'Te encuentran y llegan a comprar.'],
]
const paths = [
  'M3 21v-2a6 6 0 0 1 12 0v2M13 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0M17 11h5m-2.5-2.5v5',
  'M4 8h16l1 12H3zM8 10V7a4 4 0 1 1 8 0v3',
  'M5 22V2h14v20l-3-2-4 2-4-2zM9 7h6m-6 4h6m-6 4h3',
  'm12 2 9 5v10l-9 5-9-5V7zM3 7l9 5 9-5m-9 5v10m-4-17.7 9 5v4',
  'M3 20h18M4 16v-3m5 3V9m5 7v-4m5 4V6M3 8l6-5 5 4 6-5',
  'M2 20a6 6 0 0 1 12 0M12 8a4 4 0 1 1-8 0 4 4 0 0 1 8 0M16 4a4 4 0 0 1 0 8m1 2q5 1 5 6',
  'M3 9h5l11-5v15L8 14H3zM8 9v5m-3 0 2 7h4l-2-6m13-5v3',
  'M16 4a9 9 0 1 0 4 5m-7-2a5 5 0 1 0 4 5m-5 0 9-9m-4 0v4h4',
  'M12 12C8 3 4 4 3 11s4 11 9 1 9-7 9-1-3 12-9 1Z',
  'M3 4h18v16H3zM3 16l6-6 5 5 3-3 4 4M15 8h1',
  'M2 4h20v16H2zM2 9h20M7 9v11M11 13h7m-7 3h4',
  'M17 10a7 7 0 1 1-14 0 7 7 0 0 1 14 0M15 15l6 6',
]
const symbol = (id) =>
  `<svg class="icon" aria-hidden="true" viewBox="0 0 24 24"><path d="${paths[id]}"/></svg>`
const name = (id) => modules[id][0]
const stations = [
  [4, 'Ganancia semanal <b>$842</b>', 16],
  [3, '3 por reponer', 25],
  [1, 'Pedido de $35', 10],
  [2, 'Factura creada', 12],
  [5, 'Nómina lista', 26],
  [8, 'Campaña activa', 16],
]
const floats = stations
  .map(
    ([id, text, drift]) =>
      `<div class="float area-${id}"><div data-drift="${drift}">${symbol(id)}<span>${name(id)}<strong>${text}</strong></span></div></div>`,
  )
  .join('')
const names = groups
  .flatMap(([, ids]) => ids)
  .map((id) => `<li>${name(id)}</li>`)
  .join('')

function node(id) {
  const [targets, phrase] = routes[id]
  return `<button type="button" data-node="${id}" data-to="${targets.join(' ')}" data-phrase="${phrase}" aria-pressed="${id === 1}" aria-describedby="info-${id}">
    ${symbol(id)}<span>${name(id)}</span><i>${icon('check')}</i>
  </button><span class="sr" id="info-${id}">${phrase} Conecta con ${targets.map(name).join(', ')}.</span>`
}
const bank = (start) =>
  groups
    .slice(start, start + 2)
    .map(
      ([label, ids]) =>
        `<div class="bank" role="group" aria-label="${label}"><h4>${label}</h4>${ids.map(node).join('')}</div>`,
    )
    .join('')
const network = `<div class="network">
  <svg class="routes" aria-hidden="true">${repeat(12, (i) => `<path data-route="${i}"/>`)}</svg>
  <div class="hub">
    <svg viewBox="-160 -160 320 320" class="spool" aria-hidden="true">${repeat(36, (i) => `<ellipse rx="151" ry="88" transform="rotate(${i * 5})"/>`)}</svg>
    <div class="core">
      <img src="/marca/atarraya-horizontal-blanco.svg" alt="Atarraya" width="1271" height="226">
      <div><strong>Ventas</strong><p>${routes[1][1]}</p></div>
    </div>
  </div>
  <div class="bank-side">${bank(0)}</div><div class="bank-side">${bank(2)}</div>
</div>`
const status = (id, text) =>
  `<div class="status-row">${symbol(id)}${name(id)}<strong>${icon('check')}${text}</strong></div>`
const overview = `<div class="overview">
  <h2>Resumen de tu empresa</h2>
  <div class="totals">
    <div class="profit metric">Ganancia semanal<strong>$842</strong>${graph}</div>
    <div class="supply metric">Existencias<strong>3 por reponer</strong><div class="levels"><i></i><i></i><i></i></div>$210</div>
  </div>
  <div class="metric activity">
    <div class="status-row">${shirt}Pedidos<strong>Camisa de lino · $35</strong></div>
    ${status(5, 'Nómina lista')}${status(8, 'Campaña activa')}${status(2, 'Factura creada')}
  </div>
</div>`

// Cuatro escenas de interfaz: consolidación, vencimientos, rendimiento y sucursales.
const storefront = `<svg class="store" viewBox="0 0 110 94" fill="none">
<rect x="9" y="23" width="92" height="65" rx="6" fill="#fff"/>
<path d="M11 5h88l6 24H5z" fill="#1230e0"/><path d="M29 5h17l-1 24H25zm35 0h17l4 24H65z" fill="#a9baff"/>
${repeat(5, (i) => `<path d="M${5 + 20 * i} 29a10 10 0 0 0 20 0" fill="${i % 2 ? '#819bff' : '#0a259b'}"/>`)}
<rect x="18" y="49" width="41" height="29" rx="4" fill="#dfe6ff"/><path d="M68 88V49h23v39" fill="#1230e0"/><path d="M29 69l10-10m-3 12 10-10" stroke="white" stroke-width="4" stroke-linecap="round"/>
</svg>`
const art = [
  `<div class="bundle">${[2, 4, 3].map((id) => `<div>${symbol(id)}<i></i><i></i></div>`).join('')}</div>
  <svg class="merge" viewBox="0 0 120 88"><path d="M0 5C69 5 47 44 120 44M0 44H120M0 83C69 83 47 44 120 44"/></svg>
  <div class="single"><img alt="" width="350" height="154" src="/marca/atarraya-simbolo-marino.svg"></div>`,
  `<div class="calendar"><div>${repeat(14, (i) => `<i>${i + 1}</i>`)}</div></div>
  <div class="notice">${icon('check')} Nómina lista</div>`,
  `<div class="trend"><span>Ganancia semanal<b>$842</b></span>${graph}</div>
  <div class="notice">${symbol(8)} Campaña activa</div>`,
  `${storefront}<svg class="branch" viewBox="0 0 110 50"><path d="M1 46C60 46 40 4 105 4m-10-3 10 3-8 7"/></svg>${storefront}`,
]
const changes = [
  [
    'AHORRA',
    [
      ['Sueldos:', 'haces crecer el negocio sin contratar a una persona para cada tarea.'],
      ['Horas:', 'nadie vuelve a copiar datos del chat al cuaderno y del cuaderno a Excel.'],
      ['Programas:', 'un solo sistema en vez de pagar varios.'],
      ['Dinero dormido:', 'compras lo que se vende, no lo que se queda en el estante.'],
    ],
  ],
  [
    'EVITA',
    [
      ['Multas', 'por fechas y facturas que se pasan por alto.'],
      ['Denuncias y reclamos', 'por pagos de nómina mal calculados.'],
      ['Ventas perdidas', 'por mensajes sin responder.'],
      ['Vender algo', 'que ya no tienes.'],
      ['Descuadres de caja', 'que nadie sabe explicar.'],
    ],
  ],
  [
    'MEJORA',
    [
      ['La atención:', 'respuestas a cualquier hora.'],
      ['El equipo:', 'cada persona con tareas, metas y comisiones claras.'],
      ['Tus anuncios:', 'inviertes donde queda ganancia.'],
      ['Tus decisiones:', 'con números de hoy, no con corazonadas.'],
    ],
  ],
  [
    'ALCANZA',
    [
      ['Más ventas', 'con los clientes que ya tienes.'],
      ['Una marca', 'que se ve profesional todos los días.'],
      ['Un negocio', 'que funciona aunque no estés encima.'],
      ['Orden', 'para abrir otra sede o crecer cuando quieras.'],
    ],
  ],
]
const outcomes = changes
  .map(
    ([title, points], i) => `<article class="change">
<h4>${title}</h4>
<div class="illustration" aria-hidden="true">${art[i]}</div>
<ul>${points.map(([lead, rest]) => `<li><b>${lead}</b> ${rest}</li>`).join('')}</ul></article>`,
  )
  .join('')
export const system = {
  floats: `<div class="floaters">${floats}</div>`,
  ribbon: `<div class="ribbon"><small>Pantallas de ejemplo.</small><div class="loop" tabindex="0" role="region" aria-label="Los 12 módulos" data-lenis-prevent-horizontal><div class="belt"><ul>${names}</ul><ul aria-hidden="true">${names}</ul></div></div>
  <button type="button" aria-label="Pausar cinta" aria-pressed="false"><i></i></button></div>`,
  network,
  overview,
  outcomes: `<div class="changes">${outcomes}</div>`,
}
