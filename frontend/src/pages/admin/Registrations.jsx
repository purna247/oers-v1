import { useState, useEffect } from 'react';
import { CheckCircle2, UserPlus, Loader2 } from 'lucide-react';
import clsx from 'clsx';
import { getEvents, getRegistrations, confirmPayment, manualRegister } from '../../services/api';
import DataTable from '../../components/DataTable';
import ErrorMessage from '../../components/ErrorMessage';
import StatusBadge from '../../components/StatusBadge';

export default function Registrations() {
  const [events, setEvents] = useState([]);
  const [selectedEvent, setSelectedEvent] = useState('');
  const [registrations, setRegistrations] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const [showGraceModal, setShowGraceModal] = useState(false);
  const [graceData, setGraceData] = useState({ student_id: '', reason: '' });
  const [graceLoading, setGraceLoading] = useState(false);

  useEffect(() => {
    fetchEvents();
  }, []);

  useEffect(() => {
    if (selectedEvent) {
      fetchRegistrations();
    }
  }, [selectedEvent]);

  const fetchEvents = async () => {
    try {
      const res = await getEvents();
      setEvents(res.data.events || []);
    } catch (err) {
      setError('Failed to load events');
    }
  };

  const fetchRegistrations = async () => {
    try {
      setLoading(true);
      const res = await getRegistrations(selectedEvent);
      setRegistrations(res.data.registrations || []);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load registrations');
    } finally {
      setLoading(false);
    }
  };

  const handleConfirmPayment = async (id) => {
    try {
      await confirmPayment(id);
      setSuccess('Payment confirmed successfully');
      fetchRegistrations();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to confirm payment');
    }
  };

  const handleGraceRegister = async (e) => {
    e.preventDefault();
    setGraceLoading(true);

    try {
      await manualRegister({ ...graceData, event_id: selectedEvent });
      setSuccess('Grace registration created successfully');
      setShowGraceModal(false);
      setGraceData({ student_id: '', reason: '' });
      fetchRegistrations();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to create grace registration');
    } finally {
      setGraceLoading(false);
    }
  };

  const columns = [
    { key: 'student_name', header: 'Student Name' },
    { key: 'reg_no', header: 'Reg No' },
    { key: 'program_code', header: 'Program' },
    { key: 'semester', header: 'Semester' },
    {
      key: 'payment_status',
      header: 'Payment Status',
      render: (value) => <StatusBadge status={value?.toLowerCase()}>{value}</StatusBadge>
    },
    { key: 'is_grace', header: 'Grace', render: (value) => value ? 'Yes' : 'No' },
    { key: 'registration_date', header: 'Registered At', render: (value) => new Date(value).toLocaleDateString() },
    {
      key: 'actions',
      header: 'Actions',
      render: (value, row) => (
        <div className="flex gap-2">
          {row.payment_status === 'INITIATED' && (
            <button
              onClick={() => handleConfirmPayment(row.registration_id)}
              className="text-green-600 hover:text-green-800 text-sm font-medium"
            >
              Confirm Payment
            </button>
          )}
        </div>
      )
    }
  ];

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-3xl font-bold text-slate-800 tracking-tight">Registrations</h2>
          <p className="text-slate-500 font-medium mt-1">Manage student registrations and payments</p>
        </div>
        <button
          onClick={() => setShowGraceModal(true)}
          disabled={!selectedEvent}
          className="flex items-center gap-2 bg-slate-900 text-white px-6 py-3 rounded-xl font-bold hover:bg-slate-800 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
        >
          <UserPlus className="w-5 h-5" />
          Grace Register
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

      <div className="bg-white border border-slate-200/60 shadow-sm rounded-3xl p-8">
        <div className="mb-6">
          <label className="text-xs font-bold uppercase text-slate-500 ml-1">Select Event</label>
          <select
            value={selectedEvent}
            onChange={(e) => setSelectedEvent(e.target.value)}
            className="w-full bg-slate-50 border border-slate-200 rounded-xl py-3 px-4 focus:ring-2 focus:ring-primary-500/30 transition-all font-medium text-slate-800 mt-2"
          >
            <option value="">Select an event...</option>
            {events.map(event => (
              <option key={event.event_id} value={event.event_id}>
                {event.program_code} - Sem {event.semester} ({event.event_type}) - {event.academic_year}
              </option>
            ))}
          </select>
        </div>

        {selectedEvent && (
          <DataTable
            columns={columns}
            data={registrations}
            loading={loading}
            emptyMessage="No registrations found for this event"
          />
        )}
      </div>

      {/* Grace Register Modal */}
      {showGraceModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-xl max-w-md w-full">
            <div className="p-6 border-b border-slate-100">
              <h3 className="text-xl font-bold text-slate-800">Grace Registration</h3>
            </div>
            <form onSubmit={handleGraceRegister} className="p-6 space-y-6">
              <div className="space-y-1.5">
                <label className="text-xs font-bold uppercase text-slate-500 ml-1">Student ID</label>
                <input
                  type="text"
                  value={graceData.student_id}
                  onChange={(e) => setGraceData(prev => ({ ...prev, student_id: e.target.value }))}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl py-3 px-4 focus:ring-2 focus:ring-primary-500/30 transition-all font-medium"
                  placeholder="Enter numeric student ID"
                  required
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold uppercase text-slate-500 ml-1">Reason</label>
                <textarea
                  value={graceData.reason}
                  onChange={(e) => setGraceData(prev => ({ ...prev, reason: e.target.value }))}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl py-3 px-4 focus:ring-2 focus:ring-primary-500/30 transition-all font-medium"
                  rows="3"
                  placeholder="Reason for grace registration"
                  required
                />
              </div>

              <div className="flex gap-3 justify-end">
                <button
                  type="button"
                  onClick={() => setShowGraceModal(false)}
                  className="px-6 py-3 text-slate-600 font-medium rounded-xl hover:bg-slate-100 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={graceLoading}
                  className={clsx(
                    "px-6 py-3 bg-slate-900 text-white rounded-xl font-bold transition-all",
                    "hover:bg-slate-800 active:scale-[0.99]",
                    graceLoading && "opacity-70 cursor-wait"
                  )}
                >
                  {graceLoading ? <Loader2 className="w-5 h-5 animate-spin inline mr-2" /> : null}
                  Create Grace Registration
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
