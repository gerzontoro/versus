import { useEffect, useState } from 'react'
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
  const id = hash.match(/^#\/v\/([\w-]+)$/)?.[1]

  return (
    <main>
      <h1>
        <a href="#/">Versus</a>
      </h1>
      {id ? <Versus key={id} id={id} /> : hash === '#/nuevo' ? <Create /> : <Home />}
    </main>
  )
}
