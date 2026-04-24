import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { getAdvisorStudents, getAdvisorEvents } from '../../services/api';
import DataTable from '../../components/DataTable';
import ErrorMessage from '../../components/ErrorMessage';
import StatusBadge from '../../components/StatusBadge';

export default function StudentList() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [students, setStudents] = useState([]);
  const [events, setEvents] = useState([]);
  const [selectedEvent, setSelectedEvent] = useState(searchParams.get('event_id') || '');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    fetchStudents();
    fetchEvents();
  }, []);

  useEffect(() => {
    fetchStudents();
  }, [selectedEvent]);

  const fetchStudents = async () => {
    try {
      setLoading(true);
      const res = await getAdvisorStudents(selectedEvent || undefined);
      setStudents(res.data.students || []);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load students');
    } finally {
      setLoading(false);
    }
  };

  const fetchEvents = async () => {
    try {
      const res = await getAdvisorEvents();
      setEvents(res.data.events || []);
    } catch {
      setEvents([]);
    }
  };

  const columns = [
    { key: 'reg_no', header: 'Reg No' },
    { key: 'name', header: 'Name' },
    { key: 'semester', header: 'Semester' },
    ...(selectedEvent ? [
      { key: 'attendance_percentage', header: 'Attendance %', render: (value) => value ? `${value}%` : 'N/A' },
      { key: 'eligibility', header: 'Eligibility', render: (value) => <StatusBadge status={value === 'ELIGIBLE' ? 'eligible' : value === 'NOT_ELIGIBLE' ? 'not_eligible' : 'pending'}>{value || 'Pending'}</StatusBadge> }
    ] : [])
  ];

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-3xl font-bold text-slate-800 tracking-tight">Students</h2>
          <p className="text-slate-500 font-medium mt-1">Manage your advisees</p>
        </div>
      </div>

      {error && <ErrorMessage error={error} />}

      <div className="bg-white border border-slate-200/60 shadow-sm rounded-3xl p-8">
        <div className="mb-6">
          <label className="text-xs font-bold uppercase text-slate-500 ml-1">Filter by Event (Optional)</label>
          <select
            value={selectedEvent}
            onChange={(e) => {
              const nextValue = e.target.value;
              setSelectedEvent(nextValue);
              setSearchParams(nextValue ? { event_id: nextValue } : {});
            }}
            className="w-full bg-slate-50 border border-slate-200 rounded-xl py-3 px-4 focus:ring-2 focus:ring-primary-500/30 transition-all font-medium text-slate-800 mt-2"
          >
            <option value="">All Students</option>
            {events.map(event => (
              <option key={event.event_id} value={event.event_id}>
                {event.program_code} - Sem {event.semester} ({event.event_type}) - {event.academic_year}
              </option>
            ))}
          </select>
        </div>

        <DataTable
          columns={columns}
          data={students}
          loading={loading}
          emptyMessage="No students found"
        />
      </div>
    </div>
  );
}
