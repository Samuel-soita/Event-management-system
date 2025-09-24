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
  Facebook,
  Twitter,
  Link2,
  Mail,
  CheckCircle,
  Smartphone,
} from 'lucide-react'

const MyEvents = () => {
  const [activeTab, setActiveTab] = useState('upcoming')
  const [searchTerm, setSearchTerm] = useState('')
  const [shareMenu, setShareMenu] = useState({ open: false, eventId: null })
  const [downloading, setDownloading] = useState(null)

  const events = {
    upcoming: [
      {
        id: 1,
        title: 'Tech Innovation Conference',
        date: '2024-07-22',
        time: '09:00 AM - 05:00 PM',
        location: 'San Francisco Convention Center, CA',
        type: 'conference',
        status: 'confirmed',
        ticketId: 'TC2023-4892',
        price: 199,
        qrCode: 'TC2023-4892-QR',
        organizer: 'Tech Events Inc.',
        description: 'Join industry leaders for a day of innovation and networking',
        paymentStatus: 'paid',
        paymentMethod: 'mpesa',
        transactionCode: 'MP123456789',
      },
      {
        id: 2,
        title: 'Summer Music Festival',
        date: '2024-06-15',
        time: '02:00 PM - 11:00 PM',
        location: 'Central Park, New York',
        type: 'concert',
        status: 'confirmed',
        ticketId: 'SMF2023-1567',
        price: 75,
        qrCode: 'SMF2023-1567-QR',
        organizer: 'Music Festivals Co.',
        description: 'Annual summer music festival featuring top artists',
        paymentStatus: 'paid',
        paymentMethod: 'mpesa',
        transactionCode: 'MP123456790',
      },
    ],
    past: [
      {
        id: 3,
        title: 'Web Development Workshop',
        date: '2024-03-10',
        time: '10:00 AM - 04:00 PM',
        location: 'Online Event',
        type: 'workshop',
        status: 'attended',
        ticketId: 'WDW2023-0873',
        price: 45,
        qrCode: 'WDW2023-0873-QR',
        organizer: 'Code Academy',
        description: 'Hands-on web development workshop for beginners',
        paymentStatus: 'paid',
        paymentMethod: 'mpesa',
        transactionCode: 'MP123456791',
      },
    ],
  }

  const handleShare = (platform, event) => {
    const eventUrl = `${window.location.origin}/events/${event.id}`
    const text = `I'm attending "${event.title}" on ${new Date(
      event.date,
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
        // Show temporary success message
        const originalText = event.shareButtonText
        event.shareButtonText = 'Copied!'
        setTimeout(() => {
          event.shareButtonText = originalText
        }, 2000)
        break
      case 'email':
        const subject = `I'm attending: ${event.title}`
        const body = `${text}\n\nEvent Details:\n- Date: ${new Date(
          event.date,
        ).toLocaleDateString()}\n- Time: ${event.time}\n- Location: ${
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
DATE: ${new Date(event.date).toLocaleDateString('en-US', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    })}
TIME: ${event.time}
LOCATION: ${event.location}
ORGANIZER: ${event.organizer}

TICKET ID: ${event.ticketId}
QR CODE: ${event.qrCode}
PRICE: $${event.price}

PAYMENT METHOD: ${event.paymentMethod?.toUpperCase() || 'M-PESA'}
TRANSACTION CODE: ${event.transactionCode}
PAYMENT STATUS: ${event.paymentStatus?.toUpperCase() || 'PAID'}

═══════════════════════════════════════
INSTRUCTIONS:
- Present this ticket at the entrance
- Keep your ticket safe until the event
- Arrive 30 minutes before start time

Thank you for your purchase!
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
    a.download = `ticket-${event.ticketId}.txt`
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    URL.revokeObjectURL(url)

    setDownloading(null)
  }

  const getStatusColor = (status) => {
    const colors = {
      confirmed: 'text-green-600 bg-green-50 border-green-200',
      pending: 'text-yellow-600 bg-yellow-50 border-yellow-200',
      attended: 'text-blue-600 bg-blue-50 border-blue-200',
      cancelled: 'text-red-600 bg-red-50 border-red-200',
    }
    return colors[status] || 'text-gray-600 bg-gray-50 border-gray-200'
  }

  const getStatusIcon = (status) => {
    const icons = {
      confirmed: <CheckCircle className="h-4 w-4" />,
      attended: <CheckCircle className="h-4 w-4" />,
      pending: (
        <div className="h-4 w-4 rounded-full border-2 border-yellow-600 border-t-transparent animate-spin" />
      ),
      cancelled: <X className="h-4 w-4" />,
    }
    return icons[status] || <Calendar className="h-4 w-4" />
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

  const filteredEvents = events[activeTab].filter(
    (event) =>
      event.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      event.location.toLowerCase().includes(searchTerm.toLowerCase()) ||
      event.ticketId.toLowerCase().includes(searchTerm.toLowerCase()),
  )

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
              {tab === 'upcoming' ? '📅 Upcoming Events' : '📋 Past Events'}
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
                  : `You don't have any ${activeTab} events`}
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
                        event.type,
                      )} rounded-xl flex items-center justify-center text-white text-2xl`}
                    >
                      {getTypeIcon(event.type)}
                    </div>
                    <div className="flex-1">
                      <h3 className="text-xl font-semibold text-gray-900 mb-2">{event.title}</h3>
                      <p className="text-gray-600 mb-3">{event.description}</p>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-sm">
                        <div className="flex items-center text-gray-600">
                          <Calendar className="h-4 w-4 mr-2 flex-shrink-0" />
                          <span>
                            {new Date(event.date).toLocaleDateString('en-US', {
                              weekday: 'short',
                              year: 'numeric',
                              month: 'short',
                              day: 'numeric',
                            })}{' '}
                            • {event.time}
                          </span>
                        </div>
                        <div className="flex items-center text-gray-600">
                          <MapPin className="h-4 w-4 mr-2 flex-shrink-0" />
                          <span>{event.location}</span>
                        </div>
                      </div>

                      {/* Payment Status */}
                      {event.paymentStatus === 'paid' && (
                        <div className="flex items-center mt-3 text-green-600 text-sm">
                          <Smartphone className="h-4 w-4 mr-1" />
                          <span>Paid via {event.paymentMethod?.toUpperCase()}</span>
                          <span className="mx-2">•</span>
                          <span>Ref: {event.transactionCode}</span>
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="text-right ml-4">
                    <div
                      className={`inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-medium border ${getStatusColor(
                        event.status,
                      )} mb-2`}
                    >
                      {getStatusIcon(event.status)}
                      <span className="capitalize">{event.status}</span>
                    </div>
                    <p className="text-2xl font-bold text-primary">${event.price}</p>
                    <p className="text-sm text-gray-500 mt-1">Ticket: {event.ticketId}</p>
                  </div>
                </div>

                <div className="flex items-center justify-between pt-4 border-t border-gray-100">
                  <div className="flex items-center space-x-4 text-sm text-gray-600">
                    <div className="flex items-center">
                      <Users className="h-4 w-4 mr-1" />
                      <span>Organizer: ${event.organizer}</span>
                    </div>
                    <div className="flex items-center">
                      <Ticket className="h-4 w-4 mr-1" />
                      <span>QR: {event.qrCode}</span>
                    </div>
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
