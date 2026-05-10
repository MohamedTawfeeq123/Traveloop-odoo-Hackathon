import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  BarChart,
  Bar,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
} from 'recharts'
import api from '../api/axios'

const PIE_COLORS = ['#6366f1', '#f59e0b', '#10b981', '#ef4444', '#8b5cf6', '#ec4899', '#14b8a6', '#f97316']

export default function AdminDashboard() {
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const load = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const { data: d } = await api.get('/admin/dashboard')
      setData(d)
    } catch (e) {
      setError(e.response?.data?.error || 'Could not load admin dashboard.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    load()
  }, [load])

  async function deleteUser(id) {
    if (!window.confirm('Permanently delete this user and all their data?')) return
    try {
      await api.delete(`/admin/users/${id}`)
      await load()
    } catch (e) {
      alert(e.response?.data?.error || 'Delete failed')
    }
  }

  async function promote(id) {
    try {
      await api.post(`/admin/users/${id}/promote`)
      await load()
    } catch (e) {
      alert(e.response?.data?.error || 'Failed')
    }
  }

  async function demote(id) {
    if (!window.confirm('Remove admin rights from this user?')) return
    try {
      await api.post(`/admin/users/${id}/demote`)
      await load()
    } catch (e) {
      alert(e.response?.data?.error || 'Failed')
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-900 flex items-center justify-center pt-20">
        <div className="animate-spin rounded-full h-12 w-12 border-4 border-amber-400 border-t-transparent" />
      </div>
    )
  }

  if (error || !data) {
    return (
      <div className="min-h-screen bg-slate-900 pt-24 px-4 text-center text-red-300">
        {error || 'No data.'}
        <Link to="/" className="block mt-4 text-indigo-300 underline">
          Back to app
        </Link>
      </div>
    )
  }

  const s = data.summary
  const cityPie = (data.top_cities || []).slice(0, 8).map((c) => ({ name: c.city, value: c.count }))

  return (
    <div className="min-h-screen bg-slate-900 text-slate-100 pt-20 pb-16 px-4">
      <div className="max-w-7xl mx-auto space-y-8">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 border-b border-slate-700 pb-6">
          <div>
            <p className="text-amber-400 text-sm font-semibold uppercase tracking-wider">Administrator</p>
            <h1 className="text-3xl font-bold text-white">Platform analytics</h1>
            <p className="text-slate-400 text-sm mt-1">User trends, trips, cities, activities, and accounts.</p>
          </div>
          <Link
            to="/"
            className="bg-indigo-600 text-white px-4 py-2 rounded-lg hover:bg-indigo-700 transition text-sm self-start"
          >
            Open Traveloop app
          </Link>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-6 gap-4">
          {[
            { label: 'Users', value: s.users, sub: `+${s.users_last_14_days} last 14d` },
            { label: 'Trips', value: s.trips, sub: `+${s.trips_last_14_days} last 14d` },
            { label: 'Stops', value: s.stops },
            { label: 'Activities', value: s.activities },
            { label: 'Notes', value: s.notes },
          ].map((card) => (
            <div key={card.label} className="bg-slate-800 rounded-xl border border-slate-700 p-5">
              <p className="text-slate-400 text-xs uppercase tracking-wide">{card.label}</p>
              <p className="text-3xl font-bold text-white mt-1">{card.value}</p>
              {card.sub ? <p className="text-slate-500 text-xs mt-1">{card.sub}</p> : null}
            </div>
          ))}
        </div>

        <div className="grid lg:grid-cols-2 gap-6">
          <div className="bg-slate-800 rounded-xl border border-slate-700 p-6">
            <h2 className="text-lg font-semibold text-white mb-4">Trips created (last 14 days)</h2>
            <div className="h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={data.trips_per_day}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                  <XAxis dataKey="date" tick={{ fill: '#94a3b8', fontSize: 11 }} />
                  <YAxis tick={{ fill: '#94a3b8' }} allowDecimals={false} />
                  <Tooltip contentStyle={{ background: '#1e293b', border: '1px solid #475569' }} />
                  <Legend />
                  <Line type="monotone" dataKey="count" name="Trips" stroke="#818cf8" strokeWidth={2} dot={{ r: 3 }} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>
          <div className="bg-slate-800 rounded-xl border border-slate-700 p-6">
            <h2 className="text-lg font-semibold text-white mb-4">New users (last 14 days)</h2>
            <div className="h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={data.users_per_day}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                  <XAxis dataKey="date" tick={{ fill: '#94a3b8', fontSize: 11 }} />
                  <YAxis tick={{ fill: '#94a3b8' }} allowDecimals={false} />
                  <Tooltip contentStyle={{ background: '#1e293b', border: '1px solid #475569' }} />
                  <Legend />
                  <Line type="monotone" dataKey="count" name="Signups" stroke="#34d399" strokeWidth={2} dot={{ r: 3 }} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>

        <div className="grid lg:grid-cols-2 gap-6">
          <div className="bg-slate-800 rounded-xl border border-slate-700 p-6">
            <h2 className="text-lg font-semibold text-white mb-4">Trips by month (~6 months)</h2>
            <div className="h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data.trips_by_month}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                  <XAxis dataKey="month" tick={{ fill: '#94a3b8', fontSize: 11 }} />
                  <YAxis tick={{ fill: '#94a3b8' }} allowDecimals={false} />
                  <Tooltip contentStyle={{ background: '#1e293b', border: '1px solid #475569' }} />
                  <Bar dataKey="count" name="Trips" fill="#a78bfa" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
          <div className="bg-slate-800 rounded-xl border border-slate-700 p-6">
            <h2 className="text-lg font-semibold text-white mb-4">Top cities (all stops)</h2>
            {cityPie.length === 0 ? (
              <p className="text-slate-500 text-sm">No stop data yet.</p>
            ) : (
              <div className="h-72 w-full flex items-center justify-center">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={cityPie} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={100} label={({ name }) => name}>
                      {cityPie.map((_, i) => (
                        <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip contentStyle={{ background: '#1e293b', border: '1px solid #475569' }} />
                    <Legend />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>
        </div>

        <div className="grid lg:grid-cols-2 gap-6">
          <div className="bg-slate-800 rounded-xl border border-slate-700 p-6 overflow-x-auto">
            <h2 className="text-lg font-semibold text-white mb-4">Top activity names</h2>
            <table className="min-w-full text-sm">
              <thead>
                <tr className="text-left text-slate-400 border-b border-slate-600">
                  <th className="py-2 pr-4">Activity</th>
                  <th className="py-2 pr-4">Type</th>
                  <th className="py-2">Count</th>
                </tr>
              </thead>
              <tbody>
                {(data.top_activity_names || []).map((row) => (
                  <tr key={`${row.name}-${row.type}`} className="border-b border-slate-700/80">
                    <td className="py-2 pr-4 text-white">{row.name}</td>
                    <td className="py-2 pr-4 capitalize text-slate-300">{row.type}</td>
                    <td className="py-2 text-amber-300 font-semibold">{row.count}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            {(data.top_activity_names || []).length === 0 ? (
              <p className="text-slate-500 text-sm mt-2">No activities yet.</p>
            ) : null}
          </div>
          <div className="bg-slate-800 rounded-xl border border-slate-700 p-6">
            <h2 className="text-lg font-semibold text-white mb-4">Activity types distribution</h2>
            <div className="h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data.top_activity_types} layout="vertical" margin={{ left: 8 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                  <XAxis type="number" tick={{ fill: '#94a3b8' }} allowDecimals={false} />
                  <YAxis type="category" dataKey="type" width={100} tick={{ fill: '#94a3b8', fontSize: 11 }} />
                  <Tooltip contentStyle={{ background: '#1e293b', border: '1px solid #475569' }} />
                  <Bar dataKey="count" fill="#f59e0b" radius={[0, 4, 4, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>

        <div className="bg-slate-800 rounded-xl border border-slate-700 p-6 overflow-x-auto">
          <h2 className="text-lg font-semibold text-white mb-4">User management</h2>
          <table className="min-w-full text-sm">
            <thead>
              <tr className="text-left text-slate-400 border-b border-slate-600">
                <th className="py-2 pr-4">User</th>
                <th className="py-2 pr-4">Email</th>
                <th className="py-2 pr-4">Role</th>
                <th className="py-2 pr-4">Trips</th>
                <th className="py-2 pr-4">Joined</th>
                <th className="py-2">Actions</th>
              </tr>
            </thead>
            <tbody>
              {(data.users || []).map((u) => (
                <tr key={u.id} className="border-b border-slate-700/80">
                  <td className="py-3 pr-4 text-white">{u.name}</td>
                  <td className="py-3 pr-4 text-slate-300">{u.email}</td>
                  <td className="py-3 pr-4">
                    {u.is_admin ? (
                      <span className="text-amber-400 font-medium">Admin</span>
                    ) : (
                      <span className="text-slate-400">User</span>
                    )}
                  </td>
                  <td className="py-3 pr-4 text-indigo-300">{u.trip_count}</td>
                  <td className="py-3 pr-4 text-slate-500 text-xs whitespace-nowrap">
                    {u.created_at ? new Date(u.created_at).toLocaleString() : '—'}
                  </td>
                  <td className="py-3">
                    <div className="flex flex-wrap gap-2">
                      {!u.is_admin ? (
                        <button
                          type="button"
                          onClick={() => promote(u.id)}
                          className="text-xs bg-indigo-600 text-white px-2 py-1 rounded hover:bg-indigo-500"
                        >
                          Make admin
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => demote(u.id)}
                          className="text-xs bg-slate-600 text-white px-2 py-1 rounded hover:bg-slate-500"
                        >
                          Remove admin
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => deleteUser(u.id)}
                        className="text-xs bg-red-600 text-white px-2 py-1 rounded hover:bg-red-500"
                      >
                        Delete
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <p className="text-center text-slate-600 text-xs">
          Default admin login is set in backend config · use env TRAVELOOP_ADMIN_EMAIL / TRAVELOOP_ADMIN_PASSWORD to override.
        </p>
      </div>
    </div>
  )
}
