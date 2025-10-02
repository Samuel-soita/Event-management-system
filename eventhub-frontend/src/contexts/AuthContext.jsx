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
  const isAuthenticated = !!user

  useEffect(() => {
    const token = localStorage.getItem('token')
    if (token) {
      authAPI.getCurrentUser()
        .then((userData) => setUser(userData))
        .catch(() => localStorage.removeItem('token'))
        .finally(() => setLoading(false))
    } else setLoading(false)
  }, [])

  const login = async (email, password) => {
    try {
      const response = await authAPI.login(email, password)
      if (!response?.token) return { success: false, error: 'No token received' }

      localStorage.setItem('token', response.token)

      // Fetch user info immediately
      try {
        const userData = await authAPI.getCurrentUser()
        setUser(userData)
        return { success: true }
      } catch {
        // fallback minimal user info
        setUser({ email, role: response.role })
        return { success: true }
      }
    } catch (error) {
      let msg = error?.response?.error || error?.response?.message || error.message || 'Login failed'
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
        setUser(newUserData)
      } catch {
        setUser({ email: userData.email, username: userData.username, role: response.role })
      }
      return { success: true }
    } catch (error) {
      let msg = error?.response?.error || error?.response?.message || error.message || 'Registration failed'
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
      setUser(updatedUser)
      return { success: true }
    } catch (error) {
      return { success: false, error: error.message }
    }
  }

  return (
    <AuthContext.Provider
      value={{ user, login, register, logout, updateProfile, loading, isAuthenticated }}
    >
      {children}
    </AuthContext.Provider>
  )
}
