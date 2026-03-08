import React, { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { useEvents } from '../contexts/EventContext'
import { Search, Filter, Calendar, MapPin, Users, Loader, X, Clock, Heart, ArrowRight } from 'lucide-react'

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
  }, [fetchEvents])

  useEffect(() => {
    const timeoutId = setTimeout(() => {
      searchEvents(searchTerm)
    }, 300)
    return () => clearTimeout(timeoutId)
  }, [searchTerm, searchEvents])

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
    <div className="min-h-screen bg-slate-50 pt-32 pb-20">
      <div className="container mx-auto px-4 lg:px-8">
        {/* Header Section */}
        <div className="max-w-4xl mx-auto text-center mb-16 px-4">
          <div className="inline-flex items-center space-x-2 px-4 py-2 rounded-full bg-primary/10 border border-primary/20 text-primary text-sm font-bold mb-6">
            <Calendar className="h-4 w-4" />
            <span>Discover Events</span>
          </div>
          <h1 className="text-4xl md:text-6xl font-extrabold text-secondary mb-6 tracking-tight">
            Find Your Next <span className="text-primary italic text-transparent bg-clip-text bg-gradient-to-r from-primary to-accent">Adventure</span>
          </h1>
          <p className="text-lg md:text-xl text-slate-600 max-w-2xl mx-auto leading-relaxed">
            Browse through a curated list of the most exciting events happening across Kenya. From technology conferences to cultural festivals.
          </p>
        </div>

        {/* Search and Filters Section */}
        <div className="max-w-6xl mx-auto mb-16">
          <div className="bg-white rounded-[2.5rem] shadow-2xl shadow-slate-200/50 border border-slate-100 p-4 md:p-6 mb-8 relative overflow-hidden group">
            <div className="absolute top-0 right-0 w-64 h-64 bg-primary/5 rounded-full blur-3xl -mr-32 -mt-32 transition-colors group-hover:bg-primary/10"></div>

            <div className="relative flex flex-col lg:flex-row gap-4 items-center">
              <div className="relative flex-grow w-full">
                <Search className="absolute left-6 top-1/2 transform -translate-y-1/2 h-5 w-5 text-slate-400 group-hover:text-primary transition-colors" />
                <input
                  type="text"
                  placeholder="Search events by name, location, or tag..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full pl-14 pr-6 py-5 bg-slate-50 border-none rounded-2xl focus:ring-2 focus:ring-primary/20 text-secondary placeholder-slate-400 font-medium transition-all"
                />
              </div>

              <div className="flex gap-3 w-full lg:w-auto">
                <button
                  onClick={() => setShowFilters(!showFilters)}
                  className={`flex items-center justify-center gap-2 px-8 py-5 rounded-2xl font-bold transition-all duration-300 w-full lg:w-auto ${showFilters
                    ? 'bg-secondary text-white shadow-xl shadow-secondary/20'
                    : 'bg-white text-secondary border border-slate-200 hover:border-primary/20'
                    }`}
                >
                  <Filter className="h-5 w-5" />
                  <span>{showFilters ? 'Hide' : 'Filters'}</span>
                </button>

                {(filters.category !== 'all' || filters.date || filters.priceRange) && (
                  <button
                    onClick={clearFilters}
                    className="flex lg:hidden items-center justify-center p-5 bg-rose-50 text-rose-500 rounded-2xl hover:bg-rose-100 transition-colors"
                  >
                    <X className="h-5 w-5" />
                  </button>
                )}
              </div>
            </div>

            {showFilters && (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-8 mt-8 border-t border-slate-100 animate-fade-in">
                <div className="space-y-3">
                  <label className="text-sm font-bold text-secondary uppercase tracking-wider px-1">Category</label>
                  <div className="relative">
                    <Tag className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                    <select
                      value={filters.category}
                      onChange={(e) => handleFilterChange({ category: e.target.value })}
                      className="w-full pl-11 pr-4 py-3 bg-slate-50 border-none rounded-xl focus:ring-2 focus:ring-primary/20 appearance-none text-secondary font-medium"
                    >
                      {categories.map((cat) => (
                        <option key={cat.value} value={cat.value}>
                          {cat.label}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="space-y-3">
                  <label className="text-sm font-bold text-secondary uppercase tracking-wider px-1">Date</label>
                  <div className="relative">
                    <Calendar className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                    <input
                      type="date"
                      value={filters.date}
                      onChange={(e) => handleFilterChange({ date: e.target.value })}
                      className="w-full pl-11 pr-4 py-3 bg-slate-50 border-none rounded-xl focus:ring-2 focus:ring-primary/20 text-secondary font-medium"
                    />
                  </div>
                </div>

                <div className="space-y-3">
                  <label className="text-sm font-bold text-secondary uppercase tracking-wider px-1">Max Budget</label>
                  <div className="relative">
                    <span className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 font-bold">$</span>
                    <input
                      type="number"
                      placeholder="Any"
                      value={filters.priceRange}
                      onChange={(e) => handleFilterChange({ priceRange: e.target.value })}
                      className="w-full pl-11 pr-4 py-3 bg-slate-50 border-none rounded-xl focus:ring-2 focus:ring-primary/20 text-secondary font-medium"
                    />
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Quick Category Filters */}
          <div className="flex flex-wrap gap-3 justify-center">
            {categories.map((category) => (
              <button
                key={category.value}
                onClick={() => handleFilterChange({ category: category.value })}
                className={`flex items-center gap-3 px-6 py-3 rounded-2xl border transition-all duration-500 hover:-translate-y-1 ${filters.category === category.value
                  ? 'bg-primary text-white border-primary shadow-xl shadow-primary/20 scale-105'
                  : 'bg-white text-slate-600 border-slate-100 hover:border-primary/20 hover:shadow-lg'
                  }`}
              >
                <span className="text-lg">{category.icon}</span>
                <span className="font-bold">{category.label}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Results Counter & Clear */}
        <div className="max-w-6xl mx-auto flex justify-between items-center mb-10 px-4">
          <p className="text-slate-500 font-medium">
            Showing <span className="text-secondary font-bold">{filteredEvents.length}</span> amazing events
          </p>
          {(filters.category !== 'all' || filters.date || filters.priceRange || searchTerm) && (
            <button
              onClick={clearFilters}
              className="hidden lg:flex items-center gap-2 text-rose-500 font-bold hover:text-rose-600 transition-colors"
            >
              <X className="h-4 w-4" />
              Reset filters
            </button>
          )}
        </div>

        {/* Events Grid */}
        {filteredEvents.length === 0 ? (
          <div className="max-w-2xl mx-auto text-center py-24 bg-white rounded-[3rem] border border-slate-100 shadow-xl shadow-slate-200/50">
            <div className="w-24 h-24 bg-slate-50 rounded-3xl flex items-center justify-center mx-auto mb-8">
              <Search className="h-10 w-10 text-slate-300" />
            </div>
            <h3 className="text-3xl font-extrabold text-secondary mb-4">No events match your criteria</h3>
            <p className="text-slate-500 mb-10 max-w-md mx-auto">
              We couldn't find any events for this search. Try removing some filters or search for something else.
            </p>
            <button
              onClick={clearFilters}
              className="px-10 py-4 bg-primary text-white rounded-2xl font-bold shadow-xl shadow-primary/20 hover:scale-105 transition-all"
            >
              Show All Events
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-10 max-w-7xl mx-auto">
            {filteredEvents.map((event, index) => (
              <div
                key={event.id}
                className="group bg-white rounded-[2.5rem] overflow-hidden border border-slate-100 hover:border-primary/20 hover:shadow-2xl hover:shadow-primary/10 transition-all duration-500 hover:-translate-y-2 flex flex-col"
                style={{ animationDelay: `${index * 100}ms` }}
              >
                <div className="relative h-64 bg-slate-100 flex items-center justify-center overflow-hidden">
                  <div className="text-8xl grayscale group-hover:grayscale-0 group-hover:scale-125 transition-all duration-700">
                    {/* Placeholder for event image or icon */}
                    {event.image || '🎟️'}
                  </div>
                  <div className="absolute top-6 left-6">
                    <span className="px-4 py-2 rounded-xl bg-white/90 backdrop-blur-md text-xs font-extrabold text-secondary shadow-sm uppercase tracking-wider">
                      {event.category}
                    </span>
                  </div>
                  <div className="absolute top-6 right-6">
                    <div className="w-14 h-14 bg-primary text-white rounded-2xl flex flex-col items-center justify-center font-bold shadow-lg shadow-primary/25">
                      <span className="text-[10px] leading-tight opacity-80 uppercase">Kes</span>
                      <span className="text-lg leading-tight">{event.price}</span>
                    </div>
                  </div>
                  <button className="absolute bottom-6 right-6 p-3 bg-white/90 backdrop-blur-md text-slate-400 hover:text-rose-500 rounded-xl shadow-lg transition-colors group-hover:text-rose-500">
                    <Heart className="h-5 w-5 fill-transparent hover:fill-rose-500 transition-all" />
                  </button>
                </div>

                <div className="p-8 flex-grow flex flex-col">
                  <h3 className="text-2xl font-bold text-secondary mb-4 line-clamp-2 group-hover:text-primary transition-colors leading-tight">
                    {event.title}
                  </h3>

                  <p className="text-slate-500 text-sm mb-8 line-clamp-3 leading-relaxed">
                    {event.description}
                  </p>

                  <div className="space-y-4 mb-10 mt-auto">
                    <div className="flex items-center text-slate-600 font-bold text-sm">
                      <div className="w-9 h-9 bg-slate-50 rounded-lg flex items-center justify-center mr-4 group-hover:bg-primary/10 transition-colors">
                        <Calendar className="h-4 w-4 text-primary" />
                      </div>
                      <span>
                        {new Date(event.date).toLocaleDateString('en-US', {
                          weekday: 'long',
                          month: 'short',
                          day: 'numeric',
                        })}
                      </span>
                    </div>
                    <div className="flex items-center text-slate-600 font-bold text-sm">
                      <div className="w-9 h-9 bg-slate-50 rounded-lg flex items-center justify-center mr-4 group-hover:bg-primary/10 transition-colors">
                        <Clock className="h-4 w-4 text-primary" />
                      </div>
                      <span>
                        {new Date(event.date).toLocaleTimeString('en-US', {
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </span>
                    </div>
                    <div className="flex items-center text-slate-600 font-bold text-sm">
                      <div className="w-9 h-9 bg-slate-50 rounded-lg flex items-center justify-center mr-4 group-hover:bg-primary/10 transition-colors">
                        <MapPin className="h-4 w-4 text-primary" />
                      </div>
                      <span className="line-clamp-1">{event.location}</span>
                    </div>
                  </div>

                  <Link
                    to={`/events/${event.id}`}
                    className="flex items-center justify-center w-full py-5 bg-slate-900 text-white font-bold rounded-2xl hover:bg-primary hover:shadow-xl hover:shadow-primary/20 transition-all duration-300 active:scale-95 group/btn"
                  >
                    <span>Secure Your Spot</span>
                    <ArrowRight className="ml-2 h-5 w-5 group-hover/btn:translate-x-1 transition-transform" />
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
