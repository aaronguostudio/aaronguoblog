/**
 * Rehype plugin for essays and notes, run when Nuxt Content parses markdown:
 * - straight quotes become typographic ones outside code (maker's -> maker’s), and a number
 *   keeps its unit on the same line (5 minutes, 128 GB, 5 分 25 秒);
 * - a table's first body cell becomes a row header, columns whose cells are all numbers or
 *   durations get the `num` class so they align right, and the table sits in a scroll box;
 * - a blockquote that is not a single italic line is a prompt for a model, and gets the
 *   `prompt` class so ProseBlockquote renders it as a Prompt block with a Copy button.
 */
import { convertQuotes, createQuoteState, type QuoteState } from './smart-quotes.ts'

interface HastText {
  type: 'text'
  value: string
}
interface HastElement {
  type: 'element'
  tagName: string
  properties?: Record<string, unknown>
  children: HastNode[]
}
type HastNode = HastText | HastElement | { type: string; children?: HastNode[]; value?: string }

const SKIP = new Set(['code', 'pre', 'kbd', 'samp', 'script', 'style', 'math', 'svg'])
const BLOCKS = new Set([
  'p',
  'li',
  'h1',
  'h2',
  'h3',
  'h4',
  'h5',
  'h6',
  'td',
  'th',
  'blockquote',
  'figcaption',
  'dt',
  'dd',
  'caption',
])

const isElement = (node: HastNode): node is HastElement => node.type === 'element'

// A number stays on the line with its unit: "5 minutes 25 seconds", "128 GB", "5 分 25 秒".
const UNIT_AFTER =
  /(\d) (?=(?:minutes?|seconds?|hours?|days?|GB|MB|KB|TB|ms|min|s|h|px|%|分钟|分|秒|小时|天|毫秒)(?![A-Za-z]))/g
const NUMBER_AFTER = /(分|分钟|小时) (?=\d)/g
export function keepUnits(text: string): string {
  return text.replace(UNIT_AFTER, '$1\u00A0').replace(NUMBER_AFTER, '$1\u00A0')
}

function quoteText(node: HastNode, state: QuoteState) {
  if (node.type === 'text') {
    const text = node as HastText
    text.value = keepUnits(convertQuotes(text.value, state))
    return
  }
  if (isElement(node) && SKIP.has(node.tagName)) {
    state.previous = 'x' // inline code reads as a word: `any`'s
    return
  }
  const children = (node as HastElement).children
  if (!children) return
  const block = isElement(node) && BLOCKS.has(node.tagName)
  const inner = block ? createQuoteState() : state
  for (const child of children) quoteText(child, inner)
  if (block) state.previous = ''
}

const textOf = (node: HastNode): string =>
  node.type === 'text'
    ? (node as HastText).value
    : ((node as HastElement).children || []).map(textOf).join('')

const NUMBER = /^[-−+~≈]?[$€£¥]?\d[\d,.:]*\s*(%|s|ms|min|h|x|×|GB|MB|KB|TB|B|k|K|M)?$/
// Chinese durations: "54 秒", "5 分 25 秒", "30 分钟".
const CHINESE_DURATION = /^(\d[\d.]*\s*(小时|分钟|分)\s*)?(\d[\d.]*\s*秒)?$/
const isNumber = (value: string) =>
  NUMBER.test(value) || (/\d/.test(value) && CHINESE_DURATION.test(value))

function classes(node: HastElement): string[] {
  const value = node.properties?.className
  return Array.isArray(value) ? value.map(String) : typeof value === 'string' ? [value] : []
}

function addClass(node: HastElement, name: string) {
  node.properties = { ...node.properties, className: [...new Set([...classes(node), name])] }
}

const childElements = (node: HastElement, tag?: string) =>
  node.children.filter(
    (child): child is HastElement => isElement(child) && (!tag || child.tagName === tag),
  )

function shapeTable(table: HastElement) {
  const head = childElements(table, 'thead')[0]
  const body = childElements(table, 'tbody')[0]
  if (!head || !body) return
  const headRows = childElements(head, 'tr')
  const bodyRows = childElements(body, 'tr')
  const rows = [...headRows, ...bodyRows].map((row) => childElements(row))
  const columns = Math.max(0, ...rows.map((cells) => cells.length))
  if (columns < 2 || !bodyRows.length) return

  for (let column = 1; column < columns; column++) {
    const cells = rows.map((cells) => cells[column]).filter(Boolean)
    if (cells.some((cell) => cell.properties?.align)) continue
    const values = bodyRows
      .map((row) => childElements(row)[column])
      .map((cell) => (cell ? textOf(cell).trim() : ''))
      .filter(Boolean)
    if (values.length && values.every(isNumber)) {
      cells.forEach((cell) => addClass(cell, 'num'))
    }
  }

  for (const row of bodyRows) {
    const first = childElements(row)[0]
    if (first?.tagName === 'td') {
      first.tagName = 'th'
      first.properties = { ...first.properties, scope: 'row' }
    }
  }
}

function isPullQuote(blockquote: HastElement): boolean {
  const blocks = childElements(blockquote)
  if (blocks.length !== 1 || blocks[0].tagName !== 'p') return false
  const content = blocks[0].children.filter(
    (child) => !(child.type === 'text' && !(child as HastText).value.trim()),
  )
  return content.length === 1 && isElement(content[0]) && content[0].tagName === 'em'
}

function shapeBlocks(node: HastNode) {
  const children = (node as HastElement).children
  if (!children) return
  children.forEach((child, index) => {
    if (!isElement(child)) return shapeBlocks(child)
    if (child.tagName === 'blockquote' && !isPullQuote(child)) addClass(child, 'prompt')
    if (child.tagName === 'table') {
      shapeTable(child)
      // A wide table scrolls inside its own box instead of widening the page.
      children[index] = {
        type: 'element',
        tagName: 'div',
        properties: { className: ['wr-table'] },
        children: [child],
      }
    }
    shapeBlocks(child)
  })
}

export default function rehypeFolioProse() {
  return (tree: HastNode) => {
    quoteText(tree, createQuoteState())
    shapeBlocks(tree)
  }
}
