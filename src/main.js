import { connectSystem } from './network.js'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import Lenis from 'lenis'
import { prices, modules } from './content.js'
import { animatePage } from './motion.js'

gsap.registerPlugin(ScrollTrigger)
document.documentElement.classList.add('js')
const one = (selector) => document.querySelector(selector)
const all = (selector) => Array.from(document.querySelectorAll(selector))
const motion = matchMedia('(prefers-reduced-motion: no-preference)')
let lenis
const media = gsap.matchMedia()

media.add('(prefers-reduced-motion: no-preference)', () => {
  lenis = new Lenis({ duration: 0.92, anchors: false })
  const tick = (time) => lenis.raf(time * 1000)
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

const header = one('header')
let lastY = 0
window.addEventListener(
  'scroll',
  () => {
    if (document.querySelector('dialog[open]')) return
    const y = Math.max(0, scrollY)
    header.classList.toggle('glass', y > 36)
    if (Math.abs(y - lastY) < 6 && y > 36) return
    header.classList.toggle('away', y > 85 && y > lastY && menu.getAttribute('aria-expanded') !== 'true')
    lastY = y
  },
  { passive: true },
)
header.addEventListener('focusin', () => header.classList.remove('away'))

const menu = one('.menu')
function menuOpen(open) {
  menu.setAttribute('aria-expanded', String(open))
}
menu.onclick = () => menuOpen(menu.getAttribute('aria-expanded') === 'false')
document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && menu.getAttribute('aria-expanded') === 'true') {
    menuOpen(false)
    menu.focus()
  }
})
document.addEventListener('focusin', (e) => {
  if (!e.target.closest('header')) menuOpen(false)
})
document.addEventListener('click', (event) => {
  if (!event.target.closest('.menu')) menuOpen(false)
  const link = event.target.closest('a[href^="#"]')
  if (!link || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return
  const target = one(link.hash)
  if (!target) return
  event.preventDefault()
  if (location.hash !== link.hash) history.pushState(null, '', link.hash)
  if (link.hash === '#registro') {
    const selected = checks.filter((box) => box.checked).map((box) => modules[box.value][0])
    const summary = one('#selection')
    const fromPrice = link.classList.contains('start') && selected.length
    summary.hidden = !fromPrice
    summary.textContent = fromPrice ? selected.join(' · ') : ''
    if (fromPrice) one('#registration select').value = selected[0]
    ScrollTrigger.refresh()
    lenis?.resize()
  }
  target.tabIndex = -1
  target.focus({ preventScroll: true, focusVisible: false })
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
  if (hover && (old === row || !row.getClientRects().length)) return
  const before = row.getBoundingClientRect().top
  if (old) setOpen(old, false)
  if (row !== old) {
    setOpen(row, true)
    preview(row)
    if (motion.matches)
      gsap.fromTo(
        row.querySelector('.detail'),
        { opacity: 0, y: 8 },
        { opacity: 1, y: 0, duration: 0.24, ease: 'power2.out', overwrite: true },
      )
  }
  const delta = row.getBoundingClientRect().top - before
  lenis?.resize()
  if (Math.abs(delta) > 1) go(scrollY + delta, true)
  ScrollTrigger.refresh()
}
rows.forEach((row, i) => {
  setOpen(row, i === 0)
  const button = row.querySelector('button')
  let timeout
  const clear = () => {
    clearTimeout(timeout)
    timeout = undefined
  }
  button.addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse' || timeout || !(e.movementX || e.movementY)) return
    timeout = setTimeout(() => activate(row, true), 150)
  })
  button.onpointerleave = clear
  button.onclick = () => {
    clear()
    activate(row, false)
  }
})

function preview(row) {
  if (!motion.matches) return
  gsap.fromTo(
    row.querySelector('.mini'),
    { scale: 0.93, rotation: 3 },
    { scale: 1, rotation: 0, duration: 0.36, overwrite: true, ease: 'power3.out' },
  )
}
const tabs = all('.groups button')
function chooseGroup(index) {
  tabs.forEach((tab, i) => {
    const panel = document.getElementById(tab.getAttribute('aria-controls'))
    panel.hidden = index !== i
    tab.setAttribute('aria-pressed', String(index === i))
    panel.querySelectorAll('.module').forEach((row, k) => setOpen(row, index === i && k === 0))
    if (index === i) preview(panel)
  })
  lenis?.resize()
  ScrollTrigger.refresh()
}
tabs.forEach((tab, i) => (tab.onclick = () => chooseGroup(i)))
chooseGroup(0)
const checks = all('.options input')
const threads = all('.weave path')
const full = one('.all')
const counter = { value: 29 }
function calculate(instant = false) {
  const count = checks.filter((input) => input.checked).length
  const annual = one('.period input:checked').value === '10'
  const total = prices[count] * (annual ? 10 : 1)
  const empty = count === 0
  const unit = annual ? 'al año, más IVA. IA aparte' : 'al mes, más IVA. IA aparte'
  const amount = one('.amount span')
  full.setAttribute('aria-pressed', String(count === 12))
  one('.unit').textContent = empty ? 'Elige tus módulos.' : unit
  one('.bill').classList.toggle('empty', empty)
  one('output').textContent = empty
    ? 'Elige tus módulos.'
    : `${count} ${count === 1 ? 'módulo' : 'módulos'}, $${total} ${unit}`
  const animate = motion.matches && !instant
  gsap.to(counter, {
    value: total,
    duration: animate && !empty ? 0.46 : 0,
    overwrite: true,
    ease: 'power3.out',
    onUpdate: () => {
      amount.textContent = empty ? '—' : Math.round(counter.value)
    },
  })
  threads.forEach((thread, i) => {
    const selected = checks[i].checked
    if (selected && !thread.classList.contains('active') && animate)
      gsap.fromTo(
        thread,
        { clipPath: 'inset(0 100% 0 0)' },
        { clipPath: 'inset(0 0% 0 0)', duration: 0.5, overwrite: true },
      )
    thread.classList.toggle('active', selected)
  })
}
one('.calculator').onchange = () => calculate()
full.onclick = () => {
  checks.forEach((input) => {
    input.checked = true
  })
  calculate()
}
calculate(true)

const form = one('#registration')
const fields = [...form.querySelectorAll('input,select')]
const status = form.querySelector('[role=status]')
form.noValidate = true
fields.forEach((field) => {
  const error = document.createElement('small')
  error.setAttribute('aria-live', 'polite')
  error.id = field.name + '-error'
  field.setAttribute('aria-describedby', error.id)
  field.parentElement.after(error)
  field.oninput = () => {
    status.textContent = error.textContent = ''
    field.removeAttribute('aria-invalid')
  }
})
form.onsubmit = (e) => {
  e.preventDefault()
  let invalid
  for (const field of fields) {
    const value = field.value.trim()
    const error = !value
      ? 'Completa este campo.'
      : field.type === 'tel' &&
          (!/^\+?[\d\s().-]+$/.test(value) || !/^\d{7,15}$/.test(value.replace(/\D/g, '')))
        ? 'Revisa el número de WhatsApp.'
        : ''
    field.parentElement.nextElementSibling.textContent = error
    field.setAttribute('aria-invalid', String(!!error))
    if (error) invalid ??= field
  }
  if (invalid) return invalid.focus()
  openAccess(form.querySelector('button'))
}

const dialog = one('#access')
const login = one('#login-form')
const error = one('#login-error')
const user = one('#user')
const pass = one('#pass')
const switcher = one('.switcher select')
const links = all('.app .sidebar button')
let returnTo
let position

function openAccess(trigger) {
  returnTo = trigger
  position = scrollY
  lenis?.stop()
  one('.login').hidden = false
  one('.app').hidden = true
  dialog.classList.remove('fullscreen')
  dialog.setAttribute('aria-labelledby', 'login-title')
  dialog.setAttribute('aria-describedby', 'login-info')
  login.reset()
  resetError()
  dialog.showModal()
  user.focus()
  dialog.scrollTop = 0
}
one('.login-link').onclick = (e) => openAccess(e.currentTarget)
one('.dismiss').onclick = one('.logout').onclick = () => dialog.close()
dialog.onclick = (event) => {
  if (event.target !== dialog || dialog.classList.contains('fullscreen')) return
  const r = dialog.getBoundingClientRect()
  if (
    event.clientX < r.left ||
    event.clientX > r.right ||
    event.clientY < r.top ||
    event.clientY > r.bottom
  )
    dialog.close()
}
dialog.onclose = () => {
  login.reset()
  lenis?.start()
  go(position, true)
  if (returnTo.closest('#nav') && phoneMenu.matches) menuOpen(true)
  returnTo.focus({ preventScroll: true })
}
dialog.addEventListener('keydown', (e) => {
  if (e.key !== 'Tab') return
  const controls = [...dialog.querySelectorAll('button,input,select,[tabindex="0"]')].filter(
    (el) => el.getClientRects().length,
  )
  if (e.shiftKey && document.activeElement === controls[0]) {
    e.preventDefault()
    controls.at(-1).focus()
  } else if (!e.shiftKey && document.activeElement === controls.at(-1)) {
    e.preventDefault()
    controls[0].focus()
  }
})
function resetError() {
  error.textContent = ''
  user.removeAttribute('aria-invalid')
  pass.removeAttribute('aria-invalid')
}
login.oninput = resetError
one('.fill').onclick = () => {
  user.value = pass.value = 'Admin'
  resetError()
  login.querySelector('button').focus()
}
function showModule(id) {
  const overview = id === 'summary'
  one('.app-content').scrollTop = 0
  one('.app .overview').hidden = !overview
  one('.dash').hidden = overview
  one('.app-content > .metrics').hidden = overview
  switcher.value = overview ? 'summary' : modules[id][0]
  links.forEach((btn) => btn.setAttribute('aria-pressed', String(btn.dataset.id === String(id))))
  if (overview) return
  const [name, description] = modules[id]
  one('.active-module h2').textContent = name
  one('.active-module p').textContent = description
  one('.sample').replaceChildren(one('.module[data-id="' + id + '"] .mini').cloneNode(true))
  one('.sample .mini').removeAttribute('style')
  preview(one('.sample'))
}
links.forEach((btn) => (btn.onclick = () => showModule(btn.dataset.id)))
switcher.onchange = () =>
  showModule(
    switcher.value === 'summary' ? 'summary' : modules.findIndex(([name]) => name === switcher.value),
  )

// Este acceso de demostración no protege nada. Nunca debe usarse con datos reales.
login.onsubmit = (e) => {
  e.preventDefault()
  if (user.value !== 'Admin' || pass.value !== 'Admin') {
    error.textContent = 'Usuario o clave incorrectos. En esta versión, los dos son Admin.'
    user.setAttribute('aria-invalid', 'true')
    pass.setAttribute('aria-invalid', 'true')
    user.focus()
    return
  }
  dialog.classList.add('fullscreen')
  dialog.setAttribute('aria-labelledby', 'trial-title')
  dialog.removeAttribute('aria-describedby')
  one('.login').hidden = true
  one('.app').hidden = false
  showModule('summary')
  one('.logout').focus()
  one('.app .sidebar [aria-pressed=true]').scrollIntoView({ block: 'nearest' })
  if (motion.matches)
    gsap.fromTo(
      '.app-body',
      { clipPath: 'inset(0 100% 0 0)' },
      {
        clipPath: 'inset(0 0% 0 0)',
        duration: 0.48,
        ease: 'power3.out',
        clearProps: 'clipPath',
        overwrite: true,
      },
    )
}
connectSystem()
document.fonts.ready.then(() => {
  animatePage(media, go)
  ScrollTrigger.refresh()
  if (location.hash) document.getElementById(location.hash.slice(1))?.scrollIntoView()
})

const phoneMenu = matchMedia('(max-width:640px)')
function placeLogin() {
  const btn = one('.login-link')
  if (phoneMenu.matches) one('#nav').append(btn)
  else one('.trial').before(btn)
}
phoneMenu.addEventListener('change', placeLogin)
placeLogin()
