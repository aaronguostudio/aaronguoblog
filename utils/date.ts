/**
 * Date utility functions for consistent date handling across the application
 */

/**
 * Parse a date string in various formats
 * @param dateString - The date string to parse
 * @returns A Date object
 */
export function parseDate(dateString: string): Date {
  if (!dateString) {
    return new Date()
  }

  // Handle dates with ordinal indicators (1st, 2nd, 3rd, etc.)
  if (dateString.match(/\d+(st|nd|rd|th)/)) {
    return parseCustomDate(dateString)
  }

  // Try standard date parsing
  const date = new Date(dateString)

  // Check if the date is valid
  if (isNaN(date.getTime())) {
    console.warn(`Invalid date format: ${dateString}`)
    return new Date() // Return current date as fallback
  }

  return date
}

/**
 * Parse a date string with ordinal indicators (1st, 2nd, 3rd, etc.)
 * @param dateString - The date string to parse (e.g., "1st Jan 2023")
 * @returns A Date object
 */
export function parseCustomDate(dateString: string): Date {
  // Remove ordinal indicators (st, nd, rd, th)
  const cleanDateStr = dateString.replace(/(\d+)(st|nd|rd|th)/, '$1')

  // Parse the date
  const date = new Date(cleanDateStr)

  // Check if the date is valid
  if (isNaN(date.getTime())) {
    console.warn(`Invalid custom date format: ${dateString}`)
    return new Date() // Return current date as fallback
  }

  return date
}

/**
 * Format a date for display
 * @param dateString - The date string to format
 * @param locale - The locale to use for formatting (default: 'en-US')
 * @returns A formatted date string
 */
export function formatDate(dateString: string, locale = 'en-US'): string {
  const date = parseDate(dateString)

  return date.toLocaleDateString(locale, {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  })
}

/**
 * Format a date in ISO format (YYYY-MM-DD)
 * @param dateString - The date string to format
 * @returns A date string in ISO format
 */
export function formatISODate(dateString: string): string {
  const date = parseDate(dateString)

  return date.toISOString().split('T')[0]
}

/**
 * Sort an array of objects by date
 * @param array - The array to sort
 * @param dateField - The field containing the date string
 * @param ascending - Whether to sort in ascending order (default: false)
 * @returns The sorted array
 */
export function sortByDate<T>(array: T[], dateField: keyof T, ascending = false): T[] {
  return [...array].sort((a, b) => {
    const dateA = parseDate(a[dateField] as unknown as string).getTime()
    const dateB = parseDate(b[dateField] as unknown as string).getTime()

    return ascending ? dateA - dateB : dateB - dateA
  })
}

const MONTH_NAMES = 'jan feb mar apr may jun jul aug sep oct nov dec'.split(' ')
const MONTH_RE =
  /^(jan(uary)?|feb(ruary)?|mar(ch)?|apr(il)?|may|june?|july?|aug(ust)?|sep(t(ember)?)?|oct(ober)?|nov(ember)?|dec(ember)?)$/i

const calendarIso = (year: number, month: number, day: number): string | undefined => {
  if (month < 1 || month > 12 || day < 1 || day > 31) return undefined
  const date = new Date(Date.UTC(year, month - 1, day))
  if (
    date.getUTCFullYear() !== year ||
    date.getUTCMonth() !== month - 1 ||
    date.getUTCDate() !== day
  ) {
    return undefined
  }
  return `${String(year).padStart(4, '0')}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`
}

const parseMonth = (name: string): number =>
  MONTH_RE.test(name) ? MONTH_NAMES.indexOf(name.slice(0, 3).toLowerCase()) + 1 : 0

export function toIsoDate(value?: string | null): string | undefined {
  const raw = value
    ?.trim()
    .replace(/^['"]|['"]$/g, '')
    .trim()
  if (!raw) return undefined
  const iso =
    /^(\d{4})-(\d{2})-(\d{2})(?:T\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:Z|[+-]\d{2}:\d{2}))?$/.exec(raw)
  if (iso) {
    const day = calendarIso(Number(iso[1]), Number(iso[2]), Number(iso[3]))
    return day && (raw.length === 10 || Number.isFinite(Date.parse(raw)))
      ? raw.length === 10
        ? day
        : raw
      : undefined
  }
  const dmy = /^(\d{1,2})(?:st|nd|rd|th)?\s+([A-Za-z]+)\s+(\d{4})$/.exec(raw)
  if (dmy) return calendarIso(Number(dmy[3]), parseMonth(dmy[2]), Number(dmy[1]))
  const mdy = /^([A-Za-z]+)\s+(\d{1,2})(?:st|nd|rd|th)?,?\s+(\d{4})$/.exec(raw)
  if (mdy) return calendarIso(Number(mdy[3]), parseMonth(mdy[1]), Number(mdy[2]))
  return undefined
}
