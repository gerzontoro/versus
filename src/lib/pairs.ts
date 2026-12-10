export type Pair = [string, string]

const key = (a: string, b: string) => (a < b ? `${a}|${b}` : `${b}|${a}`)

/** Un par al azar que aún no se ha votado, o null si no queda ninguno. */
export function nextPair(optionIds: string[], voted: Pair[]): Pair | null {
  const done = new Set(voted.map(([a, b]) => key(a, b)))
  const pending: Pair[] = []
  optionIds.forEach((a, i) => {
    for (const b of optionIds.slice(i + 1)) if (!done.has(key(a, b))) pending.push([a, b])
  })
  if (pending.length === 0) return null
  const [a, b] = pending[Math.floor(Math.random() * pending.length)]
  return Math.random() < 0.5 ? [a, b] : [b, a]
}
