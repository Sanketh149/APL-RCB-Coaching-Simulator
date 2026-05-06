export default function LoadingSpinner({ size = 'md', text = '' }) {
  const px = { sm: 18, md: 26, lg: 36, xl: 48 }[size] ?? 26
  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '0.5rem' }}>
      <svg width={px} height={px} viewBox="0 0 32 32" className="spin" style={{ flexShrink: 0 }}>
        <circle cx="16" cy="16" r="12" fill="none" stroke="rgba(200,0,30,0.12)" strokeWidth="3" />
        <path d="M16 4 A12 12 0 0 1 28 16" fill="none" stroke="var(--red)" strokeWidth="3" strokeLinecap="butt" />
      </svg>
      {text && <span style={{ fontFamily: 'var(--font-display)', fontSize: '0.7rem', letterSpacing: '0.1em', textTransform: 'uppercase', color: 'var(--t3)' }}>{text}</span>}
    </div>
  )
}
