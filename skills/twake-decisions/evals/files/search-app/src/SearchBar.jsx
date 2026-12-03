import React, { useState } from 'react'

import { useSearch } from './useSearch'

export const SearchBar = () => {
  const [query, setQuery] = useState('')
  const results = useSearch(query)

  return (
    <div>
      <input
        type="search"
        value={query}
        onChange={event => setQuery(event.target.value)}
        data-testid="search-input"
      />
      <ul data-testid="search-results">
        {results.map(result => (
          <li key={result.id}>{result.title}</li>
        ))}
      </ul>
    </div>
  )
}
