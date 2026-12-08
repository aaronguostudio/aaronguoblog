/* Portfolio navigation, footer and theme for the standalone public HTML pages.
   Load synchronously as the first element of <body>:
     <script src="/standalone/folio.js" data-en="/page.html" data-zh="/page-zh.html"></script>
   data-en / data-zh: where the EN / 中 choices lead from this page.
   data-footer="colophon": leave out the contact block (pages with their own contact section).
   The chrome language is ?lang=en|zh when present, otherwise the document language.
   Theme uses the same storage key and html class as the Nuxt color-mode module. */
;(() => {
  const script = document.currentScript
  const root = document.documentElement
  const THEME_KEY = 'nuxt-color-mode'

  function storedTheme() {
    try {
      return localStorage.getItem(THEME_KEY)
    } catch {
      return null
    }
  }
  function applyTheme(preference) {
    const dark =
      preference === 'system'
        ? matchMedia('(prefers-color-scheme: dark)').matches
        : preference !== 'light'
    root.classList.toggle('dark', dark)
    root.classList.toggle('light', !dark)
  }
  applyTheme(storedTheme() || 'dark')

  const TEXT = {
    en: {
      nav: ['Build', 'Writing', 'Notes', 'Signal', 'Videos', 'Learn', 'About'],
      site: 'Site',
      menu: 'Menu',
      settings: 'Display settings',
      theme: 'Toggle dark mode',
      sound: 'Video sound',
      contact: 'Product conversations & collaborations',
      contactText: (email, linkedin) =>
        `Have a product idea or a project in mind? ${email} or find me on ${linkedin}.`,
      email: 'Email me',
      siteLinks: 'More site links',
      foot: ['Notes', 'Videos', 'Signal', 'Learn', 'Subscribe'],
    },
    zh: {
      nav: ['Build', '写作', '手记', '信号', '视频', '学习', '关于'],
      site: '站点',
      menu: '菜单',
      settings: '显示设置',
      theme: '切换深浅模式',
      sound: '视频原声',
      contact: '产品交流与合作',
      contactText: (email, linkedin) =>
        `有想聊的产品或想一起做的项目，可以${email}，也可以在 ${linkedin} 找到我。`,
      email: '给我写信',
      siteLinks: '站点链接',
      foot: ['手记', '视频', '信号', '学习', '订阅'],
    },
  }
  const NAV_PATHS = ['/build', '/blogs', '/notes', '/signal', '/videos', '/learn', '/about']
  const FOOT_PATHS = ['/notes', '/videos', '/signal', '/learn', '/subscribe']
  const icon = (name, d) =>
    `<svg class="folio-${name}" viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`
  const SUN = icon(
    'sun',
    'M12 3v2.25m6.364.386-1.591 1.591M21 12h-2.25m-.386 6.364-1.591-1.591M12 18.75V21m-4.773-4.227-1.591 1.591M5.25 12H3m4.227-4.773L5.636 5.636M15.75 12a3.75 3.75 0 1 1-7.5 0 3.75 3.75 0 0 1 7.5 0Z',
  )
  const MOON = icon(
    'moon',
    'M21.752 15.002A9.72 9.72 0 0 1 18 15.75c-5.385 0-9.75-4.365-9.75-9.75 0-1.33.266-2.597.748-3.752A9.753 9.753 0 0 0 3 11.25C3 16.635 7.365 21 12.75 21a9.753 9.753 0 0 0 9.002-5.998Z',
  )
  const BARS = icon('bars', 'M3.75 6.75h16.5M3.75 12h16.5m-16.5 5.25h16.5')

  const soundKey = 'aaron-video-sound'
  let sound = false
  try {
    sound = localStorage.getItem(soundKey) === 'true'
  } catch {
    /* storage is optional */
  }
  const speaker = (enabled) =>
    icon(
      'speaker',
      enabled
        ? 'M3 9h4l5-4v14l-5-4H3z M15 8a6 6 0 0 1 0 8 M18 5a10 10 0 0 1 0 14'
        : 'M3 9h4l5-4v14l-5-4H3z M16 10l4 4m0-4-4 4',
    )

  const header = document.createElement('header')
  header.className = 'folio-header'
  const footer = document.createElement('footer')
  footer.className = 'folio-footer'
  script.before(header)

  let current
  function render(locale) {
    current = locale
    const zh = locale === 'zh'
    const t = TEXT[zh ? 'zh' : 'en']
    const local = (path) => (zh ? '/zh' + (path === '/' ? '' : path) : path)
    const links = (paths, names) =>
      paths.map((path, i) => `<a href="${local(path)}">${names[i]}</a>`)
    const language = (code, label, name) =>
      `<a href="${script.dataset[code]}" hreflang="${code}" lang="${code}" aria-label="${name}"${
        zh === (code === 'zh') ? ' aria-current="true"' : ''
      }>${label}</a>`
    const open = header.querySelector('.folio-open') ? ' folio-open' : ''
    header.innerHTML = `<div class="folio-bar${open}">
      <a class="folio-brand" href="${local('/')}"><img src="/android-chrome-192x192.png" alt="" />Aaron Guo</a>
      <button type="button" class="folio-sound" aria-label="${t.sound}" aria-pressed="${sound}">${speaker(sound)}</button>
      <button type="button" class="folio-menu" aria-controls="folio-site-nav" aria-expanded="${Boolean(open)}" aria-label="${t.menu}">${BARS}</button>
      <nav id="folio-site-nav" class="folio-links" aria-label="${t.site}">${links(NAV_PATHS, t.nav).join('')}</nav>
      <div class="folio-prefs" role="group" aria-label="${t.settings}">
        ${language('en', 'EN', 'Switch to English')}${language('zh', '中', 'Switch to Chinese')}
        <button type="button" class="folio-theme" aria-label="${t.theme}">${SUN}${MOON}</button>
      </div>
    </div>`
    const contact =
      script.dataset.footer === 'colophon'
        ? ''
        : `<h2>${t.contact}</h2><p>${t.contactText(
            `<a href="mailto:aaronguostudio@gmail.com">${t.email}</a>`,
            '<a href="https://www.linkedin.com/in/aaron-guo">LinkedIn</a>',
          )}</p>`
    const [notes, videos, signal, learn, subscribe] = links(FOOT_PATHS, t.foot)
    footer.innerHTML = `${contact}<div class="folio-colophon"><span>© Aaron Guo</span>
      <nav aria-label="${t.siteLinks}">${notes}${videos}${signal}${learn}<a href="https://skills.aaronguo.com">Skills</a>${subscribe}<a href="${zh ? '/zh/rss.xml' : '/rss.xml'}">RSS</a></nav></div>`
    // In-page links to a localized Nuxt route follow the chrome language.
    document.querySelectorAll('[data-folio-path]').forEach((a) => {
      a.href = local(a.dataset.folioPath)
    })
  }

  header.addEventListener('click', (event) => {
    const bar = header.firstElementChild
    const soundButton = event.target.closest('.folio-sound')
    if (soundButton) {
      sound = !sound
      try {
        localStorage.setItem(soundKey, String(sound))
      } catch {
        /* keep this page's setting */
      }
      soundButton.setAttribute('aria-pressed', String(sound))
      soundButton.innerHTML = speaker(sound)
    }
    const menu = event.target.closest('.folio-menu')
    if (menu) menu.setAttribute('aria-expanded', String(bar.classList.toggle('folio-open')))
    if (event.target.closest('.folio-theme')) {
      const next = root.classList.contains('dark') ? 'light' : 'dark'
      try {
        localStorage.setItem(THEME_KEY, next)
      } catch {
        /* private mode: the choice lasts for this page only */
      }
      applyTheme(next)
    }
  })
  addEventListener('storage', (event) => {
    if (event.key === soundKey) {
      sound = event.newValue === 'true'
      const button = header.querySelector('.folio-sound')
      if (button) {
        button.setAttribute('aria-pressed', String(sound))
        button.innerHTML = speaker(sound)
      }
    }
    if (event.key === THEME_KEY) applyTheme(event.newValue || 'dark')
  })

  const query = new URLSearchParams(location.search).get('lang')
  const initial = query === 'en' || query === 'zh' ? query : /^zh/i.test(root.lang) ? 'zh' : 'en'
  render(initial)
  document.addEventListener('DOMContentLoaded', () => {
    document.body.append(footer)
    render(current)
  })
  function localizeDocument(template) {
    if (current !== 'zh') return
    const main = document.querySelector('main.folio-page')
    main.replaceChildren(template.content.cloneNode(true))
    main.lang = root.lang = 'zh'
    document.title = template.dataset.title
  }
  window.folioChrome = { setLocale: render, localizeDocument }
})()
