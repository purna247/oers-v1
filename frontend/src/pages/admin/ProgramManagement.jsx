import { useState, useEffect } from 'react';
import { PlusCircle, CheckCircle2, Loader2 } from 'lucide-react';
import clsx from 'clsx';
import { getPrograms, createProgram } from '../../services/api';
import DataTable from '../../components/DataTable';
import ErrorMessage from '../../components/ErrorMessage';

export default function ProgramManagement() {
  const [programs, setPrograms] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const [formData, setFormData] = useState({
    program_code: '',
    degree_type: 'B.Tech',
    branch_name: ''
  });
  const [formLoading, setFormLoading] = useState(false);
  const [formError, setFormError] = useState('');

  useEffect(() => {
    fetchPrograms();
  }, []);

  const fetchPrograms = async () => {
    try {
      setLoading(true);
      const res = await getPrograms();
      setPrograms(res.data.programs || []);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load programs');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormError('');
    setFormLoading(true);

    try {
      await createProgram(formData);
      setSuccess('Program created successfully');
      setFormData({ program_code: '', degree_type: 'B.Tech', branch_name: '' });
      fetchPrograms();
    } catch (err) {
      setFormError(err.response?.data?.message || 'Failed to create program');
    } finally {
      setFormLoading(false);
    }
  };

  const columns = [
    { key: 'program_code', header: 'Program Code' },
    { key: 'degree_type', header: 'Degree Type' },
    { key: 'branch_name', header: 'Branch Name' },
  ];

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div>
        <h2 className="text-3xl font-bold text-slate-800 tracking-tight">Program Management</h2>
        <p className="text-slate-500 font-medium mt-1">Manage academic programs and branches</p>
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

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <div className="bg-white border border-slate-200/60 shadow-sm rounded-3xl p-8">
          <h3 className="text-xl font-bold text-slate-800 mb-6 flex items-center gap-2">
            <PlusCircle className="w-6 h-6 text-primary-500" />
            Create New Program
          </h3>

          <form onSubmit={handleSubmit} className="space-y-6">
            {formError && <ErrorMessage error={formError} />}

            <div className="space-y-1.5 focus-within:text-primary-600 transition-colors">
              <label className="text-xs font-bold uppercase text-slate-500 ml-1">Program Code</label>
              <input
                type="text"
                value={formData.program_code}
                onChange={(e) => setFormData(prev => ({ ...prev, program_code: e.target.value.toUpperCase() }))}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl py-3 px-4 focus:ring-2 focus:ring-primary-500/30 transition-all font-medium text-slate-800"
                placeholder="e.g. CSE, ECE"
                required
              />
            </div>

            <div className="space-y-1.5 focus-within:text-primary-600 transition-colors">
              <label className="text-xs font-bold uppercase text-slate-500 ml-1">Degree Type</label>
              <select
                value={formData.degree_type}
                onChange={(e) => setFormData(prev => ({ ...prev, degree_type: e.target.value }))}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl py-3 px-4 focus:ring-2 focus:ring-primary-500/30 transition-all font-bold text-slate-800"
                required
              >
                <option value="B.Tech">B.Tech</option>
                <option value="B.Arch">B.Arch</option>
                <option value="B.Plan">B.Plan</option>
                <option value="Int. M.Sc">Int. M.Sc</option>
              </select>
            </div>

            <div className="space-y-1.5 focus-within:text-primary-600 transition-colors">
              <label className="text-xs font-bold uppercase text-slate-500 ml-1">Branch Name</label>
              <input
                type="text"
                value={formData.branch_name}
                onChange={(e) => setFormData(prev => ({ ...prev, branch_name: e.target.value }))}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl py-3 px-4 focus:ring-2 focus:ring-primary-500/30 transition-all font-medium text-slate-800"
                placeholder="e.g. Computer Science Engineering"
                required
              />
            </div>

            <button
              type="submit"
              disabled={formLoading}
              className={clsx(
                "w-full flex items-center justify-center gap-2 bg-slate-900 text-white rounded-xl py-4 font-bold transition-all",
                "hover:bg-slate-800 active:scale-[0.99]",
                formLoading && "opacity-70 cursor-wait"
              )}
            >
              {formLoading ? <Loader2 className="w-5 h-5 animate-spin" /> : <PlusCircle className="w-5 h-5" />}
              Create Program
            </button>
          </form>
        </div>

        <div className="bg-white border border-slate-200/60 shadow-sm rounded-3xl p-8">
          <h3 className="text-xl font-bold text-slate-800 mb-6">Existing Programs</h3>
          <DataTable
            columns={columns}
            data={programs}
            loading={loading}
            emptyMessage="No programs found"
          />
        </div>
      </div>
    </div>
  );
}
