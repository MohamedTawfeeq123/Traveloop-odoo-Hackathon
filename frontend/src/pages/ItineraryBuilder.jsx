import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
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

export default function ItineraryBuilder() {
  const { id } = useParams()
  const [trip, setTrip] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const [showStopForm, setShowStopForm] = useState(false)
  const [stopCity, setStopCity] = useState('')
  const [stopCountry, setStopCountry] = useState('')
  const [stopArrival, setStopArrival] = useState('')
  const [stopDeparture, setStopDeparture] = useState('')

  const [activityForms, setActivityForms] = useState({})
  const [editingActivity, setEditingActivity] = useState(null)

  async function refresh() {
    const { data } = await api.get(`/trips/${id}`)
    setTrip(data)
  }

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

  async function handleAddStop(e) {
    e.preventDefault()
    setError('')
    try {
      await api.post('/stops', {
        trip_id: Number(id),
        city: stopCity.trim(),
        country: stopCountry.trim() || undefined,
        arrival_date: stopArrival || undefined,
        departure_date: stopDeparture || undefined,
      })
      setStopCity('')
      setStopCountry('')
      setStopArrival('')
      setStopDeparture('')
      setShowStopForm(false)
      await refresh()
    } catch (e) {
      setError(e.response?.data?.error || 'Could not add stop.')
    }
  }

  async function deleteStop(stopId) {
    if (!window.confirm('Remove this stop and its activities?')) return
    try {
      await api.delete(`/stops/${stopId}`)
      await refresh()
    } catch (e) {
      alert(e.response?.data?.error || 'Delete failed')
    }
  }

  async function moveStop(stopId, delta) {
    const sorted = [...stops]
    const idx = sorted.findIndex((s) => s.id === stopId)
    const j = idx + delta
    if (idx < 0 || j < 0 || j >= sorted.length) return
    const a = sorted[idx]
    const b = sorted[j]
    const oa = a.order_index ?? idx
    const ob = b.order_index ?? j
    try {
      await api.put(`/stops/${a.id}`, { order_index: ob })
      await api.put(`/stops/${b.id}`, { order_index: oa })
      await refresh()
    } catch (e) {
      alert(e.response?.data?.error || 'Could not reorder stops.')
    }
  }

  function toggleActivityForm(stopId) {
    setActivityForms((prev) => ({ ...prev, [stopId]: !prev[stopId] }))
  }

  async function handleAddActivity(e, stopId) {
    e.preventDefault()
    const form = e.target
    const fd = new FormData(form)
    const name = fd.get('name')?.toString().trim()
    if (!name) return
    try {
      const activityDate = fd.get('activity_date')?.toString().trim()
      await api.post('/activities', {
        stop_id: stopId,
        name,
        type: fd.get('type')?.toString(),
        cost: parseFloat(fd.get('cost') || '0'),
        duration_minutes: parseInt(fd.get('duration_minutes') || '60', 10),
        time_of_day: fd.get('time_of_day')?.toString(),
        activity_date: activityDate || undefined,
      })
      form.reset()
      setActivityForms((prev) => ({ ...prev, [stopId]: false }))
      await refresh()
    } catch (e) {
      alert(e.response?.data?.error || 'Could not add activity')
    }
  }

  async function saveActivityEdit(e) {
    e.preventDefault()
    if (!editingActivity) return
    const fd = new FormData(e.target)
    try {
      const ad = fd.get('activity_date')?.toString().trim()
      await api.put(`/activities/${editingActivity.id}`, {
        name: fd.get('name')?.toString().trim(),
        type: fd.get('type')?.toString(),
        cost: parseFloat(fd.get('cost') || '0'),
        duration_minutes: parseInt(fd.get('duration_minutes') || '60', 10),
        time_of_day: fd.get('time_of_day')?.toString(),
        activity_date: ad || null,
      })
      setEditingActivity(null)
      await refresh()
    } catch (e) {
      alert(e.response?.data?.error || 'Update failed')
    }
  }

  async function deleteActivity(activityId) {
    if (!window.confirm('Delete this activity?')) return
    try {
      await api.delete(`/activities/${activityId}`)
      await refresh()
    } catch (e) {
      alert(e.response?.data?.error || 'Delete failed')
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
        <div className="min-h-screen pt-28 px-4 text-center text-red-400">{error || 'Trip not found.'}</div>
      </PageShell>
    )
  }

  const stops = [...(trip.stops || [])].sort((a, b) => (a.order_index || 0) - (b.order_index || 0))

  return (
    <PageShell>
      <div className="max-w-4xl mx-auto pt-28 px-4 pb-32">
        <div className="mb-8">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-violet-300/70 mb-2">Itinerary builder</p>
          <h1 className="font-display text-4xl font-semibold text-white tracking-tight">{trip.name}</h1>
          <p className="text-amber-200/90 font-medium mt-2">
            {trip.start_date && trip.end_date ? `${trip.start_date} → ${trip.end_date}` : 'Dates flexible'}
          </p>
        </div>

        {error ? <div className="text-red-400 mb-4">{error}</div> : null}

        <div className="flex flex-wrap gap-3 mb-8">
          <button type="button" onClick={() => setShowStopForm((s) => !s)} className="tp-btn-primary px-5 py-2.5">
            Add stop
          </button>
        </div>

        {showStopForm ? (
          <form onSubmit={handleAddStop} className="tp-panel mb-8 grid sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-500 mb-2">City</label>
              <input value={stopCity} onChange={(e) => setStopCity(e.target.value)} required className="tp-input-dark" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-500 mb-2">Country</label>
              <input value={stopCountry} onChange={(e) => setStopCountry(e.target.value)} className="tp-input-dark" />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-500 mb-2">Arrival</label>
                <input type="date" value={stopArrival} onChange={(e) => setStopArrival(e.target.value)} className="tp-input-dark" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-500 mb-2">Departure</label>
                <input type="date" value={stopDeparture} onChange={(e) => setStopDeparture(e.target.value)} className="tp-input-dark" />
              </div>
            </div>
            <div className="sm:col-span-2 flex gap-2">
              <button type="submit" className="tp-btn-primary px-5 py-2">
                Save stop
              </button>
              <button
                type="button"
                onClick={() => setShowStopForm(false)}
                className="rounded-xl border border-white/15 px-4 py-2 text-slate-300 hover:bg-white/5"
              >
                Cancel
              </button>
            </div>
          </form>
        ) : null}

        <div className="space-y-6">
          {stops.length === 0 ? (
            <div className="tp-panel p-10 text-slate-400 text-center">No stops yet. Add your first destination above.</div>
          ) : null}
          {stops.map((stop) => (
            <div key={stop.id} className="tp-panel">
              <div className="flex flex-wrap justify-between gap-3 mb-4">
                <div>
                  <h2 className="text-xl font-semibold text-white">{stop.city}</h2>
                  <p className="text-sm text-slate-400">
                    {stop.country ? `${stop.country} · ` : ''}
                    {stop.arrival_date || '?'} → {stop.departure_date || '?'}
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    title="Move up"
                    onClick={() => moveStop(stop.id, -1)}
                    className="rounded-lg bg-white/10 text-slate-200 px-3 py-2 hover:bg-white/15 text-sm transition"
                  >
                    ↑
                  </button>
                  <button
                    type="button"
                    title="Move down"
                    onClick={() => moveStop(stop.id, 1)}
                    className="rounded-lg bg-white/10 text-slate-200 px-3 py-2 hover:bg-white/15 text-sm transition"
                  >
                    ↓
                  </button>
                  <button type="button" onClick={() => toggleActivityForm(stop.id)} className="tp-btn-primary text-sm px-4 py-2">
                    Add activity
                  </button>
                  <button
                    type="button"
                    onClick={() => deleteStop(stop.id)}
                    className="rounded-lg bg-red-500/20 border border-red-500/40 text-red-200 px-4 py-2 hover:bg-red-500/30 text-sm"
                  >
                    Delete stop
                  </button>
                </div>
              </div>

              {activityForms[stop.id] ? (
                <form
                  onSubmit={(e) => handleAddActivity(e, stop.id)}
                  className="rounded-xl border border-white/10 bg-white/[0.04] p-4 mb-5 grid sm:grid-cols-2 gap-3"
                >
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-semibold text-slate-500 mb-1">Name</label>
                    <input
                      name="name"
                      required
                      className="tp-input-dark py-2 text-sm"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-semibold text-slate-500 mb-1">Calendar date</label>
                    <input
                      type="date"
                      name="activity_date"
                      required
                      defaultValue={stop.arrival_date || trip.start_date || ''}
                      className="tp-input-dark py-2 text-sm"
                    />
                    <p className="text-xs text-slate-500 mt-1">This day appears in Calendar view (must fall within the stop dates).</p>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-500 mb-1">Type</label>
                    <select name="type" className="w-full tp-select-dark py-2 text-sm">
                      <option value="sightseeing">Sightseeing</option>
                      <option value="food">Food</option>
                      <option value="adventure">Adventure</option>
                      <option value="transport">Transport</option>
                      <option value="accommodation">Accommodation</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-500 mb-1">Time of day</label>
                    <select name="time_of_day" className="w-full tp-select-dark py-2 text-sm">
                      <option value="morning">Morning</option>
                      <option value="afternoon">Afternoon</option>
                      <option value="evening">Evening</option>
                      <option value="night">Night</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-500 mb-1">Cost</label>
                    <input
                      name="cost"
                      type="number"
                      min="0"
                      step="0.01"
                      defaultValue="0"
                      className="tp-input-dark py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-500 mb-1">Duration (minutes)</label>
                    <input
                      name="duration_minutes"
                      type="number"
                      min="15"
                      step="15"
                      defaultValue="60"
                      className="tp-input-dark py-2 text-sm"
                    />
                  </div>
                  <div className="sm:col-span-2 flex gap-2">
                    <button type="submit" className="rounded-xl bg-emerald-600 text-white px-4 py-2 hover:bg-emerald-500 transition text-sm">
                      Save activity
                    </button>
                    <button
                      type="button"
                      onClick={() => toggleActivityForm(stop.id)}
                      className="rounded-xl border border-white/15 px-4 py-2 text-sm text-slate-300"
                    >
                      Cancel
                    </button>
                  </div>
                </form>
              ) : null}

              <div className="space-y-3">
                {(stop.activities || []).map((act) =>
                  editingActivity?.id === act.id ? (
                    <form
                      key={act.id}
                      onSubmit={saveActivityEdit}
                      className="border border-violet-400/30 rounded-xl p-4 bg-violet-500/10 grid sm:grid-cols-2 gap-3"
                    >
                      <div className="sm:col-span-2">
                        <label className="block text-xs font-semibold text-slate-500 mb-1">Name</label>
                        <input
                          name="name"
                          defaultValue={act.name}
                          required
                          className="tp-input-dark py-2 text-sm"
                        />
                      </div>
                      <div className="sm:col-span-2">
                        <label className="block text-xs font-semibold text-slate-500 mb-1">Calendar date</label>
                        <input
                          type="date"
                          name="activity_date"
                          defaultValue={act.activity_date || stop.arrival_date || trip.start_date || ''}
                          required
                          className="tp-input-dark py-2 text-sm"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-slate-500 mb-1">Type</label>
                        <select name="type" defaultValue={act.type || 'sightseeing'} className="w-full tp-select-dark py-2 text-sm">
                          <option value="sightseeing">Sightseeing</option>
                          <option value="food">Food</option>
                          <option value="adventure">Adventure</option>
                          <option value="transport">Transport</option>
                          <option value="accommodation">Accommodation</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-slate-500 mb-1">Time of day</label>
                        <select name="time_of_day" defaultValue={act.time_of_day || 'morning'} className="w-full tp-select-dark py-2 text-sm">
                          <option value="morning">Morning</option>
                          <option value="afternoon">Afternoon</option>
                          <option value="evening">Evening</option>
                          <option value="night">Night</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-slate-500 mb-1">Cost</label>
                        <input
                          name="cost"
                          type="number"
                          min="0"
                          step="0.01"
                          defaultValue={act.cost ?? 0}
                          className="tp-input-dark py-2 text-sm"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-slate-500 mb-1">Duration (minutes)</label>
                        <input
                          name="duration_minutes"
                          type="number"
                          min="15"
                          step="15"
                          defaultValue={act.duration_minutes ?? 60}
                          className="tp-input-dark py-2 text-sm"
                        />
                      </div>
                      <div className="sm:col-span-2 flex gap-2">
                        <button type="submit" className="tp-btn-primary text-sm px-4 py-2">
                          Save
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingActivity(null)}
                          className="rounded-xl border border-white/15 px-4 py-2 text-sm text-slate-300"
                        >
                          Cancel
                        </button>
                      </div>
                    </form>
                  ) : (
                    <div key={act.id} className="flex flex-wrap gap-3 justify-between border border-white/10 rounded-xl p-4 bg-white/[0.03]">
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-semibold text-white">{act.name}</span>
                          <span className={`text-xs px-2 py-0.5 rounded-full capitalize ${typeBadgeClass(act.type)}`}>
                            {act.type || 'general'}
                          </span>
                        </div>
                        <p className="text-sm text-slate-400 mt-1">
                          ₹{Number(act.cost || 0).toLocaleString()} · {act.time_of_day || 'flexible'} ·{' '}
                          {act.duration_minutes || 60} min
                        </p>
                      </div>
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => setEditingActivity(act)}
                          className="text-violet-300 text-sm font-medium hover:text-amber-200"
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => deleteActivity(act.id)}
                          className="text-red-400 text-sm font-medium hover:underline"
                        >
                          Delete
                        </button>
                      </div>
                    </div>
                  ),
                )}
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="fixed bottom-0 left-0 right-0 z-40 bg-slate-950/90 backdrop-blur-xl border-t border-white/10 py-3 px-4 flex justify-center">
        <Link to={`/trips/${id}/view`} className="tp-btn-primary px-8 py-2.5 text-center text-sm">
          View itinerary
        </Link>
      </div>
    </PageShell>
  )
}
