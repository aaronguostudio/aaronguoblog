import { createError, defineHandler, readBody, useRuntimeConfig } from 'nuxt/server'
import { $fetch } from 'ofetch'

export default defineHandler(async (event) => {
  const config = useRuntimeConfig()
  const body = await readBody<{ email?: string }>(event)

  const email = body?.email?.trim()

  // Validate email
  if (!email) {
    throw createError({
      status: 400,
      statusText: 'Email is required',
    })
  }

  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
  if (!emailRegex.test(email)) {
    throw createError({
      status: 400,
      statusText: 'Invalid email address',
    })
  }

  // Check that Beehiiv credentials are configured
  if (!config.beehiivApiKey || !config.beehiivPublicationId) {
    console.error('Beehiiv API key or publication ID is not configured')
    throw createError({
      status: 500,
      statusText: 'Newsletter service is not configured',
    })
  }

  try {
    const response = await $fetch<{ data: { id: string; email: string; status: string } }>(
      `https://api.beehiiv.com/v2/publications/${config.beehiivPublicationId}/subscriptions`,
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${config.beehiivApiKey}`,
          'Content-Type': 'application/json',
        },
        body: {
          email,
          reactivate_existing: true,
          send_welcome_email: true,
          utm_source: 'aaronguo.com',
          utm_medium: 'website',
          referring_site: 'https://aaronguo.com',
        },
      },
    )

    return {
      success: true,
      message: 'Subscribed successfully',
      status: response?.data?.status || 'active',
    }
  } catch (error: unknown) {
    const err = error as {
      statusCode?: number
      response?: { status?: number; _data?: Record<string, unknown> }
      data?: { message?: string; errors?: { message?: string }[] }
      message?: string
    }
    const statusCode = err?.statusCode || err?.response?.status || 500
    const responseData = err?.data || (err?.response?._data as Record<string, unknown>) || {}
    const errorMessage =
      (responseData?.errors as { message?: string }[] | undefined)?.[0]?.message ||
      (responseData?.message as string | undefined) ||
      err?.message ||
      'Failed to subscribe'

    console.error('Beehiiv API error:', {
      statusCode,
      message: errorMessage,
      responseData,
      email,
    })

    // Handle specific Beehiiv error cases
    if (statusCode === 409) {
      return {
        success: true,
        message: 'Already subscribed',
        status: 'existing',
      }
    }

    if (statusCode === 429) {
      throw createError({
        status: 429,
        statusText: 'Too many requests. Please try again later.',
      })
    }

    throw createError({
      status: statusCode >= 500 ? 500 : statusCode,
      statusText: errorMessage,
    })
  }
})
