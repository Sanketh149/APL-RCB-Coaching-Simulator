import { useState } from 'react'
import client from '../api/client'

// Feature 6: Historical Context collapsible section
function HistoricalContext({ scenarioId }) {
  const [open, setOpen] = useState(false)
  const [loading, setLoading] = useState(false)
  const [data, setData] = useState(null)
  const [error, setError] = useState('')

  const handleToggle = async () => {
    if (data) { setOpen(o => !o); return }
    setOpen(true)
    setLoading(true)
    setError('')
    try {
      const r = await client.get(`/scenarios/${scenarioId}/historical`)
      setData(r.data)
    } catch {
      setError('Could not load historical data.')
    } finally {
      setLoading(false)
    }
  }

  const sim = data?.similar_situations
  const changePct = sim ? parseFloat(sim.captain_changed_bowling) || 0 : 0
  const holdPct   = sim ? parseFloat(sim.captain_held_back) || 0 : 0

  return (
    <div style={{ borderTop: '1px solid var(--line)' }}>
      <button
        onClick={handleToggle}
        style={{
          width: '100%',
          background: 'transparent',
          border: 'none',
          padding: '0.625rem 1.25rem',
          display: 'flex', alignItems: 'center', justifyContent: 'space-between',
          cursor: 'pointer',
          fontFamily: 'var(--font-display)', fontWeight: 700,
          fontSize: '0.7rem', letterSpacing: '0.12em', textTransform: 'uppercase',
          color: 'var(--t3)',
        }}
      >
        <span>Historical Context</span>
        <span style={{ fontSize: '0.75rem', color: 'var(--t3)' }}>{open ? '▲' : '▼'}</span>
      </button>

      {open && (
        <div style={{ padding: '0 1.25rem 1.25rem' }}>
          {loading && (
            <div style={{ padding: '1.25rem 0', textAlign: 'center', fontFamily: 'var(--font-display)', fontSize: '0.72rem', color: 'var(--t3)', letterSpacing: '0.1em' }}>
              Loading…
            </div>
          )}
          {error && (
            <div style={{ fontSize: '0.75rem', color: '#f87171', fontFamily: 'var(--font-display)' }}>{error}</div>
          )}
          {data && (
            <>
              {/* Insight blocks */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.625rem', marginBottom: '1rem' }}>
                {[
                  { label: 'Bowling', text: data.bowling_insight },
                  { label: 'Fielding', text: data.fielding_insight },
                  { label: 'Historical Outcome', text: data.historical_outcome },
                ].filter(b => b.text).map(b => (
                  <div key={b.label}>
                    <div style={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: '0.65rem', letterSpacing: '0.12em', textTransform: 'uppercase', color: 'var(--t3)', marginBottom: '0.25rem' }}>
                      {b.label}
                    </div>
                    <p className="serif" style={{ fontSize: '0.82rem', lineHeight: 1.65, color: 'var(--t2)', margin: 0 }}>
                      {b.text}
                    </p>
                  </div>
                ))}
              </div>

              {/* Stats strip */}
              {sim && (
                <div style={{
                  background: 'var(--bg-0)',
                  borderRadius: 6,
                  padding: '0.75rem 0.875rem',
                  border: '1px solid var(--line)',
                }}>
                  <div style={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: '0.65rem', letterSpacing: '0.12em', textTransform: 'uppercase', color: 'var(--t3)', marginBottom: '0.625rem' }}>
                    {sim.total_matches?.toLocaleString() || 0} Similar Situations
                  </div>

                  {/* Changed bowling split bar */}
                  <div style={{ marginBottom: '0.625rem' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontFamily: 'var(--font-display)', fontSize: '0.62rem', letterSpacing: '0.08em', color: 'var(--t3)', marginBottom: '0.3rem' }}>
                      <span>Changed Bowling <span style={{ color: '#4ade80' }}>{sim.captain_changed_bowling}</span></span>
                      <span>Held Back <span style={{ color: '#f87171' }}>{sim.captain_held_back}</span></span>
                    </div>
                    <div style={{ height: 8, borderRadius: 4, overflow: 'hidden', display: 'flex' }}>
                      <div style={{ width: `${changePct}%`, background: 'linear-gradient(90deg, #16a34a, #4ade80)', transition: 'width 0.6s ease' }} />
                      <div style={{ flex: 1, background: 'linear-gradient(90deg, #b91c1c, #f87171)' }} />
                    </div>
                  </div>

                  {/* Success rate split bar */}
                  <div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontFamily: 'var(--font-display)', fontSize: '0.62rem', letterSpacing: '0.08em', color: 'var(--t3)', marginBottom: '0.3rem' }}>
                      <span>Success (changed) <span style={{ color: '#4ade80' }}>{sim.success_rate_change}</span></span>
                      <span>Success (held) <span style={{ color: '#f87171' }}>{sim.success_rate_hold}</span></span>
                    </div>
                    <div style={{ height: 8, borderRadius: 4, overflow: 'hidden', display: 'flex' }}>
                      {(() => {
                        const cp = parseFloat(sim.success_rate_change) || 0
                        const hp = parseFloat(sim.success_rate_hold) || 0
                        const total = cp + hp || 1
                        return (
                          <>
                            <div style={{ width: `${(cp / total) * 100}%`, background: 'linear-gradient(90deg, #1d4ed8, #60a5fa)', transition: 'width 0.6s ease' }} />
                            <div style={{ flex: 1, background: 'linear-gradient(90deg, #7c3aed, #a78bfa)' }} />
                          </>
                        )
                      })()}
                    </div>
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      )}
    </div>
  )
}

export default function ScenarioCard({ scenario }) {
  if (!scenario) return null

  const phase = (scenario.match_phase || scenario.phase || '').toLowerCase()
  const phaseCls = phase.includes('power') ? 'phase-pp' : phase.includes('death') ? 'phase-death' : 'phase-mid'
  const phaseLabel = scenario.match_phase || scenario.phase || 'Match'

  const over    = scenario.over_number    ?? scenario.over
  const wickets = scenario.wickets_fallen ?? scenario.wickets
  const runRate = scenario.current_run_rate ?? scenario.run_rate
  const reqRate = scenario.required_run_rate ?? scenario.required_rate
  const target  = scenario.target

  const statCells = [
    runRate !== undefined && { label: 'Run Rate', value: (+runRate).toFixed(2), color: '#4ade80' },
    reqRate !== undefined && reqRate !== null && { label: 'Required', value: (+reqRate).toFixed(2), color: '#f87171' },
    target  && { label: 'Target', value: target, color: 'var(--gold-light)' },
  ].filter(Boolean)

  // Feature 5: Pressure Meter
  const rr = reqRate != null ? +reqRate : 0
  const rn = runRate != null ? +runRate : 0
  const wk = wickets != null ? +wickets : 0
  const pressure = Math.min(100, Math.max(0, (rr > 0 ? (rr - rn) * 8 : 0) + (wk * 7)))
  const pressureColor = pressure <= 33 ? '#4ade80' : pressure <= 66 ? '#fbbf24' : '#f87171'
  const pressureLabel = pressure <= 25 ? 'LOW' : pressure <= 50 ? 'MODERATE' : pressure <= 75 ? 'HIGH' : 'CRITICAL'
  const pressureLabelColor = pressure <= 25 ? '#4ade80' : pressure <= 50 ? '#fbbf24' : pressure <= 75 ? '#f97316' : '#f87171'
  const showPressure = (reqRate != null && reqRate > 0) || (wickets != null && wickets > 0)

  return (
    <div className="panel-red au" style={{ background: 'var(--bg-1)' }}>

      {/* Header strip */}
      <div style={{
        background: 'var(--bg-0)',
        borderBottom: '1px solid var(--line)',
        padding: '0.75rem 1.25rem',
        display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.5rem',
      }}>
        <span className={`phase-tag ${phaseCls}`}>{phaseLabel} overs</span>

        <div style={{ display: 'flex', gap: '1.5rem' }}>
          {over !== undefined && (
            <div style={{ textAlign: 'center' }}>
              <div className="eyebrow" style={{ marginBottom: 2 }}>Over</div>
              <div className="stat-num" style={{ fontSize: '1.25rem', color: 'var(--t1)' }}>{over}</div>
            </div>
          )}
          {wickets !== undefined && (
            <div style={{ textAlign: 'center' }}>
              <div className="eyebrow" style={{ marginBottom: 2 }}>Wkts</div>
              <div className="stat-num" style={{ fontSize: '1.25rem', color: '#f87171' }}>{wickets}</div>
            </div>
          )}
        </div>
      </div>

      {/* Score bar — broadcast scoreboard style */}
      {statCells.length > 0 && (
        <div style={{
          display: 'grid',
          gridTemplateColumns: `repeat(${statCells.length}, 1fr)`,
          borderBottom: '1px solid var(--line)',
          background: '#0A0A0E',
        }}>
          {statCells.map(c => (
            <div key={c.label} className="score-cell">
              <div className="eyebrow">{c.label}</div>
              <div className="stat-num" style={{ fontSize: '1.625rem', color: c.color }}>{c.value}</div>
            </div>
          ))}
        </div>
      )}

      {/* Feature 5: Pressure Meter */}
      {showPressure && (
        <div style={{
          padding: '0.625rem 1.25rem',
          borderBottom: '1px solid var(--line)',
          background: '#07070A',
        }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.3rem' }}>
            <div style={{
              fontFamily: 'var(--font-display)', fontWeight: 700,
              fontSize: '0.62rem', letterSpacing: '0.14em', textTransform: 'uppercase',
              color: 'var(--t3)',
            }}>
              Pressure Index
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <span style={{
                fontFamily: 'var(--font-display)', fontWeight: 900,
                fontSize: '0.62rem', letterSpacing: '0.12em', textTransform: 'uppercase',
                color: pressureLabelColor,
              }}>
                {pressureLabel}
              </span>
              <span style={{
                fontFamily: 'var(--font-display)', fontWeight: 900,
                fontSize: '0.875rem', color: pressureColor,
                minWidth: 28, textAlign: 'right',
              }}>
                {Math.round(pressure)}
              </span>
            </div>
          </div>
          {/* Bar */}
          <div style={{ position: 'relative', height: 7, background: 'var(--bg-0)', borderRadius: 4, overflow: 'hidden' }}>
            <div style={{
              position: 'absolute', left: 0, top: 0, height: '100%',
              width: `${pressure}%`,
              background: pressure <= 33
                ? 'linear-gradient(90deg, #16a34a, #4ade80)'
                : pressure <= 66
                  ? 'linear-gradient(90deg, #b45309, #fbbf24)'
                  : 'linear-gradient(90deg, #991b1b, #f87171)',
              borderRadius: 4,
              transition: 'width 0.8s cubic-bezier(0.34,1.56,0.64,1)',
            }} />
          </div>
          {/* Segment labels */}
          <div style={{
            display: 'flex', justifyContent: 'space-between',
            marginTop: '0.2rem',
            fontFamily: 'var(--font-display)', fontSize: '0.55rem',
            letterSpacing: '0.08em', textTransform: 'uppercase',
          }}>
            <span style={{ color: '#4ade80' }}>Low</span>
            <span style={{ color: '#fbbf24' }}>Moderate</span>
            <span style={{ color: '#f97316' }}>High</span>
            <span style={{ color: '#f87171' }}>Critical</span>
          </div>
        </div>
      )}

      {/* Situation — editorial body copy */}
      <div style={{ padding: '1.125rem 1.25rem' }}>
        <div className="eyebrow" style={{ marginBottom: '0.625rem' }}>Match Situation</div>
        <p className="serif" style={{ fontSize: '0.9375rem', lineHeight: 1.75, color: 'var(--t1)' }}>
          {scenario.situation_description || scenario.situation || scenario.description || 'Assess the match situation and make your coaching decision.'}
        </p>
      </div>

      {/* Feature 6: Historical Context */}
      {scenario.id && <HistoricalContext scenarioId={scenario.id} />}
    </div>
  )
}
