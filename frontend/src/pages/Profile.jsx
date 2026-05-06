import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import MeritBadge from '../components/MeritBadge'
import LoadingSpinner from '../components/LoadingSpinner'
import client from '../api/client'

const ALL_BADGES = ['powerplay_specialist', 'death_over_ace', 'tactical_genius', 'consistent_coach', 'century_club', 'on_fire']
const BADGE_LABELS = {
  powerplay_specialist: 'Powerplay Specialist',
  death_over_ace:       'Death Over Ace',
  tactical_genius:      'Tactical Genius',
  consistent_coach:     'Consistent Coach',
  century_club:         'Century Club',
  on_fire:              'On Fire',
}

const LEVELS = [
  { min: 500, label: 'Grand Master' },
  { min: 200, label: 'Expert Coach' },
  { min: 50,  label: 'Tactical Mind' },
  { min: 0,   label: 'Rising Coach' },
]

export default function Profile() {
  const { user } = useAuth()
  const [profile, setProfile] = useState(null)
  const [loading, setLoading] = useState(true)
  const [badgesData, setBadgesData] = useState(null)

  useEffect(() => {
    client.get('/profile/me').then(r => setProfile(r.data)).catch(() => setProfile(user)).finally(() => setLoading(false))
    client.get('/profile/badges').then(r => setBadgesData(r.data)).catch(() => {})
  }, [])

  const data = profile || user
  const decisions = profile?.recent_decisions || []
  const best = decisions.length ? Math.max(...decisions.map(d => d.merit_score || 0)) : null
  const level = LEVELS.find(l => (data?.total_merit_score || 0) >= l.min) || LEVELS[3]
  const fmt = iso => iso ? new Date(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : '—'

  return (
    <div className="page">

      {/* Header */}
      <div style={{ background: 'var(--bg-1)', borderBottom: '1px solid var(--line)' }}>
        <div className="wrap" style={{ padding: '1.75rem 1.25rem', maxWidth: 860 }}>
          <div className="eyebrow" style={{ marginBottom: '0.375rem' }}>Your Profile</div>
          <div className="display-lg" style={{ color: 'var(--t1)' }}>
            {data?.display_name || 'Coach'}
          </div>
          <div style={{ fontFamily: 'var(--font-display)', fontSize: '0.75rem', color: 'var(--t3)', marginTop: '0.25rem', letterSpacing: '0.06em' }}>
            {data?.email}
          </div>
        </div>
        <div style={{ height: 1, background: 'linear-gradient(90deg, var(--red), transparent)' }} />
      </div>

      <div className="wrap" style={{ maxWidth: 860, paddingTop: '1.75rem', paddingBottom: '2.5rem' }}>
        {loading ? (
          <div style={{ display: 'flex', justifyContent: 'center', padding: '5rem' }}>
            <LoadingSpinner size="lg" text="Loading profile" />
          </div>
        ) : (
          <>
            {/* KPI row */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: '0.75rem', marginBottom: '1.5rem' }} className="au">
              {[
                { label: 'Total Merit', value: data?.total_merit_score?.toFixed(1) ?? '0.0', color: 'var(--gold)' },
                { label: 'Decisions', value: data?.decisions_count ?? 0, color: 'var(--red)' },
                { label: 'Global Rank', value: data?.rank ? `#${data.rank}` : '—', color: '#4ade80' },
                { label: 'Avg Score', value: data?.avg_merit_score?.toFixed(1) ?? '—', color: '#60a5fa' },
              ].map((s, i) => (
                <div key={s.label} style={{
                  background: 'var(--bg-2)',
                  borderTop: `2px solid ${s.color}`,
                  borderRadius: 'var(--r-lg)',
                  padding: '1rem',
                  border: `1px solid ${s.color}18`,
                }}>
                  <div className="eyebrow" style={{ marginBottom: '0.5rem' }}>{s.label}</div>
                  <div className="stat-num" style={{ fontSize: '1.625rem', color: s.color }}>{s.value}</div>
                </div>
              ))}
            </div>

            {/* Level bar */}
            <div className="panel au d1" style={{ padding: '1rem 1.25rem', marginBottom: '1.5rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.625rem' }}>
                <div className="eyebrow">Coaching Level</div>
                <div style={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: '0.75rem', letterSpacing: '0.08em', textTransform: 'uppercase', color: 'var(--gold)' }}>
                  {level.label}
                </div>
              </div>
              <div style={{ background: 'var(--bg-0)', borderRadius: 2, height: 4, overflow: 'hidden' }}>
                <div style={{
                  height: '100%',
                  width: `${Math.min(((data?.total_merit_score || 0) / 500) * 100, 100)}%`,
                  background: 'linear-gradient(90deg, var(--red), var(--gold))',
                  transition: 'width 1.2s ease',
                  borderRadius: 2,
                }} />
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontFamily: 'var(--font-display)', fontSize: '0.65rem', color: 'var(--t3)', marginTop: '0.35rem', letterSpacing: '0.08em' }}>
                <span>0</span><span>500 pts · Grand Master</span>
              </div>
            </div>

            {/* Badges section */}
            <div className="panel au d2" style={{ marginBottom: '1.5rem' }}>
              <div className="panel-head" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <span className="caps" style={{ fontSize: '0.75rem', color: 'var(--t2)' }}>Badges</span>
                {badgesData && badgesData.current_streak >= 2 && (
                  <span style={{
                    display: 'flex', alignItems: 'center', gap: '0.35rem',
                    fontFamily: 'var(--font-display)', fontWeight: 700,
                    fontSize: '0.7rem', letterSpacing: '0.08em', textTransform: 'uppercase',
                    color: 'var(--gold)',
                  }}>
                    🔥 {badgesData.current_streak} streak
                  </span>
                )}
              </div>
              <div style={{ padding: '1rem 1.25rem', display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(160px, 1fr))', gap: '0.625rem' }}>
                {ALL_BADGES.map(b => {
                  const earned = badgesData ? (badgesData.badges || []).includes(b) : ((profile?.badges || user?.badges || []).includes(b))
                  return (
                    <div key={b} style={{
                      background: earned ? 'rgba(212,165,32,0.08)' : 'rgba(255,255,255,0.03)',
                      border: `1px solid ${earned ? 'rgba(212,165,32,0.5)' : 'rgba(255,255,255,0.1)'}`,
                      borderRadius: 6,
                      padding: '0.65rem 0.875rem',
                      display: 'flex', flexDirection: 'column', gap: '0.25rem',
                    }}>
                      <span style={{
                        fontFamily: 'var(--font-display)', fontWeight: 900,
                        fontSize: '0.7rem', letterSpacing: '0.12em', textTransform: 'uppercase',
                        color: earned ? 'var(--gold)' : 'rgba(255,255,255,0.35)',
                      }}>
                        {BADGE_LABELS[b]}
                      </span>
                      <span style={{ fontSize: '0.65rem', fontFamily: 'var(--font-display)', letterSpacing: '0.06em', color: earned ? '#4ade80' : 'rgba(255,255,255,0.2)' }}>
                        {earned ? '✓ Earned' : 'Locked'}
                      </span>
                    </div>
                  )
                })}
              </div>
            </div>

            {/* History table */}
            <div className="panel au d2">
              <div className="panel-head" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.625rem' }}>
                  <span className="caps" style={{ fontSize: '0.75rem', color: 'var(--t2)' }}>Decision History</span>
                  {decisions.length > 0 && (
                    <span style={{
                      background: 'var(--red-dim)', color: 'var(--red)', borderRadius: 3,
                      fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: '0.65rem',
                      letterSpacing: '0.06em', padding: '0.1rem 0.45rem',
                    }}>{decisions.length}</span>
                  )}
                </div>
                {best != null && (
                  <span style={{ fontFamily: 'var(--font-display)', fontSize: '0.7rem', color: 'var(--t3)', letterSpacing: '0.06em', fontWeight: 600 }}>
                    BEST <span style={{ color: '#4ade80' }}>{best.toFixed(1)}</span>
                  </span>
                )}
              </div>

              {decisions.length === 0 ? (
                <div style={{ padding: '3.5rem 1.5rem', textAlign: 'center' }}>
                  <div className="eyebrow" style={{ marginBottom: '0.5rem' }}>No decisions yet</div>
                  <Link to="/play" className="btn btn-primary" style={{ marginTop: '0.75rem', fontSize: '0.8rem', padding: '0.625rem 1.25rem' }}>
                    Open Simulator
                  </Link>
                </div>
              ) : (
                <>
                  {/* Header row */}
                  <div style={{
                    display: 'grid', gridTemplateColumns: '1fr 1fr 80px 90px',
                    padding: '0.5rem 1.25rem',
                    borderBottom: '1px solid var(--line)',
                    background: 'var(--bg-1)',
                  }}>
                    {['Scenario', 'Your Call', 'Score', 'Date'].map((h, i) => (
                      <div key={h} className="eyebrow" style={{ textAlign: i > 1 ? 'center' : 'left' }}>{h}</div>
                    ))}
                  </div>
                  {decisions.map((d, i) => (
                    <div key={i} className="trow" style={{ gridTemplateColumns: '1fr 1fr 80px 90px', alignItems: 'start', gap: '0.5rem' }}>
                      <div>
                        <p style={{ fontSize: '0.8rem', color: 'var(--t1)', lineHeight: 1.5, display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
                          {d.scenario?.situation_description || d.scenario?.situation || d.scenario?.description || 'Match Scenario'}
                        </p>
                        {d.scenario?.match_phase && (
                          <span style={{ fontFamily: 'var(--font-display)', fontSize: '0.6rem', fontWeight: 700, letterSpacing: '0.1em', textTransform: 'uppercase', color: 'var(--red)', marginTop: 2, display: 'block' }}>
                            {d.scenario.match_phase}
                          </span>
                        )}
                      </div>
                      <p className="serif" style={{ fontSize: '0.775rem', color: 'var(--t3)', fontStyle: 'italic', lineHeight: 1.55, display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
                        "{d.user_text}"
                      </p>
                      <div style={{ textAlign: 'center', paddingTop: 2 }}>
                        <MeritBadge score={d.merit_score} size="sm" showLabel={false} />
                      </div>
                      <div style={{ textAlign: 'center', fontFamily: 'var(--font-display)', fontSize: '0.7rem', color: 'var(--t3)', letterSpacing: '0.04em', paddingTop: 3 }}>
                        {fmt(d.created_at)}
                      </div>
                    </div>
                  ))}
                </>
              )}
            </div>

            <div style={{ textAlign: 'center', marginTop: '1.75rem' }}>
              <Link to="/play" className="btn btn-primary">Make Another Decision</Link>
            </div>
          </>
        )}
      </div>
    </div>
  )
}
