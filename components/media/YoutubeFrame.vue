<script setup lang="ts">
import { useIntersectionObserver, useScriptTag } from '@vueuse/core'

type Player = { mute(): void; unMute(): void; destroy(): void }
interface YouTubeAPI {
  ready: (callback: () => void) => void
  Player: new (
    frame: HTMLIFrameElement,
    options: { host: string; events: { onReady: (event: { target: Player }) => void } },
  ) => Player
}

const props = defineProps<{ src: string }>()
const sound = useVideoSound()
const frame = ref<HTMLIFrameElement | null>(null)
const readyPlayer = shallowRef<Player | null>(null)
let player: Player | undefined
const playerUrl = computed(() => {
  const url = new URL(props.src)
  url.searchParams.set('enablejsapi', '1')
  url.searchParams.set('mute', '1')
  return url.href
})
const { load } = useScriptTag('https://www.youtube.com/iframe_api', undefined, { manual: true })

watchEffect(() => {
  if (sound.value) readyPlayer.value?.unMute()
  else readyPlayer.value?.mute()
})

// Neither the player nor YouTube's API script loads until the video is close to view.
let connected = false
const { stop: stopWatchingFrame } = useIntersectionObserver(
  frame,
  ([entry]) => {
    if (!entry?.isIntersecting || connected) return
    connected = true
    stopWatchingFrame()
    connectPlayer()
  },
  { rootMargin: '600px 0px' },
)

async function connectPlayer() {
  try {
    await load()
  } catch {
    return // The embedded player still has its native controls.
  }
  const api = (window as Window & { YT?: YouTubeAPI }).YT
  api?.ready(() => {
    if (!frame.value) return
    player = new api.Player(frame.value, {
      host: 'https://www.youtube-nocookie.com',
      events: {
        onReady: ({ target }) => {
          readyPlayer.value = target
        },
      },
    })
  })
}
onUnmounted(() => player?.destroy())
</script>

<template>
  <iframe ref="frame" :src="playerUrl" loading="lazy" referrerpolicy="strict-origin-when-cross-origin" />
</template>
