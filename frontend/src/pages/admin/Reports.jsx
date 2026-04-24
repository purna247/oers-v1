import { useState, useEffect } from 'react';
import { FileText, FileSpreadsheet, Loader2 } from 'lucide-react';
import clsx from 'clsx';
import { getEvents, downloadReport } from '../../services/api';
import ErrorMessage from '../../components/ErrorMessage';

export default function Reports() {
  const [events, setEvents] = useState([]);
  const [selectedEvent, setSelectedEvent] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    fetchEvents();
  }, []);

  const fetchEvents = async () => {
    try {
      const res = await getEvents();
      setEvents(res.data.events || []);
    } catch (err) {
      setError('Failed to load events');
    }
  };

  const handleDownload = async (format) => {
    if (!selectedEvent) {
      setError('Please select an event before downloading a report.');
      return;
    }

    setLoading(true);
    setError('');

    try {
      const res = await downloadReport(selectedEvent, format);
      const url = URL.createObjectURL(new Blob([res.data]));
      const a = document.createElement('a');
      a.href = url;
      a.download = `report-${selectedEvent}.${format}`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      setError(err.response?.data?.message || `Failed to download ${format.toUpperCase()} report`);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500 max-w-2xl">
      <div>
        <h2 className="text-3xl font-bold text-slate-800 tracking-tight">Reports</h2>
        <p className="text-slate-500 font-medium mt-1">Generate and download registration reports</p>
      </div>

      {error && <ErrorMessage error={error} />}

      <div className="bg-white border border-slate-200/60 shadow-sm rounded-3xl p-8 space-y-6">
        <div className="space-y-1.5">
          <label className="text-xs font-bold uppercase text-slate-500 ml-1">Select Event</label>
          <select
            value={selectedEvent}
            onChange={(e) => setSelectedEvent(e.target.value)}
            className="w-full bg-slate-50 border border-slate-200 rounded-xl py-3 px-4 focus:ring-2 focus:ring-primary-500/30 transition-all font-medium text-slate-800"
          >
            <option value="">Select an event...</option>
            {events.map(event => (
              <option key={event.event_id} value={event.event_id}>
                {event.program_code} - Sem {event.semester} ({event.event_type}) - {event.academic_year}
              </option>
            ))}
          </select>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <button
            onClick={() => handleDownload('pdf')}
            disabled={!selectedEvent || loading}
            className={clsx(
              "flex items-center justify-center gap-3 bg-red-600 text-white rounded-xl py-4 font-bold transition-all",
              "hover:bg-red-700 active:scale-[0.99] disabled:opacity-50 disabled:cursor-not-allowed",
              loading && "cursor-wait"
            )}
          >
            {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : <FileText className="w-5 h-5" />}
            Download PDF
          </button>

          <button
            onClick={() => handleDownload('csv')}
            disabled={!selectedEvent || loading}
            className={clsx(
              "flex items-center justify-center gap-3 bg-green-600 text-white rounded-xl py-4 font-bold transition-all",
              "hover:bg-green-700 active:scale-[0.99] disabled:opacity-50 disabled:cursor-not-allowed",
              loading && "cursor-wait"
            )}
          >
            {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : <FileSpreadsheet className="w-5 h-5" />}
            Download CSV
          </button>
        </div>
      </div>
    </div>
  );
}
