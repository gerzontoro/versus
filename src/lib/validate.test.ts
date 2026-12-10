import { describe, expect, it } from 'vitest'
import { validate } from './validate'

describe('validate', () => {
  it('acepta una pregunta con 2 a 8 opciones distintas', () => {
    expect(validate('¿Cuál?', ['A', 'B'])).toBeNull()
  })

  it('rechaza pregunta corta, vacías, repetidas y cantidades fuera de rango', () => {
    expect(validate(' a ', ['A', 'B'])).toMatch(/pregunta/)
    expect(validate('¿Cuál?', ['A', '  '])).toMatch(/vacías/)
    expect(validate('¿Cuál?', ['Sí', ' sí '])).toMatch(/repetidas/)
    expect(validate('¿Cuál?', ['A'])).toMatch(/2 a 8/)
    expect(validate('¿Cuál?', [...'123456789'])).toMatch(/2 a 8/)
  })
})
