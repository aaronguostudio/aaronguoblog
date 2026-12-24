import { createError, defineHandler, type RequestEvent, useRuntimeConfig } from 'nuxt/server'

import { isAllowedVoiceOrigin } from '../../utils/voice-origin'

const TOKEN_ENDPOINT = 'https://api.x.ai/v1/realtime/client_secrets'
const RATE_LIMIT_WINDOW_MS = 10 * 60 * 1000
const RATE_LIMIT_MAX_REQUESTS = 8

type RateLimitEntry = {
  count: number
  resetAt: number
}

type XaiClientSecretResponse = {
  value?: string
  token?: string
  client_secret?: string | { value?: string }
  expires_at?: number
}

const rateLimits = new Map<string, RateLimitEntry>()

function getClientIp(event: RequestEvent) {
  const forwardedFor = event.req.headers.get('x-forwarded-for')
  return forwardedFor?.split(',')[0]?.trim() || event.req.headers.get('x-real-ip') || 'unknown'
}

function consumeRateLimit(ip: string) {
  const now = Date.now()
  const entry = rateLimits.get(ip)

  if (!entry || entry.resetAt <= now) {
    rateLimits.set(ip, { count: 1, resetAt: now + RATE_LIMIT_WINDOW_MS })
    return true
  }

  if (entry.count >= RATE_LIMIT_MAX_REQUESTS) return false

  entry.count += 1
  return true
}

export default defineHandler(async (event) => {
  event.res.headers.set('cache-control', 'no-store')

  const config = useRuntimeConfig()
  const origin = event.req.headers.get('origin') ?? undefined

  if (!isAllowedVoiceOrigin(origin, config.voiceAgentAllowedOrigins)) {
    throw createError({ status: 403, statusText: 'Voice session origin is not allowed' })
  }

  if (!consumeRateLimit(getClientIp(event))) {
    throw createError({
      status: 429,
      statusText: 'Too many voice sessions requested. Please try again later.',
    })
  }

  if (!config.xaiApiKey) {
    throw createError({ status: 503, statusText: 'Voice assistant is not configured' })
  }

  const response = await fetch(TOKEN_ENDPOINT, {
    method: 'POST',
    headers: {
      authorization: `Bearer ${config.xaiApiKey}`,
      'content-type': 'application/json',
    },
    body: JSON.stringify({
      expires_after: { seconds: 300 },
    }),
  })

  const payload = (await response.json().catch(() => null)) as XaiClientSecretResponse | null

  if (!response.ok) {
    console.error('xAI voice token request failed', { status: response.status })
    throw createError({ status: 502, statusText: 'Unable to start the voice assistant' })
  }

  const nestedSecret =
    typeof payload?.client_secret === 'object'
      ? payload.client_secret.value
      : payload?.client_secret
  const token = payload?.value || payload?.token || nestedSecret

  if (!token) {
    console.error('xAI voice token response did not contain a token')
    throw createError({ status: 502, statusText: 'Unable to start the voice assistant' })
  }

  return {
    token,
    agentId: config.xaiAgentId,
    expiresAt: payload?.expires_at ?? null,
  }
})
