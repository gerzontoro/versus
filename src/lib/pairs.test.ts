import { describe, expect, it } from 'vitest'
import { nextPair } from './pairs'

const key = (p: [string, string]) => [...p].sort().join('-')

describe('nextPair', () => {
  it('entrega solo pares no votados, ignorando el orden', () => {
    for (let i = 0; i < 50; i++) {
      const p = nextPair(['a', 'b', 'c'], [['b', 'a'], ['a', 'c']])!
      expect(key(p)).toBe('b-c')
    }
  })

  it('recorre los 3 pares y devuelve null al completarlos', () => {
    const voted: [string, string][] = []
    for (let i = 0; i < 3; i++) voted.push(nextPair(['a', 'b', 'c'], voted)!)
    expect(new Set(voted.map(key)).size).toBe(3)
    expect(nextPair(['a', 'b', 'c'], voted)).toBeNull()
  })
})
