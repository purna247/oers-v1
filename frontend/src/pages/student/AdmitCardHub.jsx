import { useEffect, useState } from 'react';
import { AlertCircle, BookOpen, Building, Calendar, Clock, Download, FileText, Loader2 } from 'lucide-react';
import clsx from 'clsx';
import { downloadAdmitCard, getStudentRegistrations } from '../../services/api';

export default function AdmitCardHub() {
  const [registrations, setRegistrations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [downloading, setDownloading] = useState(false);

  useEffect(() => {
    fetchRegistrations();
  }, []);

  const fetchRegistrations = async () => {
    setLoading(true);
    try {
      const res = await getStudentRegistrations();
      setRegistrations(res.data.registrations || []);
    } catch {
      setError('Failed to load confirmed registration records.');
    } finally {
      setLoading(false);
    }
  };

  const handleDownload = async (eventId) => {
    setDownloading(true);
    setError('');
    try {
      const response = await downloadAdmitCard(eventId);
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `admit-card-${eventId}.pdf`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
    } catch {
      setError('Admit card currently unavailable. Ensure the schedule is finalized by the administrator.');
    } finally {
      setDownloading(false);
    }
  };

  if (loading) return <div className="flex justify-center p-20"><Loader2 className="w-12 h-12 animate-spin text-emerald-500" /></div>;

  return (
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500 max-w-5xl">
      <div>
        <h2 className="text-3xl font-bold text-slate-800 tracking-tight flex items-center gap-3">
          <FileText className="w-8 h-8 text-emerald-500" />
          Examination Admit Cards
        </h2>
        <p className="text-slate-500 font-medium mt-1">Download official credentials for upcoming examinations</p>
      </div>

      {error && (
        <div className="flex items-center gap-3 p-4 bg-red-50 text-red-700 rounded-2xl border border-red-100 shadow-sm">
          <AlertCircle className="w-5 h-5 shrink-0" />
          <p className="font-medium text-sm">{error}</p>
        </div>
      )}

      {registrations.length === 0 ? (
        <div className="bg-white border text-center border-slate-200/60 rounded-3xl p-16 shadow-sm flex flex-col items-center">
          <Calendar className="w-16 h-16 text-slate-200 mb-4" />
          <h3 className="text-xl font-bold text-slate-800 mb-2">No Hall Tickets Available</h3>
          <p className="text-slate-400 font-medium max-w-sm">
            Admit cards are generated once your exam registration and payment are confirmed by the system.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {registrations.map((reg) => (
            <div key={reg.registration_id} className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden flex flex-col hover:border-emerald-300 transition-colors group">
              <div className="p-8 pb-6 bg-slate-50/50 flex-1">
                <div className="flex justify-between items-start mb-6">
                  <div>
                    <h3 className="text-xl font-bold text-slate-900">{reg.academic_year} {reg.event_type}</h3>
                    <p className="text-sm text-slate-500 font-bold uppercase tracking-wider mt-1">Hall Ticket Available</p>
                  </div>
                  <div className="w-12 h-12 bg-emerald-100 text-emerald-600 rounded-2xl flex items-center justify-center group-hover:scale-110 transition-transform">
                    <Download className="w-6 h-6" />
                  </div>
                </div>

                <div className="space-y-3">
                  <div className="flex items-center gap-3 text-sm text-slate-600 font-medium">
                    <Building className="w-4 h-4 text-emerald-600" />
                    {reg.branch_name} ({reg.program_code})
                  </div>
                  <div className="flex items-center gap-3 text-sm text-slate-600 font-medium">
                    <BookOpen className="w-4 h-4 text-emerald-600" />
                    Semester {reg.semester}
                  </div>
                  <div className="flex items-center gap-3 text-sm text-slate-600 font-medium">
                    <Clock className="w-4 h-4 text-emerald-600" />
                    Status: CONFIRMED
                  </div>
                </div>
              </div>

              <div className="p-6 pt-0 bg-slate-50/50">
                <button
                  onClick={() => handleDownload(reg.event_id)}
                  disabled={downloading}
                  className={clsx(
                    'w-full flex items-center justify-center gap-2 py-4 rounded-2xl font-bold transition-all',
                    downloading
                      ? 'bg-slate-300 text-slate-600 cursor-wait'
                      : 'bg-emerald-600 text-white hover:bg-emerald-700 shadow-lg shadow-emerald-600/20 active:scale-[0.98]'
                  )}
                >
                  {downloading ? <Loader2 className="w-5 h-5 animate-spin" /> : <Download className="w-5 h-5" />}
                  {downloading ? 'Generating PDF...' : 'Download Admit Card (.pdf)'}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      <div className="p-6 rounded-3xl bg-amber-50 border border-amber-100 text-amber-800 space-y-2">
        <h4 className="font-bold flex items-center gap-2">
          <AlertCircle className="w-5 h-5" />
          Admit Card Policy
        </h4>
        <ul className="list-disc list-inside text-sm font-medium space-y-1 ml-1 leading-relaxed opacity-90">
          <li>Ensure you carry a printed copy of your admit card to the examination hall.</li>
          <li>If &quot;Schedule TBD&quot; appears on your card, check back 48 hours before the exam date.</li>
          <li>Report any discrepancies in subjects to your Faculty Advisor immediately.</li>
        </ul>
      </div>
    </div>
  );
}
