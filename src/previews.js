// Ilustraciones de producto a escala, sin controles interactivos.
export const icon = id => `<svg class="icon" aria-hidden="true"><use href="#${id}"/></svg>`
export const repeat = (n, fn) => Array.from({length: n}, (_, i) => fn(i)).join('')
const shirt = `<svg class="shirt" viewBox="0 0 96 96" fill="none">
  <path d="M35 9Q48 15 61 9L78 16 93 41 76 50 70 40 72 85Q48 90 24 85L26 40 20 50 3 41 18 16Z" fill="currentColor"/>
  <path d="M35 9 48 22 61 9M18 17 26 40M78 17 70 40M24 80Q48 84 72 80M48 22V40M6 37 22 46M90 37 74 46" stroke="#fff" opacity=".45"/>
  <path d="m35 8 13 14-10 4-7-15zm26 0L48 22l10 4 7-15z" fill="#a9baff"/><path d="M54 34h10v8l-5 3-5-3Z" fill="white" opacity=".5"/>
</svg>`
const graph = `<svg viewBox="0 0 240 88" fill="none">
  <path d="M0 10H240M0 40H240M0 70H240" stroke="currentColor" opacity=".17" stroke-dasharray="3 4"/>
  <path d="M1 76 36 51 61 60 99 22 134 44 161 29 181 35 229 6V87H1Z" fill="#1230e0" opacity=".1"/>
  <path d="M1 76 36 51 61 60 99 22 134 44 161 29 181 35 229 6" stroke="#1230e0" stroke-width="4" stroke-linejoin="round"/>
  <circle cx="229" cy="6" r="5" fill="#d2ff3c" stroke="#1230e0" stroke-width="2"/>
</svg>`
const receipt = `<strong>Factura</strong><div class="rule"></div><div>Camisa de lino <b>$35</b></div><div class="rule"></div><div>Total <b>$35</b></div>`
const bubbles = `<span>¿Tienes en talla M?</span><span>Camisa de lino · $35 ${icon('check')}</span>`
const shelf = `<div class="product">${shirt}<strong>Camisa de lino</strong><b>$35</b></div>`
const badge = `<em>${icon('check')}</em>`
const miniatures = [
  `<div>${icon('chat')} WhatsApp <b>01</b></div><span>¿Tienes en talla M?</span><div>${icon('chat')} Instagram ${badge}</div>`,
  `<div>${shirt} Ventas <b>IA</b></div>${bubbles}`,
  `<article>${receipt}</article><em>Pago confirmado ${icon('check')}</em>`,
  `<div class="stockpile">${repeat(4, () => shirt)}</div><div>${icon('box')} Quedan 4 unidades</div>`,
  `<div>Ganancia <b>$842</b></div>${graph}`,
  `<div>Equipo ${badge}</div>` + repeat(3, i => `<div><i class="person"></i><i class="meter" style="--fill:${[85,62,95][i]}%"></i>${icon('check')}</div>`),
  `<div class="reward"><strong>Tarjeta de premio</strong><div>${repeat(5,i => i < 4 ? badge : '<em>5</em>')}</div></div>`,
  `<div>Cotización <b>02 / 03</b></div>${shelf}<div class="sizes"><i>S</i><i>M</i><i>L</i></div>`,
  `<div>Anuncios en Meta ${badge}</div><div class="campaign">${shirt}${graph}</div><i class="meter" style="--fill:64%"></i>`,
  `<div class="post">${shirt}</div><div class="post">${shirt}<svg viewBox="0 0 20 20"><path d="M4 2 18 10 4 18Z" fill="white"/></svg></div>`,
  `<div class="shop">${shirt}<div>Camisa de lino<strong>$35</strong><em>Comprar</em></div></div>`,
  `<div class="search"><svg viewBox="0 0 24 24" class="icon"><circle cx="10" cy="10" r="7"/><path d="m15 15 6 6"/></svg>Camisa de lino</div><div class="catalogue">${repeat(3,()=>shirt)}</div>`
]
export const thumbnail = i => `<div class="mini m${i}" aria-hidden="true"><div>${miniatures[i]}</div></div>`

export const panels = [
  `<div>${icon('chat')} WhatsApp</div><strong>¿Tienes en talla M?</strong>`,
  `<div>Pedido ${badge}</div>${shelf}<div>Talla M <b>× 1</b></div>`,
  `<div>${icon('pay')} Pago confirmado</div><strong>$35</strong>`,
  `<article>${receipt}</article>`,
  `<div class="fold"></div><div>${icon('box')} Inventario</div><strong>Quedan 4 unidades</strong><i class="barcode"></i>`,
  `<div>Ganancia <b>$842</b></div>${graph}`,
  `<div>${icon('chat')} WhatsApp</div><strong>Camisa de lino · M</strong><div>$35 ${badge}</div>`,
]
