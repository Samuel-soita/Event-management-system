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
    <div className="min-h-screen bg-slate-950 py-12 relative overflow-hidden">
      {/* Background Orbs */}
      <div className="absolute top-0 right-0 w-[800px] h-[800px] bg-primary/10 rounded-full blur-[160px] opacity-40 animate-pulse pointer-events-none" />
      <div className="absolute bottom-0 left-0 w-[800px] h-[800px] bg-accent/5 rounded-full blur-[160px] opacity-30 animate-pulse [animation-delay:2s] pointer-events-none" />

      <div className="container mx-auto px-4 max-w-4xl relative z-10">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-10 mb-20 animate-fade-in-up">
          <div className="flex flex-col md:flex-row items-start md:items-center space-y-8 md:space-y-0 md:space-x-10">
            <button
              onClick={() => navigate('/admin')}
              className="w-16 h-16 bg-white/5 border border-white/10 rounded-3xl flex items-center justify-center text-white hover:bg-rose-500 hover:text-white transition-all active:scale-[0.85] shrink-0 group"
            >
              <ArrowLeft className="h-6 w-6 group-hover:-translate-x-1 transition-transform" />
            </button>
            <div>
              <div className="flex items-center space-x-4 mb-4">
                <div className="h-[2px] w-12 bg-primary rounded-full" />
                <span className="text-primary font-black uppercase tracking-[0.5em] text-[10px] italic">Event Creation</span>
              </div>
              <h1 className="text-5xl md:text-7xl font-black text-white tracking-tighter uppercase italic leading-none">Create <span className="text-transparent bg-clip-text bg-gradient-to-r from-primary to-white">Event</span></h1>
              <p className="text-slate-600 mt-6 font-black uppercase tracking-[0.3em] text-[10px]">Configuring new event details for public listing.</p>
            </div>
          </div>
        </div>

        {/* Error Message */}
        {error && (
          <div className="bg-rose-500/10 border border-rose-500/20 backdrop-blur-xl rounded-[2rem] p-6 mb-8 animate-shake text-center">
            <p className="text-rose-400 font-black uppercase tracking-widest text-xs">{error}</p>
          </div>
        )}

        {/* Event Form */}
        <form onSubmit={handleSubmit} className="space-y-10 animate-fade-in-up">
          {/* Basic Information */}
          <div className="bg-white/[0.03] backdrop-blur-3xl border border-white/10 p-12 md:p-16 rounded-[4rem] shadow-3xl relative overflow-hidden group/card">
            <div className="absolute top-0 right-0 w-64 h-64 bg-primary/5 rounded-full blur-[80px] -mr-32 -mt-32" />
            <h2 className="text-2xl font-black text-white mb-12 tracking-tighter uppercase italic flex items-center">
              <span className="w-3 h-3 bg-primary rounded-full mr-4 shadow-3xl shadow-primary/50" />
              Basic Information
            </h2>

            <div className="grid md:grid-cols-2 gap-10">
              <div className="group">
                <label className="block text-[10px] font-black text-slate-600 uppercase tracking-[0.4em] mb-4 ml-2 italic">Event Title</label>
                <input
                  type="text"
                  name="title"
                  value={formData.title}
                  onChange={handleInputChange}
                  required
                  className="w-full bg-white/[0.02] border border-white/10 rounded-2xl py-6 px-8 text-white placeholder-slate-800 font-black text-[10px] uppercase tracking-[0.2em] focus:ring-4 focus:ring-primary/20 outline-none transition-all group-hover:border-white/20"
                  placeholder="ENTER EVENT TITLE..."
                />
              </div>

              <div className="group">
                <label className="block text-[10px] font-black text-slate-600 uppercase tracking-[0.4em] mb-4 ml-2 italic">Event Category</label>
                <div className="relative">
                  <select
                    name="category"
                    value={formData.category}
                    onChange={handleInputChange}
                    required
                    className="w-full bg-white/[0.02] border border-white/10 rounded-2xl py-6 px-8 text-white placeholder-slate-800 font-black text-[10px] uppercase tracking-[0.2em] focus:ring-4 focus:ring-primary/20 outline-none transition-all group-hover:border-white/20 appearance-none cursor-pointer"
                  >
                    {categories.map((cat) => (
                      <option key={cat.value} value={cat.value} className="bg-slate-950">
                        {cat.label.toUpperCase()}
                      </option>
                    ))}
                  </select>
                  <Search className="absolute right-8 top-1/2 -translate-y-1/2 h-5 w-5 text-primary pointer-events-none" />
                </div>
              </div>
            </div>

            <div className="mt-12 group">
              <label className="block text-[10px] font-black text-slate-600 uppercase tracking-[0.4em] mb-4 ml-2 italic">Event Description</label>
              <textarea
                name="description"
                value={formData.description}
                onChange={handleInputChange}
                required
                rows={6}
                className="w-full bg-white/[0.02] border border-white/10 rounded-[2.5rem] py-8 px-10 text-white placeholder-slate-800 font-black text-[10px] uppercase tracking-[0.2em] focus:ring-4 focus:ring-primary/20 outline-none transition-all group-hover:border-white/20 resize-none leading-relaxed"
                placeholder="DESCRIBE YOUR EVENT..."
              />
            </div>
          </div>

          {/* Date & Time */}
          <div className="bg-white/[0.03] backdrop-blur-3xl border border-white/10 p-12 md:p-16 rounded-[4rem] shadow-3xl group/card relative overflow-hidden">
            <div className="absolute top-0 right-0 w-64 h-64 bg-accent/5 rounded-full blur-[80px] -mr-32 -mt-32" />
            <h2 className="text-2xl font-black text-white mb-12 tracking-tighter uppercase italic flex items-center">
              <span className="w-3 h-3 bg-primary rounded-full mr-4 shadow-3xl shadow-primary/50" />
              Event Date & Time
            </h2>

            <div className="grid md:grid-cols-2 gap-10">
              <div className="group">
                <label className="block text-[10px] font-black text-slate-600 uppercase tracking-[0.4em] mb-4 ml-2 italic">Event Date</label>
                <div className="relative">
                  <Calendar className="absolute left-8 top-1/2 -translate-y-1/2 h-6 w-6 text-primary group-hover:scale-110 transition-transform" />
                  <input
                    type="date"
                    name="date"
                    value={formData.date}
                    onChange={handleInputChange}
                    required
                    className="w-full bg-white/[0.02] border border-white/10 rounded-2xl py-6 pl-20 pr-8 text-white placeholder-slate-800 font-black text-[10px] uppercase tracking-[0.2em] focus:ring-4 focus:ring-primary/20 outline-none transition-all group-hover:border-white/20"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-6">
                <div className="group">
                  <label className="block text-[10px] font-black text-slate-600 uppercase tracking-[0.4em] mb-4 ml-2 italic">Start Time</label>
                  <div className="relative">
                    <Clock className="absolute left-6 top-1/2 -translate-y-1/2 h-5 w-5 text-primary" />
                    <input
                      type="time"
                      name="time"
                      value={formData.time}
                      onChange={handleInputChange}
                      required
                      className="w-full bg-white/[0.02] border border-white/10 rounded-2xl py-6 pl-14 pr-4 text-white placeholder-slate-800 font-black text-[10px] uppercase tracking-[0.2em] focus:ring-4 focus:ring-primary/20 outline-none transition-all group-hover:border-white/20"
                    />
                  </div>
                </div>

                <div className="group">
                  <label className="block text-[10px] font-black text-slate-600 uppercase tracking-[0.4em] mb-4 ml-2 italic">End Time</label>
                  <div className="relative">
                    <Clock className="absolute left-6 top-1/2 -translate-y-1/2 h-5 w-5 text-primary" />
                    <input
                      type="time"
                      name="endTime"
                      value={formData.endTime}
                      onChange={handleInputChange}
                      className="w-full bg-white/[0.02] border border-white/10 rounded-2xl py-6 pl-14 pr-4 text-white placeholder-slate-800 font-black text-[10px] uppercase tracking-[0.2em] focus:ring-4 focus:ring-primary/20 outline-none transition-all group-hover:border-white/20"
                    />
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Location & Capacity */}
          <div className="bg-white/5 backdrop-blur-3xl border border-white/10 p-8 md:p-10 rounded-[2.5rem] shadow-2xl">
            <h2 className="text-xl font-black text-white mb-8 tracking-tight flex items-center">
              <span className="w-2 h-2 bg-primary rounded-full mr-3" />
              Event Location
            </h2>

            <div className="grid md:grid-cols-2 gap-8">
              <div className="group">
                <label className="block text-[10px] font-black text-slate-500 uppercase tracking-widest mb-3 ml-2">Venue / Online Link</label>
                <div className="relative">
                  <MapPin className="absolute left-5 top-1/2 transform -translate-y-1/2 h-5 w-5 text-primary" />
                  <input
                    type="text"
                    name="location"
                    value={formData.location}
                    onChange={handleInputChange}
                    required
                    className="w-full bg-slate-900/50 border border-white/10 rounded-2xl py-4 pl-14 pr-6 text-white placeholder-slate-600 font-medium focus:ring-4 focus:ring-primary/20 outline-none transition-all group-hover:border-white/20"
                    placeholder="Enter hub coordinates"
                  />
                </div>
              </div>

              <div className="group">
                <label className="block text-[10px] font-black text-slate-500 uppercase tracking-widest mb-3 ml-2">Attendee Capacity</label>
                <div className="relative">
                  <Users className="absolute left-5 top-1/2 transform -translate-y-1/2 h-5 w-5 text-primary" />
                  <input
                    type="number"
                    name="capacity"
                    value={formData.capacity}
                    onChange={handleInputChange}
                    min="1"
                    className="w-full bg-slate-900/50 border border-white/10 rounded-2xl py-4 pl-14 pr-6 text-white placeholder-slate-600 font-medium focus:ring-4 focus:ring-primary/20 outline-none transition-all group-hover:border-white/20"
                    placeholder="Max attendees"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Ticket Options */}
          <div className="bg-white/[0.03] backdrop-blur-3xl border border-white/10 p-12 md:p-16 rounded-[4rem] shadow-3xl group/card relative overflow-hidden">
            <div className="absolute top-0 right-0 w-64 h-64 bg-primary/5 rounded-full blur-[80px] -mr-32 -mt-32" />
            <div className="flex flex-col sm:flex-row items-center justify-between gap-10 mb-16 relative z-10">
              <h2 className="text-2xl font-black text-white tracking-tighter uppercase italic flex items-center">
                <span className="w-3 h-3 bg-primary rounded-full mr-4 shadow-3xl shadow-primary/50" />
                Ticket Types & Pricing
              </h2>
              <button
                type="button"
                onClick={addTicketType}
                className="px-8 py-5 bg-white/5 border border-white/10 rounded-2xl text-white font-black text-[10px] uppercase tracking-[0.4em] hover:bg-primary hover:text-white transition-all flex items-center space-x-4 shadow-2xl active:scale-95 group/btn"
              >
                <Plus className="h-5 w-5 text-primary group-hover:text-white transition-colors" />
                <span>Add Ticket Type</span>
              </button>
            </div>

            <div className="space-y-10 relative z-10">
              {ticketTypes.map((ticket, index) => (
                <div key={index} className="bg-white/[0.03] border border-white/10 rounded-[2.5rem] p-10 group/tier transition-all hover:bg-white/[0.06] relative overflow-hidden">
                  <div className="absolute top-0 left-0 w-[2px] h-full bg-primary/30 group-hover/tier:bg-primary transition-colors" />

                  <div className="flex items-center justify-between mb-10">
                    <div className="flex items-center space-x-4">
                      <span className="w-10 h-10 bg-primary/20 rounded-xl flex items-center justify-center text-xs font-black text-primary italic shadow-3xl border border-white/5">0{index + 1}</span>
                      <h3 className="font-black text-white uppercase tracking-[0.3em] text-[10px] italic">Ticket Details</h3>
                    </div>
                    {ticketTypes.length > 1 && (
                      <button
                        type="button"
                        onClick={() => removeTicketType(index)}
                        className="w-12 h-12 bg-white/5 border border-white/10 hover:bg-rose-500 text-slate-500 hover:text-white rounded-2xl flex items-center justify-center transition-all active:scale-90"
                      >
                        <X className="h-5 w-5" />
                      </button>
                    )}
                  </div>

                  <div className="grid md:grid-cols-2 gap-10">
                    <div className="group/input">
                      <label className="block text-[10px] font-black text-slate-600 uppercase tracking-[0.4em] mb-4 ml-2 italic">Ticket Name</label>
                      <input
                        type="text"
                        value={ticket.type}
                        onChange={(e) => handleTicketTypeChange(index, 'type', e.target.value)}
                        required
                        className="w-full bg-white/[0.02] border border-white/10 rounded-2xl py-6 px-8 text-white placeholder-slate-800 font-black text-[10px] uppercase tracking-[0.2em] focus:ring-4 focus:ring-primary/20 outline-none transition-all"
                        placeholder="E.g., SUPREME ACCESS..."
                      />
                    </div>

                    <div className="group/input">
                      <label className="block text-[10px] font-black text-slate-600 uppercase tracking-[0.4em] mb-4 ml-2 italic">Ticket Price ($)</label>
                      <div className="relative">
                        <DollarSign className="absolute left-8 top-1/2 -translate-y-1/2 h-5 w-5 text-primary" />
                        <input
                          type="number"
                          value={ticket.price}
                          onChange={(e) => handleTicketTypeChange(index, 'price', e.target.value)}
                          required
                          min="0"
                          step="0.01"
                          className="w-full bg-white/[0.02] border border-white/10 rounded-2xl py-6 pl-20 pr-8 text-white placeholder-slate-800 font-black text-[10px] uppercase tracking-[0.2em] focus:ring-4 focus:ring-primary/20 outline-none transition-all"
                          placeholder="0.00"
                        />
                      </div>
                    </div>
                  </div>

                  <div className="mt-10 group/input">
                    <label className="block text-[10px] font-black text-slate-600 uppercase tracking-[0.4em] mb-4 ml-2 italic">Ticket Description</label>
                    <input
                      type="text"
                      value={ticket.description}
                      onChange={(e) => handleTicketTypeChange(index, 'description', e.target.value)}
                      className="w-full bg-white/[0.02] border border-white/10 rounded-2xl py-6 px-8 text-white placeholder-slate-800 font-black text-[10px] uppercase tracking-[0.2em] focus:ring-4 focus:ring-primary/20 outline-none transition-all"
                      placeholder="DEFINE ACCESS PRIVILEGES..."
                    />
                  </div>

                  <div className="grid md:grid-cols-2 gap-10 mt-10">
                    <div className="group/input">
                      <label className="block text-[10px] font-black text-slate-600 uppercase tracking-[0.4em] mb-4 ml-2 italic">Available Quantity</label>
                      <input
                        type="number"
                        value={ticket.quantity}
                        onChange={(e) => handleTicketTypeChange(index, 'quantity', e.target.value)}
                        min="1"
                        className="w-full bg-white/[0.02] border border-white/10 rounded-2xl py-6 px-8 text-white placeholder-slate-800 font-black text-[10px] uppercase tracking-[0.2em] focus:ring-4 focus:ring-primary/20 outline-none transition-all"
                        placeholder="MAX UNITS..."
                      />
                    </div>

                    <div className="group/input">
                      <label className="block text-[10px] font-black text-slate-600 uppercase tracking-[0.4em] mb-4 ml-2 italic">Sales End Date</label>
                      <input
                        type="date"
                        value={ticket.salesEndDate}
                        onChange={(e) =>
                          handleTicketTypeChange(index, 'salesEndDate', e.target.value)
                        }
                        className="w-full bg-white/[0.02] border border-white/10 rounded-2xl py-6 px-8 text-white placeholder-slate-800 font-black text-[10px] uppercase tracking-[0.2em] focus:ring-4 focus:ring-primary/20 outline-none transition-all"
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Additional Settings */}
          <div className="bg-white/[0.03] backdrop-blur-3xl border border-white/10 p-12 md:p-16 rounded-[4rem] shadow-3xl group/card relative overflow-hidden">
            <h2 className="text-2xl font-black text-white mb-12 tracking-tighter uppercase italic flex items-center">
              <span className="w-3 h-3 bg-primary rounded-full mr-4 shadow-3xl shadow-primary/50" />
              Additional Settings
            </h2>

            <div className="grid md:grid-cols-2 gap-10">
              <div className="group">
                <label className="block text-[10px] font-black text-slate-600 uppercase tracking-[0.4em] mb-4 ml-2 italic">Registration Deadline</label>
                <input
                  type="datetime-local"
                  name="registrationDeadline"
                  value={formData.registrationDeadline}
                  onChange={handleInputChange}
                  className="w-full bg-white/[0.02] border border-white/10 rounded-2xl py-6 px-8 text-white placeholder-slate-800 font-black text-[10px] uppercase tracking-[0.2em] focus:ring-4 focus:ring-primary/20 outline-none transition-all"
                />
              </div>

              <div className="group">
                <label className="block text-[10px] font-black text-slate-600 uppercase tracking-[0.4em] mb-4 ml-2 italic">Event Tags</label>
                <div className="relative">
                  <Tag className="absolute left-8 top-1/2 -translate-y-1/2 h-6 w-6 text-primary" />
                  <input
                    type="text"
                    name="tags"
                    value={formData.tags}
                    onChange={handleInputChange}
                    className="w-full bg-white/[0.02] border border-white/10 rounded-2xl py-6 pl-20 pr-8 text-white placeholder-slate-800 font-black text-[10px] uppercase tracking-[0.2em] focus:ring-4 focus:ring-primary/20 outline-none transition-all"
                    placeholder="TAGS (COMMA SEPARATED)..."
                  />
                </div>
              </div>
            </div>

            <div className="mt-12 grid sm:grid-cols-2 gap-8">
              <label className="flex items-center group cursor-pointer bg-white/[0.02] p-8 rounded-[2rem] border border-white/10 hover:border-primary/40 transition-all shadow-3xl relative overflow-hidden">
                <div className="absolute top-0 right-0 w-32 h-32 bg-primary/5 rounded-full blur-2xl group-hover:bg-primary/10 transition-all" />
                <div className="relative flex items-center z-10">
                  <input
                    type="checkbox"
                    name="isFeatured"
                    checked={formData.isFeatured}
                    onChange={handleInputChange}
                    className="w-8 h-8 rounded-xl border-white/10 bg-white/5 text-primary focus:ring-primary/20 focus:ring-offset-0 transition-all cursor-pointer"
                  />
                </div>
                <div className="ml-6 relative z-10">
                  <p className="text-sm font-black text-white uppercase tracking-[0.2em] italic">Featured Event</p>
                  <p className="text-[9px] text-slate-600 font-black mt-1 uppercase tracking-widest italic">PROMOTE ON HOME PAGE</p>
                </div>
              </label>

              <label className="flex items-center group cursor-pointer bg-white/[0.02] p-8 rounded-[2rem] border border-white/10 hover:border-primary/40 transition-all shadow-3xl relative overflow-hidden">
                <div className="absolute top-0 right-0 w-32 h-32 bg-primary/5 rounded-full blur-2xl group-hover:bg-primary/10 transition-all" />
                <div className="relative flex items-center z-10">
                  <input
                    type="checkbox"
                    name="requireApproval"
                    checked={formData.requireApproval}
                    onChange={handleInputChange}
                    className="w-8 h-8 rounded-xl border-white/10 bg-white/5 text-primary focus:ring-primary/20 focus:ring-offset-0 transition-all cursor-pointer"
                  />
                </div>
                <div className="ml-6 relative z-10">
                  <p className="text-sm font-black text-white uppercase tracking-[0.2em] italic">Require Approval</p>
                  <p className="text-[9px] text-slate-600 font-black mt-1 uppercase tracking-widest italic">MANUALLY APPROVE ATTENDEES</p>
                </div>
              </label>
            </div>
          </div>

          {/* Form Actions */}
          <div className="flex flex-col sm:flex-row justify-end gap-6 mt-16 p-8 bg-white/[0.03] backdrop-blur-4xl border border-white/10 rounded-[3rem] animate-fade-in-up">
            <button
              type="button"
              onClick={() => navigate('/admin')}
              className="px-12 py-7 bg-white/5 border border-white/10 text-slate-500 font-black text-[10px] uppercase tracking-[0.5em] rounded-3xl hover:bg-rose-500 hover:text-white transition-all active:scale-95 italic"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="px-16 py-7 bg-primary text-white font-black text-[10px] uppercase tracking-[0.5em] rounded-3xl hover:bg-primary-hover transition-all shadow-3xl shadow-primary/30 active:scale-95 disabled:opacity-50 relative overflow-hidden group/btn italic"
            >
              <span className="relative z-10">{loading ? 'Creating Event...' : 'Create Event'}</span>
              <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/10 to-transparent -translate-x-full group-hover/btn:translate-x-full transition-transform duration-1000" />
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

export default CreateEvent
