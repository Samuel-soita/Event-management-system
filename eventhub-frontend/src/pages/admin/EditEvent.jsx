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
      <div className="min-h-screen bg-slate-950 flex flex-col items-center justify-center relative overflow-hidden">
        <div className="absolute top-0 right-0 w-[800px] h-[800px] bg-primary/10 rounded-full blur-[160px] opacity-40 animate-pulse pointer-events-none" />
        <div className="relative">
          <div className="w-32 h-32 border-4 border-white/5 border-t-primary rounded-full animate-spin" />
          <div className="absolute inset-0 flex items-center justify-center">
            <div className="w-16 h-16 bg-primary/10 rounded-full animate-pulse shadow-3xl shadow-primary/20" />
          </div>
        </div>
        <p className="mt-12 text-primary font-black uppercase tracking-[0.5em] text-[10px] animate-pulse italic">Synchronizing Event Data...</p>
      </div>
    )
  }

  if (error && !event) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center p-8 relative overflow-hidden">
        <div className="absolute inset-0 bg-rose-500/5 blur-[160px] opacity-20" />
        <div className="bg-white/[0.03] backdrop-blur-3xl border border-white/10 rounded-[4rem] p-16 max-w-lg w-full text-center shadow-3xl relative z-10 overflow-hidden">
          <div className="absolute top-0 right-0 w-64 h-64 bg-rose-500/10 rounded-full blur-[80px] -mr-32 -mt-32" />
          <div className="w-24 h-24 bg-rose-500/10 rounded-[2.5rem] flex items-center justify-center mx-auto mb-10 border border-rose-500/20 shadow-3xl">
            <AlertCircle className="h-10 w-10 text-rose-500" />
          </div>
          <h2 className="text-4xl font-black text-white mb-6 uppercase italic tracking-tighter">Connection Failure</h2>
          <p className="text-slate-500 font-black uppercase tracking-[0.3em] text-[10px] mb-12 leading-relaxed italic">{error}</p>
          <button
            onClick={() => navigate('/admin/events')}
            className="w-full py-6 bg-white text-secondary font-black rounded-3xl hover:bg-primary hover:text-white transition-all shadow-3xl active:scale-[0.95] uppercase tracking-[0.4em] text-[10px] italic"
          >
            Return to Dashboard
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

      <div className="container mx-auto px-4 max-w-4xl relative z-10">
        {/* Header */}
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-10 mb-20 animate-fade-in-up">
          <div className="flex items-center space-x-8">
            <button
              onClick={() => navigate('/admin/events')}
              className="w-16 h-16 bg-white/[0.03] border border-white/10 rounded-[1.5rem] flex items-center justify-center text-white hover:bg-primary hover:border-primary transition-all active:scale-[0.85] shadow-3xl group"
            >
              <ArrowLeft className="h-6 w-6 group-hover:-translate-x-1 transition-transform" />
            </button>
            <div>
              <div className="flex items-center space-x-4 mb-4">
                <div className="h-[2px] w-12 bg-primary rounded-full" />
                <span className="text-primary font-black uppercase tracking-[0.5em] text-[10px] italic">Event Configuration</span>
              </div>
              <h1 className="text-5xl md:text-7xl font-black text-white tracking-tighter uppercase italic leading-none">Modify <span className="text-transparent bg-clip-text bg-gradient-to-r from-primary to-white">Event</span></h1>
              <p className="text-slate-600 mt-6 font-black uppercase tracking-[0.3em] text-[10px]">Updating parameters for <span className="text-white italic">"{event?.title}"</span></p>
            </div>
          </div>
        </div>

        {/* Error Message */}
        {error && (
          <div className="bg-rose-500/10 border border-rose-500/20 backdrop-blur-3xl rounded-[2.5rem] p-8 mb-12 animate-shake text-center shadow-3xl">
            <p className="text-rose-400 font-black uppercase tracking-[0.4em] text-[10px] italic">{error}</p>
          </div>
        )}

        {/* Edit Form */}
        <form onSubmit={handleSubmit} className="space-y-10 animate-fade-in-up">
          {/* Basic Information */}
          <div className="bg-white/[0.03] backdrop-blur-3xl border border-white/10 p-12 md:p-16 rounded-[4rem] shadow-3xl group/container relative overflow-hidden">
            <div className="absolute top-0 right-0 w-64 h-64 bg-primary/5 rounded-full blur-[80px] -mr-32 -mt-32 transition-all group-hover/container:bg-primary/10" />
            <h2 className="text-2xl font-black text-white mb-12 tracking-tighter flex items-center uppercase italic relative z-10">
              <span className="w-2 h-10 bg-primary rounded-full mr-6" />
              Basic Information
            </h2>

            <div className="grid md:grid-cols-2 gap-10 relative z-10">
              <div className="group">
                <label className="block text-[10px] font-black text-slate-700 uppercase tracking-[0.4em] mb-4 ml-4 italic group-focus-within:text-primary transition-colors">Event Title</label>
                <input
                  type="text"
                  name="title"
                  value={formData.title}
                  onChange={handleInputChange}
                  required
                  className="w-full bg-white/[0.02] border border-white/5 rounded-2xl py-6 px-8 text-white placeholder-slate-800 font-black text-[10px] uppercase tracking-[0.4em] focus:ring-4 focus:ring-primary/20 outline-none transition-all italic group-hover:border-white/20 shadow-3xl"
                  placeholder="ENTER EVENT TITLE..."
                />
              </div>

              <div className="group">
                <label className="block text-[10px] font-black text-slate-700 uppercase tracking-[0.4em] mb-4 ml-4 italic group-focus-within:text-primary transition-colors">Event Category</label>
                <div className="relative">
                  <select
                    name="category"
                    value={formData.category}
                    onChange={handleInputChange}
                    required
                    className="w-full bg-white/[0.02] border border-white/5 rounded-2xl py-6 px-8 text-white placeholder-slate-800 font-black text-[10px] uppercase tracking-[0.4em] focus:ring-4 focus:ring-primary/20 outline-none transition-all italic group-hover:border-white/20 shadow-3xl appearance-none"
                  >
                    {categories.map((cat) => (
                      <option key={cat.value} value={cat.value} className="bg-slate-900">
                        {cat.label.toUpperCase()}
                      </option>
                    ))}
                  </select>
                  <Tag className="absolute right-6 top-1/2 -translate-y-1/2 h-5 w-5 text-slate-700 pointer-events-none" />
                </div>
              </div>
            </div>

            <div className="mt-12 group relative z-10">
              <label className="block text-[10px] font-black text-slate-700 uppercase tracking-[0.4em] mb-4 ml-4 italic group-focus-within:text-primary transition-colors">Event Description</label>
              <textarea
                name="description"
                value={formData.description}
                onChange={handleInputChange}
                required
                rows={6}
                className="w-full bg-white/[0.02] border border-white/5 rounded-[2.5rem] py-8 px-10 text-white placeholder-slate-800 font-black text-[10px] uppercase tracking-[0.4em] focus:ring-4 focus:ring-primary/20 outline-none transition-all italic group-hover:border-white/20 shadow-3xl resize-none leading-relaxed"
                placeholder="DESCRIBE YOUR EVENT..."
              />
            </div>
          </div>

          {/* Date & Time */}
          <div className="bg-white/[0.03] backdrop-blur-3xl border border-white/10 p-12 md:p-16 rounded-[4rem] shadow-3xl group/container relative overflow-hidden">
            <div className="absolute top-0 right-0 w-64 h-64 bg-accent/5 rounded-full blur-[80px] -mr-32 -mt-32" />
            <h2 className="text-2xl font-black text-white mb-12 tracking-tighter flex items-center uppercase italic relative z-10">
              <span className="w-2 h-10 bg-accent rounded-full mr-6" />
              Event Date & Time
            </h2>

            <div className="grid md:grid-cols-2 gap-10 relative z-10">
              <div className="group">
                <label className="block text-[10px] font-black text-slate-700 uppercase tracking-[0.4em] mb-4 ml-4 italic group-focus-within:text-primary transition-colors">Event Date</label>
                <div className="relative">
                  <Calendar className="absolute left-6 top-1/2 -translate-y-1/2 h-6 w-6 text-slate-700 group-focus-within:text-primary transition-colors" />
                  <input
                    type="date"
                    name="date"
                    value={formData.date}
                    onChange={handleInputChange}
                    required
                    className="w-full bg-white/[0.02] border border-white/5 rounded-2xl py-6 pl-16 pr-8 text-white placeholder-slate-800 font-black text-[10px] uppercase tracking-[0.4em] focus:ring-4 focus:ring-primary/20 outline-none transition-all italic group-hover:border-white/20 shadow-3xl"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-6">
                <div className="group">
                  <label className="block text-[10px] font-black text-slate-700 uppercase tracking-[0.4em] mb-4 ml-4 italic group-focus-within:text-primary transition-colors">Start Time</label>
                  <div className="relative">
                    <Clock className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-slate-700 group-focus-within:text-primary transition-colors" />
                    <input
                      type="time"
                      name="time"
                      value={formData.time}
                      onChange={handleInputChange}
                      required
                      className="w-full bg-white/[0.02] border border-white/5 rounded-2xl py-6 pl-12 pr-4 text-white placeholder-slate-800 font-black text-[10px] uppercase tracking-[0.4em] focus:ring-4 focus:ring-primary/20 outline-none transition-all italic group-hover:border-white/20 shadow-3xl"
                    />
                  </div>
                </div>

                <div className="group">
                  <label className="block text-[10px] font-black text-slate-700 uppercase tracking-[0.4em] mb-4 ml-4 italic group-focus-within:text-primary transition-colors">End Time</label>
                  <div className="relative">
                    <Clock className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-slate-700 group-focus-within:text-primary transition-colors" />
                    <input
                      type="time"
                      name="endTime"
                      value={formData.endTime}
                      onChange={handleInputChange}
                      className="w-full bg-white/[0.02] border border-white/5 rounded-2xl py-6 pl-12 pr-4 text-white placeholder-slate-800 font-black text-[10px] uppercase tracking-[0.4em] focus:ring-4 focus:ring-primary/20 outline-none transition-all italic group-hover:border-white/20 shadow-3xl"
                    />
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="bg-white/[0.03] backdrop-blur-3xl border border-white/10 p-12 md:p-16 rounded-[4rem] shadow-3xl group/container relative overflow-hidden">
            <div className="absolute bottom-0 right-0 w-96 h-96 bg-primary/5 rounded-full blur-[100px] -mr-48 -mt-48 transition-all group-hover/container:bg-primary/10" />
            <h2 className="text-2xl font-black text-white mb-12 tracking-tighter flex items-center uppercase italic relative z-10">
              <span className="w-2 h-10 bg-primary rounded-full mr-6" />
              Additional Settings
            </h2>

            <div className="grid md:grid-cols-2 gap-10 relative z-10">
              <div className="group">
                <label className="block text-[10px] font-black text-slate-700 uppercase tracking-[0.4em] mb-4 ml-4 italic group-focus-within:text-primary transition-colors">Venue / Online Link</label>
                <div className="relative">
                  <MapPin className="absolute left-6 top-1/2 -translate-y-1/2 h-6 w-6 text-slate-700 group-focus-within:text-primary transition-colors" />
                  <input
                    type="text"
                    name="location"
                    value={formData.location}
                    onChange={handleInputChange}
                    required
                    className="w-full bg-white/[0.02] border border-white/5 rounded-2xl py-6 pl-16 pr-8 text-white placeholder-slate-800 font-black text-[10px] uppercase tracking-[0.4em] focus:ring-4 focus:ring-primary/20 outline-none transition-all italic group-hover:border-white/20 shadow-3xl"
                    placeholder="ENTER VENUE DETAILS..."
                  />
                </div>
              </div>

              <div className="group">
                <label className="block text-[10px] font-black text-slate-700 uppercase tracking-[0.4em] mb-4 ml-4 italic group-focus-within:text-primary transition-colors">Attendee Capacity</label>
                <div className="relative">
                  <Users className="absolute left-6 top-1/2 -translate-y-1/2 h-6 w-6 text-slate-700 group-focus-within:text-primary transition-colors" />
                  <input
                    type="number"
                    name="capacity"
                    value={formData.capacity}
                    onChange={handleInputChange}
                    min="1"
                    className="w-full bg-white/[0.02] border border-white/5 rounded-2xl py-6 pl-16 pr-8 text-white placeholder-slate-800 font-black text-[10px] uppercase tracking-[0.4em] focus:ring-4 focus:ring-primary/20 outline-none transition-all italic group-hover:border-white/20 shadow-3xl"
                    placeholder="MAX ATTENDEES..."
                  />
                </div>
              </div>
            </div>

            <div className="mt-12 grid md:grid-cols-2 gap-10 relative z-10">
              <div className="group">
                <label className="block text-[10px] font-black text-slate-700 uppercase tracking-[0.4em] mb-4 ml-4 italic group-focus-within:text-primary transition-colors">Registration Deadline</label>
                <input
                  type="datetime-local"
                  name="registrationDeadline"
                  value={formData.registrationDeadline}
                  onChange={handleInputChange}
                  className="w-full bg-white/[0.02] border border-white/5 rounded-2xl py-6 px-8 text-white placeholder-slate-800 font-black text-[10px] uppercase tracking-[0.4em] focus:ring-4 focus:ring-primary/20 outline-none transition-all italic group-hover:border-white/20 shadow-3xl"
                />
              </div>

              <div className="group">
                <label className="block text-[10px] font-black text-slate-700 uppercase tracking-[0.4em] mb-4 ml-4 italic group-focus-within:text-primary transition-colors">Event Tags</label>
                <div className="relative">
                  <Tag className="absolute left-6 top-1/2 -translate-y-1/2 h-6 w-6 text-slate-700 group-focus-within:text-primary transition-colors" />
                  <input
                    type="text"
                    name="tags"
                    value={formData.tags}
                    onChange={handleInputChange}
                    className="w-full bg-white/[0.02] border border-white/5 rounded-2xl py-6 pl-16 pr-8 text-white placeholder-slate-800 font-black text-[10px] uppercase tracking-[0.4em] focus:ring-4 focus:ring-primary/20 outline-none transition-all italic group-hover:border-white/20 shadow-3xl"
                    placeholder="TAGS (COMMA SEPARATED)..."
                  />
                </div>
              </div>
            </div>

            <div className="mt-16 grid sm:grid-cols-2 gap-8 relative z-10">
              <label className="flex items-center group/check cursor-pointer bg-white/[0.03] p-8 rounded-[2.5rem] border border-white/5 hover:border-primary/40 transition-all shadow-3xl relative overflow-hidden">
                <div className="absolute inset-0 bg-primary/5 opacity-0 group-hover/check:opacity-100 transition-opacity" />
                <div className="relative flex items-center z-10">
                  <input
                    type="checkbox"
                    name="isFeatured"
                    checked={formData.isFeatured}
                    onChange={handleInputChange}
                    className="w-8 h-8 rounded-xl border-white/10 bg-white/5 text-primary focus:ring-primary/20 focus:ring-offset-0 transition-all cursor-pointer"
                  />
                </div>
                <div className="ml-8 relative z-10">
                  <p className="text-sm font-black text-white uppercase tracking-[0.2em] italic">Featured Event</p>
                  <p className="text-[10px] text-slate-600 font-black mt-2 uppercase tracking-[0.3em] italic">Promote on home page</p>
                </div>
              </label>

              <label className="flex items-center group/check cursor-pointer bg-white/[0.03] p-8 rounded-[2.5rem] border border-white/5 hover:border-accent/40 transition-all shadow-3xl relative overflow-hidden">
                <div className="absolute inset-0 bg-accent/5 opacity-0 group-hover/check:opacity-100 transition-opacity" />
                <div className="relative flex items-center z-10">
                  <input
                    type="checkbox"
                    name="requireApproval"
                    checked={formData.requireApproval}
                    onChange={handleInputChange}
                    className="w-8 h-8 rounded-xl border-white/10 bg-white/5 text-accent focus:ring-accent/20 focus:ring-offset-0 transition-all cursor-pointer"
                  />
                </div>
                <div className="ml-8 relative z-10">
                  <p className="text-sm font-black text-white uppercase tracking-[0.2em] italic">Require Approval</p>
                  <p className="text-[10px] text-slate-600 font-black mt-2 uppercase tracking-[0.3em] italic">Manually approve attendees</p>
                </div>
              </label>
            </div>
          </div>

          {/* Form Actions */}
          <div className="flex flex-col sm:flex-row justify-end gap-6 mt-20 bg-white/[0.03] backdrop-blur-3xl border border-white/10 p-8 rounded-[3rem] shadow-3xl">
            <button
              type="button"
              onClick={() => navigate('/admin/events')}
              className="px-12 py-6 bg-white/[0.03] border border-white/10 text-slate-500 hover:text-white font-black text-[10px] uppercase tracking-[0.4em] rounded-3xl transition-all italic hover:bg-white/10 shadow-3xl"
              disabled={saving}
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="relative px-16 py-6 bg-white text-secondary font-black text-[10px] uppercase tracking-[0.4em] rounded-3xl hover:bg-primary hover:text-white transition-all shadow-3xl active:scale-[0.95] disabled:opacity-50 italic group overflow-hidden"
            >
              <div className="absolute inset-0 bg-gradient-to-r from-primary to-accent opacity-0 group-hover:opacity-100 transition-opacity" />
              <span className="relative z-10">{saving ? 'Updating Event...' : 'Update Event'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

export default EditEvent
