import { useState } from 'react';
import { UserPlus, CheckCircle2, Loader2 } from 'lucide-react';
import clsx from 'clsx';
import { createAdmin } from '../../services/api';
import ErrorMessage from '../../components/ErrorMessage';

export default function CreateAdmin() {
  const [formData, setFormData] = useState({ name: '', email: '' });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const res = await createAdmin(formData);
      setSuccess(`Admin created successfully. Default password: ${res.data.defaultPassword || 'Check email'}`);
      setFormData({ name: '', email: '' });
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to create admin');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500 max-w-md">
      <div>
        <h2 className="text-3xl font-bold text-slate-800 tracking-tight">Create Admin</h2>
        <p className="text-slate-500 font-medium mt-1">Add a new administrator account</p>
      </div>

      {error && <ErrorMessage error={error} />}
      {success && (
        <div className="flex items-start gap-4 p-5 rounded-2xl bg-emerald-50 border border-emerald-200 shadow-sm animate-in zoom-in-95">
          <CheckCircle2 className="w-6 h-6 text-emerald-500 shrink-0 mt-0.5" />
          <div>
            <h4 className="font-bold text-emerald-800">Success</h4>
            <p className="text-sm text-emerald-600 mt-1 font-medium">{success}</p>
          </div>
        </div>
      )}

      <div className="bg-white border border-slate-200/60 shadow-sm rounded-3xl p-8">
        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="space-y-1.5 focus-within:text-primary-600 transition-colors">
            <label className="text-xs font-bold uppercase text-slate-500 ml-1">Name</label>
            <input
              type="text"
              value={formData.name}
              onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))}
              className="w-full bg-slate-50 border border-slate-200 rounded-xl py-3 px-4 focus:ring-2 focus:ring-primary-500/30 transition-all font-medium text-slate-800"
              placeholder="Full name"
              required
            />
          </div>

          <div className="space-y-1.5 focus-within:text-primary-600 transition-colors">
            <label className="text-xs font-bold uppercase text-slate-500 ml-1">Email</label>
            <input
              type="email"
              value={formData.email}
              onChange={(e) => setFormData(prev => ({ ...prev, email: e.target.value }))}
              className="w-full bg-slate-50 border border-slate-200 rounded-xl py-3 px-4 focus:ring-2 focus:ring-primary-500/30 transition-all font-medium text-slate-800"
              placeholder="admin@college.edu"
              required
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className={clsx(
              "w-full flex items-center justify-center gap-2 bg-slate-900 text-white rounded-xl py-4 font-bold transition-all",
              "hover:bg-slate-800 active:scale-[0.99]",
              loading && "opacity-70 cursor-wait"
            )}
          >
            {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : <UserPlus className="w-5 h-5" />}
            Create Admin
          </button>
        </form>
      </div>
    </div>
  );
}
