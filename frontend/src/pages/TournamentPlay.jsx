import { useState, useEffect } from 'react'
import { useParams, useSearchParams, Link } from 'react-router-dom'
import ScenarioCard from '../components/ScenarioCard'
import MeritBadge from '../components/MeritBadge'
import LoadingSpinner from '../components/LoadingSpinner'
import client from '../api/client'

export default function TournamentPlay() {
  const { scenarioId } = useParams()
  const [searchParams] = useSearchParams()
  const tournamentId = searchParams.get('tournament_id')

  const [scenario, setScenario] = useState(null)
  const [loading, setLoading] = useState(true)
  const [scenarioError, setScenarioError] = useState('')

  const [decision, setDecision] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [submitError, setSubmitError] = useState('')
  const [result, setResult] = useState(null)

  useEffect(() => {
    setLoading(true)
    setScenarioError('')
    client.get(`/scenarios/${scenarioId}`)
      .then(r => setScenario(r.data))
      .catch(() => setScenarioError('Failed to load scenario.'))
      .finally(() => setLoading(false))
  }, [scenarioId])

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!decision.trim()) { setSubmitError('Enter your coaching decision.'); return }
    if (decision.trim().length < 10) { setSubmitError('Provide more detail — minimum 10 characters.'); return }
    setSubmitError('')
    setSubmitting(true)
    try {
      const r = await client.post('/tournament/submit', {
        scenario_id: Number(scenarioId),
        user_text: decision.trim(),
        tournament_id: tournamentId ? Number(tournamentId) : undefined,
      })
      setResult(r.data)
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
          <div className="eyebrow" style={{ marginBottom: '0.25rem' }}>Tournament Scenario</div>
          <div className="display-md" style={{ color: 'var(--t1)' }}>Coaching Decision</div>
        </div>
        <div style={{ height: 1, background: 'linear-gradient(90deg, var(--gold), transparent)' }} />
      </div>

      <div className="wrap-sm" style={{ paddingTop: '1.75rem', paddingBottom: '2.5rem' }}>

        {loading ? (
          <div style={{ display: 'flex', justifyContent: 'center', padding: '6rem 0' }}>
            <LoadingSpinner size="xl" text="Loading scenario" />
          </div>
        ) : scenarioError ? (
          <div style={{ textAlign: 'center', padding: '2rem' }}>
            <p style={{ color: '#f87171', marginBottom: '1rem' }}>{scenarioError}</p>
            <Link to="/tournament" className="btn btn-primary">Back to Tournament</Link>
          </div>
        ) : (
          <>
            <ScenarioCard scenario={scenario} />

            <div style={{ marginTop: '1.5rem' }}>

              {/* Result */}
              {result && (
                <div className="panel-gold au" style={{ marginBottom: '1.5rem', background: 'var(--bg-1)' }}>
                  <div className="panel-head">
                    <div className="eyebrow" style={{ color: 'var(--gold)' }}>Tournament Submission</div>
                  </div>
                  <div style={{ padding: '1rem 1.25rem', display: 'flex', alignItems: 'center', gap: '1.25rem' }}>
                    <MeritBadge score={result.merit_score} size="lg" />
                    <div>
                      <div className="stat-num" style={{
                        fontSize: '2.5rem',
                        color: result.merit_score >= 70 ? '#4ade80' : result.merit_score >= 40 ? '#fbbf24' : '#f87171',
                      }}>
                        {Math.round(result.merit_score)}
                      </div>
                      <div style={{ fontSize: '0.8rem', color: 'var(--t3)', fontFamily: 'var(--font-display)', letterSpacing: '0.06em', marginTop: '0.25rem' }}>
                        Merit Score
                      </div>
                    </div>
                  </div>
                  {result.reasoning && (
                    <div style={{ padding: '0 1.25rem 1rem' }}>
                      <p className="serif" style={{ fontSize: '0.85rem', color: 'var(--t2)', lineHeight: 1.65 }}>
                        {result.reasoning.slice(0, 300)}{result.reasoning.length > 300 ? '…' : ''}
                      </p>
                    </div>
                  )}
                  <div style={{ padding: '0.75rem 1.25rem', borderTop: '1px solid var(--line)' }}>
                    <Link to="/tournament" className="btn btn-primary" style={{ fontSize: '0.8rem', padding: '0.45rem 1rem' }}>
                      ← Back to Tournament
                    </Link>
                  </div>
                </div>
              )}

              {/* Decision form */}
              {!result && (
                <form onSubmit={handleSubmit} className="au">
                  <div className="panel-red" style={{ background: 'var(--bg-1)' }}>
                    <div className="panel-head">
                      <div className="caps" style={{ fontSize: '0.75rem', color: 'var(--t2)' }}>Your Decision</div>
                      <div style={{ fontSize: '0.775rem', color: 'var(--t3)', marginTop: 2 }}>
                        Tournament submission — make it count
                      </div>
                    </div>
                    <div style={{ padding: '1.125rem' }}>
                      <textarea
                        className="inp-area"
                        value={decision}
                        onChange={e => setDecision(e.target.value)}
                        placeholder="e.g. Bring Siraj into the attack for a yorker-length spell, post deep point, deep fine leg..."
                        rows={5}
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
                      <div style={{ display: 'flex', gap: '0.75rem' }}>
                        <Link to="/tournament" className="btn btn-ghost" style={{ flex: '0 0 auto' }}>
                          Cancel
                        </Link>
                        <button type="submit" disabled={submitting || !decision.trim()} className="btn btn-primary" style={{ flex: 1 }}>
                          {submitting ? <><LoadingSpinner size="sm" /><span>Submitting</span></> : 'Submit to Tournament'}
                        </button>
                      </div>
                    </div>
                  </div>
                </form>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  )
}
