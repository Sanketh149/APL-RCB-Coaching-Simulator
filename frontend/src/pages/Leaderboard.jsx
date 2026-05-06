import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import LoadingSpinner from '../components/LoadingSpinner'
import client from '../api/client'

const MEDAL = {
  1: { sym: '#1', color: 'var(--gold)', border: 'rgba(212,165,32,0.3)' },
  2: { sym: '#2', color: '#B0B0C0',     border: 'rgba(176,176,192,0.2)' },
  3: { sym: '#3', color: '#A07040',     border: 'rgba(160,112,64,0.2)' },
}

export default function Leaderboard() {
  const { user } = useAuth()
  const [entries, setEntries] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    client.get('/leaderboard/').then(r => setEntries(r.data)).catch(() => setError('Failed to load rankings.')).finally(() => setLoading(false))
  }, [])

  const isMe = e => user && (e.display_name === user.display_name || e.user_id === user.id)

  return (
    <div className="page">

      {/* Header */}
      <div style={{ background: 'var(--bg-1)', borderBottom: '1px solid var(--line)' }}>
        <div className="wrap" style={{ padding: '1.75rem 1.25rem' }}>
          <div className="eyebrow" style={{ marginBottom: '0.375rem' }}>Global Rankings</div>
          <div className="display-lg" style={{ color: 'var(--t1)' }}>Leaderboard</div>
        </div>
        <div style={{ height: 1, background: 'linear-gradient(90deg, var(--gold), transparent)' }} />
      </div>

      <div className="wrap" style={{ maxWidth: 860, paddingTop: '1.75rem', paddingBottom: '2.5rem' }}>

        {/* Top 3 */}
        {!loading && entries.length >= 3 && (
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1.1fr 1fr', gap: '0.75rem', marginBottom: '2rem', alignItems: 'end' }} className="au">
            {[entries[1], entries[0], entries[2]].map((e, i) => {
              const rank = i === 1 ? 1 : i === 0 ? 2 : 3
              const m = MEDAL[rank]
              const isFirst = rank === 1
              return (
                <div key={rank} style={{
                  background: 'var(--bg-2)',
                  border: `1px solid ${m.border}`,
                  borderTop: `2px solid ${m.color}`,
                  borderRadius: 'var(--r-lg)',
                  padding: isFirst ? '1.5rem 1rem' : '1.25rem 1rem',
                  textAlign: 'center',
                }}>
                  <div className="stat-num" style={{ fontSize: '0.7rem', letterSpacing: '0.14em', color: m.color, marginBottom: '0.5rem', textTransform: 'uppercase', fontFamily: 'var(--font-display)', fontWeight: 700 }}>
                    {m.sym}
                  </div>
                  <div className="stat-num" style={{ fontSize: isFirst ? '2rem' : '1.625rem', color: m.color, marginBottom: '0.25rem' }}>
                    {e?.total_merit_score?.toFixed(1)}
                  </div>
                  <div style={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: '0.8rem', color: isMe(e) ? '#f87171' : 'var(--t1)', textTransform: 'uppercase', letterSpacing: '0.04em', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                    {e?.display_name}
                  </div>
                  <div style={{ fontFamily: 'var(--font-display)', fontSize: '0.65rem', color: 'var(--t3)', letterSpacing: '0.06em', marginTop: 3 }}>
                    {e?.decisions_count} decisions
                  </div>
                </div>
              )
            })}
          </div>
        )}

        {/* Full table */}
        <div className="panel au d2">
          {/* Col headers */}
          <div style={{
            display: 'grid', gridTemplateColumns: '44px 1fr 110px 70px 70px',
            padding: '0.6rem 1.25rem',
            borderBottom: '1px solid var(--line)',
            background: 'var(--bg-1)',
          }}>
            {['Rank', 'Player', 'Merit', 'Games', 'Avg'].map((h, i) => (
              <div key={h} className="eyebrow" style={{ textAlign: i > 1 ? 'right' : 'left' }}>{h}</div>
            ))}
          </div>

          {loading ? (
            <div style={{ display: 'flex', justifyContent: 'center', padding: '4rem' }}>
              <LoadingSpinner size="lg" text="Loading rankings" />
            </div>
          ) : error ? (
            <div style={{ textAlign: 'center', padding: '3rem', fontSize: '0.875rem', color: '#f87171' }}>{error}</div>
          ) : entries.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '3rem' }}>
              <div className="eyebrow" style={{ marginBottom: '0.5rem' }}>No entries yet</div>
              <Link to="/play" className="btn btn-primary" style={{ fontSize: '0.8rem', padding: '0.625rem 1.25rem' }}>Be the First</Link>
            </div>
          ) : (
            entries.map((entry, idx) => {
              const rank = entry.rank || idx + 1
              const medal = MEDAL[rank]
              const me = isMe(entry)
              const avgC = (entry.avg_merit_score ?? 0) >= 70 ? '#4ade80' : (entry.avg_merit_score ?? 0) >= 40 ? '#fbbf24' : '#f87171'
              return (
                <div key={idx} className={`trow${me ? ' me' : ''}`} style={{ gridTemplateColumns: '44px 1fr 110px 70px 70px' }}>
                  <div>
                    {medal
                      ? <span className="stat-num" style={{ fontSize: '0.85rem', color: medal.color }}>{medal.sym}</span>
                      : <span style={{ fontFamily: 'var(--font-display)', fontSize: '0.75rem', color: 'var(--t3)', fontWeight: 700 }}>#{rank}</span>}
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.625rem' }}>
                    <div style={{
                      width: 26, height: 26, borderRadius: 3, flexShrink: 0,
                      background: me ? 'var(--red)' : 'var(--bg-3)',
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                      fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: '0.7rem',
                      color: me ? '#fff' : 'var(--t3)', textTransform: 'uppercase',
                    }}>
                      {(entry.display_name || '?')[0]}
                    </div>
                    <span style={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: '0.825rem', color: me ? '#f87171' : medal ? medal.color : 'var(--t1)', letterSpacing: '0.04em', textTransform: 'uppercase' }}>
                      {entry.display_name}
                      {me && <span style={{ fontSize: '0.65rem', fontWeight: 500, color: 'var(--t3)', marginLeft: 4, textTransform: 'none', letterSpacing: 0 }}>(you)</span>}
                    </span>
                  </div>
                  <div style={{ textAlign: 'right' }}>
                    <span className="stat-num" style={{ fontSize: '0.95rem', color: medal ? medal.color : 'var(--t1)' }}>
                      {entry.total_merit_score?.toFixed(1) ?? '—'}
                    </span>
                  </div>
                  <div style={{ textAlign: 'right', fontFamily: 'var(--font-display)', fontSize: '0.8rem', color: 'var(--t3)', fontWeight: 600 }}>
                    {entry.decisions_count ?? '—'}
                  </div>
                  <div style={{ textAlign: 'right' }}>
                    {entry.avg_merit_score != null
                      ? <span style={{ fontFamily: 'var(--font-display)', fontSize: '0.8rem', fontWeight: 700, color: avgC }}>{entry.avg_merit_score.toFixed(1)}</span>
                      : <span style={{ color: 'var(--t3)', fontSize: '0.75rem' }}>—</span>}
                  </div>
                </div>
              )
            })
          )}
        </div>

        <div style={{ textAlign: 'center', marginTop: '1.75rem' }}>
          <Link to="/play" className="btn btn-primary">Improve Your Rank</Link>
        </div>
      </div>
    </div>
  )
}
