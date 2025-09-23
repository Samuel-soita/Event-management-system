import React, { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { useEvents } from '../contexts/EventContext'
import { Search, Filter, Calendar, MapPin, Users, Tag, Loader, X, Star, Clock } from 'lucide-react'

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
    { value: 'all', label: 'All Categories', icon: '🌟' },
    { value: 'concert', label: 'Concerts', icon: '🎵' },
    { value: 'conference', label: 'Conferences', icon: '💼' },
    { value: 'workshop', label: 'Workshops', icon: '🔧' },
    { value: 'meetup', label: 'Meetups', icon: '👥' },
    { value: 'sports', label: 'Sports', icon: '⚽' },
  ]

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-center">
          <Loader className="h-12 w-12 animate-spin text-primary mx-auto mb-4" />
          <p className="text-gray-600 text-lg">Loading amazing events...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="container mx-auto px-4">
        {/* Header Section */}
        <div className="text-center mb-12">
          <div className="inline-flex items-center justify-center w-16 h-16 bg-primary rounded-full mb-4">
            <Calendar className="h-8 w-8 text-white" />
          </div>
          <h1 className="text-5xl font-bold text-secondary mb-4">Discover Events</h1>
          <p className="text-xl text-gray-600 max-w-2xl mx-auto">
            Find incredible experiences that spark your curiosity and connect you with amazing
            people
          </p>
        </div>

        {/* Search and Filters Section */}
        <div className="mb-12">
          <div className="bg-white rounded-2xl shadow-sm border border-gray-200 p-6 mb-6">
            <div className="relative mb-4">
              <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 h-5 w-5 text-gray-400" />
              <input
                type="text"
                placeholder="Search events by name, description, or category..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-12 pr-4 py-3 bg-white border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent transition-all duration-300"
              />
            </div>

            <div className="flex flex-col sm:flex-row gap-3">
              <button
                onClick={() => setShowFilters(!showFilters)}
                className="flex items-center gap-2 px-4 py-2 bg-gray-50 border border-gray-300 rounded-xl text-gray-700 hover:bg-gray-100 hover:shadow-md transition-all duration-300"
              >
                <Filter className="h-4 w-4" />
                {showFilters ? 'Hide Filters' : 'Show Filters'}
              </button>

              {(filters.category !== 'all' || filters.date || filters.priceRange) && (
                <button
                  onClick={clearFilters}
                  className="flex items-center gap-2 px-4 py-2 bg-red-50 border border-red-300 rounded-xl text-red-600 hover:bg-red-100 hover:shadow-md transition-all duration-300"
                >
                  <X className="h-4 w-4" />
                  Clear Filters
                </button>
              )}
            </div>

            {showFilters && (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 p-4 bg-gray-50 rounded-xl mt-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Category</label>
                  <select
                    value={filters.category}
                    onChange={(e) => handleFilterChange({ category: e.target.value })}
                    className="w-full px-3 py-2 bg-white border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent"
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
                    className="w-full px-3 py-2 bg-white border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent"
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
                    className="w-full px-3 py-2 bg-white border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent"
                  />
                </div>
              </div>
            )}
          </div>

          {/* Quick Category Filters */}
          <div className="flex flex-wrap gap-2 justify-center">
            {categories.map((category) => (
              <button
                key={category.value}
                onClick={() => handleFilterChange({ category: category.value })}
                className={`flex items-center gap-2 px-4 py-2 rounded-full border transition-all duration-300 ${
                  filters.category === category.value
                    ? `${getCategoryColor(category.value)} text-white shadow-lg transform scale-105`
                    : 'bg-white text-gray-700 border-gray-300 hover:shadow-md'
                }`}
              >
                <span className="text-sm">{category.icon}</span>
                <span className="text-sm font-medium">{category.label}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Events Grid */}
        {filteredEvents.length === 0 ? (
          <div className="text-center py-16">
            <div className="w-32 h-32 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-6">
              <Calendar className="h-12 w-12 text-gray-400" />
            </div>
            <h3 className="text-2xl font-semibold text-gray-600 mb-3">No events found</h3>
            <p className="text-gray-500 mb-6">
              Try adjusting your search criteria or explore different categories
            </p>
            <button
              onClick={clearFilters}
              className="px-6 py-2 bg-primary text-white rounded-full hover:bg-primary-dark hover:shadow-lg transition-all duration-300"
            >
              Show All Events
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {filteredEvents.map((event, index) => (
              <div
                key={event.id}
                className="group cursor-pointer transform hover:scale-105 transition-all duration-500"
                style={{ animationDelay: `${index * 100}ms` }}
              >
                <div className="bg-white rounded-2xl shadow-sm hover:shadow-2xl border border-gray-200 overflow-hidden transition-all duration-300">
                  {/* Event Header */}
                  <div
                    className={`relative h-40 ${getCategoryColor(
                      event.category,
                    )} flex items-center justify-center`}
                  >
                    <Tag className="h-12 w-12 text-white" />
                    <div className="absolute top-4 left-4">
                      <span
                        className={`px-3 py-1 rounded-full text-xs font-semibold bg-white text-${event.category}`}
                      >
                        {event.category}
                      </span>
                    </div>
                    <div className="absolute top-4 right-4">
                      <span className="px-3 py-1 rounded-full text-lg font-bold bg-white text-gray-900">
                        ${event.price}
                      </span>
                    </div>
                    <div className="absolute bottom-4 left-4">
                      <div className="flex items-center text-white text-sm">
                        <Star className="h-4 w-4 mr-1 fill-current" />
                        <span>Featured Event</span>
                      </div>
                    </div>
                  </div>

                  {/* Event Content */}
                  <div className="p-6">
                    <h3 className="text-xl font-bold text-gray-900 mb-3 line-clamp-2 group-hover:text-primary transition-colors duration-300">
                      {event.title}
                    </h3>

                    <p className="text-gray-600 text-sm mb-4 line-clamp-3 leading-relaxed">
                      {event.description}
                    </p>

                    <div className="space-y-3 text-sm text-gray-600 mb-6">
                      <div className="flex items-center">
                        <Calendar className="h-4 w-4 mr-3 text-primary" />
                        <span className="font-medium">
                          {new Date(event.date).toLocaleDateString('en-US', {
                            weekday: 'short',
                            year: 'numeric',
                            month: 'short',
                            day: 'numeric',
                          })}
                        </span>
                      </div>
                      <div className="flex items-center">
                        <Clock className="h-4 w-4 mr-3 text-primary" />
                        <span className="font-medium">
                          {new Date(event.date).toLocaleTimeString('en-US', {
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </span>
                      </div>
                      <div className="flex items-center">
                        <MapPin className="h-4 w-4 mr-3 text-primary" />
                        <span className="font-medium">{event.location}</span>
                      </div>
                      <div className="flex items-center">
                        <Users className="h-4 w-4 mr-3 text-primary" />
                        <span className="font-medium">{event.attendees} attendees</span>
                      </div>
                    </div>

                    <Link
                      to={`/events/${event.id}`}
                      className="block w-full text-center px-6 py-3 bg-primary text-white rounded-xl hover:bg-primary-dark hover:shadow-lg transform hover:-translate-y-0.5 transition-all duration-300 font-semibold"
                    >
                      View Event Details
                    </Link>
                  </div>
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
