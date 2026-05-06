import { createContext, useContext, useState, useEffect, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import client from '../api/client'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    const stored = localStorage.getItem('rcb_user')
    return stored ? JSON.parse(stored) : null
  })
  const [token, setToken] = useState(() => localStorage.getItem('rcb_token'))
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)

  const login = useCallback(async (email, password) => {
    setLoading(true)
    setError(null)
    try {
      const res = await client.post('/auth/login', { email, password })
      const { access_token, user: userData } = res.data
      localStorage.setItem('rcb_token', access_token)
      localStorage.setItem('rcb_user', JSON.stringify(userData))
      setToken(access_token)
      setUser(userData)
      return { success: true }
    } catch (err) {
      const msg = err.response?.data?.detail || 'Login failed. Check your credentials.'
      setError(msg)
      return { success: false, error: msg }
    } finally {
      setLoading(false)
    }
  }, [])

  const register = useCallback(async (email, password, display_name) => {
    setLoading(true)
    setError(null)
    try {
      const res = await client.post('/auth/register', { email, password, display_name })
      const { access_token, user: userData } = res.data
      localStorage.setItem('rcb_token', access_token)
      localStorage.setItem('rcb_user', JSON.stringify(userData))
      setToken(access_token)
      setUser(userData)
      return { success: true }
    } catch (err) {
      const msg = err.response?.data?.detail || 'Registration failed. Try again.'
      setError(msg)
      return { success: false, error: msg }
    } finally {
      setLoading(false)
    }
  }, [])

  const logout = useCallback(() => {
    localStorage.removeItem('rcb_token')
    localStorage.removeItem('rcb_user')
    setToken(null)
    setUser(null)
  }, [])

  const refreshUser = useCallback(async () => {
    try {
      const res = await client.get('/profile/me')
      const updated = res.data
      localStorage.setItem('rcb_user', JSON.stringify(updated))
      setUser(updated)
    } catch (err) {
      // silently fail
    }
  }, [])

  const clearError = useCallback(() => setError(null), [])

  return (
    <AuthContext.Provider value={{ user, token, loading, error, login, register, logout, refreshUser, clearError }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used within AuthProvider')
  return ctx
}
