import React, { createContext, useState, useContext, useEffect } from 'react'
import { authAPI } from '../services/api'

const AuthContext = createContext()

export const useAuth = () => {
  const context = useContext(AuthContext)
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider')
  }
  return context
}

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    console.log('AuthContext: Initializing...')
    const token = localStorage.getItem('token')
    console.log('AuthContext: Found token:', !!token)

    if (token) {
      authAPI
        .getCurrentUser()
        .then((userData) => {
          console.log('AuthContext: Got user data:', userData)
          setUser(userData)
        })
        .catch((error) => {
          console.error('AuthContext: Failed to get current user:', error)
          localStorage.removeItem('token')
        })
        .finally(() => setLoading(false))
    } else {
      setLoading(false)
    }
  }, [])

  const login = async (email, password) => {
    console.log('AuthContext login: Starting login for email:', email)

    try {
      console.log('AuthContext login: Calling authAPI.login...')
      const response = await authAPI.login(email, password)

      console.log('AuthContext login: Full API response:', response)

      if (!response.token) {
        console.error('AuthContext login: No token in response')
        return { success: false, error: 'No authentication token received' }
      }

      console.log('AuthContext login: Found token, storing...')
      localStorage.setItem('token', response.token)

      // Your backend returns { token, role } but no user object
      // So we'll fetch the user data after storing the token
      try {
        console.log('AuthContext login: Fetching current user data...')
        const userData = await authAPI.getCurrentUser()
        console.log('AuthContext login: Fetched user data:', userData)
        setUser(userData)
        return { success: true }
      } catch (fetchError) {
        console.error('AuthContext login: Failed to fetch user data:', fetchError)

        // If we can't fetch user data, create a minimal user object
        // You can expand this with the role from the login response
        setUser({
          email: email,
          role: response.role,
        })
        return { success: true }
      }
    } catch (error) {
      console.error('AuthContext login: Login error:', {
        message: error.message,
        status: error.status,
        response: error.response,
      })

      let errorMessage = error.message

      if (error.response) {
        try {
          const errorData =
            typeof error.response === 'string' ? JSON.parse(error.response) : error.response

          errorMessage = errorData.message || errorData.error || error.message
        } catch (parseError) {
          console.error('AuthContext login: Failed to parse error response:', parseError)
        }
      }

      return { success: false, error: errorMessage }
    }
  }

  const register = async (userData) => {
    console.log('AuthContext register: Starting registration...')

    try {
      console.log('AuthContext register: Calling authAPI.register...')
      const response = await authAPI.register(userData)

      console.log('AuthContext register: API response:', response)

      if (!response.token) {
        console.error('AuthContext register: Missing token in response')
        return { success: false, error: 'Invalid response from server' }
      }

      localStorage.setItem('token', response.token)

      // Try to fetch user data after registration
      try {
        const newUserData = await authAPI.getCurrentUser()
        setUser(newUserData)
      } catch (fetchError) {
        // If can't fetch, create minimal user object
        setUser({
          email: userData.email,
          username: userData.username,
          role: response.role,
        })
      }

      console.log('AuthContext register: Registration successful')
      return { success: true }
    } catch (error) {
      console.error('AuthContext register: Registration error:', {
        message: error.message,
        status: error.status,
        response: error.response,
      })

      let errorMessage = error.message

      if (error.response) {
        try {
          const errorData =
            typeof error.response === 'string' ? JSON.parse(error.response) : error.response

          errorMessage = errorData.message || errorData.error || error.message
        } catch (parseError) {
          console.error('Failed to parse error response:', parseError)
        }
      }

      return { success: false, error: errorMessage }
    }
  }

  const logout = () => {
    console.log('AuthContext logout: Logging out user')
    localStorage.removeItem('token')
    setUser(null)
  }

  const updateProfile = async (profileData) => {
    try {
      const updatedUser = await authAPI.updateProfile(profileData)
      setUser(updatedUser)
      return { success: true }
    } catch (error) {
      console.error('Update profile error:', error)
      return { success: false, error: error.message }
    }
  }

  console.log('AuthContext: Current state:', { user: !!user, loading })

  const value = {
    user,
    login,
    register,
    logout,
    updateProfile,
    loading,
  }

  useEffect(() => {
  console.log("AuthContext: Initializing...");
  const token = localStorage.getItem("token");

  if (token) {
    // Try decoding/checking it
    try {
      const payload = JSON.parse(atob(token.split(".")[1])); // decode JWT payload
      if (!payload || !payload.sub) {
        // ✅ Token is malformed → remove it
        localStorage.removeItem("token");
        console.warn("AuthContext: Invalid token found, removed from storage.");
      }
    } catch (err) {
      localStorage.removeItem("token");
      console.warn("AuthContext: Corrupt token removed.");
    }
  }
}, []);


  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
