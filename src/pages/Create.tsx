import { useState, type FormEvent } from 'react'
import { ensureSession, supabase } from '../lib/supabase'
import { validate } from '../lib/validate'

export default function Create() {
  const [question, setQuestion] = useState('')
  const [options, setOptions] = useState(['', ''])
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  async function submit(e: FormEvent) {
    e.preventDefault()
    const invalid = validate(question, options)
    if (invalid) return setError(invalid)
    setBusy(true)
    setError(null)
    try {
      await ensureSession()
      const { data, error } = await supabase.rpc('create_versus', { p_question: question, p_options: options })
      if (error) throw error
      location.hash = `#/v/${data}`
    } catch {
      setError('No se pudo crear el versus. Inténtalo de nuevo.')
      setBusy(false)
    }
  }

  return (
    <form onSubmit={submit}>
      <h2>Nuevo versus</h2>
      <label>
        Pregunta
        <input value={question} maxLength={120} placeholder="¿Qué nombre le pongo a mi app?" onChange={(e) => setQuestion(e.target.value)} />
      </label>
      {options.map((value, i) => (
        <div className="row" key={i}>
          <input
            value={value}
            maxLength={40}
            aria-label={`Opción ${i + 1}`}
            placeholder={`Opción ${i + 1}`}
            onChange={(e) => setOptions(options.map((o, j) => (j === i ? e.target.value : o)))}
          />
          {options.length > 2 && (
            <button type="button" aria-label={`Quitar opción ${i + 1}`} onClick={() => setOptions(options.filter((_, j) => j !== i))}>
              ✕
            </button>
          )}
        </div>
      ))}
      {options.length < 8 && (
        <button type="button" onClick={() => setOptions([...options, ''])}>
          + Agregar opción
        </button>
      )}
      {error && <p role="alert">{error}</p>}
      <button className="primary" disabled={busy}>
        {busy ? 'Creando…' : 'Crear versus'}
      </button>
    </form>
  )
}
