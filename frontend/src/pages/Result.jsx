import { useState, useEffect, useRef } from 'react'
import { useLocation, useNavigate, Link } from 'react-router-dom'
import MeritBadge from '../components/MeritBadge'
import client from '../api/client'

function HowItWorks() {
  const [open, setOpen] = useState(false)
  const ref = useRef(null)
  useEffect(() => {
    if (!open) return
    const handler = (e) => { if (ref.current && !ref.current.contains(e.target)) setOpen(false) }
    document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [open])
  return (
    <div ref={ref} style={{ position: 'relative' }}>
      <button
        onClick={() => setOpen(o => !o)}
        style={{
          background: 'rgba(212,165,32,0.1)',
          border: '1px solid rgba(212,165,32,0.25)',
          borderRadius: 4,
          color: 'var(--gold)',
          fontFamily: 'var(--font-display)',
          fontSize: '0.62rem',
          fontWeight: 700,
          letterSpacing: '0.1em',
          textTransform: 'uppercase',
          padding: '0.2rem 0.55rem',
          cursor: 'pointer',
        }}
      >
        How this works
      </button>

      {open && (
        <div style={{
          position: 'absolute',
          right: 0,
          top: 'calc(100% + 8px)',
          width: 280,
          background: 'var(--bg-0)',
          border: '1px solid rgba(212,165,32,0.3)',
          borderRadius: 8,
          padding: '1rem',
          zIndex: 100,
          boxShadow: '0 8px 32px rgba(0,0,0,0.6)',
        }}>
          {/* Arrow */}
          <div style={{
            position: 'absolute', top: -6, right: 12,
            width: 10, height: 10,
            background: 'var(--bg-0)',
            border: '1px solid rgba(212,165,32,0.3)',
            borderRight: 'none', borderBottom: 'none',
            transform: 'rotate(45deg)',
          }} />

          <div style={{ fontFamily: 'var(--font-display)', fontSize: '0.65rem', fontWeight: 700, letterSpacing: '0.14em', textTransform: 'uppercase', color: 'var(--gold)', marginBottom: '0.75rem' }}>
            Evaluation Pipeline
          </div>

          {[
            { step: '01', label: 'ML Model', desc: 'XGBoost trained on 1,200 match situations scores your decision type against match context (over, wickets, run rate, pressure index).' },
            { step: '02', label: 'MCP Knowledge Base', desc: 'Cricket tactics corpus — bowling strategies, fielding placements, and historical outcome stats for similar match situations.' },
            { step: '03', label: 'Gemini Agent', desc: 'Combines your free-text decision, the ML base score, and KB context to produce a calibrated merit score with detailed reasoning.' },
          ].map(item => (
            <div key={item.step} style={{ display: 'flex', gap: '0.625rem', marginBottom: '0.75rem' }}>
              <div style={{
                fontFamily: 'var(--font-display)', fontWeight: 900, fontSize: '0.65rem',
                color: 'var(--red)', letterSpacing: '0.06em', flexShrink: 0, paddingTop: 1,
              }}>{item.step}</div>
              <div>
                <div style={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: '0.7rem', letterSpacing: '0.08em', textTransform: 'uppercase', color: 'var(--t1)', marginBottom: 2 }}>
                  {item.label}
                </div>
                <div style={{ fontSize: '0.75rem', color: 'var(--t3)', lineHeight: 1.5 }}>{item.desc}</div>
              </div>
            </div>
          ))}

          <div style={{ borderTop: '1px solid var(--line)', paddingTop: '0.625rem', fontSize: '0.7rem', color: 'var(--t3)', fontStyle: 'italic' }}>
            Final score = 40% decision alignment + 30% tactical reasoning + 20% pressure awareness + 10% player awareness
          </div>
        </div>
      )}
    </div>
  )
}

function AnimatedScore({ target }) {
  const [val, setVal] = useState(0)
  const ref = useRef(null)
  useEffect(() => {
    if (target == null) return
    let start = null
    const step = ts => {
      if (!start) start = ts
      const p = Math.min((ts - start) / 1100, 1)
      setVal(Math.round((1 - Math.pow(1 - p, 3)) * target))
      if (p < 1) ref.current = requestAnimationFrame(step)
    }
    ref.current = requestAnimationFrame(step)
    return () => { if (ref.current) cancelAnimationFrame(ref.current) }
  }, [target])
  return <>{val}</>
}

function StreamedText({ text }) {
  const [count, setCount] = useState(0)
  const words = (text || '').split(' ')
  useEffect(() => {
    if (!text) return
    setCount(0); let i = 0
    const id = setInterval(() => { i += 5; setCount(i); if (i >= words.length) clearInterval(id) }, 20)
    return () => clearInterval(id)
  }, [text])
  return (
    <p className="serif" style={{ fontSize: '0.875rem', lineHeight: 1.85, color: 'var(--t2)' }}>
      {words.slice(0, count).join(' ')}
      {count < words.length && <span className="cursor" />}
    </p>
  )
}

const EVENT_STYLE = {
  boundary: { bg: '#0d2b0d', color: '#4ade80', label: 'FOUR' },
  six:      { bg: '#0d0d2b', color: '#818cf8', label: 'SIX' },
  wicket:   { bg: '#2b0d0d', color: '#f87171', label: 'OUT' },
  dot:      { bg: '#111114', color: 'var(--t3)', label: 'DOT' },
  single:   { bg: '#0f1f0f', color: '#86efac', label: '1' },
  double:   { bg: '#0f231a', color: '#6ee7b7', label: '2' },
}

function ReplaySection({ scenarioId }) {
  const [open, setOpen] = useState(false)
  const [loading, setLoading] = useState(false)
  const [data, setData] = useState(null)
  const [error, setError] = useState('')
  const [visibleCount, setVisibleCount] = useState(0)

  const handleToggle = async () => {
    if (data) { setOpen(o => !o); return }
    setOpen(true)
    setLoading(true)
    setError('')
    try {
      const r = await client.get(`/scenarios/${scenarioId}/replay`)
      setData(r.data)
    } catch {
      setError('Could not load match replay.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    if (!data || !open) return
    setVisibleCount(0)
    let i = 0
    const id = setInterval(() => {
      i++
      setVisibleCount(i)
      if (i >= (data.balls?.length || 0)) clearInterval(id)
    }, 50)
    return () => clearInterval(id)
  }, [data, open])

  return (
    <div className="panel au" style={{ marginBottom: '1.5rem' }}>
      <div className="panel-head" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <div className="eyebrow">Match Replay</div>
        <button
          className="btn btn-ghost"
          onClick={handleToggle}
          style={{ fontSize: '0.72rem', padding: '0.28rem 0.7rem' }}
        >
          {open ? 'Hide Replay ▲' : 'View Match Replay ▼'}
        </button>
      </div>

      {open && (
        <div style={{ padding: '0 0 0.5rem' }}>
          {loading && (
            <div style={{ padding: '2rem', textAlign: 'center', fontFamily: 'var(--font-display)', fontSize: '0.75rem', color: 'var(--t3)', letterSpacing: '0.1em' }}>
              Loading replay…
            </div>
          )}
          {error && (
            <div style={{ padding: '1rem 1.25rem', color: '#f87171', fontFamily: 'var(--font-display)', fontSize: '0.75rem' }}>{error}</div>
          )}
          {data && (
            <>
              <div style={{ padding: '0 0.5rem' }}>
                {(data.balls || []).slice(0, visibleCount).map((ball, i) => {
                  const evt = EVENT_STYLE[ball.event] || EVENT_STYLE.dot
                  return (
                    <div
                      key={i}
                      className="au"
                      style={{
                        display: 'grid',
                        gridTemplateColumns: '52px 56px 1fr',
                        alignItems: 'center',
                        gap: '0.625rem',
                        padding: '0.5rem 0.75rem',
                        borderBottom: '1px solid var(--line)',
                      }}
                    >
                      <div style={{
                        fontFamily: 'var(--font-display)', fontWeight: 700,
                        fontSize: '0.75rem', color: 'var(--t3)', letterSpacing: '0.04em',
                      }}>
                        {ball.ball}
                      </div>
                      <div style={{
                        background: evt.bg, color: evt.color,
                        borderRadius: 3, padding: '0.18rem 0.35rem',
                        fontFamily: 'var(--font-display)', fontWeight: 900,
                        fontSize: '0.65rem', letterSpacing: '0.1em',
                        textAlign: 'center', textTransform: 'uppercase',
                        border: `1px solid ${evt.color}30`,
                        whiteSpace: 'nowrap',
                      }}>
                        {evt.label}
                        {ball.runs > 0 && ball.event !== 'boundary' && ball.event !== 'six' && ` +${ball.runs}`}
                      </div>
                      <div style={{ fontSize: '0.8rem', color: 'var(--t2)', lineHeight: 1.45 }}>
                        {ball.description}
                      </div>
                    </div>
                  )
                })}
              </div>
              {data.outcome && visibleCount >= (data.balls?.length || 0) && (
                <div style={{
                  margin: '0.75rem 1.25rem',
                  background: 'var(--bg-0)',
                  borderLeft: '3px solid var(--gold)',
                  borderRadius: 4,
                  padding: '0.75rem 1rem',
                }}>
                  <div className="eyebrow" style={{ color: 'var(--gold)', marginBottom: '0.375rem' }}>Outcome</div>
                  <p className="serif" style={{ fontSize: '0.875rem', color: 'var(--t1)', lineHeight: 1.65 }}>
                    {data.outcome}
                  </p>
                </div>
              )}
            </>
          )}
        </div>
      )}
    </div>
  )
}

const VERDICT = (s) => {
  if (s >= 85) return { label: 'Outstanding',  sub: 'World-class coaching decision' }
  if (s >= 70) return { label: 'Excellent',     sub: 'Strong tactical awareness' }
  if (s >= 55) return { label: 'Good',          sub: 'Solid but room to improve' }
  if (s >= 40) return { label: 'Marginal',      sub: 'Risk didn\'t pay off' }
  return           { label: 'Poor',             sub: 'Missed the optimal call' }
}

export default function Result() {
  const location = useLocation()
  const navigate = useNavigate()
  const { result, scenario, userDecision, reasoning } = location.state || {}
  const [show, setShow] = useState(false)

  useEffect(() => {
    if (!result) { navigate('/play'); return }
    const t = setTimeout(() => setShow(true), 250)
    return () => clearTimeout(t)
  }, [result, navigate])

  if (!result) return null

  const score = result.merit_score
  const color = score >= 70 ? '#4ade80' : score >= 40 ? '#fbbf24' : '#f87171'
  const v = VERDICT(score)

  return (
    <div className="page">

      {/* Header */}
      <div style={{ background: 'var(--bg-1)', borderBottom: '1px solid var(--line)' }}>
        <div className="wrap-sm" style={{ padding: '1.5rem 1.25rem' }}>
          <div className="eyebrow" style={{ marginBottom: '0.25rem' }}>Evaluation Complete</div>
          <div className="display-md" style={{ color: 'var(--t1)' }}>Decision Analysis</div>
        </div>
        <div style={{ height: 1, background: `linear-gradient(90deg, ${color}, transparent)` }} />
      </div>

      <div className="wrap-sm" style={{ paddingTop: '1.75rem', paddingBottom: '2.5rem' }}>

        {/* Score panel — broadcast-style */}
        <div className="au" style={{
          background: 'var(--bg-1)',
          border: `1px solid ${color}25`,
          borderTop: `3px solid ${color}`,
          borderRadius: 'var(--r-lg)',
          marginBottom: '1.25rem',
          overflow: 'hidden',
        }}>
          {/* Verdict row */}
          <div style={{
            padding: '1rem 1.5rem',
            borderBottom: '1px solid var(--line)',
            display: 'flex', alignItems: 'center', justifyContent: 'space-between',
          }}>
            <div>
              <div className="display-md" style={{ color }}>{v.label}</div>
              <div style={{ fontSize: '0.8rem', color: 'var(--t3)', marginTop: 2 }}>{v.sub}</div>
            </div>
            <MeritBadge score={score} size="lg" />
          </div>

          {/* Big number */}
          <div style={{ padding: '2rem 1.5rem', display: 'flex', alignItems: 'center', gap: '2rem' }}>
            <div className={`stat-num ap`} style={{ fontSize: 'clamp(4rem,12vw,6rem)', color, opacity: show ? 1 : 0 }}>
              {show ? <AnimatedScore target={Math.round(score)} /> : 0}
            </div>
            <div>
              <div className="eyebrow" style={{ marginBottom: '0.25rem' }}>Merit Score</div>
              <div style={{ fontSize: '0.825rem', color: 'var(--t3)' }}>Out of 100 points</div>
            </div>
          </div>
        </div>

        {/* Your decision */}
        {userDecision && (
          <div className="panel au d1" style={{ marginBottom: '1rem' }}>
            <div className="panel-head">
              <div className="eyebrow">Your Decision</div>
            </div>
            <div style={{ padding: '1rem 1.25rem' }}>
              <p className="serif" style={{ fontSize: '0.9rem', lineHeight: 1.75, color: 'var(--t1)', fontStyle: 'italic' }}>
                "{userDecision}"
              </p>
            </div>
          </div>
        )}

        {/* Agent reasoning */}
        {reasoning && (
          <div className="panel-gold au d2" style={{ marginBottom: '1rem', background: 'var(--bg-1)' }}>
            <div className="panel-head" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <div className="eyebrow" style={{ color: 'var(--gold)' }}>Agent Analysis</div>
              <HowItWorks />
            </div>
            <div style={{ padding: '1rem 1.25rem' }}>
              <StreamedText text={reasoning} />
            </div>
          </div>
        )}

        {/* Captain's decision */}
        {result.captain_decision && (
          <div className="panel-red au d3" style={{ marginBottom: '1rem', background: 'var(--bg-1)' }}>
            <div className="panel-head">
              <div className="eyebrow" style={{ color: 'var(--red)' }}>Optimal Decision</div>
            </div>
            <div style={{ padding: '1rem 1.25rem' }}>
              <p className="serif" style={{ fontSize: '0.9rem', lineHeight: 1.75, color: 'var(--t1)' }}>
                {result.captain_decision}
              </p>
            </div>
          </div>
        )}

        {/* Scenario recap */}
        {scenario && (
          <div className="panel au d4" style={{ marginBottom: '1.5rem' }}>
            <div className="panel-head">
              <div className="eyebrow">Scenario</div>
            </div>
            <div style={{ padding: '1rem 1.25rem' }}>
              <p className="serif" style={{ fontSize: '0.85rem', lineHeight: 1.7, color: 'var(--t2)' }}>
                {scenario.situation_description || scenario.situation || scenario.description}
              </p>
            </div>
          </div>
        )}

        {/* Match Replay — Feature 1 */}
        {scenario?.id && <ReplaySection scenarioId={scenario.id} />}

        {/* Actions */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem', marginBottom: '1rem' }}>
          <Link to="/play" className="btn btn-primary" style={{ justifyContent: 'center' }}>Play Again</Link>
          <Link to="/leaderboard" className="btn btn-outline-gold" style={{ justifyContent: 'center' }}>Rankings</Link>
        </div>
        <div style={{ textAlign: 'center' }}>
          <Link to="/dashboard" style={{ fontFamily: 'var(--font-display)', fontSize: '0.7rem', letterSpacing: '0.1em', textTransform: 'uppercase', color: 'var(--t3)', textDecoration: 'none' }}>
            ← Back to Overview
          </Link>
        </div>
      </div>
    </div>
  )
}
