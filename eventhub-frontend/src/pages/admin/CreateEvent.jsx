import React, { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useEvents } from '../../contexts/EventContext'
import {
  ArrowLeft,
  Calendar,
  MapPin,
  Users,
  DollarSign,
  Tag,
  Clock,
  Plus,
  X,
  Upload,
} from 'lucide-react'

const CreateEvent = () => {
  const navigate = useNavigate()
  const { createEvent } = useEvents()
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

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

  const [ticketTypes, setTicketTypes] = useState([
    {
      type: 'General Admission',
      price: '',
      description: '',
      quantity: '',
      salesEndDate: '',
    },
  ])

  const handleInputChange = (e) => {
    const { name, value, type, checked } = e.target
    setFormData((prev) => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value,
    }))
  }

  const handleTicketTypeChange = (index, field, value) => {
    const updatedTickets = [...ticketTypes]
    updatedTickets[index][field] = value
    setTicketTypes(updatedTickets)
  }

  const addTicketType = () => {
    setTicketTypes([
      ...ticketTypes,
      {
        type: '',
        price: '',
        description: '',
        quantity: '',
        salesEndDate: '',
      },
    ])
  }

  const removeTicketType = (index) => {
    if (ticketTypes.length > 1) {
      setTicketTypes(ticketTypes.filter((_, i) => i !== index))
    }
  }

const handleSubmit = async (e) => {
  e.preventDefault()
  setLoading(true)
  setError('')

  try {
    // Combine date and time into ISO strings for backend
    const start_time =
      formData.date && formData.time ? `${formData.date}T${formData.time}:00` : null

    const end_time =
      formData.date && formData.endTime ? `${formData.date}T${formData.endTime}:00` : null

    const eventData = {
      title: formData.title,
      description: formData.description,
      category: formData.category,
      location: formData.location,
      capacity: parseInt(formData.capacity) || null,
      price: parseFloat(formData.price) || 0,
      start_time: start_time,
      end_time: end_time,
      registrationDeadline: formData.registrationDeadline || null,
      isFeatured: formData.isFeatured,
      requireApproval: formData.requireApproval,
      tags: formData.tags
        .split(',')
        .map((tag) => tag.trim())
        .filter((tag) => tag),
      ticketTypes: ticketTypes.filter((ticket) => ticket.type && ticket.price),
    }

    const result = await createEvent(eventData)
    if (result.success) {
      navigate('/admin/events')
    } else {
      setError(result.error || 'Failed to create event')
    }
  } catch (error) {
    setError('An unexpected error occurred: ' + error.message)
  } finally {
    setLoading(false)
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

  return (
    <div className="min-h-screen py-8">
      <div className="container mx-auto px-4 max-w-4xl">
        {/* Header */}
        <div className="flex items-center justify-between mb-8 animate-fade-in-up">
          <div className="flex items-center space-x-4">
            <button
              onClick={() => navigate('/admin')}
              className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
            >
              <ArrowLeft className="h-5 w-5" />
            </button>
            <div>
              <h1 className="text-3xl font-bold text-secondary">Create New Event</h1>
              <p className="text-gray-600">Add a new event to your platform</p>
            </div>
          </div>
        </div>

        {/* Error Message */}
        {error && (
          <div className="bg-red-50 border border-red-200 rounded-lg p-4 mb-6 animate-fade-in-up">
            <p className="text-red-700">{error}</p>
          </div>
        )}

        {/* Event Form */}
        <form onSubmit={handleSubmit} className="space-y-8 animate-fade-in-up">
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

          {/* Date & Time */}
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

          {/* Ticket Options */}
          <div className="card p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-semibold text-secondary">Ticket Options</h2>
              <button
                type="button"
                onClick={addTicketType}
                className="btn btn-outline border-gray-300 text-gray-700 text-sm py-2 px-3"
              >
                <Plus className="h-4 w-4 mr-1" />
                Add Ticket Type
              </button>
            </div>

            {ticketTypes.map((ticket, index) => (
              <div key={index} className="border border-gray-200 rounded-lg p-4 mb-4 last:mb-0">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="font-medium text-gray-900">Ticket Type {index + 1}</h3>
                  {ticketTypes.length > 1 && (
                    <button
                      type="button"
                      onClick={() => removeTicketType(index)}
                      className="p-1 hover:bg-red-50 rounded text-red-600"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  )}
                </div>

                <div className="grid md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Ticket Type *
                    </label>
                    <input
                      type="text"
                      value={ticket.type}
                      onChange={(e) => handleTicketTypeChange(index, 'type', e.target.value)}
                      required
                      className="form-control"
                      placeholder="e.g., General Admission"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Price ($) *
                    </label>
                    <div className="relative">
                      <DollarSign className="absolute left-3 top-1/2 transform -translate-y-1/2 h-5 w-5 text-gray-400" />
                      <input
                        type="number"
                        value={ticket.price}
                        onChange={(e) => handleTicketTypeChange(index, 'price', e.target.value)}
                        required
                        min="0"
                        step="0.01"
                        className="form-control pl-10"
                        placeholder="0.00"
                      />
                    </div>
                  </div>
                </div>

                <div className="mt-4">
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Description
                  </label>
                  <input
                    type="text"
                    value={ticket.description}
                    onChange={(e) => handleTicketTypeChange(index, 'description', e.target.value)}
                    className="form-control"
                    placeholder="What's included in this ticket?"
                  />
                </div>

                <div className="grid md:grid-cols-2 gap-4 mt-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Quantity Available
                    </label>
                    <input
                      type="number"
                      value={ticket.quantity}
                      onChange={(e) => handleTicketTypeChange(index, 'quantity', e.target.value)}
                      min="1"
                      className="form-control"
                      placeholder="How many tickets?"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Sales End Date
                    </label>
                    <input
                      type="date"
                      value={ticket.salesEndDate}
                      onChange={(e) =>
                        handleTicketTypeChange(index, 'salesEndDate', e.target.value)
                      }
                      className="form-control"
                    />
                  </div>
                </div>
              </div>
            ))}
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
              onClick={() => navigate('/admin')}
              className="btn btn-outline border-gray-300 text-gray-700 px-8"
            >
              Cancel
            </button>
            <button type="submit" disabled={loading} className="btn btn-secondary px-8">
              {loading ? 'Creating Event...' : 'Create Event'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

export default CreateEvent
