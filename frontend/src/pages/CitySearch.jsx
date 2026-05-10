import { useEffect, useMemo, useState } from 'react'
import { motion } from 'framer-motion'
import api from '../api/axios'
import PageShell from '../components/PageShell'
import Spinner from '../components/Spinner'

const REGIONS = ['All', 'Europe', 'Asia', 'Americas', 'Africa', 'Middle East', 'Oceania']

const CARD_GRADIENTS = [
  'from-indigo-800/90 via-violet-900/70 to-slate-950',
  'from-fuchsia-900/85 via-purple-900/65 to-slate-950',
  'from-sky-900/55 via-indigo-900/75 to-slate-950',
  'from-amber-900/45 via-rose-900/55 to-slate-950',
  'from-emerald-900/45 via-teal-900/55 to-slate-950',
]

function cardGradientForId(id) {
  return CARD_GRADIENTS[Math.abs(Number(id)) % CARD_GRADIENTS.length]
}

const SAVED_KEY = 'traveloop_saved_cities'

function readSavedCities() {
  try {
    return JSON.parse(localStorage.getItem(SAVED_KEY) || '[]')
  } catch {
    return []
  }
}

function writeSavedCities(rows) {
  localStorage.setItem(SAVED_KEY, JSON.stringify(rows))
}

function numericCityField(city, snake, camel) {
  const raw = city[snake] !== undefined && city[snake] !== null ? city[snake] : city[camel]
  if (raw === undefined || raw === null) return Number.NaN
  const n = Number(raw)
  return Number.isFinite(n) ? n : Number.NaN
}

function costIndexDollarString(costIndex) {
  const v =
    costIndex !== undefined && costIndex !== null
      ? Number(costIndex)
      : Number.NaN
  const n = Number.isFinite(v) && v > 0 ? Math.min(5, Math.max(1, Math.round(v))) : 3
  return '\u0024'.repeat(n)
}

export default function CitySearch() {
  const [cities, setCities] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [query, setQuery] = useState('')
  const [region, setRegion] = useState('All')
  const [country, setCountry] = useState('All')
  const [savedBump, setSavedBump] = useState(0)
  const [trips, setTrips] = useState([])
  const [modalCity, setModalCity] = useState(null)
  const [selectedTripId, setSelectedTripId] = useState('')
  const [saving, setSaving] = useState(false)
  const [toast, setToast] = useState('')

  useEffect(() => {
    let cancelled = false
    async function load() {
      setLoading(true)
      setError('')
      try {
        const { data } = await api.get('/cities')
        if (!cancelled) setCities(Array.isArray(data) ? data : [])
      } catch (e) {
        if (!cancelled) setError(e.response?.data?.error || 'Could not load cities.')
      } finally {
        if (!cancelled) setLoading(false)
      }
    }
    load()
    return () => {
      cancelled = true
    }
  }, [])

  const countries = useMemo(() => {
    const set = new Set()
    cities.forEach((c) => {
      if (c.country) set.add(c.country)
    })
    return ['All', ...Array.from(set).sort()]
  }, [cities])

  const filtered = useMemo(() => {
    let list = cities
    const q = query.trim().toLowerCase()
    if (q) {
      list = list.filter((c) => (c.name || '').toLowerCase().includes(q))
    }
    if (region !== 'All') {
      list = list.filter((c) => (c.region || '').toLowerCase() === region.toLowerCase())
    }
    if (country !== 'All') {
      list = list.filter((c) => (c.country || '').toLowerCase() === country.toLowerCase())
    }
    return list
  }, [cities, query, region, country])

  function isCitySaved(cityId) {
    void savedBump
    return readSavedCities().some((x) => x.id === cityId)
  }

  function toggleSavedCity(city, e) {
    e.stopPropagation()
    const cur = readSavedCities()
    const exists = cur.some((x) => x.id === city.id)
    const next = exists ? cur.filter((x) => x.id !== city.id) : [...cur, { id: city.id, name: city.name, country: city.country }]
    writeSavedCities(next)
    setSavedBump((b) => b + 1)
  }

  async function openModal(city) {
    setModalCity(city)
    setSelectedTripId('')
    setToast('')
    try {
      const { data } = await api.get('/trips')
      setTrips(Array.isArray(data) ? data : [])
    } catch (e) {
      alert(e.response?.data?.error || 'Could not load trips')
    }
  }

  async function confirmAddToTrip() {
    if (!modalCity || !selectedTripId) return
    const trip = trips.find((t) => String(t.id) === String(selectedTripId))
    setSaving(true)
    try {
      await api.post('/stops', {
        trip_id: Number(selectedTripId),
        city: modalCity.name,
        country: modalCity.country,
        arrival_date: trip?.start_date || undefined,
        departure_date: trip?.end_date || trip?.start_date || undefined,
      })
      setToast(`${modalCity.name} added to ${trip?.name || 'trip'}!`)
      setModalCity(null)
      setTimeout(() => setToast(''), 3500)
    } catch (e) {
      alert(e.response?.data?.error || 'Could not add stop')
    } finally {
      setSaving(false)
    }
  }

  return (
    <PageShell>
      <div className="max-w-6xl mx-auto pt-28 px-4 pb-20">
        <div className="mb-10">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-violet-300/70 mb-2">Discover</p>
          <h1 className="font-display text-4xl font-semibold text-white tracking-tight">City search</h1>
          <p className="text-slate-400 text-sm mt-2">Browse seeded destinations and drop them into a trip.</p>
        </div>

        {toast ? (
          <div className="mb-4 rounded-xl border border-emerald-500/30 bg-emerald-500/10 text-emerald-200 px-4 py-3 text-sm">{toast}</div>
        ) : null}

        <div className="flex flex-col lg:flex-row gap-4 mb-8 flex-wrap">
          <input
            type="search"
            placeholder="Search by city name..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="flex-1 min-w-[200px] w-full tp-input-dark"
          />
          <select value={region} onChange={(e) => setRegion(e.target.value)} className="w-full lg:w-48 tp-select-dark">
            {REGIONS.map((r) => (
              <option key={r} value={r}>
                {r === 'All' ? 'All regions' : r}
              </option>
            ))}
          </select>
          <select value={country} onChange={(e) => setCountry(e.target.value)} className="w-full lg:w-56 tp-select-dark">
            {countries.map((c) => (
              <option key={c} value={c}>
                {c === 'All' ? 'All countries' : c}
              </option>
            ))}
          </select>
        </div>

        {error ? <div className="text-red-400 mb-4">{error}</div> : null}

        {loading ? (
          <div className="flex justify-center py-24">
            <Spinner />
          </div>
        ) : (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-7">
            {filtered.map((city, idx) => {
              const popularity = numericCityField(city, 'popularity_score', 'popularityScore')
              const popPct = Number.isFinite(popularity) ? Math.min(100, Math.max(0, popularity)) : 0
              const grad = cardGradientForId(city.id)
              return (
                <motion.div
                  key={city.id}
                  layout
                  initial={{ opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: idx * 0.03 }}
                  whileHover={{ y: -6 }}
                  className="relative rounded-2xl overflow-hidden border border-white/12 shadow-xl flex flex-col min-h-[320px]"
                >
                  <div className={`absolute inset-0 bg-gradient-to-br ${grad}`} />
                  <div className="absolute inset-0 bg-black/35" />
                  <div className="absolute inset-0 bg-[url('data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20width%3D%2260%22%20height%3D%2260%22%3E%3Cpath%20fill%3D%22%23ffffff%22%20fill-opacity%3D%220.04%22%20d%3D%22M0%2060h60V0z%22%2F%3E%3C%2Fsvg%3E')] opacity-80" />
                  <div className="relative z-10 p-6 flex flex-col gap-4 flex-1 text-white">
                    <div className="flex justify-between gap-2 items-start">
                      <div>
                        <h3 className="text-xl font-semibold tracking-tight drop-shadow-sm">{city.name}</h3>
                        <p className="text-sm text-white/75">{city.country}</p>
                      </div>
                      <div className="flex flex-col items-end gap-2">
                        <button
                          type="button"
                          title={isCitySaved(city.id) ? 'Remove from saved' : 'Save destination'}
                          onClick={(e) => toggleSavedCity(city, e)}
                          className={`text-xl leading-none px-1 rounded-lg hover:bg-white/10 ${isCitySaved(city.id) ? 'text-amber-300' : 'text-white/40'}`}
                        >
                          {isCitySaved(city.id) ? '★' : '☆'}
                        </button>
                        <span className="text-xs bg-white/15 border border-white/20 text-violet-100 px-2.5 py-1 rounded-full backdrop-blur-sm">
                          {city.region}
                        </span>
                      </div>
                    </div>
                    <div className="min-h-[2.5rem]">
                      <p className="text-[10px] uppercase tracking-widest text-white/60">Cost index</p>
                      <p
                        className="mt-1 font-mono text-amber-300 font-bold text-lg tracking-wide whitespace-nowrap select-none drop-shadow"
                        aria-label={`Cost index ${costIndexDollarString(numericCityField(city, 'cost_index', 'costIndex'))}`}
                      >
                        {costIndexDollarString(numericCityField(city, 'cost_index', 'costIndex'))}
                      </p>
                    </div>
                    <div>
                      <div className="flex justify-between text-xs text-white/65 mb-1.5">
                        <span>Popularity</span>
                        <span>{popPct}%</span>
                      </div>
                      <div className="w-full bg-black/25 rounded-full h-2 overflow-hidden backdrop-blur-sm">
                        <motion.div
                          className="h-full rounded-full bg-gradient-to-r from-emerald-400 to-amber-300"
                          initial={{ width: 0 }}
                          whileInView={{ width: `${popPct}%` }}
                          viewport={{ once: true }}
                          transition={{ duration: 0.85, ease: [0.22, 1, 0.36, 1] }}
                        />
                      </div>
                    </div>
                    <p className="text-sm text-white/80 flex-1 leading-relaxed line-clamp-4">{city.description}</p>
                    <button
                      type="button"
                      onClick={() => openModal(city)}
                      className="w-full rounded-xl bg-white/15 border border-white/25 backdrop-blur-md text-white px-4 py-2.5 text-sm font-medium hover:bg-white/25 transition"
                    >
                      Add to trip
                    </button>
                  </div>
                </motion.div>
              )
            })}
          </div>
        )}

        {!loading && filtered.length === 0 ? (
          <div className="tp-panel p-12 text-center text-slate-400">No cities match your filters.</div>
        ) : null}
      </div>

      {modalCity ? (
        <div className="fixed inset-0 bg-slate-950/70 backdrop-blur-md z-50 flex items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            className="tp-glass-strong max-w-md w-full p-7 border border-white/20 text-slate-100"
          >
            <h3 className="font-display text-lg font-semibold text-white mb-2">Add {modalCity.name}</h3>
            <p className="text-sm text-slate-400 mb-4">Pick a trip — arrival and departure default to that trip&apos;s dates.</p>
            <select
              value={selectedTripId}
              onChange={(e) => setSelectedTripId(e.target.value)}
              className="w-full tp-select-dark mb-4"
            >
              <option value="">Select a trip</option>
              {trips.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name}
                </option>
              ))}
            </select>
            <div className="flex gap-2 justify-end">
              <button
                type="button"
                onClick={() => setModalCity(null)}
                className="px-4 py-2 rounded-xl border border-white/15 bg-white/5 text-slate-200 hover:bg-white/10"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={!selectedTripId || saving}
                onClick={confirmAddToTrip}
                className="tp-btn-primary px-5 py-2 text-sm disabled:opacity-55"
              >
                {saving ? 'Saving…' : 'Confirm'}
              </button>
            </div>
          </motion.div>
        </div>
      ) : null}
    </PageShell>
  )
}
