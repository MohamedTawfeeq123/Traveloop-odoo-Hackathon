import { Navigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import PageShell from './PageShell'
import Spinner from './Spinner'

export default function AdminRoute({ children }) {
  const token = localStorage.getItem('traveloop_token')
  const { user, bootstrapping } = useAuth()

  if (!token) {
    return <Navigate to="/admin/login" replace />
  }
  if (bootstrapping) {
    return (
      <PageShell>
        <div className="min-h-screen flex items-center justify-center pt-20">
          <Spinner />
        </div>
      </PageShell>
    )
  }
  if (!user?.is_admin) {
    return <Navigate to="/" replace />
  }
  return children
}
