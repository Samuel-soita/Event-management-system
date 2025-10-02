import React, { useState, useEffect } from 'react'
import RsvpStats from '../../components/tickets/RsvpStats'
import { Link } from 'react-router-dom'
import { useAuth } from '../../contexts/AuthContext'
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
  ThumbsUp,
  ThumbsDown,
  HelpCircle,
  UserCheck,
} from 'lucide-react'

const MyEvents = () => {
  const [activeTab, setActiveTab] = useState('upcoming')
  const [searchTerm, setSearchTerm] = useState('')
  const [shareMenu, setShareMenu] = useState({ open: false, eventId: null })
  const [downloading, setDownloading] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [updatingRsvp, setUpdatingRsvp] = useState(null)

  const { user } = useAuth()
  const [myTickets, setMyTickets] = useState([])

  // Fetch user's tickets from backend
  useEffect(() => {
    const fetchMyTickets = async () => {
      if (!user) {
        setLoading(false)
        return
      }

      setLoading(true)
      setError('')

      try {
        const token = localStorage.getItem('token')
        console.log('🔐 Fetching tickets for user:', user.id)

        // First, call the debug endpoint to see what's in the database
        const debugResponse = await fetch('/api/tickets/debug_tickets', {
          method: 'GET',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
        })

        if (debugResponse.ok) {
          const debugData = await debugResponse.json()
          console.log('🐛 DEBUG DATA:', debugData)
        }

        // Then try the regular endpoint
        const response = await fetch('/api/tickets/my_tickets', {
          method: 'GET',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
        })

        console.log('📡 Tickets API response status:', response.status)

        if (!response.ok) {
          throw new Error(`Failed to fetch tickets: ${response.status} ${response.statusText}`)
        }

        const data = await response.json()
        console.log('🎫 Tickets API response data:', data)

        // Handle both response formats
        if (data.success && data.tickets) {
          setMyTickets(data.tickets)
        } else if (Array.isArray(data)) {
          setMyTickets(data)
        } else {
          throw new Error('Invalid response format from server')
        }
      } catch (err) {
        console.error('❌ Error fetching my tickets:', err)
        setError(err.message || 'Failed to load your tickets. Please try again.')
      } finally {
        setLoading(false)
      }
    }

    fetchMyTickets()
  }, [user])

  // Update RSVP status
  const updateRsvpStatus = async (ticketId, newStatus) => {
    setUpdatingRsvp(ticketId)

    try {
      const token = localStorage.getItem('token')
      const response = await fetch(`/api/tickets/${ticketId}/rsvp`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ rsvp_status: newStatus }),
      })

      const data = await response.json()

      if (data.success) {
        // Update local state
        setMyTickets((prev) =>
          prev.map((ticket) =>
            ticket.id === ticketId ? { ...ticket, rsvp_status: newStatus } : ticket,
          ),
        )
        console.log(`✅ RSVP updated to: ${newStatus}`)
      } else {
        throw new Error(data.message || 'Failed to update RSVP')
      }
    } catch (err) {
      console.error('❌ Error updating RSVP:', err)
      alert('Failed to update RSVP status. Please try again.')
    } finally {
      setUpdatingRsvp(null)
    }
  }

  // Separate tickets into upcoming and past events
  const organizeTickets = (tickets) => {
    const now = new Date()

    const upcoming = tickets.filter((ticket) => {
      if (!ticket.event_date) return false
      try {
        return new Date(ticket.event_date) > now
      } catch (e) {
        console.error('Error parsing date:', ticket.event_date, e)
        return false
      }
    })

    const past = tickets.filter((ticket) => {
      if (!ticket.event_date) return true
      try {
        return new Date(ticket.event_date) <= now
      } catch (e) {
        console.error('Error parsing date:', ticket.event_date, e)
        return true
      }
    })

    return { upcoming, past }
  }

  const { upcoming, past } = organizeTickets(myTickets)

  // Debug: Log the data
  useEffect(() => {
    console.log('📊 MyTickets state:', {
      allTickets: myTickets,
      upcomingCount: upcoming.length,
      pastCount: past.length,
      upcoming,
      past,
    })
  }, [myTickets, upcoming, past])

  const handleShare = (platform, ticket) => {
    const eventUrl = `${window.location.origin}/events/${ticket.event_id}`
    const text = `I'm attending "${ticket.event_title}" on ${
      ticket.event_date ? new Date(ticket.event_date).toLocaleDateString() : 'TBD'
    }! Join me at this amazing event.`

    switch (platform) {
      case 'facebook':
        window.open(
          `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(
            eventUrl,
          )}&quote=${encodeURIComponent(text)}`,
          '_blank',
        )
        break
      case 'twitter':
        window.open(
          `https://twitter.com/intent/tweet?text=${encodeURIComponent(
            text,
          )}&url=${encodeURIComponent(eventUrl)}&hashtags=EventTicket`,
          '_blank',
        )
        break
      case 'copy':
        navigator.clipboard.writeText(eventUrl)
        alert('Event link copied to clipboard!')
        break
      case 'email':
        const subject = `I'm attending: ${ticket.event_title}`
        const body = `${text}\n\nEvent Details:\n- Date: ${
          ticket.event_date ? new Date(ticket.event_date).toLocaleDateString() : 'TBD'
        }\n- Time: ${ticket.event_time || 'TBD'}\n- Location: ${
          ticket.event_location || 'TBD'
        }\n\nGet your tickets: ${eventUrl}`
        window.open(
          `mailto:?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`,
        )
        break
      default:
        break
    }
    setShareMenu({ open: false, eventId: null })
  }

  const handleDownloadTicket = async (ticket) => {
    setDownloading(ticket.id)

    try {
      // Simulate download process
      await new Promise((resolve) => setTimeout(resolve, 1000))

      // Create ticket content
      const ticketContent = `
🎟️ EVENT TICKET 🎟️
═══════════════════════════════════════
      
EVENT: ${ticket.event_title}
DATE: ${
        ticket.event_date
          ? new Date(ticket.event_date).toLocaleDateString('en-US', {
              weekday: 'long',
              year: 'numeric',
              month: 'long',
              day: 'numeric',
            })
          : 'TBD'
      }
TIME: ${ticket.event_time || 'TBD'}
LOCATION: ${ticket.event_location || 'TBD'}

TICKET ID: ${ticket.id}
PRICE: $${ticket.price || 'Free'}
RSVP STATUS: ${ticket.rsvp_status?.toUpperCase() || 'REGISTERED'}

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
      a.download = `ticket-${ticket.id}.txt`
      document.body.appendChild(a)
      a.click()
      document.body.removeChild(a)
      URL.revokeObjectURL(url)
    } catch (error) {
      console.error('Error downloading ticket:', error)
      alert('Failed to download ticket. Please try again.')
    } finally {
      setDownloading(null)
    }
  }

  const getStatusColor = (ticket) => {
    const now = new Date()
    let eventDate = null

    try {
      eventDate = ticket.event_date ? new Date(ticket.event_date) : null
    } catch (e) {
      console.error('Error parsing date for status:', ticket.event_date)
    }

    if (!eventDate || eventDate > now) {
      return 'text-green-600 bg-green-50 border-green-200'
    } else {
      return 'text-blue-600 bg-blue-50 border-blue-200'
    }
  }

  const getStatusText = (ticket) => {
    const now = new Date()
    let eventDate = null

    try {
      eventDate = ticket.event_date ? new Date(ticket.event_date) : null
    } catch (e) {
      console.error('Error parsing date for status text:', ticket.event_date)
    }

    if (!eventDate) return 'Confirmed'
    if (eventDate > now) {
      return 'Confirmed'
    } else {
      return 'Attended'
    }
  }

  const getStatusIcon = () => <CheckCircle className="h-4 w-4" />

  const getRsvpColor = (rsvpStatus) => {
    const colors = {
      confirmed: 'text-green-600 bg-green-50 border-green-200',
      declined: 'text-red-600 bg-red-50 border-red-200',
      maybe: 'text-yellow-600 bg-yellow-50 border-yellow-200',
      registered: 'text-blue-600 bg-blue-50 border-blue-200',
    }
    return colors[rsvpStatus] || 'text-gray-600 bg-gray-50 border-gray-200'
  }

  const getRsvpIcon = (rsvpStatus) => {
    const icons = {
      confirmed: <ThumbsUp className="h-4 w-4" />,
      declined: <ThumbsDown className="h-4 w-4" />,
      maybe: <HelpCircle className="h-4 w-4" />,
      registered: <UserCheck className="h-4 w-4" />,
    }
    return icons[rsvpStatus] || <UserCheck className="h-4 w-4" />
  }

  const getRsvpText = (rsvpStatus) => {
    const texts = {
      confirmed: 'Confirmed',
      declined: 'Declined',
      maybe: 'Maybe',
      registered: 'Registered',
    }
    return texts[rsvpStatus] || 'Registered'
  }

  const getTypeColor = (category) => {
    const colors = {
      conference: 'bg-purple-500',
      concert: 'bg-pink-500',
      workshop: 'bg-blue-500',
      meetup: 'bg-green-500',
      sports: 'bg-orange-500',
    }
    return colors[category] || 'bg-primary'
  }

  const getTypeIcon = (category) => {
    const icons = {
      conference: '🎯',
      concert: '🎵',
      workshop: '🔧',
      meetup: '👥',
      sports: '⚽',
    }
    return icons[category] || '🎫'
  }

  const formatTime = (timeString) => {
    if (!timeString || timeString === 'TBA') return 'TBD'
    return timeString
  }

  const formatDate = (dateString) => {
    if (!dateString) return 'TBD'
    try {
      return new Date(dateString).toLocaleDateString('en-US', {
        weekday: 'short',
        year: 'numeric',
        month: 'short',
        day: 'numeric',
      })
    } catch (e) {
      console.error('Error formatting date:', dateString, e)
      return 'Invalid Date'
    }
  }

  const getEventsByTab = () => {
    return activeTab === 'upcoming' ? upcoming : past
  }

  const filteredTickets = getEventsByTab().filter(
    (ticket) =>
      (ticket.event_title && ticket.event_title.toLowerCase().includes(searchTerm.toLowerCase())) ||
      (ticket.event_location &&
        ticket.event_location.toLowerCase().includes(searchTerm.toLowerCase())) ||
      (ticket.id && ticket.id.toString().toLowerCase().includes(searchTerm.toLowerCase())),
  )

  // Show loading state
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <Loader className="h-8 w-8 animate-spin text-primary mx-auto mb-4" />
          <p className="text-gray-600">Loading your tickets...</p>
        </div>
      </div>
    )
  }

  // Show error state
  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <AlertCircle className="h-8 w-8 text-red-500 mx-auto mb-4" />
          <h3 className="text-lg font-semibold text-gray-900 mb-2">Error Loading Tickets</h3>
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
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-secondary mb-2">My Events & Tickets</h1>
          <p className="text-gray-600">
            Manage your event registrations, download tickets, and share with friends
          </p>
        </div>

        {/* Debug info - remove in production */}
        <div className="mb-4 p-4 bg-yellow-50 border border-yellow-200 rounded-lg">
          <p className="text-sm text-yellow-800">
            Debug: {myTickets.length} total tickets, {upcoming.length} upcoming, {past.length} past
          </p>
        </div>

        {/* Tabs */}
        <div className="flex space-x-1 bg-gray-100 rounded-lg p-1 mb-6">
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
                ? `📅 Upcoming Events (${upcoming.length})`
                : `📋 Past Events (${past.length})`}
            </button>
          ))}
        </div>

        {/* Search Bar */}
        <div className="mb-6">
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

        {/* Tickets List */}
        <div className="space-y-4">
          {filteredTickets.length === 0 ? (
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
            filteredTickets.map((ticket, index) => (
              <div
                key={ticket.id}
                className="bg-white rounded-lg shadow-sm border border-gray-200 p-6 hover:shadow-lg transition-all duration-300"
              >
                <div className="flex items-start justify-between mb-4">
                  <div className="flex items-start space-x-4 flex-1">
                    <div
                      className={`w-16 h-16 ${getTypeColor(
                        ticket.event_category,
                      )} rounded-xl flex items-center justify-center text-white text-2xl`}
                    >
                      {getTypeIcon(ticket.event_category)}
                    </div>
                    <div className="flex-1">
                      <h3 className="text-xl font-semibold text-gray-900 mb-2">
                        {ticket.event_title}
                      </h3>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-sm">
                        <div className="flex items-center text-gray-600">
                          <Calendar className="h-4 w-4 mr-2 flex-shrink-0" />
                          <span>
                            {formatDate(ticket.event_date)} • {formatTime(ticket.event_time)}
                          </span>
                        </div>
                        <div className="flex items-center text-gray-600">
                          <MapPin className="h-4 w-4 mr-2 flex-shrink-0" />
                          <span>{ticket.event_location || 'TBD'}</span>
                        </div>
                        <div className="flex items-center text-gray-600">
                          <DollarSign className="h-4 w-4 mr-2 flex-shrink-0" />
                          <span>Price: ${ticket.price || 'Free'}</span>
                        </div>
                        <div className="flex items-center text-gray-600">
                          <Ticket className="h-4 w-4 mr-2 flex-shrink-0" />
                          <span>Ticket ID: {ticket.id}</span>
                        </div>
                      </div>

                      {/* Payment Status */}
                      <div
                        className={`flex items-center mt-3 text-sm ${
                          ticket.status === 'confirmed' || ticket.status === 'paid'
                            ? 'text-green-600'
                            : 'text-yellow-600'
                        }`}
                      >
                        <CheckCircle className="h-4 w-4 mr-1" />
                        <span>Status: {ticket.status?.toUpperCase() || 'CONFIRMED'}</span>
                      </div>
                    </div>
                  </div>

                  <div className="text-right ml-4">
                    {/* RSVP Status Badge */}
                    <div
                      className={`inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-medium border ${getRsvpColor(
                        ticket.rsvp_status,
                      )} mb-2`}
                    >
                      {getRsvpIcon(ticket.rsvp_status)}
                      <span>{getRsvpText(ticket.rsvp_status)}</span>
                    </div>

                    <div
                      className={`inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-medium border ${getStatusColor(
                        ticket,
                      )} mb-2`}
                    >
                      {getStatusIcon(ticket)}
                      <span>{getStatusText(ticket)}</span>
                    </div>
                    <p className="text-2xl font-bold text-primary">${ticket.price || 'Free'}</p>
                    <p className="text-sm text-gray-500 mt-1">
                      Booked: {formatDate(ticket.created_at)}
                    </p>
                  </div>
                </div>

                {/* RSVP Actions - Only show for upcoming events */}
                {activeTab === 'upcoming' && (
                  <div className="mb-4 p-4 bg-gray-50 rounded-lg">
                    <h4 className="text-sm font-medium text-gray-700 mb-3">Update Your RSVP:</h4>
                    <div className="flex flex-wrap gap-2">
                      <button
                        onClick={() => updateRsvpStatus(ticket.id, 'confirmed')}
                        disabled={updatingRsvp === ticket.id || ticket.rsvp_status === 'confirmed'}
                        className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                          ticket.rsvp_status === 'confirmed'
                            ? 'bg-green-100 text-green-700 border border-green-200'
                            : 'bg-white text-gray-700 border border-gray-300 hover:bg-green-50 hover:text-green-700 hover:border-green-200'
                        } disabled:opacity-50 disabled:cursor-not-allowed`}
                      >
                        {updatingRsvp === ticket.id && ticket.rsvp_status !== 'confirmed' ? (
                          <Loader className="h-4 w-4 animate-spin" />
                        ) : (
                          <ThumbsUp className="h-4 w-4" />
                        )}
                        Confirm Attendance
                      </button>

                      <button
                        onClick={() => updateRsvpStatus(ticket.id, 'maybe')}
                        disabled={updatingRsvp === ticket.id || ticket.rsvp_status === 'maybe'}
                        className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                          ticket.rsvp_status === 'maybe'
                            ? 'bg-yellow-100 text-yellow-700 border border-yellow-200'
                            : 'bg-white text-gray-700 border border-gray-300 hover:bg-yellow-50 hover:text-yellow-700 hover:border-yellow-200'
                        } disabled:opacity-50 disabled:cursor-not-allowed`}
                      >
                        {updatingRsvp === ticket.id && ticket.rsvp_status !== 'maybe' ? (
                          <Loader className="h-4 w-4 animate-spin" />
                        ) : (
                          <HelpCircle className="h-4 w-4" />
                        )}
                        Maybe
                      </button>

                      <button
                        onClick={() => updateRsvpStatus(ticket.id, 'declined')}
                        disabled={updatingRsvp === ticket.id || ticket.rsvp_status === 'declined'}
                        className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                          ticket.rsvp_status === 'declined'
                            ? 'bg-red-100 text-red-700 border border-red-200'
                            : 'bg-white text-gray-700 border border-gray-300 hover:bg-red-50 hover:text-red-700 hover:border-red-200'
                        } disabled:opacity-50 disabled:cursor-not-allowed`}
                      >
                        {updatingRsvp === ticket.id && ticket.rsvp_status !== 'declined' ? (
                          <Loader className="h-4 w-4 animate-spin" />
                        ) : (
                          <ThumbsDown className="h-4 w-4" />
                        )}
                        Decline
                      </button>
                    </div>
                  </div>
                )}

                <div className="flex items-center justify-between pt-4 border-t border-gray-100">
                  <div className="flex items-center space-x-4 text-sm text-gray-600">
                    <div className="flex items-center">
                      <Users className="h-4 w-4 mr-1" />
                      <span>Organizer: {ticket.organizer_name}</span>
                    </div>
                    <div className="flex items-center">
                      <Ticket className="h-4 w-4 mr-1" />
                      <span>Ticket ID: {ticket.id}</span>
                    </div>
                    {ticket.qr_data && (
                      <div className="flex items-center">
                        <span>QR Code Available</span>
                      </div>
                    )}
                  </div>

                  <div className="flex items-center space-x-2">
                    <Link
                      to={`/events/${ticket.event_id}`}
                      className="btn btn-outline border-gray-300 text-gray-700 text-sm py-2 px-4 flex items-center gap-2"
                    >
                      <Eye className="h-4 w-4" />
                      View Event
                    </Link>

                    <button
                      onClick={() => handleDownloadTicket(ticket)}
                      disabled={downloading === ticket.id}
                      className="btn btn-outline border-gray-300 text-gray-700 text-sm py-2 px-4 flex items-center gap-2 disabled:opacity-50"
                    >
                      {downloading === ticket.id ? (
                        <div className="h-4 w-4 border-2 border-primary border-t-transparent rounded-full animate-spin" />
                      ) : (
                        <Download className="h-4 w-4" />
                      )}
                      {downloading === ticket.id ? 'Downloading...' : 'Ticket'}
                    </button>

                    <div className="relative">
                      <button
                        onClick={() =>
                          setShareMenu({
                            open: !shareMenu.open,
                            eventId: shareMenu.open ? null : ticket.id,
                          })
                        }
                        className="btn btn-outline border-gray-300 text-gray-700 text-sm py-2 px-4 flex items-center gap-2"
                      >
                        <Share2 className="h-4 w-4" />
                        Share
                      </button>

                      {shareMenu.open && shareMenu.eventId === ticket.id && (
                        <div className="absolute top-full right-0 mt-2 bg-white border border-gray-200 rounded-lg shadow-lg z-10 w-48">
                          <div className="p-2 space-y-1">
                            <button
                              onClick={() => handleShare('facebook', ticket)}
                              className="w-full flex items-center gap-3 p-3 hover:bg-blue-50 rounded-lg text-blue-600 text-sm"
                            >
                              <Facebook className="h-4 w-4" />
                              Share on Facebook
                            </button>
                            <button
                              onClick={() => handleShare('twitter', ticket)}
                              className="w-full flex items-center gap-3 p-3 hover:bg-blue-50 rounded-lg text-blue-400 text-sm"
                            >
                              <Twitter className="h-4 w-4" />
                              Share on Twitter
                            </button>
                            <button
                              onClick={() => handleShare('copy', ticket)}
                              className="w-full flex items-center gap-3 p-3 hover:bg-gray-50 rounded-lg text-gray-600 text-sm"
                            >
                              <Link2 className="h-4 w-4" />
                              Copy Event Link
                            </button>
                            <button
                              onClick={() => handleShare('email', ticket)}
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
