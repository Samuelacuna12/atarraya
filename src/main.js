import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import Lenis from 'lenis'
import { WHATSAPP_DESTINO } from './config.js'
import { prices } from './content.js'
import { animatePage } from './motion.js'

gsap.registerPlugin(ScrollTrigger)
document.documentElement.classList.add('js')
const one = selector => document.querySelector(selector)
const all = selector => Array.from(document.querySelectorAll(selector))
const motion = matchMedia('(prefers-reduced-motion: no-preference)')
let lenis
const media = gsap.matchMedia()

media.add('(prefers-reduced-motion: no-preference)', () => {
  lenis = new Lenis({ duration: .92, anchors: false })
  const tick = time => lenis.raf(time * 1000)
  lenis.on('scroll', ScrollTrigger.update)
  gsap.ticker.add(tick)
  return () => {
    gsap.ticker.remove(tick)
    lenis.destroy()
    lenis = null
  }
})

function go(top, immediate = false) {
  if (lenis) lenis.scrollTo(top, { immediate })
  else window.scrollTo(0, top)
}

const menu = one('.menu')
function menuOpen(open) {
  menu.setAttribute('aria-expanded', String(open))
}
menu.onclick = () => menuOpen(menu.getAttribute('aria-expanded') === 'false')
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && menu.getAttribute('aria-expanded') === 'true') {
    menuOpen(false)
    menu.focus()
  }
})
document.addEventListener('focusin', e => {
  if (!e.target.closest('header')) menuOpen(false)
})
document.addEventListener('click', event => {
  if (!event.target.closest('.menu')) menuOpen(false)
  const link = event.target.closest('a[href^="#"]')
  if (!link || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return
  const target = one(link.hash)
  if (!target) return
  event.preventDefault()
  if (location.hash !== link.hash) history.pushState(null, '', link.hash)
  target.tabIndex = -1
  target.focus({preventScroll:true, focusVisible:false})
  go(target.getBoundingClientRect().top + scrollY)
})

// Conservar la posición de la fila pulsada cuando se cierra una anterior.
const rows = all('.module')
function setOpen(row, open) {
  row.classList.toggle('open', open)
  row.querySelector('button').setAttribute('aria-expanded', String(open))
  row.querySelector('.detail').hidden = !open
}
function activate(row, hover) {
  const old = one('.module.open')
  if (hover && old === row) return
  const before = row.getBoundingClientRect().top
  if (old) setOpen(old, false)
  if (row !== old) {
    setOpen(row, true)
    if (motion.matches) gsap.fromTo(row.querySelector('.detail'), {opacity:0, y:8},
      {opacity:1,y:0,duration:.24,ease:'power2.out',overwrite:true})
  }
  const delta = row.getBoundingClientRect().top - before
  lenis?.resize()
  if (Math.abs(delta)>1) go(scrollY+delta,true)
  ScrollTrigger.refresh()
}
rows.forEach((row,i) => {
  setOpen(row, i===0)
  const button = row.querySelector('button')
  let timeout
  const clear = () => {clearTimeout(timeout); timeout = undefined}
  button.addEventListener('pointermove', e => {
    if (e.pointerType !== 'mouse' || timeout || !(e.movementX || e.movementY)) return
    timeout = setTimeout(() => activate(row,true),150)
  })
  button.onpointerleave = clear
  button.onclick = () => {
    clear()
    activate(row,false)
  }
})

const checks = all('.options input')
const threads = all('.weave path')
const full = one('.all')
const counter = {value:29}
function calculate(instant = false) {
  const count = checks.filter(input => input.checked).length
  const annual = one('.period input:checked').value === '10'
  const total = prices[count] * (annual ? 10 : 1)
  const empty = count === 0
  const unit = annual ? 'al año, más IVA' : 'al mes, más IVA'
  const amount = one('.amount span')
  full.setAttribute('aria-pressed', String(count === 12))
  one('.unit').textContent = empty ? 'Elige tus módulos.' : unit
  one('.bill').classList.toggle('empty', empty)
  one('output').textContent = empty ? 'Elige tus módulos.' : `${count} ${count===1?'módulo':'módulos'}, $${total} ${unit}`
  const animate = motion.matches && !instant
  gsap.to(counter,{value:total,duration:animate && !empty ? .46 : 0,overwrite:true,ease:'power3.out',
    onUpdate:()=>{amount.textContent = empty ? "—" : Math.round(counter.value)}})
  threads.forEach((thread,i) => {
    const selected = checks[i].checked
    if (selected && !thread.classList.contains('active') && animate)
      gsap.fromTo(thread,{clipPath:'inset(0 100% 0 0)'},{clipPath:'inset(0 0% 0 0)',duration:.5,overwrite:true})
    thread.classList.toggle('active',selected)
  })
}
one('.calculator').onchange = () => calculate()
full.onclick = () => {
  checks.forEach(input => {input.checked=true})
  calculate()
}
calculate(true)

const form = one('form')
const fields = [...form.querySelectorAll('input,select')]
const status = form.querySelector('[role=status]')
form.noValidate = true
fields.forEach(field => {
  const error = document.createElement('small')
  error.setAttribute('aria-live','polite')
  error.id = field.name + '-error'
  field.setAttribute('aria-describedby',error.id)
  field.parentElement.after(error)
  field.oninput = () => {
    status.textContent = error.textContent = ''
    field.removeAttribute('aria-invalid')
  }
})
form.onsubmit = e => {
  e.preventDefault()
  let invalid
  for (const field of fields) {
    const value = field.value.trim()
    const error = !value ? 'Completa este campo.' :
      field.type==='tel' && (!/^\+?[\d\s().-]+$/.test(value) || !/^\d{7,15}$/.test(value.replace(/\D/g,'')))
        ? 'Revisa el número de WhatsApp.' : ''
    field.parentElement.nextElementSibling.textContent = error
    field.setAttribute('aria-invalid',String(!!error))
    if (error) invalid ??= field
  }
  if (invalid) return invalid.focus()
  const phone = WHATSAPP_DESTINO.replace(/\D/g,'')
  if (!phone) {
    status.textContent = 'La lista de fundadores abre muy pronto.'
    return
  }
  const [name,business,tel,module] = fields.map(field=>field.value.trim())
  const message = `Quiero ser fundador. Soy ${name}, de ${business}. Mi WhatsApp es ${tel}. Quiero empezar por ${module}.`
  window.open(`https://wa.me/${phone}?text=${encodeURIComponent(message)}`,'_blank','noopener,noreferrer')
}
document.fonts.ready.then(() => {
  animatePage(media,go)
  ScrollTrigger.refresh()
  if (location.hash && scrollY===0) document.getElementById(location.hash.slice(1))?.scrollIntoView()
})
