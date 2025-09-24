import api from './api'

export const notificationAPI = {
  // Get all notifications
  getNotifications: async (params = {}) => {
    try {
      const queryParams = new URLSearchParams()
      queryParams.append('limit', params.limit ?? 20)
      queryParams.append('offset', params.offset ?? 0)
      queryParams.append('unread_only', params.unreadOnly ?? false)

      const token = localStorage.getItem('token')

      const response = await api.get(`/notifications?${queryParams}`, {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
        withCredentials: true,
      })

      return response.data || { notifications: [], total: 0, unread_count: 0 }
    } catch (error) {
      console.error('Error fetching notifications:', {
        message: error.message,
        status: error.status,
        response: error.response,
      })
      throw error
    }
  },

  // Mark a notification as read
  markAsRead: async (notificationId) => {
    try {
      const token = localStorage.getItem('token')
      const response = await api.put(
        `/notifications/${notificationId}/read`,
        {},
        {
          headers: token ? { Authorization: `Bearer ${token}` } : {},
          withCredentials: true,
        }
      )
      return response.data
    } catch (error) {
      console.error('Error marking notification as read:', {
        message: error.message,
        status: error.status,
        response: error.response,
      })
      throw error
    }
  },

  // Mark all notifications as read
  markAllAsRead: async () => {
    try {
      const token = localStorage.getItem('token')
      const response = await api.put(
        '/notifications/read-all',
        {},
        {
          headers: token ? { Authorization: `Bearer ${token}` } : {},
          withCredentials: true,
        }
      )
      return response.data
    } catch (error) {
      console.error('Error marking all notifications as read:', {
        message: error.message,
        status: error.status,
        response: error.response,
      })
      throw error
    }
  },

  // Delete a notification
  deleteNotification: async (notificationId) => {
    try {
      const token = localStorage.getItem('token')
      const response = await api.delete(`/notifications/${notificationId}`, {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
        withCredentials: true,
      })
      return response.data
    } catch (error) {
      console.error('Error deleting notification:', {
        message: error.message,
        status: error.status,
        response: error.response,
      })
      throw error
    }
  },

  // Get unread notifications count
  getUnreadCount: async () => {
    try {
      const token = localStorage.getItem('token')
      const response = await api.get('/notifications?limit=1&unread_only=true', {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
        withCredentials: true,
      })
      return response.data?.unread_count ?? 0
    } catch (error) {
      console.error('Error fetching unread count:', {
        message: error.message,
        status: error.status,
        response: error.response,
      })
      return 0
    }
  },
}
