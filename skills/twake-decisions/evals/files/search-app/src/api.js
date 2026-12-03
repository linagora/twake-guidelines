export const fetchResults = async query => {
  const response = await fetch('/api/search?q=' + encodeURIComponent(query))
  return response.json()
}
