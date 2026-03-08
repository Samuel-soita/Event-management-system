/* eslint-disable react-refresh/only-export-components */
import React, { createContext, useState, useContext, useEffect } from 'react'
import { authAPI } from '../services/api'

const AuthContext = createContext()

export const useAuth = () => {
  const context = useContext(AuthContext)
  if (!context) throw new Error('useAuth must be used within an AuthProvider')
  return context
}

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)

  // Load current user on mount
  useEffect(() => {
    const token = localStorage.getItem('token')
    if (token) {
      authAPI.getCurrentUser()
        .then((data) => {
          if (data?.user) setUser(data.user)
        })
        .catch(() => localStorage.removeItem('token'))
        .finally(() => setLoading(false))
    } else {
      setLoading(false)
    }
  }, [])

  const login = async (email, password) => {
    try {
      const response = await authAPI.login(email, password)
      if (!response?.token) return { success: false, error: 'No token received' }

      localStorage.setItem('token', response.token)

      try {
        const userData = await authAPI.getCurrentUser()
        setUser(userData.user)
        return { success: true }
      } catch {
        setUser({ email, role: response.role })
        return { success: true }
      }
    } catch (error) {
      const msg = error?.response?.error || error?.response?.message || error.message || 'Login failed'
      return { success: false, error: msg }
    }
  }

  const register = async (userData) => {
    try {
      const response = await authAPI.register(userData)
      if (!response?.token) return { success: false, error: 'No token received' }

      localStorage.setItem('token', response.token)
      try {
        const newUserData = await authAPI.getCurrentUser()
        setUser(newUserData.user)
      } catch {
        setUser({ email: userData.email, username: userData.username, role: response.role })
      }
      return { success: true }
    } catch (error) {
      const msg = error?.response?.error || error?.response?.message || error.message || 'Registration failed'
      return { success: false, error: msg }
    }
  }

  const logout = () => {
    localStorage.removeItem('token')
    setUser(null)
  }

  const updateProfile = async (profileData) => {
    try {
      const updatedUser = await authAPI.updateProfile(profileData)
      setUser(updatedUser.user)
      return { success: true }
    } catch (error) {
      return { success: false, error: error.message }
    }
  }

  // Delete account silently, no prompt
  const deleteAccount = async () => {
    try {
      const response = await authAPI.deleteAccount()
      if (response.success) {
        localStorage.removeItem('token')
        setUser(null)
        return { success: true }
      }
      return { success: false, error: response.error || 'Failed to delete account' }
    } catch (error) {
      return { success: false, error: error.message || 'Failed to delete account' }
    }
  }

  return (
    <AuthContext.Provider value={{
      user,
      login,
      register,
      logout,
      updateProfile,
      deleteAccount, // ✅ added
      loading
    }}>
      {children}
    </AuthContext.Provider>
  )
}
