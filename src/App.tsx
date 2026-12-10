import { useEffect, useState } from 'react'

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
  const id = hash.match(/^#\/v\/([\w-]+)$/)?.[1]

  return (
    <main>
      <h1>
        <a href="#/">Versus</a>
      </h1>
      {id ? <p>Versus {id}</p> : hash === '#/nuevo' ? <p>Crear versus (pronto)</p> : <p>Duelos de a dos con ranking en vivo.</p>}
    </main>
  )
}
