import React, { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../../contexts/AuthContext'
import { useFeedback } from '../../contexts/FeedbackContext'
import { useNotifications } from '../../contexts/NotificationContext'

import {
  Calendar,
  Ticket,
  Users,
  Star,
  Settings,
  Bell,
  TrendingUp,
  Eye,
  Edit3,
  Save,
  X,
  MessageSquare,
  Send,
  ThumbsUp,
} from 'lucide-react'

const Dashboard = () => {
  const { addNotification } = useNotifications()
  const { user, updateProfile } = useAuth()
  const { submitFeedback, fetchFeedbacks, feedbacks, loading: feedbackLoading } = useFeedback()
  const [stats, setStats] = useState({
    upcomingEvents: 0,
    pastEvents: 0,
    tickets: 0,
    notifications: 0,
  })
  const [recentEvents, setRecentEvents] = useState([])
  const [loading, setLoading] = useState(true)
  const [isEditing, setIsEditing] = useState(false)
  const [profileData, setProfileData] = useState({
    username: '',
    email: '',
  })
  const [isSaving, setIsSaving] = useState(false)
  const [saveMessage, setSaveMessage] = useState('')
  const [feedbackMessage, setFeedbackMessage] = useState('')
  const [submittingFeedback, setSubmittingFeedback] = useState(false)
  const [feedbackSuccess, setFeedbackSuccess] = useState('')
  const [hasFetchedFeedbacks, setHasFetchedFeedbacks] = useState(false)
  const [localFeedbacks, setLocalFeedbacks] = useState([]) // Add local state for feedbacks

  useEffect(() => {
    // Simulate data loading
    setTimeout(() => {
      setStats({
        upcomingEvents: 3,
        pastEvents: 12,
        tickets: 15,
        notifications: 2,
      })
      setRecentEvents([
        {
          id: 1,
          title: 'Tech Innovation Conference',
          date: '2024-07-22',
          status: 'confirmed',
          type: 'conference',
        },
        {
          id: 2,
          title: 'Summer Music Festival',
          date: '2024-06-15',
          status: 'confirmed',
          type: 'concert',
        },
        {
          id: 3,
          title: 'Digital Art Workshop',
          date: '2024-08-05',
          status: 'pending',
          type: 'workshop',
        },
      ])
      setLoading(false)
    }, 1000)
  }, [])

  // Sync feedbacks from context to local state
  useEffect(() => {
    if (feedbacks.length > 0) {
      setLocalFeedbacks(feedbacks)
    }
  }, [feedbacks])

  // Load feedbacks only once when user is admin
  useEffect(() => {
    if (user?.role === 'admin' && !hasFetchedFeedbacks) {
      fetchFeedbacks()
      setHasFetchedFeedbacks(true)
    }
  }, [user, fetchFeedbacks, hasFetchedFeedbacks])

  // Reset feedbacks fetch flag when user changes
  useEffect(() => {
    setHasFetchedFeedbacks(false)
  }, [user])

  // Initialize profile data when user data is available
  useEffect(() => {
    if (user) {
      setProfileData({
        username: user.username || '',
        email: user.email || '',
      })
    }
  }, [user])

    useEffect(() => {
      //  welcome notification on first load
      const hasSeenWelcome = localStorage.getItem('has_seen_welcome')
      if (!hasSeenWelcome) {
        setTimeout(() => {
          addNotification({
            title: 'Welcome to EventHub! 🎉',
            message: 'Get started by exploring events and registering for your favorites.',
            type: 'info',
          })
          localStorage.setItem('has_seen_welcome', 'true')
        }, 1000)
      }
    }, [addNotification])

  const getStatusColor = (status) => {
    const colors = {
      confirmed: 'text-green-600 bg-green-50',
      pending: 'text-yellow-600 bg-yellow-50',
      cancelled: 'text-red-600 bg-red-50',
    }
    return colors[status] || 'text-gray-600 bg-gray-50'
  }

  const getTypeColor = (type) => {
    const colors = {
      conference: 'bg-conference',
      concert: 'bg-concert',
      workshop: 'bg-workshop',
      meetup: 'bg-meetup',
      sports: 'bg-sports',
    }
    return colors[type] || 'bg-primary'
  }

  const handleEditToggle = () => {
    if (isEditing) {
      // Reset form when canceling
      setProfileData({
        username: user.username || '',
        email: user.email || '',
      })
      setSaveMessage('')
    }
    setIsEditing(!isEditing)
  }

  const handleInputChange = (e) => {
    const { name, value } = e.target
    setProfileData((prev) => ({
      ...prev,
      [name]: value,
    }))
  }

  const handleSaveProfile = async () => {
    if (!profileData.username.trim()) {
      setSaveMessage('Please enter a username')
      return
    }

    if (!profileData.email.trim()) {
      setSaveMessage('Please enter an email address')
      return
    }

    setIsSaving(true)
    setSaveMessage('')

    try {
      const result = await updateProfile(profileData)

      if (result.success) {
        setSaveMessage('Profile updated successfully!')
        setIsEditing(false)

        setTimeout(() => {
          setSaveMessage('')
        }, 3000)
      } else {
        setSaveMessage(result.error || 'Failed to update profile')
      }
    } catch (error) {
      setSaveMessage(error.message || 'Failed to update profile. Please try again.')
    } finally {
      setIsSaving(false)
    }
  }

  const handleSubmitFeedback = async (e) => {
    e.preventDefault()
    if (!feedbackMessage.trim()) return

    setSubmittingFeedback(true)
    setFeedbackSuccess('')

    try {
      const result = await submitFeedback({
        message: feedbackMessage.trim(),
        event_id: null,
      })

      if (result.success) {
        setFeedbackMessage('')
        setFeedbackSuccess('Thank you for your feedback! We appreciate your input.')

        // Create a temporary feedback object to show immediately
        const newFeedback = {
          id: Date.now(), // Temporary ID
          message: feedbackMessage.trim(),
          user_id: user?.id || 'current',
          event_id: null,
          created_at: new Date().toISOString(),
          isTemporary: true, // Flag to identify temporary feedback
        }

        // Add to local feedbacks immediately for instant display
        if (user?.role === 'admin') {
          setLocalFeedbacks((prev) => [newFeedback, ...prev])
        }

        // Refresh the actual feedbacks from server
        if (user?.role === 'admin') {
          setHasFetchedFeedbacks(false)
          await fetchFeedbacks()
        }

        setTimeout(() => setFeedbackSuccess(''), 5000)
      } else {
        setFeedbackSuccess('Failed to submit feedback. Please try again.')
      }
    } catch (error) {
      setFeedbackSuccess('An error occurred while submitting feedback.')
    } finally {
      setSubmittingFeedback(false)
    }
  }

  // Sort feedbacks by date (newest first) and filter out temporary ones once real data arrives
  const displayFeedbacks = localFeedbacks
    .filter((fb) => !fb.isTemporary || feedbacks.some((realFb) => realFb.id === fb.id))
    .sort((a, b) => new Date(b.created_at) - new Date(a.created_at))

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-primary"></div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="container mx-auto px-4">
        {/* Welcome Section */}
        <div className="mb-8 animate-fade-in-up">
          <h1 className="text-3xl font-bold text-secondary mb-2">
            Welcome back, {user?.username}!
          </h1>
          <p className="text-gray-600">Here's what's happening with your events</p>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          {/* ... stats grid code remains the same ... */}
        </div>

        <div className="grid lg:grid-cols-3 gap-8">
          {/* Recent Events */}
          <div className="lg:col-span-2">
            <div className="card p-6 animate-fade-in-up">
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-xl font-semibold text-secondary">Recent Events</h2>
                <Link
                  to="/my-events"
                  className="text-primary hover:text-secondary text-sm font-medium"
                >
                  View All
                </Link>
              </div>

              <div className="space-y-4">
                {recentEvents.map((event, index) => (
                  <div
                    key={event.id}
                    className="flex items-center justify-between p-4 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors"
                    style={{ animationDelay: `${index * 100}ms` }}
                  >
                    <div className="flex items-center space-x-4">
                      <div
                        className={`w-12 h-12 ${getTypeColor(
                          event.type,
                        )} rounded-lg flex items-center justify-center text-white`}
                      >
                        <Calendar className="h-6 w-6" />
                      </div>
                      <div>
                        <h3 className="font-semibold text-gray-900">{event.title}</h3>
                        <p className="text-sm text-gray-600">
                          {new Date(event.date).toLocaleDateString()}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center space-x-3">
                      <span
                        className={`px-2 py-1 rounded-full text-xs font-medium ${getStatusColor(
                          event.status,
                        )}`}
                      >
                        {event.status}
                      </span>
                      <Link
                        to={`/events/${event.id}`}
                        className="p-2 hover:bg-white rounded-lg transition-colors"
                        title="View Event"
                      >
                        <Eye className="h-4 w-4 text-gray-600" />
                      </Link>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Feedback Section for Regular Users */}
            {user?.role !== 'admin' && (
              <div className="card p-6 mt-6">
                <h3 className="font-semibold text-gray-900 mb-4 flex items-center">
                  <MessageSquare className="h-5 w-5 mr-2 text-primary" />
                  Share Your Feedback
                </h3>

                {feedbackSuccess && (
                  <div
                    className={`mb-4 p-3 rounded-lg text-sm ${
                      feedbackSuccess.includes('Thank you')
                        ? 'bg-green-50 text-green-700 border border-green-200'
                        : 'bg-red-50 text-red-700 border border-red-200'
                    }`}
                  >
                    {feedbackSuccess}
                  </div>
                )}

                <form onSubmit={handleSubmitFeedback} className="space-y-3">
                  <textarea
                    value={feedbackMessage}
                    onChange={(e) => setFeedbackMessage(e.target.value)}
                    placeholder="Share your thoughts, suggestions, or report issues..."
                    rows={3}
                    className="w-full p-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary resize-none"
                    maxLength={500}
                  />
                  <div className="flex justify-between items-center">
                    <span className="text-sm text-gray-500">
                      {feedbackMessage.length}/500 characters
                    </span>
                    <button
                      type="submit"
                      disabled={!feedbackMessage.trim() || submittingFeedback}
                      className="btn btn-primary flex items-center space-x-2 px-4 py-2"
                    >
                      {submittingFeedback ? (
                        <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                      ) : (
                        <Send className="h-4 w-4" />
                      )}
                      <span>{submittingFeedback ? 'Sending...' : 'Send Feedback'}</span>
                    </button>
                  </div>
                </form>
              </div>
            )}

            {/* Feedback Overview for Admin */}
            {user?.role === 'admin' && (
              <div className="card p-6 mt-6">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="font-semibold text-gray-900 flex items-center">
                    <MessageSquare className="h-5 w-5 mr-2 text-primary" />
                    Recent Feedback
                  </h3>
                  <span className="bg-primary text-white text-sm px-2 py-1 rounded-full">
                    {displayFeedbacks.length} total
                  </span>
                </div>

                {feedbackLoading ? (
                  <div className="flex justify-center py-4">
                    <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-primary"></div>
                  </div>
                ) : displayFeedbacks.length > 0 ? (
                  <div className="space-y-4 max-h-96 overflow-y-auto">
                    {displayFeedbacks.slice(0, 5).map((feedback) => (
                      <div
                        key={feedback.id}
                        className={`border-l-4 border-primary pl-4 py-2 ${
                          feedback.isTemporary ? 'opacity-70 bg-blue-50' : ''
                        }`}
                      >
                        <p className="text-gray-700">{feedback.message}</p>
                        <div className="flex justify-between items-center mt-2">
                          <span className="text-sm text-gray-500">
                            User #{feedback.user_name}
                            {feedback.event_id && ` • Event #${feedback.event_id}`}
                            {feedback.isTemporary && ' • Sending...'}
                          </span>
                          <span className="text-xs text-gray-400">
                            {new Date(feedback.created_at).toLocaleDateString()}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-6 text-gray-500">
                    <MessageSquare className="h-12 w-12 mx-auto mb-2 opacity-50" />
                    <p>No feedback submitted yet</p>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Quick Actions & Profile Section */}
          <div className="space-y-6">
            <div className="card p-6 animate-fade-in-up">
              <h3 className="font-semibold text-gray-900 mb-4">Quick Actions</h3>
              <div className="space-y-3">
                <Link
                  to="/events"
                  className="flex items-center space-x-3 p-3 bg-blue-50 rounded-lg hover:bg-blue-100 transition-colors"
                >
                  <Calendar className="h-5 w-5 text-primary" />
                  <span className="font-medium">Browse Events</span>
                </Link>
                <Link
                  to="/tickets"
                  className="flex items-center space-x-3 p-3 bg-purple-50 rounded-lg hover:bg-purple-100 transition-colors"
                >
                  <Ticket className="h-5 w-5 text-accent" />
                  <span className="font-medium">My Tickets</span>
                </Link>
                <Link
                  to="/settings"
                  className="flex items-center space-x-3 p-3 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors"
                >
                  <Settings className="h-5 w-5 text-gray-600" />
                  <span className="font-medium">Settings</span>
                </Link>
              </div>
            </div>

            {/* Profile Summary with Edit Functionality */}
            <div className="card p-6 animate-fade-in-up" style={{ animationDelay: '200ms' }}>
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-semibold text-gray-900">Profile Information</h3>
                <div className="flex space-x-2">
                  {isEditing ? (
                    <>
                      <button
                        onClick={handleSaveProfile}
                        disabled={isSaving}
                        className="p-2 text-green-600 hover:bg-green-50 rounded-lg transition-colors disabled:opacity-50"
                        title="Save Changes"
                      >
                        <Save className="h-4 w-4" />
                      </button>
                      <button
                        onClick={handleEditToggle}
                        disabled={isSaving}
                        className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition-colors disabled:opacity-50"
                        title="Cancel"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </>
                  ) : (
                    <button
                      onClick={handleEditToggle}
                      className="p-2 text-gray-600 hover:bg-gray-100 rounded-lg transition-colors"
                      title="Edit Profile"
                    >
                      <Edit3 className="h-4 w-4" />
                    </button>
                  )}
                </div>
              </div>

              {/* Save Message */}
              {saveMessage && (
                <div
                  className={`mb-4 p-3 rounded-lg text-sm ${
                    saveMessage.includes('success')
                      ? 'bg-green-50 text-green-700 border border-green-200'
                      : 'bg-red-50 text-red-700 border border-red-200'
                  }`}
                >
                  {saveMessage}
                </div>
              )}

              <div className="flex items-center space-x-4 mb-4">
                <div className="w-16 h-16 bg-gradient-to-r from-primary to-secondary rounded-full flex items-center justify-center text-white font-semibold text-xl">
                  {profileData.username?.charAt(0).toUpperCase() || 'U'}
                </div>
                <div className="flex-1">
                  {isEditing ? (
                    <div className="space-y-3">
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                          Username
                        </label>
                        <input
                          type="text"
                          name="username"
                          value={profileData.username}
                          onChange={handleInputChange}
                          className="w-full p-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-primary text-sm"
                          placeholder="Username"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                          Email
                        </label>
                        <input
                          type="email"
                          name="email"
                          value={profileData.email}
                          onChange={handleInputChange}
                          className="w-full p-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-primary text-sm"
                          placeholder="Email"
                        />
                      </div>
                    </div>
                  ) : (
                    <>
                      <h3 className="font-semibold text-gray-900">{profileData.username}</h3>
                      <p className="text-sm text-gray-600">{profileData.email}</p>
                      <p className="text-xs text-gray-500 capitalize mt-1">Role: {user?.role}</p>
                    </>
                  )}
                </div>
              </div>

              <div className="space-y-3">
                {!isEditing && (
                  <>
                    <div className="flex justify-between">
                      <span className="text-gray-600 text-sm">Member since:</span>
                      <span className="font-medium text-sm">
                        {user?.created_at
                          ? new Date(user.created_at).toLocaleDateString()
                          : 'Jan 2024'}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600 text-sm">Events attended:</span>
                      <span className="font-medium text-sm">12</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600 text-sm">Average rating:</span>
                      <span className="font-medium text-sm flex items-center">
                        <Star className="h-4 w-4 text-yellow-400 fill-current mr-1" />
                        4.8
                      </span>
                    </div>
                  </>
                )}
              </div>

              {!isEditing && (
                <button
                  onClick={handleEditToggle}
                  className="w-full mt-4 btn btn-outline border-gray-300 text-gray-700 flex items-center justify-center space-x-2 py-2 text-sm"
                >
                  <Edit3 className="h-4 w-4" />
                  <span>Edit Profile</span>
                </button>
              )}

              {isEditing && (
                <div className="flex space-x-3 mt-4">
                  <button
                    onClick={handleSaveProfile}
                    disabled={isSaving}
                    className="flex-1 bg-primary text-white py-2 rounded-lg hover:bg-secondary transition-colors disabled:opacity-50 flex items-center justify-center space-x-2"
                  >
                    {isSaving ? (
                      <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                    ) : (
                      <Save className="h-4 w-4" />
                    )}
                    <span>{isSaving ? 'Saving...' : 'Save Changes'}</span>
                  </button>
                  <button
                    onClick={handleEditToggle}
                    disabled={isSaving}
                    className="flex-1 border border-gray-300 text-gray-700 py-2 rounded-lg hover:bg-gray-50 transition-colors disabled:opacity-50"
                  >
                    Cancel
                  </button>
                </div>
              )}
            </div>

            {/* Feedback Stats for Admin */}
            {user?.role === 'admin' && (
              <div className="card p-6">
                <h3 className="font-semibold text-gray-900 mb-4 flex items-center">
                  <ThumbsUp className="h-5 w-5 mr-2 text-green-500" />
                  Feedback Overview
                </h3>
                <div className="space-y-3">
                  <div className="flex justify-between items-center">
                    <span className="text-gray-600">Total Feedback</span>
                    <span className="font-semibold">{displayFeedbacks.length}</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-gray-600">This Month</span>
                    <span className="font-semibold">
                      {
                        displayFeedbacks.filter((fb) => {
                          const feedbackDate = new Date(fb.created_at)
                          const now = new Date()
                          return (
                            feedbackDate.getMonth() === now.getMonth() &&
                            feedbackDate.getFullYear() === now.getFullYear()
                          )
                        }).length
                      }
                    </span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-gray-600">With Events</span>
                    <span className="font-semibold">
                      {displayFeedbacks.filter((fb) => fb.event_id).length}
                    </span>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

export default Dashboard