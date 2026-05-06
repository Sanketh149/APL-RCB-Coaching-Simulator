export default function MeritBadge({ score, size = 'md', showLabel = true }) {
  const s = typeof score === 'number' ? score : parseFloat(score) || 0
  const cls = s >= 70 ? 'merit-great' : s >= 40 ? 'merit-ok' : 'merit-poor'
  const label = s >= 70 ? 'Excellent' : s >= 40 ? 'Good' : 'Poor'
  const fs = { sm: '0.8rem', md: '0.875rem', lg: '1.1rem', xl: '1.75rem' }[size] ?? '0.875rem'

  return (
    <span className={`merit ${cls}`} style={{ fontSize: fs }}>
      {s.toFixed(1)}
      {showLabel && <span style={{ fontWeight: 600, fontSize: `calc(${fs} * 0.82)`, opacity: 0.85 }}>{label}</span>}
    </span>
  )
}
