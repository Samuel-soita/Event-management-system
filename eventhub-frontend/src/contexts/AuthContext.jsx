// contexts/AuthContext.js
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

  // Load current user on mount
  // In AuthContext.js - update your useEffect
  useEffect(() => {
    const token = localStorage.getItem('token')
    console.log('🔐 AuthContext init - Token exists:', !!token)

    if (token) {
      authAPI
        .getCurrentUser()
        .then((data) => {
          console.log('✅ AuthContext - User data received:', data?.user)
          if (data?.user) setUser(data.user)
        })
        .catch((error) => {
          console.log('❌ AuthContext - getCurrentUser failed:', error)
          localStorage.removeItem('token')
        })
        .finally(() => {
          console.log('✅ AuthContext - Loading set to false')
          setLoading(false)
        })
    } else {
      console.log('🔐 AuthContext - No token, setting loading to false')
      setLoading(false)
    }
  }, [])

const login = async (email, password) => {
  try {
    const response = await authAPI.login(email, password)
    console.log('🔄 Login - Raw API response:', response)
    
    if (!response?.token) return { success: false, error: 'No token received' }

    localStorage.setItem('token', response.token)

    try {
      const userData = await authAPI.getCurrentUser()
      console.log('🔄 Login - getCurrentUser response:', userData)
      
      // DEBUG: Check the exact structure
      console.log('🔍 userData type:', typeof userData)
      console.log('🔍 userData keys:', Object.keys(userData || {}))
      console.log('🔍 userData.user exists:', !!userData?.user)
      console.log('🔍 userData.success exists:', !!userData?.success)
      
      // Handle the response structure properly
      if (userData && userData.success && userData.user) {
        console.log('✅ Login - Setting user from userData.user:', userData.user)
        setUser(userData.user)
        return { success: true }
      } else if (userData && userData.user) {
        console.log('✅ Login - Setting user from userData.user (no success flag):', userData.user)
        setUser(userData.user)
        return { success: true }
      } else if (userData && userData.id) {
        console.log('✅ Login - Setting user directly (userData is the user):', userData)
        setUser(userData)
        return { success: true }
      } else {
        console.log('❌ Unexpected user data structure:', userData)
        throw new Error('Invalid user data structure')
      }
    } catch (error) {
      console.log('❌ Login - getCurrentUser failed, using fallback:', error)
      // If getCurrentUser fails, use the user data from login response
      if (response.user) {
        console.log('✅ Login - Setting user from login response:', response.user)
        setUser(response.user)
        return { success: true }
      } else {
        // Final fallback - create minimal user object
        const fallbackUser = {
          email: email,
          role: response.role || 'user',
          id: Date.now() // temporary ID
        }
        console.log('⚠️ Login - Using fallback user:', fallbackUser)
        setUser(fallbackUser)
        return { success: true }
      }
    }
  } catch (error) {
    console.log('❌ Login - API call failed:', error)
    const msg = error?.response?.error || error?.response?.message || error.message || 'Login failed'
    return { success: false, error: msg }
  }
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
      const msg =
        error?.response?.error || error?.response?.message || error.message || 'Registration failed'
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
    <AuthContext.Provider
      value={{
        user,
        login,
        register,
        logout,
        updateProfile,
        deleteAccount,
        loading,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}
