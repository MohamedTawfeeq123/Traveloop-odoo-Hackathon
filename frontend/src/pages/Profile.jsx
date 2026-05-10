import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import api from '../api/axios'
import { useAuth } from '../context/AuthContext'
import PageShell from '../components/PageShell'
import Spinner from '../components/Spinner'

const SAVED_KEY = 'traveloop_saved_cities'
const AVATAR_MAX = 450000

const LANGUAGES = [
  { code: 'en', label: 'English' },
  { code: 'es', label: 'Español' },
  { code: 'fr', label: 'Français' },
  { code: 'ar', label: 'العربية' },
]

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

export default function Profile() {
  const { user, logout, refreshProfile } = useAuth()
  const navigate = useNavigate()
  const [name, setName] = useState(user?.name || '')
  const [language, setLanguage] = useState(user?.language || 'en')
  const [avatarPreview, setAvatarPreview] = useState(user?.avatar_url || '')
  const [avatarDataUrl, setAvatarDataUrl] = useState(null)
  const [success, setSuccess] = useState('')
  const [error, setError] = useState('')
  const [tripCount, setTripCount] = useState(0)
  const [loadingTrips, setLoadingTrips] = useState(true)
  const [showDeleteModal, setShowDeleteModal] = useState(false)
  const [savedBump, setSavedBump] = useState(0)

  useEffect(() => {
    setName(user?.name || '')
    setLanguage(user?.language || 'en')
    if (user?.avatar_url) {
      setAvatarPreview(user.avatar_url)
      setAvatarDataUrl(null)
    }
  }, [user])

  useEffect(() => {
    let cancelled = false
    async function load() {
      setLoadingTrips(true)
      try {
        const { data } = await api.get('/trips')
        if (!cancelled) setTripCount(Array.isArray(data) ? data.length : 0)
      } catch {
        if (!cancelled) setTripCount(0)
      } finally {
        if (!cancelled) setLoadingTrips(false)
      }
    }
    load()
    return () => {
      cancelled = true
    }
  }, [])

  function onAvatarFile(e) {
    const file = e.target.files?.[0]
    if (!file || !file.type.startsWith('image/')) return
    const reader = new FileReader()
    reader.onload = () => {
      const url = reader.result?.toString() || ''
      if (url.length > AVATAR_MAX) {
        setError('Photo is too large. Try a smaller image.')
        return
      }
      setAvatarDataUrl(url)
      setAvatarPreview(url)
      setError('')
    }
    reader.readAsDataURL(file)
  }

  function removeSavedCity(id) {
    const next = readSavedCities().filter((x) => x.id !== id)
    writeSavedCities(next)
    setSavedBump((b) => b + 1)
  }

  async function handleUpdateProfile(e) {
    e.preventDefault()
    setError('')
    setSuccess('')
    try {
      await api.put('/auth/me', {
        name: name.trim(),
        language,
        avatar_url: avatarDataUrl != null ? avatarDataUrl : avatarPreview || null,
      })
      await refreshProfile()
      localStorage.setItem('traveloop_ui_language', language)
      setSuccess('Profile updated.')
    } catch (e) {
      setError(e.response?.data?.error || 'Update failed.')
    }
  }

  async function confirmDeleteAccount() {
    try {
      await api.delete('/auth/me')
      logout()
      navigate('/login')
    } catch (e) {
      alert(e.response?.data?.error || 'Could not delete account.')
    }
  }

  const savedList = readSavedCities()
  void savedBump

  return (
    <PageShell>
      <div className="max-w-xl mx-auto pt-28 px-4 pb-20">
        <div className="tp-panel p-8 sm:p-10 space-y-8">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-violet-300/70 mb-2">You</p>
            <h1 className="font-display text-3xl font-semibold text-white tracking-tight">Profile & settings</h1>
            <p className="text-slate-400 text-sm mt-2">Update how Traveloop shows your identity and preferences.</p>
          </div>

          <div className="flex items-center gap-4">
            <div className="w-20 h-20 rounded-full overflow-hidden bg-white/10 border border-white/15 flex items-center justify-center text-2xl text-slate-400 shrink-0">
              {avatarPreview ? (
                <img src={avatarPreview} alt="" className="w-full h-full object-cover" />
              ) : (
                <span className="text-violet-200">{(name || user?.email || '?').slice(0, 1).toUpperCase()}</span>
              )}
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2">Profile photo</label>
              <input type="file" accept="image/*" onChange={onAvatarFile} className="text-sm text-slate-400 w-full max-w-xs" />
              <p className="text-xs text-slate-500 mt-1">Optional — stored as a compact image URL/data URL.</p>
            </div>
          </div>

          <div className="space-y-1">
            <p className="text-xs uppercase tracking-wider text-slate-500">Email</p>
            <p className="text-lg font-medium text-white">{user?.email}</p>
            <p className="text-xs text-slate-500">Email cannot be changed in this demo.</p>
          </div>

          <form onSubmit={handleUpdateProfile} className="space-y-4 border-t border-white/10 pt-8">
            <div>
              <label htmlFor="name" className="block text-xs font-semibold text-slate-500 mb-2">
                Display name
              </label>
              <input id="name" value={name} onChange={(e) => setName(e.target.value)} className="tp-input-dark" />
            </div>
            <div>
              <label htmlFor="language" className="block text-xs font-semibold text-slate-500 mb-2">
                Language preference
              </label>
              <select id="language" value={language} onChange={(e) => setLanguage(e.target.value)} className="w-full tp-select-dark">
                {LANGUAGES.map((l) => (
                  <option key={l.code} value={l.code}>
                    {l.label}
                  </option>
                ))}
              </select>
              <p className="text-xs text-slate-500 mt-2">Stored on your account (UI labels stay English in this build).</p>
            </div>
            {success ? <div className="text-emerald-400 text-sm">{success}</div> : null}
            {error ? <div className="text-red-400 text-sm">{error}</div> : null}
            <button type="submit" className="tp-btn-primary">
              Save changes
            </button>
          </form>

          <div className="border-t border-white/10 pt-8">
            <h2 className="text-lg font-semibold text-white mb-2">Saved destinations</h2>
            <p className="text-sm text-slate-400 mb-4">Star cities from City Search to pin them here.</p>
            {savedList.length === 0 ? (
              <p className="text-slate-500 text-sm">No saved cities yet.</p>
            ) : (
              <ul className="space-y-2">
                {savedList.map((c) => (
                  <li
                    key={c.id}
                    className="flex justify-between items-center border border-white/10 rounded-xl px-3 py-2.5 bg-white/[0.03]"
                  >
                    <span className="text-slate-100">
                      {c.name}
                      {c.country ? <span className="text-slate-500 text-sm"> · {c.country}</span> : null}
                    </span>
                    <button type="button" onClick={() => removeSavedCity(c.id)} className="text-red-400 text-sm hover:underline">
                      Remove
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="border-t border-white/10 pt-6">
            <p className="text-xs uppercase tracking-wider text-slate-500 mb-1">Total trips</p>
            {loadingTrips ? (
              <Spinner className="h-6 w-6 border-2" />
            ) : (
              <p className="text-2xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-violet-300 to-amber-200">{tripCount}</p>
            )}
          </div>

          <div className="flex flex-col gap-3 border-t border-white/10 pt-8">
            <button
              type="button"
              onClick={() => logout()}
              className="rounded-xl border border-white/15 px-4 py-2.5 text-slate-200 hover:bg-white/5 transition"
            >
              Logout
            </button>
            <button
              type="button"
              onClick={() => setShowDeleteModal(true)}
              className="rounded-xl bg-red-500/20 border border-red-500/35 text-red-200 px-4 py-2.5 hover:bg-red-500/30 transition"
            >
              Delete account
            </button>
          </div>
        </div>

        {showDeleteModal ? (
          <div className="fixed inset-0 bg-slate-950/70 backdrop-blur-md z-[100] flex items-center justify-center p-4">
            <div className="tp-glass-strong max-w-md w-full p-7 border border-white/20">
              <h3 className="font-display text-lg font-semibold text-red-400 mb-2">Delete account?</h3>
              <p className="text-slate-300 text-sm mb-6">This will permanently delete your account and all trips.</p>
              <div className="flex gap-3 justify-end">
                <button type="button" onClick={() => setShowDeleteModal(false)} className="px-4 py-2 rounded-xl border border-white/15">
                  Cancel
                </button>
                <button type="button" onClick={confirmDeleteAccount} className="bg-red-500 text-white px-4 py-2 rounded-xl hover:bg-red-600 transition">
                  Confirm
                </button>
              </div>
            </div>
          </div>
        ) : null}
      </div>
    </PageShell>
  )
}
