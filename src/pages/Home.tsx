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
    <>
      <p>Pon tus opciones a pelear de a dos y mira el ranking en vivo.</p>
      <a className="button primary" href="#/nuevo">
        Crear versus
      </a>
      <h2>Vota ahora</h2>
      {failed ? (
        <p role="alert">No se pudo cargar la lista. Recarga la página.</p>
      ) : !items ? (
        <p role="status">Cargando…</p>
      ) : items.length === 0 ? (
        <p>Todavía no hay versus. ¡Crea el primero!</p>
      ) : (
        <ul role="list">
          {items.map((v) => (
            <li key={v.id}>
              <a className="button" href={`#/v/${v.id}`}>
                {v.question}
              </a>
            </li>
          ))}
        </ul>
      )}
    </>
  )
}
