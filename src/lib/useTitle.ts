import { useEffect } from 'react'

export function useTitle(page?: string | null) {
  useEffect(() => {
    document.title = page ? `${page} · Versus` : 'Versus · Decide en duelos con ranking en vivo'
  }, [page])
}
