import { fileURLToPath } from 'node:url'
import { seoData } from './data'
import rehypeFolioProse from './utils/markdown/folio-prose'

const riemannTranslations = [
  { hreflang: 'en-US', href: new URL('/riemann/zeros.html', seoData.mySite).href },
  { hreflang: 'zh-CN', href: new URL('/riemann/zeros-zh.html', seoData.mySite).href },
  { hreflang: 'x-default', href: new URL('/riemann/zeros.html', seoData.mySite).href },
]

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
    urls: [
      { loc: riemannTranslations[0].href, _sitemap: 'en-US', alternatives: riemannTranslations },
      { loc: riemannTranslations[1].href, _sitemap: 'zh-CN', alternatives: riemannTranslations },
      { loc: new URL('/aaron-studio-youtube.html', seoData.mySite).href, _sitemap: 'en-US' },
      {
        loc: new URL(
          '/learning/karpathy-understanding-ai-output/understanding-lab.html',
          seoData.mySite,
        ).href,
        _sitemap: 'en-US',
      },
      {
        loc: new URL(
          '/learning/karpathy-understanding-ai-output/webb-output-lab.html',
          seoData.mySite,
        ).href,
        _sitemap: 'zh-CN',
      },
    ],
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
      routes: ['/rss.xml', '/zh/rss.xml', '/content-index/en.json', '/content-index/zh.json'],
      // Vercel serves image preload URLs at request time.
      ignore: ['/__og-image__', '/_vercel/image'],
    },
  },

  routeRules: {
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
