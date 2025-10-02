import React, { useState, useEffect } from 'react'
import { useParams, useNavigate, Link } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'
import { useEvents } from '../contexts/EventContext'
import RsvpStats from '../components/tickets/RsvpStats'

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
  const [isDeleting, setIsDeleting] = useState(false)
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
        } catch (error) {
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
  }, [id, user])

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
    } catch (error) {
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
      } catch (error) {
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
    } catch (error) {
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

    setIsDeleting(true)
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
    } finally {
      setIsDeleting(false)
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
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-primary"></div>
      </div>
    )
  }

  if (error && !currentEvent) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <AlertCircle className="h-16 w-16 text-red-500 mx-auto mb-4" />
          <h2 className="text-2xl font-bold text-gray-900 mb-2">Event Not Found</h2>
          <p className="text-gray-600 mb-4">{error}</p>
          <button onClick={() => navigate('/events')} className="btn btn-primary">
            Back to Events
          </button>
        </div>
      </div>
    )
  }

  if (!currentEvent) return null

  return (
    <div className="min-h-screen py-8">
      <div className="container mx-auto px-4">
        {/* Back Button */}
        <button
          onClick={() => navigate(-1)}
          className="flex items-center text-primary hover:text-secondary mb-6 animate-fade-in-up"
        >
          <ArrowLeft className="h-4 w-4 mr-2" />
          Back to Events
        </button>

        {/* Enhanced Event Header */}
        <div className="bg-white rounded-lg shadow-lg overflow-hidden mb-8 animate-fade-in-up">
          <div className={`h-4 ${getCategoryColor(currentEvent.category)}`}></div>
          <div className="p-8">
            <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between mb-6">
              <div className="flex-1">
                <div className="flex items-center gap-4 mb-4">
                  <span
                    className={`px-3 py-1 rounded-full text-sm font-semibold ${getCategoryColor(
                      currentEvent.category,
                    )} text-white`}
                  >
                    {currentEvent.category || 'Event'}
                  </span>
                  {currentEvent.is_featured && (
                    <span className="px-3 py-1 rounded-full text-sm font-semibold bg-yellow-100 text-yellow-800">
                      Featured
                    </span>
                  )}
                  {isPastEvent() && (
                    <span className="px-3 py-1 rounded-full text-sm font-semibold bg-gray-100 text-gray-800">
                      Past Event
                    </span>
                  )}
                  {isRegistrationClosed() && (
                    <span className="px-3 py-1 rounded-full text-sm font-semibold bg-red-100 text-red-800">
                      Registration Closed
                    </span>
                  )}
                </div>
                <h1 className="text-4xl font-bold text-secondary mb-4">{currentEvent.title}</h1>
                <p className="text-xl text-gray-600 leading-relaxed">{currentEvent.description}</p>
              </div>

              {/* Action Buttons for Admin */}
              {user?.role === 'admin' && (
                <div className="flex gap-2 mt-4 lg:mt-0">
                  <Link
                    to={`/admin/events/edit/${currentEvent.id}`}
                    className="btn btn-outline border-gray-300 text-gray-700 flex items-center gap-2"
                  >
                    <Edit className="h-4 w-4" />
                    Edit
                  </Link>
                  <button
                    onClick={handleDelete}
                    disabled={isDeleting}
                    className="btn btn-outline border-red-300 text-red-600 flex items-center gap-2 disabled:opacity-50"
                  >
                    {isDeleting ? (
                      <Loader className="h-4 w-4 animate-spin" />
                    ) : (
                      <Trash2 className="h-4 w-4" />
                    )}
                    Delete
                  </button>
                </div>
              )}
            </div>

            {/* Key Information Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
              <div className="flex items-center gap-3 p-4 bg-gray-50 rounded-lg">
                <Calendar className="h-6 w-6 text-primary" />
                <div>
                  <p className="text-sm text-gray-600">Date</p>
                  <p className="font-semibold">{formatDate(currentEvent.start_time)}</p>
                </div>
              </div>

              <div className="flex items-center gap-3 p-4 bg-gray-50 rounded-lg">
                <Clock className="h-6 w-6 text-primary" />
                <div>
                  <p className="text-sm text-gray-600">Time</p>
                  <p className="font-semibold">{formatTime(currentEvent.start_time)}</p>
                  {currentEvent.end_time && (
                    <p className="text-sm text-gray-600">to {formatTime(currentEvent.end_time)}</p>
                  )}
                </div>
              </div>

              <div className="flex items-center gap-3 p-4 bg-gray-50 rounded-lg">
                <MapPin className="h-6 w-6 text-primary" />
                <div>
                  <p className="text-sm text-gray-600">Location</p>
                  <p className="font-semibold">{currentEvent.location || 'TBD'}</p>
                </div>
              </div>

              <div className="flex items-center gap-3 p-4 bg-gray-50 rounded-lg">
                <DollarSign className="h-6 w-6 text-primary" />
                <div>
                  <p className="text-sm text-gray-600">Price</p>
                  <p className="font-semibold">${currentEvent.price || 'Free'}</p>
                </div>
              </div>
            </div>

            {/* Error Message */}
            {error && (
              <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg animate-fade-in-up">
                <div className="flex items-center text-red-700">
                  <AlertCircle className="h-5 w-5 mr-2" />
                  <span>{error}</span>
                </div>
              </div>
            )}

            {/* Registration Section */}
            <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 p-6 bg-primary bg-opacity-5 rounded-lg">
              <div>
                <h3 className="text-lg font-semibold text-secondary mb-2">
                  Ready to join this event?
                </h3>
                <p className="text-gray-600">Register now to secure your spot!</p>
              </div>

              {isRegistered ? (
                <div className="flex flex-col sm:flex-row gap-3">
                  <div className="flex items-center text-green-600 bg-green-50 p-3 rounded-lg">
                    <CheckCircle className="h-5 w-5 mr-2" />
                    <span>You are registered for this event!</span>
                  </div>
                  <div className="flex gap-3">
                    <button
                      onClick={handleViewTickets}
                      className="btn btn-primary flex items-center gap-2"
                    >
                      <Ticket className="h-4 w-4" />
                      View My Tickets
                    </button>
                    <button
                      onClick={handleCancelRegistration}
                      disabled={loading}
                      className="btn btn-outline border-gray-300 text-gray-700"
                    >
                      {loading ? 'Cancelling...' : 'Cancel Registration'}
                    </button>
                  </div>
                </div>
              ) : (
                <div className="flex flex-col sm:flex-row gap-3">
                  <button
                    onClick={() => setShowRegistrationForm(true)}
                    disabled={
                      !user || isPastEvent() || isRegistrationClosed() || getAvailableSpots() === 0
                    }
                    className="btn btn-secondary py-3 px-6"
                  >
                    {!user
                      ? 'Sign in to Register'
                      : isPastEvent()
                      ? 'Event Ended'
                      : isRegistrationClosed()
                      ? 'Registration Closed'
                      : getAvailableSpots() === 0
                      ? 'Event Full'
                      : 'Register Now'}
                  </button>
                  <button
                    onClick={handleViewTickets}
                    className="btn btn-outline border-gray-300 text-gray-700 py-3 px-6 flex items-center gap-2"
                  >
                    <Ticket className="h-4 w-4" />
                    View My Tickets
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Event Details */}
        <div className="grid lg:grid-cols-3 gap-8">
          {/* Main Content */}
          <div className="lg:col-span-2 space-y-8">
            {/* Agenda */}
            {currentEvent.agenda && (
              <div className="card p-6 animate-fade-in-up">
                <h2 className="text-2xl font-semibold text-secondary mb-4">Event Agenda</h2>
                <div className="prose max-w-none">
                  <p className="text-gray-700 whitespace-pre-wrap">{currentEvent.agenda}</p>
                </div>
              </div>
            )}

            {/* Full Description */}
            <div className="card p-6 animate-fade-in-up">
              <h2 className="text-2xl font-semibold text-secondary mb-4">About This Event</h2>
              <div className="prose max-w-none">
                <p className="text-gray-700 leading-relaxed">{currentEvent.description}</p>
              </div>
            </div>

            {/* Quick Actions Card */}
            <div className="card p-6 animate-fade-in-up">
              <h2 className="text-2xl font-semibold text-secondary mb-4">Quick Actions</h2>
              <div className="grid md:grid-cols-2 gap-4">
                <button
                  onClick={handleViewTickets}
                  className="btn btn-outline border-gray-300 text-gray-700 py-4 flex items-center justify-center space-x-3 hover:bg-gray-50"
                >
                  <Ticket className="h-6 w-6" />
                  <div className="text-left">
                    <div className="font-semibold">View Tickets</div>
                    <div className="text-sm text-gray-600">Check your event tickets</div>
                  </div>
                </button>

                <Link
                  to="/events"
                  className="btn btn-outline border-gray-300 text-gray-700 py-4 flex items-center justify-center space-x-3 hover:bg-gray-50"
                >
                  <Calendar className="h-6 w-6" />
                  <div className="text-left">
                    <div className="font-semibold">Browse Events</div>
                    <div className="text-sm text-gray-600">Find more events</div>
                  </div>
                </Link>
              </div>
            </div>

            {/* Organizer */}
            <div className="card p-6 animate-fade-in-up">
              <h2 className="text-2xl font-semibold text-secondary mb-4">Organizer</h2>
              <div className="flex items-center space-x-4">
                <div className="w-16 h-16 bg-primary rounded-full flex items-center justify-center text-white font-semibold text-xl">
                  {currentEvent.organizer?.name?.charAt(0) || 'O'}
                </div>
                <div>
                  <h3 className="font-semibold text-gray-900">
                    {currentEvent.organizer?.name || 'Event Organizer'}
                  </h3>
                  <p className="text-gray-600">
                    {currentEvent.organizer?.bio || 'Professional event organizer'}
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Sidebar */}
          <div className="space-y-6">
            {isOrganizer && <RsvpStats eventId={event.id} />}
            {/* Registration Form Modal */}
            {showRegistrationForm && (
              <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50 animate-fade-in-up">
                <div className="bg-white rounded-lg max-w-md w-full p-6 animate-bounce-in">
                  <h3 className="text-xl font-semibold text-secondary mb-4">
                    Register for {currentEvent.title}
                  </h3>

                  <form onSubmit={handleRegister} className="space-y-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Ticket Type
                      </label>
                      <select
                        value={registrationData.ticketType}
                        onChange={(e) =>
                          setRegistrationData({ ...registrationData, ticketType: e.target.value })
                        }
                        className="form-control"
                      >
                        <option value="general">
                          General Admission - ${currentEvent.price || 'Free'}
                        </option>
                        <option value="vip">VIP Pass - ${(currentEvent.price || 0) * 2}</option>
                        <option value="student">
                          Student Ticket - ${((currentEvent.price || 0) * 0.5).toFixed(2)}
                        </option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Quantity
                      </label>
                      <input
                        type="number"
                        min="1"
                        max="10"
                        value={registrationData.quantity}
                        onChange={(e) =>
                          setRegistrationData({
                            ...registrationData,
                            quantity: parseInt(e.target.value),
                          })
                        }
                        className="form-control"
                      />
                    </div>

                    {currentEvent?.price > 0 && (
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          M-Pesa Phone Number
                        </label>
                        <input
                          type="tel"
                          placeholder="07XX XXX XXX"
                          value={registrationData.phoneNumber}
                          onChange={(e) =>
                            setRegistrationData({
                              ...registrationData,
                              phoneNumber: e.target.value,
                            })
                          }
                          className="form-control"
                        />
                        <p className="text-xs text-gray-500 mt-1">
                          You'll receive a payment request on this number
                        </p>
                      </div>
                    )}

                    {currentEvent?.price > 0 && (
                      <div className="p-3 bg-blue-50 rounded-lg">
                        <div className="flex justify-between text-sm">
                          <span>Total Amount:</span>
                          <span className="font-semibold">KES {calculateTotalAmount()}</span>
                        </div>
                      </div>
                    )}

                    <div className="flex space-x-3">
                      <button
                        type="button"
                        onClick={() => {
                          setShowRegistrationForm(false)
                          setShowMpesaPayment(false)
                        }}
                        className="btn btn-outline border-gray-300 text-gray-700 flex-1"
                      >
                        Cancel
                      </button>
                      <button type="submit" disabled={loading} className="btn btn-secondary flex-1">
                        {currentEvent?.price > 0 ? 'Pay with M-Pesa' : 'Complete Registration'}
                      </button>
                    </div>
                  </form>
                </div>
              </div>
            )}

            {/* M-Pesa Payment Modal */}
            {showMpesaPayment && (
              <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
                <div className="bg-white rounded-lg max-w-sm w-full p-6 animate-bounce-in">
                  <div className="text-center mb-6">
                    <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
                      <Smartphone className="h-8 w-8 text-green-600" />
                    </div>
                    <h3 className="text-xl font-semibold text-gray-900">M-Pesa Payment</h3>
                    <p className="text-gray-600">Complete payment on your phone</p>
                  </div>

                  <div className="space-y-4 mb-6">
                    <div className="flex justify-between">
                      <span>Amount:</span>
                      <span className="font-semibold">KES {calculateTotalAmount()}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Phone:</span>
                      <span className="font-semibold">{registrationData.phoneNumber}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Service:</span>
                      <span className="font-semibold">Lipa Na M-Pesa</span>
                    </div>
                  </div>

                  {/* Payment Status Animation */}
                  {paymentProcessing && (
                    <div className="mb-6 p-4 bg-blue-50 rounded-lg">
                      <div className="flex items-center justify-center space-x-3">
                        <div
                          className={`w-3 h-3 rounded-full ${
                            paymentStatus === 'completed'
                              ? 'bg-green-500'
                              : paymentStatus === 'failed'
                              ? 'bg-red-500'
                              : 'bg-blue-500'
                          } animate-pulse`}
                        ></div>
                        <span className="text-sm font-medium">
                          {paymentStatus === 'initiating' && 'Initiating payment...'}
                          {paymentStatus === 'stk_sent' && 'STK Push sent to your phone'}
                          {paymentStatus === 'processing' && 'Processing payment...'}
                          {paymentStatus === 'completed' && 'Payment successful!'}
                          {paymentStatus === 'failed' && 'Payment failed'}
                        </span>
                      </div>

                      {paymentStatus === 'stk_sent' && (
                        <div className="mt-3 p-3 bg-yellow-50 rounded border border-yellow-200">
                          <p className="text-xs text-yellow-800 text-center">
                            💡 Simulated: Enter any PIN to continue
                          </p>
                        </div>
                      )}
                    </div>
                  )}

                  {paymentStatus === 'completed' ? (
                    <div className="text-center">
                      <CheckCircle className="h-12 w-12 text-green-500 mx-auto mb-3" />
                      <p className="text-green-600 font-medium mb-4">Payment Successful!</p>
                      <button
                        onClick={() => setShowMpesaPayment(false)}
                        className="btn btn-primary w-full"
                      >
                        Continue to Event
                      </button>
                    </div>
                  ) : paymentStatus === 'failed' ? (
                    <div className="text-center">
                      <AlertCircle className="h-12 w-12 text-red-500 mx-auto mb-3" />
                      <p className="text-red-600 font-medium mb-4">Payment Failed</p>
                      <div className="flex space-x-2">
                        <button
                          onClick={() => setShowMpesaPayment(false)}
                          className="btn btn-outline flex-1"
                        >
                          Cancel
                        </button>
                        <button onClick={handleMpesaPayment} className="btn btn-secondary flex-1">
                          Try Again
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      <button
                        onClick={handleMpesaPayment}
                        disabled={paymentProcessing}
                        className="btn btn-secondary w-full flex items-center justify-center gap-2"
                      >
                        {paymentProcessing ? (
                          <>
                            <Loader className="h-4 w-4 animate-spin" />
                            Processing...
                          </>
                        ) : (
                          <>
                            <Zap className="h-4 w-4" />
                            Initiate M-Pesa Payment
                          </>
                        )}
                      </button>
                      <button
                        onClick={() => setShowMpesaPayment(false)}
                        className="btn btn-outline w-full"
                      >
                        Cancel Payment
                      </button>
                    </div>
                  )}

                  {/* Security Notice */}
                  <div className="mt-4 p-3 bg-gray-50 rounded-lg">
                    <div className="flex items-center gap-2 text-xs text-gray-600">
                      <Shield className="h-3 w-3" />
                      <span>Secure payment powered by M-Pesa</span>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Event Stats */}
            <div className="card p-6 animate-fade-in-up">
              <h3 className="font-semibold text-gray-900 mb-4">Event Details</h3>
              <div className="space-y-3 text-sm">
                <div className="flex justify-between">
                  <span className="text-gray-600">Capacity:</span>
                  <span className="font-semibold">
                    {currentEvent.capacity || 'Unlimited'} spots
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Available:</span>
                  <span className="font-semibold text-green-600">
                    {getAvailableSpots()} spots left
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Registration Deadline:</span>
                  <span className="font-semibold">
                    {currentEvent.registration_deadline
                      ? formatDate(currentEvent.registration_deadline)
                      : 'Until full'}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Approval Required:</span>
                  <span className="font-semibold">
                    {currentEvent.require_approval ? 'Yes' : 'No'}
                  </span>
                </div>
              </div>
            </div>

            {/* Enhanced Share Event */}
            <div className="card p-6 animate-fade-in-up">
              <h3 className="font-semibold text-gray-900 mb-4">Share this event</h3>
              <div className="relative">
                <button
                  onClick={() => setShowShareMenu(!showShareMenu)}
                  className="w-full btn btn-outline border-gray-300 text-gray-700 py-3 flex items-center justify-center gap-2"
                >
                  <Share2 className="h-4 w-4" />
                  Share Event
                </button>

                {showShareMenu && (
                  <div className="absolute top-full left-0 right-0 mt-2 bg-white border border-gray-200 rounded-lg shadow-lg z-10 animate-fade-in-up">
                    <div className="p-3 grid grid-cols-2 gap-2">
                      <button
                        onClick={() => handleShare('facebook')}
                        className="flex items-center gap-2 p-3 hover:bg-blue-50 rounded-lg text-blue-600"
                      >
                        <Facebook className="h-4 w-4" />
                        Facebook
                      </button>
                      <button
                        onClick={() => handleShare('twitter')}
                        className="flex items-center gap-2 p-3 hover:bg-blue-50 rounded-lg text-blue-400"
                      >
                        <Twitter className="h-4 w-4" />
                        Twitter
                      </button>
                      <button
                        onClick={() => handleShare('copy')}
                        className="flex items-center gap-2 p-3 hover:bg-gray-50 rounded-lg text-gray-600"
                      >
                        <Link2 className="h-4 w-4" />
                        Copy Link
                      </button>
                      <button
                        onClick={() => handleShare('email')}
                        className="flex items-center gap-2 p-3 hover:bg-gray-50 rounded-lg text-gray-600"
                      >
                        <Mail className="h-4 w-4" />
                        Email
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Tags */}
            {currentEvent.tags && (
              <div className="card p-6 animate-fade-in-up">
                <h3 className="font-semibold text-gray-900 mb-4">Tags</h3>
                <div className="flex flex-wrap gap-2">
                  {currentEvent.tags.split(',').map((tag, index) => (
                    <span
                      key={index}
                      className="px-3 py-1 bg-gray-100 text-gray-700 rounded-full text-sm"
                    >
                      {tag.trim()}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

export default EventDetails
