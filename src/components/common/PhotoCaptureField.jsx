import React, { useState } from 'react';
import { Camera, Upload, Trash2 } from 'lucide-react';
import CameraCaptureModal from './CameraCaptureModal';
import { readAndCompressImageFile } from '../../utils/imageCompression';

/**
 * Reusable photo capture & attachment control supporting:
 * - Direct device camera (`capture="environment"`)
 * - Live in-app WebRTC camera viewfinder (`CameraCaptureModal`)
 * - File / gallery upload
 * - Optional quick presets grid
 */
export default function PhotoCaptureField({
  label = 'Attach Photo Evidence',
  helperText = 'Take a live picture with your camera or upload from your device.',
  value,
  onChange,
  presets = [],
  presetLabel = 'Or choose a quick field photo preset:',
  allowClear = false,
  accentColor = 'blue'
}) {
  const [cameraModalOpen, setCameraModalOpen] = useState(false);
  const [sourceType, setSourceType] = useState('preset');

  const handleFileSelected = async (e, type) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const compressed = await readAndCompressImageFile(file);
      onChange(compressed);
      setSourceType(type);
    } catch {
      // Keep previous value if reading fails
    }
    e.target.value = '';
  };

  const buttonPrimaryClass =
    accentColor === 'emerald'
      ? 'bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700'
      : accentColor === 'amber'
      ? 'bg-gradient-to-r from-amber-600 to-orange-600 hover:from-amber-700 hover:to-orange-700'
      : 'bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700';

  const activeRingClass =
    accentColor === 'emerald'
      ? 'ring-2 ring-emerald-600 border-emerald-600'
      : accentColor === 'amber'
      ? 'ring-2 ring-amber-600 border-amber-600'
      : 'ring-2 ring-blue-600 border-blue-600';

  return (
    <div className="space-y-3">
      <div>
        <label className="block text-xs font-bold text-slate-700">
          {label}
        </label>
        {helperText && (
          <p className="text-[11px] text-slate-500 mt-0.5">{helperText}</p>
        )}
      </div>

      {/* Camera & Upload Controls */}
      <div className="border-2 border-dashed border-slate-300 rounded-xl p-3.5 bg-slate-50/80 space-y-2.5">
        <div className="flex flex-col sm:flex-row gap-2">
          {/* Direct Native Mobile Camera Input */}
          <label
            className={`flex-1 px-3 py-2.5 rounded-xl ${buttonPrimaryClass} text-white text-xs font-bold cursor-pointer shadow-xs flex items-center justify-center gap-2 transition`}
          >
            <Camera className="w-4 h-4 shrink-0" />
            <span>Open Camera & Take Photo</span>
            <input
              type="file"
              accept="image/*"
              capture="environment"
              onChange={(e) => handleFileSelected(e, 'camera')}
              className="hidden"
            />
          </label>

          <div className="grid grid-cols-2 gap-2 sm:w-auto">
            {/* Live In-App Camera Viewfinder */}
            <button
              type="button"
              onClick={() => setCameraModalOpen(true)}
              className="px-3 py-2 rounded-xl bg-white border border-slate-300 hover:border-blue-400 hover:bg-blue-50/50 text-slate-700 text-[11px] font-bold cursor-pointer flex items-center justify-center gap-1.5 transition"
            >
              <Camera className="w-3.5 h-3.5 text-blue-600 shrink-0" />
              <span>Live Cam</span>
            </button>

            {/* Standard File / Gallery Upload */}
            <label className="px-3 py-2 rounded-xl bg-white border border-slate-300 hover:border-blue-400 hover:bg-blue-50/50 text-slate-700 text-[11px] font-bold cursor-pointer flex items-center justify-center gap-1.5 transition">
              <Upload className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
              <span>Browse File</span>
              <input
                type="file"
                accept="image/*"
                onChange={(e) => handleFileSelected(e, 'upload')}
                className="hidden"
              />
            </label>
          </div>
        </div>

        {/* Attached Preview */}
        {value && (
          <div className="p-2.5 bg-white rounded-xl border border-slate-200 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <img
                src={value}
                alt="Attached proof preview"
                className="w-16 h-16 rounded-lg object-cover border border-slate-200 shrink-0"
              />
              <div className="min-w-0 text-xs">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="font-bold text-slate-800">Photo Ready</span>
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase bg-blue-100 text-blue-700">
                    {sourceType === 'camera'
                      ? 'Camera'
                      : sourceType === 'upload'
                      ? 'File'
                      : 'Selected'}
                  </span>
                </div>
                <span className="text-[11px] text-slate-500 block truncate mt-0.5">
                  Attached to this work status update
                </span>
              </div>
            </div>

            {allowClear && (
              <button
                type="button"
                onClick={() => onChange(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition cursor-pointer shrink-0"
                title="Remove photo"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            )}
          </div>
        )}
      </div>

      {/* Optional Presets */}
      {presets.length > 0 && (
        <div className="space-y-1.5">
          <span className="text-[11px] font-semibold text-slate-500 block">
            {presetLabel}
          </span>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
            {presets.map((photo, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => {
                  onChange(photo.url);
                  setSourceType('preset');
                }}
                className={`p-1 rounded-lg border text-left overflow-hidden transition cursor-pointer ${
                  value === photo.url ? activeRingClass : 'border-slate-200 hover:border-slate-300'
                }`}
              >
                <img
                  src={photo.url}
                  alt={photo.name}
                  className="w-full h-14 object-cover rounded"
                />
                <span className="text-[10px] font-bold text-slate-700 block truncate mt-1">
                  {photo.name}
                </span>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Live WebRTC Camera Modal */}
      {cameraModalOpen && (
        <CameraCaptureModal
          isOpen={cameraModalOpen}
          onClose={() => setCameraModalOpen(false)}
          onCapture={(dataUrl) => {
            onChange(dataUrl);
            setSourceType('camera');
          }}
        />
      )}
    </div>
  );
}
