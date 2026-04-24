import { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { login as loginRequest } from '../services/api';
import { Lock, Mail, ChevronRight, AlertCircle, Loader2 } from 'lucide-react';
import clsx from 'clsx';

export default function Login() {
  const { login } = useAuth();
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    
    try {
      const res = await loginRequest({ identifier, password });
      login(res.data);
    } catch (err) {
      if (err.response?.status === 401) {
        setError('Invalid credentials or account is inactive.');
      } else if (err.response?.status === 429) {
        setError('Too many login attempts. Please try again later.');
      } else {
        setError(err.response?.data?.message || 'A network error occurred. Please try again.');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="relative min-h-screen bg-slate-50 flex items-center justify-center p-4 selection:bg-primary-500 selection:text-white">
      {/* Background Decorators */}
      <div className="absolute top-0 left-0 w-full h-full overflow-hidden z-0">
        <div className="absolute -top-1/4 -right-1/4 w-[1000px] h-[1000px] rounded-full bg-gradient-to-bl from-primary-400/20 to-blue-200/5 blur-[120px]" />
        <div className="absolute top-1/4 -left-1/4 w-[800px] h-[800px] rounded-full bg-gradient-to-tr from-indigo-400/10 to-transparent blur-[100px]" />
      </div>

      {/* Login Card */}
      <div className="relative z-10 w-full max-w-md bg-white/80 backdrop-blur-xl border border-slate-200/50 rounded-3xl shadow-xl shadow-slate-200/50 overflow-hidden">
        
        {/* Banner Segment */}
        <div className="bg-gradient-to-br from-primary-600 to-indigo-700 p-8 text-center text-white relative">
          <div className="absolute top-0 left-0 w-full h-full bg-[url('https://www.transparenttextures.com/patterns/carbon-fibre.png')] opacity-20 mix-blend-overlay"></div>
          <div className="relative z-10">
            <h1 className="text-3xl font-black tracking-tight mb-2">OERS Portal</h1>
            <p className="text-primary-100 font-medium text-sm">Online Examination Registration System</p>
          </div>
        </div>

        <div className="p-8">
          <form onSubmit={handleSubmit} className="space-y-6">
            
            {error && (
              <div className="flex items-start gap-3 p-4 rounded-2xl bg-red-50 text-red-700 text-sm font-medium border border-red-100 animate-in fade-in zoom-in-95 duration-300">
                <AlertCircle className="w-5 h-5 shrink-0 text-red-500" />
                <p className="leading-snug">{error}</p>
              </div>
            )}

            <div className="space-y-1.5 focus-within:text-primary-600 transition-colors">
              <label 
                htmlFor="identifier" 
                className="text-xs font-bold tracking-wide uppercase text-slate-500 ml-1"
              >
                Registration No / Email
              </label>
              <div className="relative group">
                <div className="absolute inset-y-0 left-4 flex items-center pointer-events-none text-slate-400 group-focus-within:text-primary-500 transition-colors">
                  <Mail className="w-5 h-5" />
                </div>
                <input
                  id="identifier"
                  type="text"
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 text-slate-900 rounded-2xl py-3.5 pl-12 pr-4 focus:outline-none focus:ring-2 focus:ring-primary-500/30 focus:border-primary-500 transition-all font-medium placeholder:text-slate-400 placeholder:font-normal"
                  placeholder="e.g. 1230001 or admin@college.edu"
                  required
                />
              </div>
            </div>

            <div className="space-y-1.5 focus-within:text-primary-600 transition-colors">
              <label 
                htmlFor="password" 
                className="text-xs font-bold tracking-wide uppercase text-slate-500 ml-1"
              >
                Password
              </label>
              <div className="relative group">
                <div className="absolute inset-y-0 left-4 flex items-center pointer-events-none text-slate-400 group-focus-within:text-primary-500 transition-colors">
                  <Lock className="w-5 h-5" />
                </div>
                <input
                  id="password"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 text-slate-900 rounded-2xl py-3.5 pl-12 pr-4 focus:outline-none focus:ring-2 focus:ring-primary-500/30 focus:border-primary-500 transition-all font-medium placeholder:text-slate-400 placeholder:font-normal"
                  placeholder="••••••••"
                  required
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className={clsx(
                "w-full mt-2 relative flex items-center justify-center gap-2 bg-slate-900 text-white rounded-2xl py-4 font-bold overflow-hidden transition-all duration-300",
                "hover:bg-slate-800 focus:outline-none focus:ring-4 focus:ring-slate-900/20 active:scale-[0.98]",
                loading && "opacity-80 cursor-not-allowed"
              )}
            >
              {loading ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin" />
                  <span>Authenticating...</span>
                </>
              ) : (
                <>
                  <span>Sign In Securely</span>
                  <ChevronRight className="w-5 h-5 opacity-70" />
                </>
              )}
            </button>
            
          </form>
        </div>
      </div>
      
      {/* Disclaimer */}
      <div className="absolute bottom-6 left-0 right-0 text-center z-10 flex flex-col items-center gap-2">
        <div className="px-4 py-2 rounded-full bg-white/60 backdrop-blur border border-slate-200/50 shadow-sm text-xs font-medium text-slate-500">
          Secure Access Portal
        </div>
      </div>
    </div>
  );
}
