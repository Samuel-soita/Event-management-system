/* eslint-disable react-refresh/only-export-components */
import React, { createContext, useState, useContext } from 'react'
import { feedbackAPI } from '../services/api'

const FeedbackContext = createContext()

export const useFeedback = () => {
  const context = useContext(FeedbackContext)
  if (!context) {
    throw new Error('useFeedback must be used within a FeedbackProvider')
  }
  return context
}

export const FeedbackProvider = ({ children }) => {
  const [feedbacks, setFeedbacks] = useState([])
  const [loading, setLoading] = useState(false)

  // Submit feedback
  const submitFeedback = async (feedbackData) => {
    setLoading(true)
    try {
      const response = await feedbackAPI.submitFeedback(feedbackData)
      return { success: true, message: response.message }
    } catch (error) {
      console.error('Error submitting feedback:', error)
      return { success: false, error: error.message }
    } finally {
      setLoading(false)
    }
  }

  // Get all feedback (admin only)
  const fetchFeedbacks = async () => {
    setLoading(true)
    try {
      const feedbacksData = await feedbackAPI.getFeedback()
      setFeedbacks(feedbacksData)
      return { success: true, feedbacks: feedbacksData }
    } catch (error) {
      console.error('Error fetching feedbacks:', error)
      return { success: false, error: error.message }
    } finally {
      setLoading(false)
    }
  }

  // Get user's feedback
  const getMyFeedback = async () => {
    try {
      const feedbacksData = await feedbackAPI.getMyFeedback()
      return { success: true, feedbacks: feedbacksData }
    } catch (error) {
      console.error('Error fetching my feedback:', error)
      return { success: false, error: error.message }
    }
  }

  const value = {
    feedbacks,
    loading,
    submitFeedback,
    fetchFeedbacks,
    getMyFeedback,
  }

  return <FeedbackContext.Provider value={value}>{children}</FeedbackContext.Provider>
}
