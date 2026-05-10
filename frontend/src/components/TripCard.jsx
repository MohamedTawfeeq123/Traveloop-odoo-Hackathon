import { useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'

const btSecondary =
  'rounded-lg border border-white/15 bg-white/5 text-slate-200 px-3 py-2 text-sm hover:bg-white/10 hover:border-violet-400/30 transition-all'

const btPrimary = 'rounded-lg tp-btn-primary text-sm px-3 py-2'

const btOutline = 'rounded-lg border border-violet-400/35 text-violet-200 px-3 py-2 text-sm hover:bg-violet-500/15 transition-all'

const btDanger = 'rounded-lg border border-red-500/40 bg-red-500/10 text-red-200 px-3 py-2 text-sm hover:bg-red-500/20 transition-all ml-auto'

export default function TripCard({ trip, onDelete }) {
  const navigate = useNavigate()
  const desc =
    trip.description && trip.description.length > 80
      ? `${trip.description.slice(0, 80)}…`
      : trip.description || ''

  const dateRange =
    trip.start_date && trip.end_date
      ? `${trip.start_date} → ${trip.end_date}`
      : trip.start_date || trip.end_date || 'Dates TBD'

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 16 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-40px' }}
      transition={{ duration: 0.4 }}
      whileHover={{ y: -6 }}
      className="tp-card-app rounded-2xl overflow-hidden border border-white/12 bg-white/[0.06]"
    >
      <div className="relative">
        {trip.cover_image_url ? (
          <div className="relative h-40 overflow-hidden">
            <img src={trip.cover_image_url} alt="" className="w-full h-full object-cover" />
            <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-transparent to-transparent" />
          </div>
        ) : (
          <div className="h-28 bg-gradient-to-br from-violet-600/40 via-indigo-600/25 to-slate-900/80" aria-hidden />
        )}
      </div>
      <div className="p-5 pt-4">
        <div className="flex justify-between items-start gap-3 mb-3">
          <h3 className="text-lg font-semibold text-white tracking-tight">{trip.name}</h3>
          <span className="shrink-0 text-xs font-semibold bg-violet-500/20 text-violet-200 border border-violet-400/25 px-2.5 py-1 rounded-full">
            {trip.stop_count ?? 0} destinations
          </span>
        </div>
        <p className="text-sm text-amber-200/85 font-medium mb-2">{dateRange}</p>
        <p className="text-slate-400 text-sm mb-5 min-h-[40px] leading-relaxed">{desc || 'No description'}</p>
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={() => navigate(`/trips/${trip.id}/edit`)} className={btSecondary}>
            Edit
          </button>
          <button type="button" onClick={() => navigate(`/trips/${trip.id}/view`)} className={btPrimary}>
            View
          </button>
          <button type="button" onClick={() => navigate(`/trips/${trip.id}/builder`)} className={btOutline}>
            Build
          </button>
          <button type="button" onClick={() => navigate(`/trips/${trip.id}/budget`)} className={btSecondary}>
            Budget
          </button>
          <button type="button" onClick={() => navigate(`/trips/${trip.id}/notes`)} className={btSecondary}>
            Notes
          </button>
          <button type="button" onClick={() => onDelete(trip.id)} className={btDanger}>
            Delete
          </button>
        </div>
      </div>
    </motion.div>
  )
}
