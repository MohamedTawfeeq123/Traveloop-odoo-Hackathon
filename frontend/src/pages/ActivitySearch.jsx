import { useMemo, useState } from 'react'
import { motion } from 'framer-motion'
import api from '../api/axios'
import PageShell from '../components/PageShell'

const CATALOG = [
  {
    name: 'Eiffel Tower Visit',
    type: 'sightseeing',
    cost: 45,
    duration_minutes: 120,
    description: 'Sunset views from Paris’s iron masterpiece.',
  },
  {
    name: 'Colosseum Tour',
    type: 'sightseeing',
    cost: 35,
    duration_minutes: 90,
    description: 'Walk through ancient Roman grandeur.',
  },
  {
    name: 'Sagrada Familia',
    type: 'sightseeing',
    cost: 40,
    duration_minutes: 120,
    description: 'Gaudi’s basilica with surreal stained glass.',
  },
  {
    name: 'Tokyo Skytree',
    type: 'sightseeing',
    cost: 28,
    duration_minutes: 90,
    description: 'Panoramic skyline vistas over Tokyo.',
  },
  {
    name: 'Big Ben',
    type: 'sightseeing',
    cost: 0,
    duration_minutes: 45,
    description: 'Classic riverside photo stop in Westminster.',
  },
  {
    name: 'Angkor Wat',
    type: 'sightseeing',
    cost: 55,
    duration_minutes: 240,
    description: 'Sunrise temple complex exploration.',
  },
  {
    name: 'Street Food Tour',
    type: 'food',
    cost: 35,
    duration_minutes: 180,
    description: 'Guided tastings through night markets.',
  },
  {
    name: 'Cooking Class',
    type: 'food',
    cost: 65,
    duration_minutes: 180,
    description: 'Hands-on local recipes with a chef.',
  },
  {
    name: 'Wine Tasting',
    type: 'food',
    cost: 55,
    duration_minutes: 120,
    description: 'Regional flights paired with small bites.',
  },
  {
    name: 'Sushi Making',
    type: 'food',
    cost: 75,
    duration_minutes: 150,
    description: 'Roll your own sushi with fresh seafood.',
  },
  {
    name: 'Food Market Visit',
    type: 'food',
    cost: 15,
    duration_minutes: 90,
    description: 'Browse stalls and seasonal produce.',
  },
  {
    name: 'Fine Dining Experience',
    type: 'food',
    cost: 140,
    duration_minutes: 150,
    description: 'Chef’s tasting menu with wine pairing.',
  },
  {
    name: 'Scuba Diving',
    type: 'adventure',
    cost: 120,
    duration_minutes: 180,
    description: 'Guided reef dive with certified instructors.',
  },
  {
    name: 'Mountain Hiking',
    type: 'adventure',
    cost: 25,
    duration_minutes: 300,
    description: 'Alpine trails with scenic viewpoints.',
  },
  {
    name: 'Bungee Jumping',
    type: 'adventure',
    cost: 110,
    duration_minutes: 90,
    description: 'Adrenaline leap above a canyon.',
  },
  {
    name: 'Paragliding',
    type: 'adventure',
    cost: 130,
    duration_minutes: 120,
    description: 'Soar tandem over coastline ridges.',
  },
  {
    name: 'Safari Drive',
    type: 'adventure',
    cost: 180,
    duration_minutes: 240,
    description: 'Wildlife spotting at dawn.',
  },
  {
    name: 'Surfing Lesson',
    type: 'adventure',
    cost: 60,
    duration_minutes: 120,
    description: 'Beginner-friendly waves with coaching.',
  },
  {
    name: 'Airport Transfer',
    type: 'transport',
    cost: 45,
    duration_minutes: 60,
    description: 'Private shuttle to your accommodation.',
  },
  {
    name: 'Bullet Train Ride',
    type: 'transport',
    cost: 85,
    duration_minutes: 150,
    description: 'High-speed journey between major hubs.',
  },
  {
    name: 'Canal Boat Tour',
    type: 'transport',
    cost: 25,
    duration_minutes: 75,
    description: 'Slow glide through historic waterways.',
  },
  {
    name: 'City Bus Pass',
    type: 'transport',
    cost: 18,
    duration_minutes: 0,
    description: '72-hour unlimited local transit.',
  },
  {
    name: 'Tuk Tuk Ride',
    type: 'transport',
    cost: 12,
    duration_minutes: 45,
    description: 'Navigate lively streets with a local driver.',
  },
  {
    name: 'Ferry Crossing',
    type: 'transport',
    cost: 22,
    duration_minutes: 60,
    description: 'Harbour hop with skyline views.',
  },
  {
    name: 'Boutique Hotel',
    type: 'accommodation',
    cost: 220,
    duration_minutes: 0,
    description: 'Design-forward stay with concierge.',
  },
  {
    name: 'Hostel Dorm',
    type: 'accommodation',
    cost: 28,
    duration_minutes: 0,
    description: 'Social dorm near city center.',
  },
  {
    name: 'Beach Resort',
    type: 'accommodation',
    cost: 260,
    duration_minutes: 0,
    description: 'Oceanfront cabanas and pools.',
  },
  {
    name: 'Ryokan Stay',
    type: 'accommodation',
    cost: 310,
    duration_minutes: 0,
    description: 'Traditional tatami rooms with kaiseki dinner.',
  },
  {
    name: 'Airbnb Apartment',
    type: 'accommodation',
    cost: 140,
    duration_minutes: 0,
    description: 'Self-catered apartment in a local neighborhood.',
  },
  {
    name: 'Luxury Villa',
    type: 'accommodation',
    cost: 520,
    duration_minutes: 0,
    description: 'Private pool villa with staff.',
  },
]

const FILTERS = [
  { key: 'all', label: 'All' },
  { key: 'sightseeing', label: 'Sightseeing' },
  { key: 'food', label: 'Food' },
  { key: 'adventure', label: 'Adventure' },
  { key: 'transport', label: 'Transport' },
  { key: 'accommodation', label: 'Accommodation' },
]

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

function timeOfDayFromName(name) {
  const h = (name || '').split('').reduce((a, c) => a + c.charCodeAt(0), 0)
  const opts = [
    { label: 'Morning', cls: 'text-amber-200 border-amber-400/35 bg-amber-500/10' },
    { label: 'Afternoon', cls: 'text-orange-200 border-orange-400/35 bg-orange-500/10' },
    { label: 'Golden hour', cls: 'text-rose-200 border-rose-400/35 bg-rose-500/10' },
    { label: 'Evening', cls: 'text-indigo-200 border-indigo-400/35 bg-indigo-500/10' },
  ]
  return opts[h % opts.length]
}

function activityVisual(type) {
  const t = (type || '').toLowerCase()
  const map = {
    sightseeing: '🏛️',
    food: '🍜',
    adventure: '🧗',
    transport: '🚌',
    accommodation: '🛏️',
  }
  return map[t] || '✨'
}

export default function ActivitySearch() {
  const [filter, setFilter] = useState('all')
  const [search, setSearch] = useState('')
  const [maxCost, setMaxCost] = useState(600)
  const [maxDuration, setMaxDuration] = useState(360)
  const [trips, setTrips] = useState([])
  const [modalActivity, setModalActivity] = useState(null)
  const [tripId, setTripId] = useState('')
  const [stopId, setStopId] = useState('')
  const [tripDetail, setTripDetail] = useState(null)
  const [saving, setSaving] = useState(false)

  const filtered = useMemo(() => {
    let list = CATALOG
    if (filter !== 'all') {
      list = list.filter((a) => a.type === filter)
    }
    const q = search.trim().toLowerCase()
    if (q) {
      list = list.filter((a) => a.name.toLowerCase().includes(q))
    }
    list = list.filter((a) => Number(a.cost || 0) <= maxCost)
    list = list.filter((a) => {
      const d = Number(a.duration_minutes || 0)
      if (d === 0) return true
      return d <= maxDuration
    })
    return list
  }, [filter, search, maxCost, maxDuration])

  async function openModal(act) {
    setModalActivity(act)
    setTripId('')
    setStopId('')
    setTripDetail(null)
    try {
      const { data } = await api.get('/trips')
      setTrips(Array.isArray(data) ? data : [])
    } catch (e) {
      alert(e.response?.data?.error || 'Could not load trips')
    }
  }

  async function onTripChange(id) {
    setTripId(id)
    setStopId('')
    setTripDetail(null)
    if (!id) return
    try {
      const { data } = await api.get(`/trips/${id}`)
      setTripDetail(data)
    } catch {
      alert('Could not load stops for this trip.')
    }
  }

  async function confirmAdd() {
    if (!modalActivity || !stopId || !tripDetail) return
    setSaving(true)
    try {
      const stopObj = (tripDetail.stops || []).find((s) => s.id === Number(stopId))
      const activity_date = stopObj?.arrival_date || tripDetail.start_date || undefined
      await api.post('/activities', {
        stop_id: Number(stopId),
        name: modalActivity.name,
        type: modalActivity.type,
        cost: modalActivity.cost,
        duration_minutes: modalActivity.duration_minutes,
        description: modalActivity.description,
        time_of_day: 'morning',
        activity_date,
      })
      alert(`${modalActivity.name} added to your itinerary.`)
      setModalActivity(null)
    } catch (e) {
      alert(e.response?.data?.error || 'Could not add activity')
    } finally {
      setSaving(false)
    }
  }

  return (
    <PageShell>
      <div className="max-w-6xl mx-auto pt-28 px-4 pb-20">
        <div className="mb-10">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-violet-300/70 mb-2">Curated</p>
          <h1 className="font-display text-4xl font-semibold text-white tracking-tight">Activity ideas</h1>
          <p className="text-slate-400 text-sm mt-2">Pick curated experiences and attach them to any stop.</p>
        </div>

        <div className="flex flex-wrap gap-2 mb-5">
          {FILTERS.map((f) => (
            <button
              key={f.key}
              type="button"
              onClick={() => setFilter(f.key)}
              className={`px-4 py-2 rounded-full text-sm font-medium transition border ${
                filter === f.key
                  ? 'bg-gradient-to-r from-violet-600 to-indigo-600 border-transparent text-white shadow-lg shadow-indigo-500/20'
                  : 'border-white/15 bg-white/5 text-slate-300 hover:border-violet-400/35 hover:bg-white/10'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>

        <input
          type="search"
          placeholder="Search activities..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full md:w-96 tp-input-dark mb-5"
        />

        <div className="flex flex-wrap gap-6 items-end mb-10 tp-panel p-5">
          <div>
            <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-500 mb-1.5">Max cost (₹)</label>
            <input
              type="number"
              min={0}
              step={50}
              value={maxCost}
              onChange={(e) => setMaxCost(Number(e.target.value) || 0)}
              className="w-32 tp-input-dark py-2.5 text-sm"
            />
          </div>
          <div>
            <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-500 mb-1.5">Max duration (min)</label>
            <input
              type="number"
              min={15}
              step={15}
              value={maxDuration}
              onChange={(e) => setMaxDuration(Number(e.target.value) || 15)}
              className="w-36 tp-input-dark py-2.5 text-sm"
            />
          </div>
          <p className="text-sm text-slate-500 pb-1 max-w-md">Zero-duration items (e.g. stays) always pass the duration filter.</p>
        </div>

        <div className="grid md:grid-cols-2 gap-6">
          {filtered.map((act, idx) => {
            const tod = timeOfDayFromName(act.name)
            return (
              <motion.div
                key={act.name}
                initial={{ opacity: 0, y: 16 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: idx * 0.025 }}
                whileHover={{ y: -5 }}
                className="tp-card-app rounded-2xl p-5 flex flex-row gap-5 border-white/12"
              >
                <div
                  className="shrink-0 w-[5.25rem] h-[5.25rem] rounded-2xl bg-gradient-to-br from-violet-500/35 to-amber-500/20 flex items-center justify-center text-3xl border border-white/15 shadow-inner"
                  aria-hidden
                >
                  {activityVisual(act.type)}
                </div>
                <div className="flex flex-col gap-3 flex-1 min-w-0 border-l border-white/10 pl-1">
                  <div className="flex flex-wrap gap-2 items-center justify-between">
                    <h3 className="text-lg font-semibold text-white">{act.name}</h3>
                    <span className={`text-xs px-2.5 py-0.5 rounded-full capitalize ${typeBadgeClass(act.type)}`}>{act.type}</span>
                  </div>
                  <span className={`text-[11px] font-medium w-fit px-2 py-0.5 rounded-md border ${tod.cls}`}>Suggested {tod.label}</span>
                  <p className="text-sm text-slate-400 leading-relaxed">{act.description}</p>
                  <div className="text-sm text-slate-300">
                    ₹{act.cost.toLocaleString()} · {act.duration_minutes || 'Flexible'} min
                  </div>
                  <button
                    type="button"
                    onClick={() => openModal(act)}
                    className="tp-btn-primary text-sm py-2 px-4 self-start mt-1"
                  >
                    Add to stop
                  </button>
                </div>
              </motion.div>
            )
          })}
        </div>
      </div>

      {modalActivity ? (
        <div className="fixed inset-0 bg-slate-950/70 backdrop-blur-md z-50 flex items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            className="tp-glass-strong max-w-md w-full p-7 border border-white/20 text-slate-100"
          >
            <h3 className="font-display text-lg font-semibold text-white mb-2">Add “{modalActivity.name}”</h3>
            <label className="block text-xs uppercase tracking-wider text-slate-500 mb-1.5">Trip</label>
            <select
              value={tripId}
              onChange={(e) => onTripChange(e.target.value)}
              className="w-full tp-select-dark mb-4"
            >
              <option value="">Select trip</option>
              {trips.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name}
                </option>
              ))}
            </select>
            <label className="block text-xs uppercase tracking-wider text-slate-500 mb-1.5">Stop</label>
            <select
              value={stopId}
              onChange={(e) => setStopId(e.target.value)}
              className="w-full tp-select-dark mb-5"
              disabled={!tripDetail}
            >
              <option value="">Select stop</option>
              {(tripDetail?.stops || []).map((s) => (
                <option key={s.id} value={s.id}>
                  {s.city}
                </option>
              ))}
            </select>
            <div className="flex gap-2 justify-end">
              <button
                type="button"
                onClick={() => setModalActivity(null)}
                className="px-4 py-2 rounded-xl border border-white/15 bg-white/5 text-slate-200"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={!stopId || saving}
                onClick={confirmAdd}
                className="tp-btn-primary px-5 py-2 text-sm disabled:opacity-55"
              >
                {saving ? 'Saving…' : 'Add'}
              </button>
            </div>
          </motion.div>
        </div>
      ) : null}
    </PageShell>
  )
}
