import React from 'react'
import { Link } from 'react-router-dom'
import { Calendar, Mail, Phone, MapPin, Facebook, Twitter, Instagram, Linkedin } from 'lucide-react'

const Footer = () => {
  const currentYear = new Date().getFullYear()

  const footerSections = [
    {
      title: 'EventHub',
      links: [
        { name: 'About Hafifa', href: '/about' },
        { name: 'Our Team', href: '/team' },
        { name: 'Careers', href: '/careers' },
        { name: 'Testimonials', href: '/testimonials' },
      ],
    },
    {
      title: 'Events in Kenya',
      links: [
        { name: 'Nairobi Events', href: '/events/nairobi' },
        { name: 'Mombasa Events', href: '/events/mombasa' },
        { name: 'Kisumu Events', href: '/events/kisumu' },
        { name: 'Eldoret Events', href: '/events/eldoret' },
      ],
    },
    {
      title: 'Support',
      links: [
        { name: 'Help Center', href: '/help' },
        { name: 'Contact Us', href: '/contact' },
        { name: 'Privacy Policy', href: '/privacy' },
        { name: 'Terms of Service', href: '/terms' },
      ],
    },
  ]

  const socialLinks = [
    { icon: Facebook, href: 'https://facebook.com/hafifakenya', label: 'Facebook' },
    { icon: Twitter, href: 'https://twitter.com/hafifakenya', label: 'Twitter' },
    { icon: Instagram, href: 'https://instagram.com/hafifakenya', label: 'Instagram' },
    { icon: Linkedin, href: 'https://linkedin.com/company/hafifakenya', label: 'LinkedIn' },
  ]

  return (
    <footer className="bg-slate-950 border-t border-white/5 py-24 relative overflow-hidden">
      {/* Background Orbs */}
      <div className="absolute top-0 left-1/4 w-96 h-96 bg-primary/10 rounded-full blur-[120px] -translate-y-1/2" />
      <div className="absolute bottom-0 right-1/4 w-96 h-96 bg-accent/10 rounded-full blur-[120px] translate-y-1/2" />

      <div className="container mx-auto px-4 lg:px-12 relative z-10">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-16 mb-24">
          {/* Brand Section */}
          <div className="lg:col-span-1">
            <Link to="/" className="flex items-center space-x-4 mb-8 group">
              <div className="p-2.5 bg-primary rounded-2xl text-white shadow-3xl shadow-primary/30 group-hover:scale-110 group-hover:rotate-6 transition-all duration-500">
                <Calendar className="h-6 w-6" />
              </div>
              <span className="text-2xl font-black tracking-tighter text-white">
                Event<span className="text-primary italic">Hub</span>
              </span>
            </Link>
            <p className="mb-10 leading-relaxed text-slate-500 font-medium">
              Connecting you to extraordinary experiences. Discover and engage with the best events in Kenya.
            </p>
            <div className="space-y-6">
              {[
                { icon: Mail, text: 'hello@eventhub.ke' },
                { icon: Phone, text: '+254 700 123 456' },
                { icon: MapPin, text: 'Westlands, Nairobi' }
              ].map((item, idx) => (
                <div key={idx} className="flex items-center space-x-4 group cursor-pointer">
                  <div className="p-3 bg-white/5 rounded-xl text-slate-400 group-hover:bg-primary/20 group-hover:text-primary transition-all duration-300">
                    <item.icon className="h-4 w-4" />
                  </div>
                  <span className="text-xs font-black uppercase tracking-widest text-slate-400 group-hover:text-white transition-colors">
                    {item.text}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Links Sections */}
          {footerSections.map((section) => (
            <div key={section.title}>
              <h3 className="text-white font-black text-xs uppercase tracking-[0.3em] mb-10">{section.title}</h3>
              <ul className="space-y-5">
                {section.links.map((link) => (
                  <li key={link.name}>
                    <Link
                      to={link.href}
                      className="text-slate-500 hover:text-primary transition-all duration-300 hover:translate-x-2 inline-block text-[10px] font-black uppercase tracking-widest"
                    >
                      {link.name}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        {/* Newsletter Section */}
        <div className="bg-white/[0.02] border border-white/5 rounded-[3rem] p-10 md:p-16 mb-24 relative overflow-hidden group backdrop-blur-3xl shadow-2xl">
          <div className="absolute top-0 right-0 -mt-24 -mr-24 w-96 h-96 bg-primary/10 rounded-full blur-[100px] group-hover:bg-primary/20 transition-all duration-1000" />
          <div className="relative flex flex-col lg:flex-row justify-between items-center gap-12">
            <div className="max-w-xl text-center lg:text-left">
              <h3 className="text-3xl md:text-5xl font-black text-white mb-6 tracking-tighter leading-tight">
                Get <span className="text-primary italic">Event</span> Updates
              </h3>
              <p className="text-slate-500 text-lg font-medium">
                Get the latest updates on the best events. No spam, just pure quality.
              </p>
            </div>
            <div className="flex flex-col sm:flex-row gap-4 w-full lg:w-auto">
              <input
                type="email"
                placeholder="Email address..."
                className="px-8 py-5 rounded-2xl bg-white/5 border border-white/10 text-white placeholder-slate-600 focus:outline-none focus:ring-4 focus:ring-primary/20 w-full sm:w-96 transition-all font-bold"
              />
              <button className="bg-primary hover:bg-primary-hover text-white font-black uppercase tracking-[0.2em] px-10 py-5 rounded-2xl shadow-3xl shadow-primary/30 transition-all duration-500 hover:-translate-y-2 active:scale-95 text-xs">
                Subscribe
              </button>
            </div>
          </div>
        </div>

        {/* Bottom Bar */}
        <div className="pt-12 border-t border-white/5 flex flex-col md:flex-row justify-between items-center gap-10">
          <div className="flex flex-col items-center md:items-start gap-4">
            <p className="text-[10px] font-black uppercase tracking-[0.3em] text-slate-600">
              © {currentYear} EventHub. All rights reserved.
            </p>
            <div className="flex items-center gap-6">
              {socialLinks.map((social) => {
                const Icon = social.icon
                return (
                  <a
                    key={social.label}
                    href={social.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="p-3 bg-white/5 rounded-xl text-slate-500 hover:text-primary hover:bg-primary/10 transition-all duration-300"
                    aria-label={social.label}
                  >
                    <Icon className="h-4 w-4" />
                  </a>
                )
              })}
            </div>
          </div>
          <div className="flex gap-10">
            {['Privacy', 'Terms', 'Security'].map((item) => (
              <Link key={item} to={`/${item.toLowerCase()}`} className="text-[10px] font-black uppercase tracking-widest text-slate-600 hover:text-white transition-colors">
                {item}
              </Link>
            ))}
          </div>
        </div>
      </div>
    </footer>
  )
}

export default Footer
