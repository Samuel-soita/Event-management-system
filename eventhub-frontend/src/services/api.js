import axios from 'axios'

const API_BASE_URL = 
      import.meta.env.VITE_API_URL || '/api'
      console.log("API_BASE_URL:", API_BASE_URL)

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
})

// Add token to requests
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token')
    if (token) {
      config.headers.Authorization = `Bearer ${token}`
    }

    // Log the request for debugging
    console.log('API Request:', {
      method: config.method?.toUpperCase(),
      url: config.url,
      baseURL: config.baseURL,
      data: config.data,
      headers: config.headers,
    })

    return config/*  */
  },
  (error) => {
    console.error('Request interceptor error:', error)
    return Promise.reject(error)
  },
)

// Enhanced response interceptor for better error handling
api.interceptors.response.use(
  (response) => {
    console.log('API Response:', {
      status: response.status,
      url: response.config.url,
      data: response.data,
    })
    return response
  },
  (error) => {
    console.error('API Error Details:', {
      message: error.message,
      status: error.response?.status,
      statusText: error.response?.statusText,
      data: error.response?.data,
      url: error.config?.url,
      method: error.config?.method,
    })

    // Create a more informative error
    if (error.response) {
      const serverMessage =
        error.response.data?.message ||
        error.response.data?.error ||
        error.response.statusText ||
        `Server error: ${error.response.status}`

      const enhancedError = new Error(serverMessage)
      enhancedError.status = error.response.status
      enhancedError.response = error.response.data
      return Promise.reject(enhancedError)
    } else if (error.request) {
      const networkError = new Error(
        'Network error - please check your connection and server status',
      )
      networkError.status = 0
      return Promise.reject(networkError)
    } else {
      return Promise.reject(error)
    }
  },
)

export const authAPI = {
  login: async (email, password) => {
    try {
      const response = await api.post('/auth/login', { email, password })

      // ✅ FIX: store token immediately so interceptors and getCurrentUser work
      if (response.data.token) {
        localStorage.setItem('token', response.data.token)
      }

      return response.data
    } catch (error) {
      console.error('Login API error:', error)
      throw error
    }
  },
  deleteAccount: async () => {
    try {
      const response = await api.delete('/auth/delete') // adjust endpoint if different
      return response.data
    } catch (error) {
      console.error('Delete account error:', error)
      throw error
    }
  },

  register: async (userData) => {
    try {
      console.log('Registering user with data:', {
        username: userData.username,
        email: userData.email,
        passwordProvided: !!userData.password,
        passwordLength: userData.password?.length,
      })

      const cleanUserData = {
        username: userData.username?.trim(),
        email: userData.email?.trim().toLowerCase(),
        password: userData.password,
      }

      Object.keys(cleanUserData).forEach((key) => {
        if (!cleanUserData[key]) {
          delete cleanUserData[key]
        }
      })

      const response = await api.post('/auth/register', cleanUserData)

      // ✅ FIX: store token after registration too
      if (response.data.token) {
        localStorage.setItem('token', response.data.token)
      }

      console.log('Registration successful:', response.data)
      return response.data
    } catch (error) {
      console.error('Registration API error:', {
        message: error.message,
        status: error.status,
        response: error.response,
      })
      throw error
    }
  },

  getCurrentUser: async () => {
    try {
      const token = localStorage.getItem('token')
      if (!token) throw new Error('No token found in localStorage')

      // ✅ FIX: explicitly attach the Bearer token in headers
      const response = await api.get('/auth/me', {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      })
      return response.data
    } catch (error) {
      console.error('Get current user error:', error)
      throw error
    }
  },

  updateProfile: async (profileData) => {
    try {
      const response = await api.put('/auth/profile', profileData)
      return response.data
    } catch (error) {
      console.error('Update profile error:', error)
      throw error
    }
  },
}

export const feedbackAPI = {
  // Submit feedback
  submitFeedback: async (feedbackData) => {
    const response = await api.post('/feedback/submit', feedbackData)
    return response.data
  },

  // Get all feedback (admin only)
  getFeedback: async () => {
    const response = await api.get('/feedback/')
    return response.data
  },

  // Get user's own feedback
  getMyFeedback: async () => {
    const response = await api.get('/feedback/my')
    return response.data
  },
}

export const eventAPI = {
  getEvents: (filters = {}) => api.get('/events', { params: filters }).then((res) => res.data),

  getEvent: (id) => api.get(`/events/${id}`).then((res) => res.data),

  createEvent: (eventData) => api.post('/events', eventData).then((res) => res.data),

  updateEvent: (id, eventData) => api.put(`/events/${id}`, eventData).then((res) => res.data),

  deleteEvent: (id) => api.delete(`/events/${id}`).then((res) => res.data),

  registerForEvent: (eventId, registrationData) => {
    console.log('Registration API call:', { eventId, registrationData })

    // Transform the data to match what your backend expects
    const payload = {
      user_id: registrationData.user_id,
      ticket_type: registrationData.ticketType || 'general',
      quantity: registrationData.quantity || 1,
      dietary_preferences: registrationData.dietaryPreferences || '',
      notes: registrationData.notes || '',
      phone_number: registrationData.phoneNumber || '',
      // Include payment data if it's a paid event
      ...(registrationData.paymentMethod && {
        payment_method: registrationData.paymentMethod,
        transaction_code: registrationData.transactionCode,
        paid_amount: registrationData.paidAmount,
      }),
    }

    console.log('Transformed payload:', payload)

    return api.post(`/events/${eventId}/register`, payload).then((res) => {
      console.log('Registration response:', res.data)
      return res.data
    })
  },

  cancelRegistration: (eventId) => {
    console.log('Cancel registration for event:', eventId)
    return api.post(`/events/${eventId}/cancel`, {}).then((res) => {
      console.log('Cancel registration response:', res.data)
      return res.data
    })
  },
}
export const ticketAPI = {
  getMyTickets: () => api.get('/tickets/my_tickets').then((res) => res.data),

  bookTicket: (eventId, ticketData) =>
    api.post('/tickets/book', { event_id: eventId, ...ticketData }).then((res) => res.data),

  getTicket: (id) => api.get(`/tickets/${id}`).then((res) => res.data),
}

export const paymentAPI = {
  makePayment: (ticketId, paymentData) =>
    api.post(`/payments/pay/${ticketId}`, paymentData).then((res) => res.data),

  getPaymentHistory: () => api.get('/payments/history').then((res) => res.data),
}

export default api
