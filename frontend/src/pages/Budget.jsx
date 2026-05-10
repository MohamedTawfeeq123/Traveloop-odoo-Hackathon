import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import {
  PieChart,
  Pie,
  Cell,
  Tooltip,
  Legend,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  ResponsiveContainer,
} from 'recharts'
import api from '../api/axios'
import PageShell from '../components/PageShell'
import Spinner from '../components/Spinner'

const CATEGORIES = ['Transport', 'Stay', 'Food', 'Activities']

const COLORS = {
  Transport: '#6366f1',
  Stay: '#f59e0b',
  Food: '#10b981',
  Activities: '#ef4444',
}

function tripDayCount(start, end) {
  if (!start || !end || end < start) return 1
  const s = new Date(`${start}T00:00:00`)
  const e = new Date(`${end}T00:00:00`)
  const diff = Math.round((e - s) / (1000 * 60 * 60 * 24))
  return Math.max(1, diff + 1)
}

export default function Budget() {
  const { id } = useParams()
  const [trip, setTrip] = useState(null)
  const [budgetRows, setBudgetRows] = useState([])
  const [amounts, setAmounts] = useState({
    Transport: 0,
    Stay: 0,
    Food: 0,
    Activities: 0,
  })
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const itineraryActivityTotal = useMemo(() => {
    if (!trip?.stops) return 0
    let sum = 0
    trip.stops.forEach((s) => {
      ;(s.activities || []).forEach((a) => {
        sum += Number(a.cost || 0)
      })
    })
    return sum
  }, [trip])

  const loadAll = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const [tripRes, budgetRes] = await Promise.all([api.get(`/trips/${id}`), api.get(`/budget/${id}`)])
      setTrip(tripRes.data)
      const rows = Array.isArray(budgetRes.data) ? budgetRes.data : []
      setBudgetRows(rows)
      const next = { Transport: 0, Stay: 0, Food: 0, Activities: 0 }
      rows.forEach((r) => {
        if (next[r.category] !== undefined) {
          next[r.category] = Number(r.amount || 0)
        }
      })
      setAmounts(next)
    } catch (e) {
      setError(e.response?.data?.error || 'Could not load budget data.')
    } finally {
      setLoading(false)
    }
  }, [id])

  useEffect(() => {
    loadAll()
  }, [loadAll])

  function rowForCategory(cat) {
    return budgetRows.find((r) => r.category === cat)
  }

  async function persistCategory(cat, rawValue) {
    const amount = rawValue === '' ? 0 : parseFloat(rawValue)
    if (Number.isNaN(amount) || amount < 0) return
    const existing = rowForCategory(cat)
    try {
      if (existing) {
        const { data } = await api.put(`/budget/${existing.id}`, { amount })
        setBudgetRows((rows) => rows.map((r) => (r.id === existing.id ? data : r)))
      } else {
        const { data } = await api.post('/budget', {
          trip_id: Number(id),
          category: cat,
          amount,
        })
        setBudgetRows((rows) => [...rows.filter((r) => r.category !== cat), data])
      }
      setAmounts((prev) => ({ ...prev, [cat]: amount }))
    } catch (e) {
      alert(e.response?.data?.error || 'Could not save budget row.')
    }
  }

  const totalBudget = useMemo(
    () => CATEGORIES.reduce((sum, c) => sum + Number(amounts[c] || 0), 0),
    [amounts],
  )

  const days = tripDayCount(trip?.start_date, trip?.end_date)
  const avgPerDay = totalBudget / days

  const largest = useMemo(() => {
    let maxCat = CATEGORIES[0]
    let maxVal = -1
    CATEGORIES.forEach((c) => {
      const v = Number(amounts[c] || 0)
      if (v > maxVal) {
        maxVal = v
        maxCat = c
      }
    })
    return maxVal <= 0 ? null : maxCat
  }, [amounts])

  const pieData = useMemo(
    () =>
      CATEGORIES.map((name) => ({
        name,
        value: Number(amounts[name] || 0),
      })).filter((d) => d.value > 0),
    [amounts],
  )

  const barData = useMemo(
    () =>
      CATEGORIES.map((name) => ({
        name: name.length > 10 ? `${name.slice(0, 9)}…` : name,
        fullName: name,
        amount: Number(amounts[name] || 0),
      })),
    [amounts],
  )

  const itineraryDaily = itineraryActivityTotal / days
  const budgetDaily = totalBudget / days
  const overDailyActivities =
    totalBudget > 0 && itineraryActivityTotal > 0 && itineraryDaily > budgetDaily * 1.02

  if (loading) {
    return (
      <PageShell>
        <div className="min-h-screen flex justify-center items-center pt-20">
          <Spinner />
        </div>
      </PageShell>
    )
  }

  return (
    <PageShell>
      <div className="max-w-6xl mx-auto pt-28 px-4 pb-20 space-y-8">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-violet-300/70 mb-2">Budget</p>
            <h1 className="font-display text-4xl font-semibold text-white tracking-tight">{trip?.name || 'Trip budget'}</h1>
            <p className="text-sm text-slate-400 mt-2 max-w-xl">
              Activities logged in your itinerary total{' '}
              <span className="font-semibold text-violet-300">₹{itineraryActivityTotal.toLocaleString()}</span> — use that as a hint for the Activities row.
            </p>
          </div>
          <Link to={`/trips/${id}/view`} className="text-violet-300 hover:text-amber-200 font-medium text-sm transition-colors shrink-0">
            ← Back to itinerary
          </Link>
        </div>

        {error ? <div className="text-red-400">{error}</div> : null}

        {totalBudget > 100000 ? (
          <div className="rounded-xl border border-amber-400/35 bg-amber-500/10 text-amber-100 px-4 py-3 text-sm">
            Heads up — your planned budget exceeds ₹1,00,000. Consider trimming a category.
          </div>
        ) : null}

        {overDailyActivities ? (
          <div className="rounded-xl border border-red-400/35 bg-red-500/10 text-red-200 px-4 py-3 text-sm">
            Day-level alert: itinerary activities average about ₹{itineraryDaily.toLocaleString(undefined, { maximumFractionDigits: 0 })} per day,
            above your overall planned ₹{budgetDaily.toLocaleString(undefined, { maximumFractionDigits: 0 })} per day. Increase budget or trim activities.
          </div>
        ) : null}

        <div className="grid lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 tp-panel">
            <h2 className="text-lg font-semibold text-white mb-5">Category planner</h2>
            <div className="overflow-x-auto">
              <table className="min-w-full text-sm">
                <thead>
                  <tr className="text-left text-slate-500 border-b border-white/10 uppercase text-[11px] tracking-wide">
                    <th className="py-3 pr-4">Category</th>
                    <th className="py-3">Amount (₹)</th>
                  </tr>
                </thead>
                <tbody>
                  {CATEGORIES.map((cat) => (
                    <tr key={cat} className="border-b border-white/[0.06]">
                      <td className="py-4 pr-4 font-medium text-slate-200">{cat}</td>
                      <td className="py-4">
                        <input
                          type="number"
                          min="0"
                          step="100"
                          value={amounts[cat]}
                          onChange={(e) => {
                            const raw = e.target.value
                            const num = raw === '' ? 0 : parseFloat(raw)
                            setAmounts((prev) => ({
                              ...prev,
                              [cat]: Number.isNaN(num) ? prev[cat] : num,
                            }))
                          }}
                          onBlur={(e) => persistCategory(cat, e.target.value)}
                          className="w-full tp-input-dark py-2.5 text-sm"
                        />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="tp-panel flex flex-col gap-5">
            <div>
              <p className="text-xs uppercase tracking-wider text-slate-500">Total budget</p>
              <p className="text-3xl font-bold text-white mt-1">₹{totalBudget.toLocaleString()}</p>
            </div>
            <div>
              <p className="text-xs uppercase tracking-wider text-slate-500">Average per day</p>
              <p className="text-2xl font-semibold text-violet-300 mt-1">
                ₹{avgPerDay.toLocaleString(undefined, { maximumFractionDigits: 0 })}
              </p>
            </div>
            <div>
              <p className="text-xs uppercase tracking-wider text-slate-500">Largest category</p>
              <p className="text-xl font-semibold text-amber-300 mt-1">{largest || '—'}</p>
            </div>
          </div>
        </div>

        <div className="grid lg:grid-cols-2 gap-6">
          <div className="tp-panel">
            <h2 className="text-lg font-semibold text-white mb-4">Pie breakdown</h2>
            {pieData.length === 0 ? (
              <p className="text-slate-500 text-sm">Enter amounts above to populate the chart.</p>
            ) : (
              <div className="h-80 w-full max-w-full overflow-x-auto">
                <PieChart width={380} height={320}>
                  <Pie dataKey="value" data={pieData} outerRadius={110} label>
                    {pieData.map((entry) => (
                      <Cell key={entry.name} fill={COLORS[entry.name]} />
                    ))}
                  </Pie>
                  <Tooltip
                    formatter={(value) => `₹${Number(value).toLocaleString()}`}
                    contentStyle={{ background: '#0f172a', border: '1px solid rgba(255,255,255,0.12)', borderRadius: 12 }}
                  />
                  <Legend wrapperStyle={{ color: '#cbd5e1' }} />
                </PieChart>
              </div>
            )}
          </div>
          <div className="tp-panel">
            <h2 className="text-lg font-semibold text-white mb-4">Bar comparison</h2>
            {totalBudget <= 0 ? (
              <p className="text-slate-500 text-sm">Add budget amounts to see bars.</p>
            ) : (
              <div className="h-80 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={barData} margin={{ top: 8, right: 8, left: 8, bottom: 8 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.08)" />
                    <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#94a3b8' }} />
                    <YAxis tickFormatter={(v) => `₹${v}`} tick={{ fill: '#94a3b8' }} />
                    <Tooltip
                      formatter={(value, _n, p) => [`₹${Number(value).toLocaleString()}`, p.payload.fullName]}
                      contentStyle={{ background: '#0f172a', border: '1px solid rgba(255,255,255,0.12)', borderRadius: 12 }}
                    />
                    <Bar dataKey="amount" radius={[6, 6, 0, 0]}>
                      {barData.map((entry) => (
                        <Cell key={entry.fullName} fill={COLORS[entry.fullName]} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>
        </div>
      </div>
    </PageShell>
  )
}
