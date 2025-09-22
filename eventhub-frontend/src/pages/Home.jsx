import React from 'react'
import { Link } from 'react-router-dom'
import {
  Calendar,
  Users,
  Ticket,
  Star,
  ArrowRight,
  Music,
  Laptop,
  Paintbrush,
  TrendingUp,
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

  const getCategoryColor = (category) => {
    const colors = {
      concert: 'bg-concert',
      conference: 'bg-conference',
      workshop: 'bg-workshop',
      meetup: 'bg-meetup',
      sports: 'bg-sports',
    }
    return colors[category] || 'bg-primary'
  }

  const getCategoryIcon = (category) => {
    const icons = {
      concert: Music,
      conference: Laptop,
      workshop: Paintbrush,
      meetup: Users,
      sports: TrendingUp,
    }
    return icons[category] || Calendar
  }

  return (
    <div>
      {/* Hero Section */}
      <section className="relative bg-gradient-to-r from-primary to-secondary text-white py-20 overflow-hidden">
        <div className="absolute inset-0 bg-black/10"></div>
        <div className="container mx-auto px-4 relative z-10">
          <div className="max-w-4xl mx-auto text-center animate-fade-in-up">
            <h1 className="text-5xl md:text-6xl font-bold mb-6">Discover Amazing Events</h1>
            <p className="text-xl md:text-2xl mb-8 opacity-90">
              Find, register, and manage events all in one place. From conferences to concerts,
              we've got you covered.
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Link to="/events" className="btn btn-primary text-lg px-8 py-4">
                Explore Events
                <ArrowRight className="ml-2 h-5 w-5" />
              </Link>
              <Link to="/register" className="btn btn-outline text-lg px-8 py-4">
                Get Started
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="py-20 bg-white">
        <div className="container mx-auto px-4">
          <div className="section-title">
            <h2>Why Choose EventHub?</h2>
            <p>Everything you need to discover and manage events in one platform</p>
          </div>
          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-8">
            {features.map((feature, index) => {
              const Icon = feature.icon
              return (
                <div
                  key={index}
                  className="card p-6 text-center animate-fade-in-up"
                  style={{ animationDelay: `${index * 100}ms` }}
                >
                  <div className="w-16 h-16 bg-gradient-to-r from-primary to-secondary rounded-full flex items-center justify-center mx-auto mb-4">
                    <Icon className="h-8 w-8 text-white" />
                  </div>
                  <h3 className="text-xl font-semibold mb-2 text-secondary">{feature.title}</h3>
                  <p className="text-gray-600">{feature.description}</p>
                </div>
              )
            })}
          </div>
        </div>
      </section>

      {/* Upcoming Events Section */}
      <section className="py-20 bg-gray-50">
        <div className="container mx-auto px-4">
          <div className="section-title">
            <h2>Featured Events</h2>
            <p>Check out these exciting upcoming events</p>
          </div>
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
            {upcomingEvents.map((event, index) => {
              const Icon = getCategoryIcon(event.category)
              return (
                <div
                  key={event.id}
                  className="card overflow-hidden animate-fade-in-up"
                  style={{ animationDelay: `${index * 100}ms` }}
                >
                  <div
                    className={`h-32 ${getCategoryColor(
                      event.category,
                    )} flex items-center justify-center text-white text-4xl`}
                  >
                    {event.image}
                  </div>
                  <div className="p-6">
                    <div className="flex items-center justify-between mb-2">
                      <span
                        className={`px-3 py-1 rounded-full text-xs font-semibold ${getCategoryColor(
                          event.category,
                        )} text-white`}
                      >
                        {event.category}
                      </span>
                      <span className="text-2xl font-bold text-primary">${event.price}</span>
                    </div>
                    <h3 className="text-xl font-semibold mb-2 text-secondary">{event.title}</h3>
                    <div className="space-y-2 text-sm text-gray-600 mb-4">
                      <div className="flex items-center">
                        <Calendar className="h-4 w-4 mr-2" />
                        {new Date(event.date).toLocaleDateString()}
                      </div>
                      <div className="flex items-center">
                        <Icon className="h-4 w-4 mr-2" />
                        {event.location}
                      </div>
                      <div className="flex items-center">
                        <Users className="h-4 w-4 mr-2" />
                        {event.attendees} attendees
                      </div>
                    </div>
                    <Link
                      to={`/events/${event.id}`}
                      className="btn btn-secondary w-full text-center"
                    >
                      View Details
                    </Link>
                  </div>
                </div>
              )
            })}
          </div>
          <div className="text-center mt-12">
            <Link to="/events" className="btn btn-primary px-8">
              View All Events
              <ArrowRight className="ml-2 h-4 w-4" />
            </Link>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-20 bg-gradient-to-r from-primary to-secondary text-white">
        <div className="container mx-auto px-4 text-center">
          <h2 className="text-4xl font-bold mb-4">Ready to Get Started?</h2>
          <p className="text-xl mb-8 opacity-90 max-w-2xl mx-auto">
            Join thousands of users who are already discovering and enjoying amazing events through
            EventHub.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Link to="/register" className="btn btn-primary px-8 py-4 text-lg">
              Create Account
            </Link>
            <Link to="/events" className="btn btn-outline px-8 py-4 text-lg">
              Browse Events
            </Link>
          </div>
        </div>
      </section>
    </div>
  )
}

export default Home
