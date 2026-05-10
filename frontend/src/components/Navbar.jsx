import { Link, useLocation, useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import { useAuth } from '../context/AuthContext'

export default function Navbar() {
  const location = useLocation()
  const navigate = useNavigate()
  const { logout, user } = useAuth()

  const hide =
    location.pathname === '/login' ||
    location.pathname === '/signup' ||
    location.pathname === '/admin/login' ||
    location.pathname.startsWith('/shared/')

  if (hide) return null

  function handleLogout() {
    logout()
    navigate('/login')
  }

  const linkCls =
    'text-slate-300 hover:text-white transition-colors relative whitespace-nowrap after:absolute after:left-0 after:-bottom-0.5 after:h-px after:w-0 after:bg-gradient-to-r after:from-violet-400 after:to-amber-400 hover:after:w-full after:transition-all'

  return (
    <motion.header
      initial={{ y: -8, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ duration: 0.35 }}
      className="fixed top-0 w-full z-50 h-16 flex items-center px-4 sm:px-6 border-b border-white/10 bg-slate-950/70 backdrop-blur-xl shadow-lg shadow-black/20"
    >
      <Link to="/" className="text-lg sm:text-xl font-semibold tracking-tight flex items-center gap-2 shrink-0">
        <span aria-hidden className="text-xl">
          ✈️
        </span>
        <span className="text-transparent bg-clip-text bg-gradient-to-r from-white via-violet-200 to-amber-200/90">Traveloop</span>
      </Link>
      <nav className="ml-auto flex items-center gap-3 sm:gap-5 text-xs sm:text-sm font-medium overflow-x-auto no-scrollbar py-1 max-w-[calc(100%-8rem)]">
        <Link to="/" className={linkCls}>
          Dashboard
        </Link>
        <Link to="/trips" className={linkCls}>
          My Trips
        </Link>
        <Link to="/cities" className={linkCls}>
          Cities
        </Link>
        <Link to="/activities" className={linkCls}>
          Activities
        </Link>
        <Link to="/profile" className={linkCls}>
          Profile
        </Link>
        {user?.is_admin ? (
          <Link
            to="/admin"
            className="shrink-0 text-amber-200/95 font-semibold border border-amber-400/35 bg-amber-500/10 px-2.5 py-1 rounded-lg hover:bg-amber-500/20 transition-colors"
          >
            Admin
          </Link>
        ) : null}
        <button
          type="button"
          onClick={handleLogout}
          className="shrink-0 rounded-lg border border-red-500/40 bg-red-500/10 text-red-200 px-3 py-1.5 hover:bg-red-500/20 transition-colors text-xs sm:text-sm"
        >
          Logout
        </button>
      </nav>
    </motion.header>
  )
}
