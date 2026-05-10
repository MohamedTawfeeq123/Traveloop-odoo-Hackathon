import { motion } from 'framer-motion'

export default function PageShell({ children, className = '' }) {
  return (
    <div className={`tp-page-bg ${className}`}>
      <div className="tp-page-glow" />
      <div className="tp-page-accent motion-reduce:hidden" aria-hidden />
      <motion.div
        className="relative z-10"
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.42, ease: [0.22, 1, 0.36, 1] }}
      >
        {children}
      </motion.div>
    </div>
  )
}
