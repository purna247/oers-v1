import { useEffect, useState } from 'react';
import { Copy, Edit, PlusCircle, CheckCircle2, Loader2 } from 'lucide-react';
import clsx from 'clsx';
import {
  addScheduleEntry,
  cloneSchedule,
  getEvents,
  getSchedule,
  getSubjectsForEvent,
  updateScheduleEntry,
} from '../../services/api';
import DataTable from '../../components/DataTable';
import ErrorMessage from '../../components/ErrorMessage';

const emptyForm = {
  subject_id: '',
  exam_date: '',
  start_time: '',
  end_time: '',
  session: 'MORNING',
  is_honors: false,
};

export default function ScheduleManagement() {
  const [events, setEvents] = useState([]);
  const [selectedEvent, setSelectedEvent] = useState('');
  const [schedule, setSchedule] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const [showForm, setShowForm] = useState(false);
  const [editingEntry, setEditingEntry] = useState(null);
  const [formData, setFormData] = useState(emptyForm);
  const [formLoading, setFormLoading] = useState(false);

  const [showClone, setShowClone] = useState(false);
  const [cloneData, setCloneData] = useState({ source_event_id: '', target_event_id: '' });
  const [cloneLoading, setCloneLoading] = useState(false);

  useEffect(() => {
    fetchEvents();
  }, []);

  useEffect(() => {
    if (selectedEvent) {
      fetchScheduleAndSubjects(selectedEvent);
    } else {
      setSchedule([]);
      setSubjects([]);
    }
  }, [selectedEvent]);

  const fetchEvents = async () => {
    try {
      const res = await getEvents();
      setEvents(res.data.events || []);
    } catch {
      setError('Failed to load events');
    }
  };

  const fetchScheduleAndSubjects = async (eventId) => {
    try {
      setLoading(true);
      const [scheduleRes, subjectsRes] = await Promise.all([
        getSchedule(eventId),
        getSubjectsForEvent(eventId),
      ]);
      setSchedule(scheduleRes.data.schedule || []);
      setSubjects(subjectsRes.data.subjects || []);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load schedule');
    } finally {
      setLoading(false);
    }
  };

  const closeForm = () => {
    setShowForm(false);
    setEditingEntry(null);
    setFormData(emptyForm);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormLoading(true);
    setError('');

    try {
      if (editingEntry) {
        await updateScheduleEntry(editingEntry.schedule_id, formData);
        setSuccess('Schedule entry updated successfully');
      } else {
        await addScheduleEntry({ ...formData, event_id: selectedEvent });
        setSuccess('Schedule entry added successfully');
      }
      closeForm();
      fetchScheduleAndSubjects(selectedEvent);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to save schedule entry');
    } finally {
      setFormLoading(false);
    }
  };

  const handleEdit = (entry) => {
    setEditingEntry(entry);
    setFormData({
      subject_id: String(entry.subject_id),
      exam_date: entry.exam_date?.slice(0, 10) || '',
      start_time: entry.start_time?.slice(0, 5) || '',
      end_time: entry.end_time?.slice(0, 5) || '',
      session: entry.session || 'MORNING',
      is_honors: Boolean(entry.is_honors),
    });
    setShowForm(true);
  };

  const handleClone = async (e) => {
    e.preventDefault();
    setCloneLoading(true);
    setError('');

    try {
      await cloneSchedule(cloneData);
      setSuccess('Schedule cloned successfully');
      setShowClone(false);
      if (String(cloneData.target_event_id) === String(selectedEvent)) {
        fetchScheduleAndSubjects(selectedEvent);
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to clone schedule');
    } finally {
      setCloneLoading(false);
    }
  };

  const columns = [
    { key: 'subject_name', header: 'Subject' },
    { key: 'subject_code', header: 'Code' },
    { key: 'exam_date', header: 'Date', render: (value) => new Date(value).toLocaleDateString() },
    { key: 'start_time', header: 'Start Time' },
    { key: 'end_time', header: 'End Time' },
    { key: 'session', header: 'Session', render: (value) => value === 'MORNING' ? 'Morning' : 'Evening' },
    { key: 'is_honors', header: 'Honors', render: (value) => value ? 'Yes' : 'No' },
    {
      key: 'actions',
      header: 'Actions',
      render: (_value, row) => (
        <button onClick={() => handleEdit(row)} className="text-blue-600 hover:text-blue-800">
          <Edit className="w-4 h-4" />
        </button>
      ),
    },
  ];

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-3xl font-bold text-slate-800 tracking-tight">Schedule Management</h2>
          <p className="text-slate-500 font-medium mt-1">Manage examination schedules</p>
        </div>
        <div className="flex gap-3">
          <button
            onClick={() => setShowClone(true)}
            className="flex items-center gap-2 bg-slate-600 text-white px-4 py-2 rounded-xl font-bold hover:bg-slate-700 transition-colors"
          >
            <Copy className="w-4 h-4" />
            Clone Schedule
          </button>
          <button
            onClick={() => setShowForm(true)}
            disabled={!selectedEvent}
            className="flex items-center gap-2 bg-slate-900 text-white px-4 py-2 rounded-xl font-bold hover:bg-slate-800 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <PlusCircle className="w-4 h-4" />
            Add Entry
          </button>
        </div>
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
            {events.map((event) => (
              <option key={event.event_id} value={event.event_id}>
                {event.program_code} - Sem {event.semester} ({event.event_type}) - {event.academic_year}
              </option>
            ))}
          </select>
        </div>

        {selectedEvent && (
          <DataTable
            columns={columns}
            data={schedule}
            loading={loading}
            emptyMessage="No schedule entries found"
          />
        )}
      </div>

      {showForm && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-xl max-w-md w-full">
            <div className="p-6 border-b border-slate-100">
              <h3 className="text-xl font-bold text-slate-800">{editingEntry ? 'Edit' : 'Add'} Schedule Entry</h3>
            </div>
            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              <div className="space-y-1.5">
                <label className="text-xs font-bold uppercase text-slate-500 ml-1">Subject</label>
                <select
                  value={formData.subject_id}
                  onChange={(e) => setFormData((prev) => ({ ...prev, subject_id: e.target.value }))}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl py-3 px-4 focus:ring-2 focus:ring-primary-500/30 transition-all font-medium"
                  required
                >
                  <option value="">Select subject...</option>
                  {subjects.map((subject) => (
                    <option key={subject.subject_id} value={subject.subject_id}>
                      {subject.subject_name} ({subject.subject_code})
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold uppercase text-slate-500 ml-1">Exam Date</label>
                <input type="date" value={formData.exam_date} onChange={(e) => setFormData((prev) => ({ ...prev, exam_date: e.target.value }))} required className="w-full bg-slate-50 border border-slate-200 rounded-xl py-3 px-4 text-slate-800 font-medium" />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-bold uppercase text-slate-500 ml-1">Start Time</label>
                  <input type="time" value={formData.start_time} onChange={(e) => setFormData((prev) => ({ ...prev, start_time: e.target.value }))} required className="w-full bg-slate-50 border border-slate-200 rounded-xl py-3 px-4 text-slate-800 font-medium" />
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-bold uppercase text-slate-500 ml-1">End Time</label>
                  <input type="time" value={formData.end_time} onChange={(e) => setFormData((prev) => ({ ...prev, end_time: e.target.value }))} required className="w-full bg-slate-50 border border-slate-200 rounded-xl py-3 px-4 text-slate-800 font-medium" />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold uppercase text-slate-500 ml-1">Session</label>
                <select
                  value={formData.session}
                  onChange={(e) => setFormData((prev) => ({ ...prev, session: e.target.value }))}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl py-3 px-4 focus:ring-2 focus:ring-primary-500/30 transition-all font-bold"
                >
                  <option value="MORNING">Morning</option>
                  <option value="EVENING">Evening</option>
                </select>
              </div>

              <div className="flex items-center gap-3">
                <input type="checkbox" id="is_honors" checked={formData.is_honors} onChange={(e) => setFormData((prev) => ({ ...prev, is_honors: e.target.checked }))} className="rounded" />
                <label htmlFor="is_honors" className="text-sm font-medium text-slate-700">Honors Subject</label>
              </div>

              <div className="flex gap-3 justify-end pt-4">
                <button type="button" onClick={closeForm} className="px-6 py-3 text-slate-600 font-medium rounded-xl hover:bg-slate-100 transition-colors">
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
                  {editingEntry ? 'Update' : 'Add'} Entry
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showClone && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-xl max-w-md w-full">
            <div className="p-6 border-b border-slate-100">
              <h3 className="text-xl font-bold text-slate-800">Clone Schedule</h3>
            </div>
            <form onSubmit={handleClone} className="p-6 space-y-4">
              <div className="space-y-1.5">
                <label className="text-xs font-bold uppercase text-slate-500 ml-1">Source Event</label>
                <select
                  value={cloneData.source_event_id}
                  onChange={(e) => setCloneData((prev) => ({ ...prev, source_event_id: e.target.value }))}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl py-3 px-4 focus:ring-2 focus:ring-primary-500/30 transition-all font-medium"
                  required
                >
                  <option value="">Select source event...</option>
                  {events.map((event) => (
                    <option key={event.event_id} value={event.event_id}>
                      {event.program_code} - Sem {event.semester} ({event.event_type}) - {event.academic_year}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold uppercase text-slate-500 ml-1">Target Event</label>
                <select
                  value={cloneData.target_event_id}
                  onChange={(e) => setCloneData((prev) => ({ ...prev, target_event_id: e.target.value }))}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl py-3 px-4 focus:ring-2 focus:ring-primary-500/30 transition-all font-medium"
                  required
                >
                  <option value="">Select target event...</option>
                  {events.map((event) => (
                    <option key={event.event_id} value={event.event_id}>
                      {event.program_code} - Sem {event.semester} ({event.event_type}) - {event.academic_year}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex gap-3 justify-end pt-4">
                <button type="button" onClick={() => setShowClone(false)} className="px-6 py-3 text-slate-600 font-medium rounded-xl hover:bg-slate-100 transition-colors">
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={cloneLoading}
                  className={clsx(
                    'px-6 py-3 bg-slate-900 text-white rounded-xl font-bold transition-all',
                    'hover:bg-slate-800 active:scale-[0.99]',
                    cloneLoading && 'opacity-70 cursor-wait'
                  )}
                >
                  {cloneLoading ? <Loader2 className="w-5 h-5 animate-spin inline mr-2" /> : null}
                  Clone Schedule
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
