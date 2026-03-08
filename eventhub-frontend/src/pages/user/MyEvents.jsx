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
  const { getMyAttendingEvents } = useEvents()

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
      case 'email': {
        const subject = `I'm attending: ${event.title}`
        const bodyContent = `${text}\n\nEvent Details:\n- Date: ${new Date(
          event.start_time,
        ).toLocaleDateString()}\n- Time: ${formatTime(event.start_time)}\n- Location: ${event.location
          }\n\nGet your tickets: ${eventUrl}`
        window.open(
          `mailto:?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(bodyContent)}`,
          '_blank',
        )
        break
      }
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

${event.ticket?.payment_method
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
      <div className="min-h-screen flex items-center justify-center bg-slate-950">
        <div className="flex flex-col items-center space-y-8 animate-pulse text-center">
          <Loader className="h-12 w-12 animate-spin text-primary" />
          <p className="text-slate-500 font-black uppercase tracking-[0.5em] text-[10px] italic">Loading your events...</p>
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-950 p-6">
        <div className="max-w-md w-full text-center space-y-10 p-12 bg-white/[0.03] backdrop-blur-3xl rounded-[4rem] shadow-3xl border border-white/10 animate-fade-in-up">
          <AlertCircle className="h-16 w-16 text-rose-500 mx-auto" />
          <div>
            <h3 className="text-3xl font-black text-white tracking-tighter uppercase italic">Connection Error</h3>
            <p className="text-slate-500 mt-4 text-[10px] font-black uppercase tracking-widest">{error}</p>
          </div>
          <button onClick={() => window.location.reload()} className="w-full py-6 bg-white text-secondary font-black rounded-2xl hover:bg-primary hover:text-white transition-all active:scale-95 uppercase tracking-[0.4em] text-xs">
            Retry
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-slate-950 py-12 relative overflow-hidden">
      {/* Background Orbs */}
      <div className="absolute top-0 right-0 w-[800px] h-[800px] bg-primary/10 rounded-full blur-[160px] opacity-40 animate-pulse pointer-events-none" />
      <div className="absolute bottom-0 left-0 w-[800px] h-[800px] bg-accent/5 rounded-full blur-[160px] opacity-30 animate-pulse [animation-delay:2s] pointer-events-none" />

      <div className="container mx-auto px-4 relative z-10 max-w-7xl">
        <div className="mb-20 animate-fade-in-up">
          <div className="flex items-center space-x-6 mb-4">
            <div className="h-[2px] w-16 bg-gradient-to-r from-primary to-transparent rounded-full" />
            <span className="text-primary font-black uppercase tracking-[0.5em] text-[10px] italic">Your Event Collection</span>
          </div>
          <h1 className="text-5xl md:text-7xl font-black text-white tracking-tighter uppercase italic leading-none">My <span className="text-transparent bg-clip-text bg-gradient-to-r from-primary to-white">Tickets</span></h1>
          <p className="text-slate-600 mt-6 font-black uppercase tracking-[0.3em] text-[10px]">Status: <span className="text-emerald-500">Connected</span></p>
        </div>

        {/* Tabs */}
        <div className="flex bg-white/[0.03] backdrop-blur-3xl border border-white/10 rounded-[2.5rem] p-3 mb-12 animate-fade-in-up">
          {['upcoming', 'past'].map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`flex-1 py-5 px-8 rounded-[1.8rem] text-[10px] font-black uppercase tracking-[0.3em] italic transition-all duration-500 ${activeTab === tab
                ? 'bg-primary text-white shadow-2xl scale-[1.02]'
                : 'text-slate-500 hover:text-white hover:bg-white/5'
                }`}
            >
              {tab === 'upcoming'
                ? `Upcoming Events (${myEvents.upcoming.length})`
                : `Past Events (${myEvents.past.length})`}
            </button>
          ))}
        </div>

        {/* Search Bar */}
        <div className="mb-16 animate-fade-in-up">
          <div className="relative group max-w-2xl">
            <Search className="absolute left-8 top-1/2 transform -translate-y-1/2 h-5 w-5 text-slate-700 group-focus-within:text-primary transition-colors" />
            <input
              type="text"
              placeholder="SEARCH EVENTS..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full bg-white/[0.02] border border-white/10 rounded-[2.5rem] py-7 pl-20 pr-16 text-white placeholder-slate-800 font-black text-[10px] uppercase tracking-[0.3em] focus:ring-4 focus:ring-primary/20 outline-none transition-all"
            />
            {searchTerm && (
              <button
                onClick={() => setSearchTerm('')}
                className="absolute right-8 top-1/2 transform -translate-y-1/2 text-slate-700 hover:text-white transition-colors"
              >
                <X className="h-6 w-6" />
              </button>
            )}
          </div>
        </div>

        {/* Events List */}
        <div className="space-y-6 animate-fade-in-up">
          {filteredEvents.length === 0 ? (
            <div className="text-center py-24 bg-white/5 backdrop-blur-3xl border border-white/10 rounded-[3rem] shadow-2xl">
              <div className="w-24 h-24 bg-primary/20 rounded-[2.5rem] flex items-center justify-center mx-auto mb-8 animate-pulse">
                <Ticket className="h-10 w-10 text-primary" />
              </div>
              <h3 className="text-2xl font-black text-white mb-3">
                No events found in <span className="text-primary italic">{activeTab}</span>
              </h3>
              <p className="text-slate-500 font-medium max-w-md mx-auto mb-8">
                {searchTerm
                  ? 'No events match your search criteria.'
                  : `You don't have any ${activeTab} events at this time.`}
              </p>
              {!searchTerm && activeTab === 'upcoming' && (
                <Link to="/events" className="px-10 py-4 bg-white text-secondary font-black rounded-2xl hover:bg-primary hover:text-white transition-all shadow-xl active:scale-95">
                  Browse Events
                </Link>
              )}
            </div>
          ) : (
            filteredEvents.map((event, index) => (
              <div
                key={event.id}
                className="bg-white/[0.03] backdrop-blur-3xl border border-white/10 rounded-[3rem] p-10 md:p-12 shadow-3xl hover:bg-white/[0.06] hover:border-white/20 transition-all duration-700 group/card overflow-hidden relative"
                style={{ animationDelay: `${index * 100}ms` }}
              >
                {/* Decorative Pattern */}
                <div className="absolute -right-20 -top-20 w-80 h-80 bg-primary/5 rounded-full blur-[100px] group-hover/card:bg-primary/15 transition-colors pointer-events-none" />

                <div className="flex flex-col lg:flex-row items-start justify-between gap-12 relative z-10">
                  <div className="flex flex-col md:flex-row items-start space-y-8 md:space-y-0 md:space-x-10 flex-1">
                    <div
                      className={`w-32 h-32 ${getTypeColor(
                        event.category,
                      )} rounded-[2.5rem] flex items-center justify-center text-white text-5xl shadow-3xl transform transition-transform duration-700 group-hover/card:rotate-12 group-hover/card:scale-110`}
                    >
                      {getTypeIcon(event.category)}
                    </div>
                    <div className="flex-1">
                      <div className="flex flex-wrap items-center gap-4 mb-6">
                        <span className={`px-5 py-2 rounded-xl text-[9px] font-black uppercase tracking-[0.2em] shadow-lg border border-white/5 ${getStatusColor(event)}`}>
                          {getStatusText(event)}
                        </span>
                        <div className="h-[1px] w-6 bg-slate-800" />
                        <span className="text-slate-500 font-black text-[10px] uppercase tracking-[0.3em] italic">Category: {event.category}</span>
                      </div>
                      <h3 className="text-4xl font-black text-white mb-6 group-hover/card:text-primary transition-colors tracking-tighter uppercase italic">{event.title}</h3>
                      <p className="text-slate-500 font-medium mb-10 leading-relaxed line-clamp-2 text-sm italic">About: {event.description}</p>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-8">
                        <div className="flex items-center text-slate-400">
                          <div className="w-12 h-12 bg-white/5 rounded-2xl flex items-center justify-center mr-5 text-primary border border-white/10 group-hover/card:bg-primary/20 transition-all">
                            <Calendar className="h-5 w-5" />
                          </div>
                          <div>
                            <p className="text-[9px] font-black text-slate-600 uppercase tracking-[0.3em] mb-1 italic">Date & Time</p>
                            <p className="font-black text-white text-[11px] uppercase tracking-widest">{formatDate(event.start_time)}</p>
                          </div>
                        </div>
                        <div className="flex items-center text-slate-400">
                          <div className="w-12 h-12 bg-white/5 rounded-2xl flex items-center justify-center mr-5 text-primary border border-white/10 group-hover/card:bg-primary/20 transition-all">
                            <MapPin className="h-5 w-5" />
                          </div>
                          <div>
                            <p className="text-[9px] font-black text-slate-600 uppercase tracking-[0.3em] mb-1 italic">Location</p>
                            <p className="font-black text-white text-[11px] uppercase tracking-widest leading-none">{event.location || 'Online / TBA'}</p>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-col items-center lg:items-end justify-between self-stretch w-full lg:w-auto mt-8 lg:mt-0">
                    <div className="text-center lg:text-right mb-10 lg:mb-0">
                      <div className="flex items-center lg:justify-end space-x-3 mb-2">
                        <div className="w-2 h-2 bg-emerald-500 rounded-full animate-pulse" />
                        <p className="text-[10px] font-black text-slate-600 uppercase tracking-[0.4em] italic leading-none">Confirmed</p>
                      </div>
                      <p className="text-6xl font-black text-white group-hover/card:scale-105 transition-transform duration-700 tracking-tighter italic">
                        {event.price && event.price > 0 ? `KES ${event.price}` : 'FREE'}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center justify-center lg:justify-end gap-4 w-full lg:w-auto mt-auto">
                      <Link
                        to={`/events/${event.id}`}
                        className="flex-1 lg:flex-none w-full sm:w-auto px-8 py-5 bg-white/5 border border-white/10 rounded-2xl text-slate-400 font-black text-[10px] uppercase tracking-[0.4em] hover:bg-white/10 hover:text-white transition-all flex items-center justify-center space-x-4"
                      >
                        <Eye className="h-5 w-5" />
                        <span>View Details</span>
                      </Link>

                      <button
                        onClick={() => handleDownloadTicket(event)}
                        disabled={downloading === event.id}
                        className="flex-1 lg:flex-none w-full sm:w-auto px-8 py-5 bg-primary text-white font-black text-[10px] uppercase tracking-[0.4em] rounded-2xl hover:bg-primary-hover transition-all flex items-center justify-center space-x-4 disabled:opacity-20 shadow-3xl group/btn"
                      >
                        {downloading === event.id ? (
                          <div className="h-5 w-5 border-4 border-white border-t-transparent rounded-full animate-spin" />
                        ) : (
                          <Download className="h-5 w-5 group-hover/btn:scale-125 transition-transform" />
                        )}
                        <span>{downloading === event.id ? 'Downloading...' : 'Download Ticket'}</span>
                      </button>

                      <div className="relative flex-1 lg:flex-none w-full sm:w-auto">
                        <button
                          onClick={() => setShareMenu({ open: !shareMenu.open, eventId: event.id })}
                          className={`w-full px-8 py-5 bg-white/5 border border-white/10 rounded-2xl text-slate-500 font-black text-[10px] uppercase tracking-[0.4em] hover:bg-white/10 hover:text-white transition-all flex items-center justify-center space-x-4 shadow-xl ${shareMenu.open && shareMenu.eventId === event.id ? 'ring-4 ring-primary/20 border-primary' : ''}`}
                        >
                          <Share2 className="h-5 w-5" />
                          <span>Share Event</span>
                        </button>

                        {shareMenu.open && shareMenu.eventId === event.id && (
                          <div className="absolute bottom-full mb-6 right-0 bg-slate-900 border border-white/10 rounded-[2.5rem] shadow-3xl z-30 w-72 p-6 animate-bounce-in overflow-hidden">
                            <div className="absolute inset-0 bg-primary/5 pointer-events-none" />
                            <div className="relative z-10 space-y-2">
                              {[
                                { platform: 'facebook', icon: Facebook, label: 'Facebook', color: 'hover:bg-blue-600 text-blue-500' },
                                { platform: 'twitter', icon: Twitter, label: 'X (Twitter)', color: 'hover:bg-sky-500 text-sky-400' },
                                { platform: 'copy', icon: Link2, label: 'Copy Link', color: 'hover:bg-primary text-white' },
                                { platform: 'email', icon: Mail, label: 'Email', color: 'hover:bg-rose-500 text-rose-400' }
                              ].map((opt) => (
                                <button
                                  key={opt.platform}
                                  onClick={() => handleShare(opt.platform, event)}
                                  className={`w-full flex items-center space-x-4 p-5 rounded-2xl text-left text-[10px] font-black uppercase tracking-[0.3em] transition-all bg-white/[0.02] border border-white/5 ${opt.color} hover:text-white hover:shadow-2xl`}
                                >
                                  <opt.icon className="h-5 w-5" />
                                  <span>{opt.label}</span>
                                </button>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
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
