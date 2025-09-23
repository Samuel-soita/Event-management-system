import React, { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { useEvents } from '../../contexts/EventContext'
import {
  ArrowLeft,
  Calendar,
  MapPin,
  Users,
  DollarSign,
  Tag,
  Clock,
  AlertCircle,
} from 'lucide-react'

const EditEvent = () => {
  const { id } = useParams()
  const navigate = useNavigate()
  const { getEventById, updateEvent } = useEvents()
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [event, setEvent] = useState(null)

  const [formData, setFormData] = useState({
    title: '',
    description: '',
    category: '',
    date: '',
    time: '',
    endTime: '',
    location: '',
    capacity: '',
    price: '',
    registrationDeadline: '',
    tags: '',
    isFeatured: false,
    requireApproval: false,
  })

  useEffect(() => {
    const loadEvent = async () => {
      try {
        setLoading(true)
        setError('')

        console.log('Loading event with ID:', id)

        const eventData = await getEventById(id)
        console.log('Event data received:', eventData)

        if (eventData) {
          setEvent(eventData)

          // Convert ISO dates to form format
          let formattedDate = ''
          let formattedTime = ''
          let endTime = ''
          let registrationDeadline = ''

          try {
            if (eventData.start_time) {
              const eventDate = new Date(eventData.start_time)
              formattedDate = eventDate.toISOString().split('T')[0]
              formattedTime = eventDate.toTimeString().slice(0, 5)
            }

            if (eventData.end_time) {
              const endDate = new Date(eventData.end_time)
              endTime = endDate.toTimeString().slice(0, 5)
            }

            if (eventData.registration_deadline) {
              const deadlineDate = new Date(eventData.registration_deadline)
              registrationDeadline = deadlineDate.toISOString().slice(0, 16) // YYYY-MM-DDTHH:MM
            }
          } catch (dateError) {
            console.error('Error parsing dates:', dateError)
          }

          setFormData({
            title: eventData.title || '',
            description: eventData.description || '',
            category: eventData.category || '',
            date: formattedDate,
            time: formattedTime,
            endTime: endTime,
            location: eventData.location || '',
            capacity: eventData.capacity || '',
            price: eventData.price || '',
            registrationDeadline: registrationDeadline,
            tags: eventData.tags || '',
            isFeatured: eventData.is_featured || false,
            requireApproval: eventData.require_approval || false,
          })
        } else {
          setError('Event not found')
        }
      } catch (error) {
        console.error('Error loading event:', error)
        setError(error.message || 'Error loading event details')
      } finally {
        setLoading(false)
      }
    }

    if (id) {
      loadEvent()
    }
  }, [id, getEventById])

  const handleInputChange = (e) => {
    const { name, value, type, checked } = e.target
    setFormData((prev) => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value,
    }))
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setSaving(true)
    setError('')

    try {
      // Format data for backend
      const eventData = {
        title: formData.title,
        description: formData.description,
        category: formData.category,
        location: formData.location,
        capacity: formData.capacity ? parseInt(formData.capacity) : null,
        price: formData.price ? parseFloat(formData.price) : 0,
        start_time: `${formData.date}T${formData.time}:00`,
        end_time: formData.endTime ? `${formData.date}T${formData.endTime}:00` : null,
        registrationDeadline: formData.registrationDeadline || null,
        isFeatured: formData.isFeatured,
        requireApproval: formData.requireApproval,
        tags: formData.tags
          .split(',')
          .map((tag) => tag.trim())
          .filter((tag) => tag),
      }

      console.log('Submitting event data:', eventData)

      const result = await updateEvent(id, eventData)
      if (result.success) {
        navigate('/admin/events')
      } else {
        setError(result.error || 'Failed to update event')
      }
    } catch (error) {
      console.error('Error updating event:', error)
      setError('An unexpected error occurred: ' + error.message)
    } finally {
      setSaving(false)
    }
  }

  const categories = [
    { value: '', label: 'Select Category' },
    { value: 'conference', label: 'Conference' },
    { value: 'concert', label: 'Concert' },
    { value: 'workshop', label: 'Workshop' },
    { value: 'meetup', label: 'Meetup' },
    { value: 'sports', label: 'Sports' },
    { value: 'networking', label: 'Networking' },
    { value: 'seminar', label: 'Seminar' },
  ]

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-primary"></div>
      </div>
    )
  }

  if (error && !event) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <AlertCircle className="h-16 w-16 text-red-500 mx-auto mb-4" />
          <h2 className="text-2xl font-bold text-gray-900 mb-2">Error Loading Event</h2>
          <p className="text-gray-600 mb-4">{error}</p>
          <button onClick={() => navigate('/admin/events')} className="btn btn-primary">
            Back to Events
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen py-8">
      <div className="container mx-auto px-4 max-w-4xl">
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <div className="flex items-center space-x-4">
            <button
              onClick={() => navigate('/admin/events')}
              className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
            >
              <ArrowLeft className="h-5 w-5" />
            </button>
            <div>
              <h1 className="text-3xl font-bold text-secondary">Edit Event</h1>
              <p className="text-gray-600">Update event details</p>
            </div>
          </div>
        </div>

        {/* Error Message */}
        {error && (
          <div className="bg-red-50 border border-red-200 rounded-lg p-4 mb-6">
            <p className="text-red-700">{error}</p>
          </div>
        )}

        {/* Edit Form */}
        <form onSubmit={handleSubmit} className="space-y-8">
          {/* Basic Information */}
          <div className="card p-6">
            <h2 className="text-xl font-semibold text-secondary mb-4">Basic Information</h2>

            <div className="grid md:grid-cols-2 gap-6">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Event Title *
                </label>
                <input
                  type="text"
                  name="title"
                  value={formData.title}
                  onChange={handleInputChange}
                  required
                  className="form-control"
                  placeholder="Enter event title"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Category *</label>
                <select
                  name="category"
                  value={formData.category}
                  onChange={handleInputChange}
                  required
                  className="form-control"
                >
                  {categories.map((cat) => (
                    <option key={cat.value} value={cat.value}>
                      {cat.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="mt-6">
              <label className="block text-sm font-medium text-gray-700 mb-2">Description *</label>
              <textarea
                name="description"
                value={formData.description}
                onChange={handleInputChange}
                required
                rows={4}
                className="form-control"
                placeholder="Describe your event in detail..."
              />
            </div>
          </div>

          {/* Date & Time Section */}
          <div className="card p-6">
            <h2 className="text-xl font-semibold text-secondary mb-4">Date & Time</h2>

            <div className="grid md:grid-cols-2 gap-6">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Event Date *</label>
                <div className="relative">
                  <Calendar className="absolute left-3 top-1/2 transform -translate-y-1/2 h-5 w-5 text-gray-400" />
                  <input
                    type="date"
                    name="date"
                    value={formData.date}
                    onChange={handleInputChange}
                    required
                    className="form-control pl-10"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Start Time *
                  </label>
                  <div className="relative">
                    <Clock className="absolute left-3 top-1/2 transform -translate-y-1/2 h-5 w-5 text-gray-400" />
                    <input
                      type="time"
                      name="time"
                      value={formData.time}
                      onChange={handleInputChange}
                      required
                      className="form-control pl-10"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">End Time</label>
                  <div className="relative">
                    <Clock className="absolute left-3 top-1/2 transform -translate-y-1/2 h-5 w-5 text-gray-400" />
                    <input
                      type="time"
                      name="endTime"
                      value={formData.endTime}
                      onChange={handleInputChange}
                      className="form-control pl-10"
                    />
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Location & Capacity */}
          <div className="card p-6">
            <h2 className="text-xl font-semibold text-secondary mb-4">Location & Capacity</h2>

            <div className="grid md:grid-cols-2 gap-6">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Location *</label>
                <div className="relative">
                  <MapPin className="absolute left-3 top-1/2 transform -translate-y-1/2 h-5 w-5 text-gray-400" />
                  <input
                    type="text"
                    name="location"
                    value={formData.location}
                    onChange={handleInputChange}
                    required
                    className="form-control pl-10"
                    placeholder="Enter event location"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Capacity</label>
                <div className="relative">
                  <Users className="absolute left-3 top-1/2 transform -translate-y-1/2 h-5 w-5 text-gray-400" />
                  <input
                    type="number"
                    name="capacity"
                    value={formData.capacity}
                    onChange={handleInputChange}
                    min="1"
                    className="form-control pl-10"
                    placeholder="Maximum attendees"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Additional Settings */}
          <div className="card p-6">
            <h2 className="text-xl font-semibold text-secondary mb-4">Additional Settings</h2>

            <div className="grid md:grid-cols-2 gap-6">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Registration Deadline
                </label>
                <input
                  type="datetime-local"
                  name="registrationDeadline"
                  value={formData.registrationDeadline}
                  onChange={handleInputChange}
                  className="form-control"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Tags</label>
                <div className="relative">
                  <Tag className="absolute left-3 top-1/2 transform -translate-y-1/2 h-5 w-5 text-gray-400" />
                  <input
                    type="text"
                    name="tags"
                    value={formData.tags}
                    onChange={handleInputChange}
                    className="form-control pl-10"
                    placeholder="tech, conference, innovation"
                  />
                </div>
              </div>
            </div>

            <div className="mt-6 space-y-4">
              <label className="flex items-center">
                <input
                  type="checkbox"
                  name="isFeatured"
                  checked={formData.isFeatured}
                  onChange={handleInputChange}
                  className="rounded border-gray-300 text-primary focus:ring-primary"
                />
                <span className="ml-2 text-sm text-gray-700">
                  Feature this event on the homepage
                </span>
              </label>

              <label className="flex items-center">
                <input
                  type="checkbox"
                  name="requireApproval"
                  checked={formData.requireApproval}
                  onChange={handleInputChange}
                  className="rounded border-gray-300 text-primary focus:ring-primary"
                />
                <span className="ml-2 text-sm text-gray-700">
                  Require approval for registrations
                </span>
              </label>
            </div>
          </div>

          {/* Form Actions */}
          <div className="flex justify-end space-x-4">
            <button
              type="button"
              onClick={() => navigate('/admin/events')}
              className="btn btn-outline border-gray-300 text-gray-700 px-8"
              disabled={saving}
            >
              Cancel
            </button>
            <button 
              type="submit" 
              disabled={saving} 
              className="btn btn-secondary px-8"
            >
              {saving ? 'Updating Event...' : 'Update Event'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

export default EditEvent
