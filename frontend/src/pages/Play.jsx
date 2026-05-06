import { useState, useEffect, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import ScenarioCard from '../components/ScenarioCard'
import LoadingSpinner from '../components/LoadingSpinner'
import client from '../api/client'

function CopyLinkToast({ onDone }) {
  useEffect(() => { const t = setTimeout(onDone, 2000); return () => clearTimeout(t) }, [onDone])
  return (
    <div style={{
      position: 'fixed', bottom: '2rem', left: '50%', transform: 'translateX(-50%)',
      background: '#1a2e1a', border: '1px solid #4ade80',
      borderRadius: 6, padding: '0.55rem 1.1rem',
      fontFamily: 'var(--font-display)', fontWeight: 700,
      fontSize: '0.75rem', letterSpacing: '0.1em', textTransform: 'uppercase',
      color: '#4ade80', zIndex: 999,
      boxShadow: '0 4px 24px rgba(0,0,0,0.6)',
    }}>
      ✓ Link copied!
    </div>
  )
}

export default function Play() {
  const { token } = useAuth()
  const navigate = useNavigate()

  const [scenario, setScenario] = useState(null)
  const [scenarioLoading, setScenarioLoading] = useState(true)
  const [scenarioError, setScenarioError] = useState('')
  const [decision, setDecision] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [submitError, setSubmitError] = useState('')
  const [reasoning, setReasoning] = useState('')
  const [isStreaming, setIsStreaming] = useState(false)

  const [challengeToast, setChallengeToast] = useState(false)
  const [challengeLoading, setChallengeLoading] = useState(false)

  const readerRef = useRef(null)
  const reasoningRef = useRef('')

  const handleChallenge = async () => {
    if (!scenario) return
    setChallengeLoading(true)
    try {
      const r = await client.post('/challenge/create', { scenario_id: scenario.id })
      const shareUrl = `${window.location.origin}/challenge/${r.data.token}`
      await navigator.clipboard.writeText(shareUrl)
      setChallengeToast(true)
    } catch {
      // silently fail
    } finally {
      setChallengeLoading(false)
    }
  }

  const fetchScenario = async () => {
    setScenarioLoading(true); setScenarioError('')
    setDecision(''); setReasoning(''); reasoningRef.current = ''
    try { const r = await client.get('/scenarios/random'); setScenario(r.data) }
    catch { setScenarioError('Failed to load scenario.') }
    finally { setScenarioLoading(false) }
  }

  useEffect(() => {
    fetchScenario()
    return () => { if (readerRef.current) readerRef.current.cancel() }
  }, [])

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!decision.trim()) { setSubmitError('Enter your coaching decision.'); return }
    if (decision.trim().length < 10) { setSubmitError('Provide more detail — minimum 10 characters.'); return }
    setSubmitError(''); setSubmitting(true); setIsStreaming(true); setReasoning(''); reasoningRef.current = ''

    try {
      const res = await fetch(`${import.meta.env.VITE_API_URL || 'http://localhost:8000'}/evaluate`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ scenario_id: scenario.id, user_text: decision.trim() }),
      })
      if (!res.ok) throw new Error(`Server error ${res.status}`)

      const reader = res.body.getReader()
      readerRef.current = reader
      const dec = new TextDecoder()
      let buf = ''

      while (true) {
        const { done, value } = await reader.read()
        if (done) break
        buf += dec.decode(value, { stream: true })
        const lines = buf.split('\n'); buf = lines.pop()
        for (const line of lines) {
          const t = line.trim()
          if (!t.startsWith('data:')) continue
          const json = t.slice(5).trim(); if (!json) continue
          try {
            const p = JSON.parse(json)
            if (p.type === 'reasoning') { reasoningRef.current += p.content; setReasoning(reasoningRef.current) }
            else if (p.type === 'result') {
              setIsStreaming(false); setSubmitting(false)
              navigate('/result', { state: { result: p, scenario, userDecision: decision.trim(), reasoning: reasoningRef.current } })
              return
            }
          } catch { /* skip */ }
        }
      }
    } catch (err) {
      setSubmitError(err.message || 'Evaluation failed. Try again.')
      setIsStreaming(false)
    } finally { setSubmitting(false) }
  }

  return (
    <>
    {challengeToast && <CopyLinkToast onDone={() => setChallengeToast(false)} />}
    <div className="page">

      {/* Header */}
      <div style={{ background: 'var(--bg-1)', borderBottom: '1px solid var(--line)' }}>
        <div className="wrap-sm" style={{ padding: '1.5rem 1.25rem' }}>
          <div className="eyebrow" style={{ marginBottom: '0.25rem' }}>Match Simulator</div>
          <div className="display-md" style={{ color: 'var(--t1)' }}>Coaching Decision</div>
        </div>
        <div style={{ height: 1, background: 'linear-gradient(90deg, var(--red), transparent)' }} />
      </div>

      <div className="wrap-sm" style={{ paddingTop: '1.75rem', paddingBottom: '2.5rem' }}>
        {scenarioLoading ? (
          <div style={{ display: 'flex', justifyContent: 'center', padding: '6rem 0' }}>
            <LoadingSpinner size="xl" text="Loading scenario" />
          </div>
        ) : scenarioError ? (
          <div className="err" style={{ textAlign: 'center', padding: '2rem' }}>
            <p style={{ marginBottom: '1rem' }}>{scenarioError}</p>
            <button className="btn btn-primary" onClick={fetchScenario}>Reload</button>
          </div>
        ) : (
          <>
            <ScenarioCard scenario={scenario} />

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '0.5rem', marginBottom: '1.5rem', gap: '0.5rem' }}>
              <button
                onClick={handleChallenge}
                disabled={submitting || challengeLoading}
                className="btn btn-outline-gold"
                style={{ fontSize: '0.75rem', padding: '0.4rem 0.9rem' }}
              >
                {challengeLoading ? 'Creating…' : 'Challenge a Friend'}
              </button>
              <button onClick={fetchScenario} disabled={submitting} className="btn btn-ghost">
                Different scenario
              </button>
            </div>

            {/* Live reasoning stream */}
            {isStreaming && reasoning && (
              <div className="panel-gold au" style={{ padding: '1rem 1.25rem', marginBottom: '1.25rem', background: 'var(--bg-1)' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.625rem', marginBottom: '0.625rem' }}>
                  <LoadingSpinner size="sm" />
                  <span className="eyebrow" style={{ color: 'var(--gold)' }}>Agent analysing</span>
                </div>
                <p className="serif" style={{ fontSize: '0.875rem', lineHeight: 1.8, color: 'var(--t2)' }}>
                  {reasoning}<span className="cursor" />
                </p>
              </div>
            )}

            {/* Decision form */}
            {!isStreaming && (
              <form onSubmit={handleSubmit} className="au">
                <div className="panel-red" style={{ background: 'var(--bg-1)' }}>
                  <div className="panel-head">
                    <div className="caps" style={{ fontSize: '0.75rem', color: 'var(--t2)' }}>Your Decision</div>
                    <div style={{ fontSize: '0.775rem', color: 'var(--t3)', marginTop: 2 }}>
                      Describe your tactical call — bowling changes, field placements, batting orders
                    </div>
                  </div>
                  <div style={{ padding: '1.125rem' }}>
                    <textarea
                      className="inp-area"
                      value={decision}
                      onChange={e => setDecision(e.target.value)}
                      placeholder="e.g. Bring Siraj into the attack for a yorker-length spell, post deep point, deep fine leg, and two at long-on to cut off the boundary options..."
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
                    <button type="submit" disabled={submitting || !decision.trim()} className="btn btn-primary" style={{ width: '100%' }}>
                      {submitting ? <><LoadingSpinner size="sm" /><span>Evaluating</span></> : 'Submit Decision'}
                    </button>
                  </div>
                </div>
              </form>
            )}

            {isStreaming && !reasoning && (
              <div style={{ display: 'flex', justifyContent: 'center', padding: '4rem 0' }}>
                <LoadingSpinner size="xl" text="Evaluating decision" />
              </div>
            )}
          </>
        )}
      </div>
    </div>
    </>
  )
}
