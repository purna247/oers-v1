import { useEffect, useState } from 'react';
import { Calendar } from 'lucide-react';
import { getStudentRegistrations, getStudentSchedule } from '../../services/api';
import DataTable from '../../components/DataTable';
import ErrorMessage from '../../components/ErrorMessage';
import LoadingSpinner from '../../components/LoadingSpinner';

export default function Schedule() {
  const [registrations, setRegistrations] = useState([]);
  const [selectedEvent, setSelectedEvent] = useState('');
  const [schedule, setSchedule] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    fetchRegistrations();
  }, []);

  useEffect(() => {
    if (selectedEvent) {
      fetchSchedule(selectedEvent);
    } else if (registrations.length === 1) {
      setSelectedEvent(String(registrations[0].event_id));
    }
  }, [selectedEvent, registrations]);

  const fetchRegistrations = async () => {
    try {
      setLoading(true);
      const res = await getStudentRegistrations();
      setRegistrations(res.data.registrations || []);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load registrations');
    } finally {
      setLoading(false);
    }
  };

  const fetchSchedule = async (eventId) => {
    try {
      setLoading(true);
      const res = await getStudentSchedule(eventId);
      setSchedule(res.data.schedule || []);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load schedule');
      setSchedule([]);
    } finally {
      setLoading(false);
    }
  };

  const columns = [
    { key: 'subject_name', header: 'Subject' },
    { key: 'subject_code', header: 'Code' },
    { key: 'exam_date', header: 'Date', render: (value) => new Date(value).toLocaleDateString() },
    { key: 'start_time', header: 'Start Time' },
    { key: 'end_time', header: 'End Time' },
    { key: 'session', header: 'Session' },
  ];

  if (loading && registrations.length === 0) {
    return (
      <div className="flex justify-center items-center min-h-[400px]">
        <LoadingSpinner size="lg" />
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div>
        <h2 className="text-3xl font-bold text-slate-800 tracking-tight">My Schedule</h2>
        <p className="text-slate-500 font-medium mt-1">View your examination schedule</p>
      </div>

      {error && <ErrorMessage error={error} />}

      {registrations.length > 1 && (
        <div className="bg-white border border-slate-200/60 shadow-sm rounded-3xl p-8">
          <div className="space-y-1.5">
            <label className="text-xs font-bold uppercase text-slate-500 ml-1">Select Event</label>
            <select
              value={selectedEvent}
              onChange={(e) => setSelectedEvent(e.target.value)}
              className="w-full bg-slate-50 border border-slate-200 rounded-xl py-3 px-4 focus:ring-2 focus:ring-primary-500/30 transition-all font-medium text-slate-800"
            >
              <option value="">Select an event...</option>
              {registrations.map((reg) => (
                <option key={reg.event_id} value={reg.event_id}>
                  {reg.program_code} - Sem {reg.semester} ({reg.event_type})
                </option>
              ))}
            </select>
          </div>
        </div>
      )}

      {selectedEvent && (
        <DataTable
          columns={columns}
          data={schedule}
          loading={loading}
          emptyMessage="Schedule has not been published yet"
        />
      )}

      {!selectedEvent && registrations.length === 0 && (
        <div className="text-center py-12">
          <Calendar className="w-12 h-12 text-slate-300 mx-auto mb-4" />
          <h3 className="text-lg font-bold text-slate-600 mb-2">No Registrations</h3>
          <p className="text-slate-500">You have no confirmed registrations yet.</p>
        </div>
      )}
    </div>
  );
}
