import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from 'react'
import { nextPair, type Pair } from '../lib/pairs'
import { ensureSession, supabase } from '../lib/supabase'
import { useTitle } from '../lib/useTitle'

type Option = { id: string; label: string; rating: number; wins: number; ordinal: number }

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

export default function Versus({ id }: { id: string }) {
  const [question, setQuestion] = useState<string | null>(null)
  const [options, setOptions] = useState<Option[]>([])
  const [voted, setVoted] = useState<Pair[] | null>(null)
  const [status, setStatus] = useState<'loading' | 'ready' | 'missing' | 'failed'>('loading')
  const [problem, setProblem] = useState<'session' | 'vote' | null>(null)
  const [busy, setBusy] = useState(false)
  const [copied, setCopied] = useState(false)
  const lock = useRef(false)
  const done = useRef<HTMLParagraphElement>(null)
  const hasVoted = useRef(false)
  useTitle(status === 'missing' ? 'No existe' : question)

  const loadOptions = useCallback(async () => {
    const { data, error } = await supabase.from('options').select('id, label, rating, wins, ordinal').eq('versus_id', id)
    if (error) throw error
    setOptions(data)
  }, [id])

  useEffect(() => {
    async function load() {
      if (!UUID.test(id)) return setStatus('missing')
      const { data, error } = await supabase.from('versus').select('question').eq('id', id).maybeSingle()
      if (error) throw error
      if (!data) return setStatus('missing')
      setQuestion(data.question)
      await loadOptions()
      // Sin sesión todavía no hay votos propios; se crea recién al primer voto.
      const { data: auth } = await supabase.auth.getSession()
      let mine: Pair[] = []
      if (auth.session) {
        const votes = await supabase.from('votes').select('winner_id, loser_id').eq('versus_id', id)
        if (votes.error) throw votes.error
        mine = votes.data.map((v) => [v.winner_id, v.loser_id])
      }
      setVoted(mine)
      setStatus('ready')
    }
    load().catch(() => setStatus('failed'))
  }, [id, loadOptions])

  useEffect(() => {
    const channel = supabase
      .channel(`options-${id}`)
      .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'options', filter: `versus_id=eq.${id}` }, (payload) => {
        const next = payload.new as Option
        setOptions((current) => current.map((o) => (o.id === next.id ? next : o)))
      })
      // Al (re)conectar, trae lo que se haya movido mientras tanto.
      .subscribe((s) => {
        if (s === 'SUBSCRIBED') loadOptions().catch(() => {})
      })
    return () => {
      supabase.removeChannel(channel)
    }
  }, [id, loadOptions])

  // El duelo cambia solo al votar, no cuando se mueve el ranking.
  const ids = options.map((o) => o.id).sort().join()
  const pair = useMemo(() => (voted && ids ? nextPair(ids.split(','), voted) : null), [ids, voted])

  // Al terminar, los botones desaparecen: el foco pasa al mensaje final.
  useEffect(() => {
    if (hasVoted.current && !pair) done.current?.focus()
  }, [pair])

  async function vote(winner: string, loser: string) {
    if (lock.current) return
    lock.current = true
    setBusy(true)
    setProblem(null)
    try {
      try {
        await ensureSession()
      } catch {
        return setProblem('session')
      }
      const { error } = await supabase.rpc('cast_vote', { p_winner: winner, p_loser: loser })
      // 23505: ese duelo ya estaba votado; se pasa al siguiente.
      if (error && error.code !== '23505') return setProblem('vote')
      hasVoted.current = true
      setVoted((v) => [...(v ?? []), [winner, loser]])
      loadOptions().catch(() => {})
    } finally {
      lock.current = false
      setBusy(false)
    }
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(location.href)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      prompt('Copia este link:', location.href)
    }
  }

  if (status === 'loading') return <p role="status">Cargando…</p>
  if (status === 'failed') return <p role="alert">No se pudo cargar. Recarga la página.</p>
  if (status === 'missing')
    return (
      <>
        <p>Este versus no existe.</p>
        <a className="button" href="#/">
          Ir al inicio
        </a>
      </>
    )

  const total = (options.length * (options.length - 1)) / 2
  const byId = new Map(options.map((o) => [o.id, o]))
  const ranking = [...options].sort((a, b) => b.rating - a.rating || a.ordinal - b.ordinal)
  // Ancho de la barra: relativo al rango actual, con un mínimo visible.
  const min = Math.min(...options.map((o) => o.rating)) - 30
  const max = Math.max(...options.map((o) => o.rating))
  const share = (rating: number) => Math.round(((rating - min) / (max - min)) * 100)

  return (
    <>
      <h2>{question}</h2>
      <p className="progress" role="status">
        {pair && (
          <>
            Duelo {(voted?.length ?? 0) + 1} de {total}
            <span className="sr-only">
              : {byId.get(pair[0])?.label} contra {byId.get(pair[1])?.label}
            </span>
          </>
        )}
      </p>
      {pair ? (
        <div className="duel" role="group" aria-label="Elige una opción">
          {/* La clave es la posición para que el foco no se pierda al cambiar de duelo. */}
          {pair.map((optionId, i) => (
            <button key={i} className="choice" aria-disabled={busy} onClick={() => vote(optionId, pair[1 - i])}>
              {byId.get(optionId)?.label}
            </button>
          ))}
          <span aria-hidden="true">VS</span>
        </div>
      ) : (
        <p ref={done} tabIndex={-1}>
          ¡Listo! Ya votaste todos los duelos. Así va el ranking.
        </p>
      )}
      {problem && (
        <p role="alert">
          {problem === 'session'
            ? 'No pudimos iniciar tu sesión para votar. Espera unos segundos y toca de nuevo.'
            : 'No se pudo registrar el voto. Toca de nuevo.'}
        </p>
      )}
      <h3>Ranking en vivo</h3>
      <ol role="list">
        {ranking.map((o) => (
          <li key={o.id} style={{ '--w': `${share(o.rating)}%` } as CSSProperties}>
            <span className="name">{o.label}</span>
            <strong>
              {Math.round(o.rating)}
              <span className="sr-only"> puntos{o.rating > 1000 ? ', sobre el inicial' : o.rating < 1000 ? ', bajo el inicial' : ''}</span>
              <span aria-hidden="true">{o.rating > 1000 ? ' ▲' : o.rating < 1000 ? ' ▼' : ''}</span>
            </strong>
          </li>
        ))}
      </ol>
      <button onClick={copy}>{copied ? '¡Link copiado!' : 'Copiar link'}</button>
      <span className="sr-only" role="status">
        {copied ? 'Link copiado' : ''}
      </span>
      <a className="button" href="#/">
        Ver más versus
      </a>
    </>
  )
}
