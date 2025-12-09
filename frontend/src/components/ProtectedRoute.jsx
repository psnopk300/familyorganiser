import { useAuth } from '../contexts/AuthContext'
import { Navigate } from 'react-router-dom'

export default function ProtectedRoute({ children, requireAdmin=false }) {
  const { auth } = useAuth()
  if (!auth.token) return <Navigate to="/login" replace />
  if (requireAdmin && auth.userrole !== 'administrator') return <div className="p-3">Forbidden - admin only</div>
  return children
}
