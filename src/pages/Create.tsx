import { useRef, useState, type FormEvent } from 'react'
import { ensureSession, supabase } from '../lib/supabase'
import { useTitle } from '../lib/useTitle'
import { validate } from '../lib/validate'

export default function Create() {
  const [question, setQuestion] = useState('')
  const [options, setOptions] = useState(['', ''])
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  const form = useRef<HTMLFormElement>(null)
  useTitle('Nuevo versus')

  /** Lleva el foco al primer campo con problema. */
  function focusInvalid() {
    const labels = options.map((o) => o.trim().toLowerCase())
    const bad = labels.findIndex((l, i) => !l || labels.indexOf(l) !== i)
    const q = question.trim().length
    const field = q < 3 || q > 120 ? 0 : Math.max(bad, 0) + 1
    form.current?.querySelectorAll('input')[field]?.focus()
  }

  async function submit(e: FormEvent) {
    e.preventDefault()
    const invalid = validate(question, options)
    if (invalid) {
      focusInvalid()
      return setError(invalid)
    }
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
    <form ref={form} onSubmit={submit} noValidate>
      <h2>Nuevo versus</h2>
      <label>
        Pregunta
        <input value={question} required aria-describedby={error ? 'error' : undefined} maxLength={120} placeholder="¿Qué nombre le pongo a mi app?" onChange={(e) => setQuestion(e.target.value)} />
      </label>
      <fieldset>
        <legend>Opciones (de 2 a 8)</legend>
        {options.map((value, i) => (
          <div className="row" key={i}>
            <label>
              Opción {i + 1}
              <input
                value={value}
                maxLength={40}
                required
                aria-describedby={error ? 'error' : undefined}
                onChange={(e) => setOptions(options.map((o, j) => (j === i ? e.target.value : o)))}
              />
            </label>
            {options.length > 2 && (
              <button type="button" aria-label={`Quitar opción ${i + 1}`} onClick={() => setOptions(options.filter((_, j) => j !== i))}>
                ✕
              </button>
            )}
          </div>
        ))}
      </fieldset>
      {options.length < 8 && (
        <button type="button" onClick={() => setOptions([...options, ''])}>
          + Agregar opción
        </button>
      )}
      {error && (
        <p role="alert" id="error">
          {error}
        </p>
      )}
      <button className="primary" disabled={busy}>
        {busy ? 'Creando…' : 'Crear versus'}
      </button>
    </form>
  )
}
