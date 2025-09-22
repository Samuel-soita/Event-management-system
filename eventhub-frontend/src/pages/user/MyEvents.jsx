import React, { useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Calendar,
  MapPin,
  Users,
  Ticket,
  X,
  Search,
  Filter,
  Eye,
  Download,
  Share2,
} from 'lucide-react'

const MyEvents = () => {
  const [activeTab, setActiveTab] = useState('upcoming')
  const [searchTerm, setSearchTerm] = useState('')

  const events = {
    upcoming: [
      {
        id: 1,
        title: 'Tech Innovation Conference',
        date: '2024-07-22',
        location: 'San Francisco, CA',
        type: 'conference',
        status: 'confirmed',
        ticketId: 'TC2023-4892',
        price: 199,
      },
      {
        id: 2,
        title: 'Summer Music Festival',
        date: '2024-06-15',
        location: 'Central Park, NY',
        type: 'concert',
        status: 'confirmed',
        ticketId: 'SMF2023-1567',
        price: 75,
      },
    ],
    past: [
      {
        id: 3,
        title: 'Web Development Workshop',
        date: '2024-03-10',
        location: 'Online',
        type: 'workshop',
        status: 'attended',
        ticketId: 'WDW2023-0873',
        price: 45,
      },
    ],
  }

  const getStatusColor = (status) => {
    const colors = {
      confirmed: 'text-green-600 bg-green-50',
      pending: 'text-yellow-600 bg-yellow-50',
      attended: 'text-blue-600 bg-blue-50',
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

  const filteredEvents = events[activeTab].filter((event) =>
    event.title.toLowerCase().includes(searchTerm.toLowerCase()),
  )

  return (
    <div className="min-h-screen py-8">
      <div className="container mx-auto px-4">
        <div className="mb-8 animate-fade-in-up">
          <h1 className="text-3xl font-bold text-secondary mb-2">My Events</h1>
          <p className="text-gray-600">
            Manage your event registrations and view attendance history
          </p>
        </div>

        {/* Tabs */}
        <div className="flex space-x-1 bg-gray-100 rounded-lg p-1 mb-6 animate-fade-in-up">
          {['upcoming', 'past'].map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`flex-1 py-2 px-4 rounded-md text-sm font-medium transition-colors ${
                activeTab === tab
                  ? 'bg-white text-secondary shadow-sm'
                  : 'text-gray-600 hover:text-gray-900'
              }`}
            >
              {tab === 'upcoming' ? 'Upcoming Events' : 'Past Events'}
            </button>
          ))}
        </div>

        {/* Search Bar */}
        <div className="mb-6 animate-fade-in-up">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-5 w-5 text-gray-400" />
            <input
              type="text"
              placeholder="Search your events..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="form-control pl-10 pr-4"
            />
            {searchTerm && (
              <button
                onClick={() => setSearchTerm('')}
                className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>

        {/* Events List */}
        <div className="space-y-4 animate-fade-in-up">
          {filteredEvents.length === 0 ? (
            <div className="text-center py-12">
              <div className="w-24 h-24 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <Calendar className="h-8 w-8 text-gray-400" />
              </div>
              <h3 className="text-xl font-semibold text-gray-600 mb-2">
                No {activeTab} events found
              </h3>
              <p className="text-gray-500">
                {searchTerm
                  ? 'Try adjusting your search'
                  : `You don't have any ${activeTab} events`}
              </p>
              {!searchTerm && activeTab === 'upcoming' && (
                <Link to="/events" className="btn btn-primary mt-4">
                  Browse Events
                </Link>
              )}
            </div>
          ) : (
            filteredEvents.map((event, index) => (
              <div
                key={event.id}
                className="card p-6 hover:shadow-lg transition-shadow"
                style={{ animationDelay: `${index * 100}ms` }}
              >
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center space-x-3">
                    <div
                      className={`w-12 h-12 ${getTypeColor(
                        event.type,
                      )} rounded-lg flex items-center justify-center text-white`}
                    >
                      <Calendar className="h-6 w-6" />
                    </div>
                    <div>
                      <h3 className="text-lg font-semibold text-gray-900">{event.title}</h3>
                      <div className="flex items-center space-x-4 text-sm text-gray-600 mt-1">
                        <span className="flex items-center">
                          <Calendar className="h-4 w-4 mr-1" />
                          {new Date(event.date).toLocaleDateString()}
                        </span>
                        <span className="flex items-center">
                          <MapPin className="h-4 w-4 mr-1" />
                          {event.location}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="text-right">
                    <span
                      className={`px-2 py-1 rounded-full text-xs font-medium ${getStatusColor(
                        event.status,
                      )}`}
                    >
                      {event.status}
                    </span>
                    <p className="text-2xl font-bold text-primary mt-1">${event.price}</p>
                  </div>
                </div>

                <div className="flex items-center justify-between pt-4 border-t border-gray-100">
                  <div className="flex items-center space-x-2 text-sm text-gray-600">
                    <Ticket className="h-4 w-4" />
                    <span>Ticket: {event.ticketId}</span>
                  </div>

                  <div className="flex items-center space-x-2">
                    <Link
                      to={`/events/${event.id}`}
                      className="btn btn-outline border-gray-300 text-gray-700 text-sm py-2 px-3"
                    >
                      <Eye className="h-4 w-4 mr-1" />
                      View Event
                    </Link>
                    <button className="btn btn-outline border-gray-300 text-gray-700 text-sm py-2 px-3">
                      <Download className="h-4 w-4 mr-1" />
                      Ticket
                    </button>
                    <button className="btn btn-outline border-gray-300 text-gray-700 text-sm py-2 px-3">
                      <Share2 className="h-4 w-4 mr-1" />
                      Share
                    </button>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  )
}

export default MyEvents
