export const latticeModulus = 97
export const latticeSecret = [3, 5] as const
export const bitOffset = Math.floor(latticeModulus / 2)

const lowerThreshold = Math.floor(latticeModulus / 4)
const upperThreshold = Math.ceil(3 * latticeModulus / 4)
const samples = [
  [12, 41, 1],
  [70, 9, -2],
  [33, 85, 1],
  [58, 27, 0],
  [6, 64, -1],
] as const

export type Bit = 0 | 1
type Vector = readonly [number, number]
interface PublicRow {
  a1: number
  a2: number
  b: number
}
interface Ciphertext {
  u: Vector
  v: number
}

function mod(value: number) {
  return ((value % latticeModulus) + latticeModulus) % latticeModulus
}

export function makeRows(k: number) {
  return samples.map(([a1, a2, baseError]) => {
    const error = baseError * k
    return { a1, a2, error, b: mod(a1 * latticeSecret[0] + a2 * latticeSecret[1] + error) }
  })
}

export function encrypt(rows: readonly PublicRow[], bit: Bit): Ciphertext {
  let u1 = 0
  let u2 = 0
  let v = bit * bitOffset
  for (const row of rows) {
    u1 += row.a1
    u2 += row.a2
    v += row.b
  }
  return { u: [mod(u1), mod(u2)], v: mod(v) }
}

export function decrypt({ u, v }: Ciphertext, secret: Vector) {
  const d = mod(v - secret[0] * u[0] - secret[1] * u[1])
  const bit: Bit = d > lowerThreshold && d < upperThreshold ? 1 : 0
  return { d, bit }
}

export function solveTwoRows(first: PublicRow, second: PublicRow): Vector | null {
  const determinant = mod(first.a1 * second.a2 - second.a1 * first.a2)
  if (determinant === 0) return null

  // The modulus is a small prime, so every nonzero determinant has an inverse.
  let inverse = 1
  while (mod(inverse * determinant) !== 1) inverse++
  return [
    mod((first.b * second.a2 - second.b * first.a2) * inverse),
    mod((first.a1 * second.b - second.a1 * first.b) * inverse),
  ]
}
