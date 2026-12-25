import { system } from './system.js'
import { masks } from './shapes.js'
import { scenes, modules, steps, questions, prices, groups } from './content.js'
import { repeat, icon, panels, thumbnail, graph, shirt } from './previews.js'

const num = (i) => String(i + 1).padStart(2, '0')
const piece = (i) =>
  `<div class="piece p${i}" aria-hidden="true"><div class="surface"></div><div class="face">${panels[i]}</div></div>`
const svg = (name, body, size = '600 300') =>
  `<svg viewBox="0 0 ${size}" class="${name}" aria-hidden="true" fill="none">${body}</svg>`
const braid = (n, path) => repeat(n, (i) => `<path d="${path(i)}"/>`)

// Cuatro trazos del mismo hilo, desde el primer contacto hasta la red.
const drawings = [
  braid(24, (i) => `M0 ${100 + 6 * i}Q${200 + i * 10} ${-120 + i * 10} 300 150T600 ${200 - i * 6}`),
  repeat(
    21,
    (i) =>
      `<rect x="176" y="26" width="248" height="248" rx="44" transform="rotate(${i * 4.5} 300 150) scale(${1 - i * 0.029}) translate(${i * 5} ${i * 3})"/>`,
  ),
  braid(
    26,
    (i) => `M0 ${140 + 5 * i}C190 ${480 - i * 14} 210 ${-260 + i * 18} 400 ${120 + i * 5}S530 60 600 90`,
  ),
  repeat(26, (i) => `<ellipse cx="300" cy="150" rx="200" ry="78" transform="rotate(${i * 7} 300 150)"/>`),
]
const mesh = braid(
  22,
  (i) => `M0 ${30 + i * 10} C206 ${-180 + i * 21} 398 ${480 - i * 21} 600 ${270 - i * 10}`,
)

// Posiciones deterministas para que la portada no cambie entre visitas.
let seed = 701
const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647
const grouped = (fn) => groups.map(([label, ids], i) => fn(label, ids, i)).join('')
const items = (ids, fn) => ids.map((id) => fn(modules[id][0], id)).join('')
const labels = ['Qué hace', 'Cómo te ayuda', 'Qué mejora']
const fragments = [
  ['Instagram', 'WhatsApp'],
  ['Camisa de lino', 'Talla M'],
  ['$20 · Efectivo', 'Pago Móvil'],
  ['Total · $35', 'Bs 3.500'],
  ['Camisa de lino', '4 unidades'],
  ['Venta · $35', 'Ganancia semanal'],
  ['WhatsApp', 'Camisa de lino'],
]
const layer = (depth) =>
  `<div class="layer layer-${depth}">${fragments.map((pair, i) => `<span>${icon(['chat', 'box', 'pay', 'check', 'box', 'pay', 'chat'][i])}${pair[depth]}</span>`).join('')}</div>`
const side = (interactive) =>
  grouped(
    (label, ids) =>
      `<section><h3>${label}</h3>${items(ids, (name, id) =>
        interactive ? `<button type="button" data-id="${id}">${name}</button>` : `<span>${name}</span>`,
      )}</section>`,
  )
export const sections = {
  ...system,
  arrow: icon('ne'),
  down: icon('down'),
  chat: icon('chat'),
  pay: icon('pay'),
  box: icon('box'),
  plankton: svg(
    'particles',
    repeat(
      180,
      () =>
        `<circle cx="${Math.round(rand() * 1440)}" cy="${Math.round(rand() * 640)}" r="${(0.35 + rand() ** 4 * 2.4).toFixed(1)}" opacity="${(0.13 + rand() * 0.53).toFixed(2)}"/>`,
    ),
    '1440 640',
  ),
  scenes: `<div class="sequence" style="${masks}">
    <div class="window"><div class="track">${scenes
      .map(
        ([title, body], i) => `
      <article class="scene">
        <div><span class="index">${num(i)} / 07</span><h3>${title}</h3><p>${body}</p>${i === 2 ? '<span class="sr">Total $35, equivalente a Bs 3.500. Tasa de ejemplo de 100 Bs/$. Pago mixto de $20 en efectivo y Bs 1.500 por Pago Móvil.</span>' : ''}</div>
        ${piece(i)}
      </article>`,
      )
      .join('')}</div></div>
    <div class="object" aria-hidden="true">
      ${svg('wake', mesh)}${layer(0)}${layer(1)}
      <div class="piece"><div class="surface"></div>${panels.map((panel, i) => `<div class="face p${i}">${panel}</div>`).join('')}</div>
    </div>
  </div>
  <div class="stations">
    <div class="path"><div></div></div>
    ${scenes.map(([title], i) => `<button type="button" aria-label="${num(i)}. ${title}"><span></span></button>`).join('')}
  </div>`,
  sidebar: side(false),
  navigation: side(true),
  metrics: `<div class="metrics">
    <div class="metric profit">Ganancia semanal<strong>$842</strong>${graph}</div>
    <div class="metric supply">Existencias<strong>3 productos</strong><div class="levels"><i></i><i></i><i></i></div>Por reponer · $210</div>
    <div class="metric orders">Pedidos<div>${shirt}<span>Camisa de lino<strong>$35</strong></span></div></div>
  </div>`,
  modules: `<div class="groups" role="group" aria-label="Grupos de módulos">${grouped((name, _, i) => `<button type="button" aria-controls="group-${i}">${name}</button>`)}</div>
    ${grouped(
      (label, ids, k) => `<section class="module-group" id="group-${k}" aria-label="${label}">
    <h3 class="fallback">${label}</h3>${items(
      ids,
      (name, i) => `
    <article class="module" data-id="${i}">
      <h3><button type="button" aria-expanded="true" aria-controls="m${i}">${name}<i class="plus" aria-hidden="true"></i></button></h3>
      <div class="detail" id="m${i}">
        <dl>${modules[i]
          .slice(1)
          .map((text, j) => `<dt>${labels[j]}</dt><dd>${text}</dd>`)
          .join('')}</dl>${thumbnail(i)}
      </div>
    </article>`,
    )}</section>`,
    )}`,
  steps: steps
    .map(
      ([title, body], i) => `
    <article class="step" style="--n:${i}">
      <span class="index">${num(i)} / 04</span><div><h3>${title}</h3><p>${body}</p></div>
      ${svg('drawing', drawings[i])}
    </article>`,
    )
    .join(''),
  options:
    grouped(
      (name, ids) =>
        `<fieldset><legend>${name}</legend>${items(ids, (label, i) => `<label><input type="checkbox" value="${i}" ${i === 0 ? 'checked' : ''}><span>${icon('check')}</span>${label}</label>`)}</fieldset>`,
    ) +
    '<button type="button" class="all">Quiero los 12 ' +
    icon('check') +
    '</button>',
  table:
    '<table><thead><tr><th>Módulos</th><th>Mensual</th><th>Anual</th></tr></thead><tbody>' +
    prices
      .slice(1)
      .map((p, i) => `<tr><td>${i + 1}</td><td>$${p}</td><td>$${p * 10}</td></tr>`)
      .join('') +
    '</tbody></table>',
  threads: svg(
    'weave',
    braid(12, (i) => `M-5 ${65 + i * 11} C170 ${350 - i * 27} 370 ${-210 + i * 39} 605 ${120 - i * 9}`),
    '600 200',
  ),
  net: svg('net', mesh + `<g transform="translate(600 0) scale(-1 1)">${mesh}</g>`),
  questions: questions
    .map(
      ([q, a]) =>
        `<details><summary>${q}<i class="plus" aria-hidden="true"></i></summary><p>${a}</p></details>`,
    )
    .join(''),
  choices: grouped(
    (name, ids) =>
      `<optgroup label="${name}">${items(ids, (label) => `<option>${label}</option>`)}</optgroup>`,
  ),
}

sections.dialogue = `<div class="dialogue">
            <p>¿Cuánto gané esta semana?</p>
            <p>Ganaste $842 después de gastos. Tu mejor producto fue la camisa de lino.</p>
            <p>¿Qué tengo que reponer?</p>
            <p>Tres productos. Te cuesta $210 y tienes caja para hacerlo. ¿Preparo el pedido?</p>
          </div>`
