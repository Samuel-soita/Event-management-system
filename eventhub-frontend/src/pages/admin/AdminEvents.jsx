import React, { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { useEvents } from '../../contexts/EventContext'
import {
  Calendar,
  Users,
  MapPin,
  Eye,
  Edit3,
  Trash2,
  Plus,
  Search,
  Filter,
  Tag,
} from 'lucide-react'

const AdminEvents = () => {
  const { events, loading, fetchEvents, deleteEvent } = useEvents()
  const [searchTerm, setSearchTerm] = useState('')
  const [filteredEvents, setFilteredEvents] = useState([])
  const [deleteConfirm, setDeleteConfirm] = useState(null)
  const [deleteLoading, setDeleteLoading] = useState(false)

  useEffect(() => {
    fetchEvents()
  }, [fetchEvents])

  useEffect(() => {
    if (events) {
      const filtered = events.filter(
        (event) =>
          event.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
          event.description.toLowerCase().includes(searchTerm.toLowerCase()) ||
          event.category.toLowerCase().includes(searchTerm.toLowerCase()),
      )
      setFilteredEvents(filtered)
    }
  }, [events, searchTerm])

  const handleDelete = async (eventId) => {
    setDeleteLoading(true)
    try {
      const result = await deleteEvent(eventId)
      if (result.success) {
        setDeleteConfirm(null)
        fetchEvents() // Refresh the list
      }
    } catch (error) {
      console.error('Error deleting event:', error)
    } finally {
      setDeleteLoading(false)
    }
  }

  const getCategoryColor = (category) => {
    const colors = {
      concert: 'bg-primary shadow-primary/20',
      conference: 'bg-accent shadow-accent/20',
      workshop: 'bg-violet-600 shadow-violet-600/20',
      meetup: 'bg-indigo-600 shadow-indigo-600/20',
      sports: 'bg-emerald-600 shadow-emerald-600/20',
    }
    return colors[category] || 'bg-slate-800'
  }

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    })
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-primary"></div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-slate-950 py-12 relative overflow-hidden">
      {/* Background Orbs */}
      <div className="absolute top-0 right-0 w-[800px] h-[800px] bg-primary/10 rounded-full blur-[160px] opacity-40 animate-pulse pointer-events-none" />
      <div className="absolute bottom-0 left-0 w-[800px] h-[800px] bg-accent/5 rounded-full blur-[160px] opacity-30 animate-pulse [animation-delay:2s] pointer-events-none" />

      <div className="container mx-auto px-4 relative z-10">
        {/* Header */}
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-10 mb-20 animate-fade-in-up">
          <div>
            <div className="flex items-center space-x-4 mb-4">
              <div className="h-[2px] w-12 bg-primary rounded-full" />
              <span className="text-primary font-black uppercase tracking-[0.5em] text-[10px] italic">Admin Events Management</span>
            </div>
            <h1 className="text-5xl md:text-7xl font-black text-white tracking-tighter uppercase italic leading-none">My <span className="text-transparent bg-clip-text bg-gradient-to-r from-primary to-white">Events</span></h1>
            <p className="text-slate-600 mt-6 font-black uppercase tracking-[0.3em] text-[10px]">Manage your hosted events.</p>
          </div>
          <Link to="/admin/events/create" className="group relative px-10 py-6 bg-white text-secondary font-black rounded-3xl hover:bg-primary hover:text-white transition-all shadow-3xl active:scale-[0.95] flex items-center space-x-4 italic">
            <Plus className="h-6 w-6 transition-transform group-hover:rotate-90 text-primary group-hover:text-white" />
            <span className="text-[11px] uppercase tracking-[0.4em] relative z-10">Create Event</span>
          </Link>
        </div>

        {/* Search and Filters */}
        <div className="bg-white/[0.03] backdrop-blur-3xl border border-white/10 p-6 rounded-[3rem] mb-12 animate-fade-in-up">
          <div className="flex flex-col md:flex-row gap-6">
            <div className="flex-1 relative group">
              <Search className="absolute left-8 top-1/2 -translate-y-1/2 h-6 w-6 text-slate-700 group-focus-within:text-primary transition-colors" />
              <input
                type="text"
                placeholder="SEARCH EVENTS..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full bg-white/[0.02] border border-white/5 rounded-2xl py-7 pl-20 pr-8 text-white placeholder-slate-800 font-black text-[10px] uppercase tracking-[0.4em] focus:ring-4 focus:ring-primary/20 outline-none transition-all italic"
              />
            </div>
            <button className="px-10 py-7 bg-white/5 border border-white/10 text-slate-500 hover:text-white font-black rounded-2xl transition-all flex items-center justify-center space-x-4 group italic">
              <Filter className="h-6 w-6 group-hover:text-primary transition-colors" />
              <span className="text-[10px] uppercase tracking-[0.4em]">Filter Events</span>
            </button>
          </div>
        </div>

        {/* Events Grid */}
        <div className="grid gap-12 animate-fade-in-up mb-20">
          {filteredEvents.map((event, index) => (
            <div key={event.id} className="bg-white/[0.03] backdrop-blur-3xl border border-white/10 rounded-[3.5rem] p-12 md:p-16 shadow-3xl hover:bg-white/[0.06] transition-all duration-700 group relative overflow-hidden" style={{ animationDelay: `${index * 100}ms` }}>
              <div className="absolute top-0 right-0 w-96 h-96 bg-primary/5 rounded-full blur-[100px] -mr-48 -mt-48 transition-all group-hover:bg-primary/10" />

              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-12 relative z-10">
                <div className="flex-1">
                  <div className="flex items-center space-x-4 mb-8">
                    <span
                      className={`px-6 py-2 rounded-xl text-[9px] font-black uppercase tracking-[0.3em] shadow-3xl border border-white/5 italic ${getCategoryColor(
                        event.category,
                      )} text-white`}
                    >
                      {event.category}
                    </span>
                    {event.is_featured && (
                      <span className="px-6 py-2 rounded-xl text-[9px] font-black uppercase tracking-[0.3em] bg-accent text-white shadow-3xl border border-white/5 animate-pulse italic">
                        Featured
                      </span>
                    )}
                  </div>

                  <h3 className="text-4xl md:text-5xl font-black text-white mb-6 group-hover:text-primary transition-colors tracking-tighter uppercase italic leading-none">{event.title}</h3>
                  <p className="text-slate-500 font-black uppercase tracking-[0.3em] text-[10px] mb-12 leading-relaxed max-w-3xl italic">{event.description}</p>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-10">
                    <div className="flex items-center text-slate-400 group/item">
                      <div className="w-14 h-14 bg-white/5 rounded-2xl border border-white/10 flex items-center justify-center mr-6 text-primary group-hover/item:scale-110 transition-transform shadow-3xl">
                        <Calendar className="h-6 w-6" />
                      </div>
                      <div>
                        <p className="text-[9px] font-black text-slate-600 uppercase tracking-[0.4em] mb-1 italic">Date</p>
                        <p className="font-black text-white text-sm uppercase tracking-widest italic">{formatDate(event.date)}</p>
                      </div>
                    </div>
                    <div className="flex items-center text-slate-400 group/item">
                      <div className="w-14 h-14 bg-white/5 rounded-2xl border border-white/10 flex items-center justify-center mr-6 text-primary group-hover/item:scale-110 transition-transform shadow-3xl">
                        <MapPin className="h-6 w-6" />
                      </div>
                      <div>
                        <p className="text-[9px] font-black text-slate-600 uppercase tracking-[0.4em] mb-1 italic">Location</p>
                        <p className="font-black text-white text-sm uppercase tracking-widest italic">{event.location.toUpperCase()}</p>
                      </div>
                    </div>
                    <div className="flex items-center text-slate-400 group/item">
                      <div className="w-14 h-14 bg-white/5 rounded-2xl border border-white/10 flex items-center justify-center mr-6 text-primary group-hover/item:scale-110 transition-transform shadow-3xl">
                        <Users className="h-6 w-6" />
                      </div>
                      <div>
                        <p className="text-[9px] font-black text-slate-600 uppercase tracking-[0.4em] mb-1 italic">Capacity</p>
                        <p className="font-black text-white text-sm uppercase tracking-widest italic">{event.capacity || 'Unlimited'}</p>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="flex flex-row lg:flex-col items-center gap-6 self-center lg:self-auto bg-white/[0.02] p-6 rounded-[2.5rem] border border-white/5 shadow-3xl">
                  <Link
                    to={`/events/${event.id}`}
                    className="w-16 h-16 bg-white/5 hover:bg-primary text-slate-500 hover:text-white rounded-2xl flex items-center justify-center transition-all shadow-3xl active:scale-[0.85] group/action"
                    title="View"
                  >
                    <Eye className="h-7 w-7 group-hover/action:scale-125 transition-transform" />
                  </Link>
                  <Link
                    to={`/admin/events/edit/${event.id}`}
                    className="w-16 h-16 bg-white/5 hover:bg-blue-600 text-slate-500 hover:text-white rounded-2xl flex items-center justify-center transition-all shadow-3xl active:scale-[0.85] group/action"
                    title="Edit"
                  >
                    <Edit3 className="h-7 w-7 group-hover/action:scale-125 transition-transform" />
                  </Link>
                  <button
                    onClick={() => setDeleteConfirm(event.id)}
                    className="w-16 h-16 bg-white/5 hover:bg-rose-600 text-slate-500 hover:text-white rounded-2xl flex items-center justify-center transition-all shadow-3xl active:scale-[0.85] group/action"
                    title="Delete"
                  >
                    <Trash2 className="h-7 w-7 group-hover/action:scale-125 transition-transform" />
                  </button>
                </div>
              </div>

              {/* Delete Confirmation Modal */}
              {deleteConfirm === event.id && (
                <div className="fixed inset-0 bg-slate-950/90 backdrop-blur-2xl flex items-center justify-center p-8 z-[100] animate-fade-in text-left">
                  <div className="bg-slate-900 border border-white/10 rounded-[4rem] max-w-lg w-full p-16 shadow-3xl animate-fade-in-up relative overflow-hidden">
                    <div className="absolute top-0 right-0 w-64 h-64 bg-rose-500/10 rounded-full blur-[80px] -mr-32 -mt-32" />
                    <div className="w-24 h-24 bg-rose-500/10 rounded-[2.5rem] flex items-center justify-center mb-10 border border-rose-500/20 shadow-3xl">
                      <Trash2 className="h-10 w-10 text-rose-500" />
                    </div>
                    <h3 className="text-4xl font-black text-white text-center mb-6 tracking-tighter uppercase italic">Delete Event</h3>
                    <p className="text-slate-500 font-black uppercase tracking-[0.3em] text-[10px] mb-12 leading-relaxed italic">
                      You are about to permanently delete this event. This action is irreversible.
                    </p>
                    <div className="grid grid-cols-2 gap-8">
                      <button
                        onClick={() => setDeleteConfirm(null)}
                        className="py-6 bg-white/5 border border-white/10 text-slate-500 hover:text-white font-black rounded-3xl transition-all uppercase tracking-[0.4em] text-[10px] italic"
                      >
                        Cancel
                      </button>
                      <button
                        onClick={() => handleDelete(event.id)}
                        className="py-6 bg-rose-600 text-white font-black rounded-3xl hover:bg-rose-700 transition-all shadow-3xl shadow-rose-900/40 active:scale-95 uppercase tracking-[0.4em] text-[10px] italic"
                        disabled={deleteLoading}
                      >
                        {deleteLoading ? 'Deleting...' : 'Delete'}
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>

        {filteredEvents.length === 0 && (
          <div className="text-center py-24 bg-white/[0.03] backdrop-blur-3xl border border-white/10 rounded-[3rem] shadow-3xl">
            <div className="w-24 h-24 bg-primary/20 rounded-[2.5rem] flex items-center justify-center mx-auto mb-8 animate-pulse shadow-3xl">
              <Calendar className="h-10 w-10 text-primary" />
            </div>
            <h3 className="text-2xl font-black text-white mb-4 uppercase italic tracking-tighter">No Events Found</h3>
            <p className="text-slate-500 font-black uppercase tracking-[0.3em] text-[10px] max-w-md mx-auto mb-10 italic">
              No active events detected in your archives.
            </p>
            <Link to="/admin/events/create" className="px-10 py-5 bg-white text-secondary font-black rounded-2xl hover:bg-primary hover:text-white transition-all shadow-3xl active:scale-95 italic text-[11px] uppercase tracking-[0.4em]">
              Create First Event
            </Link>
          </div>
        )}
      </div>
    </div>
  )
}

export default AdminEvents
