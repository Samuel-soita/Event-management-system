export const mockMpesaService = {
  async initiateSTKPush(phoneNumber, amount, eventTitle) {
    // Simulate API call delay
    await new Promise((resolve) => setTimeout(resolve, 1500))

    // Simulate different scenarios
    const scenarios = [
      { success: true, message: 'STK Push sent successfully' },
      { success: true, message: 'Payment request sent' },
      { success: false, message: 'Network error. Please try again.' },
    ]

    const randomScenario = scenarios[Math.floor(Math.random() * scenarios.length)]

    if (randomScenario.success) {
      return {
        success: true,
        transactionCode: `MP${Date.now()}`,
        message: `Payment request of KES ${amount} sent to ${phoneNumber}`,
        timestamp: new Date().toISOString(),
      }
    } else {
      throw new Error(randomScenario.message)
    }
  },

  async checkPaymentStatus(transactionCode) {
    await new Promise((resolve) => setTimeout(resolve, 1000))

    // Simulate payment status
    const statuses = ['pending', 'completed', 'failed']
    const randomStatus = statuses[Math.floor(Math.random() * statuses.length)]

    return {
      status: randomStatus,
      transactionCode,
      confirmedAt: randomStatus === 'completed' ? new Date().toISOString() : null,
    }
  },
}
