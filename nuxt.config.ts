import { fileURLToPath } from 'node:url'
import { seoData } from './data'
import legacyArticleUrls from './data/legacy-article-urls.json'
import rehypeFolioProse from './utils/markdown/folio-prose'

const standaloneTranslations = [
  ['/riemann/zeros.html', '/riemann/zeros-zh.html'],
  ['/aaron-studio-youtube.html', '/aaron-studio-youtube-zh.html'],
  [
    '/learning/karpathy-understanding-ai-output/understanding-lab.html',
    '/learning/karpathy-understanding-ai-output/understanding-lab-zh.html',
  ],
  [
    '/learning/karpathy-understanding-ai-output/webb-output-lab-en.html',
    '/learning/karpathy-understanding-ai-output/webb-output-lab.html',
  ],
].flatMap(([en, zh]) => {
  const english = new URL(en, seoData.mySite).href
  const chinese = new URL(zh, seoData.mySite).href
  const alternatives = [
    { hreflang: 'en-US', href: english },
    { hreflang: 'zh-CN', href: chinese },
    { hreflang: 'x-default', href: english },
  ]
  return [
    { loc: english, _sitemap: 'en-US', alternatives },
    { loc: chinese, _sitemap: 'zh-CN', alternatives },
  ]
})

// https://nuxt.com/docs/api/configuration/nuxt-config
export default defineNuxtConfig({
  compatibilityDate: '2024-09-30',

  runtimeConfig: {
    beehiivApiKey: process.env.BEEHIIV_API_KEY,
    beehiivPublicationId: process.env.BEEHIIV_PUBLICATION_ID,
    tursoUrl: process.env.TURSO_URL,
    tursoAuthToken: process.env.TURSO_AUTH_TOKEN,
    xaiApiKey: process.env.XAI_API_KEY,
    xaiAgentId: process.env.XAI_AGENT_ID || 'agent_sw0d6SOTpSv8rLCx',
    voiceAgentAllowedOrigins: process.env.VOICE_AGENT_ALLOWED_ORIGINS,
  },

  css: ['~/assets/css/custom.css'],

  modules: [
    'nuxt-icon',
    '@nuxt/image',
    // Only include fonts module in development to avoid network errors during build
    ...(process.env.NODE_ENV === 'production' ? [] : ['@nuxt/fonts']),
    '@nuxt/eslint',
    '@vueuse/nuxt',
    '@nuxtjs/robots',
    '@nuxtjs/sitemap',
    'nuxt-og-image',
    '@nuxt/content',
    '@nuxtjs/color-mode',
    '@nuxtjs/tailwindcss',
    '@formkit/auto-animate',
    '@stefanobartoletti/nuxt-social-share',
    '@nuxtjs/i18n',
  ],

  app: {
    head: {
      charset: 'utf-8',
      viewport: 'width=device-width,initial-scale=1',
      title: seoData.title,
      titleTemplate: `%s | Aaron Guo`,
      link: [
        { rel: 'describedby', type: 'text/plain', href: '/llms.txt' },
        // Newsreader italic sets the name signature (--folio-serif); nothing else loads a web font.
        { rel: 'preconnect', href: 'https://fonts.googleapis.com' },
        { rel: 'preconnect', href: 'https://fonts.gstatic.com', crossorigin: '' },
        {
          rel: 'stylesheet',
          href: 'https://fonts.googleapis.com/css2?family=Newsreader:ital,opsz,wght@1,6..72,400..600&display=swap',
        },
      ],
      script: [
        { type: 'module', src: '/portfolio-tools.js' },
        {
          src: 'https://app.rybbit.io/api/script.js',
          'data-site-id': '82289e0e12a1',
          defer: true,
        },
      ],
    },
    pageTransition: false,
    layoutTransition: false,
  },

  sitemap: {
    urls: standaloneTranslations,
    exclude: [
      '/rss.xml',
      '/zh/rss.xml',
      '/llms.txt',
      '/content-index/**',
      '/start',
      '/zh/start',
      '/drum',
      '/zh/drum',
    ],
    // Disable external sources during build to avoid network errors
    sources: process.env.NODE_ENV === 'production' ? [] : [seoData.mySite],
  },

  site: {
    url: seoData.mySite,
    name: 'Aaron Guo',
  },

  typescript: {
    strict: true,
  },

  nitro: {
    serverAssets: [
      {
        baseName: 'signal-editions',
        dir: fileURLToPath(new URL('./data/signal/editions', import.meta.url)),
      },
    ],
    prerender: {
      crawlLinks: true,
      // Overlap route I/O with one other page on Standard build machines.
      concurrency: 2,
      routes: ['/rss.xml', '/zh/rss.xml', '/content-index/en.json', '/content-index/zh.json'],
      // Vercel serves image preload URLs at request time.
      ignore: ['/__og-image__', '/_vercel/image'],
    },
  },

  routeRules: {
    // Older links exposed the article's content collection (en/zh) after /blogs/.
    ...Object.fromEntries(
      Object.entries(legacyArticleUrls).map(([path, to]) => [
        path,
        { redirect: { to, statusCode: 301 }, prerender: false },
      ]),
    ),
    '/drum': { redirect: { to: '/videos', statusCode: 301 }, prerender: false },
    '/zh/drum': { redirect: { to: '/zh/videos', statusCode: 301 }, prerender: false },
    '/start': { redirect: { to: '/about', statusCode: 301 }, prerender: false },
    '/zh/start': { redirect: { to: '/zh/about', statusCode: 301 }, prerender: false },
    '/': { prerender: true },
    '/zh': { prerender: true },
    '/signal': { prerender: true },
    '/zh/signal': { prerender: true },
    '/notes': { prerender: true },
    '/zh/notes': { prerender: true },
    '/learn': { prerender: true },
    '/zh/learn': { prerender: true },
  },

  hooks: {
    // @nuxtjs/sitemap replaces any /sitemap.xml rule with a temporary (307) redirect during its
    // setup, so the permanent hop is set here, after every module has run.
    'nitro:config'(nitroConfig) {
      nitroConfig.routeRules = {
        ...nitroConfig.routeRules,
        '/sitemap.xml': { redirect: { to: '/sitemap_index.xml', statusCode: 301 }, prerender: false },
      }
    },
  },

  ogImage: {
    // Disable OG image generation during build
    skipGeneration: process.env.NODE_ENV === 'production',
  },

  colorMode: {
    classSuffix: '',
    preference: 'dark',
    fallback: 'light',
  },

  image: {
    dir: 'public',
    format: ['webp'],
    quality: 80,
  },

  content: {
    build: {
      markdown: {
        highlight: {
          theme: 'dracula',
        },
        // Typographic quotes, table row headers and numeric columns, Prompt blocks.
        // Bump `version` when the plugin changes so cached parses are rebuilt.
        rehypePlugins: {
          'folio-prose': {
            instance: rehypeFolioProse,
            src: fileURLToPath(new URL('./utils/markdown/folio-prose.ts', import.meta.url)),
            options: { version: 3 },
          },
        },
      },
    },
  },

  vite: {
    build: {
      rollupOptions: {
        output: {
          sanitizeFileName: true,
        },
      },
    },
  },

  i18n: {
    baseUrl: seoData.mySite,
    locales: [
      // Define your supported languages
      {
        code: 'en',
        language: 'en-US',
        name: 'English',
        file: 'en-US.json', // Specify translation file
      },
      {
        code: 'zh',
        language: 'zh-CN',
        name: '简体中文',
        file: 'zh-CN.json', // Specify translation file
      },
      // Add more locales as needed
    ],
    lazy: true, // Lazy load translation files
    langDir: 'locales', // Directory where translation files will be stored
    defaultLocale: 'en', // Your default language
    strategy: 'prefix_except_default', // Routing strategy (e.g., /about, /zh/about)
    detectBrowserLanguage: {
      useCookie: true,
      cookieKey: 'i18n_redirected',
      redirectOn: 'root', // Only redirect on root path (/) to avoid hijacking deep links
      alwaysRedirect: true, // Always redirect based on stored cookie preference
    },
  },
})
