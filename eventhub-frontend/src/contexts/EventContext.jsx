import React, { createContext, useState, useContext } from 'react'
import { eventAPI } from '../services/api'

const EventContext = createContext()

export const useEvents = () => {
  const context = useContext(EventContext)
  if (!context) {
    throw new Error('useEvents must be used within an EventProvider')
  }
  return context
}

export const EventProvider = ({ children }) => {
  const [events, setEvents] = useState([])
  const [filteredEvents, setFilteredEvents] = useState([])
  const [loading, setLoading] = useState(false)
  const [currentEvent, setCurrentEvent] = useState(null)

  // Fetch all events
  const fetchEvents = async (filters = {}) => {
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
  }

  // Get single event by ID (searches locally first, then API)
  const getEventById = async (id) => {
    // First try to find in local state
    const localEvent = events.find((event) => event.id === parseInt(id))
    if (localEvent) {
      setCurrentEvent(localEvent)
      return localEvent
    }

    // If not found locally, fetch from API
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

  // Clear current event
  const clearCurrentEvent = () => {
    setCurrentEvent(null)
  }

  // Create new event
  const createEvent = async (eventData) => {
    setLoading(true)
    try {
      const response = await eventAPI.createEvent(eventData)

      if (response.success) {
        // If the API returns the created event, add it to state
        if (response.event) {
          setEvents((prev) => [...prev, response.event])
          setFilteredEvents((prev) => [...prev, response.event])
        } else {
          // If not, refetch events to get the updated list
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

  // Update existing event
  const updateEvent = async (id, eventData) => {
    setLoading(true)
    try {
      const response = await eventAPI.updateEvent(id, eventData)

      if (response.success) {
        // Update event in local state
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

  // Delete event
  const deleteEvent = async (id) => {
    setLoading(true)
    try {
      const response = await eventAPI.deleteEvent(id)

      if (response.success) {
        // Remove event from local state
        setEvents((prev) => prev.filter((event) => event.id !== parseInt(id)))
        setFilteredEvents((prev) => prev.filter((event) => event.id !== parseInt(id)))

        // Clear current event if it's the one being deleted
        if (currentEvent && currentEvent.id === parseInt(id)) {
          setCurrentEvent(null)
        }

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

  // Search events by title, description, or category
  const searchEvents = (searchTerm) => {
    if (!searchTerm.trim()) {
      setFilteredEvents(events)
      return
    }

    const filtered = events.filter(
      (event) =>
        event.title?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        event.description?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        event.category?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        event.tags?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        event.location?.toLowerCase().includes(searchTerm.toLowerCase()),
    )
    setFilteredEvents(filtered)
  }

  // Filter events by various criteria
  const filterEvents = (filters) => {
    let filtered = events

    if (filters.category && filters.category !== 'all') {
      filtered = filtered.filter((event) => event.category === filters.category)
    }

    if (filters.date) {
      filtered = filtered.filter((event) => event.date === filters.date)
    }

    if (filters.priceRange) {
      filtered = filtered.filter((event) => event.price <= parseFloat(filters.priceRange))
    }

    if (filters.location) {
      filtered = filtered.filter((event) =>
        event.location?.toLowerCase().includes(filters.location.toLowerCase()),
      )
    }

    if (filters.isFeatured !== undefined) {
      filtered = filtered.filter((event) => event.is_featured === filters.isFeatured)
    }

    setFilteredEvents(filtered)
  }

  // Clear all filters
  const clearFilters = () => {
    setFilteredEvents(events)
  }

  // Get featured events
  const getFeaturedEvents = () => {
    return events.filter((event) => event.is_featured)
  }

  // Get events by category
  const getEventsByCategory = (category) => {
    return events.filter((event) => event.category === category)
  }

  // Get upcoming events
  const getUpcomingEvents = () => {
    const now = new Date()
    return events.filter((event) => new Date(event.start_time) > now)
  }

  // Get past events
  const getPastEvents = () => {
    const now = new Date()
    return events.filter((event) => new Date(event.start_time) < now)
  }

  // Register for event
  const registerForEvent = async (eventId, registrationData) => {
    try {
      const response = await eventAPI.registerForEvent(eventId, registrationData)
      return { success: true, data: response }
    } catch (error) {
      console.error('Error registering for event:', error)
      return { success: false, error: error.message }
    }
  }

  // Cancel registration
  const cancelRegistration = async (eventId) => {
    try {
      const response = await eventAPI.cancelRegistration(eventId)
      return { success: true, data: response }
    } catch (error) {
      console.error('Error canceling registration:', error)
      return { success: false, error: error.message }
    }
  }

  // Get events organized by current user
  const getMyOrganizedEvents = (userId) => {
    return events.filter((event) => event.organizer_id === parseInt(userId))
  }

  // Get events user is attending
  const getMyAttendingEvents = (userId) => {
    return events.filter((event) => event.attendees && event.attendees.includes(parseInt(userId)))
  }

  const value = {
    // State
    events,
    filteredEvents,
    currentEvent,
    loading,

    // Core CRUD operations
    fetchEvents,
    getEventById,
    createEvent,
    updateEvent,
    deleteEvent,
    clearCurrentEvent,

    // Search and filtering
    searchEvents,
    filterEvents,
    clearFilters,

    // Utility functions
    getFeaturedEvents,
    getEventsByCategory,
    getUpcomingEvents,
    getPastEvents,
    getMyOrganizedEvents,
    getMyAttendingEvents,

    // Registration functions
    registerForEvent,
    cancelRegistration,
  }

  return <EventContext.Provider value={value}>{children}</EventContext.Provider>
}
