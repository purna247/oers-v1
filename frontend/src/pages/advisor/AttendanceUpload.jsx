import { useState, useEffect } from 'react';
import { confirmAttendanceUpload, getAdvisorEvents, previewAttendanceUpload } from '../../services/api';
import { UploadCloud, FileSpreadsheet, AlertCircle, CheckCircle2, Loader2, ClipboardList, Info } from 'lucide-react';
import clsx from 'clsx';

export default function AttendanceUpload() {
  const [events, setEvents] = useState([]);
  const [selectedEvent, setSelectedEvent] = useState('');
  const [file, setFile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [preview, setPreview] = useState(null);
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    fetchActiveEvents();
  }, []);

  const fetchActiveEvents = async () => {
    try {
      const res = await getAdvisorEvents();
      setEvents(res.data.events || []);
    } catch {
      setError('Failed to fetch active examination cycles.');
    } finally {
      setLoading(false);
    }
  };

  const handleFileChange = (e) => {
    if (e.target.files && e.target.files[0]) {
      setFile(e.target.files[0]);
      setPreview(null);
      setResult(null);
      setError('');
    }
  };

  const handlePreview = async () => {
    if (!file || !selectedEvent) return setError('Please select an event and a file.');
    
    setUploading(true);
    setError('');
    setPreview(null);

    const formData = new FormData();
    formData.append('file', file);
    formData.append('event_id', selectedEvent);

    try {
      const res = await previewAttendanceUpload(formData);
      setPreview(res.data);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to preview attendance data.');
    } finally {
      setUploading(false);
    }
  };

  const handleConfirm = async () => {
    if (!file || !selectedEvent) return;
    
    setUploading(true);
    setError('');

    const formData = new FormData();
    formData.append('file', file);
    formData.append('event_id', selectedEvent);

    try {
      const res = await confirmAttendanceUpload(formData);
      setResult(res.data);
      setPreview(null);
      setFile(null);
    } catch (err) {
      setError(err.response?.data?.message || 'Confirmation failed. Transaction rolled back.');
    } finally {
      setUploading(false);
    }
  };

  if (loading) return <div className="flex justify-center p-20"><Loader2 className="w-12 h-12 animate-spin text-indigo-500" /></div>;

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500 max-w-6xl">
      <div>
        <h2 className="text-3xl font-bold text-slate-800 tracking-tight flex items-center gap-3">
          <ClipboardList className="w-8 h-8 text-indigo-500" />
          Attendance Console
        </h2>
        <p className="text-slate-500 font-medium mt-1">Bulk manage semester attendance percentages for exam eligibility</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        
        {/* Step 1: Configuration */}
        <div className="lg:col-span-5 space-y-6">
          <div className="bg-white rounded-3xl border border-slate-200 shadow-sm p-8 space-y-6">
            <div className="space-y-2">
              <label className="text-xs font-black uppercase text-slate-400 tracking-widest ml-1">1. Select Target Exam Event</label>
              <select 
                value={selectedEvent} 
                onChange={(e) => setSelectedEvent(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-2xl py-4 px-5 font-bold text-slate-800 focus:ring-2 focus:ring-indigo-500/20"
              >
                <option value="">Choose active window...</option>
                {events.map(ev => (
                  <option key={ev.event_id} value={ev.event_id}>
                    {ev.academic_year} {ev.event_type} - {ev.program_code} Sem {ev.semester}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-2">
              <label className="text-xs font-black uppercase text-slate-400 tracking-widest ml-1">2. Upload Spreadsheet</label>
              <div className="border-2 border-dashed border-slate-200 rounded-3xl p-10 flex flex-col items-center justify-center bg-slate-50 relative group hover:border-indigo-400 transition-colors">
                <input 
                  type="file" 
                  accept=".xlsx,.csv"
                  onChange={handleFileChange}
                  className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                />
                <FileSpreadsheet className={clsx("w-12 h-12 mb-3", file ? "text-indigo-500" : "text-slate-300")} />
                <p className="text-sm font-bold text-slate-700">{file ? file.name : "Drop .xlsx or .csv file here"}</p>
              </div>
            </div>

            <button
              onClick={handlePreview}
              disabled={uploading || !file || !selectedEvent}
              className="w-full bg-indigo-600 text-white rounded-2xl py-4 font-bold flex items-center justify-center gap-2 hover:bg-indigo-700 transition-all shadow-lg shadow-indigo-600/20 disabled:bg-slate-300 disabled:shadow-none"
            >
              {uploading ? <Loader2 className="w-5 h-5 animate-spin" /> : <UploadCloud className="w-5 h-5" />}
              Generate Logic Preview
            </button>
          </div>

          <div className="bg-blue-50 border border-blue-100 rounded-2xl p-6 flex gap-4 text-blue-800">
             <Info className="w-6 h-6 shrink-0" />
             <div className="text-sm font-medium leading-relaxed leading-relaxed">
                <p className="font-bold mb-1">Upload Protocol:</p>
                <ul className="list-disc list-inside space-y-1 opacity-80 decoration-blue-200">
                    <li>Attendance must be between 0 and 100%.</li>
                    <li>IDs not matching in DB will be logged under exceptions.</li>
                    <li>Preview shows mapped columns before DB commit.</li>
                </ul>
             </div>
          </div>
        </div>

        {/* Step 2: Preview / Results */}
        <div className="lg:col-span-7">
          {error && (
            <div className="bg-red-50 border border-red-200 text-red-700 p-6 rounded-3xl flex gap-4 items-start shadow-sm mb-6 animate-in zoom-in-95">
                <AlertCircle className="w-6 h-6 shrink-0 mt-0.5" />
                <div>
                    <h4 className="font-bold uppercase tracking-wide text-xs mb-1">System Error</h4>
                    <p className="text-sm font-medium">{error}</p>
                </div>
            </div>
          )}

          {result && (
            <div className="bg-white border border-emerald-200 rounded-3xl p-8 shadow-sm flex flex-col items-center text-center animate-in zoom-in-95">
                <div className="w-16 h-16 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mb-4">
                    <CheckCircle2 className="w-8 h-8" />
                </div>
                <h3 className="text-xl font-bold text-slate-800 mb-2">Upload Confirmed</h3>
                <p className="text-slate-500 font-medium max-w-sm mb-6">
                    Attendance records have been successfully merged into the permanent registry.
                </p>
                <div className="grid grid-cols-2 gap-4 w-full max-w-xs">
                    <div className="bg-emerald-50 rounded-2xl p-4">
                        <p className="text-xs font-bold text-emerald-700 uppercase tracking-widest mb-1">Commits</p>
                        <p className="text-2xl font-black text-emerald-800">{result.saved}</p>
                    </div>
                    <div className={clsx("rounded-2xl p-4", result.skipped > 0 ? "bg-amber-50" : "bg-slate-50")}>
                        <p className={clsx("text-xs font-bold uppercase tracking-widest mb-1", result.skipped > 0 ? "text-amber-700" : "text-slate-400")}>Exceptions</p>
                        <p className={clsx("text-2xl font-black", result.skipped > 0 ? "text-amber-800" : "text-slate-300")}>{result.skipped}</p>
                    </div>
                </div>
                <button onClick={() => setResult(null)} className="mt-8 text-sm font-bold text-indigo-600 hover:text-indigo-800">Dismiss Log</button>
            </div>
          )}

          {preview && (
            <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden animate-in slide-in-from-right-4 duration-500">
               <div className="p-6 bg-slate-50 border-b border-slate-200 flex justify-between items-center">
                  <div>
                    <h3 className="text-lg font-black text-slate-800 tracking-tight">Data Preview</h3>
                    <p className="text-xs text-slate-500 font-bold uppercase tracking-widest mt-0.5">Rows detected: {preview.totalRows || 0}</p>
                  </div>
                  <button 
                    onClick={handleConfirm}
                    disabled={uploading}
                    className="bg-indigo-600 text-white px-8 py-3 rounded-xl font-black text-sm uppercase tracking-widest hover:bg-indigo-700 transition-all shadow-lg shadow-indigo-600/20 active:scale-95"
                  >
                    Confirm Upload
                  </button>
               </div>
               
               <div className="overflow-x-auto max-h-[500px]">
                  <table className="w-full text-left border-collapse">
                    <thead className="sticky top-0 bg-white z-10">
                        <tr className="bg-white border-b border-slate-100 text-[10px] uppercase tracking-widest text-slate-400">
                            <th className="py-4 px-6 font-black">Reg No</th>
                            {preview.recognisedSubjects?.map((subject) => <th key={subject} className="py-4 px-6 font-black truncate max-w-[150px]">{subject}</th>)}
                        </tr>
                    </thead>
                    <tbody className="text-xs font-bold text-slate-600">
                        {preview.preview?.map((row, idx) => (
                           <tr key={idx} className="border-b border-slate-50 hover:bg-slate-50 transition-colors">
                              <td className="py-4 px-6 text-slate-900">{row.reg_no}</td>
                              {Object.entries(row.values || {}).map(([subjectId, value]) => (
                                <td key={subjectId} className={clsx("py-4 px-6", value < 75 ? "text-red-500" : "text-emerald-600")}>
                                    {value || 0}%
                                </td>
                              ))}
                           </tr>
                        ))}
                    </tbody>
                  </table>
               </div>
            </div>
          )}

          {!preview && !result && !error && (
            <div className="h-full flex flex-col items-center justify-center p-20 text-center border-2 border-slate-100 border-dashed rounded-3xl">
               <ClipboardList className="w-16 h-16 text-slate-100 mb-4" />
               <h3 className="text-xl font-bold text-slate-300">Awaiting Log Analysis</h3>
               <p className="text-slate-400 font-medium max-w-xs text-sm mt-1">Configure your target event and attach the semester log to generate a logic preview.</p>
            </div>
          )}
        </div>

      </div>
    </div>
  );
}
