;(() => {
  const el = (id) => document.getElementById(id)
  const diagram = el('webb-diagram').innerHTML
  const messages = JSON.parse(el('webb-messages').textContent)
  const playButton = el('play')
  const playLabel = playButton.textContent
  const sources = [
    ['sun', 235, 220, 294],
    ['earth', 345, 210, 345],
    ['moon', 440, 202, 390],
  ]
  const tabs = [...document.querySelectorAll('[data-tab]')]
  let step = 0
  let timer = null

  for (const prefix of ['diagram', 'interactive', 'video']) {
    const host = el(`${prefix}-viz`)
    host.innerHTML = diagram
      .replace(/id="([^"]+)"/g, (_, id) => `id="${prefix}-${id}"`)
      .replace(/url\(#([^)]+)\)/g, (_, id) => `url(#${prefix}-${id})`)
      .replace('aria-labelledby="diagram-title diagram-desc"', `aria-labelledby="${prefix}-diagram-title ${prefix}-diagram-desc"`)
    host.querySelector('svg').classList.add('viz')
  }

  function drawRay(panel, [source, y, start, end], visible, shield) {
    const ray = el(`${panel}-ray-${source}`)
    ray.style.opacity = visible ? '1' : '0'
    ray.setAttribute('d', `M${start} ${y}${shield ? `L574 ${end}` : 'L824 331'}`)
  }

  function updateInteractive() {
    const shield = el('show-shield').checked
    el('interactive-shield').style.opacity = shield ? '1' : '0'
    let count = 0
    for (const source of sources) {
      const visible = el(`show-${source[0]}`).checked
      drawRay('interactive', source, visible, shield)
      count += Number(visible)
    }
    el('status').textContent = count
      ? messages.lineCount + count + ' · ' + (shield ? messages.shieldOn : messages.shieldOff)
      : messages.none
  }

  function stop() {
    clearInterval(timer)
    timer = null
    playButton.textContent = playLabel
  }

  function drawStep() {
    const [title, copy] = messages.steps[step]
    el('step-title').textContent = title
    el('step-copy').textContent = copy
    el('video-sources').style.opacity = step >= 1 ? '1' : '.08'
    el('video-shield').style.opacity = step >= 2 ? '1' : '0'
    for (const source of sources) drawRay('video', source, step >= 1, step >= 2)
    document.querySelectorAll('.step-progress i').forEach((dot, index) => dot.classList.toggle('active', index <= step))
    el('next').disabled = step === 3
  }

  function selectTab(selected) {
    stop()
    for (const tab of tabs) {
      tab.setAttribute('aria-selected', String(tab === selected))
      el(tab.getAttribute('aria-controls')).hidden = tab !== selected
    }
  }

  tabs.forEach((tab, index) => {
    tab.onclick = () => selectTab(tab)
    tab.onkeydown = (event) => {
      if (event.key !== 'ArrowRight' && event.key !== 'ArrowLeft') return
      event.preventDefault()
      const offset = event.key === 'ArrowRight' ? 1 : tabs.length - 1
      const next = tabs[(index + offset) % tabs.length]
      next.focus()
      selectTab(next)
    }
  })
  document.querySelectorAll('.controls input').forEach((control) => (control.onchange = updateInteractive))
  const languageButton = el('lang')
  languageButton.onclick = () => location.assign(languageButton.dataset.href + location.hash)
  el('next').onclick = () => {
    stop()
    step = Math.min(3, step + 1)
    drawStep()
  }
  el('reset').onclick = () => {
    stop()
    step = 0
    drawStep()
  }
  playButton.onclick = () => {
    if (timer) {
      stop()
      return
    }
    if (step === 3) step = 0
    drawStep()
    playButton.textContent = messages.pause
    timer = setInterval(() => {
      step++
      drawStep()
      if (step === 3) stop()
    }, 6500)
  }
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) stop()
  })
  updateInteractive()
  drawStep()
})()
