import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import AuthLayout from '../components/AuthLayout'

export default function AdminLogin() {
  const { login } = useAuth()
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      const u = await login(email, password)
      if (!u?.is_admin) {
        setError('This account is not an administrator. Sign in from the regular page for traveler access.')
        return
      }
      navigate('/admin')
    } catch (err) {
      let msg = err.response?.data?.error
      if (!msg) {
        if (err.code === 'ERR_NETWORK' || err.message === 'Network Error') {
          msg =
            'Cannot reach the server. Open a terminal, cd to traveloop/backend, activate venv, run python app.py, and keep it running.'
        } else {
          msg = err.message || 'Login failed. Try again.'
        }
      }
      setError(msg)
    } finally {
      setLoading(false)
    }
  }

  return (
    <AuthLayout>
      <div className="tp-glass rounded-[1.65rem] p-9 border border-white/18 shadow-[0_25px_80px_-20px_rgba(0,0,0,0.65)]">
        <div className="text-center mb-8">
          <AdminLockIcon />
          <h1 className="font-display text-3xl sm:text-[2rem] font-semibold tracking-tight text-transparent bg-clip-text bg-gradient-to-r from-white via-violet-200 to-amber-200/90 mt-3">
            Admin access
          </h1>
          <p className="text-slate-400 text-sm mt-2">Restricted sign-in for Traveloop operators only.</p>
        </div>
        <form onSubmit={handleSubmit} className="space-y-5">
          {error ? (
            <div className="rounded-xl border border-red-500/35 bg-red-500/10 text-red-200 text-sm px-4 py-3">{error}</div>
          ) : null}
          <div>
            <label htmlFor="admin-email" className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2">
              Email
            </label>
            <input
              id="admin-email"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              className="tp-input-dark"
              placeholder="admin@example.com"
            />
          </div>
          <div>
            <label htmlFor="admin-password" className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2">
              Password
            </label>
            <input
              id="admin-password"
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              className="tp-input-dark"
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="relative w-full overflow-hidden rounded-xl bg-gradient-to-r from-slate-800 to-slate-900 text-slate-100 py-3 font-medium border border-white/15 shadow-lg transition hover:border-amber-400/40 hover:shadow-amber-500/10 disabled:opacity-55"
          >
            <span className="relative z-10">{loading ? 'Verifying…' : 'Continue to dashboard'}</span>
          </button>
        </form>
        <p className="text-center text-sm text-slate-500 mt-8">
          <Link to="/login" className="text-violet-300/90 hover:text-amber-200/95 transition-colors font-medium">
            ← Traveler sign in
          </Link>
        </p>
      </div>
    </AuthLayout>
  )
}

function AdminLockIcon() {
  return (
    <div className="inline-flex h-14 w-14 items-center justify-center rounded-2xl border border-white/15 bg-white/5 text-amber-200/90 backdrop-blur-sm shadow-inner shadow-violet-500/10">
      <svg className="h-7 w-7 opacity-95" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M16.5 10.5V6.75a4.5 4.5 0 11-9 0v3.75m-.75 11.025h15c.621 0 1.125-.504 1.125-1.125V16.5a9 9 0 10-18 0v2.25c0 .621.504 1.125 1.125 1.125z" />
      </svg>
    </div>
  )
}
