import React, { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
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
} from 'lucide-react'

const AdminDashboard = () => {
  const [stats, setStats] = useState({
    totalEvents: 0,
    totalAttendees: 0,
    ticketsSold: 0,
    totalRevenue: 0,
  })
  const [recentEvents, setRecentEvents] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    // Simulate data loading
    setTimeout(() => {
      setStats({
        totalEvents: 24,
        totalAttendees: 1248,
        ticketsSold: 2547,
        totalRevenue: 42380,
      })
      setRecentEvents([
        {
          id: 1,
          title: 'Tech Conference 2024',
          date: '2024-11-15',
          attendees: '450/500',
          status: 'active',
          revenue: 44550,
        },
        {
          id: 2,
          title: 'Summer Music Festival',
          date: '2024-07-22',
          attendees: '1200/1500',
          status: 'active',
          revenue: 90000,
        },
        {
          id: 3,
          title: 'Web Design Workshop',
          date: '2024-12-05',
          attendees: '85/100',
          status: 'active',
          revenue: 3825,
        },
      ])
      setLoading(false)
    }, 1000)
  }, [])

  const getStatusColor = (status) => {
    const colors = {
      active: 'text-green-600 bg-green-50',
      draft: 'text-yellow-600 bg-yellow-50',
      cancelled: 'text-red-600 bg-red-50',
      completed: 'text-blue-600 bg-blue-50',
    }
    return colors[status] || 'text-gray-600 bg-gray-50'
  }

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
                  +12% from last month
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
                  +8% from last month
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
                  +15% from last month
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
                  +20% from last month
                </p>
              </div>
              <div className="p-3 bg-red-50 rounded-lg">
                <DollarSign className="h-6 w-6 text-warning" />
              </div>
            </div>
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
                {recentEvents.map((event, index) => (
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
                        {event.status}
                      </span>
                    </td>
                    <td className="py-3 px-4">
                      <div className="flex items-center space-x-2">
                        <button
                          className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
                          title="View"
                        >
                          <Eye className="h-4 w-4 text-gray-600" />
                        </button>
                        <button
                          className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
                          title="Edit"
                        >
                          <Edit3 className="h-4 w-4 text-blue-600" />
                        </button>
                        <button
                          className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
                          title="Delete"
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
        </div>
      </div>
    </div>
  )
}

export default AdminDashboard
