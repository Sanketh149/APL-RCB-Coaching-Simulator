import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import LoadingSpinner from '../components/LoadingSpinner'

export default function Auth() {
  const [tab, setTab] = useState('login')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [displayName, setDisplayName] = useState('')
  const [formError, setFormError] = useState('')

  const { login, register, loading, error, clearError, user } = useAuth()
  const navigate = useNavigate()

  useEffect(() => { if (user) navigate('/dashboard') }, [user, navigate])
  useEffect(() => { setFormError(''); clearError(); setEmail(''); setPassword(''); setDisplayName('') }, [tab])

  const handleSubmit = async (e) => {
    e.preventDefault()
    setFormError('')
    if (!email || !password) { setFormError('Email and password are required.'); return }
    if (tab === 'register' && !displayName.trim()) { setFormError('Display name is required.'); return }
    if (password.length < 6) { setFormError('Minimum 6 characters required.'); return }
    const result = tab === 'login'
      ? await login(email, password)
      : await register(email, password, displayName.trim())
    if (result.success) navigate('/dashboard')
  }

  const displayError = formError || error

  return (
    <div style={{
      minHeight: '100vh',
      display: 'flex',
      background: 'var(--bg-0)',
    }}>
      {/* Left panel — branding */}
      <div style={{
        display: 'none',
        flex: '1',
        background: 'linear-gradient(160deg, #1A0005 0%, #0A0008 60%, #060608 100%)',
        borderRight: '1px solid rgba(200,0,30,0.2)',
        padding: '3rem',
        flexDirection: 'column',
        justifyContent: 'space-between',
      }} className="auth-left">
        {/* hidden on mobile, shown on md+ via media query below */}
      </div>

      {/* Right panel — form */}
      <div style={{
        flex: 1,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '2rem 1.25rem',
        background: 'radial-gradient(ellipse at 50% 0%, rgba(200,0,30,0.08) 0%, transparent 55%)',
      }}>
        <div style={{ width: '100%', maxWidth: 400 }}>

          {/* Logo lockup */}
          <div className="au" style={{ marginBottom: '2.5rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '1.5rem' }}>
              <div style={{
                width: 40, height: 40, borderRadius: 6,
                background: 'linear-gradient(135deg, #C8001E, #8C0015)',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                fontFamily: 'var(--font-display)', fontWeight: 900, fontSize: '0.8rem',
                letterSpacing: '0.02em', color: '#D4A520',
              }}>RCB</div>
              <div>
                <div style={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: '0.75rem', letterSpacing: '0.16em', textTransform: 'uppercase', color: 'var(--t3)' }}>
                  Royal Challengers Bengaluru
                </div>
              </div>
            </div>
            <div className="display-xl" style={{ color: 'var(--t1)', marginBottom: '0.5rem' }}>
              Coaching<br />
              <span style={{ color: 'var(--gold)' }}>Simulator</span>
            </div>
            <p style={{ fontSize: '0.825rem', color: 'var(--t3)', letterSpacing: '0.02em' }}>
              Step into the dugout. Make the call. Win the match.
            </p>
          </div>

          {/* Divider */}
          <div style={{ height: 1, background: 'var(--line)', marginBottom: '1.75rem' }} />

          {/* Tab */}
          <div style={{
            display: 'grid', gridTemplateColumns: '1fr 1fr',
            background: 'var(--bg-1)', borderRadius: 6, padding: 3,
            marginBottom: '1.5rem', border: '1px solid var(--line)',
          }}>
            {['login', 'register'].map(t => (
              <button key={t} onClick={() => setTab(t)} style={{
                padding: '0.5rem',
                background: tab === t ? 'var(--red)' : 'transparent',
                color: tab === t ? '#fff' : 'var(--t3)',
                border: 'none', borderRadius: 4,
                fontFamily: 'var(--font-display)', fontWeight: 700,
                fontSize: '0.75rem', letterSpacing: '0.1em', textTransform: 'uppercase',
                cursor: 'pointer', transition: 'all 0.12s',
              }}>
                {t === 'login' ? 'Sign In' : 'Register'}
              </button>
            ))}
          </div>

          {/* Form */}
          <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '0.875rem' }} className="au d1">
            {tab === 'register' && (
              <div>
                <label className="form-label">Display Name</label>
                <input className="inp" type="text" value={displayName} onChange={e => setDisplayName(e.target.value)} placeholder="Your coach name" />
              </div>
            )}
            <div>
              <label className="form-label">Email</label>
              <input className="inp" type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="you@example.com" />
            </div>
            <div>
              <label className="form-label">Password</label>
              <input className="inp" type="password" value={password} onChange={e => setPassword(e.target.value)} placeholder={tab === 'register' ? 'Minimum 6 characters' : '••••••••'} />
            </div>
            {displayError && <div className="err">{displayError}</div>}
            <button type="submit" disabled={loading} className="btn btn-primary" style={{ width: '100%', marginTop: '0.25rem' }}>
              {loading ? <LoadingSpinner size="sm" /> : (tab === 'login' ? 'Sign In' : 'Create Account')}
            </button>
          </form>

          <p style={{ textAlign: 'center', marginTop: '1.25rem', fontSize: '0.8rem', color: 'var(--t3)' }}>
            {tab === 'login' ? "Don't have an account? " : 'Already registered? '}
            <button onClick={() => setTab(tab === 'login' ? 'register' : 'login')} style={{
              background: 'none', border: 'none', cursor: 'pointer',
              color: 'var(--gold)', fontWeight: 600, fontSize: '0.8rem',
            }}>
              {tab === 'login' ? 'Register' : 'Sign in'}
            </button>
          </p>
        </div>
      </div>
    </div>
  )
}
