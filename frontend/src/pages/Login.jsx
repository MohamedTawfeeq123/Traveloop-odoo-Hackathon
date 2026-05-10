import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import { useAuth } from '../context/AuthContext'
import ForgotPasswordModal from '../components/ForgotPasswordModal'
import AuthLayout from '../components/AuthLayout'

export default function Login() {
  const { login } = useAuth()
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [forgotOpen, setForgotOpen] = useState(false)

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      const u = await login(email, password)
      if (u?.is_admin) {
        navigate('/admin')
      } else {
        navigate('/')
      }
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
      <motion.div className="tp-glass rounded-[1.65rem] p-9 border border-white/18 shadow-[0_25px_80px_-20px_rgba(0,0,0,0.65)]">
        <div className="text-center mb-8">
          <motion.div
            className="inline-block text-4xl mb-1"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.08 }}
          >
            ✈️
          </motion.div>
          <h1 className="font-display text-3xl sm:text-[2rem] font-semibold tracking-tight text-transparent bg-clip-text bg-gradient-to-r from-white via-violet-200 to-amber-200/90">
            Welcome back
          </h1>
          <p className="text-slate-400 text-sm mt-2">Sign in to Traveloop</p>
        </div>
        <form onSubmit={handleSubmit} className="space-y-5">
          {error ? (
            <div className="rounded-xl border border-red-500/35 bg-red-500/10 text-red-200 text-sm px-4 py-3">{error}</div>
          ) : null}
          <div>
            <label htmlFor="email" className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2">
              Email
            </label>
            <input
              id="email"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              className="tp-input-dark"
            />
          </div>
          <div>
            <label htmlFor="password" className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2">
              Password
            </label>
            <input
              id="password"
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              className="tp-input-dark"
            />
            <button
              type="button"
              onClick={() => setForgotOpen(true)}
              className="text-sm text-violet-300/90 hover:text-amber-200/90 mt-3 transition-colors"
            >
              Forgot password?
            </button>
          </div>
          <motion.button
            type="submit"
            disabled={loading}
            whileTap={{ scale: loading ? 1 : 0.98 }}
            className="w-full tp-btn-primary py-3 text-[15px] disabled:pointer-events-none"
          >
            {loading ? 'Signing in…' : 'Sign in'}
          </motion.button>
        </form>
        <p className="text-center text-sm text-slate-400 mt-8">
          Need an account?{' '}
          <Link to="/signup" className="text-violet-300/95 hover:text-amber-200 font-medium transition-colors">
            Sign up
          </Link>
        </p>
        <div className="mt-6">
          <Link
            to="/admin/login"
            className="group flex w-full items-center justify-center gap-2 rounded-xl border border-white/20 bg-white/[0.03] px-4 py-3 text-sm font-medium text-slate-400 transition-all hover:border-amber-400/35 hover:bg-white/[0.06] hover:text-slate-200"
          >
            <svg
              className="h-4 w-4 text-amber-400/70 group-hover:text-amber-300 transition-colors"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth={1.6}
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M9 12.75 11.25 15 15 9.75m-3-7.036A11.959 11.959 0 0 1 3.598 6 11.99 11.99 0 0 0 3 9.749c0 5.592 3.824 10.29 9 11.623 5.176-1.332 9-6.03 9-11.622 0-1.31-.21-2.571-.598-3.751h-.152c-3.196 0-6.1-1.248-8.25-3.285Z"
              />
            </svg>
            Admin login
          </Link>
        </div>
      </motion.div>
      <ForgotPasswordModal open={forgotOpen} onClose={() => setForgotOpen(false)} />
    </AuthLayout>
  )
}
