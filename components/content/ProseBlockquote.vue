<script setup lang="ts">
// Blockquotes in essays are mostly prompts given to a model. The markdown plugin
// (utils/markdown/folio-prose.ts) marks them with the `prompt` class; a single italic
// line stays an ordinary quote.
defineOptions({ inheritAttrs: false })

const attrs = useAttrs()
const { locale } = useI18n()
const body = ref<HTMLElement | null>(null)
const copied = ref(false)

const isPrompt = computed(() => {
  const value = attrs.class
  const names = Array.isArray(value) ? value.join(' ') : String(value || '')
  return names.split(/\s+/).includes('prompt')
})
const copy = computed(() =>
  locale.value === 'zh'
    ? { label: '提示词', copy: '复制', copied: '已复制', copyPrompt: '复制提示词' }
    : { label: 'Prompt', copy: 'Copy', copied: 'Copied', copyPrompt: 'Copy prompt' },
)

let reset: ReturnType<typeof setTimeout> | undefined
async function copyPrompt() {
  const text = body.value?.innerText.trim()
  if (!text || !navigator.clipboard?.writeText) return
  try {
    await navigator.clipboard.writeText(text)
    copied.value = true
    clearTimeout(reset)
    reset = setTimeout(() => (copied.value = false), 2000)
  } catch {
    // The text can still be selected and copied by hand.
  }
}
onBeforeUnmount(() => clearTimeout(reset))
</script>

<template>
  <figure v-if="isPrompt" class="wr-prompt not-prose">
    <figcaption class="wr-prompt-head">
      <span>{{ copy.label }}</span>
      <button type="button" :aria-label="copy.copyPrompt" @click="copyPrompt">
        <svg
          aria-hidden="true"
          width="14"
          height="14"
          viewBox="0 0 16 16"
          fill="none"
          stroke="currentColor"
          stroke-width="1.3"
          stroke-linejoin="round"
        >
          <rect x="5.5" y="5.5" width="8" height="8" rx="1.5" />
          <path d="M10.5 3.5V3A1.5 1.5 0 0 0 9 1.5H4A1.5 1.5 0 0 0 2.5 3v5A1.5 1.5 0 0 0 4 9.5h.5" />
        </svg>
        <span>{{ copied ? copy.copied : copy.copy }}</span>
      </button>
      <span class="sr-only" aria-live="polite">{{ copied ? copy.copied : '' }}</span>
    </figcaption>
    <blockquote ref="body" class="wr-prompt-body"><slot /></blockquote>
  </figure>
  <blockquote v-else v-bind="attrs"><slot /></blockquote>
</template>
