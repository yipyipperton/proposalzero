export function proposalFilename(clientCompany: string, title: string): string {
  const parts = [clientCompany, title]
    .map((part) => part.trim())
    .filter(Boolean)
    .join(' ')
  const slug = parts
    .normalize('NFKD')
    .replace(/[^\w\s-]/g, '')
    .trim()
    .replace(/[\s_]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
  const base = slug || 'Proposal'
  return `${base.slice(0, 80)}.pdf`
}

export function jsonFilename(title: string): string {
  const slug = title
    .trim()
    .replace(/[^\w\s-]/g, '')
    .replace(/\s+/g, '-')
    .slice(0, 60)
  return `${slug || 'proposal'}.json`
}
