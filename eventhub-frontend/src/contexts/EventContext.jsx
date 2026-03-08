/* eslint-disable react-refresh/only-export-components */
import React, { createContext, useState, useContext, useCallback } from 'react'
import { eventAPI, authAPI, paymentAPI } from '../services/api'

const EventContext = createContext()

export const useEvents = () => {
  const context = useContext(EventContext)
  if (!context) throw new Error('useEvents must be used within an EventProvider')
  return context
}

export const EventProvider = ({ children }) => {
  const [events, setEvents] = useState([])
  const [filteredEvents, setFilteredEvents] = useState([])
  const [loading, setLoading] = useState(false)
  const [paymentLoading, setPaymentLoading] = useState(false)
  const [currentEvent, setCurrentEvent] = useState(null)

  // ---------------- Core CRUD Operations ---------------- //
  const fetchEvents = useCallback(async (filters = {}) => {
    setLoading(true)
    try {
      const eventsData = await eventAPI.getEvents(filters)
      setEvents(eventsData)
      setFilteredEvents(eventsData)
      return { success: true, events: eventsData }
    } catch (error) {
      console.error('Error fetching events:', error)
      return { success: false, error: error.message }
    } finally {
      setLoading(false)
    }
  }, [])

  const getEventById = async (id) => {
    const localEvent = events.find((event) => event.id === parseInt(id))
    if (localEvent) {
      setCurrentEvent(localEvent)
      return localEvent
    }

    try {
      setLoading(true)
      const event = await eventAPI.getEvent(id)
      setCurrentEvent(event)
      return event
    } catch (error) {
      console.error('Error fetching event:', error)
      setCurrentEvent(null)
      return null
    } finally {
      setLoading(false)
    }
  }

  const clearCurrentEvent = () => setCurrentEvent(null)

  const createEvent = async (eventData) => {
    setLoading(true)
    try {
      const response = await eventAPI.createEvent(eventData)
      if (response.success) {
        if (response.event) {
          setEvents((prev) => [...prev, response.event])
          setFilteredEvents((prev) => [...prev, response.event])
        } else {
          await fetchEvents()
        }
        return { success: true, event: response.event, message: response.message }
      } else {
        return { success: false, error: response.message }
      }
    } catch (error) {
      console.error('Error creating event:', error)
      return { success: false, error: error.message }
    } finally {
      setLoading(false)
    }
  }

  const updateEvent = async (id, eventData) => {
    setLoading(true)
    try {
      const response = await eventAPI.updateEvent(id, eventData)
      if (response.success) {
        setEvents((prev) =>
          prev.map((event) => (event.id === parseInt(id) ? response.event : event)),
        )
        setFilteredEvents((prev) =>
          prev.map((event) => (event.id === parseInt(id) ? response.event : event)),
        )
        setCurrentEvent(response.event)
        return { success: true, event: response.event, message: response.message }
      } else {
        return { success: false, error: response.message }
      }
    } catch (error) {
      console.error('Error updating event:', error)
      return { success: false, error: error.message }
    } finally {
      setLoading(false)
    }
  }

  const deleteEvent = async (id) => {
    setLoading(true)
    try {
      const response = await eventAPI.deleteEvent(id)
      if (response.success) {
        setEvents((prev) => prev.filter((event) => event.id !== parseInt(id)))
        setFilteredEvents((prev) => prev.filter((event) => event.id !== parseInt(id)))
        if (currentEvent && currentEvent.id === parseInt(id)) setCurrentEvent(null)
        return { success: true, message: response.message }
      } else {
        return { success: false, error: response.message }
      }
    } catch (error) {
      console.error('Error deleting event:', error)
      return { success: false, error: error.message }
    } finally {
      setLoading(false)
    }
  }

  // ---------------- Search & Filter ---------------- //
  const searchEvents = useCallback((searchTerm) => {
    if (!searchTerm.trim()) return setFilteredEvents(events)
    const filtered = events.filter(
      (event) =>
        event.title?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        event.description?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        event.category?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        event.tags?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        event.location?.toLowerCase().includes(searchTerm.toLowerCase()),
    )
    setFilteredEvents(filtered)
  }, [events])

  const filterEvents = useCallback((filters) => {
    let filtered = events
    if (filters.category && filters.category !== 'all')
      filtered = filtered.filter((event) => event.category === filters.category)
    if (filters.date) filtered = filtered.filter((event) => event.date === filters.date)
    if (filters.priceRange)
      filtered = filtered.filter((event) => event.price <= parseFloat(filters.priceRange))
    if (filters.location)
      filtered = filtered.filter((event) =>
        event.location?.toLowerCase().includes(filters.location.toLowerCase()),
      )
    if (filters.isFeatured !== undefined)
      filtered = filtered.filter((event) => event.is_featured === filters.isFeatured)
    setFilteredEvents(filtered)
  }, [events])

  const clearFilters = () => setFilteredEvents(events)

  // ---------------- Utility Functions ---------------- //
  const getFeaturedEvents = () => events.filter((event) => event.is_featured)
  const getEventsByCategory = (category) => events.filter((event) => event.category === category)
  const getUpcomingEvents = () => {
    const now = new Date()
    return events.filter((event) => new Date(event.start_time) > now)
  }
  const getPastEvents = () => {
    const now = new Date()
    return events.filter((event) => new Date(event.start_time) < now)
  }
  const getMyOrganizedEvents = (userId) =>
    events.filter((event) => event.organizer_id === parseInt(userId))
  const getMyAttendingEvents = (userId) =>
    events.filter((event) => event.attendees && event.attendees.includes(parseInt(userId)))

  // ---------------- Registration (with payment data) ---------------- //
  const registerForEvent = async (eventId, registrationData = {}) => {
    try {
      const currentUser = await authAPI.getCurrentUser()
      if (!currentUser || !currentUser.id)
        return { success: false, error: 'User not authenticated' }

      // Include all registration data (ticket type, quantity, etc.)
      const registrationPayload = {
        user_id: currentUser.id,
        ...registrationData,
      }

      console.log('Sending registration payload:', registrationPayload)

      const response = await eventAPI.registerForEvent(eventId, registrationPayload)
      console.log('Raw API response:', response)

      if (!response)
        return { success: false, error: 'Registration failed - no response from server' }

      // FIX: Check for success flag instead of ticket object
      if (response.success) {
        // Registration was successful - update the UI state
        setEvents((prev) =>
          prev.map((event) =>
            event.id === parseInt(eventId)
              ? {
                ...event,
                attendees: [...(event.attendees || []), currentUser.id],
              }
              : event,
          ),
        )

        if (currentEvent?.id === parseInt(eventId)) {
          setCurrentEvent((prev) => ({
            ...prev,
            attendees: [...(prev.attendees || []), currentUser.id],
          }))
        }

        return { success: true, message: response.message }
      } else {
        // Registration failed on the backend
        return { success: false, error: response.message || 'Registration failed' }
      }
    } catch (error) {
      console.error('Error registering for event:', error)
      return { success: false, error: error.message || 'Registration failed' }
    }
  }
  // ---------------- Payment Function ---------------- //
  const payForTicket = async (ticketId, ticketPrice) => {
    setPaymentLoading(true)
    try {
      const paymentResponse = await paymentAPI.makePayment(ticketId, { amount: ticketPrice })

      setEvents((prev) =>
        prev.map((event) =>
          event.ticket?.id === ticketId ? { ...event, payment: paymentResponse } : event,
        ),
      )

      if (currentEvent?.ticket?.id === ticketId) {
        setCurrentEvent((prev) => ({ ...prev, payment: paymentResponse }))
      }

      return { success: true, paymentResponse }
    } catch (error) {
      console.error('Payment failed:', error)
      return { success: false, error: error.message }
    } finally {
      setPaymentLoading(false)
    }
  }

  const cancelRegistration = async (eventId) => {
    // Remove unused parameters
    try {
      const currentUser = await authAPI.getCurrentUser()
      if (!currentUser || !currentUser.id)
        return { success: false, error: 'User not authenticated' }

      const response = await eventAPI.cancelRegistration(eventId)

      // Update events state
      setEvents((prev) =>
        prev.map((event) =>
          event.id === parseInt(eventId)
            ? {
              ...event,
              attendees: event.attendees?.filter((id) => id !== parseInt(currentUser.id)) || [],
              ticket: null,
              payment: null,
            }
            : event,
        ),
      )

      if (currentEvent?.id === parseInt(eventId)) {
        setCurrentEvent((prev) => ({
          ...prev,
          attendees: prev.attendees?.filter((id) => id !== parseInt(currentUser.id)) || [],
          ticket: null,
          payment: null,
        }))
      }

      return { success: true, data: response }
    } catch (error) {
      console.error('Error canceling registration:', error)
      return { success: false, error: error.message }
    }
  }
  const value = {
    events,
    filteredEvents,
    currentEvent,
    loading,
    paymentLoading,
    fetchEvents,
    getEventById,
    createEvent,
    updateEvent,
    deleteEvent,
    clearCurrentEvent,
    searchEvents,
    filterEvents,
    clearFilters,
    getFeaturedEvents,
    getEventsByCategory,
    getUpcomingEvents,
    getPastEvents,
    getMyOrganizedEvents,
    getMyAttendingEvents,
    registerForEvent,
    payForTicket,
    cancelRegistration,
  }

  return <EventContext.Provider value={value}>{children}</EventContext.Provider>
}
