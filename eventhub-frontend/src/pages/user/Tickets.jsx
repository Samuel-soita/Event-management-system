import React, { useState } from 'react'
import QRCode from 'react-qr-code'
import {
  Download,
  Share2,
  Printer,
  Calendar,
  MapPin,
  Users,
  Ticket as TicketIcon,
} from 'lucide-react'

const Tickets = () => {
  const [activeTicket, setActiveTicket] = useState(0)

  const tickets = [
    {
      id: 'TC2023-4892',
      event: 'Tech Innovation Conference',
      date: '2024-07-22',
      time: '9:00 AM - 5:00 PM',
      location: 'San Francisco Convention Center',
      type: 'General Admission',
      price: 199,
      attendee: 'John Doe',
      email: 'john.doe@example.com',
      qrData: 'TC2023-4892-john-doe-tech-conference',
    },
    {
      id: 'SMF2023-1567',
      event: 'Summer Music Festival',
      date: '2024-06-15',
      time: '6:00 PM - 11:00 PM',
      location: 'Central Park, New York',
      type: 'General Admission',
      price: 75,
      attendee: 'John Doe',
      email: 'john.doe@example.com',
      qrData: 'SMF2023-1567-john-doe-music-festival',
    },
  ]

  const currentTicket = tickets[activeTicket]

  const handleDownload = () => {
    // Implement download functionality
    console.log('Download ticket')
  }

  const handlePrint = () => {
    window.print()
  }

  return (
    <div className="min-h-screen py-8">
      <div className="container mx-auto px-4">
        <div className="mb-8 animate-fade-in-up">
          <h1 className="text-3xl font-bold text-secondary mb-2">My Tickets</h1>
          <p className="text-gray-600">Access and manage your event tickets</p>
        </div>

        <div className="grid lg:grid-cols-4 gap-8">
          {/* Ticket List */}
          <div className="lg:col-span-1">
            <div className="card p-6 animate-fade-in-up">
              <h3 className="font-semibold text-gray-900 mb-4">Your Tickets</h3>
              <div className="space-y-3">
                {tickets.map((ticket, index) => (
                  <button
                    key={ticket.id}
                    onClick={() => setActiveTicket(index)}
                    className={`w-full text-left p-3 rounded-lg transition-colors ${
                      activeTicket === index
                        ? 'bg-primary text-white'
                        : 'bg-gray-50 hover:bg-gray-100'
                    }`}
                  >
                    <div className="font-medium">{ticket.event}</div>
                    <div
                      className={`text-sm ${
                        activeTicket === index ? 'text-blue-100' : 'text-gray-600'
                      }`}
                    >
                      {new Date(ticket.date).toLocaleDateString()}
                    </div>
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Ticket Display */}
          <div className="lg:col-span-3">
            <div className="card p-8 animate-fade-in-up">
              {/* Ticket Header */}
              <div className="text-center mb-8">
                <h2 className="text-2xl font-bold text-secondary mb-2">{currentTicket.event}</h2>
                <p className="text-gray-600">Present this ticket at the event entrance</p>
              </div>

              <div className="grid md:grid-cols-2 gap-8">
                {/* QR Code */}
                <div className="text-center">
                  <div className="bg-white p-4 rounded-lg border-2 border-dashed border-primary inline-block mb-4">
                    <QRCode value={currentTicket.qrData} size={200} />
                  </div>
                  <p className="text-sm text-gray-600">Scan QR code at entrance</p>
                </div>

                {/* Ticket Details */}
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Ticket ID
                    </label>
                    <p className="text-lg font-mono font-bold text-primary">{currentTicket.id}</p>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Date</label>
                      <p className="flex items-center text-gray-900">
                        <Calendar className="h-4 w-4 mr-2" />
                        {new Date(currentTicket.date).toLocaleDateString()}
                      </p>
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Time</label>
                      <p className="text-gray-900">{currentTicket.time}</p>
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Location</label>
                    <p className="flex items-center text-gray-900">
                      <MapPin className="h-4 w-4 mr-2" />
                      {currentTicket.location}
                    </p>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Ticket Type
                      </label>
                      <p className="flex items-center text-gray-900">
                        <TicketIcon className="h-4 w-4 mr-2" />
                        {currentTicket.type}
                      </p>
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Price</label>
                      <p className="text-lg font-bold text-primary">${currentTicket.price}</p>
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Attendee</label>
                    <p className="text-gray-900">{currentTicket.attendee}</p>
                    <p className="text-sm text-gray-600">{currentTicket.email}</p>
                  </div>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex flex-wrap gap-3 justify-center mt-8 pt-6 border-t border-gray-200">
                <button
                  onClick={handleDownload}
                  className="btn btn-primary flex items-center space-x-2"
                >
                  <Download className="h-4 w-4" />
                  <span>Download Ticket</span>
                </button>
                <button className="btn btn-outline border-gray-300 text-gray-700 flex items-center space-x-2">
                  <Share2 className="h-4 w-4" />
                  <span>Share Ticket</span>
                </button>
                <button
                  onClick={handlePrint}
                  className="btn btn-outline border-gray-300 text-gray-700 flex items-center space-x-2"
                >
                  <Printer className="h-4 w-4" />
                  <span>Print Ticket</span>
                </button>
              </div>
            </div>

            {/* Important Information */}
            <div className="card p-6 mt-6 bg-yellow-50 border border-yellow-200 animate-fade-in-up">
              <h3 className="font-semibold text-yellow-800 mb-2">Important Information</h3>
              <ul className="text-sm text-yellow-700 space-y-1">
                <li>• Please arrive at least 30 minutes before the event starts</li>
                <li>• Bring a valid ID matching the attendee name</li>
                <li>• This ticket is non-transferable and non-refundable</li>
                <li>• In case of issues, contact support with your ticket ID</li>
              </ul>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

export default Tickets
