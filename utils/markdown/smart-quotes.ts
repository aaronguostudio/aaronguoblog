/**
 * Typographic quotes for text written with straight ones: maker's -> maker’s, "a" -> “a”.
 * Sources stay as typed; the conversion happens when markdown is parsed (see folio-prose.ts)
 * and when frontmatter titles and descriptions are shown.
 */

const WORD = /[\p{L}\p{N}]/u
const OPENS_AFTER = /[\s([{‘“—–/-]/u
const CLOSES_BEFORE = /[\s)\]}.,;:!?—–/-]/u

export interface QuoteState {
  /** The character before the text being converted; '' at the start of a block. */
  previous: string
  /** Whether a double quote is open in this block, for quotes between two CJK characters. */
  doubleOpen: boolean
}

export function createQuoteState(): QuoteState {
  return { previous: '', doubleOpen: false }
}

/** Converts straight quotes in `text`, carrying context across inline elements in `state`. */
export function convertQuotes(text: string, state: QuoteState = createQuoteState()): string {
  if (!text.includes("'") && !text.includes('"')) {
    if (text) state.previous = text.at(-1) as string
    return text
  }

  let output = ''
  for (let index = 0; index < text.length; index++) {
    const char = text[index]
    const before = index > 0 ? text[index - 1] : state.previous
    const after = text[index + 1] ?? ''

    if (char === "'") {
      if (WORD.test(before) || /[.,!?;:)\]%’”]/.test(before)) {
        output += '’'
      } else if (/^\d\ds\b/.test(text.slice(index + 1))) {
        output += '’' // '90s
      } else {
        output += '‘'
      }
    } else if (char === '"') {
      const opens = !before || OPENS_AFTER.test(before)
      const closes = !after || CLOSES_BEFORE.test(after)
      const open = opens && !closes ? true : closes && !opens ? false : !state.doubleOpen
      output += open ? '“' : '”'
      state.doubleOpen = open
    } else {
      output += char
    }
  }

  state.previous = output.at(-1) ?? state.previous
  return output
}

/** For a single string such as a title: "Here's" -> “Here’s”. */
export function smartQuotes(text: string | null | undefined): string {
  return text ? convertQuotes(text) : ''
}
