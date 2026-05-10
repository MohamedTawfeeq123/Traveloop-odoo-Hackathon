import { motion } from 'framer-motion'

export default function AuthLayout({ children }) {
  return (
    <div className="relative min-h-screen flex items-center justify-center px-4 py-16 overflow-hidden bg-[#050810]">
      <div className="absolute inset-0 tp-page-glow opacity-95" aria-hidden />
      <motion.div
        className="absolute top-[18%] left-[5%] w-[340px] h-[340px] rounded-full bg-violet-600/28 blur-[100px]"
        animate={{ x: [0, 36, 0], y: [0, -24, 0] }}
        transition={{ duration: 14, repeat: Infinity, ease: 'easeInOut' }}
        aria-hidden
      />
      <motion.div
        className="absolute bottom-[12%] right-[5%] w-[420px] h-[420px] rounded-full bg-indigo-500/22 blur-[120px]"
        animate={{ scale: [1, 1.1, 1], opacity: [0.5, 0.75, 0.5] }}
        transition={{ duration: 11, repeat: Infinity, ease: 'easeInOut' }}
        aria-hidden
      />
      <motion.div
        initial={{ opacity: 0, y: 28 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
        className="relative z-10 w-full max-w-md"
      >
        {children}
      </motion.div>
    </div>
  )
}
