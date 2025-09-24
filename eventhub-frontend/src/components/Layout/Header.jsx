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
    <header className="bg-gradient-to-r from-blue-600 to-purple-600 text-white shadow-lg sticky top-0 z-50">
      <div className="container mx-auto px-4">
        <div className="flex items-center justify-between h-16">
          {/* Logo */}
          <Link
            to="/"
            className="flex items-center space-x-2 text-xl font-bold hover:opacity-90 transition-opacity"
            onClick={closeAllMenus}
          >
            <Calendar className="h-8 w-8" />
            <span>EventHub</span>
          </Link>

          {/* Search Bar - Desktop */}
          <div className="hidden md:flex flex-1 max-w-lg mx-8">
            <form onSubmit={handleSearch} className="relative w-full">
              <input
                type="text"
                placeholder="Search events, categories, locations..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full px-4 py-2 pl-10 rounded-lg bg-white/10 border border-white/20 text-white placeholder-white/70 focus:outline-none focus:ring-2 focus:ring-white focus:border-transparent"
              />
              <Search className="absolute left-3 top-2.5 h-4 w-4 text-white/70" />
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
                  className={`flex items-center space-x-1 px-4 py-2 rounded-lg transition-all duration-200 ${
                    isActive(item.href)
                      ? 'bg-white/20 backdrop-blur-sm shadow-inner'
                      : 'hover:bg-white/10 hover:shadow-md'
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  <span className="font-medium">{item.name}</span>
                </Link>
              )
            })}
            {user?.role === 'admin' && (
              <Link
                to="/admin"
                className={`flex items-center space-x-1 px-4 py-2 rounded-lg transition-all duration-200 ${
                  location.pathname.startsWith('/admin')
                    ? 'bg-white/20 backdrop-blur-sm shadow-inner'
                    : 'hover:bg-white/10 hover:shadow-md'
                }`}
              >
                <Settings className="h-4 w-4" />
                <span className="font-medium">Admin</span>
              </Link>
            )}
          </nav>

          {/* User Actions */}
          <div className="flex items-center space-x-3">
            {/* Mobile Search Button */}
            <button className="md:hidden p-2 hover:bg-white/10 rounded-lg transition-colors">
              <Search className="h-5 w-5" />
            </button>

            {user ? (
              <>
                {/* Notification Bell */}
                <div className="hidden sm:block">
                  <NotificationBell />
                </div>

                {/* User Menu */}
                <div className="relative">
                  <button
                    onClick={() => setIsUserMenuOpen(!isUserMenuOpen)}
                    className="flex items-center space-x-2 p-2 hover:bg-white/10 rounded-lg transition-colors duration-200 border border-transparent hover:border-white/20"
                  >
                    <div className="w-8 h-8 bg-white/20 rounded-full flex items-center justify-center shadow-sm">
                      <User className="h-4 w-4" />
                    </div>
                    <span className="hidden lg:block text-sm font-medium max-w-32 truncate">
                      {user.username || user.email}
                    </span>
                  </button>

                  {/* User Dropdown Menu */}
                  {isUserMenuOpen && (
                    <div className="absolute right-0 mt-2 w-56 bg-white rounded-lg shadow-xl border border-gray-200 py-2 z-50 animate-fade-in-up">
                      {/* User Info */}
                      <div className="px-4 py-3 border-b border-gray-100">
                        <p className="text-sm font-medium text-gray-900 truncate">
                          {user.username || user.email}
                        </p>
                        <p className="text-xs text-gray-500 capitalize mt-1">
                          {user.role} • {user.email}
                        </p>
                      </div>

                      {/* Menu Items */}
                      <div className="py-1">
                        <Link
                          to="/dashboard"
                          className="flex items-center space-x-3 px-4 py-2 text-gray-700 hover:bg-blue-50 hover:text-blue-600 transition-colors"
                          onClick={() => setIsUserMenuOpen(false)}
                        >
                          <User className="h-4 w-4" />
                          <span className="text-sm">Dashboard</span>
                        </Link>
                        <Link
                          to="/my-events"
                          className="flex items-center space-x-3 px-4 py-2 text-gray-700 hover:bg-blue-50 hover:text-blue-600 transition-colors"
                          onClick={() => setIsUserMenuOpen(false)}
                        >
                          <Calendar className="h-4 w-4" />
                          <span className="text-sm">My Events</span>
                        </Link>
                        <Link
                          to="/tickets"
                          className="flex items-center space-x-3 px-4 py-2 text-gray-700 hover:bg-blue-50 hover:text-blue-600 transition-colors"
                          onClick={() => setIsUserMenuOpen(false)}
                        >
                          <Ticket className="h-4 w-4" />
                          <span className="text-sm">My Tickets</span>
                        </Link>

                        {/* Admin Link - Only show if user is admin */}
                        {user.role === 'admin' && (
                          <Link
                            to="/admin"
                            className="flex items-center space-x-3 px-4 py-2 text-gray-700 hover:bg-purple-50 hover:text-purple-600 transition-colors"
                            onClick={() => setIsUserMenuOpen(false)}
                          >
                            <Settings className="h-4 w-4" />
                            <span className="text-sm">Admin Panel</span>
                          </Link>
                        )}
                      </div>

                      {/* Logout Button */}
                      <div className="border-t border-gray-100 pt-1">
                        <button
                          onClick={handleLogout}
                          className="flex items-center space-x-3 w-full px-4 py-2 text-red-600 hover:bg-red-50 transition-colors text-sm"
                        >
                          <LogOut className="h-4 w-4" />
                          <span>Logout</span>
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </>
            ) : (
              /* Login/Signup Buttons - Desktop */
              <div className="hidden md:flex items-center space-x-3">
                <Link
                  to="/login"
                  className="px-4 py-2 text-sm font-medium text-white hover:bg-white/10 rounded-lg transition-colors duration-200 border border-white/20 hover:border-white/40"
                >
                  Log In
                </Link>
                <Link
                  to="/register"
                  className="px-4 py-2 text-sm font-medium bg-white text-blue-600 hover:bg-gray-100 rounded-lg transition-colors duration-200 shadow-sm hover:shadow-md"
                >
                  Sign Up
                </Link>
              </div>
            )}

            {/* Mobile menu button */}
            <button
              className="md:hidden p-2 hover:bg-white/10 rounded-lg transition-colors duration-200 border border-transparent hover:border-white/20"
              onClick={() => setIsMenuOpen(!isMenuOpen)}
            >
              {isMenuOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
            </button>
          </div>
        </div>

        {/* Mobile Navigation */}
        {isMenuOpen && (
          <div className="md:hidden py-4 border-t border-white/20 animate-slide-in-down">
            {/* Mobile Search Bar */}
            <div className="px-4 mb-4">
              <form onSubmit={handleSearch} className="relative">
                <input
                  type="text"
                  placeholder="Search events..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full px-4 py-2 pl-10 rounded-lg bg-white/10 border border-white/20 text-white placeholder-white/70 focus:outline-none focus:ring-2 focus:ring-white"
                />
                <Search className="absolute left-3 top-2.5 h-4 w-4 text-white/70" />
              </form>
            </div>

            <nav className="flex flex-col space-y-2">
              {/* Main Navigation Links */}
              {navigation.map((item) => {
                const Icon = item.icon
                return (
                  <Link
                    key={item.name}
                    to={item.href}
                    className={`flex items-center space-x-3 px-4 py-3 rounded-lg transition-all duration-200 ${
                      isActive(item.href) ? 'bg-white/20 backdrop-blur-sm' : 'hover:bg-white/10'
                    }`}
                    onClick={closeAllMenus}
                  >
                    <Icon className="h-5 w-5" />
                    <span className="font-medium">{item.name}</span>
                  </Link>
                )
              })}

              {/* Admin Link for Mobile */}
              {user?.role === 'admin' && (
                <Link
                  to="/admin"
                  className={`flex items-center space-x-3 px-4 py-3 rounded-lg transition-all duration-200 ${
                    location.pathname.startsWith('/admin')
                      ? 'bg-white/20 backdrop-blur-sm'
                      : 'hover:bg-white/10'
                  }`}
                  onClick={closeAllMenus}
                >
                  <Settings className="h-5 w-5" />
                  <span className="font-medium">Admin</span>
                </Link>
              )}

              {/* Mobile Notification Bell for logged-in users */}
              {user && (
                <div className="px-4 py-3">
                  <div className="flex items-center space-x-3 text-white">
                    <div className="relative">
                      <NotificationBell />
                    </div>
                    <span className="font-medium">Notifications</span>
                  </div>
                </div>
              )}

              {/* Authentication Links for Mobile */}
              {!user ? (
                <div className="flex flex-col space-y-2 pt-2 border-t border-white/20">
                  <Link
                    to="/login"
                    className="flex items-center space-x-3 px-4 py-3 rounded-lg hover:bg-white/10 transition-colors"
                    onClick={closeAllMenus}
                  >
                    <LogOut className="h-5 w-5" />
                    <span className="font-medium">Log In</span>
                  </Link>
                  <Link
                    to="/register"
                    className="flex items-center space-x-3 px-4 py-3 rounded-lg bg-white/20 hover:bg-white/30 transition-colors"
                    onClick={closeAllMenus}
                  >
                    <User className="h-5 w-5" />
                    <span className="font-medium">Sign Up</span>
                  </Link>
                </div>
              ) : (
                /* User Menu for Mobile */
                <div className="pt-2 border-t border-white/20">
                  <div className="px-4 py-3">
                    <p className="text-sm font-medium truncate">{user.username || user.email}</p>
                    <p className="text-xs text-white/80 capitalize mt-1">Role: {user.role}</p>
                  </div>

                  <Link
                    to="/dashboard"
                    className="flex items-center space-x-3 px-4 py-3 hover:bg-white/10 transition-colors"
                    onClick={closeAllMenus}
                  >
                    <User className="h-5 w-5" />
                    <span>Dashboard</span>
                  </Link>
                  <Link
                    to="/tickets"
                    className="flex items-center space-x-3 px-4 py-3 hover:bg-white/10 transition-colors"
                    onClick={closeAllMenus}
                  >
                    <Ticket className="h-5 w-5" />
                    <span>My Tickets</span>
                  </Link>
                  <button
                    onClick={handleLogout}
                    className="flex items-center space-x-3 w-full px-4 py-3 text-red-300 hover:bg-white/10 transition-colors"
                  >
                    <LogOut className="h-5 w-5" />
                    <span>Logout</span>
                  </button>
                </div>
              )}
            </nav>
          </div>
        )}
      </div>

      {/* Overlay for mobile menu */}
      {isMenuOpen && (
        <div className="fixed inset-0 bg-black/20 z-40 md:hidden" onClick={closeAllMenus} />
      )}
    </header>
  )
}

export default Header
