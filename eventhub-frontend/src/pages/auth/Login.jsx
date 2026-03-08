import React, { useState } from 'react'
import { Link, useNavigate, useLocation } from 'react-router-dom'
import { useAuth } from '../../contexts/AuthContext'
import { Eye, EyeOff, Mail, Lock, AlertCircle } from 'lucide-react'

const Login = () => {
  const [formData, setFormData] = useState({
    email: '',
    password: '',
  })
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const { login } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()

  const from = location.state?.from?.pathname || '/dashboard'

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    })
    setError('')
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setLoading(true)
    setError('')

    try {
      const result = await login(formData.email, formData.password)
      if (result.success) {
        navigate(from, { replace: true })
      } else {
        setError(result.error || 'Login failed')
      }
    } catch {
      setError('An unexpected error occurred')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center relative overflow-hidden bg-slate-950 px-4 py-12">
      {/* Decorative Background Elements */}
      <div className="absolute top-0 -left-20 w-full h-[500px] bg-primary/10 rounded-full blur-[120px] opacity-40 animate-pulse" />
      <div className="absolute bottom-0 -right-20 w-full h-[500px] bg-accent/5 rounded-full blur-[120px] opacity-30 animate-pulse [animation-delay:2s]" />

      <div className="max-w-md w-full relative z-10 animate-fade-in-up">
        {/* Branding Area */}
        <div className="text-center mb-12">
          <div className="inline-flex items-center justify-center w-24 h-24 bg-white/5 backdrop-blur-3xl rounded-[2.5rem] border border-white/10 shadow-3xl mb-8 group hover:scale-110 transition-transform duration-700">
            <Lock className="h-10 w-10 text-primary group-hover:text-accent transition-colors" />
          </div>
          <h2 className="text-5xl font-black text-white tracking-tighter uppercase italic mb-4">
            EventHub <span className="text-transparent bg-clip-text bg-gradient-to-r from-primary to-accent">Login</span>
          </h2>
          <p className="text-[10px] font-black text-slate-500 uppercase tracking-[0.4em]">Sign in to your account</p>
        </div>

        <div className="bg-white/[0.03] backdrop-blur-3xl border border-white/10 rounded-[3rem] p-10 md:p-12 shadow-3xl relative overflow-hidden group">
          {/* Subtle reflection effect */}
          <div className="absolute inset-0 bg-gradient-to-br from-white/5 to-transparent pointer-events-none" />

          <form className="space-y-8 relative z-10" onSubmit={handleSubmit}>
            {error && (
              <div className="bg-rose-500/10 border border-rose-500/20 rounded-2xl p-5 flex items-center space-x-4 text-rose-200 animate-shake">
                <AlertCircle className="h-5 w-5 shrink-0 text-rose-500" />
                <span className="text-[10px] font-black uppercase tracking-widest">{error}</span>
              </div>
            )}

            <div className="space-y-6">
              <div>
                <label htmlFor="email" className="block text-[10px] font-black text-slate-500 uppercase tracking-[0.3em] mb-3 ml-2 italic">
                  Email Address
                </label>
                <div className="relative group/input">
                  <Mail className="absolute left-5 top-1/2 transform -translate-y-1/2 h-5 w-5 text-slate-600 group-focus-within/input:text-primary transition-colors" />
                  <input
                    id="email"
                    name="email"
                    type="email"
                    required
                    value={formData.email}
                    onChange={handleChange}
                    className="w-full bg-white/5 border border-white/10 rounded-[1.5rem] py-5 pl-14 pr-6 text-white placeholder-slate-700 font-bold focus:outline-none focus:ring-4 focus:ring-primary/20 focus:border-primary/50 transition-all text-sm"
                    placeholder="your@email.com"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="password" className="block text-[10px] font-black text-slate-500 uppercase tracking-[0.3em] mb-3 ml-2 italic">
                  Password
                </label>
                <div className="relative group/input">
                  <Lock className="absolute left-5 top-1/2 transform -translate-y-1/2 h-5 w-5 text-slate-600 group-focus-within/input:text-primary transition-colors" />
                  <input
                    id="password"
                    name="password"
                    type={showPassword ? 'text' : 'password'}
                    required
                    value={formData.password}
                    onChange={handleChange}
                    className="w-full bg-white/5 border border-white/10 rounded-[1.5rem] py-5 pl-14 pr-14 text-white placeholder-slate-700 font-bold focus:outline-none focus:ring-4 focus:ring-primary/20 focus:border-primary/50 transition-all text-sm"
                    placeholder="••••••••"
                  />
                  <button
                    type="button"
                    className="absolute right-5 top-1/2 transform -translate-y-1/2 text-slate-600 hover:text-white transition-colors p-2"
                    onClick={() => setShowPassword(!showPassword)}
                  >
                    {showPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
                  </button>
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between px-2">
              <label className="flex items-center cursor-pointer group/check">
                <input type="checkbox" className="hidden peer" />
                <div className="w-6 h-6 bg-white/5 border border-white/10 rounded-lg peer-checked:bg-primary peer-checked:border-primary transition-all flex items-center justify-center">
                  <div className="w-2.5 h-2.5 bg-white rounded-full opacity-0 peer-checked:opacity-100 transition-opacity" />
                </div>
                <span className="ml-3 text-[10px] font-black text-slate-500 uppercase tracking-widest group-hover/check:text-slate-300 transition-colors">Remember Me</span>
              </label>

              <Link to="/forgot-password" virtual="true" className="text-[10px] font-black text-primary uppercase tracking-[0.2em] hover:text-accent transition-colors italic">
                Forgot Password?
              </Link>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="group/btn relative w-full bg-white/5 text-white border border-white/10 font-black py-6 rounded-[2rem] shadow-3xl hover:bg-primary hover:border-primary active:scale-[0.98] transition-all duration-500 disabled:opacity-50 flex items-center justify-center overflow-hidden"
            >
              <span className="relative z-10 text-xs uppercase tracking-[0.4em] flex items-center">
                {loading ? (
                  <div className="w-5 h-5 border-4 border-white/20 border-t-white rounded-full animate-spin" />
                ) : (
                  'Login'
                )}
              </span>
              <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/10 to-transparent -translate-x-full group-hover/btn:translate-x-full transition-transform duration-1000" />
            </button>
          </form>

          <div className="mt-12 pt-10 border-t border-white/5 text-center">
            <p className="text-slate-500 text-[10px] font-black uppercase tracking-[0.2em]">
              New to EventHub?{' '}
              <Link to="/register" className="text-white hover:text-primary transition-all ml-2 underline decoration-primary/30 underline-offset-4">
                Create Account
              </Link>
            </p>
          </div>
        </div>

        {/* System Meta */}
        <div className="mt-12 flex items-center justify-center space-x-4">
          <div className="w-1.5 h-1.5 bg-emerald-500 rounded-full animate-pulse" />
          <p className="text-[10px] font-black text-slate-700 uppercase tracking-[0.5em] italic">
            Secure Login v4.0.5
          </p>
        </div>
      </div>
    </div>
  )
}

export default Login
