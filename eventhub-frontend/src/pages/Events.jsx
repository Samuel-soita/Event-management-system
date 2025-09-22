import React, { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { useEvents } from '../contexts/EventContext'
import { Search, Filter, Calendar, MapPin, Users, Tag, Loader, X } from 'lucide-react'

const Events = () => {
  const { filteredEvents, loading, fetchEvents, searchEvents, filterEvents } = useEvents()
  const [searchTerm, setSearchTerm] = useState('')
  const [filters, setFilters] = useState({
    category: 'all',
    date: '',
    priceRange: '',
  })
  const [showFilters, setShowFilters] = useState(false)

  useEffect(() => {
    fetchEvents()
  }, [])

  useEffect(() => {
    const timeoutId = setTimeout(() => {
      searchEvents(searchTerm)
    }, 300)
    return () => clearTimeout(timeoutId)
  }, [searchTerm])

  const handleFilterChange = (newFilters) => {
    const updatedFilters = { ...filters, ...newFilters }
    setFilters(updatedFilters)
    filterEvents(updatedFilters)
  }

  const clearFilters = () => {
    setFilters({
      category: 'all',
      date: '',
      priceRange: '',
    })
    setSearchTerm('')
    fetchEvents()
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

  const categories = [
    { value: 'all', label: 'All Categories' },
    { value: 'concert', label: 'Concerts' },
    { value: 'conference', label: 'Conferences' },
    { value: 'workshop', label: 'Workshops' },
    { value: 'meetup', label: 'Meetups' },
    { value: 'sports', label: 'Sports' },
  ]

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader className="h-8 w-8 animate-spin text-primary" />
      </div>
    )
  }

  return (
    <div className="min-h-screen py-8">
      <div className="container mx-auto px-4">
        <div className="text-center mb-12 animate-fade-in-up">
          <h1 className="text-4xl font-bold text-secondary mb-4">Discover Events</h1>
          <p className="text-xl text-gray-600">Find amazing events that match your interests</p>
        </div>

        {/* Search and Filters */}
        <div className="mb-8 space-y-4 animate-fade-in-up">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-5 w-5 text-gray-400" />
            <input
              type="text"
              placeholder="Search events by name, description, or category..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="form-control pl-10 pr-4"
            />
          </div>

          <div className="flex flex-col sm:flex-row gap-4">
            <button
              onClick={() => setShowFilters(!showFilters)}
              className="btn btn-outline border-gray-300 text-gray-700 flex items-center gap-2"
            >
              <Filter className="h-4 w-4" />
              Filters
            </button>

            {(filters.category !== 'all' || filters.date || filters.priceRange) && (
              <button
                onClick={clearFilters}
                className="btn btn-outline border-red-300 text-red-600 flex items-center gap-2"
              >
                <X className="h-4 w-4" />
                Clear Filters
              </button>
            )}
          </div>

          {showFilters && (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 p-4 bg-white rounded-lg shadow-sm border animate-fade-in-up">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Category</label>
                <select
                  value={filters.category}
                  onChange={(e) => handleFilterChange({ category: e.target.value })}
                  className="form-control"
                >
                  {categories.map((cat) => (
                    <option key={cat.value} value={cat.value}>
                      {cat.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Date</label>
                <input
                  type="date"
                  value={filters.date}
                  onChange={(e) => handleFilterChange({ date: e.target.value })}
                  className="form-control"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Max Price ($)
                </label>
                <input
                  type="number"
                  placeholder="Any price"
                  value={filters.priceRange}
                  onChange={(e) => handleFilterChange({ priceRange: e.target.value })}
                  className="form-control"
                />
              </div>
            </div>
          )}
        </div>

        {/* Events Grid */}
        {filteredEvents.length === 0 ? (
          <div className="text-center py-12 animate-fade-in-up">
            <div className="w-24 h-24 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <Calendar className="h-8 w-8 text-gray-400" />
            </div>
            <h3 className="text-xl font-semibold text-gray-600 mb-2">No events found</h3>
            <p className="text-gray-500">Try adjusting your search or filters</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 animate-fade-in-up">
            {filteredEvents.map((event, index) => (
              <div
                key={event.id}
                className="card overflow-hidden hover:scale-105 transition-transform duration-300"
                style={{ animationDelay: `${index * 100}ms` }}
              >
                <div
                  className={`h-32 ${getCategoryColor(
                    event.category,
                  )} flex items-center justify-center text-white`}
                >
                  <Tag className="h-12 w-12" />
                </div>
                <div className="p-6">
                  <div className="flex items-center justify-between mb-3">
                    <span
                      className={`px-2 py-1 rounded-full text-xs font-semibold ${getCategoryColor(
                        event.category,
                      )} text-white`}
                    >
                      {event.category}
                    </span>
                    <span className="text-2xl font-bold text-primary">${event.price}</span>
                  </div>

                  <h3 className="text-xl font-semibold text-secondary mb-3 line-clamp-2">
                    {event.title}
                  </h3>

                  <p className="text-gray-600 text-sm mb-4 line-clamp-3">{event.description}</p>

                  <div className="space-y-2 text-sm text-gray-600 mb-4">
                    <div className="flex items-center">
                      <Calendar className="h-4 w-4 mr-2" />
                      {new Date(event.date).toLocaleDateString()}
                    </div>
                    <div className="flex items-center">
                      <MapPin className="h-4 w-4 mr-2" />
                      {event.location}
                    </div>
                    <div className="flex items-center">
                      <Users className="h-4 w-4 mr-2" />
                      {event.attendees} attendees
                    </div>
                  </div>

                  <Link to={`/events/${event.id}`} className="btn btn-secondary w-full text-center">
                    View Details
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

export default Events
