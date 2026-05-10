import { motion, AnimatePresence } from 'framer-motion'

export default function ForgotPasswordModal({ open, onClose }) {
  return (
    <AnimatePresence>
      {open ? (
        <motion.div
          key="forgot-backdrop"
          className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-md"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
        >
          <motion.div
            key="forgot-panel"
            role="dialog"
            aria-modal="true"
            initial={{ opacity: 0, scale: 0.96, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 12 }}
            transition={{ type: 'spring', damping: 26, stiffness: 320 }}
            onClick={(e) => e.stopPropagation()}
            className="tp-glass-strong max-w-md w-full p-7 border border-white/20 text-slate-100 shadow-2xl"
          >
            <h3 className="font-display text-xl font-semibold text-white mb-2">Forgot password</h3>
            <p className="text-slate-400 text-sm mb-6 leading-relaxed">
              Traveloop is a demo build without email delivery. To regain access, create a new account with a different email,
              or ask your team admin to reset the SQLite database and register again.
            </p>
            <button type="button" onClick={onClose} className="tp-btn-primary px-5 py-2.5 text-sm">
              Got it
            </button>
          </motion.div>
        </motion.div>
      ) : null}
    </AnimatePresence>
  )
}
