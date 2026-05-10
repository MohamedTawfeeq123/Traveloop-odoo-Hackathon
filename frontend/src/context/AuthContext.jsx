import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import api from '../api/axios'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [token, setToken] = useState(() => localStorage.getItem('traveloop_token'))
  const [bootstrapping, setBootstrapping] = useState(true)

  useEffect(() => {
    let cancelled = false
    async function bootstrap() {
      const stored = localStorage.getItem('traveloop_token')
      if (!stored) {
        if (!cancelled) setBootstrapping(false)
        return
      }
      try {
        const { data } = await api.get('/auth/me')
        if (!cancelled) {
          setUser(data)
          setToken(stored)
        }
      } catch {
        localStorage.removeItem('traveloop_token')
        if (!cancelled) {
          setUser(null)
          setToken(null)
        }
      } finally {
        if (!cancelled) setBootstrapping(false)
      }
    }
    bootstrap()
    return () => {
      cancelled = true
    }
  }, [])

  const login = useCallback(async (email, password) => {
    const { data } = await api.post('/auth/login', { email, password })
    localStorage.setItem('traveloop_token', data.token)
    setToken(data.token)
    setUser(data.user)
    return data.user
  }, [])

  const register = useCallback(async (name, email, password) => {
    const { data } = await api.post('/auth/register', { name, email, password })
    localStorage.setItem('traveloop_token', data.token)
    setToken(data.token)
    setUser(data.user)
    return data.user
  }, [])

  const logout = useCallback(() => {
    localStorage.removeItem('traveloop_token')
    setToken(null)
    setUser(null)
  }, [])

  const refreshProfile = useCallback(async () => {
    const stored = localStorage.getItem('traveloop_token')
    if (!stored) return null
    const { data } = await api.get('/auth/me')
    setUser(data)
    return data
  }, [])

  const value = useMemo(
    () => ({
      user,
      token,
      bootstrapping,
      login,
      register,
      logout,
      refreshProfile,
    }),
    [user, token, bootstrapping, login, register, logout, refreshProfile],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used within AuthProvider')
  return ctx
}
