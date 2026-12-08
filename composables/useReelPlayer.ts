interface ReelSource {
  id: string
  clip?: string
  hasAudio?: boolean
}

// Safari grants sound to individual media elements. Keep the same player as the visitor moves along the wall.
export function useReelPlayer(track: Ref<HTMLElement | null>, sources: ComputedRef<ReelSource[]>) {
  const sound = useVideoSound()
  const blocked = useVideoSoundBlocked()
  const requested = ref<string | null>(null)
  const playing = ref<string | null>(null)
  let video: HTMLVideoElement | undefined
  let lastSource: ReelSource | undefined
  let attempt = 0

  function stop() {
    attempt++
    requested.value = null
    playing.value = null
    if (!video) return
    video.pause()
    if (video.networkState === video.NETWORK_LOADING) {
      video.removeAttribute('src')
      video.load()
    }
  }

  function play(source: ReelSource) {
    const media = video
    const slot = track.value?.querySelector(`[data-panel="${source.id}"] .reel-player-slot`)
    if (!media || !slot || !source.clip) return
    const version = ++attempt
    requested.value = source.id
    if (slot !== media.parentElement) {
      playing.value = null
      slot.appendChild(media)
    }
    lastSource = source
    if (media.getAttribute('src') !== source.clip) media.src = source.clip
    media.muted = !(source.hasAudio && sound.value)
    // Start in the triggering click/keypress so even the first request can play with sound.
    media
      .play()
      .then(() => {
        if (version === attempt && !media.muted) blocked.value = false
      })
      .catch(async (error: unknown) => {
        if (version !== attempt) return
        if (!(error instanceof DOMException && error.name === 'NotAllowedError' && !media.muted)) {
          stop()
          return
        }
        blocked.value = true
        media.muted = true
        try {
          await media.play()
        } catch {
          if (version === attempt) stop()
        }
      })
  }

  function soundGesture() {
    if (!sound.value) return
    if (lastSource && requested.value === lastSource.id) {
      play(lastSource)
      return
    }
    // Arm this same element in the sound button's gesture. Keep an idle wall quiet.
    const visible = (source: ReelSource) => {
      const rect = track.value
        ?.querySelector(`[data-panel="${source.id}"]`)
        ?.getBoundingClientRect()
      return (
        source.hasAudio &&
        rect &&
        rect.bottom > 0 &&
        rect.top < innerHeight &&
        rect.right > 0 &&
        rect.left < innerWidth
      )
    }
    const source = lastSource && visible(lastSource) ? lastSource : sources.value.find(visible)
    if (source) {
      play(source)
      stop()
    }
  }

  watch(
    sound,
    (on) => {
      if (!on && video) {
        video.muted = true
        blocked.value = false
      }
    },
    { flush: 'sync' },
  )

  onMounted(() => {
    video = document.createElement('video')
    video.className = 'reel-video'
    video.playsInline = true
    video.loop = true
    video.muted = true
    video.preload = 'none'
    video.setAttribute('aria-hidden', 'true')
    video.addEventListener('playing', () => {
      if (video && !video.paused) playing.value = requested.value
    })
    video.addEventListener('pause', () => {
      if (video?.paused) playing.value = null
    })
    window.addEventListener(videoSoundGesture, soundGesture)
  })
  onBeforeUnmount(() => {
    window.removeEventListener(videoSoundGesture, soundGesture)
    stop()
    video?.remove()
    video = undefined
    blocked.value = false
  })
  return { playing, requested, blocked, play, stop }
}
