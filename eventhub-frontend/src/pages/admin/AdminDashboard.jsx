import React, { useState, useEffect, useCallback } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useEvents } from '../../contexts/EventContext'
import {
  Calendar,
  Users,
  Ticket,
  DollarSign,
  TrendingUp,
  Eye,
  Edit3,
  Trash2,
  Plus,
  Search,
  AlertCircle,
} from 'lucide-react'

const AdminDashboard = () => {
  const navigate = useNavigate()
  const { events, loading, fetchEvents, deleteEvent } = useEvents()
  const [stats, setStats] = useState({
    totalEvents: 0,
    totalAttendees: 0,
    ticketsSold: 0,
    totalRevenue: 0,
  })
  const [recentEvents, setRecentEvents] = useState([])
  const [searchTerm, setSearchTerm] = useState('')
  const [deleteConfirm, setDeleteConfirm] = useState(null)
  const [deleteLoading, setDeleteLoading] = useState(false)
  const [initialLoad, setInitialLoad] = useState(true)

  // Load events only once on component mount
  useEffect(() => {
    const loadEvents = async () => {
      if (initialLoad) {
        await fetchEvents()
        setInitialLoad(false)
      }
    }

    loadEvents()
  }, []) // Empty dependency array - runs only once

  // Update stats and recent events when events change
  useEffect(() => {
    if (events && events.length > 0) {
      // Calculate stats from actual events data
      const totalEvents = events.length
      const totalAttendees = events.reduce((sum, event) => sum + (event.attendees?.length || 0), 0)
      const ticketsSold = events.reduce((sum, event) => sum + (event.tickets_sold || 0), 0)
      const totalRevenue = events.reduce((sum, event) => sum + (event.revenue || 0), 0)

      setStats({
        totalEvents,
        totalAttendees,
        ticketsSold,
        totalRevenue,
      })

      // Get recent events (last 5)
      const sortedEvents = [...events]
        .sort(
          (a, b) => new Date(b.created_at || b.start_time) - new Date(a.created_at || a.start_time),
        )
        .slice(0, 5)
        .map((event) => ({
          id: event.id,
          title: event.title,
          date: event.date || event.start_time,
          attendees: `${event.attendees?.length || 0}/${event.capacity || '∞'}`,
          status: getEventStatus(event),
          revenue: calculateEventRevenue(event),
        }))

      setRecentEvents(sortedEvents)
    } else {
      // Reset if no events
      setStats({
        totalEvents: 0,
        totalAttendees: 0,
        ticketsSold: 0,
        totalRevenue: 0,
      })
      setRecentEvents([])
    }
  }, [events]) // Only run when events change

  const getEventStatus = (event) => {
    const now = new Date()
    const eventDate = new Date(event.start_time)

    if (eventDate < now) return 'completed'
    if (event.capacity && event.attendees?.length >= event.capacity) return 'sold_out'
    return 'active'
  }

  const calculateEventRevenue = (event) => {
    return (event.attendees?.length || 0) * (event.price || 0)
  }

  const handleDelete = async (eventId) => {
    setDeleteLoading(true)
    try {
      const result = await deleteEvent(eventId)
      if (result.success) {
        setDeleteConfirm(null)
        // Events will be updated automatically via context
      }
    } catch (error) {
      console.error('Error deleting event:', error)
    } finally {
      setDeleteLoading(false)
    }
  }

  const getStatusColor = (status) => {
    const colors = {
      active: 'text-green-600 bg-green-50',
      completed: 'text-blue-600 bg-blue-50',
      sold_out: 'text-red-600 bg-red-50',
      draft: 'text-yellow-600 bg-yellow-50',
      cancelled: 'text-gray-600 bg-gray-50',
    }
    return colors[status] || 'text-gray-600 bg-gray-50'
  }

  const getStatusText = (status) => {
    const texts = {
      active: 'Active',
      completed: 'Completed',
      sold_out: 'Sold Out',
      draft: 'Draft',
      cancelled: 'Cancelled',
    }
    return texts[status] || status
  }

  const filteredEvents = recentEvents.filter((event) =>
    event.title.toLowerCase().includes(searchTerm.toLowerCase()),
  )

  // Show loading only on initial load, not during subsequent updates
  if (loading && initialLoad) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-primary"></div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="container mx-auto px-4">
        {/* Header */}
        <div className="flex justify-between items-center mb-8 animate-fade-in-up">
          <div>
            <h1 className="text-3xl font-bold text-secondary">Admin Dashboard</h1>
            <p className="text-gray-600">Manage your events and platform analytics</p>
          </div>
          <Link to="/admin/events/create" className="btn btn-primary flex items-center space-x-2">
            <Plus className="h-4 w-4" />
            <span>Create Event</span>
          </Link>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <div className="card p-6 animate-fade-in-up">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Total Events</p>
                <p className="text-2xl font-bold text-secondary">{stats.totalEvents}</p>
                <p className="text-sm text-green-600 flex items-center">
                  <TrendingUp className="h-4 w-4 mr-1" />
                  {stats.totalEvents > 0 ? 'Active' : 'No events yet'}
                </p>
              </div>
              <div className="p-3 bg-blue-50 rounded-lg">
                <Calendar className="h-6 w-6 text-primary" />
              </div>
            </div>
          </div>

          <div className="card p-6 animate-fade-in-up" style={{ animationDelay: '100ms' }}>
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Total Attendees</p>
                <p className="text-2xl font-bold text-secondary">
                  {stats.totalAttendees.toLocaleString()}
                </p>
                <p className="text-sm text-green-600 flex items-center">
                  <TrendingUp className="h-4 w-4 mr-1" />
                  {stats.totalAttendees > 0 ? 'Registered' : 'No attendees yet'}
                </p>
              </div>
              <div className="p-3 bg-green-50 rounded-lg">
                <Users className="h-6 w-6 text-success" />
              </div>
            </div>
          </div>

          <div className="card p-6 animate-fade-in-up" style={{ animationDelay: '200ms' }}>
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Tickets Sold</p>
                <p className="text-2xl font-bold text-secondary">
                  {stats.ticketsSold.toLocaleString()}
                </p>
                <p className="text-sm text-green-600 flex items-center">
                  <TrendingUp className="h-4 w-4 mr-1" />
                  {stats.ticketsSold > 0 ? 'Sold' : 'No tickets sold yet'}
                </p>
              </div>
              <div className="p-3 bg-purple-50 rounded-lg">
                <Ticket className="h-6 w-6 text-accent" />
              </div>
            </div>
          </div>

          <div className="card p-6 animate-fade-in-up" style={{ animationDelay: '300ms' }}>
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Total Revenue</p>
                <p className="text-2xl font-bold text-secondary">
                  ${stats.totalRevenue.toLocaleString()}
                </p>
                <p className="text-sm text-green-600 flex items-center">
                  <TrendingUp className="h-4 w-4 mr-1" />
                  {stats.totalRevenue > 0 ? 'Revenue' : 'No revenue yet'}
                </p>
              </div>
              <div className="p-3 bg-red-50 rounded-lg">
                <DollarSign className="h-6 w-6 text-warning" />
              </div>
            </div>
          </div>
        </div>

        {/* Search Bar */}
        <div className="card p-6 mb-6">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-5 w-5 text-gray-400" />
            <input
              type="text"
              placeholder="Search recent events..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="form-control pl-10"
            />
          </div>
        </div>

        {/* Recent Events Table */}
        <div className="card p-6 animate-fade-in-up">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-xl font-semibold text-secondary">Recent Events</h2>
            <Link
              to="/admin/events"
              className="text-primary hover:text-secondary text-sm font-medium"
            >
              View All Events
            </Link>
          </div>

          {filteredEvents.length === 0 ? (
            <div className="text-center py-8">
              <AlertCircle className="h-12 w-12 text-gray-400 mx-auto mb-4" />
              <h3 className="text-lg font-semibold text-gray-600 mb-2">
                {recentEvents.length === 0 ? 'No events created yet' : 'No matching events found'}
              </h3>
              <p className="text-gray-500 mb-4">
                {recentEvents.length === 0
                  ? 'Create your first event to get started'
                  : 'Try adjusting your search terms'}
              </p>
              {recentEvents.length === 0 && (
                <Link to="/admin/events/create" className="btn btn-primary">
                  Create Your First Event
                </Link>
              )}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-gray-200">
                    <th className="text-left py-3 px-4 font-semibold text-gray-700">Event Name</th>
                    <th className="text-left py-3 px-4 font-semibold text-gray-700">Date</th>
                    <th className="text-left py-3 px-4 font-semibold text-gray-700">Attendees</th>
                    <th className="text-left py-3 px-4 font-semibold text-gray-700">Revenue</th>
                    <th className="text-left py-3 px-4 font-semibold text-gray-700">Status</th>
                    <th className="text-left py-3 px-4 font-semibold text-gray-700">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredEvents.map((event, index) => (
                    <tr key={event.id} className="border-b border-gray-100 hover:bg-gray-50">
                      <td className="py-3 px-4">
                        <div className="font-medium text-gray-900">{event.title}</div>
                      </td>
                      <td className="py-3 px-4 text-gray-600">
                        {new Date(event.date).toLocaleDateString()}
                      </td>
                      <td className="py-3 px-4">
                        <span className="font-medium text-gray-900">{event.attendees}</span>
                      </td>
                      <td className="py-3 px-4">
                        <span className="font-bold text-primary">
                          ${event.revenue.toLocaleString()}
                        </span>
                      </td>
                      <td className="py-3 px-4">
                        <span
                          className={`px-2 py-1 rounded-full text-xs font-medium ${getStatusColor(
                            event.status,
                          )}`}
                        >
                          {getStatusText(event.status)}
                        </span>
                      </td>
                      <td className="py-3 px-4">
                        <div className="flex items-center space-x-2">
                          <Link
                            to={`/events/${event.id}`}
                            className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
                            title="View Event"
                          >
                            <Eye className="h-4 w-4 text-gray-600" />
                          </Link>
                          <Link
                            to={`/admin/events/edit/${event.id}`}
                            className="p-2 hover:bg-blue-50 rounded-lg transition-colors"
                            title="Edit Event"
                          >
                            <Edit3 className="h-4 w-4 text-blue-600" />
                          </Link>
                          <button
                            onClick={() => setDeleteConfirm(event.id)}
                            className="p-2 hover:bg-red-50 rounded-lg transition-colors"
                            title="Delete Event"
                            disabled={deleteLoading}
                          >
                            <Trash2 className="h-4 w-4 text-red-600" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Quick Actions */}
        <div className="grid md:grid-cols-3 gap-6 mt-8">
          <Link
            to="/admin/events"
            className="card p-6 hover:shadow-lg transition-shadow cursor-pointer group"
          >
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-semibold text-gray-900 group-hover:text-primary">All Events</h3>
                <p className="text-sm text-gray-600">Manage all your events</p>
              </div>
              <Calendar className="h-8 w-8 text-primary group-hover:scale-110 transition-transform" />
            </div>
          </Link>

          <Link
            to="/admin/events/create"
            className="card p-6 hover:shadow-lg transition-shadow cursor-pointer group"
          >
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-semibold text-gray-900 group-hover:text-primary">Create New</h3>
                <p className="text-sm text-gray-600">Start a new event</p>
              </div>
              <Plus className="h-8 w-8 text-primary group-hover:scale-110 transition-transform" />
            </div>
          </Link>

          <div className="card p-6 bg-gradient-to-r from-primary to-secondary text-white">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-semibold">Need Help?</h3>
                <p className="text-sm opacity-90">Check our documentation</p>
              </div>
              <TrendingUp className="h-8 w-8 opacity-90" />
            </div>
          </div>
        </div>

        {/* Delete Confirmation Modal */}
        {deleteConfirm && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
            <div className="bg-white rounded-lg max-w-md w-full p-6">
              <h3 className="text-lg font-semibold text-secondary mb-2">Delete Event</h3>
              <p className="text-gray-600 mb-4">
                Are you sure you want to delete this event? This action cannot be undone.
              </p>
              <div className="flex space-x-3">
                <button
                  onClick={() => setDeleteConfirm(null)}
                  className="btn btn-outline border-gray-300 text-gray-700 flex-1"
                  disabled={deleteLoading}
                >
                  Cancel
                </button>
                <button
                  onClick={() => handleDelete(deleteConfirm)}
                  className="btn btn-red flex-1"
                  disabled={deleteLoading}
                >
                  {deleteLoading ? 'Deleting...' : 'Delete Event'}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

export default AdminDashboard
