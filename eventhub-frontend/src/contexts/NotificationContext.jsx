/* eslint-disable react-refresh/only-export-components */
import React, { createContext, useState, useContext, useEffect } from 'react'
import { notificationAPI } from '../services/notificationAPI'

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
  const [loading, setLoading] = useState(true)

  // Load from API on mount
  useEffect(() => {
    const fetchNotifications = async () => {
      try {
        const data = await notificationAPI.getNotifications({ limit: 50 })
        setNotifications(data.notifications || [])
        setUnreadCount(data.unread_count || 0)

        // Cache in localStorage (optional)
        localStorage.setItem('eventhub_notifications', JSON.stringify(data.notifications || []))
      } catch (error) {
        console.error('Error loading notifications:', error)

        // Fallback to cached notifications
        const saved = localStorage.getItem('eventhub_notifications')
        if (saved) {
          const parsed = JSON.parse(saved)
          setNotifications(parsed)
          const unread = parsed.filter((n) => !n.is_read).length
          setUnreadCount(unread)
        }
      } finally {
        setLoading(false)
      }
    }

    fetchNotifications()
  }, [])

  // Mark a notification as read
  const markAsRead = async (id) => {
    try {
      await notificationAPI.markAsRead(id)
      setNotifications((prev) =>
        prev.map((n) => (n.id === id ? { ...n, is_read: true } : n)),
      )
      setUnreadCount((prev) => Math.max(0, prev - 1))
    } catch (err) {
      console.error('Error marking as read:', err)
    }
  }

  // Mark all notifications as read
  const markAllAsRead = async () => {
    try {
      await notificationAPI.markAllAsRead()
      setNotifications((prev) => prev.map((n) => ({ ...n, is_read: true })))
      setUnreadCount(0)
    } catch (err) {
      console.error('Error marking all as read:', err)
    }
  }

  // Delete a notification
  const deleteNotification = async (id) => {
    try {
      await notificationAPI.deleteNotification(id)
      setNotifications((prev) => prev.filter((n) => n.id !== id))
      setUnreadCount((prev) => Math.max(0, prev - 1))
    } catch (err) {
      console.error('Error deleting notification:', err)
    }
  }

  // Add new notification (frontend push or real-time event)
  const addNotification = (notification) => {
    const newNotification = {
      id: notification.id || Date.now(),
      title: notification.title,
      message: notification.message,
      type: notification.type || 'info',
      is_read: false,
      created_at: notification.created_at || new Date().toISOString(),
      time_ago: 'Just now',
    }
    setNotifications((prev) => [newNotification, ...prev].slice(0, 50))
    setUnreadCount((prev) => prev + 1)
  }

  const clearAll = () => {
    setNotifications([])
    setUnreadCount(0)
  }

  const value = {
    notifications,
    unreadCount,
    loading,
    addNotification,
    markAsRead,
    markAllAsRead,
    deleteNotification,
    clearAll,
  }

  return <NotificationContext.Provider value={value}>{children}</NotificationContext.Provider>
}
