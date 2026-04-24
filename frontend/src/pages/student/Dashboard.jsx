import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  CalendarClock,
  ChevronRight,
  CreditCard,
  FileCheck2,
  Loader2,
} from 'lucide-react';
import {
  getStudentEvents,
  getStudentProfile,
  getStudentRegistrations,
  registerForEvent,
} from '../../services/api';

export default function Dashboard() {
  const navigate = useNavigate();
  const [profile, setProfile] = useState(null);
  const [events, setEvents] = useState([]);
  const [registrations, setRegistrations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busyEvent, setBusyEvent] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    setLoading(true);
    setError('');
    try {
      const [profileRes, eventsRes, registrationsRes] = await Promise.all([
        getStudentProfile(),
        getStudentEvents(),
        getStudentRegistrations(),
      ]);

      setProfile(profileRes.data.profile || null);
      setEvents(eventsRes.data.events || []);
      setRegistrations(registrationsRes.data.registrations || []);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load your dashboard.');
    } finally {
      setLoading(false);
    }
  };

  const handleRegisterClick = async (eventId) => {
    setBusyEvent(eventId);
    setError('');
    try {
      const res = await registerForEvent({ event_id: eventId });
      navigate('/student/payment', { state: { registration_id: res.data.registration_id } });
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to initiate registration.');
    } finally {
      setBusyEvent(null);
    }
  };

  if (loading) {
    return <div className="flex justify-center p-10"><Loader2 className="w-10 h-10 animate-spin text-emerald-500" /></div>;
  }

  return (
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500 max-w-6xl">
      <div>
        <h2 className="text-3xl font-bold text-slate-800 tracking-tight">Student Dashboard</h2>
        <p className="text-slate-500 font-medium mt-1">Overview of your exam activity and available events</p>
        {profile && (
          <p className="text-sm text-slate-600 font-medium mt-3">
            {profile.name} | {profile.reg_no} | {profile.program_code} | Semester {profile.semester}
          </p>
        )}
      </div>

      {error && (
        <div className="flex items-center gap-3 p-4 bg-red-50 text-red-700 rounded-2xl border border-red-100 shadow-sm">
          <AlertCircle className="w-5 h-5 shrink-0" />
          <p className="font-medium text-sm">{error}</p>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white p-6 rounded-3xl border border-slate-200/60 shadow-sm">
          <p className="text-xs uppercase tracking-widest text-slate-400 font-bold">Upcoming Events</p>
          <p className="text-3xl font-black text-slate-900 mt-2">{events.length}</p>
        </div>
        <div className="bg-white p-6 rounded-3xl border border-slate-200/60 shadow-sm">
          <p className="text-xs uppercase tracking-widest text-slate-400 font-bold">Confirmed Registrations</p>
          <p className="text-3xl font-black text-slate-900 mt-2">{registrations.length}</p>
        </div>
        <div className="bg-white p-6 rounded-3xl border border-slate-200/60 shadow-sm">
          <p className="text-xs uppercase tracking-widest text-slate-400 font-bold">Admit Card Links</p>
          <p className="text-3xl font-black text-slate-900 mt-2">{registrations.length}</p>
        </div>
      </div>

      <div className="space-y-4">
        <h3 className="text-xl font-bold text-slate-800 flex items-center gap-2">
          <FileCheck2 className="w-6 h-6 text-emerald-500" />
          Confirmed Registrations
        </h3>

        {registrations.length === 0 ? (
          <div className="bg-white border text-center border-slate-200/60 rounded-3xl p-10 shadow-sm text-slate-400 font-medium">
            No confirmed registrations yet.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {registrations.map((reg) => (
              <div key={reg.registration_id} className="bg-white p-6 rounded-3xl border border-slate-200/60 shadow-sm">
                <div className="flex items-center justify-between">
                  <span className="px-3 py-1 bg-emerald-100 text-emerald-800 text-xs font-bold rounded-full border border-emerald-200">
                    Confirmed
                  </span>
                  <CreditCard className="w-5 h-5 text-emerald-500" />
                </div>
                <h4 className="text-lg font-bold text-slate-800 mt-4">{reg.academic_year} {reg.event_type}</h4>
                <p className="text-sm text-slate-500 font-medium mt-1">{reg.program_code} | Sem {reg.semester}</p>
                <p className="text-sm text-slate-500 font-medium mt-3">Reference: {reg.payment_reference || 'MANUAL/GRACE'}</p>
                <button
                  onClick={() => navigate('/student/admit-cards')}
                  className="mt-4 w-full flex items-center justify-center gap-2 bg-emerald-50 text-emerald-700 py-2.5 rounded-xl text-sm font-bold hover:bg-emerald-100 transition-colors"
                >
                  View Admit Cards
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="space-y-4 pt-6 mt-6 border-t border-slate-200">
        <h3 className="text-xl font-bold text-slate-800 flex items-center gap-2">
          <CalendarClock className="w-6 h-6 text-amber-500" />
          Available Events
        </h3>

        {events.length === 0 ? (
          <div className="bg-white border text-center border-slate-200/60 rounded-3xl p-10 shadow-sm text-slate-400 font-medium">
            There are currently no open event windows for your program and semester.
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4">
            {events.map((event) => (
              <div key={event.event_id} className="flex flex-col md:flex-row md:items-center justify-between gap-6 bg-white p-6 rounded-3xl border border-slate-200/60 shadow-sm">
                <div>
                  <h4 className="text-lg font-bold text-slate-900">{event.academic_year} ({event.event_type})</h4>
                  <div className="flex gap-6 text-sm text-slate-500 font-medium mt-2">
                    <div><span className="text-slate-400 uppercase text-xs tracking-wide">Program:</span> {event.program_code}</div>
                    <div><span className="text-slate-400 uppercase text-xs tracking-wide">Semester:</span> {event.semester}</div>
                    <div><span className="text-slate-400 uppercase text-xs tracking-wide">Fee:</span> Rs. {event.fee_to_pay ?? 'N/A'}</div>
                  </div>
                </div>

                <button
                  onClick={() => handleRegisterClick(event.event_id)}
                  disabled={busyEvent === event.event_id || event.window_status === 'CLOSED'}
                  className="shrink-0 flex items-center justify-center gap-2 bg-slate-900 border border-slate-900 text-white hover:bg-slate-800 py-3 px-6 rounded-xl font-bold disabled:opacity-50 disabled:cursor-not-allowed transition-all shadow-sm shadow-slate-900/10"
                >
                  {busyEvent === event.event_id ? 'Opening Payment...' : 'Pay & Register Now'}
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
