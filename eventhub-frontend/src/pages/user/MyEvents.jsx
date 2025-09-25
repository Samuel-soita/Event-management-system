import React, { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../../contexts/AuthContext'
import { useEvents } from '../../contexts/EventContext'
import {
  Calendar,
  MapPin,
  Users,
  Ticket,
  X,
  Search,
  Eye,
  Download,
  Share2,
  Facebook,
  Twitter,
  Link2,
  Mail,
  CheckCircle,
  Smartphone,
  Loader,
  AlertCircle,
  DollarSign,
  Clock,
} from 'lucide-react'

const MyEvents = () => {
  const [activeTab, setActiveTab] = useState('upcoming')
  const [searchTerm, setSearchTerm] = useState('')
  const [shareMenu, setShareMenu] = useState({ open: false, eventId: null })
  const [downloading, setDownloading] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const { user } = useAuth()
  const {
    getMyAttendingEvents,
    getUpcomingEvents,
    getPastEvents,
    loading: eventsLoading,
  } = useEvents()

  const [myEvents, setMyEvents] = useState({
    upcoming: [],
    past: [],
  })

  // Fetch user's events
  useEffect(() => {
    const fetchMyEvents = async () => {
      if (!user) return

      setLoading(true)
      setError('')

      try {
        // Get all events user is attending
        const attendingEvents = getMyAttendingEvents(user.id)

        // Separate into upcoming and past
        const now = new Date()
        const upcoming = attendingEvents.filter((event) => new Date(event.start_time) > now)
        const past = attendingEvents.filter((event) => new Date(event.start_time) <= now)

        setMyEvents({
          upcoming,
          past,
        })
      } catch (err) {
        console.error('Error fetching my events:', err)
        setError('Failed to load your events. Please try again.')
      } finally {
        setLoading(false)
      }
    }

    fetchMyEvents()
  }, [user, getMyAttendingEvents])

  const handleShare = (platform, event) => {
    const eventUrl = `${window.location.origin}/events/${event.id}`
    const text = `I'm attending "${event.title}" on ${new Date(
      event.start_time,
    ).toLocaleDateString()}! Join me at this amazing event.`

    switch (platform) {
      case 'facebook':
        window.open(
          `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(
            eventUrl,
          )}&quote=${encodeURIComponent(text)}`,
          '_blank',
          'width=600,height=400',
        )
        break
      case 'twitter':
        window.open(
          `https://twitter.com/intent/tweet?text=${encodeURIComponent(
            text,
          )}&url=${encodeURIComponent(eventUrl)}&hashtags=EventTicket`,
          '_blank',
          'width=600,height=400',
        )
        break
      case 'copy':
        navigator.clipboard.writeText(eventUrl)
        alert('Event link copied to clipboard!')
        break
      case 'email':
        const subject = `I'm attending: ${event.title}`
        const body = `${text}\n\nEvent Details:\n- Date: ${new Date(
          event.start_time,
        ).toLocaleDateString()}\n- Time: ${formatTime(event.start_time)}\n- Location: ${
          event.location
        }\n\nGet your tickets: ${eventUrl}`
        window.open(
          `mailto:?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`,
          '_blank',
        )
        break
      default:
        break
    }
    setShareMenu({ open: false, eventId: null })
  }

  const handleDownloadTicket = async (event) => {
    setDownloading(event.id)

    // Simulate download process
    await new Promise((resolve) => setTimeout(resolve, 1000))

    // Create ticket content
    const ticketContent = `
🎟️ EVENT TICKET 🎟️
═══════════════════════════════════════
      
EVENT: ${event.title}
DATE: ${new Date(event.start_time).toLocaleDateString('en-US', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    })}
TIME: ${formatTime(event.start_time)}${event.end_time ? ` to ${formatTime(event.end_time)}` : ''}
LOCATION: ${event.location || 'TBD'}
ORGANIZER: ${event.organizer?.name || 'Event Organizer'}

TICKET ID: ${event.ticket?.id || `EVT-${event.id}-${user.id}`}
PRICE: $${event.price || 'Free'}

${
  event.ticket?.payment_method
    ? `
PAYMENT METHOD: ${event.ticket.payment_method.toUpperCase()}
TRANSACTION CODE: ${event.ticket.transaction_code || 'N/A'}
PAYMENT STATUS: ${event.ticket.payment_status?.toUpperCase() || 'PAID'}
`
    : 'PAYMENT: Free Event'
}

═══════════════════════════════════════
INSTRUCTIONS:
- Present this ticket at the entrance
- Keep your ticket safe until the event
- Arrive 30 minutes before start time

Thank you for your registration!
We look forward to seeing you at the event!

🔒 This ticket is non-transferable
📧 Contact: support@events.com
🌐 ${window.location.origin}
    `.trim()

    // Create and download file
    const blob = new Blob([ticketContent], { type: 'text/plain;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `ticket-${event.id}-${user.id}.txt`
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    URL.revokeObjectURL(url)

    setDownloading(null)
  }

  const getStatusColor = (event) => {
    const now = new Date()
    const eventDate = new Date(event.start_time)

    if (eventDate > now) {
      return 'text-green-600 bg-green-50 border-green-200'
    } else {
      return 'text-blue-600 bg-blue-50 border-blue-200'
    }
  }

  const getStatusText = (event) => {
    const now = new Date()
    const eventDate = new Date(event.start_time)

    if (eventDate > now) {
      return 'Confirmed'
    } else {
      return 'Attended'
    }
  }

  const getStatusIcon = (event) => {
    const now = new Date()
    const eventDate = new Date(event.start_time)

    if (eventDate > now) {
      return <CheckCircle className="h-4 w-4" />
    } else {
      return <CheckCircle className="h-4 w-4" />
    }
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

  const getTypeIcon = (type) => {
    const icons = {
      conference: '🎯',
      concert: '🎵',
      workshop: '🔧',
      meetup: '👥',
      sports: '⚽',
    }
    return icons[type] || '🎫'
  }

  const formatTime = (dateString) => {
    if (!dateString) return 'TBD'
    return new Date(dateString).toLocaleTimeString('en-US', {
      hour: 'numeric',
      minute: '2-digit',
      hour12: true,
    })
  }

  const formatDate = (dateString) => {
    if (!dateString) return 'TBD'
    return new Date(dateString).toLocaleDateString('en-US', {
      weekday: 'short',
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    })
  }

  const filteredEvents = myEvents[activeTab].filter(
    (event) =>
      event.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      event.location.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (event.ticket?.id && event.ticket.id.toLowerCase().includes(searchTerm.toLowerCase())),
  )

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <Loader className="h-8 w-8 animate-spin text-primary mx-auto mb-4" />
          <p className="text-gray-600">Loading your events...</p>
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <AlertCircle className="h-8 w-8 text-red-500 mx-auto mb-4" />
          <h3 className="text-lg font-semibold text-gray-900 mb-2">Error Loading Events</h3>
          <p className="text-gray-600 mb-4">{error}</p>
          <button onClick={() => window.location.reload()} className="btn btn-primary">
            Try Again
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen py-8 bg-gray-50">
      <div className="container mx-auto px-4">
        <div className="mb-8 animate-fade-in-up">
          <h1 className="text-3xl font-bold text-secondary mb-2">My Events & Tickets</h1>
          <p className="text-gray-600">
            Manage your event registrations, download tickets, and share with friends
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
              {tab === 'upcoming'
                ? `📅 Upcoming Events (${myEvents.upcoming.length})`
                : `📋 Past Events (${myEvents.past.length})`}
            </button>
          ))}
        </div>

        {/* Search Bar */}
        <div className="mb-6 animate-fade-in-up">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-5 w-5 text-gray-400" />
            <input
              type="text"
              placeholder="Search events by title, location, or ticket ID..."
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
            <div className="text-center py-12 bg-white rounded-lg shadow-sm">
              <div className="w-24 h-24 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <Ticket className="h-8 w-8 text-gray-400" />
              </div>
              <h3 className="text-xl font-semibold text-gray-600 mb-2">
                No {activeTab} events found
              </h3>
              <p className="text-gray-500 mb-4">
                {searchTerm
                  ? 'Try adjusting your search terms'
                  : `You haven't registered for any ${activeTab} events yet`}
              </p>
              {!searchTerm && activeTab === 'upcoming' && (
                <Link to="/events" className="btn btn-primary">
                  Browse Upcoming Events
                </Link>
              )}
            </div>
          ) : (
            filteredEvents.map((event, index) => (
              <div
                key={event.id}
                className="bg-white rounded-lg shadow-sm border border-gray-200 p-6 hover:shadow-lg transition-all duration-300"
                style={{ animationDelay: `${index * 100}ms` }}
              >
                <div className="flex items-start justify-between mb-4">
                  <div className="flex items-start space-x-4 flex-1">
                    <div
                      className={`w-16 h-16 ${getTypeColor(
                        event.category,
                      )} rounded-xl flex items-center justify-center text-white text-2xl`}
                    >
                      {getTypeIcon(event.category)}
                    </div>
                    <div className="flex-1">
                      <h3 className="text-xl font-semibold text-gray-900 mb-2">{event.title}</h3>
                      <p className="text-gray-600 mb-3">{event.description}</p>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-sm">
                        <div className="flex items-center text-gray-600">
                          <Calendar className="h-4 w-4 mr-2 flex-shrink-0" />
                          <span>
                            {formatDate(event.start_time)} • {formatTime(event.start_time)}
                            {event.end_time && ` to ${formatTime(event.end_time)}`}
                          </span>
                        </div>
                        <div className="flex items-center text-gray-600">
                          <MapPin className="h-4 w-4 mr-2 flex-shrink-0" />
                          <span>{event.location || 'TBD'}</span>
                        </div>
                        <div className="flex items-center text-gray-600">
                          <DollarSign className="h-4 w-4 mr-2 flex-shrink-0" />
                          <span>Price: ${event.price || 'Free'}</span>
                        </div>
                        <div className="flex items-center text-gray-600">
                          <Users className="h-4 w-4 mr-2 flex-shrink-0" />
                          <span>Attendees: {event.attendees?.length || 0}</span>
                        </div>
                      </div>

                      {/* Payment Status */}
                      {event.ticket?.payment_method && (
                        <div className="flex items-center mt-3 text-green-600 text-sm">
                          <Smartphone className="h-4 w-4 mr-1" />
                          <span>Paid via {event.ticket.payment_method.toUpperCase()}</span>
                          <span className="mx-2">•</span>
                          <span>Ref: {event.ticket.transaction_code}</span>
                        </div>
                      )}
                      {(!event.price || event.price === 0) && (
                        <div className="flex items-center mt-3 text-blue-600 text-sm">
                          <CheckCircle className="h-4 w-4 mr-1" />
                          <span>Free Event - Registration Confirmed</span>
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="text-right ml-4">
                    <div
                      className={`inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-medium border ${getStatusColor(
                        event,
                      )} mb-2`}
                    >
                      {getStatusIcon(event)}
                      <span>{getStatusText(event)}</span>
                    </div>
                    <p className="text-2xl font-bold text-primary">${event.price || 'Free'}</p>
                    <p className="text-sm text-gray-500 mt-1">
                      Registered: {formatDate(event.registration_date)}
                    </p>
                  </div>
                </div>

                <div className="flex items-center justify-between pt-4 border-t border-gray-100">
                  <div className="flex items-center space-x-4 text-sm text-gray-600">
                    <div className="flex items-center">
                      <Users className="h-4 w-4 mr-1" />
                      <span>Organizer: {event.organizer?.name || 'Event Organizer'}</span>
                    </div>
                    {event.ticket?.id && (
                      <div className="flex items-center">
                        <Ticket className="h-4 w-4 mr-1" />
                        <span>Ticket ID: {event.ticket.id}</span>
                      </div>
                    )}
                  </div>

                  <div className="flex items-center space-x-2 relative">
                    <Link
                      to={`/events/${event.id}`}
                      className="btn btn-outline border-gray-300 text-gray-700 text-sm py-2 px-4 flex items-center gap-2"
                    >
                      <Eye className="h-4 w-4" />
                      View Event
                    </Link>

                    <button
                      onClick={() => handleDownloadTicket(event)}
                      disabled={downloading === event.id}
                      className="btn btn-outline border-gray-300 text-gray-700 text-sm py-2 px-4 flex items-center gap-2 disabled:opacity-50"
                    >
                      {downloading === event.id ? (
                        <div className="h-4 w-4 border-2 border-primary border-t-transparent rounded-full animate-spin" />
                      ) : (
                        <Download className="h-4 w-4" />
                      )}
                      {downloading === event.id ? 'Downloading...' : 'Ticket'}
                    </button>

                    <div className="relative">
                      <button
                        onClick={() => setShareMenu({ open: !shareMenu.open, eventId: event.id })}
                        className="btn btn-outline border-gray-300 text-gray-700 text-sm py-2 px-4 flex items-center gap-2"
                      >
                        <Share2 className="h-4 w-4" />
                        Share
                      </button>

                      {shareMenu.open && shareMenu.eventId === event.id && (
                        <div className="absolute top-full right-0 mt-2 bg-white border border-gray-200 rounded-lg shadow-lg z-10 w-48 animate-fade-in-up">
                          <div className="p-2 space-y-1">
                            <button
                              onClick={() => handleShare('facebook', event)}
                              className="w-full flex items-center gap-3 p-3 hover:bg-blue-50 rounded-lg text-blue-600 text-sm"
                            >
                              <Facebook className="h-4 w-4" />
                              Share on Facebook
                            </button>
                            <button
                              onClick={() => handleShare('twitter', event)}
                              className="w-full flex items-center gap-3 p-3 hover:bg-blue-50 rounded-lg text-blue-400 text-sm"
                            >
                              <Twitter className="h-4 w-4" />
                              Share on Twitter
                            </button>
                            <button
                              onClick={() => handleShare('copy', event)}
                              className="w-full flex items-center gap-3 p-3 hover:bg-gray-50 rounded-lg text-gray-600 text-sm"
                            >
                              <Link2 className="h-4 w-4" />
                              Copy Event Link
                            </button>
                            <button
                              onClick={() => handleShare('email', event)}
                              className="w-full flex items-center gap-3 p-3 hover:bg-gray-50 rounded-lg text-gray-600 text-sm"
                            >
                              <Mail className="h-4 w-4" />
                              Share via Email
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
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
