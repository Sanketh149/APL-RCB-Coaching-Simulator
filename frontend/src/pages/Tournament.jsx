import { useState, useEffect } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import MeritBadge from '../components/MeritBadge'
import LoadingSpinner from '../components/LoadingSpinner'
import client from '../api/client'

function LeaderboardRow({ rank, name, score, isMe }) {
  return (
    <div style={{
      display: 'grid',
      gridTemplateColumns: '40px 1fr 70px',
      alignItems: 'center',
      gap: '0.625rem',
      padding: '0.625rem 1.25rem',
      borderBottom: '1px solid var(--line)',
      background: isMe ? 'rgba(212,165,32,0.05)' : 'transparent',
    }}>
      <div style={{
        fontFamily: 'var(--font-display)', fontWeight: 900,
        fontSize: '0.8rem', letterSpacing: '0.08em',
        color: rank === 1 ? 'var(--gold)' : rank <= 3 ? '#f87171' : 'var(--t3)',
        textAlign: 'center',
      }}>
        #{rank}
      </div>
      <div style={{
        fontFamily: 'var(--font-display)', fontWeight: 700,
        fontSize: '0.85rem', letterSpacing: '0.04em', textTransform: 'uppercase',
        color: isMe ? 'var(--gold)' : 'var(--t1)',
      }}>
        {name}
        {isMe && <span style={{ fontSize: '0.6rem', color: 'var(--gold)', marginLeft: 6 }}>YOU</span>}
      </div>
      <div style={{ textAlign: 'center' }}>
        <MeritBadge score={score} size="sm" />
      </div>
    </div>
  )
}

export default function Tournament() {
  const { user } = useAuth()
  const navigate = useNavigate()

  const [tournament, setTournament] = useState(null)
  const [leaderboard, setLeaderboard] = useState([])
  const [loading, setLoading] = useState(true)
  const [lbLoading, setLbLoading] = useState(false)
  const [error, setError] = useState('')
  const [submittedScenarios, setSubmittedScenarios] = useState({})

  useEffect(() => {
    const load = async () => {
      setLoading(true)
      setError('')
      try {
        const r = await client.get('/tournament/current')
        setTournament(r.data)
        // Check entries for current user to mark submitted scenarios
        if (r.data && r.data.id) {
          setLbLoading(true)
          try {
            const lb = await client.get(`/tournament/${r.data.week_number}/leaderboard`)
            const lbData = lb.data
            setLeaderboard(Array.isArray(lbData) ? lbData : Array.isArray(lbData?.entries) ? lbData.entries : [])
          } catch { /* ignore */ } finally { setLbLoading(false) }
          // check submitted
          try {
            const userEntries = r.data.user_entries || []
            const ids = Object.fromEntries(userEntries.map(e => [String(e.scenario_id), true]))
            setSubmittedScenarios(ids)
          } catch { /* ignore */ }
        }
      } catch {
        setError('No active tournament at the moment. Check back soon!')
      } finally {
        setLoading(false)
      }
    }
    load()
  }, [])

  const phase = (s) => {
    const p = (s?.match_phase || s?.phase || '').toLowerCase()
    if (p.includes('power')) return { cls: 'phase-pp', label: 'Powerplay' }
    if (p.includes('death')) return { cls: 'phase-death', label: 'Death' }
    return { cls: 'phase-mid', label: 'Middle' }
  }

  return (
    <div className="page">
      {/* Header */}
      <div style={{ background: 'var(--bg-1)', borderBottom: '1px solid var(--line)' }}>
        <div className="wrap" style={{ padding: '1.75rem 1.25rem' }}>
          <div className="eyebrow" style={{ marginBottom: '0.375rem' }}>Weekly Challenge</div>
          <div className="display-lg" style={{ color: 'var(--t1)' }}>
            {tournament?.title || 'Tournament'}
          </div>
          {tournament?.week_number && (
            <div style={{ fontFamily: 'var(--font-display)', fontSize: '0.75rem', color: 'var(--t3)', marginTop: '0.25rem', letterSpacing: '0.06em' }}>
              WEEK {tournament.week_number} · {tournament.total_entries ?? 0} ENTRIES
            </div>
          )}
        </div>
        <div style={{ height: 1, background: 'linear-gradient(90deg, var(--gold), transparent)' }} />
      </div>

      <div className="wrap" style={{ paddingTop: '1.75rem', paddingBottom: '2.5rem', maxWidth: 900 }}>
        {loading ? (
          <div style={{ display: 'flex', justifyContent: 'center', padding: '6rem 0' }}>
            <LoadingSpinner size="xl" text="Loading tournament" />
          </div>
        ) : error ? (
          <div style={{ textAlign: 'center', padding: '4rem 1rem' }}>
            <div className="eyebrow" style={{ color: 'var(--gold)', marginBottom: '0.75rem' }}>No Active Tournament</div>
            <p style={{ color: 'var(--t3)', fontSize: '0.875rem' }}>{error}</p>
            <Link to="/play" className="btn btn-primary" style={{ marginTop: '1.25rem', display: 'inline-flex' }}>
              Play Regular Match
            </Link>
          </div>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.25rem' }}>

            {/* Left: scenarios */}
            <div>
              <div className="eyebrow" style={{ marginBottom: '0.875rem' }}>Tournament Scenarios</div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.625rem' }}>
                {(tournament?.scenarios || []).map((sc, i) => {
                  const ph = phase(sc)
                  const done = !!submittedScenarios[String(sc.id)]
                  return (
                    <div key={sc.id || i} className={`panel au d${Math.min(i + 1, 4)}`} style={{ padding: '0.875rem 1.125rem' }}>
                      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '0.75rem' }}>
                        <div style={{ flex: 1, minWidth: 0 }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.4rem' }}>
                            <span className={`phase-tag ${ph.cls}`}>{ph.label}</span>
                            {done && (
                              <span style={{
                                background: 'rgba(74,222,128,0.1)', color: '#4ade80',
                                border: '1px solid rgba(74,222,128,0.3)',
                                borderRadius: 3, padding: '0.1rem 0.4rem',
                                fontFamily: 'var(--font-display)', fontWeight: 700,
                                fontSize: '0.6rem', letterSpacing: '0.1em',
                              }}>
                                ✓ SUBMITTED
                              </span>
                            )}
                          </div>
                          <p style={{
                            fontSize: '0.8rem', color: 'var(--t2)', lineHeight: 1.5,
                            display: '-webkit-box', WebkitLineClamp: 2,
                            WebkitBoxOrient: 'vertical', overflow: 'hidden',
                          }}>
                            {sc.situation_description || sc.situation || sc.description || 'Match Scenario'}
                          </p>
                        </div>
                        {!done ? (
                          <Link
                            to={`/tournament/play/${sc.id}?tournament_id=${tournament.id}`}
                            className="btn btn-primary"
                            style={{ fontSize: '0.72rem', padding: '0.35rem 0.75rem', flexShrink: 0, whiteSpace: 'nowrap' }}
                          >
                            Play
                          </Link>
                        ) : (
                          <button className="btn btn-ghost" disabled style={{ fontSize: '0.72rem', padding: '0.35rem 0.75rem', flexShrink: 0, opacity: 0.5 }}>
                            Done
                          </button>
                        )}
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>

            {/* Right: leaderboard */}
            <div>
              <div className="eyebrow" style={{ marginBottom: '0.875rem' }}>Leaderboard</div>
              <div className="panel au d1">
                <div className="panel-head">
                  <div className="caps" style={{ fontSize: '0.75rem', color: 'var(--t2)' }}>Week {tournament?.week_number} Rankings</div>
                </div>
                {lbLoading ? (
                  <div style={{ padding: '2.5rem', display: 'flex', justifyContent: 'center' }}>
                    <LoadingSpinner size="md" />
                  </div>
                ) : leaderboard.length === 0 ? (
                  <div style={{ padding: '2.5rem 1.25rem', textAlign: 'center', fontFamily: 'var(--font-display)', fontSize: '0.75rem', color: 'var(--t3)', letterSpacing: '0.1em' }}>
                    No entries yet
                  </div>
                ) : (
                  <>
                    <div style={{
                      display: 'grid', gridTemplateColumns: '40px 1fr 70px',
                      padding: '0.4rem 1.25rem',
                      borderBottom: '1px solid var(--line)',
                      background: 'var(--bg-0)',
                    }}>
                      {['#', 'Player', 'Score'].map((h, i) => (
                        <div key={h} className="eyebrow" style={{ textAlign: i === 2 ? 'center' : i === 0 ? 'center' : 'left' }}>{h}</div>
                      ))}
                    </div>
                    {leaderboard.map((entry, i) => (
                      <LeaderboardRow
                        key={i}
                        rank={i + 1}
                        name={entry.display_name}
                        score={entry.merit_score ?? entry.total_score}
                        isMe={user && entry.display_name === user.display_name}
                      />
                    ))}
                  </>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
