import React, { useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { useAuth } from '../../contexts/AuthContext'
import NotificationBell from '../Notification/NotificationBell.jsx'
import { Calendar, User, LogOut, Settings, Ticket, Menu, X, Search, Home } from 'lucide-react'

const Header = () => {
  const { user, logout } = useAuth()
  const location = useLocation()
  const [isMenuOpen, setIsMenuOpen] = useState(false)
  const [isUserMenuOpen, setIsUserMenuOpen] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')

  const navigation = [
    { name: 'Home', href: '/', icon: Home },
    { name: 'Events', href: '/events', icon: Calendar },
    { name: 'My Events', href: '/my-events', icon: Ticket },
  ]

  const isActive = (path) => location.pathname === path

  const handleLogout = () => {
    logout()
    setIsUserMenuOpen(false)
    setIsMenuOpen(false)
  }

  const closeAllMenus = () => {
    setIsMenuOpen(false)
    setIsUserMenuOpen(false)
  }

  const handleSearch = (e) => {
    e.preventDefault()
    // Implement search functionality
    console.log('Searching for:', searchQuery)
  }

  return (
    <header className="bg-slate-900/80 backdrop-blur-3xl border-b border-white/5 sticky top-0 z-50 transition-all duration-500">
      <div className="container mx-auto px-4 lg:px-12">
        <div className="flex items-center justify-between h-24">
          {/* Logo */}
          <Link to="/" className="flex items-center space-x-4 group" onClick={closeAllMenus}>
            <div className="p-2.5 bg-primary rounded-2xl text-white shadow-2xl shadow-primary/30 group-hover:scale-110 group-hover:rotate-6 transition-all duration-500">
              <Calendar className="h-6 w-6" />
            </div>
            <span className="text-2xl font-black tracking-tighter text-white">
              Event<span className="text-primary italic">Hub</span>
            </span>
          </Link>

          {/* Search Bar - Desktop */}
          <div className="hidden lg:flex flex-1 max-w-xl mx-16">
            <form onSubmit={handleSearch} className="relative w-full group">
              <input
                type="text"
                placeholder="Search events..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full px-8 py-3.5 pl-14 rounded-2xl bg-white/5 border border-white/10 text-white placeholder-slate-600 focus:outline-none focus:ring-4 focus:ring-primary/20 focus:border-primary/50 focus:bg-white/10 transition-all duration-500 font-medium"
              />
              <Search className="absolute left-5 top-4 h-5 w-5 text-slate-600 group-focus-within:text-primary transition-colors" />
              <div className="absolute right-4 top-3.5 px-2 py-1 bg-white/5 border border-white/10 rounded-lg text-[10px] text-slate-500 font-black uppercase tracking-widest hidden group-focus-within:block animate-fade-in">
                Search
              </div>
            </form>
          </div>

          {/* Desktop Navigation */}
          <nav className="hidden md:flex items-center space-x-2">
            {navigation.map((item) => {
              const Icon = item.icon
              return (
                <Link
                  key={item.name}
                  to={item.href}
                  className={`flex items-center space-x-3 px-6 py-3 rounded-2xl text-xs font-black uppercase tracking-widest transition-all duration-500 ${isActive(item.href)
                    ? 'bg-primary text-white shadow-2xl shadow-primary/40'
                    : 'text-slate-400 hover:bg-white/5 hover:text-white'
                    }`}
                >
                  <Icon className="h-4 w-4" />
                  <span>{item.name}</span>
                </Link>
              )
            })}
            {user?.role === 'admin' && (
              <Link
                to="/admin"
                className={`flex items-center space-x-3 px-6 py-3 rounded-2xl text-xs font-black uppercase tracking-widest transition-all duration-500 ${location.pathname.startsWith('/admin')
                  ? 'bg-accent text-white shadow-2xl shadow-accent/40'
                  : 'text-slate-400 hover:bg-white/5 hover:text-white'
                  }`}
              >
                <Settings className="h-4 w-4" />
                <span>Dashboard</span>
              </Link>
            )}
          </nav>

          {/* User Actions Area */}
          <div className="flex items-center space-x-6">
            {/* Mobile Search Toggle */}
            <button className="md:hidden p-3 bg-white/5 hover:bg-white/10 rounded-2xl transition-all">
              <Search className="h-5 w-5 text-slate-400" />
            </button>

            {user ? (
              <div className="flex items-center space-x-6">
                <div className="hidden sm:block">
                  <NotificationBell />
                </div>
                <div className="relative">
                  <button
                    onClick={() => setIsUserMenuOpen(!isUserMenuOpen)}
                    className="flex items-center space-x-3 p-1.5 hover:bg-white/5 rounded-2xl transition-all duration-500 border border-transparent hover:border-white/10 group"
                  >
                    <div className="w-10 h-10 bg-primary/20 text-primary rounded-xl flex items-center justify-center shadow-2xl group-hover:bg-primary group-hover:text-white transition-all duration-500 relative">
                      <div className="absolute inset-0 bg-primary/20 rounded-xl animate-ping group-hover:hidden" />
                      <User className="h-5 w-5 relative z-10" />
                    </div>
                    <span className="hidden lg:block text-xs font-black text-white px-1 uppercase tracking-widest">
                      {user.username || 'Agent'}
                    </span>
                  </button>

                  {/* Dropdown */}
                  {isUserMenuOpen && (
                    <div className="absolute right-0 mt-4 w-72 bg-slate-900 border border-white/10 rounded-[2.5rem] shadow-[0_32px_64px_-16px_rgba(0,0,0,0.5)] py-4 z-50 animate-bounce-in overflow-hidden backdrop-blur-3xl">
                      <div className="px-6 py-4 border-b border-white/5 mb-2">
                        <p className="text-sm font-black text-white truncate uppercase tracking-widest">{user.username || user.email}</p>
                        <div className="flex items-center space-x-2 mt-2">
                          <div className="w-1.5 h-1.5 bg-emerald-500 rounded-full animate-pulse" />
                          <p className="text-[10px] text-slate-500 font-black uppercase tracking-[0.2em]">{user.role} Status Active</p>
                        </div>
                      </div>
                      <div className="px-2 space-y-1">
                        <Link to="/dashboard" className="flex items-center space-x-4 px-6 py-4 text-slate-400 hover:bg-white/5 hover:text-primary rounded-2xl transition-all text-[10px] font-black uppercase tracking-widest" onClick={() => setIsUserMenuOpen(false)}>
                          <Home className="h-4 w-4" />
                          <span>Dashboard</span>
                        </Link>
                        <Link to="/tickets" className="flex items-center space-x-4 px-6 py-4 text-slate-400 hover:bg-white/5 hover:text-primary rounded-2xl transition-all text-[10px] font-black uppercase tracking-widest" onClick={() => setIsUserMenuOpen(false)}>
                          <Ticket className="h-4 w-4" />
                          <span>My Tickets</span>
                        </Link>
                        {user.role === 'admin' && (
                          <Link
                            to="/admin"
                            className="flex items-center space-x-4 px-6 py-4 text-slate-400 hover:bg-white/5 hover:text-accent rounded-2xl transition-all text-[10px] font-black uppercase tracking-widest"
                            onClick={() => setIsUserMenuOpen(false)}
                          >
                            <Settings className="h-4 w-4" />
                            <span>Admin Panel</span>
                          </Link>
                        )}
                      </div>
                      <div className="border-t border-white/5 mt-4 pt-2 px-2">
                        <button onClick={handleLogout} className="flex items-center space-x-4 w-full px-6 py-4 text-rose-500 hover:bg-rose-500/10 rounded-2xl transition-all text-[10px] font-black uppercase tracking-widest">
                          <LogOut className="h-4 w-4" />
                          <span>Logout</span>
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            ) : (
              <div className="hidden md:flex items-center space-x-4">
                <Link to="/login" className="px-6 py-3 text-xs font-black text-slate-400 hover:text-white uppercase tracking-widest transition-all">
                  Login
                </Link>
                <Link to="/register" className="px-8 py-3.5 text-xs font-black bg-primary text-white hover:bg-primary-hover rounded-2xl shadow-3xl shadow-primary/30 transition-all uppercase tracking-[0.2em]">
                  Register
                </Link>
              </div>
            )}

            {/* Mobile Menu Toggle */}
            <button
              className="md:hidden w-12 h-12 flex items-center justify-center bg-white/5 hover:bg-white/10 rounded-2xl transition-all"
              onClick={() => setIsMenuOpen(!isMenuOpen)}
            >
              {isMenuOpen ? <X className="h-6 w-6 text-white" /> : <Menu className="h-6 w-6 text-white" />}
            </button>
          </div>
        </div>

        {/* Mobile Navigation Panel */}
        {isMenuOpen && (
          <div className="md:hidden py-10 border-t border-white/5 animate-fade-in container mx-auto px-4">
            {/* Mobile Search Bar */}
            <div className="mb-10 group">
              <form onSubmit={handleSearch} className="relative">
                <input
                  type="text"
                  placeholder="Search..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full px-8 py-4 pl-14 rounded-2xl bg-white/5 border border-white/10 text-white placeholder-slate-600 focus:outline-none focus:ring-4 focus:ring-primary/20 transition-all font-bold"
                />
                <Search className="absolute left-5 top-4.5 h-5 w-5 text-slate-600" />
              </form>
            </div>

            <nav className="flex flex-col space-y-4">
              {navigation.map((item) => {
                const Icon = item.icon
                return (
                  <Link
                    key={item.name}
                    to={item.href}
                    className={`flex items-center space-x-6 px-6 py-5 rounded-3xl transition-all ${isActive(item.href) ? 'bg-primary text-white shadow-2xl shadow-primary/30' : 'text-slate-400 hover:bg-white/5 hover:text-white'}`}
                    onClick={closeAllMenus}
                  >
                    <Icon className="h-6 w-6" />
                    <span className="text-lg font-black uppercase tracking-widest">{item.name}</span>
                  </Link>
                )
              })}

              {user?.role === 'admin' && (
                <Link
                  to="/admin"
                  className={`flex items-center space-x-6 px-6 py-5 rounded-3xl transition-all ${location.pathname.startsWith('/admin')
                    ? 'bg-accent text-white shadow-2xl shadow-accent/30'
                    : 'text-slate-400 hover:bg-white/5 hover:text-white'
                    }`}
                  onClick={closeAllMenus}
                >
                  <Settings className="h-6 w-6" />
                  <span className="text-lg font-black uppercase tracking-widest">Dashboard</span>
                </Link>
              )}

              {user && (
                <>
                  <div className="px-6 py-6 border-t border-white/5 mt-6 flex items-center justify-between">
                    <div>
                      <p className="text-sm font-black text-white uppercase tracking-widest">{user.username || user.email}</p>
                      <p className="text-[10px] text-slate-500 font-black uppercase tracking-[0.2em] mt-1">Class: {user.role}</p>
                    </div>
                    <NotificationBell />
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <Link
                      to="/dashboard"
                      className="flex flex-col items-center justify-center gap-3 p-6 bg-white/5 rounded-[2rem] text-slate-400 hover:text-primary transition-all"
                      onClick={closeAllMenus}
                    >
                      <Home className="h-6 w-6" />
                      <span className="text-[10px] font-bold uppercase tracking-widest text-center">Dashboard</span>
                    </Link>
                    <Link
                      to="/tickets"
                      className="flex flex-col items-center justify-center gap-3 p-6 bg-white/5 rounded-[2rem] text-slate-400 hover:text-primary transition-all"
                      onClick={closeAllMenus}
                    >
                      <Ticket className="h-6 w-6" />
                      <span className="text-[10px] font-bold uppercase tracking-widest text-center">Tickets</span>
                    </Link>
                  </div>
                  <button
                    onClick={handleLogout}
                    className="flex items-center justify-center space-x-4 w-full px-6 py-6 bg-rose-500/10 text-rose-500 rounded-[2rem] transition-all text-sm font-black uppercase tracking-[0.4em] mt-6"
                  >
                    <LogOut className="h-6 w-6" />
                    <span>Logout</span>
                  </button>
                </>
              )}

              {!user && (
                <div className="grid grid-cols-1 gap-4 p-4 mt-6 border-t border-white/5">
                  <Link to="/login" className="py-6 bg-white/5 text-white font-black rounded-[2rem] text-center uppercase tracking-widest text-xs" onClick={closeAllMenus}>Login</Link>
                  <Link to="/register" className="py-6 bg-primary text-white font-black rounded-[2rem] text-center shadow-3xl shadow-primary/30 uppercase tracking-[0.3em] text-xs" onClick={closeAllMenus}>Register</Link>
                </div>
              )}
            </nav>
          </div>
        )}
      </div>

      {/* Overlay for mobile menu */}
      {isMenuOpen && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm z-40 md:hidden" onClick={closeAllMenus} />
      )}
    </header>
  )
}

export default Header
