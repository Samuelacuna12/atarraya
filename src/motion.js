import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'

const get = (selector) => document.querySelector(selector)
const list = gsap.utils.toArray
const normal = '(prefers-reduced-motion: no-preference)'

function entrance() {
  const tl = gsap.timeline({ defaults: { ease: 'power3.out' } })
  tl.from('.brand svg', { yPercent: 16, opacity: 0, duration: 0.88 }, 0)
    .from('.marino', { scale: 0.78, rotation: -9, yPercent: 14, opacity: 0, duration: 1.18 }, 0.04)
    .from('.hero-copy', { y: 24, opacity: 0, duration: 0.72 }, 0.12)
    .from('.orbit', { clipPath: 'inset(-5% 105% -5% -5%)', duration: 0.86 }, 0.18)
    .from(
      '.float > div',
      { opacity: 0, y: 12, duration: 0.56, stagger: { amount: 0.35, ease: 'power1.out' } },
      0.49,
    )
  return tl
}

function water() {
  const hero = get('.hero')
  const fall = gsap.timeline({
    defaults: { ease: 'none' },
    scrollTrigger: {
      trigger: hero,
      start: 'top top',
      end: 'bottom top',
      scrub: true,
      invalidateOnRefresh: true,
    },
  })
  fall
    .to('.brand', { yPercent: 58, duration: 1 }, 0)
    .to('.swimmer', { yPercent: 14, duration: 1 }, 0)
    .to('.floaters, .orbit', { scaleY: 1.12, transformOrigin: '50% 100%', duration: 1 }, 0)
    .to('.wave', { yPercent: -123, scaleX: 1.18, duration: 0.85 }, 0)
    .to('.sea', { opacity: 0, duration: 0.34 }, 0.28)
    .to('.hero-copy', { yPercent: -21, duration: 1 }, 0)
  const drifts = list('[data-drift]').map((el) => {
    const x = gsap.quickTo(el, 'x', { duration: 0.65, ease: 'power3' })
    const y = gsap.quickTo(el, 'y', { duration: 0.65, ease: 'power3' })
    return (dx, dy) => {
      x(dx * el.dataset.drift)
      y(dy * el.dataset.drift)
    }
  })
  const move = (e) => {
    if (e.pointerType === 'mouse')
      drifts.forEach((fn) => fn(e.clientX / innerWidth - 0.5, e.clientY / innerHeight - 0.5))
  }
  const reset = () => drifts.forEach((fn) => fn(0, 0))
  hero.addEventListener('pointermove', move)
  hero.addEventListener('pointerleave', reset)
  return () => {
    hero.removeEventListener('pointermove', move)
    hero.removeEventListener('pointerleave', reset)
  }
}

function illuminate() {
  const title = get('.problem h2')
  const original = title.textContent
  title.replaceChildren()
  original.split(' ').forEach((word) => {
    const span = document.createElement('span')
    span.textContent = word
    title.append(span, ' ')
  })
  gsap
    .timeline({ scrollTrigger: { trigger: title, start: 'top 85%', end: 'bottom 55%', scrub: true } })
    .from(title.children, { opacity: 0.6, duration: 0.34, stagger: 0.1, ease: 'none' })
    .from('.problem p', { opacity: 0.5, y: 12, duration: 0.35 }, '-=.22')
  return () => {
    title.textContent = original
  }
}

// El escenario se fija con sticky. Las siete paradas comparten una sola superficie.
function journey(go) {
  const section = get('#linea')
  section.classList.add('horizontal')
  const object = get('.object .piece')
  const shape = object.querySelector('.surface')
  const styles = getComputedStyle(object)
  const shapes = ['bubble', 'order', 'card', 'receipt', 'parcel', 'card', 'reply'].map((key) =>
    styles.getPropertyValue('--' + key).trim(),
  )
  const faces = list('.object .face')
  const stops = list('.stations button')
  const scenes = list('.scene')
  const tl = gsap.timeline({ paused: true, defaults: { ease: 'none' } })
  let active = -1
  let transition
  function select(index) {
    if (active === index) return
    // El hilo sigue cada píxel. El cambio de contenido termina incluso si se suelta el scroll.
    transition?.kill()
    if (active === -1) tl.time(index)
    else transition = gsap.to(tl, { time: index, duration: 0.48, ease: 'none', overwrite: true })
    active = index
    stops.forEach((button, i) => {
      button.classList.toggle('lit', i <= index)
      if (i === index) button.setAttribute('aria-current', 'step')
      else button.removeAttribute('aria-current')
    })
  }
  const depth = [list('.layer-0 span'), list('.layer-1 span')]
  depth.forEach((layer) => gsap.set(layer.slice(1), { opacity: 0 }))
  gsap.set(faces.slice(1), { opacity: 0 })
  gsap.set(shape, { clipPath: shapes[0] })
  for (let i = 1; i < 7; i++) {
    const at = i - 0.83
    depth.forEach((layer, d) => {
      const shift = d === 0 ? 65 : -32
      tl.to(layer[i - 1], { opacity: 0, x: -shift, duration: 0.31 }, at).fromTo(
        layer[i],
        { opacity: 0, x: shift },
        { opacity: 1, x: 0, duration: 0.38, immediateRender: false },
        at + 0.28,
      )
    })
    tl.to('.track', { xPercent: -100 * i, duration: 0.66, ease: 'power2.inOut' }, at)
      .to(scenes[i - 1], { opacity: 0, duration: 0.22 }, at)
      .from(scenes[i], { opacity: 0, duration: 0.22 }, at + 0.44)
      .to(faces[i - 1], { opacity: 0, y: -10, duration: 0.21 }, at)
      .to(shape, { clipPath: shapes[i], ease: 'power1.inOut', duration: 0.5 }, at + 0.08)
      .to(object, { rotation: i % 2 ? 5 : -5, scale: 0.89, duration: 0.33, ease: 'power1.inOut' }, at)
      .to(object, { rotation: 0, scale: 1, duration: 0.33, ease: 'power1.out' }, at + 0.33)
      .fromTo(
        faces[i],
        { opacity: 0, y: 10 },
        { opacity: 1, y: 0, duration: 0.24, immediateRender: false },
        at + 0.42,
      )
  }
  tl.to({}, { duration: 0.17 })
  const progress = gsap.timeline({
    defaults: { ease: 'none' },
    scrollTrigger: {
      trigger: section,
      start: 'top top',
      end: 'bottom bottom',
      scrub: true,
      onUpdate: (self) => select(Math.round(self.progress * 6)),
    },
  })
  progress
    .from('.path div', { scaleX: 0, duration: 1 }, 0)
    .fromTo('.layer-0', { y: 28 }, { y: -32, duration: 1 }, 0)
    .fromTo('.layer-1', { y: -38 }, { y: 30, duration: 1 }, 0)
    .fromTo('.wake', { xPercent: 3 }, { xPercent: -4, duration: 1 }, 0)
  select(Math.round(progress.scrollTrigger.progress * 6))
  stops.forEach((button, i) => {
    button.onclick = () => {
      const { start, end } = progress.scrollTrigger
      go(start + ((end - start) * i) / 6)
    }
  })
  return () => {
    transition?.kill()
    section.classList.remove('horizontal')
    stops.forEach((b) => {
      b.onclick = null
    })
  }
}

function stack() {
  const cards = list('.step')
  const group = get('.steps')
  // Medir desde el grupo evita depender de la posición sticky durante un refresh.
  const bottom = (i) => {
    const style = getComputedStyle(cards[i])
    const gap = parseFloat(getComputedStyle(group).rowGap)
    const offset = cards.slice(0, i).reduce((sum, card) => sum + card.offsetHeight + gap, 0)
    return offset - parseFloat(style.top) + gap + parseFloat(style.paddingBottom)
  }
  cards.slice(0, -1).forEach((card, i) => {
    gsap.to(card.querySelector('div'), {
      opacity: 0,
      y: -24,
      ease: 'none',
      scrollTrigger: {
        trigger: group,
        start: () => `top+=${bottom(i) - 24} top`,
        end: () => `top+=${bottom(i) + 20} top`,
        scrub: true,
      },
    })
  })
}

function systemMap() {
  const map = get('.network')
  gsap
    .timeline({
      defaults: { ease: 'power2.out' },
      scrollTrigger: { trigger: map, start: 'top 84%', once: true },
    })
    .from('.core', { scale: 0.88, opacity: 0, duration: 0.52 })
    .from('.spool', { rotation: -24, opacity: 0, duration: 1.1 }, 0)
    .from('.routes', { clipPath: 'inset(0% 50%)', duration: 0.8 }, 0.12)
    .from('.bank button', { y: 8, opacity: 0, duration: 0.4, stagger: 0.03 }, 0.22)
}

// Los documentos convergen, llega el aviso, se traza la ganancia y abre otra sede.
function outcomes() {
  const scene = (target) =>
    gsap.timeline({
      defaults: { duration: 0.48, ease: 'power3.out' },
      scrollTrigger: { trigger: target, start: 'top 92%', once: true },
    })
  const reveal = { clipPath: 'inset(-10% 110% -10% -10%)', ease: 'power1.inOut' }
  const appear = { opacity: 0, scale: 0.76, ease: 'back.out(1.35)' }
  const notice = { opacity: 0, x: 16, y: 8 }
  scene('.bundle')
    .from('.bundle > div', { opacity: 0, x: -26, stagger: 0.08 })
    .from('.merge', reveal, 0.2)
    .from('.single', appear, 0.53)
  scene('.calendar')
    .from('.calendar', { opacity: 0, y: 18 })
    .from('.calendar i:nth-child(5)', appear, 0.18)
    .from('.calendar + .notice', notice, 0.38)
  scene('.trend')
    .from('.trend', { opacity: 0, y: 18 })
    .from('.trend svg', { ...reveal, duration: 0.65 }, 0.14)
    .from('.trend + .notice', notice, 0.55)
  scene('.store')
    .from('.store:first-child', appear)
    .from('.branch', reveal, 0.18)
    .from('.store:last-child', appear, 0.54)
}

let chatPlayed = false
function demonstration() {
  gsap.from('.demo .screen', {
    rotationX: 34,
    rotationY: -19,
    scale: 0.69,
    y: 70,
    ease: 'none',
    scrollTrigger: { trigger: '.demo', start: 'top 88%', end: 'center 57%', scrub: true },
  })
  gsap.from('.workspace .metric', {
    y: (i) => [32, 44, 56][i],
    rotation: 6,
    opacity: 0,
    scrollTrigger: { trigger: '.demo', start: 'top 62%', end: 'center 58%', scrub: true },
  })
  if (chatPlayed) return
  const messages = list('.demo .dialogue p')
  const original = messages.map((node) => node.textContent)
  const tl = gsap.timeline({
    scrollTrigger: { trigger: '.demo .screen', start: 'top 76%', once: true },
    onStart: () => {
      chatPlayed = true
    },
    onComplete: () =>
      messages.forEach((node, i) => {
        node.textContent = original[i]
      }),
  })
  // El texto accesible se conserva completo durante la escritura.
  messages.forEach((node, i) => {
    const text = document.createElement('span')
    text.className = 'sr'
    text.textContent = original[i]
    const chars = Array.from(original[i], (letter) => {
      const span = document.createElement('span')
      span.setAttribute('aria-hidden', 'true')
      span.textContent = letter
      return span
    })
    node.replaceChildren(text, ...chars)
    tl.from(node, { opacity: 0, duration: 0.13 }).from(
      chars,
      { opacity: 0, duration: 0.045, stagger: 0.015, ease: 'none' },
      '<.04',
    )
  })
  return () =>
    messages.forEach((node, i) => {
      node.textContent = original[i]
    })
}

export function animatePage(media, go) {
  media.add(normal, () => {
    if (scrollY < 10) entrance()
    const dispose = [water(), illuminate()]
    return () => dispose.forEach((fn) => fn())
  })
  media.add(normal + ' and (min-width: 901px) and (min-height: 640px)', () => journey(go))
  media.add(normal + ' and ((max-width: 900px) or (max-height: 639px))', () => {
    list('.scene .piece').forEach((piece) =>
      gsap.from(piece, {
        rotation: -5,
        scale: 0.88,
        opacity: 0.3,
        ease: 'none',
        scrollTrigger: { trigger: piece, start: 'top 96%', end: 'center 72%', scrub: true },
      }),
    )
  })
  media.add(normal + ' and (min-width: 901px) and (min-height: 680px)', stack)
  media.add(normal + ' and (max-width: 900px) and (min-height: 620px)', stack)
  media.add(normal, () => {
    const lines = list('.rail').map((section) => {
      const strand = document.createElement('div')
      strand.className = 'strand'
      section.prepend(strand)
      gsap.from(strand, {
        scaleY: 0,
        ease: 'none',
        scrollTrigger: {
          trigger: section,
          start: 'top 81%',
          end: 'bottom 81%',
          scrub: true,
        },
      })
      return strand
    })
    const clean = demonstration()
    systemMap()
    outcomes()
    gsap.from('.net path', {
      opacity: 0,
      x: (i) => (i % 2 ? 125 : -125),
      y: (i) => (i % 2 ? -80 : 80),
      stagger: { amount: 0.52, from: 'center' },
      duration: 1,
      ease: 'power1.out',
      scrollTrigger: { trigger: '.about', start: 'top 89%', end: 'center 50%', scrub: true },
    })
    gsap.from('.signup img', {
      scale: 0.88,
      rotation: -8,
      y: 50,
      ease: 'none',
      scrollTrigger: { trigger: '.signup', start: 'top 75%', end: 'bottom bottom', scrub: true },
    })
    return () => {
      clean()
      lines.forEach((line) => line.remove())
    }
  })
}
