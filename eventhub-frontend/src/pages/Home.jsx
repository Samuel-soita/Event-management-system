import React from 'react'
import { Link } from 'react-router-dom'
import {
  Calendar,
  Users,
  Star,
  Ticket,
  ArrowRight,
  Music,
  Laptop,
  Paintbrush,
  TrendingUp,
  MapPin,
  Heart,
} from 'lucide-react'

const Home = () => {
  const features = [
    {
      icon: Calendar,
      title: 'Event Discovery',
      description: 'Find events that match your interests from thousands of options',
    },
    {
      icon: Ticket,
      title: 'Easy Registration',
      description: 'Register for events with just a few clicks and get instant confirmation',
    },
    {
      icon: Users,
      title: 'Community Building',
      description: 'Connect with like-minded people and expand your network',
    },
    {
      icon: Star,
      title: 'Rating System',
      description: 'Share your experience and help others discover great events',
    },
  ]

  const upcomingEvents = [
    {
      id: 1,
      title: 'Summer Music Festival',
      date: '2024-06-15',
      location: 'Central Park, NY',
      category: 'concert',
      price: 75,
      attendees: 1245,
      image: '🎵',
    },
    {
      id: 2,
      title: 'Tech Innovation Conference',
      date: '2024-07-22',
      location: 'San Francisco, CA',
      category: 'conference',
      price: 199,
      attendees: 850,
      image: '💻',
    },
    {
      id: 3,
      title: 'Digital Art Workshop',
      date: '2024-08-05',
      location: 'Online',
      category: 'workshop',
      price: 45,
      attendees: 45,
      image: '🎨',
    },
  ]


  return (
    <div className="bg-slate-950 min-h-screen text-white selection:bg-primary selection:text-white">
      {/* Hero Section */}
      <section className="relative min-h-screen flex items-center pt-32 pb-40 overflow-hidden">
        {/* Animated Background Orbs */}
        <div className="absolute top-0 -left-40 w-[600px] h-[600px] bg-primary/20 rounded-full blur-[160px] animate-pulse" />
        <div className="absolute bottom-0 -right-40 w-[800px] h-[800px] bg-accent/20 rounded-full blur-[200px] animate-pulse" style={{ animationDelay: '3s' }} />
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-full h-full bg-[url('https://grainy-gradients.vercel.app/noise.svg')] opacity-20 pointer-events-none" />

        <div className="container mx-auto px-4 lg:px-12 relative z-10">
          <div className="max-w-6xl mx-auto text-center">
            <div className="inline-flex items-center space-x-3 px-6 py-2.5 rounded-full bg-white/5 border border-white/10 text-primary text-xs font-black uppercase tracking-[0.4em] mb-12 animate-fade-in-up shadow-2xl backdrop-blur-xl">
              <div className="w-2 h-2 bg-primary rounded-full animate-ping" />
              <span>Server Health: Optimal</span>
            </div>

            <h1 className="text-7xl md:text-[10rem] font-black tracking-tighter mb-10 leading-[0.85] uppercase animate-fade-in-up text-white">
              Event <span className="text-primary italic">Hub</span> <br />
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-white via-white to-white/20">Pro</span>
            </h1>

            <p className="text-xl md:text-2xl text-slate-500 mb-16 max-w-3xl mx-auto leading-relaxed font-medium animate-fade-in-up" style={{ animationDelay: '200ms' }}>
              Your ultimate platform for discovering and managing events. Connect with the best experiences and communities through our simplified platform.
            </p>

            <div className="flex flex-col sm:flex-row gap-8 justify-center animate-fade-in-up" style={{ animationDelay: '400ms' }}>
              <Link to="/events" className="group relative px-12 py-6 bg-primary text-white text-xs font-black uppercase tracking-[0.3em] rounded-2xl shadow-3xl shadow-primary/40 hover:shadow-primary/60 transition-all duration-500 hover:-translate-y-2 active:scale-95 overflow-hidden">
                <span className="relative z-10 flex items-center justify-center">
                  Explore Events
                  <ArrowRight className="ml-3 h-5 w-5 group-hover:translate-x-2 transition-transform" />
                </span>
                <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent -translate-x-full group-hover:translate-x-full transition-transform duration-1000" />
              </Link>
              <Link to="/register" className="px-12 py-6 bg-white/5 text-white text-xs font-black uppercase tracking-[0.3em] rounded-2xl border border-white/10 hover:border-primary/50 hover:bg-white/10 shadow-2xl transition-all duration-500 hover:-translate-y-2 active:scale-95 backdrop-blur-xl">
                Get Started
              </Link>
            </div>
          </div>
        </div>

        {/* Scroll Indicator */}
        <div className="absolute bottom-12 left-1/2 -translate-x-1/2 animate-bounce">
          <div className="w-6 h-10 border-2 border-white/20 rounded-full flex justify-center p-2">
            <div className="w-1 h-2 bg-primary rounded-full" />
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="py-40 relative bg-slate-950 overflow-hidden">
        <div className="container mx-auto px-4 lg:px-12 relative z-10">
          <div className="grid lg:grid-cols-2 gap-24 items-center mb-32">
            <div>
              <div className="text-primary font-black uppercase tracking-[0.5em] text-xs mb-6">Core Modules</div>
              <h2 className="text-5xl md:text-7xl font-black text-white mb-8 tracking-tighter leading-none uppercase">Engineered for <span className="text-primary italic">Impact</span></h2>
              <p className="text-xl text-slate-500 font-medium leading-relaxed max-w-xl">
                Our platform facilitates seamless integration between organizers and attendees across the landscape.
              </p>
            </div>
            <div className="grid sm:grid-cols-2 gap-6">
              {features.map((feature, index) => {
                const Icon = feature.icon
                return (
                  <div
                    key={index}
                    className="group p-8 rounded-[2.5rem] bg-white/[0.03] border border-white/5 hover:bg-white/[0.07] hover:border-primary/30 transition-all duration-700 backdrop-blur-3xl"
                  >
                    <div className="w-14 h-14 bg-primary/10 rounded-2xl flex items-center justify-center mb-8 border border-primary/20 group-hover:bg-primary group-hover:text-white transition-all duration-500 group-hover:scale-110 group-hover:rotate-6">
                      <Icon className="h-6 w-6 text-primary group-hover:text-white transition-colors" />
                    </div>
                    <h3 className="text-xs font-black uppercase tracking-[0.2em] mb-4 text-white">{feature.title}</h3>
                    <p className="text-[10px] uppercase font-black tracking-widest text-slate-500 leading-loose group-hover:text-slate-300 transition-colors">{feature.description}</p>
                  </div>
                )
              })}
            </div>
          </div>
        </div>
      </section>

      {/* Upcoming Events Section */}
      <section className="py-40 relative bg-slate-900 overflow-hidden border-y border-white/5">
        <div className="absolute inset-0 bg-[url('https://grainy-gradients.vercel.app/noise.svg')] opacity-20 pointer-events-none" />

        <div className="container mx-auto px-4 lg:px-12 relative z-10">
          <div className="flex flex-col md:flex-row justify-between items-end mb-24 gap-12">
            <div className="max-w-2xl">
              <div className="text-accent font-black uppercase tracking-[0.5em] text-xs mb-6">Live Events</div>
              <h2 className="text-5xl md:text-7xl font-black text-white tracking-tighter leading-none uppercase italic">Upcoming <span className="text-transparent bg-clip-text bg-gradient-to-r from-accent to-accent/40">Events</span></h2>
            </div>
            <Link to="/events" className="group flex items-center space-x-4 bg-white/5 px-8 py-4 rounded-2xl border border-white/10 text-xs font-black uppercase tracking-widest hover:bg-white/10 transition-all">
              <span>View All Events</span>
              <ArrowRight className="h-4 w-4 group-hover:translate-x-2 transition-transform" />
            </Link>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-12">
            {upcomingEvents.map((event) => (
              <div
                key={event.id}
                className="group relative bg-white/[0.02] rounded-[3rem] overflow-hidden border border-white/5 hover:border-primary/30 transition-all duration-700 hover:-translate-y-4 hover:shadow-[0_40px_80px_-20px_rgba(0,0,0,0.6)]"
              >
                <div className="relative h-80 bg-slate-800 flex items-center justify-center overflow-hidden">
                  <div className="absolute inset-0 bg-gradient-to-b from-transparent via-slate-900/20 to-slate-900" />
                  <div className="text-[10rem] group-hover:scale-125 transition-transform duration-1000 opacity-20 filter blur-sm group-hover:blur-none group-hover:opacity-40">{event.image}</div>

                  <div className="absolute top-8 left-8">
                    <span className="px-5 py-2.5 rounded-xl bg-white/10 backdrop-blur-2xl text-[10px] font-black text-white border border-white/10 uppercase tracking-[0.2em]">
                      {event.category}
                    </span>
                  </div>

                  <div className="absolute bottom-8 left-8 right-8">
                    <div className="flex justify-between items-end">
                      <div className="bg-primary/90 backdrop-blur-xl px-5 py-3 rounded-2xl border border-white/20 shadow-2xl">
                        <span className="block text-[8px] font-black uppercase tracking-widest text-white/60">Ticket Price</span>
                        <span className="text-sm font-black text-white">KES {event.price}</span>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="p-10">
                  <h3 className="text-2xl font-black mb-8 text-white uppercase tracking-tighter group-hover:text-primary transition-colors leading-tight">{event.title}</h3>

                  <div className="space-y-6 mb-10">
                    {[
                      { icon: Calendar, text: new Date(event.date).toLocaleDateString('en-US', { day: 'numeric', month: 'long', year: 'numeric' }) },
                      { icon: MapPin, text: event.location },
                      { icon: Users, text: `${event.attendees.toLocaleString()} Attendees` }
                    ].map((item, idx) => (
                      <div key={idx} className="flex items-center text-slate-500 font-black uppercase tracking-[0.15em] text-[10px]">
                        <item.icon className="h-4 w-4 mr-4 text-primary" />
                        {item.text}
                      </div>
                    ))}
                  </div>

                  <Link
                    to={`/events/${event.id}`}
                    className="group flex items-center justify-center w-full py-6 bg-white/5 text-xs font-black uppercase tracking-[0.3em] rounded-2xl border border-white/10 hover:bg-primary hover:text-white hover:border-primary transition-all duration-500 shadow-2xl"
                  >
                    View Details
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-48 relative overflow-hidden bg-slate-950">
        <div className="absolute inset-0 bg-gradient-to-t from-primary/10 via-transparent to-transparent opacity-50" />
        <div className="absolute bottom-0 left-1/2 -translate-x-1/2 w-full h-[500px] bg-primary/20 rounded-full blur-[160px] translate-y-1/2" />

        <div className="container mx-auto px-4 lg:px-12 relative z-10 text-center">
          <div className="max-w-5xl mx-auto">
            <div className="text-primary font-black uppercase tracking-[0.8em] text-xs mb-10">Final Directive</div>
            Join our <span className="text-primary">Community</span>
            Experience event management as it should be. Join the growing community and never miss a beat.
            <div className="flex flex-col sm:flex-row gap-8 justify-center">
              <Link to="/register" className="group px-14 py-7 bg-primary text-white text-xs font-black uppercase tracking-[0.4em] rounded-2xl shadow-3xl shadow-primary/40 hover:scale-110 transition-all duration-500 active:scale-95">
                Register Now
              </Link>
              <Link to="/events" className="px-14 py-7 bg-white/5 backdrop-blur-2xl text-white border border-white/10 text-xs font-black uppercase tracking-[0.4em] rounded-2xl hover:bg-white/10 transition-all duration-500">
                Explore Events
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  )
}

export default Home
