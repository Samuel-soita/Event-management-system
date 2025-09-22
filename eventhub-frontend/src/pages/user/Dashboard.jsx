import React, { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../../contexts/AuthContext'
import { Calendar, Ticket, Users, Star, Settings, Bell, TrendingUp, Eye, Edit3 } from 'lucide-react'

const Dashboard = () => {
  const { user } = useAuth()
  const [stats, setStats] = useState({
    upcomingEvents: 0,
    pastEvents: 0,
    tickets: 0,
    notifications: 0,
  })
  const [recentEvents, setRecentEvents] = useState([])
  const [loading, setLoading] = useState(true)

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
          <div className="card p-6 animate-fade-in-up">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Upcoming Events</p>
                <p className="text-2xl font-bold text-secondary">{stats.upcomingEvents}</p>
              </div>
              <div className="p-3 bg-blue-50 rounded-lg">
                <Calendar className="h-6 w-6 text-primary" />
              </div>
            </div>
          </div>

          <div className="card p-6 animate-fade-in-up" style={{ animationDelay: '100ms' }}>
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Past Events</p>
                <p className="text-2xl font-bold text-secondary">{stats.pastEvents}</p>
              </div>
              <div className="p-3 bg-green-50 rounded-lg">
                <TrendingUp className="h-6 w-6 text-success" />
              </div>
            </div>
          </div>

          <div className="card p-6 animate-fade-in-up" style={{ animationDelay: '200ms' }}>
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">My Tickets</p>
                <p className="text-2xl font-bold text-secondary">{stats.tickets}</p>
              </div>
              <div className="p-3 bg-purple-50 rounded-lg">
                <Ticket className="h-6 w-6 text-accent" />
              </div>
            </div>
          </div>

          <div className="card p-6 animate-fade-in-up" style={{ animationDelay: '300ms' }}>
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Notifications</p>
                <p className="text-2xl font-bold text-secondary">{stats.notifications}</p>
              </div>
              <div className="p-3 bg-red-50 rounded-lg">
                <Bell className="h-6 w-6 text-warning" />
              </div>
            </div>
          </div>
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
          </div>

          {/* Quick Actions */}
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

            {/* Profile Summary */}
            <div className="card p-6 animate-fade-in-up" style={{ animationDelay: '200ms' }}>
              <div className="flex items-center space-x-4 mb-4">
                <div className="w-16 h-16 bg-gradient-to-r from-primary to-secondary rounded-full flex items-center justify-center text-white font-semibold text-xl">
                  {user?.username?.charAt(0).toUpperCase() || 'U'}
                </div>
                <div>
                  <h3 className="font-semibold text-gray-900">{user?.username}</h3>
                  <p className="text-sm text-gray-600">{user?.email}</p>
                </div>
              </div>

              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-gray-600">Member since:</span>
                  <span className="font-medium">Jan 2024</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Events attended:</span>
                  <span className="font-medium">12</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Average rating:</span>
                  <span className="font-medium flex items-center">
                    <Star className="h-4 w-4 text-yellow-400 fill-current mr-1" />
                    4.8
                  </span>
                </div>
              </div>

              <button className="w-full mt-4 btn btn-outline border-gray-300 text-gray-700 flex items-center justify-center space-x-2">
                <Edit3 className="h-4 w-4" />
                <span>Edit Profile</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

export default Dashboard
