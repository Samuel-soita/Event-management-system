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
    <footer className="bg-gradient-to-r from-gray-900 to-blue-900 text-white">
      <div className="container mx-auto px-4 py-12">
        <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-8 mb-8">
          {/* Brand Section - Hafifa Focus */}
          <div className="lg:col-span-1">
            <Link to="/" className="flex items-center space-x-2 text-xl font-bold mb-4">
              <Calendar className="h-8 w-8" />
              <span>EventHub</span>
            </Link>
            <p className="text-gray-300 mb-4 leading-relaxed">
              Kenya's premier event platform by Hafifa. Discover the best events across major cities
              in Kenya and create unforgettable experiences with your community.
            </p>
            <div className="space-y-2 text-sm text-gray-300">
              <div className="flex items-center space-x-2">
                <Mail className="h-4 w-4" />
                <span>info@hafifakenya.com</span>
              </div>
              <div className="flex items-center space-x-2">
                <Phone className="h-4 w-4" />
                <span>+254 700 123 456</span>
              </div>
              <div className="flex items-center space-x-2">
                <MapPin className="h-4 w-4" />
                <span>Westlands, Nairobi, Kenya</span>
              </div>
            </div>

            {/* Social Media Links */}
            <div className="flex space-x-3 mt-4">
              {socialLinks.map((social) => {
                const Icon = social.icon
                return (
                  <a
                    key={social.label}
                    href={social.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="p-2 bg-white/10 rounded-full hover:bg-white/20 transition-colors duration-200"
                    aria-label={social.label}
                  >
                    <Icon className="h-4 w-4" />
                  </a>
                )
              })}
            </div>
          </div>

          {/* Links Sections */}
          {footerSections.map((section, index) => (
            <div
              key={section.title}
              className="animate-fade-in-up"
              style={{ animationDelay: `${index * 100}ms` }}
            >
              <h3 className="font-semibold text-lg mb-4">{section.title}</h3>
              <ul className="space-y-2">
                {section.links.map((link) => (
                  <li key={link.name}>
                    <Link
                      to={link.href}
                      className="text-gray-300 hover:text-white transition-colors duration-200"
                    >
                      {link.name}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        {/* Kenya Events Newsletter */}
        <div className="border-t border-gray-700 pt-8 mb-6">
          <div className="flex flex-col md:flex-row justify-between items-center space-y-4 md:space-y-0">
            <div>
              <h3 className="font-semibold text-lg mb-2">Kenya Events Newsletter</h3>
              <p className="text-gray-300">
                Get weekly updates on the best events happening across Kenya.
              </p>
            </div>
            <div className="flex space-x-2 w-full md:w-auto">
              <input
                type="email"
                placeholder="Enter your email"
                className="px-4 py-2 rounded-lg bg-white/10 border border-gray-600 text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent w-full md:w-64"
              />
              <button className="bg-blue-600 hover:bg-blue-700 px-6 py-2 rounded-lg text-white font-medium transition-colors duration-200 whitespace-nowrap">
                Subscribe
              </button>
            </div>
          </div>
        </div>

        {/* Bottom Bar */}
        <div className="border-t border-gray-700 pt-6 flex flex-col md:flex-row justify-between items-center space-y-4 md:space-y-0">
          <div className="text-gray-300 text-sm">
            <p>© {currentYear} @Hafifa EventHub Kenya. All rights reserved.</p>
            <p className="mt-1">Proudly serving Kenyan communities since 2020</p>
          </div>
          <div className="flex space-x-4 text-sm text-gray-300">
            <Link to="/privacy" className="hover:text-white transition-colors">
              Privacy Policy
            </Link>
            <Link to="/terms" className="hover:text-white transition-colors">
              Terms of Service
            </Link>
            <Link to="/cookies" className="hover:text-white transition-colors">
              Cookie Policy
            </Link>
          </div>
        </div>
      </div>
    </footer>
  )
}

export default Footer
