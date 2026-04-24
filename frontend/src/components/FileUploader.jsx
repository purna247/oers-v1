import { useState } from 'react';
import { UploadCloud, File, X } from 'lucide-react';
import clsx from 'clsx';

export default function FileUploader({ accept, onFileSelect, selectedFile, onRemove, className }) {
  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      onFileSelect(file);
    }
  };

  return (
    <div className={clsx('relative', className)}>
      {!selectedFile ? (
        <div className="border-2 border-dashed border-slate-300 rounded-xl p-6 flex flex-col items-center justify-center bg-slate-50 hover:bg-slate-100 transition-colors group cursor-pointer">
          <input
            type="file"
            accept={accept}
            onChange={handleFileChange}
            className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
          />
          <UploadCloud className="w-10 h-10 text-slate-400 group-hover:text-slate-600 mb-3 transition-colors" />
          <p className="text-sm text-slate-600 font-medium">Click to select file</p>
          <p className="text-xs text-slate-400 mt-1">Supported: {accept}</p>
        </div>
      ) : (
        <div className="flex items-center gap-3 p-4 bg-slate-50 border border-slate-200 rounded-xl">
          <File className="w-8 h-8 text-slate-500" />
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium text-slate-900 truncate">{selectedFile.name}</p>
            <p className="text-xs text-slate-500">{(selectedFile.size / 1024 / 1024).toFixed(2)} MB</p>
          </div>
          <button
            onClick={onRemove}
            className="p-1 text-slate-400 hover:text-red-500 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}
    </div>
  );
}