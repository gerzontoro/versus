import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import { useTitle } from '../lib/useTitle'

type Item = { id: string; question: string }

export default function Home() {
  const [items, setItems] = useState<Item[] | null>(null)
  const [failed, setFailed] = useState(false)

  useTitle()

  useEffect(() => {
    supabase
      .from('versus')
      .select('id, question')
      .order('created_at', { ascending: false })
      .limit(30)
      .then(({ data, error }) => (error ? setFailed(true) : setItems(data)))
  }, [])

  return (
    <section className="home-page">
      <div className="hero">
        <p className="eyebrow">MENOS DUDAS. MEJORES DECISIONES.</p>
        <p className="hero-copy">Dos opciones. Un duelo a la vez. La comunidad decide y el ranking se actualiza en vivo.</p>
        <a className="button primary hero-cta" href="#/nuevo">
          Crear un versus <span aria-hidden="true">↗</span>
        </a>
      </div>
      <div className="section-heading home-section-heading">
        <div>
          <p className="eyebrow">PARTICIPA</p>
          <h2>Vota ahora</h2>
        </div>
        <span className="ranking-count">Últimos 30</span>
      </div>
      {failed ? (
        <p role="alert" className="feedback">No se pudo cargar la lista. Recarga la página.</p>
      ) : !items ? (
        <p role="status" className="loading-state">Cargando versus…</p>
      ) : items.length === 0 ? (
        <div className="empty-state">
          <p>Todavía no hay versus.</p>
          <span>¡Anímate a crear el primero!</span>
        </div>
      ) : (
        <ul className="home-list" role="list">
          {items.map((v) => (
            <li key={v.id}>
              <a className="home-card" href={`#/v/${v.id}`}>
                <span>{v.question}</span>
                <span className="home-card-arrow" aria-hidden="true">↗</span>
              </a>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
