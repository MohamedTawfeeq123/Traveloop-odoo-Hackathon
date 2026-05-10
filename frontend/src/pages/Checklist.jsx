import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { motion } from 'framer-motion'
import api from '../api/axios'
import PageShell from '../components/PageShell'
import Spinner from '../components/Spinner'

const CATEGORY_OPTIONS = ['clothing', 'documents', 'electronics', 'toiletries', 'other']

const CATEGORY_HEADER = {
  clothing: 'bg-sky-500/15 text-sky-200 border-sky-400/25',
  documents: 'bg-amber-500/15 text-amber-200 border-amber-400/25',
  electronics: 'bg-violet-500/15 text-violet-200 border-violet-400/25',
  toiletries: 'bg-emerald-500/15 text-emerald-200 border-emerald-400/25',
  other: 'bg-slate-500/15 text-slate-200 border-slate-400/25',
}

export default function Checklist() {
  const { id } = useParams()
  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [newItem, setNewItem] = useState('')
  const [newCategory, setNewCategory] = useState('clothing')

  const load = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const { data } = await api.get(`/checklist/${id}`)
      setItems(Array.isArray(data) ? data : [])
    } catch (e) {
      setError(e.response?.data?.error || 'Could not load checklist.')
    } finally {
      setLoading(false)
    }
  }, [id])

  useEffect(() => {
    load()
  }, [load])

  const packedCount = useMemo(() => items.filter((i) => i.is_packed).length, [items])
  const percent = items.length === 0 ? 0 : Math.round((packedCount / items.length) * 100)

  async function handleAdd(e) {
    e.preventDefault()
    const name = newItem.trim()
    if (!name) return
    try {
      await api.post('/checklist', {
        trip_id: Number(id),
        item_name: name,
        category: newCategory,
      })
      setNewItem('')
      await load()
    } catch (e) {
      alert(e.response?.data?.error || 'Could not add item')
    }
  }

  async function togglePacked(item) {
    try {
      const { data } = await api.put(`/checklist/${item.id}`, { is_packed: !item.is_packed })
      setItems((prev) => prev.map((i) => (i.id === item.id ? data : i)))
    } catch (e) {
      alert(e.response?.data?.error || 'Update failed')
    }
  }

  async function deleteItem(itemId) {
    if (!window.confirm('Remove this item?')) return
    try {
      await api.delete(`/checklist/${itemId}`)
      setItems((prev) => prev.filter((i) => i.id !== itemId))
    } catch (e) {
      alert(e.response?.data?.error || 'Delete failed')
    }
  }

  async function resetAll() {
    if (!window.confirm('Mark every item as unpacked?')) return
    try {
      await Promise.all(items.map((i) => api.put(`/checklist/${i.id}`, { is_packed: false })))
      await load()
    } catch {
      alert('Could not reset checklist.')
    }
  }

  const grouped = useMemo(() => {
    const map = {}
    CATEGORY_OPTIONS.forEach((c) => {
      map[c] = []
    })
    items.forEach((i) => {
      const key = CATEGORY_OPTIONS.includes(i.category) ? i.category : 'other'
      map[key].push(i)
    })
    return map
  }, [items])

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
      <div className="max-w-4xl mx-auto pt-28 px-4 pb-20 space-y-8">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-violet-300/70 mb-2">Packing checklist</p>
            <h1 className="font-display text-4xl font-semibold text-white tracking-tight">Trip #{id}</h1>
          </div>
          <div className="flex gap-2 flex-wrap">
            <button
              type="button"
              onClick={resetAll}
              className="rounded-xl border border-white/15 px-4 py-2 text-sm text-slate-300 hover:bg-white/5"
            >
              Reset all
            </button>
            <Link to={`/trips/${id}/view`} className="text-violet-300 font-medium text-sm self-center hover:text-amber-200 transition-colors">
              ← Itinerary
            </Link>
          </div>
        </div>

        {error ? <div className="text-red-400">{error}</div> : null}

        <motion.div layout className="tp-panel">
          <div className="flex justify-between items-center mb-3">
            <p className="text-sm font-semibold text-white">
              {packedCount} of {items.length} items packed
            </p>
            <span className="text-sm text-slate-500">{percent}%</span>
          </div>
          <div className="w-full bg-white/10 rounded-full h-3 overflow-hidden">
            <motion.div
              className="h-full rounded-full bg-gradient-to-r from-emerald-400 to-violet-400"
              initial={{ width: 0 }}
              animate={{ width: `${percent}%` }}
              transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
            />
          </div>
        </motion.div>

        <form onSubmit={handleAdd} className="tp-panel grid md:grid-cols-3 gap-4 items-end">
          <div className="md:col-span-2">
            <label className="block text-xs font-semibold text-slate-500 mb-2">Item name</label>
            <input
              value={newItem}
              onChange={(e) => setNewItem(e.target.value)}
              className="tp-input-dark"
              placeholder="e.g. Passport"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-500 mb-2">Category</label>
            <select value={newCategory} onChange={(e) => setNewCategory(e.target.value)} className="w-full tp-select-dark">
              {CATEGORY_OPTIONS.map((c) => (
                <option key={c} value={c}>
                  {c.charAt(0).toUpperCase() + c.slice(1)}
                </option>
              ))}
            </select>
          </div>
          <div className="md:col-span-3">
            <button type="submit" className="tp-btn-primary text-sm py-2.5 px-5">
              Add item
            </button>
          </div>
        </form>

        <div className="space-y-6">
          {CATEGORY_OPTIONS.map((cat) =>
            grouped[cat].length === 0 ? null : (
              <section key={cat} className="tp-panel overflow-hidden p-0">
                <div className={`px-4 py-2.5 border-b font-semibold capitalize border-white/10 ${CATEGORY_HEADER[cat]}`}>
                  {cat}
                </div>
                <ul className="divide-y divide-white/10">
                  {grouped[cat].map((item) => (
                    <li key={item.id} className="flex items-center gap-3 px-4 py-3">
                      <input
                        type="checkbox"
                        checked={item.is_packed}
                        onChange={() => togglePacked(item)}
                        className="h-5 w-5 rounded border-white/20 bg-white/5 text-emerald-500 focus:ring-violet-500/40"
                      />
                      <span
                        className={`flex-1 ${item.is_packed ? 'line-through text-emerald-400/80' : 'text-slate-100'}`}
                      >
                        {item.item_name}
                      </span>
                      <button type="button" onClick={() => deleteItem(item.id)} className="text-red-400 text-sm hover:underline">
                        Delete
                      </button>
                    </li>
                  ))}
                </ul>
              </section>
            ),
          )}
        </div>

        {items.length === 0 ? (
          <div className="text-center text-slate-400 tp-panel p-10">Your checklist is empty. Add essentials above.</div>
        ) : null}
      </div>
    </PageShell>
  )
}
