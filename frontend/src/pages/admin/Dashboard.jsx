import { useState, useEffect } from 'react';
import { getDashboardSummary } from '../../services/api';
import { Users, BookOpen, GraduationCap, CalendarClock, TrendingUp, AlertCircle, Loader2 } from 'lucide-react';

export default function Dashboard() {
  const [metrics, setMetrics] = useState({ total_students: 0, total_advisors: 0, total_programs: 0, active_events: 0 });
  const [summary, setSummary] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    setLoading(true);
    try {
      const metricsRes = await getDashboardSummary();
      setMetrics(metricsRes.data);
      setSummary(metricsRes.data.summary || []);
    } catch (err) {
      setError('Failed to load dashboard data. Check backend connection.');
    } finally {
      setLoading(false);
    }
  };

  const metricCards = [
    { label: 'Total Students', value: metrics.total_students, icon: Users, color: 'text-blue-600', bg: 'bg-blue-50' },
    { label: 'Registered Advisors', value: metrics.total_advisors, icon: GraduationCap, color: 'text-indigo-600', bg: 'bg-indigo-50' },
    { label: 'Active Programs', value: metrics.total_programs, icon: BookOpen, color: 'text-purple-600', bg: 'bg-purple-50' },
    { label: 'Live Events', value: metrics.active_events, icon: CalendarClock, color: 'text-emerald-600', bg: 'bg-emerald-50' },
  ];

  if (loading) {
    return (
      <div className="flex h-full items-center justify-center">
        <Loader2 className="w-10 h-10 animate-spin text-primary-500" />
      </div>
    );
  }

  return (
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
      
      <div className="flex justify-between items-end">
        <div>
          <h2 className="text-3xl font-bold text-slate-800 tracking-tight">System Overview</h2>
          <p className="text-slate-500 font-medium mt-1">High-level metrics and active registration events</p>
        </div>
      </div>

      {error && (
        <div className="flex items-center gap-3 p-4 bg-red-50 text-red-700 rounded-2xl border border-red-100 shadow-sm">
          <AlertCircle className="w-5 h-5 shrink-0" />
          <p className="font-medium text-sm">{error}</p>
        </div>
      )}

      {/* Metrics Row */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {metricCards.map((card, idx) => {
          const Icon = card.icon;
          return (
            <div key={idx} className="bg-white p-6 rounded-3xl shadow-sm border border-slate-200/60 flex items-start gap-4">
              <div className={`p-4 rounded-2xl ${card.bg} ${card.color}`}>
                <Icon className="w-6 h-6" />
              </div>
              <div>
                <p className="text-sm font-bold text-slate-400 tracking-wide uppercase mb-1">{card.label}</p>
                <p className="text-3xl font-black text-slate-800">{card.value}</p>
              </div>
            </div>
          );
        })}
      </div>

      {/* Active Events Table section */}
      <div className="bg-white rounded-3xl shadow-sm border border-slate-200/60 overflow-hidden">
        <div className="p-6 border-b border-slate-100 flex justify-between items-center bg-slate-50/50">
          <div className="flex items-center gap-3">
            <TrendingUp className="w-5 h-5 text-primary-500" />
            <h3 className="text-lg font-bold text-slate-800">Current Exam Events</h3>
          </div>
        </div>
        
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50/50 text-xs uppercase tracking-widest text-slate-400 border-b border-slate-100">
                <th className="font-bold py-4 px-6">Event Type</th>
                <th className="font-bold py-4 px-6">Prog / Sem</th>
                <th className="font-bold py-4 px-6">Confirmed</th>
                <th className="font-bold py-4 px-6">Pending</th>
                <th className="font-bold py-4 px-6">Attendance</th>
                <th className="font-bold py-4 px-6">Schedule</th>
              </tr>
            </thead>
            <tbody className="text-sm text-slate-600 font-medium">
              {summary.length === 0 ? (
                <tr>
                  <td colSpan="6" className="py-8 text-center text-slate-400">No active events found.</td>
                </tr>
              ) : (
                summary.map((ev) => {
                  return (
                    <tr key={ev.event_id} className="border-b border-slate-50 last:border-0 hover:bg-slate-50/50 transition-colors">
                      <td className="py-4 px-6 font-bold text-slate-800">{ev.event_type}</td>
                      <td className="py-4 px-6">{ev.program_code} / {ev.semester}</td>
                      <td className="py-4 px-6">{ev.registrations_confirmed}</td>
                      <td className="py-4 px-6">{ev.registrations_pending}</td>
                      <td className="py-4 px-6">{ev.attendance_uploaded ? 'Uploaded' : 'Pending'}</td>
                      <td className="py-4 px-6">{ev.schedule_created ? 'Created' : 'Pending'}</td>
                    </tr>
                  )
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    
    </div>
  );
}
