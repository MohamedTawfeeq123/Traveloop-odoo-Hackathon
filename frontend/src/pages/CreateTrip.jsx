import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import api from '../api/axios'
import PageShell from '../components/PageShell'

const MAX_IMAGE_CHARS = 450000

export default function CreateTrip() {
  const navigate = useNavigate()
  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [startDate, setStartDate] = useState('')
  const [endDate, setEndDate] = useState('')
  const [coverPreview, setCoverPreview] = useState('')
  const [coverDataUrl, setCoverDataUrl] = useState(null)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  function onCoverChange(e) {
    const file = e.target.files?.[0]
    if (!file) return
    if (!file.type.startsWith('image/')) {
      setError('Please choose an image file.')
      return
    }
    const reader = new FileReader()
    reader.onload = () => {
      const dataUrl = reader.result?.toString() || ''
      if (dataUrl.length > MAX_IMAGE_CHARS) {
        setError('Image is too large. Try a smaller photo (under ~300KB).')
        return
      }
      setCoverDataUrl(dataUrl)
      setCoverPreview(dataUrl)
      setError('')
    }
    reader.readAsDataURL(file)
  }

  function clearCover() {
    setCoverPreview('')
    setCoverDataUrl(null)
  }

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')
    if (!name.trim()) {
      setError('Trip name is required.')
      return
    }
    if (!startDate || !endDate) {
      setError('Start and end dates are required.')
      return
    }
    if (endDate < startDate) {
      setError('End date must be on or after start date.')
      return
    }
    setLoading(true)
    try {
      const { data } = await api.post('/trips', {
        name: name.trim(),
        description: description.trim() || undefined,
        start_date: startDate,
        end_date: endDate,
        cover_image_url: coverDataUrl || undefined,
      })
      navigate(`/trips/${data.id}/builder`)
    } catch (err) {
      setError(err.response?.data?.error || 'Could not create trip.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <PageShell>
      <div className="flex justify-center pt-28 px-4 pb-20">
        <div className="w-full max-w-xl tp-panel p-8 sm:p-10 mt-2">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-violet-300/70 mb-2">New journey</p>
          <h1 className="font-display text-3xl font-semibold text-white mb-2">Create a trip</h1>
          <p className="text-slate-400 text-sm mb-8">Tell us the basics — you can refine the itinerary next.</p>
          <form onSubmit={handleSubmit} className="space-y-5">
            {error ? (
              <div className="rounded-xl border border-red-500/35 bg-red-500/10 text-red-200 text-sm px-4 py-3">{error}</div>
            ) : null}
            {coverPreview ? (
              <div className="rounded-xl overflow-hidden border border-white/15">
                <img src={coverPreview} alt="" className="w-full h-40 object-cover" />
              </div>
            ) : null}
            <div>
              <label htmlFor="cover" className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2">
                Cover photo (optional)
              </label>
              <input id="cover" type="file" accept="image/*" onChange={onCoverChange} className="w-full text-sm text-slate-400" />
              {coverPreview ? (
                <button type="button" onClick={clearCover} className="text-sm text-red-400 mt-2 hover:underline">
                  Remove cover
                </button>
              ) : null}
            </div>
            <div>
              <label htmlFor="name" className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2">
                Trip name
              </label>
              <input
                id="name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
                className="tp-input-dark"
              />
            </div>
            <div>
              <label htmlFor="description" className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2">
                Description
              </label>
              <textarea
                id="description"
                rows={4}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="tp-input-dark resize-y min-h-[100px]"
              />
            </div>
            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="start" className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2">
                  Start date
                </label>
                <input
                  id="start"
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  required
                  className="tp-input-dark"
                />
              </div>
              <div>
                <label htmlFor="end" className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2">
                  End date
                </label>
                <input
                  id="end"
                  type="date"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  required
                  className="tp-input-dark"
                />
              </div>
            </div>
            <div className="flex gap-3 pt-2">
              <button type="submit" disabled={loading} className="tp-btn-primary disabled:opacity-55">
                {loading ? 'Saving…' : 'Save trip'}
              </button>
              <button
                type="button"
                onClick={() => navigate('/trips')}
                className="rounded-xl border border-white/15 px-5 py-2.5 text-slate-300 hover:bg-white/5 transition"
              >
                Cancel
              </button>
            </div>
          </form>
        </div>
      </div>
    </PageShell>
  )
}
