import React, { useState, useEffect } from 'react'
import { useAuth } from '../../contexts/AuthContext'
import { ticketAPI, paymentAPI } from '../../services/api'
import QRCode from 'react-qr-code'
import {
  Download,
  Share2,
  Printer,
  Calendar,
  MapPin,
  Ticket as TicketIcon,
  AlertCircle,
  Loader,
  User,
} from 'lucide-react'

const Tickets = () => {
  const { user } = useAuth()
  const [activeTicket, setActiveTicket] = useState(0)
  const [tickets, setTickets] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [paymentLoading, setPaymentLoading] = useState(false)

  useEffect(() => {
    const loadTickets = async () => {
      try {
        setLoading(true)
        const userTickets = await ticketAPI.getMyTickets()

        const formattedTickets = userTickets.map((ticket, index) => ({
          id: ticket.id || `TICKET-${index + 1}`,
          event_id: ticket.event_id,
          event: ticket.event_title || `Event ${ticket.event_id}`,
          date: ticket.event_date || new Date().toISOString(),
          time: ticket.event_time || 'TBA',
          location: ticket.event_location || 'Location TBA',
          type: ticket.ticket_type || 'General Admission',
          price: ticket.price || 0,
          status: ticket.status || 'confirmed',
          attendee: user?.username || user?.name || 'Attendee',
          email: user?.email || '',
          qrData: ticket.qr_data || `TICKET-${ticket.id}-${user?.id}`,
        }))

        setTickets(formattedTickets)
      } catch (error) {
        console.error('Error loading tickets:', error)
        setError('Failed to load tickets. Please try again.')
        setTickets([
          {
            id: 'TCK-001',
            event_id: 1,
            event: 'Tech Conference 2024',
            date: '2024-07-22',
            time: '9:00 AM - 5:00 PM',
            location: 'Convention Center',
            type: 'General Admission',
            price: 199,
            status: 'confirmed',
            attendee: user?.username || 'John Doe',
            email: user?.email || 'john@example.com',
            qrData: 'TCK-001-TEST-USER',
          },
        ])
      } finally {
        setLoading(false)
      }
    }

    if (user) {
      loadTickets()
    } else {
      setLoading(false)
      setError('Please log in to view your tickets')
    }
  }, [user])

  const currentTicket = tickets[activeTicket] || {}

  const handleDownload = () => {
    if (!currentTicket.id) return

    const ticketElement = document.getElementById('ticket-content')
    if (ticketElement) {
      const printWindow = window.open('', '_blank')
      printWindow.document.write(`
        <html>
          <head>
            <title>Ticket - ${currentTicket.event}</title>
            <style>
              body { font-family: Arial, sans-serif; margin: 20px; }
              .ticket { border: 2px solid #000; padding: 20px; max-width: 400px; margin: 0 auto; }
              .qr-code { text-align: center; margin: 20px 0; }
              .details { margin: 15px 0; }
              .label { font-weight: bold; color: #666; }
            </style>
          </head>
          <body>
            <div class="ticket">
              <h2>${currentTicket.event}</h2>
              <div class="qr-code">
                <img src="https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=${
                  currentTicket.qrData
                }" alt="QR Code">
              </div>
              <div class="details">
                <div><span class="label">Ticket ID:</span> ${currentTicket.id}</div>
                <div><span class="label">Date:</span> ${new Date(
                  currentTicket.date,
                ).toLocaleDateString()}</div>
                <div><span class="label">Time:</span> ${currentTicket.time}</div>
                <div><span class="label">Location:</span> ${currentTicket.location}</div>
                <div><span class="label">Attendee:</span> ${currentTicket.attendee}</div>
                <div><span class="label">Type:</span> ${currentTicket.type}</div>
              </div>
            </div>
          </body>
        </html>
      `)
      printWindow.document.close()
      printWindow.print()
    }
  }

  const handleShare = async () => {
    const shareData = {
      title: `My Ticket for ${currentTicket.event}`,
      text: `I'm attending ${currentTicket.event} on ${new Date(
        currentTicket.date,
      ).toLocaleDateString()}`,
      url: window.location.href,
    }

    if (navigator.share) {
      try {
        await navigator.share(shareData)
      } catch (error) {
        console.error('Error sharing:', error)
      }
    } else {
      navigator.clipboard.writeText(shareData.text)
      alert('Ticket information copied to clipboard!')
    }
  }

  const handlePrint = () => window.print()

  const getStatusColor = (status) => {
    const colors = {
      confirmed: 'text-green-600 bg-green-50',
      pending: 'text-yellow-600 bg-yellow-50',
      cancelled: 'text-red-600 bg-red-50',
      paid: 'text-blue-600 bg-blue-50',
    }
    return colors[status] || 'text-gray-600 bg-gray-50'
  }

  // ---------------- PAY NOW with auto-status ---------------- //
  const handlePayNow = async () => {
    if (!currentTicket.id) return
    try {
      setPaymentLoading(true)
      const response = await paymentAPI.makePayment(currentTicket.id, {})

      alert(response.message || 'Payment initiated. Complete on your phone.')

      // Polling to auto-update ticket status
      const pollStatus = setInterval(async () => {
        try {
          const updatedTicket = await ticketAPI.getTicketById(currentTicket.id)
          if (updatedTicket.status === 'paid') {
            setTickets((prev) =>
              prev.map((t) =>
                t.id === currentTicket.id ? { ...t, status: 'paid' } : t
              ),
            )
            clearInterval(pollStatus)
          }
        } catch (err) {
          console.error('Polling failed:', err)
        }
      }, 3000)
    } catch (error) {
      console.error('Payment failed:', error)
      alert(error.message || 'Payment failed. Try again.')
    } finally {
      setPaymentLoading(false)
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <Loader className="h-12 w-12 animate-spin text-primary mx-auto mb-4" />
          <p className="text-gray-600">Loading your tickets...</p>
        </div>
      </div>
    )
  }

  if (error && tickets.length === 0) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <AlertCircle className="h-16 w-16 text-red-500 mx-auto mb-4" />
          <h2 className="text-2xl font-bold text-gray-900 mb-2">Error Loading Tickets</h2>
          <p className="text-gray-600 mb-4">{error}</p>
          <button onClick={() => window.location.reload()} className="btn btn-primary">
            Try Again
          </button>
        </div>
      </div>
    )
  }

  if (tickets.length === 0) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <TicketIcon className="h-16 w-16 text-gray-400 mx-auto mb-4" />
          <h2 className="text-2xl font-bold text-gray-900 mb-2">No Tickets Yet</h2>
          <p className="text-gray-600 mb-4">You haven't registered for any events yet.</p>
          <a href="/events" className="btn btn-primary">
            Browse Events
          </a>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen py-8 bg-gray-50">
      <div className="container mx-auto px-4">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-secondary mb-2">My Tickets</h1>
          <p className="text-gray-600">Access and manage your event tickets</p>
        </div>

        <div className="grid lg:grid-cols-4 gap-8">
          {/* Ticket List Sidebar */}
          <div className="lg:col-span-1">
            <div className="card p-6">
              <h3 className="font-semibold text-gray-900 mb-4">Your Tickets ({tickets.length})</h3>
              <div className="space-y-3">
                {tickets.map((ticket, index) => (
                  <button
                    key={ticket.id}
                    onClick={() => setActiveTicket(index)}
                    className={`w-full text-left p-3 rounded-lg transition-all duration-200 ${
                      activeTicket === index
                        ? 'bg-primary text-white shadow-lg transform scale-105'
                        : 'bg-white hover:bg-gray-50 border border-gray-200'
                    }`}
                  >
                    <div className="font-medium text-sm truncate">{ticket.event}</div>
                    <div className="flex justify-between items-center mt-2">
                      <div
                        className={`text-xs ${
                          activeTicket === index ? 'text-blue-100' : 'text-gray-500'
                        }`}
                      >
                        {new Date(ticket.date).toLocaleDateString()}
                      </div>
                      <span
                        className={`px-2 py-1 rounded-full text-xs font-medium ${getStatusColor(
                          ticket.status,
                        )}`}
                      >
                        {ticket.status}
                      </span>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Main Ticket Display */}
          <div className="lg:col-span-3">
            <div id="ticket-content" className="card p-8 bg-white">
              {/* Ticket Header */}
              <div className="text-center mb-8">
                <h2 className="text-2xl font-bold text-secondary mb-2">{currentTicket.event}</h2>
                <p className="text-gray-600">Present this ticket at the event entrance</p>
                <span
                  className={`inline-block px-3 py-1 rounded-full text-sm font-medium mt-2 ${getStatusColor(
                    currentTicket.status,
                  )}`}
                >
                  {currentTicket.status?.toUpperCase()}
                </span>
              </div>

              <div className="grid md:grid-cols-2 gap-8 items-center">
                {/* QR Code Section */}
                <div className="text-center">
                  <div className="bg-white p-6 rounded-2xl border-4 border-dashed border-primary inline-block mb-4 shadow-lg">
                    {currentTicket.qrData ? (
                      <QRCode
                        value={currentTicket.qrData}
                        size={200}
                        style={{ height: 'auto', maxWidth: '100%', width: '100%' }}
                        viewBox="0 0 200 200"
                      />
                    ) : (
                      <div className="w-48 h-48 bg-gray-200 flex items-center justify-center">
                        <span className="text-gray-500">No QR Data</span>
                      </div>
                    )}
                  </div>
                  <p className="text-sm text-gray-600 font-medium">Scan QR code at entrance</p>
                  <p className="text-xs text-gray-500 mt-1 font-mono">ID: {currentTicket.id}</p>
                </div>

                {/* Ticket Details */}
                <div className="space-y-6">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">Date</label>
                      <div className="flex items-center text-gray-900 p-2 bg-gray-50 rounded-lg">
                        <Calendar className="h-4 w-4 mr-2 text-primary" />
                        {currentTicket.date
                          ? new Date(currentTicket.date).toLocaleDateString('en-US', {
                              weekday: 'long',
                              year: 'numeric',
                              month: 'long',
                              day: 'numeric',
                            })
                          : 'TBA'}
                      </div>
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">Time</label>
                      <div className="p-2 bg-gray-50 rounded-lg text-gray-900">{currentTicket.time}</div>
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Location</label>
                    <div className="flex items-center p-2 bg-gray-50 rounded-lg text-gray-900">
                      <MapPin className="h-4 w-4 mr-2 text-primary" />
                      {currentTicket.location}
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">Ticket Type</label>
                      <div className="flex items-center p-2 bg-gray-50 rounded-lg text-gray-900">
                        <TicketIcon className="h-4 w-4 mr-2 text-primary" />
                        {currentTicket.type}
                      </div>
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">Price</label>
                      <div className="p-2 bg-gray-50 rounded-lg">
                        <span className="text-lg font-bold text-primary">${currentTicket.price}</span>
                      </div>
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Attendee</label>
                    <div className="flex items-center p-2 bg-gray-50 rounded-lg">
                      <User className="h-4 w-4 mr-2 text-primary" />
                      <div>
                        <p className="text-gray-900 font-medium">{currentTicket.attendee}</p>
                        <p className="text-sm text-gray-600">{currentTicket.email}</p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex flex-wrap gap-4 justify-center mt-8 pt-8 border-t border-gray-200">
                {currentTicket.status !== 'paid' && (
                  <button
                    onClick={handlePayNow}
                    disabled={paymentLoading}
                    className="btn btn-primary flex items-center space-x-2 px-6"
                  >
                    {paymentLoading ? <Loader className="h-4 w-4 animate-spin" /> : <span>Pay Now</span>}
                  </button>
                )}

                <button onClick={handleDownload} className="btn btn-primary flex items-center space-x-2 px-6">
                  <Download className="h-4 w-4" />
                  <span>Download Ticket</span>
                </button>
                <button onClick={handleShare} className="btn btn-outline border-gray-300 text-gray-700 flex items-center space-x-2 px-6">
                  <Share2 className="h-4 w-4" />
                  <span>Share Ticket</span>
                </button>
                <button onClick={handlePrint} className="btn btn-outline border-gray-300 text-gray-700 flex items-center space-x-2 px-6">
                  <Printer className="h-4 w-4" />
                  <span>Print Ticket</span>
                </button>
              </div>
            </div>

            {/* Important Information */}
            <div className="card p-6 mt-6 bg-blue-50 border border-blue-200">
              <h3 className="font-semibold text-blue-800 mb-3 flex items-center">
                <TicketIcon className="h-5 w-5 mr-2" />
                Important Ticket Information
              </h3>
              <ul className="text-sm text-blue-700 space-y-2">
                <li>• Please arrive at least 30 minutes before the event starts</li>
                <li>• Bring a valid ID matching the attendee name on the ticket</li>
                <li>• This ticket is non-transferable and non-refundable</li>
                <li>• Keep this ticket safe - it's your entry pass to the event</li>
                <li>
                  • For assistance, contact support with your Ticket ID: <strong>{currentTicket.id}</strong>
                </li>
              </ul>
            </div>
          </div>
        </div>
      </div>

      {/* Print Styles */}
      <style>{`
        @media print {
          body * { visibility: hidden; }
          #ticket-content, #ticket-content * { visibility: visible; }
          #ticket-content { position: absolute; left: 0; top: 0; width: 100%; box-shadow: none; border: 2px solid #000; margin: 0; padding: 20px; }
          .btn { display: none; }
        }
      `}</style>
    </div>
  )
}

export default Tickets
