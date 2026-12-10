/** Mismas reglas que create_versus; devuelve el error a mostrar o null. */
export function validate(question: string, options: string[]): string | null {
  const q = question.trim()
  const labels = options.map((o) => o.trim())
  if (q.length < 3 || q.length > 120) return 'La pregunta debe tener de 3 a 120 caracteres.'
  if (labels.length < 2 || labels.length > 8) return 'Debe haber de 2 a 8 opciones.'
  if (labels.some((l) => !l)) return 'No puede haber opciones vacías.'
  if (labels.some((l) => l.length > 40)) return 'Cada opción puede tener hasta 40 caracteres.'
  if (new Set(labels.map((l) => l.toLowerCase())).size !== labels.length) return 'Hay opciones repetidas.'
  return null
}
