import { useEffect, useRef, useState } from 'react'
import Create from './pages/Create'
import Home from './pages/Home'
import Versus from './pages/Versus'

function useHash() {
  const [hash, setHash] = useState(location.hash)
  useEffect(() => {
    const onChange = () => setHash(location.hash)
    addEventListener('hashchange', onChange)
    return () => removeEventListener('hashchange', onChange)
  }, [])
  return hash
}

export default function App() {
  const hash = useHash()
  const main = useRef<HTMLElement>(null)
  const previous = useRef(hash)

  // Al cambiar de pantalla, el foco vuelve al inicio del contenido.
  useEffect(() => {
    if (previous.current === hash) return
    previous.current = hash
    main.current?.focus()
  }, [hash])
  const id = hash.match(/^#\/v\/([\w-]+)$/)?.[1]

  return (
    <main ref={main} tabIndex={-1}>
      <h1>
        <a href="#/">Versus</a>
      </h1>
      {id ? <Versus key={id} id={id} /> : hash === '#/nuevo' ? <Create /> : <Home />}
    </main>
  )
}
