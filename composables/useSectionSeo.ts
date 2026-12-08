import { seoData } from '~/data'

export function useSectionSeo(title: () => string, description: () => string, imagePath?: string) {
  const image = imagePath ? new URL(imagePath, seoData.mySite).href : undefined
  useSeoMeta({
    title,
    description,
    ogTitle: title,
    ogDescription: description,
    twitterTitle: title,
    twitterDescription: description,
    ...(image && { ogImage: image, twitterImage: image }),
  })
}
