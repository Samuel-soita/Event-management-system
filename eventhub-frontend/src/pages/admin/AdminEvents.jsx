import React, { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { useEvents } from '../../contexts/EventContext'
import {
  Calendar,
  Users,
  MapPin,
  Eye,
  Edit3,
  Trash2,
  Plus,
  Search,
  Filter,
  Tag,
} from 'lucide-react'

const AdminEvents = () => {
  const { events, loading, fetchEvents, deleteEvent } = useEvents()
  const [searchTerm, setSearchTerm] = useState('')
  const [filteredEvents, setFilteredEvents] = useState([])
  const [deleteConfirm, setDeleteConfirm] = useState(null)

  useEffect(() => {
    fetchEvents()
  }, [])

  useEffect(() => {
    if (events) {
      const filtered = events.filter(
        (event) =>
          event.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
          event.description.toLowerCase().includes(searchTerm.toLowerCase()) ||
          event.category.toLowerCase().includes(searchTerm.toLowerCase()),
      )
      setFilteredEvents(filtered)
    }
  }, [events, searchTerm])

  const handleDelete = async (eventId) => {
    try {
      const result = await deleteEvent(eventId)
      if (result.success) {
        setDeleteConfirm(null)
        fetchEvents() // Refresh the list
      }
    } catch (error) {
      console.error('Error deleting event:', error)
    }
  }

  const getCategoryColor = (category) => {
    const colors = {
      concert: 'bg-concert',
      conference: 'bg-conference',
      workshop: 'bg-workshop',
      meetup: 'bg-meetup',
      sports: 'bg-sports',
    }
    return colors[category] || 'bg-primary'
  }

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    })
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
        <div className="flex justify-between items-center mb-8">
          <div>
            <h1 className="text-3xl font-bold text-secondary">Manage Events</h1>
            <p className="text-gray-600">Create, edit, and manage your events</p>
          </div>
          <Link to="/admin/events/create" className="btn btn-primary flex items-center space-x-2">
            <Plus className="h-4 w-4" />
            <span>Create New Event</span>
          </Link>
        </div>

        {/* Search and Filters */}
        <div className="card p-6 mb-6">
          <div className="flex flex-col md:flex-row gap-4">
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-5 w-5 text-gray-400" />
              <input
                type="text"
                placeholder="Search events..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="form-control pl-10"
              />
            </div>
            <button className="btn btn-outline border-gray-300 text-gray-700 flex items-center space-x-2">
              <Filter className="h-4 w-4" />
              <span>Filter</span>
            </button>
          </div>
        </div>

        {/* Events Grid */}
        <div className="grid gap-6">
          {filteredEvents.map((event) => (
            <div key={event.id} className="card p-6 hover:shadow-lg transition-shadow">
              <div className="flex flex-col lg:flex-row lg:items-center justify-between">
                <div className="flex-1">
                  <div className="flex items-center space-x-3 mb-3">
                    <span
                      className={`px-3 py-1 rounded-full text-sm font-semibold ${getCategoryColor(
                        event.category,
                      )} text-white`}
                    >
                      {event.category}
                    </span>
                    {event.is_featured && (
                      <span className="px-2 py-1 rounded-full text-sm font-semibold bg-accent text-white">
                        Featured
                      </span>
                    )}
                  </div>

                  <h3 className="text-xl font-semibold text-secondary mb-2">{event.title}</h3>
                  <p className="text-gray-600 mb-4 line-clamp-2">{event.description}</p>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm text-gray-600">
                    <div className="flex items-center">
                      <Calendar className="h-4 w-4 mr-2" />
                      {formatDate(event.date)}
                    </div>
                    <div className="flex items-center">
                      <MapPin className="h-4 w-4 mr-2" />
                      {event.location}
                    </div>
                    <div className="flex items-center">
                      <Users className="h-4 w-4 mr-2" />
                      {event.capacity || 'Unlimited'} capacity
                    </div>
                  </div>
                </div>

                <div className="flex items-center space-x-2 mt-4 lg:mt-0 lg:ml-6">
                  <Link
                    to={`/events/${event.id}`}
                    className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
                    title="View Event"
                  >
                    <Eye className="h-5 w-5 text-gray-600" />
                  </Link>
                  <Link
                    to={`/admin/events/edit/${event.id}`}
                    className="p-2 hover:bg-blue-50 rounded-lg transition-colors"
                    title="Edit Event"
                  >
                    <Edit3 className="h-5 w-5 text-blue-600" />
                  </Link>
                  <button
                    onClick={() => setDeleteConfirm(event.id)}
                    className="p-2 hover:bg-red-50 rounded-lg transition-colors"
                    title="Delete Event"
                  >
                    <Trash2 className="h-5 w-5 text-red-600" />
                  </button>
                </div>
              </div>

              {/* Delete Confirmation Modal */}
              {deleteConfirm === event.id && (
                <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
                  <div className="bg-white rounded-lg max-w-md w-full p-6">
                    <h3 className="text-lg font-semibold text-secondary mb-2">Delete Event</h3>
                    <p className="text-gray-600 mb-4">
                      Are you sure you want to delete "{event.title}"? This action cannot be undone.
                    </p>
                    <div className="flex space-x-3">
                      <button
                        onClick={() => setDeleteConfirm(null)}
                        className="btn btn-outline border-gray-300 text-gray-700 flex-1"
                      >
                        Cancel
                      </button>
                      <button onClick={() => handleDelete(event.id)} className="btn btn-red flex-1">
                        Delete Event
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>

        {filteredEvents.length === 0 && (
          <div className="text-center py-12">
            <div className="w-24 h-24 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <Calendar className="h-8 w-8 text-gray-400" />
            </div>
            <h3 className="text-xl font-semibold text-gray-600 mb-2">No events found</h3>
            <p className="text-gray-500 mb-4">Create your first event to get started</p>
            <Link to="/admin/events/create" className="btn btn-primary">
              Create Event
            </Link>
          </div>
        )}
      </div>
    </div>
  )
}

export default AdminEvents
