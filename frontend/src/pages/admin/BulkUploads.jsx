import { useRef, useState } from 'react';
import api from '../../services/api';
import { UploadCloud, FileSpreadsheet, AlertCircle, CheckCircle2, Loader2, Users, BookOpen, GraduationCap } from 'lucide-react';
import clsx from 'clsx';

export default function BulkUploads() {
  const [activeTab, setActiveTab] = useState('students');
  const [file, setFile] = useState(null);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');
  const inputRef = useRef(null);

  const tabs = [
    { id: 'students', label: 'Students Roster', icon: Users, endpoint: '/admin/upload-students' },
    { id: 'subjects', label: 'Subjects Curriculum', icon: BookOpen, endpoint: '/admin/upload-subjects' },
    { id: 'advisors', label: 'Faculty Advisors', icon: GraduationCap, endpoint: '/admin/upload-advisors' }
  ];

  const handleFileChange = (e) => {
    if (e.target.files && e.target.files[0]) {
      setFile(e.target.files[0]);
      setResult(null);
      setError('');
    }
  };

  const handleUpload = async () => {
    if (!file) return setError('Please select a valid .xlsx or .csv file first.');
    
    setLoading(true);
    setError('');
    setResult(null);

    const formData = new FormData();
    formData.append('file', file);

    const targetEndpoint = tabs.find(t => t.id === activeTab)?.endpoint;

    try {
      const res = await api.post(targetEndpoint, formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      setResult(res.data);
      setFile(null);
      if (inputRef.current) inputRef.current.value = '';
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to upload file. Please verify format and try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500 max-w-5xl">
      <div>
        <h2 className="text-3xl font-bold text-slate-800 tracking-tight">Bulk Data Management</h2>
        <p className="text-slate-500 font-medium mt-1">Upload institutional records systematically</p>
      </div>

      {/* Tabs */}
      <div className="flex bg-slate-200/50 p-1.5 rounded-2xl w-max border border-slate-200 shadow-inner">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => { setActiveTab(tab.id); setFile(null); setResult(null); setError(''); }}
              className={clsx(
                "flex items-center gap-2 px-5 py-2.5 rounded-xl font-bold text-sm transition-all duration-300",
                isActive ? "bg-white text-primary-600 shadow-sm" : "text-slate-500 hover:text-slate-700 hover:bg-white/50"
              )}
            >
              <Icon className="w-4 h-4" />
              {tab.label}
            </button>
          );
        })}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        
        {/* Upload Interface */}
        <div className="bg-white rounded-3xl border border-slate-200/60 shadow-sm p-8">
          <h3 className="text-xl font-bold text-slate-800 mb-6 flex items-center gap-2">
            <UploadCloud className="w-6 h-6 text-primary-500" />
            Select File to Import
          </h3>

          <div 
            className="border-2 border-dashed border-slate-300 rounded-3xl p-10 flex flex-col items-center justify-center bg-slate-50 transition-colors group hover:bg-primary-50/50 hover:border-primary-300 relative"
          >
              <input 
                ref={inputRef}
                type="file" 
                accept=".xlsx,.csv"
                onChange={handleFileChange}
                className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
              />
            <FileSpreadsheet className="w-14 h-14 text-slate-400 group-hover:text-primary-500 mb-4 transition-colors" />
            <h4 className="text-base font-bold text-slate-700">
              {file ? file.name : "Drag and drop your file here"}
            </h4>
            <p className="text-sm text-slate-500 mt-2 font-medium">
              Supports .xlsx strictly generated per specs
            </p>
            {file && (
               <div className="mt-4 px-4 py-1.5 bg-green-100 text-green-800 rounded-full text-xs font-bold ring-1 ring-green-600/20">
                 Ready to Upload
               </div>
            )}
          </div>

          <div className="mt-8">
            <button
              onClick={handleUpload}
              disabled={loading || !file}
              className={clsx(
                "w-full flex justify-center items-center gap-2 rounded-xl py-4 font-bold text-white transition-all shadow-md",
                !file || loading 
                  ? "bg-slate-300 cursor-not-allowed shadow-none" 
                  : "bg-primary-600 hover:bg-primary-700 active:scale-[0.99] hover:shadow-lg hover:shadow-primary-600/20"
              )}
            >
              {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : <UploadCloud className="w-5 h-5" />}
              {loading ? 'Processing Upload...' : 'Confirm & Upload Data'}
            </button>
          </div>
        </div>

        {/* Results / Feedback Log */}
        <div className="bg-slate-50 rounded-3xl border border-slate-200 shadow-inner p-8 flex flex-col">
          <h3 className="text-lg font-bold text-slate-800 mb-6 border-b border-slate-200 pb-4">
            Upload Feedback
          </h3>

          {!error && !result && (
             <div className="flex-1 flex flex-col items-center justify-center text-slate-400">
                <FileSpreadsheet className="w-10 h-10 mb-3 opacity-20" />
                <p className="text-sm font-medium">Import logs will appear here</p>
             </div>
          )}

          {error && (
            <div className="flex items-start gap-4 p-5 rounded-2xl bg-white border border-red-200 shadow-sm animate-in zoom-in-95">
              <AlertCircle className="w-6 h-6 text-red-500 shrink-0 mt-0.5" />
              <div>
                <h4 className="font-bold text-red-800">Upload Failed</h4>
                <p className="text-sm text-red-600 mt-1 font-medium">{error}</p>
              </div>
            </div>
          )}

          {result && (
            <div className="flex items-start gap-4 p-5 rounded-2xl bg-white border border-emerald-200 shadow-sm animate-in zoom-in-95 mb-4">
              <CheckCircle2 className="w-6 h-6 text-emerald-500 shrink-0 mt-0.5" />
              <div>
                <h4 className="font-bold text-emerald-800">Operation Successful</h4>
                <p className="text-sm text-emerald-700 mt-1 font-medium">{result.message}</p>
                <div className="mt-3 flex gap-4 text-xs font-bold uppercase tracking-wider text-emerald-600/80">
                   <div className="bg-emerald-50 px-3 py-1 rounded-lg">Inserted: {result.inserted || result.saved || 0}</div>
                   <div className="bg-blue-50 text-blue-700 px-3 py-1 rounded-lg">Updated: {result.updated || 0}</div>
                   {(result.skipped || 0) > 0 && <div className="bg-amber-50 text-amber-700 px-3 py-1 rounded-lg">Skipped: {result.skipped || 0}</div>}
                </div>
              </div>
            </div>
          )}
          
          {result?.skippedDetails && result.skippedDetails.length > 0 && (
            <div className="mt-4 bg-white border border-slate-200 rounded-2xl p-4 overflow-y-auto max-h-[300px]">
              <h5 className="font-bold text-sm text-slate-700 mb-3 uppercase tracking-wider">Exception Log</h5>
              <ul className="space-y-2">
                {result.skippedDetails.map((err, idx) => (
                  <li key={idx} className="text-xs bg-red-50 text-red-800 p-2.5 rounded-xl border border-red-100 font-medium font-mono">
                    Row {err.row}: {err.reason}
                  </li>
                ))}
              </ul>
            </div>
          )}

        </div>
      </div>
    </div>
  );
}
