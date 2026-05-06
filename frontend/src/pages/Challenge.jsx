import { useState, useEffect } from 'react'
import { useParams } from 'react-router-dom'
import ScenarioCard from '../components/ScenarioCard'
import MeritBadge from '../components/MeritBadge'
import LoadingSpinner from '../components/LoadingSpinner'
import client from '../api/client'

function RankRow({ rank, name, score, highlight }) {
  return (
    <div style={{
      display: 'grid',
      gridTemplateColumns: '36px 1fr 64px',
      alignItems: 'center',
      gap: '0.625rem',
      padding: '0.625rem 1.25rem',
      borderBottom: '1px solid var(--line)',
      background: highlight ? 'rgba(212,165,32,0.06)' : 'transparent',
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
        color: highlight ? 'var(--gold)' : 'var(--t1)',
      }}>
        {name}
        {highlight && <span style={{ fontSize: '0.6rem', color: 'var(--gold)', marginLeft: 6, letterSpacing: '0.08em' }}>YOU</span>}
      </div>
      <div style={{ textAlign: 'center' }}>
        <MeritBadge score={score} size="sm" />
      </div>
    </div>
  )
}

export default function Challenge() {
  const { token } = useParams()
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const [decision, setDecision] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [submitError, setSubmitError] = useState('')
  const [myResult, setMyResult] = useState(null)

  const currentUser = (() => { try { return JSON.parse(localStorage.getItem('rcb_user')) } catch { return null } })()
  const isLoggedIn = !!localStorage.getItem('rcb_token')

  const fetchChallenge = async () => {
    setLoading(true)
    setError('')
    try {
      const r = await client.get(`/challenge/${token}`)
      setData(r.data)
    } catch {
      setError('Could not load this challenge. The link may be invalid or expired.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { fetchChallenge() }, [token])

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!decision.trim()) { setSubmitError('Enter your coaching decision.'); return }
    if (decision.trim().length < 10) { setSubmitError('Provide more detail — minimum 10 characters.'); return }
    setSubmitError('')
    setSubmitting(true)
    try {
      const r = await client.post(`/challenge/${token}/submit`, { user_text: decision.trim() })
      setMyResult(r.data)
      await fetchChallenge()
    } catch (err) {
      setSubmitError(err?.response?.data?.detail || 'Submission failed. Try again.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="page">

      {/* Header */}
      <div style={{ background: 'var(--bg-1)', borderBottom: '1px solid var(--line)' }}>
        <div className="wrap-sm" style={{ padding: '1.5rem 1.25rem' }}>
          <div className="eyebrow" style={{ marginBottom: '0.25rem' }}>Friend Challenge</div>
          <div className="display-md" style={{ color: 'var(--t1)' }}>Coaching Showdown</div>
        </div>
        <div style={{ height: 1, background: 'linear-gradient(90deg, var(--gold), transparent)' }} />
      </div>

      <div className="wrap-sm" style={{ paddingTop: '1.75rem', paddingBottom: '2.5rem' }}>

        {loading && (
          <div style={{ display: 'flex', justifyContent: 'center', padding: '6rem 0' }}>
            <LoadingSpinner size="xl" text="Loading challenge" />
          </div>
        )}

        {error && (
          <div style={{ textAlign: 'center', padding: '4rem 1rem' }}>
            <div className="eyebrow" style={{ color: '#f87171', marginBottom: '0.75rem' }}>Challenge Not Found</div>
            <p style={{ color: 'var(--t3)', fontSize: '0.875rem' }}>{error}</p>
          </div>
        )}

        {!loading && data && (
          <>
            {/* Scenario */}
            <div style={{ marginBottom: '1.5rem' }}>
              <ScenarioCard scenario={data.scenario} />
            </div>

            {/* Leaderboard */}
            <div className="panel au d1" style={{ marginBottom: '1.5rem' }}>
              <div className="panel-head">
                <div className="eyebrow">Entries</div>
                <div style={{ fontFamily: 'var(--font-display)', fontSize: '0.7rem', color: 'var(--t3)', letterSpacing: '0.06em' }}>
                  {(data.entries || []).length} player{(data.entries || []).length !== 1 ? 's' : ''}
                </div>
              </div>

              {(data.entries || []).length === 0 ? (
                <div style={{ padding: '2.5rem 1.25rem', textAlign: 'center', fontFamily: 'var(--font-display)', fontSize: '0.75rem', color: 'var(--t3)', letterSpacing: '0.1em' }}>
                  No entries yet — be the first!
                </div>
              ) : (
                <>
                  <div style={{
                    display: 'grid', gridTemplateColumns: '36px 1fr 64px',
                    padding: '0.4rem 1.25rem',
                    borderBottom: '1px solid var(--line)',
                    background: 'var(--bg-0)',
                  }}>
                    {['Rank', 'Player', 'Score'].map((h, i) => (
                      <div key={h} className="eyebrow" style={{ textAlign: i === 2 ? 'center' : i === 0 ? 'center' : 'left' }}>{h}</div>
                    ))}
                  </div>
                  {(data.entries || []).map((entry, i) => (
                    <RankRow
                      key={i}
                      rank={i + 1}
                      name={entry.display_name}
                      score={entry.merit_score}
                      highlight={currentUser && entry.display_name === currentUser.display_name}
                    />
                  ))}
                </>
              )}
            </div>

            {/* My result inline */}
            {myResult && (
              <div className="panel-gold au" style={{ marginBottom: '1.5rem', background: 'var(--bg-1)' }}>
                <div className="panel-head">
                  <div className="eyebrow" style={{ color: 'var(--gold)' }}>Your Score</div>
                </div>
                <div style={{ padding: '1rem 1.25rem', display: 'flex', alignItems: 'center', gap: '1.25rem' }}>
                  <MeritBadge score={myResult.merit_score} size="lg" />
                  <div>
                    <div className="stat-num" style={{ fontSize: '2.5rem', color: myResult.merit_score >= 70 ? '#4ade80' : myResult.merit_score >= 40 ? '#fbbf24' : '#f87171' }}>
                      {Math.round(myResult.merit_score)}
                    </div>
                    {myResult.reasoning && (
                      <p className="serif" style={{ fontSize: '0.8rem', color: 'var(--t3)', marginTop: '0.375rem', lineHeight: 1.55, maxWidth: 340 }}>
                        {myResult.reasoning.slice(0, 180)}{myResult.reasoning.length > 180 ? '…' : ''}
                      </p>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* Decision form */}
            {isLoggedIn && !myResult && (
              <form onSubmit={handleSubmit} className="au d2">
                <div className="panel-red" style={{ background: 'var(--bg-1)' }}>
                  <div className="panel-head">
                    <div className="caps" style={{ fontSize: '0.75rem', color: 'var(--t2)' }}>Your Decision</div>
                    <div style={{ fontSize: '0.775rem', color: 'var(--t3)', marginTop: 2 }}>
                      Make your coaching call to enter the challenge
                    </div>
                  </div>
                  <div style={{ padding: '1.125rem' }}>
                    <textarea
                      className="inp-area"
                      value={decision}
                      onChange={e => setDecision(e.target.value)}
                      placeholder="e.g. Bring Siraj into the attack with a fuller length to restrict boundaries…"
                      rows={4}
                      disabled={submitting}
                    />
                    <div style={{ display: 'flex', justifyContent: 'space-between', margin: '0.375rem 0 0.875rem' }}>
                      <span style={{ fontFamily: 'var(--font-display)', fontSize: '0.7rem', color: 'var(--t3)', letterSpacing: '0.06em' }}>
                        {decision.length} chars
                      </span>
                      {decision.length > 0 && decision.length < 10 && (
                        <span style={{ fontFamily: 'var(--font-display)', fontSize: '0.7rem', color: '#fbbf24', letterSpacing: '0.06em' }}>
                          More detail required
                        </span>
                      )}
                    </div>
                    {submitError && <div className="err" style={{ marginBottom: '0.875rem' }}>{submitError}</div>}
                    <button type="submit" disabled={submitting || !decision.trim()} className="btn btn-primary" style={{ width: '100%' }}>
                      {submitting ? <><LoadingSpinner size="sm" /><span>Submitting</span></> : 'Submit Decision'}
                    </button>
                  </div>
                </div>
              </form>
            )}

            {!isLoggedIn && (
              <div className="panel au d2" style={{ padding: '1.5rem 1.25rem', textAlign: 'center' }}>
                <div className="eyebrow" style={{ marginBottom: '0.625rem' }}>Join the Challenge</div>
                <p style={{ fontSize: '0.85rem', color: 'var(--t3)', marginBottom: '1rem' }}>
                  Sign in or create an account to submit your coaching decision.
                </p>
                <a href="/" className="btn btn-primary">Sign In to Play</a>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  )
}
