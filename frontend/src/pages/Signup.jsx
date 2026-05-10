import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import { useAuth } from '../context/AuthContext'
import ForgotPasswordModal from '../components/ForgotPasswordModal'
import AuthLayout from '../components/AuthLayout'

export default function Signup() {
  const { register } = useAuth()
  const navigate = useNavigate()
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [forgotOpen, setForgotOpen] = useState(false)

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')
    if (password !== confirm) {
      setError('Passwords do not match.')
      return
    }
    if (password.length < 6) {
      setError('Password must be at least 6 characters.')
      return
    }
    setLoading(true)
    try {
      await register(name, email, password)
      navigate('/')
    } catch (err) {
      const msg = err.response?.data?.error || 'Signup failed. Try again.'
      setError(msg)
    } finally {
      setLoading(false)
    }
  }

  return (
    <AuthLayout>
      <motion.div className="tp-glass rounded-[1.65rem] p-9 border border-white/18 shadow-[0_25px_80px_-20px_rgba(0,0,0,0.65)]">
        <div className="text-center mb-8">
          <div className="inline-block text-4xl mb-1">✈️</div>
          <h1 className="font-display text-3xl sm:text-[2rem] font-semibold tracking-tight text-transparent bg-clip-text bg-gradient-to-r from-white via-violet-200 to-amber-200/90">
            Join Traveloop
          </h1>
          <p className="text-slate-400 text-sm mt-2">Create your account</p>
        </div>
        <form onSubmit={handleSubmit} className="space-y-4">
          {error ? (
            <div className="rounded-xl border border-red-500/35 bg-red-500/10 text-red-200 text-sm px-4 py-3">{error}</div>
          ) : null}
          <div>
            <label htmlFor="name" className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2">
              Name
            </label>
            <input
              id="name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
              className="tp-input-dark"
            />
          </div>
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
              autoComplete="new-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              className="tp-input-dark"
            />
          </div>
          <div>
            <label htmlFor="confirm" className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2">
              Confirm password
            </label>
            <input
              id="confirm"
              type="password"
              autoComplete="new-password"
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
              required
              className="tp-input-dark"
            />
          </div>
          <motion.button
            type="submit"
            disabled={loading}
            whileTap={{ scale: loading ? 1 : 0.98 }}
            className="w-full tp-btn-primary py-3 text-[15px] disabled:pointer-events-none"
          >
            {loading ? 'Creating account…' : 'Sign up'}
          </motion.button>
        </form>
        <p className="text-center text-sm text-slate-400 mt-8">
          Already have an account?{' '}
          <Link to="/login" className="text-violet-300/95 hover:text-amber-200 font-medium transition-colors">
            Log in
          </Link>
        </p>
        <p className="text-center text-sm mt-3">
          <button type="button" onClick={() => setForgotOpen(true)} className="text-slate-500 hover:text-violet-300 transition-colors">
            Forgot password?
          </button>
        </p>
      </motion.div>
      <ForgotPasswordModal open={forgotOpen} onClose={() => setForgotOpen(false)} />
    </AuthLayout>
  )
}
