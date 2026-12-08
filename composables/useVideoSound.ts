export const videoSoundGesture = 'aaron-video-sound-gesture'

export function useVideoSound() {
  return useState('site-video-sound', () => false)
}

// A saved preference can outlive the current tab's permission to play audible media.
export function useVideoSoundBlocked() {
  return useState('site-video-sound-blocked', () => false)
}
