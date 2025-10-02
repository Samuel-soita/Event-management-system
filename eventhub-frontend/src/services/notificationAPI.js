import api from './api'

export const notificationAPI = {
  // Get all notifications
  getNotifications: async (params = {}) => {
    try {
      const queryParams = new URLSearchParams()
      queryParams.append('limit', params.limit ?? 20)
      queryParams.append('offset', params.offset ?? 0)
      queryParams.append('unread_only', params.unreadOnly ?? false)

      const response = await api.get(`/notifications?${queryParams}`, { withCredentials: true })
      return response.data || { notifications: [], total: 0, unread_count: 0 }
    } catch (error) {
      console.error('Error fetching notifications:', error)
      throw error
    }
  },

  // Mark a notification as read
  markAsRead: async (notificationId) => {
    try {
      const response = await api.put(`/notifications/${notificationId}/read`, {}, { withCredentials: true })
      return response.data
    } catch (error) {
      console.error('Error marking notification as read:', error)
      throw error
    }
  },

  // Mark all notifications as read
  markAllAsRead: async () => {
    try {
      const response = await api.put('/notifications/read-all', {}, { withCredentials: true })
      return response.data
    } catch (error) {
      console.error('Error marking all notifications as read:', error)
      throw error
    }
  },

  // Delete a notification
  deleteNotification: async (notificationId) => {
    try {
      const response = await api.delete(`/notifications/${notificationId}`, { withCredentials: true })
      return response.data
    } catch (error) {
      console.error('Error deleting notification:', error)
      throw error
    }
  },

  // Get unread notifications count
  getUnreadCount: async () => {
    try {
      const response = await api.get('/notifications?limit=1&unread_only=true', { withCredentials: true })
      return response.data?.unread_count ?? 0
    } catch (error) {
      console.error('Error fetching unread count:', error)
      return 0
    }
  },
}
