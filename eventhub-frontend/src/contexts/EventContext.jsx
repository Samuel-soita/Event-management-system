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

  const fetchEvents = async (filters = {}) => {
    setLoading(true)
    try {
      const eventsData = await eventAPI.getEvents(filters)
      setEvents(eventsData)
      setFilteredEvents(eventsData)
    } catch (error) {
      console.error('Error fetching events:', error)
    } finally {
      setLoading(false)
    }
  }

  const searchEvents = (searchTerm) => {
    if (!searchTerm) {
      setFilteredEvents(events)
      return
    }

    const filtered = events.filter(
      (event) =>
        event.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
        event.description.toLowerCase().includes(searchTerm.toLowerCase()) ||
        event.category.toLowerCase().includes(searchTerm.toLowerCase()),
    )
    setFilteredEvents(filtered)
  }

  const filterEvents = (filters) => {
    let filtered = events

    if (filters.category && filters.category !== 'all') {
      filtered = filtered.filter((event) => event.category === filters.category)
    }

    if (filters.date) {
      filtered = filtered.filter((event) => event.date === filters.date)
    }

    if (filters.priceRange) {
      filtered = filtered.filter((event) => event.price <= filters.priceRange)
    }

    setFilteredEvents(filtered)
  }

  const getEventById = (id) => {
    return events.find((event) => event.id === id)
  }

  const createEvent = async (eventData) => {
    try {
      const newEvent = await eventAPI.createEvent(eventData)
      setEvents((prev) => [...prev, newEvent])
      return { success: true, event: newEvent }
    } catch (error) {
      return { success: false, error: error.message }
    }
  }

  const updateEvent = async (id, eventData) => {
    try {
      const updatedEvent = await eventAPI.updateEvent(id, eventData)
      setEvents((prev) => prev.map((event) => (event.id === id ? updatedEvent : event)))
      return { success: true, event: updatedEvent }
    } catch (error) {
      return { success: false, error: error.message }
    }
  }

  const deleteEvent = async (id) => {
    try {
      await eventAPI.deleteEvent(id)
      setEvents((prev) => prev.filter((event) => event.id !== id))
      return { success: true }
    } catch (error) {
      return { success: false, error: error.message }
    }
  }

  const value = {
    events,
    filteredEvents,
    loading,
    fetchEvents,
    searchEvents,
    filterEvents,
    getEventById,
    createEvent,
    updateEvent,
    deleteEvent,
  }

  return <EventContext.Provider value={value}>{children}</EventContext.Provider>
}
