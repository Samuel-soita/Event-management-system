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
  Clock,
  Smartphone,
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
                <img src="https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=${currentTicket.qrData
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
      <div className="min-h-screen flex items-center justify-center bg-slate-950">
        <div className="flex flex-col items-center space-y-8 animate-pulse text-center">
          <Loader className="h-12 w-12 animate-spin text-primary" />
          <p className="text-slate-500 font-black uppercase tracking-[0.5em] text-[10px] italic">Loading your tickets...</p>
        </div>
      </div>
    )
  }

  if (error && tickets.length === 0) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-950 p-6">
        <div className="max-w-md w-full text-center space-y-10 p-12 bg-white/[0.03] backdrop-blur-3xl rounded-[4rem] shadow-3xl border border-white/10 animate-fade-in-up">
          <AlertCircle className="h-16 w-16 text-rose-500 mx-auto" />
          <div>
            <h2 className="text-4xl font-black text-white tracking-tighter uppercase italic">Error Loading Tickets</h2>
            <p className="text-slate-500 mt-4 text-[10px] font-black uppercase tracking-widest">{error}</p>
          </div>
          <button onClick={() => window.location.reload()} className="w-full py-6 bg-white text-secondary font-black rounded-2xl hover:bg-primary hover:text-white transition-all active:scale-95 uppercase tracking-[0.4em] text-xs">
            Refresh
          </button>
        </div>
      </div>
    )
  }

  if (tickets.length === 0) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-950 p-6">
        <div className="max-w-md w-full text-center space-y-10 p-12 bg-white/[0.03] backdrop-blur-3xl rounded-[4rem] shadow-3xl border border-white/10 animate-fade-in-up">
          <TicketIcon className="h-20 w-20 text-slate-700 mx-auto" />
          <div>
            <h2 className="text-3xl font-black text-white tracking-tighter uppercase italic">No Tickets Found</h2>
            <p className="text-slate-500 mt-4 text-[10px] font-black uppercase tracking-widest leading-relaxed">You don't have any tickets yet.</p>
          </div>
          <a href="/events" className="inline-block w-full py-6 bg-primary text-white font-black rounded-2xl hover:bg-primary-hover transition-all active:scale-95 uppercase tracking-[0.4em] text-xs text-center shadow-3xl">
            Browse Events
          </a>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-slate-950 py-12 relative overflow-hidden">
      {/* Background Orbs */}
      <div className="absolute top-0 right-0 w-[800px] h-[800px] bg-primary/10 rounded-full blur-[160px] opacity-40 animate-pulse pointer-events-none" />
      <div className="absolute bottom-0 left-0 w-[800px] h-[800px] bg-accent/5 rounded-full blur-[160px] opacity-30 animate-pulse [animation-delay:2s] pointer-events-none" />

      <div className="container mx-auto px-4 relative z-10 max-w-7xl">
        <div className="mb-20 animate-fade-in-up">
          <div className="flex items-center space-x-6 mb-4">
            <div className="h-[2px] w-16 bg-gradient-to-r from-primary to-transparent rounded-full" />
            <span className="text-primary font-black uppercase tracking-[0.5em] text-[10px] italic">Your Ticket Collection</span>
          </div>
          <h1 className="text-5xl md:text-7xl font-black text-white tracking-tighter uppercase italic leading-none">My <span className="text-transparent bg-clip-text bg-gradient-to-r from-primary to-white">Tickets</span></h1>
          <p className="text-slate-600 mt-6 font-black uppercase tracking-[0.3em] text-[10px]">Verification Status: <span className="text-emerald-500">Authenticated</span></p>
        </div>

        <div className="grid lg:grid-cols-4 gap-10">
          {/* Ticket List Sidebar */}
          <div className="lg:col-span-1 space-y-6">
            <div className="bg-white/[0.03] backdrop-blur-3xl border border-white/10 p-10 rounded-[3rem] shadow-3xl animate-fade-in-up">
              <h3 className="text-xl font-black text-white mb-10 tracking-tighter uppercase italic flex items-center justify-between">
                <span>Tickets List</span>
                <span className="bg-white/10 text-[10px] px-4 py-2 rounded-xl border border-white/5">{tickets.length}</span>
              </h3>
              <div className="space-y-4 max-h-[60vh] overflow-y-auto pr-2 custom-scrollbar">
                {tickets.map((ticket, index) => (
                  <button
                    key={ticket.id}
                    onClick={() => setActiveTicket(index)}
                    className={`w-full text-left p-5 rounded-2xl transition-all duration-300 group ${activeTicket === index
                      ? 'bg-white text-secondary shadow-2xl scale-[1.05] z-10 relative'
                      : 'bg-white/5 hover:bg-white/10 border border-white/5'
                      }`}
                  >
                    <div className={`font-black text-xs uppercase tracking-widest mb-2 ${activeTicket === index ? 'text-secondary/60' : 'text-slate-500'}`}>
                      {new Date(ticket.date).toLocaleDateString()}
                    </div>
                    <div className={`font-bold truncate ${activeTicket === index ? 'text-secondary' : 'text-white group-hover:text-primary transition-colors'}`}>
                      {ticket.event}
                    </div>
                    <div className="mt-4 flex items-center justify-between">
                      <span className={`px-3 py-1 rounded-full text-[8px] font-black uppercase tracking-widest shadow-lg ${getStatusColor(ticket.status)}`}>
                        {ticket.status}
                      </span>
                      {activeTicket === index && <div className="w-1.5 h-1.5 bg-primary rounded-full animate-pulse" />}
                    </div>
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Main Ticket Display */}
          <div className="lg:col-span-3">
            <div id="ticket-content" className="bg-white/[0.03] backdrop-blur-3xl border border-white/10 rounded-[4rem] p-12 md:p-20 shadow-3xl animate-fade-in-up relative overflow-hidden group/ticket">
              {/* Decorative Elements */}
              <div className="absolute top-0 right-0 w-80 h-80 bg-primary/10 rounded-full blur-[100px] -mr-40 -mt-40 transition-transform group-hover/ticket:scale-125 duration-1000" />
              <div className="absolute bottom-0 left-0 w-64 h-64 bg-accent/5 rounded-full blur-[80px] -ml-32 -mb-32 opacity-30" />

              {/* Ticket Header */}
              <div className="text-center mb-20 relative z-10">
                <div className="flex items-center justify-center space-x-6 mb-8">
                  <div className="h-[1px] w-12 bg-primary/30 rounded-full" />
                  <span className={`px-8 py-3 rounded-2xl text-[10px] font-black uppercase tracking-[0.4em] shadow-3xl border border-white/5 ${getStatusColor(currentTicket.status)}`}>
                    {currentTicket.status}
                  </span>
                  <div className="h-[1px] w-12 bg-primary/30 rounded-full" />
                </div>
                <h2 className="text-5xl md:text-7xl font-black text-white tracking-tighter mb-6 uppercase italic leading-none">{currentTicket.event}</h2>
                <p className="text-slate-500 font-bold uppercase tracking-[0.3em] text-[10px] italic">Ticket ID: <span className="text-primary font-mono">{currentTicket.id}</span></p>
              </div>

              <div className="grid md:grid-cols-2 gap-20 items-center relative z-10">
                {/* QR Code Section */}
                <div className="text-center">
                  <div className="relative inline-block group/qr">
                    <div className="absolute -inset-8 bg-gradient-to-br from-primary via-transparent to-primary rounded-[3rem] opacity-0 blur-2xl group-hover/qr:opacity-30 transition-opacity duration-1000" />
                    <div className="bg-white p-10 rounded-[3rem] border-[12px] border-white inline-block shadow-3xl transform transition-all duration-700 group-hover/qr:scale-105 group-hover/qr:-rotate-2">
                      {currentTicket.qrData ? (
                        <div className="relative">
                          <QRCode
                            value={currentTicket.qrData}
                            size={240}
                            style={{ height: 'auto', maxWidth: '100%', width: '100%' }}
                            viewBox="0 0 200 200"
                          />
                          <div className="absolute inset-0 border-4 border-slate-950/5 pointer-events-none" />
                        </div>
                      ) : (
                        <div className="w-60 h-60 bg-slate-100 flex items-center justify-center rounded-2xl">
                          <Loader className="h-10 w-10 animate-spin text-slate-300" />
                        </div>
                      )}
                    </div>
                  </div>
                  <div className="mt-12 bg-white/[0.03] border border-white/10 py-6 px-10 rounded-3xl inline-block backdrop-blur-md">
                    <p className="text-[9px] font-black text-slate-600 uppercase tracking-[0.5em] mb-2 italic">Ticket ID</p>
                    <p className="text-lg font-black text-white tracking-widest font-mono italic">{currentTicket.id}</p>
                  </div>
                </div>

                {/* Ticket Details */}
                <div className="space-y-10">
                  <div className="grid grid-cols-2 gap-8">
                    <div className="bg-white/[0.02] border border-white/5 p-6 md:p-8 rounded-3xl group/item hover:bg-white/[0.06] hover:border-white/20 transition-all duration-500">
                      <label className="block text-[9px] font-black text-slate-700 uppercase tracking-[0.3em] mb-4 italic">Event Date</label>
                      <div className="flex items-center text-white">
                        <Calendar className="h-5 w-5 mr-4 text-primary group-hover/item:scale-125 transition-transform" />
                        <span className="font-black text-sm uppercase tracking-widest">
                          {currentTicket.date ? new Date(currentTicket.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : 'Pending'}
                        </span>
                      </div>
                    </div>
                    <div className="bg-white/[0.02] border border-white/5 p-6 md:p-8 rounded-3xl group/item hover:bg-white/[0.06] hover:border-white/20 transition-all duration-500">
                      <label className="block text-[9px] font-black text-slate-700 uppercase tracking-[0.3em] mb-4 italic">Event Time</label>
                      <div className="flex items-center text-white">
                        <Clock className="h-5 w-5 mr-4 text-primary group-hover/item:scale-125 transition-transform" />
                        <span className="font-black text-sm uppercase tracking-widest">{currentTicket.time}</span>
                      </div>
                    </div>
                  </div>

                  <div className="bg-white/[0.02] border border-white/5 p-8 rounded-3xl group/item hover:bg-white/[0.06] hover:border-white/20 transition-all duration-500">
                    <label className="block text-[9px] font-black text-slate-700 uppercase tracking-[0.3em] mb-4 italic">Event Location</label>
                    <div className="flex items-center text-white">
                      <MapPin className="h-5 w-5 mr-5 text-primary group-hover/item:translate-x-1 transition-transform" />
                      <span className="font-black uppercase tracking-[0.1em] italic text-sm">{currentTicket.location}</span>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-8">
                    <div className="bg-white/[0.02] border border-white/5 p-6 md:p-8 rounded-3xl group/item hover:bg-white/[0.06] hover:border-white/20 transition-all duration-500">
                      <label className="block text-[9px] font-black text-slate-700 uppercase tracking-[0.3em] mb-4 italic">Ticket Type</label>
                      <div className="flex items-center text-white">
                        <TicketIcon className="h-5 w-5 mr-4 text-primary group-hover/item:scale-125 transition-transform" />
                        <span className="font-black text-sm uppercase tracking-widest">{currentTicket.type}</span>
                      </div>
                    </div>
                    <div className="bg-white/[0.02] border border-white/5 p-6 md:p-8 rounded-3xl group/item hover:bg-white/[0.06] hover:border-white/20 transition-all duration-500">
                      <label className="block text-[9px] font-black text-slate-700 uppercase tracking-[0.3em] mb-4 italic">Ticket Price</label>
                      <span className="text-3xl font-black text-primary tracking-tighter italic group-hover/item:scale-110 transition-transform inline-block">KES {currentTicket.price}</span>
                    </div>
                  </div>

                  <div className="bg-gradient-to-br from-white/[0.05] to-transparent border border-white/10 p-8 rounded-3xl relative overflow-hidden group/id">
                    <div className="absolute top-0 right-0 w-32 h-32 bg-primary/5 rounded-full blur-2xl group-hover/id:bg-primary/20 transition-all" />
                    <label className="block text-[9px] font-black text-slate-600 uppercase tracking-[0.4em] mb-5 italic relative z-10">Attendee Information</label>
                    <div className="flex items-center space-x-6 relative z-10">
                      <div className="w-16 h-16 bg-primary text-white rounded-2xl flex items-center justify-center font-black text-2xl shadow-3xl shadow-primary/20 transform group-hover/id:rotate-6 transition-transform">
                        {currentTicket.attendee?.charAt(0)}
                      </div>
                      <div>
                        <p className="text-2xl font-black text-white tracking-tighter uppercase italic">{currentTicket.attendee}</p>
                        <p className="text-[10px] text-slate-500 font-black uppercase tracking-widest mt-1">{currentTicket.email}</p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex flex-wrap gap-6 justify-center mt-20 pt-16 border-t border-white/10 relative z-10">
                {currentTicket.status !== 'paid' && (
                  <button
                    onClick={handlePayNow}
                    disabled={paymentLoading}
                    className="flex-1 min-w-[240px] px-12 py-7 bg-white text-secondary font-black rounded-3xl hover:bg-primary hover:text-white active:scale-[0.98] transition-all flex items-center justify-center space-x-4 shadow-3xl group/pay"
                  >
                    {paymentLoading ? <Loader className="h-6 w-6 animate-spin" /> : <Smartphone className="h-6 w-6 text-primary group-hover/pay:text-white" />}
                    <span className="text-[10px] uppercase tracking-[0.4em]">Pay Now</span>
                  </button>
                )}

                <button onClick={handleDownload} className="flex-1 min-w-[200px] px-10 py-7 bg-primary text-white font-black rounded-3xl hover:bg-primary-hover active:scale-[0.98] transition-all flex items-center justify-center space-x-4 shadow-3xl group/btn">
                  <Download className="h-6 w-6 group-hover/btn:translate-y-1 transition-transform" />
                  <span className="text-[10px] uppercase tracking-[0.4em]">Download Ticket</span>
                </button>
                <button onClick={handleShare} className="px-10 py-7 bg-white/[0.03] border border-white/10 text-slate-400 font-black rounded-3xl hover:bg-white/10 hover:text-white transition-all flex items-center justify-center space-x-4">
                  <Share2 className="h-6 w-6" />
                  <span className="text-[10px] uppercase tracking-[0.4em]">Share</span>
                </button>
                <button onClick={handlePrint} className="px-10 py-7 bg-white/[0.03] border border-white/10 text-slate-400 font-black rounded-3xl hover:bg-white/10 hover:text-white transition-all flex items-center justify-center space-x-4">
                  <Printer className="h-6 w-6" />
                  <span className="text-[10px] uppercase tracking-[0.4em]">Print</span>
                </button>
              </div>
            </div>

            {/* Guidelines Notice */}
            <div className="bg-primary/5 backdrop-blur-3xl border border-primary/20 p-12 mt-12 rounded-[4rem] shadow-3xl group hover:bg-primary/[0.08] transition-all relative overflow-hidden">
              <div className="absolute top-0 right-0 w-64 h-64 bg-primary/10 rounded-full blur-[80px] -mr-32 -mt-32" />
              <h3 className="text-2xl font-black text-primary mb-10 tracking-tighter uppercase italic flex items-center">
                <AlertCircle className="h-7 w-7 mr-4" />
                Event Guidelines
              </h3>
              <div className="grid md:grid-cols-2 gap-10">
                <div className="space-y-6">
                  {[
                    'Arrive at least 30 minutes before the event starts.',
                    'Your ID must match the information on your ticket.'
                  ].map((text, i) => (
                    <div key={i} className="flex items-start text-[11px] text-slate-400 font-black uppercase tracking-widest leading-relaxed">
                      <span className="w-2 h-2 bg-primary rounded-full mt-1.5 mr-4 shrink-0 shadow-3xl shadow-primary/50" />
                      {text}
                    </div>
                  ))}
                </div>
                <div className="space-y-6">
                  {[
                    'Tickets are non-transferable.',
                    'Contact support if you have issues with your ticket.'
                  ].map((text, i) => (
                    <div key={i} className="flex items-start text-[11px] text-slate-400 font-black uppercase tracking-widest leading-relaxed">
                      <span className="w-2 h-2 bg-primary rounded-full mt-1.5 mr-4 shrink-0 shadow-3xl shadow-primary/50" />
                      {text}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <style jsx="true">{`
        .custom-scrollbar::-webkit-scrollbar { width: 4px; }
        .custom-scrollbar::-webkit-scrollbar-track { background: transparent; }
        .custom-scrollbar::-webkit-scrollbar-thumb { background: rgba(255, 255, 255, 0.1); border-radius: 20px; }
        .custom-scrollbar::-webkit-scrollbar-thumb:hover { background: rgba(255, 255, 255, 0.2); }
      `}</style>

      {/* Print Styles */}
      <style>{`
        @media print {
          body * { visibility: hidden; }
          #ticket-content, #ticket-content * { visibility: visible; }
          #ticket-content { 
            position: absolute; 
            left: 0; 
            top: 0; 
            width: 100%; 
            box-shadow: none; 
            border: 2px solid #000; 
            margin: 0; 
            padding: 40px;
            background: #fff !important;
            color: #000 !important;
          }
          #ticket-content * { color: #000 !important; }
          .px-6, .py-2, .rounded-full, .shadow-2xl { border: 1px solid #000 !important; }
          .bg-white/5, .backdrop-blur-3xl, .border-white/10 { background: transparent !important; border: 1px solid #eee !important; }
          .btn, button, .flex-wrap { display: none !important; }
        }
      `}</style>
    </div>
  )
}

export default Tickets
