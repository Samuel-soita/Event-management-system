import React, { useState, useEffect } from 'react'
import { useParams, useNavigate, Link } from 'react-router-dom'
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
} from 'lucide-react'

const EventDetails = () => {
  const { id } = useParams()
  const navigate = useNavigate()
  const { user } = useAuth()
  const { getEventById } = useEvents()

  const [event, setEvent] = useState(null)
  const [isRegistered, setIsRegistered] = useState(false)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [showRegistrationForm, setShowRegistrationForm] = useState(false)
  const [registrationData, setRegistrationData] = useState({
    ticketType: 'general',
    quantity: 1,
    dietaryPreferences: '',
    notes: '',
  })

  useEffect(() => {
    // Simulate API call
    setTimeout(() => {
      const foundEvent = getEventById(parseInt(id))
      if (foundEvent) {
        setEvent(foundEvent)
        setIsRegistered(foundEvent.attendees?.includes(user?.id) || false)
      } else {
        setError('Event not found')
      }
      setLoading(false)
    }, 1000)
  }, [id, user])

  const handleRegister = async (e) => {
    e.preventDefault()
    // Simulate registration
    setLoading(true)
    setTimeout(() => {
      setIsRegistered(true)
      setShowRegistrationForm(false)
      setLoading(false)
    }, 2000)
  }

  const handleCancelRegistration = async () => {
    setLoading(true)
    setTimeout(() => {
      setIsRegistered(false)
      setLoading(false)
    }, 1000)
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-primary"></div>
      </div>
    )
  }

  if (error) {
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

  if (!event) return null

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

        {/* Event Header */}
        <div className="card p-8 mb-8 animate-fade-in-up">
          <div className="grid md:grid-cols-2 gap-8">
            <div className="aspect-video bg-gradient-to-r from-primary to-secondary rounded-lg flex items-center justify-center text-white text-6xl">
              <Tag />
            </div>

            <div>
              <div className="flex items-center justify-between mb-4">
                <span
                  className={`px-3 py-1 rounded-full text-sm font-semibold ${getCategoryColor(
                    event.category,
                  )} text-white`}
                >
                  {event.category}
                </span>
                <div className="flex space-x-2">
                  <button className="p-2 hover:bg-gray-100 rounded-lg transition-colors">
                    <Heart className="h-5 w-5 text-gray-600" />
                  </button>
                  <button className="p-2 hover:bg-gray-100 rounded-lg transition-colors">
                    <Share2 className="h-5 w-5 text-gray-600" />
                  </button>
                </div>
              </div>

              <h1 className="text-3xl font-bold text-secondary mb-4">{event.title}</h1>

              <div className="space-y-3 mb-6">
                <div className="flex items-center text-gray-600">
                  <Calendar className="h-5 w-5 mr-3" />
                  <span>
                    {new Date(event.date).toLocaleDateString('en-US', {
                      weekday: 'long',
                      year: 'numeric',
                      month: 'long',
                      day: 'numeric',
                    })}
                  </span>
                </div>
                <div className="flex items-center text-gray-600">
                  <Clock className="h-5 w-5 mr-3" />
                  <span>{event.time || 'All day'}</span>
                </div>
                <div className="flex items-center text-gray-600">
                  <MapPin className="h-5 w-5 mr-3" />
                  <span>{event.location}</span>
                </div>
                <div className="flex items-center text-gray-600">
                  <Users className="h-5 w-5 mr-3" />
                  <span>{event.attendees} people attending</span>
                </div>
                <div className="flex items-center text-gray-600">
                  <Ticket className="h-5 w-5 mr-3" />
                  <span className="text-2xl font-bold text-primary">${event.price}</span>
                </div>
              </div>

              {isRegistered ? (
                <div className="space-y-4">
                  <div className="flex items-center text-green-600 bg-green-50 p-4 rounded-lg">
                    <CheckCircle className="h-5 w-5 mr-2" />
                    <span>You are registered for this event!</span>
                  </div>
                  <div className="flex space-x-3">
                    <Link to="/tickets" className="btn btn-primary flex-1">
                      View Ticket
                    </Link>
                    <button
                      onClick={handleCancelRegistration}
                      disabled={loading}
                      className="btn btn-outline border-gray-300 text-gray-700 flex-1"
                    >
                      {loading ? 'Cancelling...' : 'Cancel Registration'}
                    </button>
                  </div>
                </div>
              ) : (
                <button
                  onClick={() => setShowRegistrationForm(true)}
                  disabled={!user}
                  className="btn btn-secondary w-full py-3"
                >
                  {user ? 'Register Now' : 'Sign in to Register'}
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Event Details */}
        <div className="grid lg:grid-cols-3 gap-8">
          {/* Main Content */}
          <div className="lg:col-span-2 space-y-8">
            {/* Description */}
            <div className="card p-6 animate-fade-in-up">
              <h2 className="text-2xl font-semibold text-secondary mb-4">About this event</h2>
              <p className="text-gray-700 leading-relaxed">{event.description}</p>
            </div>

            {/* Agenda */}
            {event.agenda && (
              <div className="card p-6 animate-fade-in-up">
                <h2 className="text-2xl font-semibold text-secondary mb-4">Event Agenda</h2>
                <div className="space-y-4">
                  {event.agenda.map((item, index) => (
                    <div
                      key={index}
                      className="flex items-start space-x-4 p-4 bg-gray-50 rounded-lg"
                    >
                      <div className="bg-primary text-white px-3 py-1 rounded-full text-sm font-semibold min-w-[100px] text-center">
                        {item.time}
                      </div>
                      <div>
                        <h3 className="font-semibold text-gray-900">{item.title}</h3>
                        <p className="text-gray-600 text-sm">{item.description}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Organizer */}
            <div className="card p-6 animate-fade-in-up">
              <h2 className="text-2xl font-semibold text-secondary mb-4">Organizer</h2>
              <div className="flex items-center space-x-4">
                <div className="w-16 h-16 bg-primary rounded-full flex items-center justify-center text-white font-semibold text-xl">
                  {event.organizer?.name?.charAt(0) || 'O'}
                </div>
                <div>
                  <h3 className="font-semibold text-gray-900">
                    {event.organizer?.name || 'Event Organizer'}
                  </h3>
                  <p className="text-gray-600">
                    {event.organizer?.bio || 'Professional event organizer'}
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Sidebar */}
          <div className="space-y-6">
            {/* Registration Form Modal */}
            {showRegistrationForm && (
              <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50 animate-fade-in-up">
                <div className="bg-white rounded-lg max-w-md w-full p-6 animate-bounce-in">
                  <h3 className="text-xl font-semibold text-secondary mb-4">
                    Register for {event.title}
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
                        <option value="general">General Admission - ${event.price}</option>
                        <option value="vip">VIP Pass - ${event.price * 2}</option>
                        <option value="student">Student Ticket - ${event.price * 0.5}</option>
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

                    <div className="flex space-x-3">
                      <button
                        type="button"
                        onClick={() => setShowRegistrationForm(false)}
                        className="btn btn-outline border-gray-300 text-gray-700 flex-1"
                      >
                        Cancel
                      </button>
                      <button type="submit" disabled={loading} className="btn btn-secondary flex-1">
                        {loading ? 'Registering...' : 'Complete Registration'}
                      </button>
                    </div>
                  </form>
                </div>
              </div>
            )}

            {/* Event Stats */}
            <div className="card p-6 animate-fade-in-up">
              <h3 className="font-semibold text-gray-900 mb-4">Event Details</h3>
              <div className="space-y-3 text-sm">
                <div className="flex justify-between">
                  <span className="text-gray-600">Capacity:</span>
                  <span className="font-semibold">{event.capacity || 'Unlimited'} spots</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Available:</span>
                  <span className="font-semibold text-green-600">
                    {event.capacity ? event.capacity - event.attendees : 'Unlimited'} spots left
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Registration Deadline:</span>
                  <span className="font-semibold">
                    {event.registrationDeadline
                      ? new Date(event.registrationDeadline).toLocaleDateString()
                      : 'Until full'}
                  </span>
                </div>
              </div>
            </div>

            {/* Share Event */}
            <div className="card p-6 animate-fade-in-up">
              <h3 className="font-semibold text-gray-900 mb-4">Share this event</h3>
              <div className="flex space-x-2">
                <button className="flex-1 btn btn-outline border-gray-300 text-gray-700 text-sm py-2">
                  <Share2 className="h-4 w-4 inline mr-1" />
                  Share
                </button>
                <button className="flex-1 btn btn-outline border-gray-300 text-gray-700 text-sm py-2">
                  <User className="h-4 w-4 inline mr-1" />
                  Invite
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

export default EventDetails
