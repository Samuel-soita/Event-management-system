import React, { createContext, useState, useContext, useEffect } from 'react'

const NotificationContext = createContext()

export const useNotifications = () => {
  const context = useContext(NotificationContext)
  if (!context) {
    throw new Error('useNotifications must be used within a NotificationProvider')
  }
  return context
}

export const NotificationProvider = ({ children }) => {
  const [notifications, setNotifications] = useState([])
  const [unreadCount, setUnreadCount] = useState(0)

  // Load notifications from localStorage when component mounts
  useEffect(() => {
    const savedNotifications = localStorage.getItem('eventhub_notifications')
    if (savedNotifications) {
      try {
        const parsedNotifications = JSON.parse(savedNotifications)
        setNotifications(parsedNotifications)

        // Calculate unread count
        const unread = parsedNotifications.filter((notif) => !notif.is_read).length
        setUnreadCount(unread)
      } catch (error) {
        console.error('Error loading notifications from localStorage:', error)
      }
    }
  }, [])

  // Save to localStorage whenever notifications change
  useEffect(() => {
    localStorage.setItem('eventhub_notifications', JSON.stringify(notifications))
  }, [notifications])

  // Add a new notification
  const addNotification = (notification) => {
    const newNotification = {
      id: Date.now() + Math.random(), // Unique ID
      title: notification.title,
      message: notification.message,
      type: notification.type || 'info',
      is_read: false,
      created_at: new Date().toISOString(),
      time_ago: 'Just now',
    }

    setNotifications((prev) => {
      const newNotifications = [newNotification, ...prev]
      // Keep only last 50 notifications to prevent storage bloat
      return newNotifications.slice(0, 50)
    })
    setUnreadCount((prev) => prev + 1)
  }

  // Mark a notification as read
  const markAsRead = (id) => {
    setNotifications((prev) =>
      prev.map((notif) => (notif.id === id ? { ...notif, is_read: true } : notif)),
    )
    setUnreadCount((prev) => Math.max(0, prev - 1))
  }

  // Mark all notifications as read
  const markAllAsRead = () => {
    setNotifications((prev) => prev.map((notif) => ({ ...notif, is_read: true })))
    setUnreadCount(0)
  }

  // Delete a single notification
  const deleteNotification = (id) => {
    const notificationToDelete = notifications.find((notif) => notif.id === id)
    setNotifications((prev) => prev.filter((notif) => notif.id !== id))

    // Update unread count if the deleted notification was unread
    if (notificationToDelete && !notificationToDelete.is_read) {
      setUnreadCount((prev) => Math.max(0, prev - 1))
    }
  }

  // Clear all notifications
  const clearAll = () => {
    setNotifications([])
    setUnreadCount(0)
  }

  // Auto-update time ago every minute
  useEffect(() => {
    const interval = setInterval(() => {
      setNotifications((prev) =>
        prev.map((notif) => ({
          ...notif,
          time_ago: getTimeAgo(notif.created_at),
        })),
      )
    }, 60000) // Update every minute

    return () => clearInterval(interval)
  }, [])

  // Helper function to calculate time ago
  const getTimeAgo = (createdAt) => {
    const now = new Date()
    const created = new Date(createdAt)
    const diff = now - created

    if (diff < 60000) return 'Just now'
    if (diff < 3600000) return `${Math.floor(diff / 60000)}m ago`
    if (diff < 86400000) return `${Math.floor(diff / 3600000)}h ago`
    return `${Math.floor(diff / 86400000)}d ago`
  }

  const value = {
    notifications,
    unreadCount,
    addNotification,
    markAsRead,
    markAllAsRead,
    deleteNotification,
    clearAll,
  }

  return <NotificationContext.Provider value={value}>{children}</NotificationContext.Provider>
}
