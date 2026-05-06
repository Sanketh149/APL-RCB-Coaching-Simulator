import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import MeritBadge from '../components/MeritBadge'
import LoadingSpinner from '../components/LoadingSpinner'
import client from '../api/client'

function KPICard({ label, value, sub, color, delay }) {
  return (
    <div className={`au ${delay}`} style={{
      background: 'var(--bg-2)',
      border: `1px solid ${color}18`,
      borderTop: `2px solid ${color}`,
      borderRadius: 'var(--r-lg)',
      padding: '1.25rem',
    }}>
      <div className="eyebrow" style={{ marginBottom: '0.625rem' }}>{label}</div>
      <div className="stat-num" style={{ fontSize: '2rem', color }}>{value ?? '—'}</div>
      {sub && <div style={{ fontSize: '0.75rem', color: 'var(--t3)', marginTop: '0.375rem' }}>{sub}</div>}
    </div>
  )
}

const ALL_BADGES = ['powerplay_specialist', 'death_over_ace', 'tactical_genius', 'consistent_coach', 'century_club', 'on_fire']
const BADGE_LABELS = {
  powerplay_specialist: 'Powerplay Specialist',
  death_over_ace:       'Death Over Ace',
  tactical_genius:      'Tactical Genius',
  consistent_coach:     'Consistent Coach',
  century_club:         'Century Club',
  on_fire:              'On Fire',
}

export default function Dashboard() {
  const { user } = useAuth()
  const [profile, setProfile] = useState(null)
  const [loading, setLoading] = useState(true)
  const [badges, setBadges] = useState(null)

  useEffect(() => {
    client.get('/profile/me').then(r => setProfile(r.data)).catch(() => setProfile(user)).finally(() => setLoading(false))
    client.get('/profile/badges').then(r => setBadges(r.data)).catch(() => {})
  }, [])

  const data = profile || user
  const recent = data?.recent_decisions?.slice(0, 5) || []
  const fmt = iso => iso ? new Date(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }) : ''

  return (
    <div className="page">

      {/* Page header */}
      <div style={{ background: 'var(--bg-1)', borderBottom: '1px solid var(--line)' }}>
        <div className="wrap" style={{ padding: '1.75rem 1.25rem' }}>
          <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', flexWrap: 'wrap', gap: '1rem' }}>
            <div className="au">
              <div className="eyebrow" style={{ marginBottom: '0.375rem' }}>Overview</div>
              <div className="display-lg" style={{ color: 'var(--t1)' }}>
                {data?.display_name || 'Coach'}
              </div>
            </div>
            <Link to="/play" className="btn btn-primary glow au d2">
              Enter Simulator
            </Link>
          </div>
        </div>
        <div style={{ height: 1, background: 'linear-gradient(90deg, var(--red), transparent)' }} />
      </div>

      <div className="wrap" style={{ paddingTop: '1.75rem', paddingBottom: '2.5rem' }}>
        {loading ? (
          <div style={{ display: 'flex', justifyContent: 'center', padding: '5rem 0' }}>
            <LoadingSpinner size="lg" text="Loading stats" />
          </div>
        ) : (
          <>
            {/* Streak indicator */}
            {badges && badges.current_streak >= 2 && (
              <div className="au" style={{
                display: 'inline-flex', alignItems: 'center', gap: '0.5rem',
                background: 'rgba(212,165,32,0.08)',
                border: '1px solid rgba(212,165,32,0.3)',
                borderRadius: 6,
                padding: '0.45rem 0.9rem',
                marginBottom: '1rem',
              }}>
                <span style={{ fontSize: '1.1rem' }}>🔥</span>
                <span style={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: '0.8rem', letterSpacing: '0.08em', textTransform: 'uppercase', color: 'var(--gold)' }}>
                  {badges.current_streak} decision streak
                </span>
              </div>
            )}

            {/* KPIs */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '0.75rem', marginBottom: badges ? '1.25rem' : '2rem' }}>
              <KPICard label="Total Merit Score" value={data?.total_merit_score?.toFixed(1) ?? '0.0'} sub="Cumulative score" color="var(--gold)" delay="d1" />
              <KPICard label="Decisions Made" value={data?.decisions_count ?? 0} sub="Total coaching calls" color="var(--red)" delay="d2" />
              <KPICard label="Global Rank" value={data?.rank ? `#${data.rank}` : '—'} sub="Leaderboard position" color="#4ade80" delay="d3" />
            </div>

            {/* Badges row */}
            {badges && (
              <div className="au d1" style={{ marginBottom: '2rem' }}>
                <div className="eyebrow" style={{ marginBottom: '0.625rem' }}>Achievements</div>
                <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                  {ALL_BADGES.map(b => {
                    const earned = (badges.badges || []).includes(b)
                    return (
                      <div key={b} style={{
                        background: earned ? 'rgba(212,165,32,0.1)' : 'rgba(255,255,255,0.04)',
                        border: `1px solid ${earned ? 'rgba(212,165,32,0.45)' : 'rgba(255,255,255,0.12)'}`,
                        borderRadius: 5,
                        padding: '0.35rem 0.65rem',
                      }}>
                        <span style={{
                          fontFamily: 'var(--font-display)', fontWeight: 700,
                          fontSize: '0.65rem', letterSpacing: '0.1em', textTransform: 'uppercase',
                          color: earned ? 'var(--gold)' : 'rgba(255,255,255,0.38)',
                        }}>
                          {BADGE_LABELS[b]}
                        </span>
                      </div>
                    )
                  })}
                </div>
              </div>
            )}

            {/* Recent decisions */}
            <div className="panel au d2" style={{ marginBottom: '1rem' }}>
              <div className="panel-head" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <span className="caps" style={{ fontSize: '0.75rem', color: 'var(--t2)' }}>Recent Decisions</span>
                <Link to="/profile" style={{ fontFamily: 'var(--font-display)', fontSize: '0.7rem', fontWeight: 700, letterSpacing: '0.08em', textTransform: 'uppercase', color: 'var(--gold)', textDecoration: 'none' }}>
                  All History →
                </Link>
              </div>

              {recent.length === 0 ? (
                <div style={{ padding: '3.5rem 1.5rem', textAlign: 'center' }}>
                  <div style={{ fontFamily: 'var(--font-display)', fontSize: '0.75rem', letterSpacing: '0.12em', textTransform: 'uppercase', color: 'var(--t3)', marginBottom: '0.5rem' }}>
                    No decisions yet
                  </div>
                  <p style={{ fontSize: '0.825rem', color: 'var(--t3)', marginBottom: '1.25rem' }}>
                    Play your first match to start building your coaching record.
                  </p>
                  <Link to="/play" className="btn btn-primary" style={{ fontSize: '0.8rem', padding: '0.625rem 1.25rem' }}>
                    Open Simulator
                  </Link>
                </div>
              ) : (
                recent.map((d, i) => (
                  <div key={i} className="trow" style={{ gridTemplateColumns: '1fr auto', gap: '1rem', display: 'grid' }}>
                    <div>
                      <p style={{ fontSize: '0.85rem', color: 'var(--t1)', fontWeight: 500, marginBottom: '0.2rem', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                        {d.scenario?.situation_description || d.scenario?.situation || d.scenario?.description || 'Match Scenario'}
                      </p>
                      <p className="serif" style={{ fontSize: '0.775rem', color: 'var(--t3)', fontStyle: 'italic', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                        "{d.user_text}"
                      </p>
                      <p style={{ fontSize: '0.7rem', color: 'var(--t3)', marginTop: '0.2rem', fontFamily: 'var(--font-display)', letterSpacing: '0.06em' }}>{fmt(d.created_at)}</p>
                    </div>
                    <div style={{ alignSelf: 'center' }}>
                      <MeritBadge score={d.merit_score} size="sm" />
                    </div>
                  </div>
                ))
              )}
            </div>

            {/* Quick nav */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '0.75rem' }}>
              {[
                { to: '/leaderboard', label: 'Rankings', sub: 'Global leaderboard' },
                { to: '/profile',     label: 'Profile',  sub: 'Full decision history' },
              ].map(item => (
                <Link key={item.to} to={item.to} style={{ textDecoration: 'none' }}>
                  <div className="panel au d3" style={{ padding: '1rem 1.25rem', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                    <div>
                      <div className="caps" style={{ fontSize: '0.8rem', color: 'var(--t1)', marginBottom: 2 }}>{item.label}</div>
                      <div style={{ fontSize: '0.75rem', color: 'var(--t3)' }}>{item.sub}</div>
                    </div>
                    <span style={{ color: 'var(--t3)', fontSize: '0.875rem' }}>→</span>
                  </div>
                </Link>
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  )
}
