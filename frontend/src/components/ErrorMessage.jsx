import { AlertCircle } from 'lucide-react';

export default function ErrorMessage({ error, className = '' }) {
  if (!error) return null;

  return (
    <div className={`flex items-start gap-3 p-4 rounded-xl bg-red-50 text-red-700 text-sm font-medium border border-red-100 ${className}`}>
      <AlertCircle className="w-5 h-5 shrink-0 text-red-500 mt-0.5" />
      <p className="leading-snug">{error}</p>
    </div>
  );
}