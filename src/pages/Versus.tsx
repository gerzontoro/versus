import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from 'react'
import { nextPair, type Pair } from '../lib/pairs'
import { ensureSession, supabase } from '../lib/supabase'
import { useTitle } from '../lib/useTitle'

type Option = { id: string; label: string; rating: number; wins: number; ordinal: number }
type RealtimeStatus = 'connecting' | 'connected' | 'disconnected'

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

export default function Versus({ id }: { id: string }) {
  const [question, setQuestion] = useState<string | null>(null)
  const [options, setOptions] = useState<Option[]>([])
  const [voted, setVoted] = useState<Pair[] | null>(null)
  const [status, setStatus] = useState<'loading' | 'ready' | 'missing' | 'failed'>('loading')
  const [problem, setProblem] = useState<'session' | 'vote' | null>(null)
  const [busy, setBusy] = useState(false)
  const [copied, setCopied] = useState(false)
  const [realtimeStatus, setRealtimeStatus] = useState<RealtimeStatus>('connecting')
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
    let active = true
    async function load() {
      if (!UUID.test(id)) return setStatus('missing')
      const { data, error } = await supabase.from('versus').select('question').eq('id', id).maybeSingle()
      if (error) throw error
      if (!data) return setStatus('missing')
      setQuestion(data.question)
      await loadOptions()
      const { data: auth } = await supabase.auth.getSession()
      let mine: Pair[] = []
      if (auth.session) {
        const votes = await supabase.from('votes').select('winner_id, loser_id').eq('versus_id', id)
        if (votes.error) throw votes.error
        mine = votes.data.map((v) => [v.winner_id, v.loser_id])
      }
      if (!active) return
      setVoted(mine)
      setStatus('ready')
    }
    load().catch(() => {
      if (active) setStatus('failed')
    })
    return () => { active = false }
  }, [id, loadOptions])

  useEffect(() => {
    const channel = supabase
      .channel(`options-${id}`)
      .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'options', filter: `versus_id=eq.${id}` }, (payload) => {
        const next = payload.new as Option
        setOptions((current) => current.map((o) => (o.id === next.id ? next : o)))
      })
      .subscribe((s) => {
        if (s === 'SUBSCRIBED') {
          setRealtimeStatus('connected')
          loadOptions().catch(() => setRealtimeStatus('disconnected'))
        } else if (s === 'CHANNEL_ERROR' || s === 'TIMED_OUT' || s === 'CLOSED') {
          setRealtimeStatus('disconnected')
        }
      })
    return () => { supabase.removeChannel(channel) }
  }, [id, loadOptions])

  const ids = options.map((o) => o.id).sort().join()
  const pair = useMemo(() => (voted && ids ? nextPair(ids.split(','), voted) : null), [ids, voted])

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
        setProblem('session')
        return
      }
      const { error } = await supabase.rpc('cast_vote', { p_winner: winner, p_loser: loser })
      if (error && error.code !== '23505') {
        setProblem('vote')
        return
      }
      hasVoted.current = true
      setVoted((v) => [...(v ?? []), [winner, loser]])
      loadOptions().catch(() => setRealtimeStatus('disconnected'))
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
  if (status === 'missing') return (
    <>
      <p>Este versus no existe.</p>
      <a className="button" href="#/">Ir al inicio</a>
    </>
  )

  const total = (options.length * (options.length - 1)) / 2
  const byId = new Map(options.map((o) => [o.id, o]))
  const ranking = [...options].sort((a, b) => b.rating - a.rating || a.ordinal - b.ordinal)
  const min = Math.min(...options.map((o) => o.rating)) - 30
  const max = Math.max(...options.map((o) => o.rating))
  const share = (rating: number) => Math.round(((rating - min) / (max - min || 1)) * 100)

  return (
    <section className="versus-page">
      <div className="versus-heading">
        <p className="eyebrow">ELIGE TU FAVORITO</p>
        <h2>{question}</h2>
      </div>
      <div className="versus-meta">
        <p className="progress" role="status">
          {pair ? <>Duelo {(voted?.length ?? 0) + 1} de {total}<span className="sr-only">: {byId.get(pair[0])?.label} contra {byId.get(pair[1])?.label}</span></> : 'Todos los duelos completados'}
        </p>
        <span className={`connection connection--${realtimeStatus}`} role="status">
          <span aria-hidden="true" className="connection-dot" />
          {realtimeStatus === 'connected' ? 'Ranking en vivo' : realtimeStatus === 'connecting' ? 'Conectando…' : 'Actualización en pausa'}
        </span>
      </div>
      {pair ? (
        <div className="duel" role="group" aria-label="Elige una opción">
          {pair.map((optionId, i) => (
            <button key={i} type="button" className="choice" disabled={busy} onClick={() => vote(optionId, pair[1 - i])}>
              <span className="choice-label">{byId.get(optionId)?.label}</span>
              <span className="choice-hint">Elegir opción <span aria-hidden="true">↗</span></span>
            </button>
          ))}
          <span className="versus-mark" aria-hidden="true">VS</span>
        </div>
      ) : (
        <div className="completion">
          <span className="completion-icon" aria-hidden="true">✓</span>
          <p ref={done} tabIndex={-1}>¡Listo! Ya votaste todos los duelos. Así va el ranking.</p>
        </div>
      )}
      {problem && (
        <p className="feedback" role="alert">
          {problem === 'session'
            ? 'No pudimos iniciar tu sesión para votar. Espera unos segundos y toca de nuevo.'
            : 'No se pudo registrar el voto. Toca de nuevo.'}
        </p>
      )}
      <section className="ranking-section" aria-labelledby="ranking-title">
        <div className="section-heading">
          <div>
            <p className="eyebrow">RESULTADOS</p>
            <h3 id="ranking-title">Ranking en vivo</h3>
          </div>
          <span className="ranking-count">{options.length} opciones</span>
        </div>
        <ol className="ranking-list" role="list">
          {ranking.map((o, i) => (
            <li key={o.id} className={i === 0 ? 'ranking-item ranking-item--first' : 'ranking-item'} style={{ '--w': `${share(o.rating)}%` } as CSSProperties}>
              <span className="rank-number">{String(i + 1).padStart(2, '0')}</span>
              <span className="name">{o.label}</span>
              <strong className="rating">
                {Math.round(o.rating)}
                <span className="sr-only"> puntos{o.rating > 1000 ? ', sobre el inicial' : o.rating < 1000 ? ', bajo el inicial' : ''}</span>
                <span aria-hidden="true">{o.rating > 1000 ? ' ▲' : o.rating < 1000 ? ' ▼' : ''}</span>
              </strong>
            </li>
          ))}
        </ol>
      </section>
      <div className="actions">
        <button className="share-button" type="button" onClick={copy}>{copied ? '✓  ¡Link copiado!' : '↗  Compartir versus'}</button>
        <a className="button secondary-button" href="#/">Ver más versus</a>
      </div>
      <span className="sr-only" role="status">{copied ? 'Link copiado' : ''}</span>
    </section>
  )
}
