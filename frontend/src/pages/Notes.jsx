import { useCallback, useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import api from '../api/axios'
import PageShell from '../components/PageShell'
import Spinner from '../components/Spinner'

function formatTimestamp(iso) {
  if (!iso) return ''
  const d = new Date(iso)
  return d.toLocaleString(undefined, {
    month: 'long',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  })
}

export default function Notes() {
  const { id } = useParams()
  const [notes, setNotes] = useState([])
  const [tripMeta, setTripMeta] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [content, setContent] = useState('')
  const [newStopId, setNewStopId] = useState('')
  const [saving, setSaving] = useState(false)
  const [editingId, setEditingId] = useState(null)
  const [editContent, setEditContent] = useState('')
  const [editStopId, setEditStopId] = useState('')

  const load = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const [notesRes, tripRes] = await Promise.all([api.get(`/notes/${id}`), api.get(`/trips/${id}`)])
      setNotes(Array.isArray(notesRes.data) ? notesRes.data : [])
      setTripMeta(tripRes.data)
    } catch (e) {
      setError(e.response?.data?.error || 'Could not load notes.')
    } finally {
      setLoading(false)
    }
  }, [id])

  function stopLabel(stopId) {
    if (!stopId || !tripMeta?.stops) return null
    const s = tripMeta.stops.find((x) => x.id === stopId)
    return s ? s.city : null
  }

  useEffect(() => {
    load()
  }, [load])

  async function handleSaveNote(e) {
    e.preventDefault()
    const text = content.trim()
    if (!text) return
    setSaving(true)
    try {
      const body = { trip_id: Number(id), content: text }
      if (newStopId) body.stop_id = Number(newStopId)
      await api.post('/notes', body)
      setContent('')
      setNewStopId('')
      await load()
    } catch (e) {
      alert(e.response?.data?.error || 'Could not save note.')
    } finally {
      setSaving(false)
    }
  }

  function startEdit(note) {
    setEditingId(note.id)
    setEditContent(note.content)
    setEditStopId(note.stop_id != null ? String(note.stop_id) : '')
  }

  async function saveEdit(e) {
    e.preventDefault()
    const text = editContent.trim()
    if (!text || !editingId) return
    try {
      const body = { content: text }
      body.stop_id = editStopId ? Number(editStopId) : null
      await api.put(`/notes/${editingId}`, body)
      setEditingId(null)
      setEditStopId('')
      await load()
    } catch (e) {
      alert(e.response?.data?.error || 'Update failed')
    }
  }

  async function deleteNote(noteId) {
    if (!window.confirm('Delete this note?')) return
    try {
      await api.delete(`/notes/${noteId}`)
      await load()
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

  return (
    <PageShell>
      <div className="max-w-3xl mx-auto pt-28 px-4 pb-20 space-y-8">
        <div className="flex items-center justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-violet-300/70 mb-2">Trip notes</p>
            <h1 className="font-display text-4xl font-semibold text-white tracking-tight">Ideas & reminders</h1>
          </div>
          <Link to={`/trips/${id}/view`} className="text-violet-300 text-sm font-medium hover:text-amber-200 transition-colors shrink-0">
            ← Itinerary
          </Link>
        </div>

        {error ? <div className="text-red-400">{error}</div> : null}

        <form onSubmit={handleSaveNote} className="tp-panel space-y-4">
          <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500">New note</label>
          <label className="block text-[11px] font-semibold text-slate-500 uppercase tracking-wide">Attach to stop (optional)</label>
          <select value={newStopId} onChange={(e) => setNewStopId(e.target.value)} className="w-full tp-select-dark">
            <option value="">Whole trip</option>
            {(tripMeta?.stops || []).map((s) => (
              <option key={s.id} value={s.id}>
                {s.city}
              </option>
            ))}
          </select>
          <textarea
            rows={4}
            value={content}
            onChange={(e) => setContent(e.target.value)}
            className="w-full tp-input-dark resize-y min-h-[96px]"
            placeholder="Flight confirmations, cafe lists, anything..."
          />
          <button type="submit" disabled={saving} className="tp-btn-primary disabled:opacity-55">
            {saving ? 'Saving…' : 'Save note'}
          </button>
        </form>

        <div className="space-y-4">
          {notes.length === 0 ? (
            <div className="tp-panel p-10 text-center text-slate-400">No notes yet. Jot something down!</div>
          ) : null}
          {notes.map((note) =>
            editingId === note.id ? (
              <form key={note.id} onSubmit={saveEdit} className="tp-panel border-violet-400/25 space-y-3">
                <label className="block text-xs font-semibold text-slate-500">Stop</label>
                <select value={editStopId} onChange={(e) => setEditStopId(e.target.value)} className="w-full tp-select-dark">
                  <option value="">Whole trip</option>
                  {(tripMeta?.stops || []).map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.city}
                    </option>
                  ))}
                </select>
                <textarea
                  rows={4}
                  value={editContent}
                  onChange={(e) => setEditContent(e.target.value)}
                  className="w-full tp-input-dark resize-y min-h-[96px]"
                />
                <div className="flex gap-2">
                  <button type="submit" className="tp-btn-primary text-sm py-2 px-4">
                    Save
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setEditingId(null)
                      setEditStopId('')
                    }}
                    className="rounded-xl border border-white/15 px-4 py-2 text-sm text-slate-300"
                  >
                    Cancel
                  </button>
                </div>
              </form>
            ) : (
              <div key={note.id} className="tp-panel flex flex-col gap-4">
                {stopLabel(note.stop_id) ? (
                  <span className="text-xs font-semibold bg-amber-500/15 text-amber-200 border border-amber-400/30 px-2.5 py-1 rounded-full self-start">
                    Stop: {stopLabel(note.stop_id)}
                  </span>
                ) : null}
                <p className="text-slate-100 whitespace-pre-line leading-relaxed">{note.content}</p>
                <div className="flex flex-wrap gap-3 justify-between text-sm text-slate-500">
                  <span>{formatTimestamp(note.created_at)}</span>
                  <div className="flex gap-4">
                    <button type="button" className="text-violet-300 font-medium hover:text-amber-200" onClick={() => startEdit(note)}>
                      Edit
                    </button>
                    <button type="button" className="text-red-400 font-medium hover:underline" onClick={() => deleteNote(note.id)}>
                      Delete
                    </button>
                  </div>
                </div>
              </div>
            ),
          )}
        </div>
      </div>
    </PageShell>
  )
}
