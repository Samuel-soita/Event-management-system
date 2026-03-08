import React, { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../../contexts/AuthContext'
import { useFeedback } from '../../contexts/FeedbackContext'
import { useNotifications } from '../../contexts/NotificationContext'

import {
  Calendar,
  Ticket,
  Users,
  Star,
  Settings,
  Bell,
  TrendingUp,
  Eye,
  Edit3,
  Save,
  X,
  MessageSquare,
  Send,
  Trash2,
  Zap,
} from 'lucide-react'

const Dashboard = () => {
  const { addNotification } = useNotifications()
  const { user, updateProfile, deleteAccount } = useAuth()
  const { submitFeedback, fetchFeedbacks, feedbacks, loading: feedbackLoading } = useFeedback()

  const [stats, setStats] = useState({ upcomingEvents: 0, pastEvents: 0, tickets: 0, notifications: 0 })
  const [recentEvents, setRecentEvents] = useState([])
  const [loading, setLoading] = useState(true)
  const [isEditing, setIsEditing] = useState(false)
  const [profileData, setProfileData] = useState({ username: '', email: '' })
  const [isSaving, setIsSaving] = useState(false)
  const [saveMessage, setSaveMessage] = useState('')
  const [feedbackMessage, setFeedbackMessage] = useState('')
  const [submittingFeedback, setSubmittingFeedback] = useState(false)
  const [feedbackSuccess, setFeedbackSuccess] = useState('')
  const [hasFetchedFeedbacks, setHasFetchedFeedbacks] = useState(false)
  const [localFeedbacks, setLocalFeedbacks] = useState([])
  const [isDeleting, setIsDeleting] = useState(false)

  useEffect(() => {
    // Load stats & recent events
    setTimeout(() => {
      setStats({ upcomingEvents: 3, pastEvents: 12, tickets: 15, notifications: 2 })
      setRecentEvents([
        { id: 1, title: 'Tech Innovation Conference', date: '2024-07-22', status: 'confirmed', type: 'conference' },
        { id: 2, title: 'Summer Music Festival', date: '2024-06-15', status: 'confirmed', type: 'concert' },
        { id: 3, title: 'Digital Art Workshop', date: '2024-08-05', status: 'pending', type: 'workshop' },
      ])
      setLoading(false)
    }, 1000)
  }, [])

  useEffect(() => { if (feedbacks.length > 0) setLocalFeedbacks(feedbacks) }, [feedbacks])

  useEffect(() => {
    if (user?.role === 'admin' && !hasFetchedFeedbacks) { fetchFeedbacks(); setHasFetchedFeedbacks(true) }
  }, [user, fetchFeedbacks, hasFetchedFeedbacks])

  useEffect(() => { setHasFetchedFeedbacks(false) }, [user])

  useEffect(() => { if (user) setProfileData({ username: user.username || '', email: user.email || '' }) }, [user])

  useEffect(() => {
    const hasSeenWelcome = localStorage.getItem('has_seen_welcome')
    if (!hasSeenWelcome) {
      setTimeout(() => {
        addNotification({ title: 'Welcome to EventHub! 🎉', message: 'Get started by exploring events and registering for your favorites.', type: 'info' })
        localStorage.setItem('has_seen_welcome', 'true')
      }, 1000)
    }
  }, [addNotification])

  const getStatusColor = (status) => ({
    confirmed: 'text-green-600 bg-green-50',
    pending: 'text-yellow-600 bg-yellow-50',
    cancelled: 'text-red-600 bg-red-50',
  }[status] || 'text-gray-600 bg-gray-50')

  const getTypeColor = (type) => ({
    conference: 'bg-conference', concert: 'bg-concert', workshop: 'bg-workshop', meetup: 'bg-meetup', sports: 'bg-sports',
  }[type] || 'bg-primary')

  const handleEditToggle = () => {
    if (isEditing) setProfileData({ username: user.username || '', email: user.email || '' }); setSaveMessage('')
    setIsEditing(!isEditing)
  }

  const handleInputChange = (e) => { const { name, value } = e.target; setProfileData(prev => ({ ...prev, [name]: value })) }

  const handleSaveProfile = async () => {
    if (!profileData.username.trim()) { setSaveMessage('Please enter a username'); return }
    if (!profileData.email.trim()) { setSaveMessage('Please enter an email address'); return }

    setIsSaving(true); setSaveMessage('')
    try {
      const result = await updateProfile(profileData)
      if (result.success) { setSaveMessage('Profile updated successfully!'); setIsEditing(false); setTimeout(() => setSaveMessage(''), 3000) }
      else setSaveMessage(result.error || 'Failed to update profile')
    } catch (error) { setSaveMessage(error.message || 'Failed to update profile. Please try again.') }
    finally { setIsSaving(false) }
  }

  const handleSubmitFeedback = async (e) => {
    e.preventDefault()
    if (!feedbackMessage.trim()) return

    setSubmittingFeedback(true); setFeedbackSuccess('')
    try {
      const result = await submitFeedback({ message: feedbackMessage.trim(), event_id: null })
      if (result.success) {
        const newFeedback = { id: Date.now(), message: feedbackMessage.trim(), user_id: user?.id || 'current', event_id: null, created_at: new Date().toISOString(), isTemporary: true }
        setFeedbackMessage(''); setFeedbackSuccess('Thank you for your feedback!')
        if (user?.role === 'admin') { setLocalFeedbacks(prev => [newFeedback, ...prev]); setHasFetchedFeedbacks(false); await fetchFeedbacks() }
        setTimeout(() => setFeedbackSuccess(''), 5000)
      } else { setFeedbackSuccess('Failed to submit feedback. Please try again.') }
    } catch { setFeedbackSuccess('An error occurred while submitting feedback.') }
    finally { setSubmittingFeedback(false) }
  }

  const handleDeleteAccount = async () => {
    if (!window.confirm('Are you sure you want to delete your account? This action cannot be undone.')) return
    setIsDeleting(true)
    try {
      const result = await deleteAccount()
      if (result.success) { window.location.href = '/' }
      else { alert(result.error || 'Failed to delete account') }
    } catch (err) { alert(err.message || 'Error deleting account') }
    finally { setIsDeleting(false) }
  }

  const displayFeedbacks = localFeedbacks.filter(fb => !fb.isTemporary || feedbacks.some(realFb => realFb.id === fb.id)).sort((a, b) => new Date(b.created_at) - new Date(a.created_at))

  if (loading) return <div className="min-h-screen flex items-center justify-center"><div className="animate-spin rounded-full h-32 w-32 border-b-2 border-primary"></div></div>

  return (
    <div className="min-h-screen bg-slate-950 py-12 relative overflow-hidden">
      {/* Background Orbs */}
      <div className="absolute top-0 right-0 w-full h-[600px] bg-primary/10 rounded-full blur-[120px] opacity-40 animate-pulse pointer-events-none" />
      <div className="absolute bottom-0 left-0 w-full h-[600px] bg-accent/5 rounded-full blur-[120px] opacity-30 animate-pulse [animation-delay:2s] pointer-events-none" />

      <div className="container mx-auto px-4 relative z-10 max-w-7xl">
        {/* Welcome Header */}
        <div className="mb-20 animate-fade-in-up">
          <div className="flex items-center space-x-6 mb-4">
            <div className="h-[2px] w-16 bg-gradient-to-r from-primary to-transparent rounded-full" />
            <span className="text-primary font-black uppercase tracking-[0.5em] text-[10px] italic">User Dashboard</span>
          </div>
          <h1 className="text-5xl md:text-7xl font-black text-white tracking-tighter uppercase italic leading-none">
            Welcome, <span className="text-transparent bg-clip-text bg-gradient-to-r from-primary to-white">{user?.username}</span>
          </h1>
          <p className="text-slate-500 mt-6 font-black uppercase tracking-[0.3em] text-[10px]">Status: <span className="text-emerald-500">Online</span></p>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8 mb-20">
          {[
            { label: 'Upcoming', val: stats.upcomingEvents, icon: Calendar, color: 'from-blue-600 to-cyan-500' },
            { label: 'Past Events', val: stats.pastEvents, icon: TrendingUp, color: 'from-emerald-600 to-teal-500' },
            { label: 'Tickets', val: stats.tickets, icon: Ticket, color: 'from-violet-600 to-purple-500' },
            { label: 'Alerts', val: stats.notifications, icon: Bell, color: 'from-amber-600 to-orange-500' }
          ].map((stat, i) => (
            <div key={stat.label} className="group relative" style={{ animationDelay: `${i * 100}ms` }}>
              <div className="bg-white/[0.03] backdrop-blur-3xl border border-white/10 p-10 rounded-[3rem] shadow-3xl hover:-translate-y-3 transition-all duration-700 overflow-hidden">
                <div className="absolute inset-0 bg-gradient-to-br from-white/5 to-transparent pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity" />
                <div className={`w-14 h-14 rounded-2xl bg-gradient-to-br ${stat.color} p-0.5 mb-8 shadow-2xl`}>
                  <div className="w-full h-full bg-slate-950 rounded-[0.9rem] flex items-center justify-center">
                    <stat.icon className="h-7 w-7 text-white group-hover:scale-110 transition-transform" />
                  </div>
                </div>
                <div className="flex flex-col">
                  <span className="text-5xl font-black text-white tracking-tighter mb-1 leading-none">{stat.val}</span>
                  <span className="text-[10px] font-black text-slate-500 uppercase tracking-[0.3em] italic">{stat.label} Overview</span>
                </div>
              </div>
            </div>
          ))}
        </div>

        <div className="grid lg:grid-cols-3 gap-10">
          {/* Main Column */}
          <div className="lg:col-span-2 space-y-10">
            {/* Recent Events Section */}
            <div className="bg-white/[0.03] backdrop-blur-3xl border border-white/10 rounded-[3rem] p-10 md:p-12 shadow-3xl animate-fade-in-up">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 mb-12">
                <div>
                  <h3 className="text-3xl font-black text-white tracking-tighter uppercase italic">Recent Events</h3>
                  <p className="text-slate-600 text-[10px] font-black uppercase tracking-[0.3em] mt-2">Your latest activity</p>
                </div>
                <Link to="/my-events" className="px-8 py-3 bg-white/5 border border-white/10 rounded-2xl text-white font-black text-[10px] uppercase tracking-[0.3em] hover:bg-primary transition-all text-center">
                  View All Events
                </Link>
              </div>

              <div className="space-y-6">
                {recentEvents.map((event, index) => (
                  <div
                    key={event.id}
                    className="flex flex-col sm:flex-row sm:items-center justify-between p-6 bg-white/[0.02] border border-white/[0.05] rounded-[2rem] hover:bg-white/[0.05] hover:border-white/10 transition-all group/item"
                    style={{ animationDelay: `${index * 100}ms` }}
                  >
                    <div className="flex items-center space-x-6 mb-4 sm:mb-0">
                      <div className={`w-16 h-16 rounded-2xl flex items-center justify-center text-white shadow-2xl transition-transform group-hover/item:rotate-6 ${getTypeColor(event.type)}`}>
                        <Zap className="h-8 w-8" />
                      </div>
                      <div>
                        <h4 className="font-black text-white text-lg tracking-tight uppercase group-hover/item:text-primary transition-colors">{event.title}</h4>
                        <div className="flex items-center space-x-3 mt-1">
                          <p className="text-[10px] font-black text-slate-600 uppercase tracking-widest">{new Date(event.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}</p>
                          <div className="w-1 h-1 bg-slate-800 rounded-full" />
                          <p className="text-[10px] font-black text-slate-600 uppercase tracking-widest">{event.type}</p>
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center space-x-6 self-end sm:self-auto">
                      <span className={`px-5 py-2 rounded-xl text-[9px] font-black uppercase tracking-[0.2em] shadow-lg border border-white/5 ${getStatusColor(event.status)}`}>
                        {event.status}
                      </span>
                      <Link
                        to={`/events/${event.id}`}
                        className="w-12 h-12 bg-white/5 border border-white/10 rounded-2xl flex items-center justify-center text-slate-500 hover:text-white hover:bg-primary hover:border-primary transition-all shadow-xl"
                      >
                        <Eye className="h-6 w-6" />
                      </Link>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Feedback Section */}
            {user?.role !== 'admin' && (
              <div className="bg-white/[0.02] backdrop-blur-3xl border border-white/10 rounded-[3rem] p-10 md:p-12 shadow-3xl">
                <div className="flex items-center space-x-5 mb-10">
                  <div className="p-4 bg-primary/20 border border-primary/20 rounded-2xl text-primary">
                    <MessageSquare className="h-7 w-7" />
                  </div>
                  <div>
                    <h3 className="text-3xl font-black text-white tracking-tighter uppercase italic">Feedback</h3>
                    <p className="text-slate-600 text-[10px] font-black uppercase tracking-[0.3em] mt-2">Send us your thoughts</p>
                  </div>
                </div>

                {feedbackSuccess && (
                  <div className={`mb-8 p-6 rounded-[1.5rem] flex items-center space-x-4 animate-shake border ${feedbackSuccess.includes('Thank you') ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20' : 'bg-rose-500/10 text-rose-400 border-rose-500/20'}`}>
                    <AlertCircle className="h-6 w-6 shrink-0" />
                    <span className="text-[10px] font-black uppercase tracking-widest">{feedbackSuccess}</span>
                  </div>
                )}

                <form onSubmit={handleSubmitFeedback} className="space-y-6">
                  <div className="relative group">
                    <textarea
                      value={feedbackMessage}
                      onChange={(e) => setFeedbackMessage(e.target.value)}
                      placeholder="Share your feedback with us..."
                      rows={5}
                      className="w-full bg-white/5 border border-white/10 rounded-[2rem] p-8 text-white placeholder-slate-700 font-bold focus:outline-none focus:ring-4 focus:ring-primary/20 focus:border-primary/50 transition-all resize-none text-sm leading-relaxed"
                      maxLength={500}
                    />
                    <div className="absolute bottom-6 right-8 text-[10px] font-black text-slate-700 uppercase tracking-widest italic">
                      {feedbackMessage.length} / 500 characters
                    </div>
                  </div>
                  <button
                    type="submit"
                    disabled={!feedbackMessage.trim() || submittingFeedback}
                    className="group/btn relative w-full md:w-auto px-12 py-5 bg-white/5 border border-white/10 text-white font-black rounded-2xl hover:bg-primary hover:border-primary active:scale-[0.98] transition-all duration-500 disabled:opacity-20 flex items-center justify-center space-x-4 shadow-2xl overflow-hidden"
                  >
                    <span className="relative z-10 flex items-center text-[10px] font-black uppercase tracking-[0.4em]">
                      {submittingFeedback ? (
                        <div className="animate-spin rounded-full h-5 w-5 border-4 border-white/20 border-t-white"></div>
                      ) : (
                        <>
                          <Send className="h-5 w-5" />
                          <span className="ml-3">Send Feedback</span>
                        </>
                      )}
                    </span>
                    <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/5 to-transparent -translate-x-full group-hover/btn:translate-x-full transition-transform duration-1000" />
                  </button>
                </form>
              </div>
            )}

            {/* Admin Analytics View */}
            {user?.role === 'admin' && (
              <div className="bg-white/5 backdrop-blur-3xl border border-white/10 rounded-[2.5rem] p-8 md:p-10 shadow-2xl">
                <div className="flex items-center justify-between mb-8">
                  <div className="flex items-center space-x-3">
                    <div className="p-3 bg-primary rounded-2xl text-white">
                      <MessageSquare className="h-6 w-6" />
                    </div>
                    <h3 className="text-2xl font-black text-white tracking-tight">Feedback Stream</h3>
                  </div>
                  <span className="bg-white/10 text-white text-[10px] font-black px-4 py-2 rounded-full uppercase tracking-widest border border-white/10">
                    {displayFeedbacks.length} signals
                  </span>
                </div>

                {feedbackLoading ? (
                  <div className="flex justify-center py-20">
                    <div className="animate-spin rounded-full h-10 w-10 border-4 border-primary/20 border-t-primary"></div>
                  </div>
                ) : displayFeedbacks.length > 0 ? (
                  <div className="space-y-6 max-h-[500px] overflow-y-auto pr-2 custom-scrollbar">
                    {displayFeedbacks.slice(0, 5).map(fb => (
                      <div key={fb.id} className={`p-6 rounded-3xl border transition-all ${fb.isTemporary ? 'bg-primary/5 border-primary/20 opacity-70 italic' : 'bg-white/[0.02] border-white/10 hover:bg-white/5'}`}>
                        <p className="text-slate-300 font-medium leading-relaxed mb-4">"{fb.message}"</p>
                        <div className="flex justify-between items-center pt-4 border-t border-white/5">
                          <div className="flex items-center space-x-3">
                            <div className="w-8 h-8 rounded-lg bg-primary/20 flex items-center justify-center text-primary text-xs font-black">
                              {fb.user_name?.charAt(0).toUpperCase() || '?'}
                            </div>
                            <span className="text-xs font-bold text-slate-500">
                              @{fb.user_name || 'anonymous'} {fb.event_id && `· Event #${fb.event_id}`}
                            </span>
                          </div>
                          <span className="text-[10px] font-black text-slate-600 uppercase tracking-widest">
                            {new Date(fb.created_at).toLocaleDateString()}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-20 group">
                    <div className="w-20 h-20 bg-white/5 rounded-[2rem] flex items-center justify-center mx-auto mb-6 group-hover:bg-primary/20 transition-colors">
                      <MessageSquare className="h-10 w-10 text-slate-600 group-hover:text-primary transition-colors" />
                    </div>
                    <p className="text-slate-500 font-bold uppercase tracking-widest text-xs">No incoming transmissions</p>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Sidebar */}
          <div className="space-y-10">
            {/* Quick Actions Card */}
            <div className="bg-white/[0.03] backdrop-blur-3xl border border-white/10 rounded-[3rem] p-10 shadow-3xl animate-fade-in-up">
              <h3 className="text-xl font-black text-white tracking-tighter uppercase italic mb-8">System Access</h3>
              <div className="grid grid-cols-1 gap-4">
                {[
                  { to: '/events', label: 'Explore Events', icon: Calendar, color: 'text-primary' },
                  { to: '/tickets', label: 'My Tickets', icon: Ticket, color: 'text-accent' },
                  { to: '/settings', label: 'Profile Settings', icon: Settings, color: 'text-slate-400' }
                ].map((link) => (
                  <Link
                    key={link.to}
                    to={link.to}
                    className="flex items-center group p-5 bg-white/[0.02] border border-white/[0.05] rounded-2xl hover:bg-white/[0.06] hover:border-white/10 transition-all font-black text-[10px] uppercase tracking-[0.3em] text-slate-400 hover:text-white"
                  >
                    <div className={`p-3 bg-white/5 rounded-xl mr-5 transition-all group-hover:scale-110 group-hover:bg-primary/10 ${link.color}`}>
                      <link.icon className="h-5 w-5" />
                    </div>
                    {link.label}
                  </Link>
                ))}
              </div>
            </div>

            {/* Profile Information */}
            <div className="bg-white/[0.03] backdrop-blur-3xl border border-white/10 rounded-[3rem] p-10 shadow-3xl relative overflow-hidden group">
              <div className="absolute top-0 right-0 p-6">
                {!isEditing && (
                  <button
                    onClick={handleEditToggle}
                    className="p-4 bg-white/5 hover:bg-primary border border-white/10 rounded-2xl text-slate-500 hover:text-white transition-all shadow-2xl"
                  >
                    <Edit3 className="h-5 w-5" />
                  </button>
                )}
              </div>

              <div className="text-center mb-10 pt-8">
                <div className="relative inline-block mb-10">
                  <div className="w-32 h-32 bg-gradient-to-br from-primary via-accent to-primary rounded-[3rem] flex items-center justify-center text-white text-5xl font-black shadow-3xl group-hover:rotate-6 transition-transform duration-700">
                    {profileData.username?.charAt(0).toUpperCase() || 'U'}
                  </div>
                  <div className="absolute -bottom-3 -right-3 w-12 h-12 bg-slate-950 border-4 border-slate-900 rounded-2xl flex items-center justify-center shadow-2xl">
                    <div className="w-3.5 h-3.5 bg-emerald-500 rounded-full animate-pulse shadow-[0_0_15px_rgba(16,185,129,0.5)]" />
                  </div>
                </div>

                {isEditing ? (
                  <div className="space-y-6 px-2">
                    <div className="space-y-3">
                      <label className="text-[10px] font-black text-slate-600 uppercase tracking-[0.3em] ml-2 italic text-left block">Username</label>
                      <input
                        name="username"
                        value={profileData.username}
                        onChange={handleInputChange}
                        className="w-full bg-white/5 border border-white/10 rounded-2xl px-6 py-4 text-white font-bold focus:ring-4 focus:ring-primary/20 focus:border-primary/50 outline-none transition-all text-sm"
                        placeholder="Username"
                      />
                    </div>
                    <div className="space-y-3">
                      <label className="text-[10px] font-black text-slate-600 uppercase tracking-[0.3em] ml-2 italic text-left block">Email Address</label>
                      <input
                        name="email"
                        value={profileData.email}
                        onChange={handleInputChange}
                        className="w-full bg-white/5 border border-white/10 rounded-2xl px-6 py-4 text-white font-bold focus:ring-4 focus:ring-primary/20 focus:border-primary/50 outline-none transition-all text-sm"
                        placeholder="Email"
                      />
                    </div>
                  </div>
                ) : (
                  <>
                    <h3 className="text-3xl font-black text-white tracking-tighter uppercase italic">{profileData.username}</h3>
                    <p className="text-slate-600 font-bold text-[10px] uppercase tracking-[0.2em] mt-3">{profileData.email}</p>
                    <div className="mt-8 flex flex-wrap justify-center gap-3">
                      <span className="px-4 py-2 bg-primary/20 border border-primary/20 text-primary text-[10px] font-black uppercase tracking-[0.3em] rounded-xl italic">
                        {user?.role} ROLE
                      </span>
                      <span className="px-4 py-2 bg-white/5 border border-white/10 text-slate-500 text-[10px] font-black uppercase tracking-[0.3em] rounded-xl italic">
                        VERIFIED USER
                      </span>
                    </div>
                  </>
                )}
              </div>

              {saveMessage && (
                <div className={`mb-8 p-6 rounded-2xl text-[10px] font-black uppercase tracking-widest flex items-center space-x-3 border ${saveMessage.includes('success') ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/10' : 'bg-rose-500/10 text-rose-400 border-rose-500/10'}`}>
                  <AlertCircle className="h-5 w-5 shrink-0" />
                  <span>{saveMessage}</span>
                </div>
              )}

              {isEditing ? (
                <div className="grid grid-cols-2 gap-4 mt-10">
                  <button
                    onClick={handleSaveProfile}
                    disabled={isSaving}
                    className="bg-primary text-white font-black py-5 rounded-2xl hover:bg-primary-hover transition-all disabled:opacity-50 flex items-center justify-center uppercase tracking-widest text-xs shadow-xl"
                  >
                    {isSaving ? <div className="animate-spin rounded-full h-5 w-5 border-4 border-white/20 border-t-white" /> : 'Save Changes'}
                  </button>
                  <button
                    onClick={handleEditToggle}
                    className="bg-white/5 border border-white/10 text-white font-black py-5 rounded-2xl hover:bg-white/10 transition-all uppercase tracking-widest text-xs"
                  >
                    Cancel
                  </button>
                </div>
              ) : (
                <button
                  onClick={handleDeleteAccount}
                  disabled={isDeleting}
                  className="w-full mt-10 bg-rose-500/5 border border-rose-500/20 text-rose-500/50 font-black py-5 rounded-2xl hover:bg-rose-500 hover:text-white transition-all flex items-center justify-center space-x-4 group/del shadow-2xl uppercase tracking-[0.4em] text-[10px] italic"
                >
                  {isDeleting ? <div className="animate-spin rounded-full h-5 w-5 border-4 border-rose-500/20 border-t-rose-500" /> : <Trash2 className="h-6 w-6 group-hover/del:animate-bounce" />}
                  <span>{isDeleting ? 'Deleting Account...' : 'Delete Account'}</span>
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      <style jsx>{`
        .custom-scrollbar::-webkit-scrollbar { width: 4px; }
        .custom-scrollbar::-webkit-scrollbar-track { background: transparent; }
        .custom-scrollbar::-webkit-scrollbar-thumb { background: rgba(255, 255, 255, 0.1); border-radius: 20px; }
        .custom-scrollbar::-webkit-scrollbar-thumb:hover { background: rgba(255, 255, 255, 0.2); }
      `}</style>
    </div>
  )
}


export default Dashboard
