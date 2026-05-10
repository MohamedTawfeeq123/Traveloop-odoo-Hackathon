import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import api from '../api/axios'
import TripCard from '../components/TripCard'
import PageShell from '../components/PageShell'
import Spinner from '../components/Spinner'

export default function MyTrips() {
  const navigate = useNavigate()
  const [trips, setTrips] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let cancelled = false
    async function load() {
      setLoading(true)
      setError('')
      try {
        const { data } = await api.get('/trips')
        if (!cancelled) setTrips(Array.isArray(data) ? data : [])
      } catch (e) {
        if (!cancelled) setError(e.response?.data?.error || 'Could not load trips.')
      } finally {
        if (!cancelled) setLoading(false)
      }
    }
    load()
    return () => {
      cancelled = true
    }
  }, [])

  async function handleDelete(id) {
    if (!window.confirm('Delete this trip permanently?')) return
    try {
      await api.delete(`/trips/${id}`)
      setTrips((t) => t.filter((x) => x.id !== id))
    } catch (e) {
      alert(e.response?.data?.error || 'Delete failed')
    }
  }

  return (
    <PageShell>
      <div className="max-w-6xl mx-auto pt-28 px-4 pb-20">
        <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-6 mb-12">
          <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4 }}>
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-violet-300/70 mb-2">Collections</p>
            <h1 className="font-display text-4xl font-semibold text-white tracking-tight">My trips</h1>
            <p className="text-slate-400 mt-2">Manage every journey in one shimmering grid.</p>
          </motion.div>
          <motion.button
            type="button"
            onClick={() => navigate('/trips/new')}
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            className="tp-btn-primary px-7 py-3 self-start shrink-0"
          >
            Create new trip
          </motion.button>
        </div>

        {error ? <div className="text-red-400 mb-4">{error}</div> : null}

        {loading ? (
          <div className="flex justify-center py-28">
            <Spinner />
          </div>
        ) : trips.length === 0 ? (
          <div className="tp-panel p-14 text-center text-slate-400">No trips yet! Start planning.</div>
        ) : (
          <div className="grid md:grid-cols-2 gap-7">
            {trips.map((trip, idx) => (
              <motion.div
                key={trip.id}
                initial={{ opacity: 0, y: 22 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: '-20px' }}
                transition={{ delay: idx * 0.04, duration: 0.42 }}
              >
                <TripCard trip={trip} onDelete={handleDelete} />
              </motion.div>
            ))}
          </div>
        )}
      </div>
    </PageShell>
  )
}
