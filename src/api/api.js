export async function get(apiBaseUrl, endpoint) {
  const response = await fetch(`${apiBaseUrl}/${endpoint}`)

  if (!response.ok) {
    throw new Error('Erro ao obter os dados')
  }

  return await response.json()
}