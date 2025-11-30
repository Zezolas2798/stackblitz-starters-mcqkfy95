export function formatDateUTC(dateString: string | null) {
  if (!dateString) return 'N/A'
  
  // Cria a data
  const date = new Date(dateString)
  
  // Formata forçando o Timezone UTC, ignorando o horário do Brasil
  return date.toLocaleDateString('pt-BR', {
    timeZone: 'UTC',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric' // Agora aparecerá o ano (aaaa)
  })
}