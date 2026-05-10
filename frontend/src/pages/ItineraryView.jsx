import { useEffect, useMemo, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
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

function parseYmdLocal(ymd) {
  if (!ymd || typeof ymd !== 'string') return null
  const parts = ymd.split('-').map(Number)
  if (parts.length !== 3 || parts.some((x) => Number.isNaN(x))) return null
  return new Date(parts[0], parts[1] - 1, parts[2])
}

function enumerateDates(startStr, endStr) {
  if (!startStr || !endStr || endStr < startStr) return []
  const days = []
  const cur = parseYmdLocal(startStr)
  const end = parseYmdLocal(endStr)
  if (!cur || !end) return []
  const walk = new Date(cur)
  while (walk <= end) {
    const y = walk.getFullYear()
    const m = String(walk.getMonth() + 1).padStart(2, '0')
    const d = String(walk.getDate()).padStart(2, '0')
    days.push(`${y}-${m}-${d}`)
    walk.setDate(walk.getDate() + 1)
  }
  return days
}

function activityMatchesCalendarDay(act, stop, trip, dayStr) {
  if (act.activity_date) {
    return act.activity_date === dayStr
  }
  const anchor = stop.arrival_date || stop.departure_date || trip?.start_date
  return anchor === dayStr
}

export default function ItineraryView() {
  const { id } = useParams()
  const [trip, setTrip] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [viewMode, setViewMode] = useState('list')
  const [shareOpen, setShareOpen] = useState(false)
  const [shareUrl, setShareUrl] = useState('')
  const [shareLoading, setShareLoading] = useState(false)
  const [copyDone, setCopyDone] = useState(false)

  useEffect(() => {
    let cancelled = false
    async function load() {
      setLoading(true)
      setError('')
      try {
        const { data } = await api.get(`/trips/${id}`)
        if (!cancelled) setTrip(data)
      } catch (e) {
        if (!cancelled) setError(e.response?.data?.error || 'Could not load trip.')
      } finally {
        if (!cancelled) setLoading(false)
      }
    }
    load()
    return () => {
      cancelled = true
    }
  }, [id])

  const stops = useMemo(
    () => [...(trip?.stops || [])].sort((a, b) => (a.order_index || 0) - (b.order_index || 0)),
    [trip],
  )

  const totalCost = useMemo(() => {
    let sum = 0
    stops.forEach((s) => {
      ;(s.activities || []).forEach((a) => {
        sum += Number(a.cost || 0)
      })
    })
    return sum
  }, [stops])

  const calendarDays = useMemo(() => {
    if (!trip?.start_date || !trip?.end_date) return []
    return enumerateDates(trip.start_date, trip.end_date)
  }, [trip])

  async function handleShare() {
    setShareLoading(true)
    setCopyDone(false)
    try {
      const { data } = await api.post(`/trips/${id}/share`)
      const path = data.share_url || `/shared/${data.share_token}`
      const full = `${window.location.origin}${path}`
      setShareUrl(full)
      setShareOpen(true)
    } catch (e) {
      alert(e.response?.data?.error || 'Could not create share link.')
    } finally {
      setShareLoading(false)
    }
  }

  async function copyShare() {
    try {
      await navigator.clipboard.writeText(shareUrl)
      setCopyDone(true)
      setTimeout(() => setCopyDone(false), 2000)
    } catch {
      alert('Copy failed — select and copy manually.')
    }
  }

  if (loading) {
    return (
      <PageShell>
        <div className="min-h-screen flex justify-center items-center pt-20">
          <Spinner />
        </div>
      </PageShell>
    )
  }

  if (!trip) {
    return (
      <PageShell>
        <div className="min-h-screen pt-28 px-4 text-center text-red-400">{error || 'Not found.'}</div>
      </PageShell>
    )
  }

  return (
    <PageShell>
      <div className="max-w-5xl mx-auto pt-28 px-4 pb-20">
        <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-6 mb-10">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-violet-300/70 mb-2">Itinerary</p>
            <h1 className="font-display text-4xl font-semibold text-white tracking-tight">{trip.name}</h1>
            <p className="text-amber-200/90 font-medium mt-2">
              {trip.start_date && trip.end_date ? `${trip.start_date} → ${trip.end_date}` : 'Flexible dates'}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <div className="inline-flex rounded-xl border border-white/15 bg-white/5 backdrop-blur-sm overflow-hidden p-0.5">
              <button
                type="button"
                onClick={() => setViewMode('list')}
                className={`px-4 py-2 text-sm font-medium rounded-lg transition ${
                  viewMode === 'list'
                    ? 'bg-gradient-to-r from-violet-600 to-indigo-600 text-white shadow-md'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                List
              </button>
              <button
                type="button"
                onClick={() => setViewMode('calendar')}
                className={`px-4 py-2 text-sm font-medium rounded-lg transition ${
                  viewMode === 'calendar'
                    ? 'bg-gradient-to-r from-violet-600 to-indigo-600 text-white shadow-md'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                Calendar
              </button>
            </div>
            <Link
              to={`/trips/${id}/builder`}
              className="rounded-xl border border-white/15 bg-white/5 px-4 py-2 text-sm font-medium text-slate-100 text-center hover:bg-white/10 transition"
            >
              Edit itinerary
            </Link>
            <button
              type="button"
              onClick={handleShare}
              disabled={shareLoading}
              className="tp-btn-primary text-sm px-5 py-2 disabled:opacity-55"
            >
              {shareLoading ? 'Sharing…' : 'Share'}
            </button>
          </div>
        </div>

        {error ? <div className="text-red-400 mb-4">{error}</div> : null}

        {viewMode === 'list' ? (
          <div className="space-y-8 border-l border-white/10 ml-4 pl-6 md:ml-6 md:pl-8">
            {stops.map((stop, si) => (
              <motion.section
                key={stop.id}
                initial={{ opacity: 0, y: 14 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: si * 0.04 }}
                className="relative tp-panel ml-2"
              >
                <span
                  className="absolute -left-[calc(1.5rem+5px)] md:-left-[calc(2rem+5px)] top-7 h-3 w-3 rounded-full bg-gradient-to-br from-violet-400 to-indigo-500 shadow-[0_0_14px_rgba(139,92,246,0.6)] ring-4 ring-[#070b14]"
                  aria-hidden
                />
                <div className="mb-5 border-b border-white/10 pb-4">
                  <h2 className="text-xl font-semibold text-white">{stop.city}</h2>
                  <p className="text-sm text-slate-400">
                    {stop.country ? `${stop.country} · ` : ''}
                    {stop.arrival_date || '?'} → {stop.departure_date || '?'}
                  </p>
                </div>
                <div className="space-y-4">
                  {(stop.activities || []).length === 0 ? (
                    <p className="text-slate-500 text-sm">No activities scheduled.</p>
                  ) : null}
                  {(stop.activities || []).map((act, ai) => (
                    <motion.div
                      key={act.id}
                      initial={{ opacity: 0, x: -8 }}
                      whileInView={{ opacity: 1, x: 0 }}
                      viewport={{ once: true }}
                      transition={{ delay: ai * 0.03 }}
                      className="rounded-xl border border-white/10 bg-white/[0.04] p-4 backdrop-blur-sm"
                    >
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-semibold text-white">{act.name}</span>
                        <span className={`text-xs px-2 py-0.5 rounded-full capitalize ${typeBadgeClass(act.type)}`}>
                          {act.type || 'general'}
                        </span>
                      </div>
                      <p className="text-sm text-slate-400 mt-2">
                        {act.time_of_day || 'Anytime'} · ₹{Number(act.cost || 0).toLocaleString()} · {act.duration_minutes || 60}{' '}
                        min
                      </p>
                    </motion.div>
                  ))}
                </div>
              </motion.section>
            ))}
          </div>
        ) : (
          <div className="space-y-4">
            {calendarDays.length === 0 ? (
              <div className="tp-panel p-10 text-slate-400">
                Add trip start and end dates on your trip to unlock the calendar layout.
              </div>
            ) : (
              <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-5">
                {calendarDays.map((day) => {
                  const blocks = []
                  stops.forEach((stop) => {
                    ;(stop.activities || []).forEach((act) => {
                      if (activityMatchesCalendarDay(act, stop, trip, day)) {
                        blocks.push({ stop, act })
                      }
                    })
                  })
                  return (
                    <motion.div
                      key={day}
                      initial={{ opacity: 0, scale: 0.98 }}
                      whileInView={{ opacity: 1, scale: 1 }}
                      viewport={{ once: true }}
                      className="tp-panel p-4 min-h-[140px] border-violet-500/10 hover:border-violet-400/25 transition-colors"
                    >
                      <p className="text-xs font-semibold uppercase tracking-wider text-violet-300/90 mb-3">{day}</p>
                      {blocks.length === 0 ? (
                        <p className="text-slate-500 text-sm">No activities</p>
                      ) : (
                        <ul className="space-y-2">
                          {blocks.map(({ stop, act }) => (
                            <li
                              key={`${stop.id}-${act.id}-${day}`}
                              className="rounded-lg border border-white/10 bg-violet-500/5 px-3 py-2"
                            >
                              <p className="text-[11px] text-slate-500">{stop.city}</p>
                              <p className="font-medium text-white text-sm">{act.name}</p>
                              <p className="text-[11px] text-slate-400 mt-1">
                                {act.time_of_day || 'Any'} · ₹{Number(act.cost || 0).toLocaleString()}
                              </p>
                            </li>
                          ))}
                        </ul>
                      )}
                    </motion.div>
                  )
                })}
              </div>
            )}
          </div>
        )}

        <div className="mt-12 tp-panel flex flex-wrap justify-between gap-4 items-center">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">Estimated activity spend</p>
            <p className="text-2xl font-bold text-white mt-1">₹{totalCost.toLocaleString()}</p>
          </div>
          <p className="text-sm text-slate-400">
            Tip: pair this view with the{' '}
            <Link className="text-violet-300 font-medium hover:text-amber-200 transition-colors" to={`/trips/${id}/budget`}>
              budget planner
            </Link>
            .
          </p>
        </div>
      </div>

      {shareOpen ? (
        <div className="fixed inset-0 bg-slate-950/70 backdrop-blur-md z-50 flex items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            className="tp-glass-strong max-w-lg w-full p-7 border border-white/20"
          >
            <h3 className="font-display text-lg font-semibold text-white mb-2">Share this itinerary</h3>
            <p className="text-sm text-slate-400 mb-5">Anyone with the link can view a read-only copy.</p>
            <div className="flex gap-2 flex-wrap sm:flex-nowrap">
              <input readOnly value={shareUrl} className="flex-1 min-w-0 tp-input-dark py-2.5 text-sm" />
              <button type="button" onClick={copyShare} className="tp-btn-primary px-5 py-2.5 text-sm shrink-0">
                {copyDone ? 'Copied!' : 'Copy'}
              </button>
            </div>
            <button
              type="button"
              onClick={() => setShareOpen(false)}
              className="mt-5 text-sm text-slate-500 hover:text-violet-300 transition-colors"
            >
              Close
            </button>
          </motion.div>
        </div>
      ) : null}
    </PageShell>
  )
}
