import { useEffect, useState } from 'react'

import { fetchResults } from './api'

export const useSearch = query => {
  const [results, setResults] = useState([])

  useEffect(() => {
    if (!query) {
      setResults([])
      return
    }
    let isCancelled = false
    fetchResults(query).then(fetched => {
      if (!isCancelled) setResults(fetched)
    })
    return () => {
      isCancelled = true
    }
  }, [query])

  return results
}
