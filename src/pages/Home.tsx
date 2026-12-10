import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'

type Item = { id: string; question: string }

export default function Home() {
  const [items, setItems] = useState<Item[] | null>(null)
  const [failed, setFailed] = useState(false)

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
        <p>Cargando…</p>
      ) : items.length === 0 ? (
        <p>Todavía no hay versus. ¡Crea el primero!</p>
      ) : (
        items.map((v) => (
          <a className="button" key={v.id} href={`#/v/${v.id}`}>
            {v.question}
          </a>
        ))
      )}
    </>
  )
}
