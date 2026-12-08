import { seoData, socialLinks } from '~/data'
import { serializeJsonLd } from '~/utils/article-schema'

export function usePortfolioIdentity(page: 'home' | 'about') {
  const route = useRoute()
  const { t, locale } = useI18n()
  const website = new URL('/#website', seoData.mySite).href
  const person = new URL('/about#person', seoData.mySite).href

  useHead(() => {
    const url = new URL(route.path, seoData.mySite).href
    const graph = [
      {
        '@type': 'Person',
        '@id': person,
        name: 'Aaron Guo',
        url: new URL('/about', seoData.mySite).href,
        sameAs: Object.values(socialLinks),
      },
      {
        '@type': 'WebSite',
        '@id': website,
        url: new URL('/', seoData.mySite).href,
        name: 'Aaron Guo',
        inLanguage: ['en-US', 'zh-CN'],
        publisher: { '@id': person },
      },
      {
        '@type': page === 'about' ? 'ProfilePage' : 'WebPage',
        '@id': url + '#webpage',
        url,
        name: t(page === 'about' ? 'about.title' : 'portfolio.pageTitle'),
        description: t(page === 'about' ? 'about.description' : 'portfolio.meta'),
        inLanguage: locale.value === 'zh' ? 'zh-CN' : 'en-US',
        isPartOf: { '@id': website },
        mainEntity: { '@id': person },
      },
    ]
    return {
      script: [
        {
          key: 'portfolio-identity',
          type: 'application/ld+json',
          textContent: serializeJsonLd({
            '@context': 'https://schema.org',
            '@graph': graph,
          }),
        },
      ],
    }
  })
}
