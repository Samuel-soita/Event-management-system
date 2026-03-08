import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { Eye, EyeOff, Mail, Lock, User, AlertCircle } from 'lucide-react';

const Register = () => {
  const [formData, setFormData] = useState({
    username: '',
    email: '',
    password: '',
    confirmPassword: '',
    role: 'user', // default role
  });
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const { register } = useAuth();
  const navigate = useNavigate();

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
    setError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    // Validation
    if (formData.password !== formData.confirmPassword) {
      setError('Passwords do not match');
      setLoading(false);
      return;
    }

    if (formData.password.length < 6) {
      setError('Password must be at least 6 characters long');
      setLoading(false);
      return;
    }

    try {
      const result = await register({
        username: formData.username,
        email: formData.email,
        password: formData.password,
        role: formData.role,
      });

      if (result.success) {
        navigate('/dashboard'); // redirect after successful registration
      } else {
        setError(result.error || 'Registration failed');
      }
    } catch (err) {
      console.error(err);
      setError('An unexpected error occurred');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center relative overflow-hidden bg-slate-950 px-4 py-20">
      {/* Decorative Background Orbs */}
      <div className="absolute top-0 -right-20 w-full h-[600px] bg-primary/10 rounded-full blur-[120px] opacity-40 animate-pulse" />
      <div className="absolute bottom-0 -left-20 w-full h-[600px] bg-accent/5 rounded-full blur-[120px] opacity-30 animate-pulse [animation-delay:2s]" />

      <div className="max-w-2xl w-full relative z-10 animate-fade-in-up">
        {/* Branding Area */}
        <div className="text-center mb-16">
          <div className="inline-flex items-center justify-center w-24 h-24 bg-white/5 backdrop-blur-3xl rounded-[2.5rem] border border-white/10 shadow-3xl mb-8 group hover:scale-110 transition-transform duration-700">
            <User className="h-10 w-10 text-primary group-hover:text-accent transition-colors" />
          </div>
          <h2 className="text-5xl md:text-6xl font-black text-white tracking-tighter uppercase italic mb-4">
            EventHub <span className="text-transparent bg-clip-text bg-gradient-to-r from-primary to-accent">Register</span>
          </h2>
          <p className="text-[10px] font-black text-slate-500 uppercase tracking-[0.4em]">Join our community</p>
        </div>

        <div className="bg-white/[0.03] backdrop-blur-3xl border border-white/10 rounded-[4rem] p-10 md:p-16 shadow-3xl relative overflow-hidden group">
          {/* Subtle reflection effect */}
          <div className="absolute inset-0 bg-gradient-to-br from-white/5 to-transparent pointer-events-none" />

          <form className="space-y-10 relative z-10" onSubmit={handleSubmit}>
            {error && (
              <div className="bg-rose-500/10 border border-rose-500/20 rounded-2xl p-6 flex items-center space-x-4 text-rose-200 animate-shake">
                <AlertCircle className="h-6 w-6 shrink-0 text-rose-500" />
                <span className="text-[10px] font-black uppercase tracking-widest">{error}</span>
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-10">
              {/* Username */}
              <div className="space-y-4">
                <label htmlFor="username" className="block text-[10px] font-black text-slate-500 uppercase tracking-[0.3em] ml-2 italic">
                  Username
                </label>
                <div className="relative group/input">
                  <User className="absolute left-6 top-1/2 transform -translate-y-1/2 h-5 w-5 text-slate-600 group-focus-within/input:text-primary transition-colors" />
                  <input
                    id="username"
                    name="username"
                    type="text"
                    required
                    value={formData.username}
                    onChange={handleChange}
                    className="w-full bg-white/5 border border-white/10 rounded-[1.5rem] py-5 pl-16 pr-6 text-white placeholder-slate-700 font-bold focus:outline-none focus:ring-4 focus:ring-primary/20 focus:border-primary/50 transition-all text-sm"
                    placeholder="username"
                  />
                </div>
              </div>

              {/* Email */}
              <div className="space-y-4">
                <label htmlFor="email" className="block text-[10px] font-black text-slate-500 uppercase tracking-[0.3em] ml-2 italic">
                  Email Address
                </label>
                <div className="relative group/input">
                  <Mail className="absolute left-6 top-1/2 transform -translate-y-1/2 h-5 w-5 text-slate-600 group-focus-within/input:text-primary transition-colors" />
                  <input
                    id="email"
                    name="email"
                    type="email"
                    required
                    value={formData.email}
                    onChange={handleChange}
                    className="w-full bg-white/5 border border-white/10 rounded-[1.5rem] py-5 pl-16 pr-6 text-white placeholder-slate-700 font-bold focus:outline-none focus:ring-4 focus:ring-primary/20 focus:border-primary/50 transition-all text-sm"
                    placeholder="your@email.com"
                  />
                </div>
              </div>

              {/* Password */}
              <div className="space-y-4">
                <label htmlFor="password" className="block text-[10px] font-black text-slate-500 uppercase tracking-[0.3em] ml-2 italic">
                  Password
                </label>
                <div className="relative group/input">
                  <Lock className="absolute left-6 top-1/2 transform -translate-y-1/2 h-5 w-5 text-slate-600 group-focus-within/input:text-primary transition-colors" />
                  <input
                    id="password"
                    name="password"
                    type={showPassword ? 'text' : 'password'}
                    required
                    value={formData.password}
                    onChange={handleChange}
                    className="w-full bg-white/5 border border-white/10 rounded-[1.5rem] py-5 pl-16 pr-14 text-white placeholder-slate-700 font-bold focus:outline-none focus:ring-4 focus:ring-primary/20 focus:border-primary/50 transition-all text-sm"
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

              {/* Confirm Key */}
              <div className="space-y-4">
                <label htmlFor="confirmPassword" className="block text-[10px] font-black text-slate-500 uppercase tracking-[0.3em] ml-2 italic">
                  Confirm Password
                </label>
                <div className="relative group/input">
                  <Lock className="absolute left-6 top-1/2 transform -translate-y-1/2 h-5 w-5 text-slate-600 group-focus-within/input:text-primary transition-colors" />
                  <input
                    id="confirmPassword"
                    name="confirmPassword"
                    type={showConfirmPassword ? 'text' : 'password'}
                    required
                    value={formData.confirmPassword}
                    onChange={handleChange}
                    className="w-full bg-white/5 border border-white/10 rounded-[1.5rem] py-5 pl-16 pr-14 text-white placeholder-slate-700 font-bold focus:outline-none focus:ring-4 focus:ring-primary/20 focus:border-primary/50 transition-all text-sm"
                    placeholder="••••••••"
                  />
                  <button
                    type="button"
                    className="absolute right-5 top-1/2 transform -translate-y-1/2 text-slate-600 hover:text-white transition-colors p-2"
                    onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                  >
                    {showConfirmPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
                  </button>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-12 items-end pt-4">
              <div className="space-y-4">
                <label htmlFor="role" className="block text-[10px] font-black text-slate-500 uppercase tracking-[0.3em] ml-2 italic">
                  Account Type
                </label>
                <div className="relative">
                  <select
                    id="role"
                    name="role"
                    value={formData.role}
                    onChange={handleChange}
                    className="w-full bg-white/5 border border-white/10 rounded-[1.5rem] py-5 px-8 text-white font-black uppercase tracking-widest text-[10px] focus:outline-none focus:ring-4 focus:ring-primary/20 appearance-none cursor-pointer"
                  >
                    <option value="user" className="bg-slate-900 text-white">Standard User</option>
                    <option value="admin" className="bg-slate-900 text-white">Admin</option>
                  </select>
                  <div className="absolute right-6 top-1/2 -translate-y-1/2 pointer-events-none text-slate-500">
                    <AlertCircle className="h-4 w-4" />
                  </div>
                </div>
              </div>

              <label className="flex items-start cursor-pointer group/check pb-4">
                <input type="checkbox" required className="hidden peer" />
                <div className="mt-1 w-6 h-6 bg-white/5 border border-white/10 rounded-lg peer-checked:bg-primary peer-checked:border-primary transition-all flex items-center justify-center shrink-0">
                  <div className="w-2.5 h-2.5 bg-white rounded-full opacity-0 peer-checked:opacity-100 transition-opacity" />
                </div>
                <span className="ml-4 text-[10px] font-black text-slate-500 uppercase tracking-widest group-hover/check:text-slate-300 transition-colors leading-relaxed">
                  I agree to the <span className="text-white">Terms of Service</span> & <span className="text-white">Privacy Policy</span>
                </span>
              </label>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="group/btn relative w-full bg-white/5 text-white border border-white/10 font-black py-7 rounded-[2rem] shadow-3xl hover:bg-primary hover:border-primary active:scale-[0.98] transition-all duration-500 disabled:opacity-50 flex items-center justify-center overflow-hidden uppercase tracking-[0.5em] text-sm"
            >
              <span className="relative z-10 flex items-center">
                {loading ? (
                  <div className="w-6 h-6 border-4 border-white/20 border-t-white rounded-full animate-spin" />
                ) : (
                  'Create Account'
                )}
              </span>
              <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/10 to-transparent -translate-x-full group-hover/btn:translate-x-full transition-transform duration-1000" />
            </button>
          </form>

          <div className="mt-16 pt-12 border-t border-white/5 text-center">
            <p className="text-slate-500 text-[10px] font-black uppercase tracking-[0.2em]">
              Already have an account?{' '}
              <Link to="/login" className="text-white hover:text-primary transition-all ml-2 underline decoration-primary/30 underline-offset-4">
                Login
              </Link>
            </p>
          </div>
        </div>

        {/* System Meta */}
        <div className="mt-16 flex items-center justify-center space-x-5">
          <div className="w-2 h-2 bg-emerald-500 rounded-full animate-pulse shadow-[0_0_15px_rgba(16,185,129,0.5)]" />
          <p className="text-[10px] font-black text-slate-700 uppercase tracking-[0.6em] italic">
            Secure Registration v4.0.9
          </p>
        </div>
      </div>
    </div>
  );
};

export default Register;
