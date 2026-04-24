import { useEffect, useState } from 'react';
import { format } from 'date-fns';
import { CheckCircle2, Loader2, PlusCircle, Trash2 } from 'lucide-react';
import clsx from 'clsx';
import { createBulkEvents, deleteEvent, getEvents, getPrograms } from '../../services/api';
import ConfirmDialog from '../../components/ConfirmDialog';
import DataTable from '../../components/DataTable';
import ErrorMessage from '../../components/ErrorMessage';
import StatusBadge from '../../components/StatusBadge';

const semesterOptions = [1, 2, 3, 4, 5, 6, 7, 8];

const initialFormData = {
  programs: [],
  semesters: [],
  event_type: 'REGULAR',
  academic_year: '2026-2027',
  registration_start: format(new Date(), 'yyyy-MM-dd'),
  registration_end: '',
  late_fee_end: '',
  exam_start: '',
  exam_end: '',
  base_fee: 1000,
  late_fee: 500,
};

export default function EventManagement() {
  const [events, setEvents] = useState([]);
  const [programs, setPrograms] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const [showModal, setShowModal] = useState(false);
  const [formData, setFormData] = useState(initialFormData);
  const [formLoading, setFormLoading] = useState(false);
  const [formError, setFormError] = useState('');

  const [deleteConfirm, setDeleteConfirm] = useState(null);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      setLoading(true);
      const [eventsRes, programsRes] = await Promise.all([getEvents(), getPrograms()]);
      setEvents(eventsRes.data.events || []);
      setPrograms(programsRes.data.programs || []);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load event setup data');
    } finally {
      setLoading(false);
    }
  };

  const toggleSelection = (key, value) => {
    setFormData((prev) => ({
      ...prev,
      [key]: prev[key].includes(value)
        ? prev[key].filter((item) => item !== value)
        : [...prev[key], value],
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormError('');
    setSuccess('');
    setFormLoading(true);

    try {
      if (formData.programs.length === 0 || formData.semesters.length === 0) {
        throw new Error('Select at least one program and one semester');
      }

      const res = await createBulkEvents(formData);
      const createdCount = res.data.created || 0;
      const skippedCount = res.data.skipped || 0;
      setSuccess(
        skippedCount > 0
          ? `Created ${createdCount} event(s). Skipped ${skippedCount} duplicate or invalid combination(s).`
          : `Successfully created ${createdCount} examination event(s).`
      );
      setShowModal(false);
      setFormData(initialFormData);
      fetchData();
    } catch (err) {
      setFormError(err.response?.data?.message || err.message || 'Failed to create events');
    } finally {
      setFormLoading(false);
    }
  };

  const handleDelete = async (id) => {
    try {
      await deleteEvent(id);
      setSuccess('Event deleted successfully');
      fetchData();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to delete event');
    } finally {
      setDeleteConfirm(null);
    }
  };

  const columns = [
    { key: 'program_code', header: 'Program' },
    { key: 'semester', header: 'Semester' },
    { key: 'event_type', header: 'Type' },
    { key: 'academic_year', header: 'Academic Year' },
    {
      key: 'dates',
      header: 'Dates',
      render: (_value, row) => `${format(new Date(row.registration_start), 'dd/MM')} - ${format(new Date(row.exam_end), 'dd/MM')}`,
    },
    {
      key: 'status',
      header: 'Status',
      render: (_value, row) => (
        <StatusBadge status={row.is_cancelled ? 'cancelled' : 'open'}>
          {row.is_cancelled ? 'Cancelled' : 'Active'}
        </StatusBadge>
      ),
    },
    {
      key: 'actions',
      header: 'Actions',
      render: (_value, row) => (
        <button
          onClick={() => setDeleteConfirm(row)}
          className="text-red-600 hover:text-red-800 p-1"
        >
          <Trash2 className="w-4 h-4" />
        </button>
      ),
    },
  ];

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-3xl font-bold text-slate-800 tracking-tight">Event Management</h2>
          <p className="text-slate-500 font-medium mt-1">Create and manage examination events</p>
        </div>
        <button
          onClick={() => setShowModal(true)}
          className="flex items-center gap-2 bg-slate-900 text-white px-6 py-3 rounded-xl font-bold hover:bg-slate-800 transition-colors"
        >
          <PlusCircle className="w-5 h-5" />
          Create Events
        </button>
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

      <DataTable columns={columns} data={events} loading={loading} emptyMessage="No events found" />

      {showModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-xl max-w-3xl w-full max-h-[90vh] overflow-y-auto">
            <div className="p-6 border-b border-slate-100">
              <h3 className="text-xl font-bold text-slate-800">Create Bulk Events</h3>
            </div>
            <form onSubmit={handleSubmit} className="p-6 space-y-6">
              {formError && <ErrorMessage error={formError} />}

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-3">
                  <label className="text-xs font-bold uppercase text-slate-500 ml-1">Programs</label>
                  <div className="grid grid-cols-1 gap-2 max-h-56 overflow-y-auto border border-slate-200 rounded-xl p-3 bg-slate-50">
                    {programs.map((program) => (
                      <label key={program.program_code} className="flex items-center gap-3 text-sm font-medium text-slate-700">
                        <input
                          type="checkbox"
                          checked={formData.programs.includes(program.program_code)}
                          onChange={() => toggleSelection('programs', program.program_code)}
                        />
                        <span>{program.program_code} - {program.branch_name}</span>
                      </label>
                    ))}
                  </div>
                </div>

                <div className="space-y-3">
                  <label className="text-xs font-bold uppercase text-slate-500 ml-1">Semesters</label>
                  <div className="grid grid-cols-2 gap-2 border border-slate-200 rounded-xl p-3 bg-slate-50">
                    {semesterOptions.map((semester) => (
                      <label key={semester} className="flex items-center gap-3 text-sm font-medium text-slate-700">
                        <input
                          type="checkbox"
                          checked={formData.semesters.includes(semester)}
                          onChange={() => toggleSelection('semesters', semester)}
                        />
                        <span>Semester {semester}</span>
                      </label>
                    ))}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-bold uppercase text-slate-500 ml-1">Event Type</label>
                  <select
                    value={formData.event_type}
                    onChange={(e) => setFormData((prev) => ({ ...prev, event_type: e.target.value }))}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl py-3 px-4 focus:ring-2 focus:ring-primary-500/30 transition-all font-bold"
                  >
                    <option value="REGULAR">Regular</option>
                    <option value="ARREAR">Arrear</option>
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-bold uppercase text-slate-500 ml-1">Academic Year</label>
                  <input
                    type="text"
                    value={formData.academic_year}
                    onChange={(e) => setFormData((prev) => ({ ...prev, academic_year: e.target.value }))}
                    placeholder="e.g. 2026-2027"
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl py-3 px-4 focus:ring-2 focus:ring-primary-500/30 transition-all font-medium"
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-1.5">
                  <label className="text-xs font-bold uppercase text-slate-500 ml-1">Registration Start</label>
                  <input type="date" value={formData.registration_start} onChange={(e) => setFormData((prev) => ({ ...prev, registration_start: e.target.value }))} required className="w-full bg-slate-50 border border-slate-200 rounded-xl py-3 px-4 text-slate-800 font-medium" />
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-bold uppercase text-slate-500 ml-1">Registration End</label>
                  <input type="date" value={formData.registration_end} onChange={(e) => setFormData((prev) => ({ ...prev, registration_end: e.target.value }))} required className="w-full bg-slate-50 border border-slate-200 rounded-xl py-3 px-4 text-slate-800 font-medium" />
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-bold uppercase text-slate-500 ml-1">Late Fee End</label>
                  <input type="date" value={formData.late_fee_end} onChange={(e) => setFormData((prev) => ({ ...prev, late_fee_end: e.target.value }))} required className="w-full bg-slate-50 border border-slate-200 rounded-xl py-3 px-4 text-slate-800 font-medium" />
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-bold uppercase text-slate-500 ml-1">Exam Start</label>
                  <input type="date" value={formData.exam_start} onChange={(e) => setFormData((prev) => ({ ...prev, exam_start: e.target.value }))} required className="w-full bg-slate-50 border border-slate-200 rounded-xl py-3 px-4 text-slate-800 font-medium" />
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-bold uppercase text-slate-500 ml-1">Exam End</label>
                  <input type="date" value={formData.exam_end} onChange={(e) => setFormData((prev) => ({ ...prev, exam_end: e.target.value }))} required className="w-full bg-slate-50 border border-slate-200 rounded-xl py-3 px-4 text-slate-800 font-medium" />
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-bold uppercase text-slate-500 ml-1">Base Fee (INR)</label>
                  <input type="number" value={formData.base_fee} onChange={(e) => setFormData((prev) => ({ ...prev, base_fee: Number(e.target.value) }))} min="0" required className="w-full bg-slate-50 border border-slate-200 rounded-xl py-3 px-4 font-bold text-slate-800" />
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-bold uppercase text-slate-500 ml-1">Late Fee (INR)</label>
                  <input type="number" value={formData.late_fee} onChange={(e) => setFormData((prev) => ({ ...prev, late_fee: Number(e.target.value) }))} min="0" required className="w-full bg-slate-50 border border-slate-200 rounded-xl py-3 px-4 font-bold text-slate-800" />
                </div>
              </div>

              <div className="flex gap-3 justify-end pt-4">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="px-6 py-3 text-slate-600 font-medium rounded-xl hover:bg-slate-100 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={formLoading}
                  className={clsx(
                    'px-6 py-3 bg-slate-900 text-white rounded-xl font-bold transition-all',
                    'hover:bg-slate-800 active:scale-[0.99]',
                    formLoading && 'opacity-70 cursor-wait'
                  )}
                >
                  {formLoading ? <Loader2 className="w-5 h-5 animate-spin inline mr-2" /> : null}
                  Create Events
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmDialog
        isOpen={!!deleteConfirm}
        title="Delete Event"
        message="This will hard-delete if no registrations exist, or soft-cancel if registrations exist. Are you sure?"
        confirmText="Delete"
        onConfirm={() => handleDelete(deleteConfirm?.event_id)}
        onCancel={() => setDeleteConfirm(null)}
        type="danger"
      />
    </div>
  );
}
