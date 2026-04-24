import { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';
import { Lock, AlertCircle, Loader2, CheckCircle2 } from 'lucide-react';
import clsx from 'clsx';

export default function ChangePassword() {
  const { user, completePasswordReset, logout } = useAuth();
  
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (newPassword !== confirmPassword) {
      return setError('New passwords do not match.');
    }
    if (newPassword.length < 8) {
      return setError('New password must be at least 8 characters.');
    }

    setLoading(true);
    
    try {
      await api.post('/auth/change-password', {
        current_password: currentPassword,
        new_password: newPassword
      });
      // Route off
      completePasswordReset();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to update password. Ensure your current password is correct.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center p-4">
      <div className="w-full max-w-md bg-white rounded-3xl shadow-xl shadow-slate-200/50 border border-slate-200 overflow-hidden">
        
        <div className="p-8 pb-6 border-b border-slate-100 bg-slate-50/50">
          <div className="w-12 h-12 bg-primary-100 text-primary-600 rounded-2xl flex items-center justify-center mb-4">
            <Lock className="w-6 h-6" />
          </div>
          <h2 className="text-2xl font-bold text-slate-900 mb-1">Update Security</h2>
          <p className="text-sm text-slate-500 font-medium leading-relaxed">
            Welcome back, {user?.name || 'User'}. As this might be your first login, you are required to establish a secure password to access your dashboard.
          </p>
        </div>

        <div className="p-8">
          <form onSubmit={handleSubmit} className="space-y-5">
            {error && (
              <div className="flex items-start gap-3 p-3.5 rounded-xl bg-red-50 text-red-700 text-sm font-medium border border-red-100">
                <AlertCircle className="w-5 h-5 shrink-0 text-red-500" />
                <p className="leading-snug">{error}</p>
              </div>
            )}

            <div className="space-y-1">
              <label className="text-xs font-bold uppercase text-slate-500 ml-1">Current Default Password</label>
              <input
                type="password"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 text-slate-900 rounded-xl py-3 px-4 focus:ring-2 focus:ring-primary-500/30 focus:border-primary-500 transition-all font-medium"
                required
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs font-bold uppercase text-slate-500 ml-1">New Secure Password</label>
              <input
                type="password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 text-slate-900 rounded-xl py-3 px-4 focus:ring-2 focus:ring-primary-500/30 focus:border-primary-500 transition-all font-medium"
                required
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs font-bold uppercase text-slate-500 ml-1">Confirm New Password</label>
              <input
                type="password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 text-slate-900 rounded-xl py-3 px-4 focus:ring-2 focus:ring-primary-500/30 focus:border-primary-500 transition-all font-medium"
                required
              />
            </div>

            <div className="pt-2">
              <button
                type="submit"
                disabled={loading}
                className={clsx(
                  "w-full flex items-center justify-center gap-2 bg-primary-600 text-white rounded-xl py-3.5 font-bold transition-all",
                  "hover:bg-primary-700 active:scale-[0.98]",
                  loading && "opacity-70 cursor-wait"
                )}
              >
                {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : <CheckCircle2 className="w-5 h-5" />}
                Change Password & Continue
              </button>
              
              <button
                type="button"
                onClick={logout}
                className="w-full mt-3 text-sm font-semibold text-slate-500 hover:text-slate-800 transition-colors py-2"
              >
                Sign Out / Switch Account
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
