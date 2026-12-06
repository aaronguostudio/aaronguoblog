import { describe, expect, it } from 'vitest'
import { decrypt, encrypt, makeRows, solveTwoRows } from '../utils/latticeLock'

function defaultSelection(k: number) {
  return makeRows(k).filter((_, index) => [0, 2, 4].includes(index))
}

describe('lattice lock', () => {
  it('publishes the five noisy residues in row order', () => {
    expect(makeRows(1).map(row => row.b)).toEqual([48, 59, 40, 18, 46])
  })

  it.each([
    [0, 37, 1],
    [1, 85, 49],
  ] as const)('locks and opens bit %i using rows 1, 3 and 5', (bit, v, d) => {
    const ciphertext = encrypt(defaultSelection(1), bit)
    expect(ciphertext).toEqual({ u: [51, 93], v })
    expect(decrypt(ciphertext, [3, 5])).toEqual({ d, bit })
  })

  it('loses bit zero at k = 25 through the end of the slider', () => {
    for (let k = 1; k <= 30; k++) {
      const ciphertext = encrypt(defaultSelection(k), 0)
      expect(decrypt(ciphertext, [3, 5])).toEqual({ d: k, bit: k >= 25 ? 1 : 0 })
    }
  })

  it('wraps negative errors and assigns residue 73 to zero', () => {
    const ciphertext = encrypt([makeRows(12)[1]!], 0)
    expect(decrypt(ciphertext, [3, 5])).toEqual({ d: 73, bit: 0 })
  })

  it('finds a different secret that satisfies both noisy public equations', () => {
    const [first, second] = makeRows(1)
    const guess = solveTwoRows(first!, second!)
    expect(guess).not.toBeNull()
    expect(guess).not.toEqual([3, 5])
    for (const row of [first!, second!]) {
      expect((row.a1 * guess![0] + row.a2 * guess![1]) % 97).toBe(row.b)
    }
  })

  it('recovers the true secret when the errors are zero', () => {
    const [first, second] = makeRows(0)
    expect(solveTwoRows(first!, second!)).toEqual([3, 5])
  })

  it('reports when the two equations are dependent modulo 97', () => {
    const row = makeRows(1)[0]!
    expect(solveTwoRows(row, { a1: row.a1 + 97, a2: row.a2, b: row.b })).toBeNull()
  })
})
