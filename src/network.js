export function connectSystem() {
  const ribbon = document.querySelector('.ribbon')
  const pause = ribbon.querySelector('button')
  pause.onclick = () => {
    const paused = ribbon.classList.toggle('paused')
    pause.setAttribute('aria-pressed', String(paused))
  }

  const map = document.querySelector('.network')
  const nodes = [...map.querySelectorAll('[data-node]')]
  const paths = [...map.querySelectorAll('path[data-route]')]
  const hub = map.querySelector('.core')
  const connections = document.createElement('span')
  hub.querySelector('div').append(connections)
  function activate(node) {
    const links = node.dataset.to.split(' ')
    const labels = []
    for (const button of nodes) {
      const id = button.dataset.node
      const linked = links.includes(id)
      if (linked) labels.push(button.textContent.trim())
      button.setAttribute('aria-pressed', String(button === node))
      button.classList.toggle('linked', linked)
      paths[id].classList.toggle('on', linked || button === node)
    }
    hub.querySelector('strong').textContent = node.textContent.trim()
    hub.querySelector('p').textContent = node.dataset.phrase
    connections.textContent = labels.join(' · ')
  }
  nodes.forEach((node) => {
    node.onfocus = node.onclick = () => activate(node)
    node.onpointerenter = (event) => {
      if (event.pointerType === 'mouse') activate(node)
    }
  })
  activate(map.querySelector('[aria-pressed=true]'))

  // Medir siempre en el plano del SVG, sin depender de la altura de los textos.
  const routes = map.querySelector('.routes')
  function draw() {
    const rect = routes.getBoundingClientRect()
    if (!rect.width) return
    const mid = rect.width / 2
    const top = rect.height / 2
    nodes.forEach((node) => {
      const box = node.getBoundingClientRect()
      const left = box.left < rect.left + mid
      const x = (left ? box.right : box.left) - rect.left
      const y = node.offsetTop + box.height / 2
      const distance = mid - x
      paths[node.dataset.node].setAttribute(
        'd',
        `M${x} ${y} C${x + distance * 0.49} ${y} ${mid - distance * 0.56} ${top} ${mid} ${top}`,
      )
    })
  }
  const observer = new ResizeObserver(draw)
  observer.observe(map)
  nodes.forEach((node) => observer.observe(node))
  document.fonts.ready.then(draw)
}
