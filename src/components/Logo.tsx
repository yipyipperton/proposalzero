export function Logo({ compact = false }: { compact?: boolean }) {
  return (
    <span className="brand">
      <svg className="brand-mark" viewBox="0 0 64 64" aria-hidden="true">
        <rect width="64" height="64" rx="14" fill="#18181B" />
        <rect x="16" y="12" width="28" height="36" rx="3" fill="#FAFAF9" />
        <rect x="21" y="20" width="18" height="2.5" rx="1" fill="#18181B" />
        <rect x="21" y="26" width="14" height="2.5" rx="1" fill="#71717A" />
        <rect x="21" y="32" width="16" height="2.5" rx="1" fill="#71717A" />
        <circle cx="44" cy="44" r="12" fill="#4F46E5" />
        <path
          d="M39.2 44.2c0-3.1 2-5.2 4.8-5.2s4.8 2.1 4.8 5.2-2 5.2-4.8 5.2-4.8-2.1-4.8-5.2Zm2.3 0c0 1.8.9 3 2.5 3s2.5-1.2 2.5-3-.9-3-2.5-3-2.5 1.2-2.5 3Z"
          fill="#FAFAF9"
        />
      </svg>
      {compact ? <span className="sr-only">ProposalZero</span> : <span>ProposalZero</span>}
    </span>
  )
}

export function GithubIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true" fill="currentColor">
      <path d="M12 2a10 10 0 0 0-3.16 19.49c.5.09.68-.22.68-.48v-1.7c-2.78.6-3.37-1.34-3.37-1.34-.45-1.16-1.11-1.47-1.11-1.47-.91-.62.07-.61.07-.61 1 .07 1.53 1.03 1.53 1.03.9 1.53 2.36 1.09 2.94.83.09-.65.35-1.09.63-1.34-2.22-.25-4.56-1.11-4.56-4.95 0-1.09.39-1.99 1.03-2.69-.1-.25-.45-1.27.1-2.65 0 0 .84-.27 2.75 1.02A9.56 9.56 0 0 1 12 6.8c.85 0 1.71.11 2.51.33 1.91-1.29 2.75-1.02 2.75-1.02.55 1.38.2 2.4.1 2.65.64.7 1.03 1.6 1.03 2.69 0 3.85-2.34 4.7-4.57 4.95.36.31.68.92.68 1.86v2.76c0 .26.18.58.69.48A10 10 0 0 0 12 2Z" />
    </svg>
  )
}
