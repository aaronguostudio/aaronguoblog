<script setup lang="ts">
const { t, locale } = useI18n()
const { trackEvent } = useRybbitAnalytics()
const props = defineProps<{ location: 'inline' | 'home_writing' | 'article_end' }>()
const statusId = useId()

// Email subscription state
const email = ref('')
const status = ref<'idle' | 'loading' | 'success' | 'invalid' | 'error'>('idle')
const mounted = useMounted()
const busy = computed(() => !mounted.value || status.value === 'loading')
const message = ref('')

function clearFeedback() {
  if (status.value === 'loading') return
  status.value = 'idle'
  message.value = ''
}

const subscribe = async () => {
  if (status.value === 'loading') return
  const trimmed = email.value.trim()

  // Client-side validation
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
  if (!trimmed || !emailRegex.test(trimmed)) {
    status.value = 'invalid'
    message.value = t('newsletter.invalidEmail')
    return
  }

  status.value = 'loading'
  message.value = ''
  trackEvent('newsletter_subscribe_attempt', {
    locale: locale.value,
    location: props.location,
  })

  try {
    const res = await $fetch<{ success: boolean; message: string; status: string }>(
      '/api/subscribe',
      {
        method: 'POST',
        body: { email: trimmed },
      },
    )

    status.value = 'success'
    if (res.status === 'existing') {
      message.value = t('newsletter.alreadySubscribed')
    } else {
      message.value = t('newsletter.success')
    }
    // Track successful newsletter subscription
    trackEvent('newsletter_subscribe', {
      locale: locale.value,
      status: res.status || 'active',
      location: props.location,
    })
    email.value = ''
  } catch (err: unknown) {
    status.value = 'error'
    const e = err as { data?: { message?: string }; statusMessage?: string }
    message.value = e?.data?.message || e?.statusMessage || t('newsletter.error')
  }
}
</script>

<template>
  <form
    class="folio-signup"
    :aria-label="t('newsletter.name')"
    :aria-busy="busy"
    novalidate
    @submit.prevent="subscribe"
  >
    <div class="signup-fields">
      <input
        id="newsletter-email"
        v-model="email"
        :aria-label="t('newsletter.placeholder')"
        :aria-describedby="statusId"
        :aria-invalid="status === 'invalid' || undefined"
        autocomplete="email"
        type="email"
        required
        :placeholder="t('newsletter.placeholder')"
        :disabled="busy"
        @input="clearFeedback"
      />
      <button class="folio-button" type="submit" :disabled="busy">
        {{ status === 'loading' ? t('newsletter.subscribing') : t('newsletter.subscribe') }}
      </button>
    </div>
    <p :id="statusId" role="status" :data-status="status">{{ message }}</p>
  </form>
</template>

<style scoped>
.folio-signup {
  min-width: 0;
}
.signup-fields {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
}
.signup-fields input {
  flex: 999 1 10rem;
  min-width: 0;
  min-height: 2.75rem;
  scroll-margin-top: 6rem;
  padding: 0.625rem 1rem;
  border: 1px solid color-mix(in srgb, var(--folio-soft) 65%, var(--folio-bg));
  border-radius: var(--folio-radius-pill);
  background: var(--folio-bg);
  color: var(--folio-ink);
  font-size: 1rem;
  line-height: 1.4;
}
.signup-fields input::placeholder {
  color: var(--folio-soft);
}
.signup-fields input:focus {
  border-color: var(--folio-highlight);
  box-shadow: none;
  outline: 2px solid var(--folio-highlight);
  outline-offset: 2px;
}
.signup-fields button {
  flex: 1 0 auto;
}
.signup-fields :disabled {
  opacity: 0.65;
  cursor: wait;
}
.folio-signup [role='status']:not(:empty) {
  margin-top: 0.625rem;
  font-size: var(--folio-fs-ui);
  line-height: 1.5;
}
.folio-signup :is([data-status='invalid'], [data-status='error']) {
  color: #b42318;
}
.dark .folio-signup :is([data-status='invalid'], [data-status='error']) {
  color: #fda29b;
}
</style>
