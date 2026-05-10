export default function Spinner({ className = '' }) {
  return (
    <div
      className={`animate-spin rounded-full h-11 w-11 border-[3px] border-violet-500/35 border-t-amber-300 ${className}`}
      aria-label="Loading"
      role="status"
    />
  )
}
