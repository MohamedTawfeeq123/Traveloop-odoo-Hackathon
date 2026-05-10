import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { motion } from 'framer-motion'
import api from '../api/axios'
import PageShell from '../components/PageShell'
import Spinner from '../components/Spinner'

function typeBadgeClass(type) {
  const t = (type || '').toLowerCase()
  const map = {
    sightseeing: 'bg-sky-500/20 text-sky-200 border border-sky-400/35',
    food: 'bg-emerald-500/20 text-emerald-200 border border-emerald-400/35',
    adventure: 'bg-orange-500/20 text-orange-200 border border-orange-400/35',
    transport: 'bg-violet-500/20 text-violet-200 border border-violet-400/35',
    accommodation: 'bg-amber-500/20 text-amber-200 border border-amber-400/35',
  }
  return map[t] || 'bg-slate-500/20 text-slate-200 border border-slate-400/25'
}

export default function SharedTrip() {
  const { token } = useParams()
  const navigate = useNavigate()
  const [trip, setTrip] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let cancelled = false
    async function load() {
      setLoading(true)
      setError('')
      try {
        const { data } = await api.get(`/trips/shared/${token}`)
        if (!cancelled) setTrip(data)
      } catch (e) {
        if (!cancelled) setError(e.response?.data?.error || 'Trip not found or is private')
      } finally {
        if (!cancelled) setLoading(false)
      }
    }
    load()
    return () => {
      cancelled = true
    }
  }, [token])

  async function handleCopyTrip() {
    const auth = localStorage.getItem('traveloop_token')
    if (!auth) {
      navigate('/login')
      return
    }
    if (!trip) return
    try {
      const { data } = await api.post('/trips', {
        name: `${trip.name} (copy)`,
        description: trip.description,
        start_date: trip.start_date,
        end_date: trip.end_date,
      })
      navigate(`/trips/${data.id}/builder`)
    } catch (e) {
      alert(e.response?.data?.error || 'Could not duplicate trip.')
    }
  }

  async function copyPageLink() {
    try {
      await navigator.clipboard.writeText(window.location.href)
      alert('Link copied to clipboard.')
    } catch {
      alert('Unable to copy automatically.')
    }
  }

  function openSocial(kind) {
    const url = encodeURIComponent(window.location.href)
    const txt = encodeURIComponent(`Traveloop itinerary: ${trip?.name || 'Trip'}`)
    const targets = {
      twitter: `https://twitter.com/intent/tweet?text=${txt}&url=${url}`,
      whatsapp: `https://wa.me/?text=${txt}%20${url}`,
      facebook: `https://www.facebook.com/sharer/sharer.php?u=${url}`,
    }
    const href = targets[kind]
    if (href) window.open(href, '_blank', 'noopener,noreferrer')
  }

  async function nativeShare() {
    try {
      if (navigator.share) {
        await navigator.share({
          title: trip?.name || 'Traveloop trip',
          text: 'View this itinerary on Traveloop',
          url: window.location.href,
        })
      } else {
        await copyPageLink()
      }
    } catch {
      /* user cancelled share sheet */
    }
  }

  if (loading) {
    return (
      <PageShell>
        <div className="min-h-screen flex items-center justify-center py-24">
          <Spinner />
        </div>
      </PageShell>
    )
  }

  if (error || !trip) {
    return (
      <PageShell>
        <div className="min-h-screen flex items-center justify-center px-4 py-20">
          <div className="tp-panel p-10 max-w-md text-center">
            <p className="text-xl font-semibold text-white mb-2">Trip not found or is private</p>
            <p className="text-slate-400 text-sm">{error}</p>
            <button type="button" onClick={() => navigate('/')} className="mt-8 tp-btn-primary">
              Go home
            </button>
          </div>
        </div>
      </PageShell>
    )
  }

  const stops = [...(trip.stops || [])].sort((a, b) => (a.order_index || 0) - (b.order_index || 0))

  return (
    <PageShell>
      <div className="max-w-3xl mx-auto px-4 py-16 md:py-20">
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45 }}
          className="tp-panel p-8 md:p-10 border border-white/15"
        >
          <div className="flex flex-wrap gap-4 justify-between items-start mb-10">
            <div>
              <p className="text-xs font-semibold text-violet-300/90 tracking-[0.2em] uppercase">Shared trip</p>
              <h1 className="font-display text-4xl font-semibold text-white mt-3 tracking-tight">{trip.name}</h1>
              <p className="text-amber-200/90 font-medium mt-2">
                {trip.start_date && trip.end_date ? `${trip.start_date} → ${trip.end_date}` : 'Flexible dates'}
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button type="button" onClick={handleCopyTrip} className="tp-btn-primary text-sm py-2.5 px-4">
                Copy trip
              </button>
              <button
                type="button"
                onClick={copyPageLink}
                className="rounded-xl border border-white/15 px-4 py-2.5 text-sm text-slate-200 hover:bg-white/5"
              >
                Copy link
              </button>
              <button
                type="button"
                onClick={nativeShare}
                className="rounded-xl border border-violet-400/35 bg-violet-500/10 text-violet-200 px-4 py-2.5 text-sm hover:bg-violet-500/20"
              >
                Share…
              </button>
            </div>
          </div>

          <div className="flex flex-wrap gap-2 mb-10 pb-8 border-b border-white/10">
            <span className="text-sm text-slate-500 self-center mr-2">Share via</span>
            <button
              type="button"
              onClick={() => openSocial('twitter')}
              className="rounded-lg bg-slate-900 text-white px-3 py-1.5 text-xs border border-white/10 hover:bg-slate-800"
            >
              X / Twitter
            </button>
            <button
              type="button"
              onClick={() => openSocial('whatsapp')}
              className="rounded-lg bg-emerald-600 text-white px-3 py-1.5 text-xs hover:bg-emerald-500"
            >
              WhatsApp
            </button>
            <button
              type="button"
              onClick={() => openSocial('facebook')}
              className="rounded-lg bg-blue-600 text-white px-3 py-1.5 text-xs hover:bg-blue-500"
            >
              Facebook
            </button>
          </div>

          {trip.description ? (
            <p className="text-slate-300 mb-10 whitespace-pre-line leading-relaxed">{trip.description}</p>
          ) : null}

          <div className="space-y-10">
            {stops.map((stop) => (
              <section key={stop.id}>
                <div className="border-b border-white/10 pb-4 mb-5">
                  <h2 className="text-2xl font-semibold text-white">{stop.city}</h2>
                  <p className="text-sm text-slate-400 mt-1">
                    {stop.country ? `${stop.country} · ` : ''}
                    {stop.arrival_date || '?'} → {stop.departure_date || '?'}
                  </p>
                </div>
                <ul className="space-y-3">
                  {(stop.activities || []).length === 0 ? (
                    <li className="text-slate-500 text-sm">No activities listed.</li>
                  ) : null}
                  {(stop.activities || []).map((act) => (
                    <li
                      key={act.id}
                      className="flex flex-wrap gap-3 justify-between border border-white/10 rounded-xl px-4 py-3 bg-white/[0.03]"
                    >
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-semibold text-white">{act.name}</span>
                          <span className={`text-xs px-2 py-0.5 rounded-full capitalize ${typeBadgeClass(act.type)}`}>
                            {act.type}
                          </span>
                        </div>
                        <p className="text-sm text-slate-400 mt-1">
                          {act.time_of_day || 'Flexible'} · ₹{Number(act.cost || 0).toLocaleString()} · {act.duration_minutes || 60} min
                        </p>
                      </div>
                    </li>
                  ))}
                </ul>
              </section>
            ))}
          </div>
        </motion.div>
      </div>
    </PageShell>
  )
}
