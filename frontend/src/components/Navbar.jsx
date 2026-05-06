import { Link, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

const LINKS = [
  { to: '/dashboard',  label: 'Overview' },
  { to: '/play',       label: 'Simulator' },
  { to: '/tournament', label: 'Tournament' },
  { to: '/leaderboard', label: 'Rankings' },
  { to: '/profile',    label: 'Profile' },
]

export default function Navbar() {
  const { user, logout } = useAuth()
  const location = useLocation()
  const navigate = useNavigate()
  if (!user) return null

  const active = (p) => location.pathname === p

  return (
    <nav style={{
      background: 'rgba(6,6,8,0.97)',
      borderBottom: '1px solid rgba(200,0,30,0.2)',
      backdropFilter: 'blur(20px)',
      position: 'sticky', top: 0, zIndex: 50,
    }}>
      {/* Red ticker strip */}
      <div style={{ height: 2, background: 'linear-gradient(90deg, #C8001E 0%, rgba(200,0,30,0.3) 60%, transparent 100%)' }} />

      <div className="wrap">
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', height: 52 }}>

          {/* Brand */}
          <Link to="/dashboard" style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', textDecoration: 'none' }}>
            <div style={{
              background: 'linear-gradient(135deg, #C8001E, #8C0015)',
              width: 32, height: 32, borderRadius: 4,
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontFamily: 'var(--font-display)', fontWeight: 900,
              fontSize: '0.75rem', letterSpacing: '0.04em', color: '#D4A520',
              flexShrink: 0,
            }}>RCB</div>
            <div>
              <div style={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: '0.85rem', letterSpacing: '0.1em', textTransform: 'uppercase', color: '#D4A520', lineHeight: 1 }}>
                Coaching Simulator
              </div>
              <div style={{ fontFamily: 'var(--font-display)', fontSize: '0.6rem', color: 'var(--t3)', letterSpacing: '0.1em', textTransform: 'uppercase', marginTop: 1 }}>
                IPL Strategy · 2025
              </div>
            </div>
          </Link>

          {/* Nav */}
          <div style={{ display: 'flex', gap: 2 }}>
            {LINKS.map(l => (
              <Link key={l.to} to={l.to} style={{
                display: 'flex', alignItems: 'center',
                padding: '0.375rem 0.75rem',
                fontFamily: 'var(--font-display)', fontWeight: 700,
                fontSize: '0.75rem', letterSpacing: '0.1em', textTransform: 'uppercase',
                textDecoration: 'none',
                color: active(l.to) ? '#F0F0F0' : 'var(--t3)',
                borderBottom: active(l.to) ? '2px solid var(--red)' : '2px solid transparent',
                transition: 'all 0.12s',
              }}
              onMouseEnter={e => { if (!active(l.to)) e.currentTarget.style.color = 'var(--t2)' }}
              onMouseLeave={e => { if (!active(l.to)) e.currentTarget.style.color = 'var(--t3)' }}
              >
                {l.label}
              </Link>
            ))}
          </div>

          {/* User */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.875rem' }}>
            <div style={{ textAlign: 'right' }}>
              <div style={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: '0.8rem', letterSpacing: '0.04em', color: 'var(--t1)', textTransform: 'uppercase' }}>
                {user.display_name}
              </div>
            </div>
            <button
              onClick={() => { logout(); navigate('/') }}
              style={{
                padding: '0.35rem 0.75rem',
                background: 'transparent',
                border: '1px solid rgba(200,0,30,0.3)',
                borderRadius: 4,
                color: 'var(--t3)',
                fontFamily: 'var(--font-display)', fontWeight: 600,
                fontSize: '0.7rem', letterSpacing: '0.08em', textTransform: 'uppercase',
                cursor: 'pointer', transition: 'all 0.12s',
              }}
              onMouseEnter={e => { e.currentTarget.style.borderColor = 'var(--red)'; e.currentTarget.style.color = '#f87171' }}
              onMouseLeave={e => { e.currentTarget.style.borderColor = 'rgba(200,0,30,0.3)'; e.currentTarget.style.color = 'var(--t3)' }}
            >
              Sign Out
            </button>
          </div>
        </div>
      </div>
    </nav>
  )
}
