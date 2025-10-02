import React from 'react'
import { Navigate, useLocation } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'

const ProtectedRoute = ({ children, requireAdmin = false }) => {
  const { user, loading } = useAuth()
  const location = useLocation()

  console.log('ProtectedRoute: loading:', loading, 'user:', user, 'path:', location.pathname)

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-primary"></div>
      </div>
    )
  }

  if (!user) {
    console.log('ProtectedRoute: No user, redirecting to login')
    return <Navigate to="/login" state={{ from: location }} replace />
  }

  if (requireAdmin && user.role !== 'admin') {
    console.log('ProtectedRoute: Not admin, redirecting to dashboard')
    return <Navigate to="/dashboard" replace />
  }

  console.log('ProtectedRoute: Access granted')
  return children
}

export default ProtectedRoute
