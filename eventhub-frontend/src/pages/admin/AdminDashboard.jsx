import React, { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { useEvents } from '../../contexts/EventContext'
import {
  Calendar,
  Users,
  Ticket,
  DollarSign,
  TrendingUp,
  Eye,
  Edit3,
  Trash2,
  Plus,
  Search,
  AlertCircle,
} from 'lucide-react'

const AdminDashboard = () => {
  const { events, loading, fetchEvents, deleteEvent } = useEvents()
  const [stats, setStats] = useState({
    totalEvents: 0,
    totalAttendees: 0,
    ticketsSold: 0,
    totalRevenue: 0,
  })
  const [recentEvents, setRecentEvents] = useState([])
  const [searchTerm, setSearchTerm] = useState('')
  const [deleteConfirm, setDeleteConfirm] = useState(null)
  const [deleteLoading, setDeleteLoading] = useState(false)
  const [initialLoad, setInitialLoad] = useState(true)

  // Load events only once on component mount
  useEffect(() => {
    const loadEvents = async () => {
      if (initialLoad) {
        await fetchEvents()
        setInitialLoad(false)
      }
    }

    loadEvents()
  }, [fetchEvents, initialLoad]) // Empty dependency array - runs only once

  // Update stats and recent events when events change
  useEffect(() => {
    if (events && events.length > 0) {
      // Calculate stats from actual events data
      const totalEvents = events.length
      const totalAttendees = events.reduce((sum, event) => sum + (event.attendees?.length || 0), 0)
      const ticketsSold = events.reduce((sum, event) => sum + (event.tickets_sold || 0), 0)
      const totalRevenue = events.reduce((sum, event) => sum + (event.revenue || 0), 0)

      setStats({
        totalEvents,
        totalAttendees,
        ticketsSold,
        totalRevenue,
      })

      // Get recent events (last 5)
      const sortedEvents = [...events]
        .sort(
          (a, b) => new Date(b.created_at || b.start_time) - new Date(a.created_at || a.start_time),
        )
        .slice(0, 5)
        .map((event) => ({
          id: event.id,
          title: event.title,
          date: event.date || event.start_time,
          attendees: `${event.attendees?.length || 0}/${event.capacity || '∞'}`,
          status: getEventStatus(event),
          revenue: calculateEventRevenue(event),
        }))

      setRecentEvents(sortedEvents)
    } else {
      // Reset if no events
      setStats({
        totalEvents: 0,
        totalAttendees: 0,
        ticketsSold: 0,
        totalRevenue: 0,
      })
      setRecentEvents([])
    }
  }, [events]) // Only run when events change

  const getEventStatus = (event) => {
    const now = new Date()
    const eventDate = new Date(event.start_time)

    if (eventDate < now) return 'completed'
    if (event.capacity && event.attendees?.length >= event.capacity) return 'sold_out'
    return 'active'
  }

  const calculateEventRevenue = (event) => {
    return (event.attendees?.length || 0) * (event.price || 0)
  }

  const handleDelete = async (eventId) => {
    setDeleteLoading(true)
    try {
      const result = await deleteEvent(eventId)
      if (result.success) {
        setDeleteConfirm(null)
        // Events will be updated automatically via context
      }
    } catch (error) {
      console.error('Error deleting event:', error)
    } finally {
      setDeleteLoading(false)
    }
  }

  const getStatusColor = (status) => {
    const colors = {
      active: 'text-emerald-400 bg-emerald-400/10 border-emerald-400/20 shadow-emerald-400/10',
      completed: 'text-violet-400 bg-violet-400/10 border-violet-400/20 shadow-violet-400/10',
      sold_out: 'text-rose-400 bg-rose-400/10 border-rose-400/20 shadow-rose-400/10',
      draft: 'text-amber-400 bg-amber-400/10 border-amber-400/20 shadow-amber-400/10',
      cancelled: 'text-slate-500 bg-slate-500/10 border-slate-500/20 shadow-slate-500/10',
    }
    return colors[status] || 'text-slate-400 bg-white/5 border-white/10'
  }

  const getStatusText = (status) => {
    const texts = {
      active: 'Active',
      completed: 'Completed',
      sold_out: 'Sold Out',
      draft: 'Draft',
      cancelled: 'Cancelled',
    }
    return texts[status] || status
  }

  const filteredEvents = recentEvents.filter((event) =>
    event.title.toLowerCase().includes(searchTerm.toLowerCase()),
  )

  // Show loading only on initial load, not during subsequent updates
  if (loading && initialLoad) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-primary"></div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-slate-950 py-12 relative overflow-hidden">
      {/* Background Orbs */}
      <div className="absolute top-0 left-0 w-[800px] h-[800px] bg-primary/10 rounded-full blur-[160px] opacity-40 animate-pulse pointer-events-none" />
      <div className="absolute bottom-0 right-0 w-[800px] h-[800px] bg-accent/5 rounded-full blur-[160px] opacity-30 animate-pulse [animation-delay:2s] pointer-events-none" />

      <div className="container mx-auto px-4 relative z-10">
        {/* Header */}
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-10 mb-20 animate-fade-in-up">
          <div>
            <div className="flex items-center space-x-4 mb-4">
              <div className="h-[2px] w-12 bg-primary rounded-full" />
              <span className="text-primary font-black uppercase tracking-[0.5em] text-[10px] italic">Strategic Admin Panel</span>
            </div>
            <h1 className="text-5xl md:text-7xl font-black text-white tracking-tighter uppercase italic leading-none">Admin <span className="text-transparent bg-clip-text bg-gradient-to-r from-primary to-white">Overview</span></h1>
            <p className="text-slate-600 mt-6 font-black uppercase tracking-[0.3em] text-[10px]">Real-time management and system monitoring.</p>
          </div>
          <Link to="/admin/events/create" className="group relative px-10 py-6 bg-white text-secondary font-black rounded-3xl hover:bg-primary hover:text-white transition-all shadow-3xl active:scale-[0.95] flex items-center space-x-4 overflow-hidden italic">
            <div className="absolute inset-0 bg-gradient-to-r from-primary to-accent opacity-0 group-hover:opacity-100 transition-opacity" />
            <Plus className="h-6 w-6 relative z-10 transition-transform group-hover:rotate-90" />
            <span className="text-[11px] uppercase tracking-[0.4em] relative z-10">Create Event</span>
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8 mb-20">
          {[
            { label: 'Total Events', val: stats.totalEvents, icon: Calendar, color: 'text-primary bg-primary/10', trend: 'Global Inventory' },
            { label: 'Total Attendees', val: stats.totalAttendees.toLocaleString(), icon: Users, color: 'text-emerald-400 bg-emerald-400/10', trend: 'Event Pulse' },
            { label: 'Tickets Sold', val: stats.ticketsSold.toLocaleString(), icon: Ticket, color: 'text-violet-400 bg-violet-400/10', trend: 'Sales Velocity' },
            { label: 'Total Revenue', val: `KES ${stats.totalRevenue.toLocaleString()}`, icon: DollarSign, color: 'text-rose-400 bg-rose-400/10', trend: 'Vault Status' }
          ].map((stat, i) => (
            <div
              key={stat.label}
              className="bg-white/[0.03] backdrop-blur-3xl border border-white/10 p-10 rounded-[3.5rem] shadow-3xl animate-fade-in-up group hover:-translate-y-3 transition-all duration-700 relative overflow-hidden"
              style={{ animationDelay: `${i * 100}ms` }}
            >
              <div className="absolute top-0 right-0 w-32 h-32 bg-white/5 rounded-full blur-2xl group-hover:bg-white/10 transition-all" />
              <div className="flex justify-between items-start mb-10 relative z-10">
                <div className={`p-5 rounded-[1.5rem] ${stat.color} transition-all group-hover:scale-110 shadow-3xl`}>
                  <stat.icon className="h-7 w-7" />
                </div>
                <div className="text-[9px] font-black text-slate-600 uppercase tracking-[0.4em] italic">{stat.trend}</div>
              </div>
              <h3 className="text-4xl font-black text-white mb-2 tracking-tighter italic">{stat.val}</h3>
              <p className="text-slate-600 font-black text-[10px] uppercase tracking-[0.3em] italic">{stat.label}</p>
            </div>
          ))}
        </div>

        {/* Search Bar */}
        <div className="bg-white/[0.03] backdrop-blur-3xl border border-white/10 p-6 rounded-[3rem] mb-12 animate-fade-in-up">
          <div className="relative group">
            <Search className="absolute left-8 top-1/2 transform -translate-y-1/2 h-6 w-6 text-slate-700 group-focus-within:text-primary transition-colors" />
            <input
              type="text"
              placeholder="SEARCH EVENTS FOR DATA..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full bg-white/[0.02] border border-white/5 rounded-2xl py-7 pl-20 pr-8 text-white placeholder-slate-800 font-black text-[10px] uppercase tracking-[0.4em] focus:ring-4 focus:ring-primary/20 outline-none transition-all italic"
            />
          </div>
        </div>

        {/* Recent Events Table */}
        <div className="bg-white/[0.03] backdrop-blur-3xl border border-white/10 rounded-[4rem] shadow-3xl animate-fade-in-up overflow-hidden mb-20 relative">
          <div className="absolute top-0 right-0 w-96 h-96 bg-primary/5 rounded-full blur-[100px] -mr-48 -mt-48" />
          <div className="p-12 border-b border-white/10 flex items-center justify-between relative z-10">
            <div className="flex items-center space-x-4">
              <div className="w-2 h-10 bg-primary rounded-full" />
              <h2 className="text-3xl font-black text-white tracking-tighter uppercase italic leading-none">Recent Events</h2>
            </div>
            <Link to="/admin/events" className="px-8 py-4 bg-white/5 border border-white/10 text-slate-500 hover:text-white font-black text-[10px] uppercase tracking-[0.4em] rounded-2xl transition-all italic">
              Access Full Archive
            </Link>
          </div>

          <div className="overflow-x-auto p-8 relative z-10">
            {filteredEvents.length === 0 ? (
              <div className="text-center py-32 group">
                <div className="w-24 h-24 bg-white/5 rounded-[2.5rem] flex items-center justify-center mx-auto mb-10 group-hover:bg-primary/20 transition-all duration-700 animate-pulse">
                  <AlertCircle className="h-10 w-10 text-slate-700 group-hover:text-primary transition-colors" />
                </div>
                <h3 className="text-2xl font-black text-white mb-4 uppercase italic tracking-tighter">No Events Found</h3>
                <p className="text-slate-600 font-black uppercase tracking-[0.3em] text-[10px]">No active events detected at the moment.</p>
                {recentEvents.length === 0 && (
                  <Link to="/admin/events/create" className="mt-12 inline-block px-10 py-5 bg-white text-secondary font-black rounded-2xl hover:bg-primary hover:text-white transition-all shadow-3xl italic">
                    <span className="text-[10px] uppercase tracking-[0.4em]">Establish Initial Identity</span>
                  </Link>
                )}
              </div>
            ) : (
              <table className="w-full text-left">
                <thead>
                  <tr className="border-b border-white/5">
                    <th className="py-8 px-8 text-[10px] font-black text-slate-700 uppercase tracking-[0.4em] italic">Event Titles</th>
                    <th className="py-8 px-8 text-[10px] font-black text-slate-700 uppercase tracking-[0.4em] italic">Event Date</th>
                    <th className="py-8 px-8 text-[10px] font-black text-slate-700 uppercase tracking-[0.4em] italic">Attendees</th>
                    <th className="py-8 px-8 text-[10px] font-black text-slate-700 uppercase tracking-[0.4em] italic">Revenue</th>
                    <th className="py-8 px-8 text-[10px] font-black text-slate-700 uppercase tracking-[0.4em] italic">Status</th>
                    <th className="py-8 px-8 text-[10px] font-black text-slate-700 uppercase tracking-[0.4em] italic text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {filteredEvents.map((event) => (
                    <tr key={event.id} className="group hover:bg-white/[0.04] transition-all duration-500">
                      <td className="py-8 px-8">
                        <div className="font-black text-xl text-white group-hover:text-primary transition-all tracking-tighter uppercase italic">{event.title}</div>
                        <div className="text-[9px] text-slate-600 font-black tracking-widest uppercase mt-2 italic">Ref ID: {event.id.slice(0, 8)}</div>
                      </td>
                      <td className="py-8 px-8">
                        <span className="text-slate-400 font-black uppercase tracking-widest text-xs italic">{new Date(event.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}</span>
                      </td>
                      <td className="py-8 px-8">
                        <div className="flex items-center space-x-3 bg-white/5 py-3 px-5 rounded-2xl border border-white/5 w-fit">
                          <Users className="h-4 w-4 text-primary" />
                          <span className="text-white font-black text-sm tracking-tighter italic">{event.attendees.split('/')[0]}</span>
                          <span className="text-slate-700 font-bold">/</span>
                          <span className="text-slate-500 text-[10px] font-black uppercase tracking-widest">{event.attendees.split('/')[1]}</span>
                        </div>
                      </td>
                      <td className="py-8 px-8">
                        <span className="text-2xl font-black text-white group-hover:text-emerald-400 transition-colors tracking-tighter italic">KES {event.revenue.toLocaleString()}</span>
                      </td>
                      <td className="py-8 px-8">
                        <span className={`px-5 py-2 rounded-xl text-[9px] font-black uppercase tracking-[0.3em] shadow-3xl border border-white/5 italic ${getStatusColor(event.status)}`}>
                          {getStatusText(event.status)}
                        </span>
                      </td>
                      <td className="py-8 px-8 text-right">
                        <div className="flex items-center justify-end space-x-4">
                          <Link to={`/events/${event.id}`} className="w-12 h-12 bg-white/5 border border-white/10 rounded-2xl flex items-center justify-center text-slate-500 hover:text-white hover:bg-primary transition-all shadow-3xl group/icon">
                            <Eye className="h-6 w-6 group-hover/icon:scale-110 transition-transform" />
                          </Link>
                          <Link to={`/admin/events/edit/${event.id}`} className="w-12 h-12 bg-white/5 border border-white/10 rounded-2xl flex items-center justify-center text-slate-500 hover:text-white hover:bg-blue-600 transition-all shadow-3xl group/icon">
                            <Edit3 className="h-6 w-6 group-hover/icon:scale-110 transition-transform" />
                          </Link>
                          <button onClick={() => setDeleteConfirm(event.id)} className="w-12 h-12 bg-white/5 border border-white/10 rounded-2xl flex items-center justify-center text-slate-500 hover:text-white hover:bg-rose-600 transition-all shadow-3xl disabled:opacity-50 group/icon" disabled={deleteLoading}>
                            <Trash2 className="h-6 w-6 group-hover/icon:scale-110 transition-transform" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>

        {/* Quick Actions / Integration */}
        <div className="grid md:grid-cols-3 gap-8 mt-12">
          {[
            { to: '/admin/events', label: 'Events Archive', desc: 'Archive of all platform events', icon: Calendar },
            { to: '/admin/events/create', label: 'Create Event', desc: 'Launch new platform events', icon: Plus }
          ].map((action) => (
            <Link key={action.to} to={action.to} className="bg-white/5 backdrop-blur-3xl border border-white/10 p-8 rounded-[2.5rem] group hover:bg-white/10 transition-all shadow-2xl">
              <div className="flex items-center justify-between mb-6">
                <div className="w-14 h-14 bg-primary/20 rounded-2xl flex items-center justify-center text-primary transition-transform group-hover:scale-110 group-hover:rotate-12">
                  <action.icon className="h-7 w-7" />
                </div>
                <TrendingUp className="h-5 w-5 text-slate-600 group-hover:text-primary transition-colors" />
              </div>
              <h3 className="text-xl font-black text-white group-hover:text-primary transition-colors mb-2">{action.label}</h3>
              <p className="text-slate-500 font-medium text-sm">{action.desc}</p>
            </Link>
          ))}

          <div className="bg-gradient-to-br from-primary to-secondary p-8 rounded-[2.5rem] text-white shadow-2xl relative overflow-hidden group">
            <div className="absolute top-0 right-0 p-8 opacity-20 transform translate-x-4 -translate-y-4 transition-transform group-hover:translate-x-0 group-hover:translate-y-0">
              <TrendingUp className="h-32 w-32" />
            </div>
            <div className="relative z-10">
              <h3 className="text-2xl font-black mb-2 tracking-tight">System Status</h3>
              <p className="text-white/80 font-medium mb-6">System Operational</p>
              <div className="flex items-center space-x-2">
                <div className="w-2 h-2 bg-white rounded-full animate-ping" />
                <span className="text-[10px] font-black uppercase tracking-widest">v4.0.2 Stable</span>
              </div>
            </div>
          </div>
        </div>

        {/* Delete Confirmation Modal */}
        {deleteConfirm && (
          <div className="fixed inset-0 bg-slate-950/90 backdrop-blur-2xl flex items-center justify-center p-8 z-[100] animate-fade-in">
            <div className="bg-slate-900 border border-white/10 rounded-[4rem] max-w-lg w-full p-16 shadow-3xl animate-fade-in-up relative overflow-hidden">
              <div className="absolute top-0 right-0 w-64 h-64 bg-rose-500/10 rounded-full blur-[80px] -mr-32 -mt-32" />
              <div className="w-24 h-24 bg-rose-500/10 rounded-[2.5rem] flex items-center justify-center mx-auto mb-10 border border-rose-500/20">
                <AlertCircle className="h-10 w-10 text-rose-500" />
              </div>
              <h3 className="text-4xl font-black text-white text-center mb-6 tracking-tighter uppercase italic">Delete Event</h3>
              <p className="text-slate-500 text-center font-black uppercase tracking-[0.3em] text-[10px] mb-12 leading-relaxed italic">
                You are about to permanently delete an event from the system. This action is irreversible and all linked attendees will lose access.
              </p>
              <div className="grid grid-cols-2 gap-8">
                <button
                  onClick={() => setDeleteConfirm(null)}
                  className="bg-white/5 border border-white/10 text-slate-500 font-black py-6 rounded-3xl hover:bg-white/10 hover:text-white transition-all uppercase tracking-[0.4em] text-[10px] italic"
                  disabled={deleteLoading}
                >
                  Cancel
                </button>
                <button
                  onClick={() => handleDelete(deleteConfirm)}
                  className="bg-rose-600 text-white font-black py-6 rounded-3xl hover:bg-rose-700 active:scale-[0.98] transition-all shadow-3xl shadow-rose-900/40 uppercase tracking-[0.4em] text-[10px] italic"
                  disabled={deleteLoading}
                >
                  {deleteLoading ? 'Deleting...' : 'Delete'}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

export default AdminDashboard
