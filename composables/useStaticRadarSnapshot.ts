import latestRadarSnapshot from '~/public/radar/latest.json'
import type { SignalDeepRead } from '~/data/signal/threads'
import { isNewerRadarSnapshot } from '~/utils/radar-snapshot'
import type { RadarTakeaway } from '~/utils/radar-snapshot'

export type RadarLanguage = 'en' | 'zh' | 'ja' | 'ko' | 'other'

export type StaticRadarItem = {
  id: number | string
  source: string
  url: string
  title: string | { en?: string | null; zh?: string | null; original: string }
  lang?: RadarLanguage
  image?: string
  topic?: string
  published_at?: string | null
  summary?: string | null
  aiSummary?: string | null
  score?: number | string | null
  relevance?: number | string
  category?: string
  topicSlug?: string
  createdAt?: string | null
  lastSeenAt?: string | null
  publishedAt?: string | null
}

export type StaticRadarStat = {
  source: string
  count: number | string
}

export type StaticRadarTopic = {
  slug: string
  name: string
  category?: string
}

export type StaticRadarDeepRead = SignalDeepRead & {
  topicSlug: string
  threadSlug: string
  status?: string
}

export type StaticRadarSnapshot = {
  version?: number
  date?: string
  generatedAt?: string
  pulse?: {
    text?: string | null
    date?: string | null
    topItemIds?: Array<number | string>
    takeaway?: RadarTakeaway | null
    sourceItemIds?: Array<number | string>
  } | null
  items?: StaticRadarItem[]
  stats?: StaticRadarStat[]
  topics?: StaticRadarTopic[]
  deepReads?: StaticRadarDeepRead[]
  latestRun?: {
    completedAt?: string | null
    startedAt?: string | null
  } | null
}

function readStaticRadarSnapshotFile() {
  const snapshot = latestRadarSnapshot as StaticRadarSnapshot
  return snapshot?.items?.length ? snapshot : null
}

async function fetchStaticRadarSnapshot({ cacheBust = false } = {}) {
  try {
    const query = cacheBust ? `?t=${Date.now()}` : ''
    return await $fetch<StaticRadarSnapshot>(`/radar/latest.json${query}`)
  } catch {
    return null
  }
}

export function useStaticRadarSnapshot(
  key = 'radar-latest',
  options: { immediate?: boolean } = {},
) {
  let refreshedOnClient = false
  const asyncData = useAsyncData<StaticRadarSnapshot | null>(
    key,
    async () => {
      // Nuxt hydrates prerendered pages with this data. Keep the JSON import
      // server-only so the browser does not preload a second copy as a script.
      if (import.meta.server) {
        const fileSnapshot = readStaticRadarSnapshotFile()
        if (fileSnapshot) return fileSnapshot
      }
      const snapshot = await fetchStaticRadarSnapshot({ cacheBust: import.meta.client })
      refreshedOnClient = import.meta.client && Boolean(snapshot?.items?.length)
      return snapshot
    },
    {
      default: () => null,
      immediate: options.immediate ?? true,
      server: true,
    },
  )

  if (import.meta.client) {
    onMounted(async () => {
      if (refreshedOnClient) return
      const fetchedSnapshot = await fetchStaticRadarSnapshot({ cacheBust: true })
      if (isNewerRadarSnapshot(fetchedSnapshot, asyncData.data.value)) {
        asyncData.data.value = fetchedSnapshot
      }
    })
  }

  return asyncData
}
