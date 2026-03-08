import React, { useState, useEffect } from 'react'
import { useParams, useNavigate, Link } from 'react-router-dom'
import { ChevronDown, X } from 'lucide-react'
import { useAuth } from '../contexts/AuthContext'
import { useEvents } from '../contexts/EventContext'
import {
  ArrowLeft,
  Calendar,
  MapPin,
  Users,
  Tag,
  Clock,
  User,
  Ticket,
  Share2,
  Heart,
  AlertCircle,
  CheckCircle,
  Edit,
  Trash2,
  Loader,
  DollarSign,
  Facebook,
  Twitter,
  Link2,
  Mail,
  Smartphone,
  Shield,
  Zap,
} from 'lucide-react'

const EventDetails = () => {
  const { id } = useParams()
  const navigate = useNavigate()
  const { user } = useAuth()
  const {
    getEventById,
    currentEvent,
    loading,
    deleteEvent,
    clearCurrentEvent,
    registerForEvent,
    cancelRegistration,
  } = useEvents()

  const [isRegistered, setIsRegistered] = useState(false)
  const [error, setError] = useState('')
  const [showRegistrationForm, setShowRegistrationForm] = useState(false)
  const [showMpesaPayment, setShowMpesaPayment] = useState(false)
  const [paymentProcessing, setPaymentProcessing] = useState(false)
  const [paymentStatus, setPaymentStatus] = useState('')
  const [showShareMenu, setShowShareMenu] = useState(false)
  const [registrationData, setRegistrationData] = useState({
    ticketType: 'general',
    quantity: 1,
    dietaryPreferences: '',
    notes: '',
    phoneNumber: user?.phoneNumber || '',
  })

  useEffect(() => {
    let isMounted = true

    const fetchEvent = async () => {
      if (id) {
        try {
          const eventData = await getEventById(id)
          if (isMounted && eventData) {
            setIsRegistered(eventData.attendees?.includes(user?.id) || false)
          }
        } catch {
          if (isMounted) {
            setError('Event not found')
          }
        }
      }
    }

    fetchEvent()

    return () => {
      isMounted = false
      clearCurrentEvent()
    }
  }, [id, user, getEventById, clearCurrentEvent])

  // Mock M-Pesa payment simulation
  const simulateMpesaPayment = async (phoneNumber, amount) => {
    setPaymentProcessing(true)
    setPaymentStatus('initiating')

    // Simulate STK push delay
    await new Promise((resolve) => setTimeout(resolve, 2000))
    setPaymentStatus('stk_sent')

    // Simulate user entering PIN
    await new Promise((resolve) => setTimeout(resolve, 3000))
    setPaymentStatus('processing')

    // Simulate payment processing
    await new Promise((resolve) => setTimeout(resolve, 2000))
    setPaymentStatus('completed')

    setPaymentProcessing(false)
    return { success: true, transactionCode: `MP${Date.now()}`, amount }
  }

  const handleMpesaPayment = async () => {
    if (!registrationData.phoneNumber) {
      setError('Please enter your M-Pesa phone number')
      return
    }

    const amount = calculateTotalAmount()

    try {
      const paymentResult = await simulateMpesaPayment(registrationData.phoneNumber, amount)

      if (paymentResult.success) {
        // Proceed with registration after successful payment
        await completeRegistration(paymentResult.transactionCode)
      }
    } catch {
      setError('Payment failed. Please try again.')
      setPaymentStatus('failed')
      setPaymentProcessing(false)
    }
  }

  const completeRegistration = async (transactionCode) => {
    try {
      const result = await registerForEvent(id, {
        ...registrationData,
        paymentMethod: 'mpesa',
        transactionCode,
        paidAmount: calculateTotalAmount(),
      })

      console.log('Registration result:', result) // Add this for debugging

      if (result.success) {
        setIsRegistered(true)
        setShowRegistrationForm(false)
        setShowMpesaPayment(false)
        await getEventById(id) // Refresh event data
        setError('') // Clear any errors
        await getEventById(id)
      } else {
        const errorMessage = result?.error || 'Registration failed after payment'
        setError(errorMessage)
        console.error('Registration failed:', errorMessage)
      }
    } catch (error) {
      console.error('Error completing registration:', error)
      setError('Error completing registration: ' + error.message)
    }
  }

  const calculateTotalAmount = () => {
    const basePrice = currentEvent?.price || 0
    let multiplier = 1

    switch (registrationData.ticketType) {
      case 'vip':
        multiplier = 2
        break
      case 'student':
        multiplier = 0.5
        break
      default:
        multiplier = 1
    }

    return (basePrice * multiplier * registrationData.quantity).toFixed(2)
  }

  const handleRegister = async (e) => {
    e.preventDefault()
    setError('')

    // If event is free, register directly
    if (!currentEvent?.price || currentEvent.price === 0) {
      try {
        const result = await registerForEvent(id, registrationData)
        if (result.success) {
          setIsRegistered(true)
          setShowRegistrationForm(false)
          await getEventById(id)
        } else {
          setError(result.error || 'Failed to register for event')
        }
      } catch {
        setError('Error registering for event')
      }
    } else {
      // For paid events, show M-Pesa payment
      setShowMpesaPayment(true)
    }
  }

  const handleCancelRegistration = async () => {
    setError('')

    try {
      const result = await cancelRegistration(id)
      if (result.success) {
        setIsRegistered(false)
        // Refresh event data
        await getEventById(id)
      } else {
        setError(result.error || 'Failed to cancel registration')
      }
    } catch {
      setError('Error canceling registration')
    }
  }

  const handleViewTickets = () => {
    if (user) {
      navigate('/tickets')
    } else {
      navigate('/login')
    }
  }

  const handleDelete = async () => {
    if (
      !window.confirm('Are you sure you want to delete this event? This action cannot be undone.')
    ) {
      return
    }

    setError('')

    try {
      console.log('Deleting event:', id)
      const result = await deleteEvent(id)
      console.log('Delete result:', result)

      if (result.success) {
        alert('Event deleted successfully!')
        navigate('/events')
      } else {
        setError(result.error || 'Failed to delete event. Please try again.')
      }
    } catch (error) {
      console.error('Delete error:', error)
      setError('An unexpected error occurred while deleting the event.')
    }
  }

  const handleShare = (platform) => {
    const eventUrl = window.location.href
    const text = `Check out this event: ${currentEvent?.title}`

    switch (platform) {
      case 'facebook':
        window.open(
          `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(eventUrl)}`,
          '_blank',
        )
        break
      case 'twitter':
        window.open(
          `https://twitter.com/intent/tweet?text=${encodeURIComponent(
            text,
          )}&url=${encodeURIComponent(eventUrl)}`,
          '_blank',
        )
        break
      case 'copy':
        navigator.clipboard.writeText(eventUrl)
        alert('Event link copied to clipboard!')
        break
      case 'email':
        window.open(
          `mailto:?subject=${encodeURIComponent(currentEvent?.title)}&body=${encodeURIComponent(
            `${text}\n\n${eventUrl}`,
          )}`,
          '_blank',
        )
        break
      default:
        break
    }
    setShowShareMenu(false)
  }


  const formatDate = (dateString) => {
    if (!dateString) return 'TBD'
    return new Date(dateString).toLocaleDateString('en-US', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    })
  }

  const formatTime = (dateString) => {
    if (!dateString) return 'TBD'
    return new Date(dateString).toLocaleTimeString('en-US', {
      hour: 'numeric',
      minute: '2-digit',
      hour12: true,
    })
  }

  const getAttendeeCount = () => {
    return currentEvent?.attendees?.length || 0
  }

  const getAvailableSpots = () => {
    if (!currentEvent?.capacity) return 'Unlimited'
    return Math.max(0, currentEvent.capacity - getAttendeeCount())
  }

  const isPastEvent = () => {
    if (!currentEvent?.start_time) return false
    return new Date(currentEvent.start_time) < new Date()
  }

  const isRegistrationClosed = () => {
    if (!currentEvent?.registration_deadline) return false
    return new Date(currentEvent.registration_deadline) < new Date()
  }

  if (loading && !currentEvent) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-950">
        <div className="flex flex-col items-center space-y-8 animate-pulse">
          <div className="w-20 h-20 border-4 border-primary/20 border-t-primary rounded-full animate-spin"></div>
          <p className="text-slate-500 font-black uppercase tracking-[0.5em] text-[10px] italic">Loading event details...</p>
        </div>
      </div>
    )
  }

  if (error && !currentEvent) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-950 p-6">
        <div className="max-w-md w-full text-center space-y-10 p-12 bg-white/[0.03] backdrop-blur-3xl rounded-[4rem] shadow-3xl border border-white/10 animate-fade-in-up">
          <div className="w-24 h-24 bg-rose-500/10 rounded-3xl flex items-center justify-center mx-auto text-rose-500">
            <AlertCircle className="h-12 w-12" />
          </div>
          <div>
            <h2 className="text-4xl font-black text-white tracking-tighter uppercase italic">Connection Error</h2>
            <p className="text-slate-500 mt-4 text-[10px] font-black uppercase tracking-widest leading-relaxed">{error}</p>
          </div>
          <button
            onClick={() => navigate('/events')}
            className="w-full py-6 bg-white text-secondary font-black rounded-2xl shadow-3xl hover:bg-primary hover:text-white transition-all active:scale-95 uppercase tracking-[0.3em] text-xs"
          >
            Return to Events
          </button>
        </div>
      </div>
    )
  }

  if (!currentEvent) return null

  return (
    <div className="min-h-screen bg-slate-950 pb-20 relative overflow-hidden">
      {/* Background Orbs */}
      <div className="absolute top-0 right-0 w-[800px] h-[800px] bg-primary/10 rounded-full blur-[160px] opacity-40 animate-pulse pointer-events-none" />
      <div className="absolute bottom-0 left-0 w-[800px] h-[800px] bg-accent/5 rounded-full blur-[160px] opacity-30 animate-pulse [animation-delay:2s] pointer-events-none" />

      {/* Dynamic Hero Section */}
      <div className="relative h-[70vh] min-h-[500px] w-full overflow-hidden">
        {/* Background Image / Gradient */}
        <div
          className="absolute inset-0 bg-cover bg-center transition-transform duration-1000 scale-105 group-hover:scale-110"
          style={{
            backgroundImage: `url(${currentEvent.image_url || 'https://images.unsplash.com/photo-1492684223066-81342ee5ff30?q=80&w=2070'})`
          }}
        >
          <div className="absolute inset-0 bg-slate-950/80 backdrop-blur-[2px]" />
          <div className="absolute inset-0 bg-gradient-to-t from-slate-900 via-slate-900/40 to-transparent" />
        </div>

        {/* Hero Content */}
        <div className="absolute inset-0 flex flex-col justify-end">
          <div className="container mx-auto px-4 lg:px-12 pb-20">
            <button
              onClick={() => navigate(-1)}
              className="mb-10 inline-flex items-center space-x-3 px-6 py-3 bg-white/5 backdrop-blur-3xl border border-white/10 rounded-2xl text-white font-bold hover:bg-white/10 transition-all active:scale-95 group/back"
            >
              <ArrowLeft className="h-4 w-4 group-hover/back:-translate-x-1 transition-transform" />
              <span className="uppercase tracking-[0.2em] text-[10px]">Back to Events</span>
            </button>

            <div className="max-w-5xl animate-fade-in-up">
              <div className="flex flex-wrap items-center gap-4 mb-8">
                <span className={`px-5 py-2 rounded-full text-[10px] font-black uppercase tracking-[0.3em] bg-primary text-white shadow-2xl shadow-primary/40`}>
                  {currentEvent.category || 'General'}
                </span>
                {currentEvent.is_featured && (
                  <span className="px-5 py-2 rounded-full text-[10px] font-black uppercase tracking-[0.3em] bg-accent text-white shadow-2xl shadow-accent/40 flex items-center gap-2 animate-pulse">
                    <Zap className="h-3 w-3 fill-current" />
                    Featured Event
                  </span>
                )}
                {isPastEvent() && (
                  <span className="px-5 py-2 rounded-full text-[10px] font-black uppercase tracking-[0.3em] bg-slate-800 text-slate-400 border border-white/10">
                    Event Ended
                  </span>
                )}
              </div>
              <h1 className="text-5xl md:text-8xl font-black text-white mb-8 leading-[0.9] tracking-tight">
                {currentEvent.title}
              </h1>
              <div className="flex flex-wrap items-center gap-10 text-slate-300 font-bold uppercase tracking-widest text-xs">
                <div className="flex items-center gap-4 group/info cursor-help">
                  <div className="w-12 h-12 bg-white/5 rounded-2xl flex items-center justify-center text-primary border border-white/10 transition-all group-hover/info:bg-primary group-hover/info:text-white">
                    <Calendar className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="text-slate-500 text-[9px] mb-1">Date & Time</p>
                    <p className="text-white">{formatDate(currentEvent.start_time)}</p>
                  </div>
                </div>
                <div className="flex items-center gap-4 group/info cursor-help">
                  <div className="w-12 h-12 bg-white/5 rounded-2xl flex items-center justify-center text-primary border border-white/10 transition-all group-hover/info:bg-primary group-hover/info:text-white">
                    <MapPin className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="text-slate-500 text-[9px] mb-1">Location</p>
                    <p className="text-white">{currentEvent.location || 'Online / TBA'}</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="container mx-auto px-4 lg:px-12 -mt-16 relative z-20">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-12">
          {/* Main Content Column */}
          <div className="lg:col-span-2 space-y-12">
            {/* Quick Info Grid */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
              {[
                { label: 'Start Time', value: formatTime(currentEvent.start_time), icon: Clock, color: 'text-primary' },
                { label: 'Price', value: currentEvent.price ? `KES ${currentEvent.price}` : 'Free', icon: DollarSign, color: 'text-emerald-500' },
                { label: 'Capacity', value: `${currentEvent.capacity || '∞'} Spots`, icon: Users, color: 'text-blue-500' },
                { label: 'Available', value: `${getAvailableSpots()} Tickets`, icon: Ticket, color: 'text-rose-500' }
              ].map((stat, i) => (
                <div key={i} className="bg-white/5 backdrop-blur-3xl p-6 rounded-[2.5rem] border border-white/10 hover:bg-white/10 transition-all duration-500 group">
                  <stat.icon className={`h-6 w-6 ${stat.color} mb-4 group-hover:scale-110 transition-transform`} />
                  <p className="text-[9px] font-black uppercase tracking-[0.3em] text-slate-500 mb-2">{stat.label}</p>
                  <p className="text-sm font-black text-white truncate">{stat.value}</p>
                </div>
              ))}
            </div>

            {/* Event Description Card */}
            <div className="bg-white/5 backdrop-blur-3xl p-10 md:p-12 rounded-[3.5rem] border border-white/10 shadow-3xl">
              <div className="flex items-center space-x-4 mb-10">
                <div className="h-1.5 w-12 bg-primary rounded-full" />
                <h2 className="text-2xl font-black text-white tracking-tight uppercase tracking-[0.2em] text-sm">Event Description</h2>
              </div>
              <div className="prose prose-invert max-w-none text-slate-400 leading-loose text-lg font-medium">
                <p className="whitespace-pre-wrap">{currentEvent.description}</p>
              </div>

              {currentEvent.agenda && (
                <div className="mt-12 pt-12 border-t border-white/5">
                  <h3 className="text-xl font-black text-white mb-6 tracking-tight">Event Agenda</h3>
                  <div className="bg-slate-900/50 backdrop-blur-2xl p-8 rounded-3xl text-slate-400 whitespace-pre-wrap font-medium border border-white/5 leading-relaxed">
                    {currentEvent.agenda}
                  </div>
                </div>
              )}

              {currentEvent.tags && (
                <div className="mt-10 flex flex-wrap gap-3">
                  {currentEvent.tags.split(',').map((tag, i) => (
                    <span key={i} className="px-5 py-2.5 bg-white/5 border border-white/5 text-slate-400 rounded-2xl text-[10px] font-black uppercase tracking-widest hover:border-primary/50 hover:text-primary transition-all cursor-crosshair">
                      #{tag.trim()}
                    </span>
                  ))}
                </div>
              )}
            </div>

            {/* Organizer Card */}
            <div className="bg-white/5 backdrop-blur-3xl p-10 rounded-[3rem] border border-white/10 flex flex-col md:flex-row items-center gap-10 hover:bg-white/10 transition-all group">
              <div className="w-24 h-24 bg-gradient-to-br from-primary to-primary-hover rounded-[2rem] flex items-center justify-center text-white text-4xl font-black shadow-3xl shadow-primary/30 group-hover:scale-110 transition-transform">
                {currentEvent.organizer?.name?.charAt(0) || 'O'}
              </div>
              <div className="flex-1 text-center md:text-left">
                <p className="text-[10px] font-black text-primary uppercase tracking-[0.4em] mb-3">Organizer</p>
                <h3 className="text-3xl font-black text-white mb-3 tracking-tight">{currentEvent.organizer?.name || 'Event Organizer'}</h3>
                <p className="text-slate-400 font-medium leading-relaxed">{currentEvent.organizer?.bio || 'Professional event production & management.'}</p>
              </div>
            </div>
          </div>

          {/* Sidebar - Actions & Booking */}
          <div className="space-y-8">
            <div className="bg-white/5 backdrop-blur-3xl p-10 rounded-[3.5rem] border border-white/10 shadow-3xl sticky top-32">
              <div className="flex items-center space-x-3 mb-10">
                <div className="w-2 h-2 bg-primary rounded-full animate-ping" />
                <h3 className="text-xl font-black text-white uppercase tracking-widest text-xs">Registration</h3>
              </div>

              {isRegistered ? (
                <div className="space-y-6">
                  <div className="p-6 bg-emerald-500/10 rounded-3xl flex items-center gap-5 text-emerald-400 border border-emerald-500/20 animate-fade-in">
                    <div className="p-3 bg-emerald-500/20 rounded-2xl">
                      <CheckCircle className="h-6 w-6" />
                    </div>
                    <div className="flex-1">
                      <p className="font-black uppercase tracking-widest text-xs">Registered</p>
                      <p className="text-[10px] font-medium opacity-80 mt-1">Your ticket is confirmed.</p>
                    </div>
                  </div>
                  <button onClick={handleViewTickets} className="w-full py-5 bg-white text-secondary font-black rounded-2xl flex items-center justify-center gap-3 hover:bg-primary hover:text-white transition-all shadow-2xl active:scale-95 uppercase tracking-widest text-xs">
                    <Ticket className="h-5 w-5" />
                    View Tickets
                  </button>
                  <button onClick={handleCancelRegistration} className="w-full py-5 text-slate-500 font-black hover:text-rose-500 transition-colors uppercase tracking-widest text-[10px]">
                    {loading ? 'Canceling...' : 'Cancel Registration'}
                  </button>
                </div>
              ) : (
                <div className="space-y-10">
                  <div className="flex flex-col gap-2">
                    <p className="text-[10px] font-black text-slate-500 uppercase tracking-[0.4em]">Price</p>
                    <p className="text-5xl font-black text-white tracking-tighter">
                      {currentEvent.price ? `KES ${currentEvent.price}` : 'FREE'}
                    </p>
                  </div>

                  <button
                    onClick={() => setShowRegistrationForm(true)}
                    disabled={!user || isPastEvent() || isRegistrationClosed() || getAvailableSpots() === 0}
                    className="w-full py-6 bg-primary text-white font-black rounded-2xl shadow-3xl shadow-primary/40 hover:bg-primary-hover transition-all hover:-translate-y-2 active:scale-95 disabled:opacity-30 disabled:translate-y-0 disabled:shadow-none uppercase tracking-[0.3em] text-xs"
                  >
                    {!user
                      ? 'Auth Required'
                      : isPastEvent()
                        ? 'Event Ended'
                        : isRegistrationClosed()
                          ? 'Gate Closed'
                          : getAvailableSpots() === 0
                            ? 'Event Full'
                            : 'Register Now'}
                  </button>

                  <div className="space-y-4 pt-8 border-t border-white/5">
                    <div className="flex items-center gap-4 text-[10px] font-black text-slate-500 uppercase tracking-widest">
                      <Shield className="h-4 w-4 text-emerald-500" />
                      <span>Instant Confirmation</span>
                    </div>
                    <div className="flex items-center gap-4 text-[10px] font-black text-slate-500 uppercase tracking-widest">
                      <Zap className="h-4 w-4 text-accent" />
                      <span>Digital Ticket</span>
                    </div>
                  </div>
                </div>
              )}

              {/* Share Interaction */}
              <div className="mt-10 pt-10 border-t border-white/5 relative">
                <button
                  onClick={() => setShowShareMenu(!showShareMenu)}
                  className="w-full py-5 bg-white/5 text-slate-400 font-black rounded-2xl flex items-center justify-center gap-3 hover:bg-white/10 transition-all uppercase tracking-widest text-[10px]"
                >
                  <Share2 className="h-4 w-4" />
                  Share Event
                </button>

                {showShareMenu && (
                  <div className="absolute bottom-full left-0 right-0 mb-6 bg-slate-900 border border-white/10 rounded-[2.5rem] shadow-3xl p-6 grid grid-cols-2 gap-4 animate-bounce-in">
                    {[
                      { l: 'Facebook', i: Facebook, c: 'text-blue-500 bg-blue-500/10', p: 'facebook' },
                      { l: 'Twitter', i: Twitter, c: 'text-sky-400 bg-sky-400/10', p: 'twitter' },
                      { l: 'Mail', i: Mail, c: 'text-emerald-500 bg-emerald-500/10', p: 'email' },
                      { l: 'Copy Link', i: Link2, c: 'text-slate-400 bg-white/5', p: 'copy' }
                    ].map((item) => (
                      <button key={item.l} onClick={() => handleShare(item.p)} className={`flex flex-col items-center justify-center gap-3 p-5 ${item.c} rounded-2xl transition-all hover:scale-105 active:scale-90`}>
                        <item.i className="h-5 w-5" />
                        <span className="text-[10px] font-black uppercase tracking-widest">{item.l}</span>
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Admin Actions */}
              {user?.role === 'admin' && (
                <div className="mt-8 flex flex-col gap-3">
                  <Link to={`/admin/events/edit/${currentEvent.id}`} className="w-full py-4 bg-white/5 border border-white/10 text-white font-black rounded-2xl text-center hover:bg-blue-500 transition-all flex items-center justify-center gap-3 uppercase tracking-widest text-[10px]">
                    <Edit className="h-4 w-4" />
                    Edit Event
                  </Link>
                  <button onClick={handleDelete} className="w-full py-4 bg-rose-500/10 border border-rose-500/20 text-rose-500 font-black rounded-2xl hover:bg-rose-500 hover:text-white transition-all flex items-center justify-center gap-3 uppercase tracking-widest text-[10px]">
                    <Trash2 className="h-4 w-4" />
                    Delete Event
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Registration Modal */}
      {showRegistrationForm && (
        <div className="fixed inset-0 z-[100] bg-slate-950/90 backdrop-blur-xl flex items-center justify-center p-4 overflow-y-auto animate-fade-in">
          <div className="bg-slate-900 border border-white/10 rounded-[4rem] max-w-lg w-full p-12 md:p-16 shadow-3xl relative animate-bounce-in overflow-hidden">
            {/* Background Accent */}
            <div className="absolute -top-24 -right-24 w-64 h-64 bg-primary/10 rounded-full blur-[80px] pointer-events-none" />

            <button onClick={() => setShowRegistrationForm(false)} className="absolute top-10 right-10 w-14 h-14 bg-white/5 hover:bg-rose-500 hover:text-white text-slate-500 rounded-2xl flex items-center justify-center transition-all active:scale-90 border border-white/10 shrink-0 z-20 group">
              <X className="h-6 w-6 group-hover:rotate-90 transition-transform" />
            </button>
            <div className="space-y-4 mb-12 relative z-10">
              <div className="flex items-center space-x-4">
                <div className="h-[2px] w-12 bg-primary rounded-full" />
                <span className="text-primary font-black uppercase tracking-[0.5em] text-[10px] italic">Event Registration</span>
              </div>
              <h3 className="text-5xl font-black text-white tracking-tighter uppercase italic leading-tight">Register for Event</h3>
              <p className="text-slate-500 font-bold uppercase tracking-widest text-[9px]">Registering for: <span className="text-primary">{currentEvent.title}</span></p>
            </div>

            <form onSubmit={handleRegister} className="space-y-12 relative z-10">
              <div className="grid grid-cols-2 gap-8">
                <div className="col-span-2 group">
                  <label className="block text-[10px] font-black text-slate-600 uppercase tracking-[0.4em] mb-4 ml-2 italic">Select Ticket Type</label>
                  <div className="relative">
                    <select
                      value={registrationData.ticketType}
                      onChange={(e) => setRegistrationData({ ...registrationData, ticketType: e.target.value })}
                      className="w-full px-8 py-6 bg-white/[0.03] border border-white/10 rounded-2xl font-black text-white focus:outline-none focus:ring-4 focus:ring-primary/20 transition-all appearance-none cursor-pointer uppercase tracking-widest text-xs"
                    >
                      <option value="general" className="bg-slate-950">Standard Hub - {currentEvent.price ? `KES ${currentEvent.price}` : 'Free Access'}</option>
                      <option value="vip" className="bg-slate-950">Elite Channel - KES {(currentEvent.price || 0) * 2}</option>
                      <option value="student" className="bg-slate-950">Scholar Signal - KES {((currentEvent.price || 0) * 0.5).toFixed(2)}</option>
                    </select>
                    <div className="absolute right-8 top-1/2 -translate-y-1/2 pointer-events-none text-primary">
                      <ChevronDown className="h-5 w-5" />
                    </div>
                  </div>
                </div>
                <div className="group">
                  <label className="block text-[10px] font-black text-slate-600 uppercase tracking-[0.4em] mb-4 ml-2 italic">Units</label>
                  <input
                    type="number" min="1" max="10"
                    value={registrationData.quantity}
                    onChange={(e) => setRegistrationData({ ...registrationData, quantity: parseInt(e.target.value) })}
                    className="w-full px-8 py-6 bg-white/[0.03] border border-white/10 rounded-2xl font-black text-white focus:outline-none focus:ring-4 focus:ring-primary/20 transition-all text-center text-lg"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-black text-slate-600 uppercase tracking-[0.4em] mb-4 ml-2 italic">Total Price</label>
                  <div className="w-full px-8 py-6 bg-primary text-white rounded-2xl font-black text-xl shadow-3xl shadow-primary/30 flex items-center justify-center italic tracking-tighter">
                    KES {calculateTotalAmount()}
                  </div>
                </div>
              </div>

              {currentEvent?.price > 0 && (
                <div className="group">
                  <label className="block text-[10px] font-black text-slate-600 uppercase tracking-[0.4em] mb-4 ml-2 italic">MPesa Phone Number</label>
                  <div className="relative">
                    <Smartphone className="absolute left-8 top-1/2 -translate-y-1/2 h-6 w-6 text-primary" />
                    <input
                      type="tel" placeholder="07XX XXX XXX"
                      value={registrationData.phoneNumber}
                      onChange={(e) => setRegistrationData({ ...registrationData, phoneNumber: e.target.value })}
                      className="w-full px-8 py-6 pl-20 bg-white/[0.03] border border-white/10 rounded-2xl font-black text-white focus:outline-none focus:ring-4 focus:ring-primary/20 transition-all placeholder-slate-800 tracking-[0.2em]"
                    />
                  </div>
                  <p className="text-[9px] text-slate-600 mt-6 font-black uppercase tracking-[0.3em] text-center italic">You will receive an MPesa prompt on your phone.</p>
                </div>
              )}

              <button type="submit" disabled={loading} className="w-full py-8 bg-white text-secondary font-black rounded-3xl shadow-3xl hover:bg-primary hover:text-white transition-all active:scale-[0.98] text-[10px] uppercase tracking-[0.6em] relative overflow-hidden group/btn">
                <span className="relative z-10">{currentEvent?.price > 0 ? 'Pay Now' : 'Register Now'}</span>
                <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/10 to-transparent -translate-x-full group-hover/btn:translate-x-full transition-transform duration-1000" />
              </button>
            </form>
          </div>
        </div>
      )}

      {/* M-Pesa Simulated UI */}
      {showMpesaPayment && (
        <div className="fixed inset-0 z-[110] bg-slate-950/95 backdrop-blur-3xl flex items-center justify-center p-4 animate-fade-in">
          <div className="bg-slate-900 border border-white/10 rounded-[4rem] max-w-sm w-full p-12 text-center animate-bounce-in shadow-3xl">
            <div className="w-24 h-24 bg-primary/10 rounded-[2.5rem] flex items-center justify-center mx-auto mb-10 shadow-3xl shadow-primary/20 relative">
              <div className="absolute inset-0 bg-primary/20 rounded-[2.5rem] animate-ping" />
              <Smartphone className={`h-10 w-10 ${paymentStatus === 'completed' ? 'text-emerald-500' : 'text-primary'} relative z-10 transition-colors duration-500`} />
            </div>

            <h3 className="text-2xl font-black text-white mb-2 tracking-tight">M-Pesa Payment</h3>
            <p className="text-slate-500 font-black uppercase tracking-[0.4em] text-[9px] mb-10">Secure Payment</p>

            <div className="bg-white/5 backdrop-blur-2xl p-8 rounded-3xl space-y-4 mb-12 text-xs border border-white/5">
              <div className="flex justify-between items-center font-bold tracking-widest text-[10px]">
                <span className="text-slate-500 uppercase">Amount</span>
                <span className="text-white">KES {calculateTotalAmount()}</span>
              </div>
              <div className="flex justify-between items-center font-bold tracking-widest text-[10px]">
                <span className="text-slate-500 uppercase">To</span>
                <span className="text-primary">Admin Panel</span>
              </div>
            </div>

            {paymentProcessing && (
              <div className="mb-10 space-y-6">
                <div className="flex items-center justify-center gap-3">
                  <div className="w-2.5 h-2.5 bg-primary rounded-full animate-bounce [animation-delay:-0.3s]"></div>
                  <div className="w-2.5 h-2.5 bg-primary rounded-full animate-bounce [animation-delay:-0.15s]"></div>
                  <div className="w-2.5 h-2.5 bg-primary rounded-full animate-bounce"></div>
                </div>
                <p className="text-[10px] font-black text-primary animate-pulse uppercase tracking-[0.4em]">
                  {paymentStatus === 'initiating' && 'Initiating...'}
                  {paymentStatus === 'stk_sent' && 'Sent to Mobile...'}
                  {paymentStatus === 'processing' && 'Processing...'}
                </p>
                {paymentStatus === 'stk_sent' && (
                  <div className="text-[9px] font-black p-4 bg-accent/10 text-accent rounded-2xl border border-accent/20 tracking-wider">
                    SIMULATION MODE: ENTER ANY PIN TO CONTINUE
                  </div>
                )}
              </div>
            )}

            {paymentStatus === 'completed' ? (
              <div className="space-y-8 animate-fade-in">
                <div className="w-20 h-20 bg-emerald-500/20 rounded-full flex items-center justify-center mx-auto text-emerald-500 shadow-3xl shadow-emerald-500/20">
                  <CheckCircle className="h-10 w-10" />
                </div>
                <h4 className="text-2xl font-black text-emerald-500 uppercase tracking-widest text-sm">Sequence Complete</h4>
                <button
                  onClick={() => setShowMpesaPayment(false)}
                  className="w-full py-5 bg-white text-secondary font-black rounded-2xl shadow-2xl transition-all active:scale-95 uppercase tracking-widest text-[10px]"
                >
                  View My Tickets
                </button>
              </div>
            ) : paymentStatus === 'failed' ? (
              <div className="space-y-8 animate-fade-in">
                <div className="w-20 h-20 bg-rose-500/20 rounded-full flex items-center justify-center mx-auto text-rose-500 shadow-3xl shadow-rose-500/20">
                  <X className="h-10 w-10" />
                </div>
                <h4 className="text-2xl font-black text-rose-500 uppercase tracking-widest text-sm">Payment Failed</h4>
                <div className="flex gap-4">
                  <button onClick={() => setShowMpesaPayment(false)} className="flex-1 py-5 bg-white/5 border border-white/10 text-slate-400 font-black rounded-2xl text-[10px] uppercase tracking-widest">Cancel</button>
                  <button onClick={handleMpesaPayment} className="flex-1 py-5 bg-white text-secondary font-black rounded-2xl text-[10px] uppercase tracking-widest shadow-2xl">Retry</button>
                </div>
              </div>
            ) : (
              !paymentProcessing && (
                <div className="space-y-6">
                  <button onClick={handleMpesaPayment} className="w-full py-6 bg-primary text-white font-black rounded-2xl shadow-3xl shadow-primary/20 hover:bg-primary-hover transition-all flex items-center justify-center gap-3 uppercase tracking-[0.3em] text-[10px]">
                    <Zap className="h-5 w-5" />
                    Pay Now
                  </button>
                  <button onClick={() => setShowMpesaPayment(false)} className="w-full text-slate-600 font-black text-[10px] uppercase tracking-widest hover:text-slate-400 transition-colors">Cancel</button>
                </div>
              )
            )}
          </div>
        </div>
      )}
    </div>
  )
}

export default EventDetails
