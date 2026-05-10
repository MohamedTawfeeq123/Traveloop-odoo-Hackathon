import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import api from '../api/axios'
import TripCard from '../components/TripCard'
import { useAuth } from '../context/AuthContext'
import PageShell from '../components/PageShell'
import Spinner from '../components/Spinner'

const statItem = {
  hidden: { opacity: 0, y: 14 },
  show: (i) => ({ opacity: 1, y: 0, transition: { delay: 0.06 * i, duration: 0.4 } }),
}

export default function Dashboard() {
  const { user, bootstrapping } = useAuth()
  const navigate = useNavigate()
  const [trips, setTrips] = useState([])
  const [budgetHighlights, setBudgetHighlights] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let cancelled = false
    async function load() {
      setLoading(true)
      setError('')
      try {
        const { data } = await api.get('/trips')
        const list = Array.isArray(data) ? data : []
        if (!cancelled) setTrips(list)
        const slice = list.slice(0, 4)
        const hl = await Promise.all(
          slice.map(async (t) => {
            try {
              const { data: rows } = await api.get(`/budget/${t.id}`)
              const total = (Array.isArray(rows) ? rows : []).reduce((s, r) => s + Number(r.amount || 0), 0)
              return { id: t.id, name: t.name, total }
            } catch {
              return { id: t.id, name: t.name, total: 0 }
            }
          }),
        )
        if (!cancelled) setBudgetHighlights(hl)
      } catch (e) {
        if (!cancelled) setError(e.response?.data?.error || 'Could not load trips.')
      } finally {
        if (!cancelled) setLoading(false)
      }
    }
    if (!bootstrapping && user) load()
    return () => {
      cancelled = true
    }
  }, [bootstrapping, user])

  async function handleDelete(id) {
    if (!window.confirm('Delete this trip?')) return
    try {
      await api.delete(`/trips/${id}`)
      setTrips((t) => t.filter((x) => x.id !== id))
    } catch (e) {
      alert(e.response?.data?.error || 'Delete failed')
    }
  }

  const featured = [
    { city: 'Paris', flag: '🇫🇷' },
    { city: 'Tokyo', flag: '🇯🇵' },
    { city: 'Bali', flag: '🇮🇩' },
    { city: 'New York', flag: '🇺🇸' },
    { city: 'Rome', flag: '🇮🇹' },
    { city: 'Barcelona', flag: '🇪🇸' },
  ]

  const citiesExplored = trips.reduce((sum, t) => sum + (t.stop_count || 0), 0)

  if (bootstrapping) {
    return (
      <PageShell>
        <div className="min-h-screen flex items-center justify-center pt-20">
          <Spinner />
        </div>
      </PageShell>
    )
  }

  return (
    <PageShell>
      <div className="max-w-6xl mx-auto pt-28 px-4 pb-20">
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45 }}
          className="relative rounded-3xl overflow-hidden border border-white/12 mb-12 p-8 sm:p-10 bg-gradient-to-br from-violet-600/25 via-indigo-600/15 to-slate-950/60 backdrop-blur-xl"
        >
          <div className="absolute top-0 right-0 w-64 h-64 bg-amber-400/10 rounded-full blur-[80px] pointer-events-none" />
          <div className="relative flex flex-col lg:flex-row lg:items-end lg:justify-between gap-6">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-violet-200/80 mb-2">Your journey hub</p>
              <h1 className="font-display text-4xl sm:text-[2.75rem] font-semibold text-white tracking-tight">
                Welcome back, {user?.name}
              </h1>
              <p className="text-slate-300/90 mt-3 text-lg max-w-xl">
                Plan itineraries, balance budgets, and wander with clarity — all in one luminous workspace.
              </p>
            </div>
            <motion.button
              type="button"
              onClick={() => navigate('/trips/new')}
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              className="shrink-0 tp-btn-primary px-8 py-3 text-base shadow-xl"
            >
              Plan new trip
            </motion.button>
          </div>
        </motion.div>

        <div className="grid sm:grid-cols-2 gap-5 mb-14">
          <motion.div variants={statItem} custom={0} initial="hidden" animate="show" className="tp-panel group">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">Total trips</p>
            <p className="text-4xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-violet-300 to-indigo-300 mt-2">{trips.length}</p>
          </motion.div>
          <motion.div variants={statItem} custom={1} initial="hidden" animate="show" className="tp-panel group">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">Cities explored</p>
            <p className="text-4xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-amber-300 to-orange-300 mt-2">{citiesExplored}</p>
          </motion.div>
        </div>

        <h2 className="font-display text-2xl font-semibold text-white mb-6">Budget highlights</h2>
        {!loading && budgetHighlights.length > 0 ? (
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-16">
            {budgetHighlights.map((h, idx) => (
              <motion.button
                key={h.id}
                type="button"
                onClick={() => navigate(`/trips/${h.id}/budget`)}
                initial={{ opacity: 0, y: 12 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: idx * 0.05 }}
                whileHover={{ y: -4 }}
                className="tp-panel text-left border-emerald-500/10 hover:border-emerald-400/30"
              >
                <p className="text-[11px] font-semibold text-slate-500 uppercase tracking-wide line-clamp-1">{h.name}</p>
                <p className="text-2xl font-bold text-emerald-300 mt-2">₹{h.total.toLocaleString()}</p>
                <p className="text-sm text-violet-300/90 mt-3">Open budget →</p>
              </motion.button>
            ))}
          </div>
        ) : !loading && trips.length === 0 ? (
          <p className="text-slate-500 text-sm mb-16">Create a trip and add budget rows to see highlights here.</p>
        ) : null}

        <h2 className="font-display text-2xl font-semibold text-white mb-6">Your recent trips</h2>
        {error ? <div className="text-red-400 mb-4">{error}</div> : null}
        {loading ? (
          <div className="flex justify-center py-20">
            <Spinner />
          </div>
        ) : trips.length === 0 ? (
          <div className="tp-panel p-12 text-center text-slate-400">
            No trips yet. Start by planning your first adventure.
          </div>
        ) : (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-7">
            {trips.slice(0, 3).map((trip) => (
              <TripCard key={trip.id} trip={trip} onDelete={handleDelete} />
            ))}
          </div>
        )}

        <h2 className="font-display text-2xl font-semibold text-white mt-16 mb-6">Recommended destinations</h2>
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {featured.map((f, i) => (
            <motion.div
              key={f.city}
              initial={{ opacity: 0, y: 14 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.04 }}
              whileHover={{ y: -5 }}
              className="tp-panel flex flex-col gap-4 border-white/10 bg-gradient-to-br from-white/[0.07] to-transparent"
            >
              <div className="flex items-center gap-3">
                <span className="text-3xl drop-shadow-lg">{f.flag}</span>
                <span className="text-lg font-semibold text-white">{f.city}</span>
              </div>
              <button
                type="button"
                onClick={() => navigate('/cities')}
                className="rounded-lg border border-violet-400/40 bg-violet-500/10 text-violet-200 px-4 py-2 text-sm hover:bg-violet-500/20 transition self-start"
              >
                Explore
              </button>
            </motion.div>
          ))}
        </div>

        <p className="text-center mt-14 text-sm text-slate-500">
          Looking for more?{' '}
          <Link to="/trips" className="text-violet-300 font-medium hover:text-amber-200 transition-colors">
            View all trips
          </Link>
        </p>
      </div>
    </PageShell>
  )
}
