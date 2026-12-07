import React, { useState, useMemo } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useIssues } from '../../context/IssueContext';
import { useAuth } from '../../context/AuthContext';
import LocationPicker from '../../components/map/LocationPicker';
import BackButton from '../../components/common/BackButton';
import CameraCaptureModal from '../../components/common/CameraCaptureModal';
import { findDuplicateCandidates } from '../../utils/duplicateDetector';
import {
  MapPin,
  Upload,
  AlertTriangle,
  CheckCircle2,
  Sparkles,
  Info,
  Camera,
  ArrowRight,
  FileText
} from 'lucide-react';

const SAMPLE_PHOTO_PRESETS = [
  {
    name: 'Potholes & Waterlogged Road',
    url: '/images/issues/broken-road-mud.jpg'
  },
  {
    name: 'Roadside Garbage Dump',
    url: '/images/issues/garbage-dump.jpg'
  },
  {
    name: 'Collapsed Streetlight Pole',
    url: '/images/issues/bent-streetlight.jpg'
  },
  {
    name: 'Drainage Sewage Overflow',
    url: '/images/issues/sewage-drainage.jpg'
  },
  {
    name: 'Water Tank Valve Leak',
    url: '/images/issues/water-leakage.jpg'
  }
];

export default function ReportIssue() {
  const { categories, submitIssue, issues } = useIssues();
  const { currentUser } = useAuth();
  const navigate = useNavigate();

  const [title, setTitle] = useState('');
  const [categoryId, setCategoryId] = useState(categories[0]?.id || 1);
  const [description, setDescription] = useState('');
  const [priority, setPriority] = useState('medium');
  const [latitude, setLatitude] = useState(13.0827);
  const [longitude, setLongitude] = useState(80.2707);
  const [address, setAddress] = useState('Anna Salai Metro Gate 2, Thousand Lights');
  const [imagePreview, setImagePreview] = useState(SAMPLE_PHOTO_PRESETS[0].url);
  const [cameraModalOpen, setCameraModalOpen] = useState(false);
  const [photoSource, setPhotoSource] = useState('preset');
  const [submitting, setSubmitting] = useState(false);
  const [createdIssue, setCreatedIssue] = useState(null);

  // Live duplicate detection warning as user fills the form
  const potentialDuplicates = useMemo(() => {
    if (!title || title.trim().length < 5) return [];
    const tempIssue = {
      issue_id: 0,
      title,
      description,
      category_id: Number(categoryId),
      latitude,
      longitude
    };
    return findDuplicateCandidates(tempIssue, issues).slice(0, 2);
  }, [title, description, categoryId, latitude, longitude, issues]);

  const handleFileUpload = (e, sourceType = 'upload') => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onloadend = () => {
      const img = new Image();
      img.onload = () => {
        const MAX_DIM = 1200;
        let w = img.width;
        let h = img.height;
        if (w > MAX_DIM || h > MAX_DIM) {
          if (w >= h) {
            h = Math.round((h * MAX_DIM) / w);
            w = MAX_DIM;
          } else {
            w = Math.round((w * MAX_DIM) / h);
            h = MAX_DIM;
          }
        }
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        canvas.getContext('2d').drawImage(img, 0, 0, w, h);
        setImagePreview(canvas.toDataURL('image/jpeg', 0.85));
        setPhotoSource(sourceType);
      };
      img.onerror = () => {
        setImagePreview(reader.result);
        setPhotoSource(sourceType);
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!title.trim() || !description.trim()) return;

    setSubmitting(true);
    setTimeout(() => {
      const issue = submitIssue({
        title: title.trim(),
        description: description.trim(),
        category_id: categoryId,
        latitude,
        longitude,
        address,
        priority,
        images: [imagePreview]
      });

      setCreatedIssue(issue);
      setSubmitting(false);
    }, 400);
  };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      {/* Back Navigation Bar */}
      <BackButton label="Back to previous page" fallbackPath="/citizen" showDashboardLink={true} />

      {/* Title Header */}
      <div>
        <div className="flex items-center gap-2 text-blue-600 text-xs font-bold uppercase tracking-wider mb-1">
          <Sparkles className="w-4 h-4" />
          Civic Complaint Registration (FR-02 to FR-06)
        </div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
          Report a Local Civic Problem
        </h1>
        <p className="text-xs text-slate-500 mt-1">
          Provide detailed information, pinpoint the location on the map, and attach photographic proof to accelerate municipal action.
        </p>
      </div>

      {/* Main Form */}
      <form onSubmit={handleSubmit} className="space-y-8 bg-white p-6 sm:p-8 rounded-2xl border border-slate-200 shadow-sm">
        {/* Step 1: Issue Title & Category */}
        <div className="space-y-4">
          <h2 className="text-sm font-bold text-slate-900 uppercase tracking-wider flex items-center gap-2 border-b border-slate-100 pb-2">
            <span className="w-6 h-6 rounded-full bg-blue-100 text-blue-700 text-xs flex items-center justify-center font-bold">1</span>
            Issue Details & Category
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Issue Summary / Title *
              </label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Deep crater pothole near bus terminal entrance"
                className="w-full text-xs px-3.5 py-2.5 rounded-xl border border-slate-300 focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Civic Category *
              </label>
              <select
                value={categoryId}
                onChange={(e) => setCategoryId(Number(e.target.value))}
                className="w-full text-xs px-3 py-2.5 rounded-xl border border-slate-300 bg-white font-medium text-slate-800 focus:ring-2 focus:ring-blue-500"
              >
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Detailed Description & Problem Context *
            </label>
            <textarea
              required
              rows={4}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe the severity, when it started, hazards to pedestrians or motorists, and any specific landmarks nearby..."
              className="w-full text-xs p-3.5 rounded-xl border border-slate-300 focus:ring-2 focus:ring-blue-500 leading-relaxed"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5">
              Assessed Severity / Priority Level
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {[
                { id: 'low', label: 'Low', desc: 'Minor cosmetic defect' },
                { id: 'medium', label: 'Medium', desc: 'Noticeable inconvenience' },
                { id: 'high', label: 'High', desc: 'Impacting daily traffic/hygiene' },
                { id: 'urgent', label: 'Urgent', desc: 'Critical public hazard' }
              ].map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setPriority(p.id)}
                  className={`p-2.5 rounded-xl border text-left transition cursor-pointer ${
                    priority === p.id
                      ? 'bg-blue-50 border-blue-600 text-blue-900 ring-1 ring-blue-500'
                      : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  <span className="font-bold text-xs capitalize block">{p.label}</span>
                  <span className="text-[10px] text-slate-500">{p.desc}</span>
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Live Duplicate Warning (Section 17) */}
        {potentialDuplicates.length > 0 && (
          <div className="bg-amber-50/90 border-2 border-amber-300 rounded-xl p-4 space-y-2 animate-in fade-in">
            <div className="flex items-center gap-2 text-amber-900 font-bold text-xs">
              <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
              <span>Smart Duplicate Advisory (Similarity Score: {potentialDuplicates[0].scorePercent}%)</span>
            </div>
            <p className="text-xs text-amber-800">
              A very similar complaint has already been reported near this location:
            </p>
            {potentialDuplicates.map((dup) => (
              <div key={dup.candidate.issue_id} className="bg-white/80 p-2.5 rounded-lg border border-amber-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
                <div>
                  <span className="font-mono text-[10px] font-bold text-blue-700 bg-blue-50 px-1.5 py-0.5 rounded mr-2">
                    {dup.candidate.tracking_code}
                  </span>
                  <span className="font-semibold text-slate-800">{dup.candidate.title}</span>
                  <span className="text-slate-500 ml-2 text-[11px]">({dup.distanceMeters}m away)</span>
                </div>
                <Link
                  to={`/issue/${dup.candidate.issue_id}`}
                  target="_blank"
                  className="text-blue-600 font-bold hover:underline shrink-0 text-xs"
                >
                  Inspect Existing Report &rarr;
                </Link>
              </div>
            ))}
            <span className="text-[11px] text-slate-500 block pt-1">
              You can still proceed if your complaint is an independent or distinct incident.
            </span>
          </div>
        )}

        {/* Step 2: Interactive Location Picker */}
        <div className="space-y-4">
          <h2 className="text-sm font-bold text-slate-900 uppercase tracking-wider flex items-center gap-2 border-b border-slate-100 pb-2">
            <span className="w-6 h-6 rounded-full bg-blue-100 text-blue-700 text-xs flex items-center justify-center font-bold">2</span>
            Geotag Location & Address Pin (FR-05)
          </h2>

          <LocationPicker
            latitude={latitude}
            longitude={longitude}
            address={address}
            onChange={(loc) => {
              setLatitude(loc.latitude);
              setLongitude(loc.longitude);
              setAddress(loc.address);
            }}
          />

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Street Address / Landmark Description *
            </label>
            <input
              type="text"
              required
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              placeholder="e.g. Opposite Metro Gate 2, Thousand Lights, Anna Salai"
              className="w-full text-xs px-3.5 py-2.5 rounded-xl border border-slate-300 focus:ring-2 focus:ring-blue-500"
            />
          </div>
        </div>

        {/* Step 3: Photo Attachment */}
        <div className="space-y-4">
          <h2 className="text-sm font-bold text-slate-900 uppercase tracking-wider flex items-center gap-2 border-b border-slate-100 pb-2">
            <span className="w-6 h-6 rounded-full bg-blue-100 text-blue-700 text-xs flex items-center justify-center font-bold">3</span>
            Photograph Evidence (FR-04)
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-2">
                Capture Live Camera Photo or Upload
              </label>
              <div className="border-2 border-dashed border-slate-300 rounded-xl p-5 text-center hover:border-blue-500 transition bg-slate-50 space-y-3">
                <div className="w-12 h-12 mx-auto rounded-2xl bg-blue-100 text-blue-600 flex items-center justify-center">
                  <Camera className="w-6 h-6" />
                </div>

                <div className="flex flex-col gap-2">
                  {/* Direct Native Mobile Camera Input (Works even if Android overlays block browser popups) */}
                  <label className="w-full px-3.5 py-2.5 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white text-xs font-bold cursor-pointer shadow-sm flex items-center justify-center gap-2 transition">
                    <Camera className="w-4 h-4 shrink-0" />
                    <span>Open Camera & Take Photo</span>
                    <input
                      type="file"
                      accept="image/*"
                      capture="environment"
                      onChange={(e) => handleFileUpload(e, 'camera')}
                      className="hidden"
                    />
                  </label>

                  <div className="grid grid-cols-2 gap-2">
                    {/* Live In-App WebRTC Camera Viewfinder (Great for Laptops & Desktops) */}
                    <button
                      type="button"
                      onClick={() => setCameraModalOpen(true)}
                      className="px-2.5 py-2 rounded-xl bg-white border border-slate-300 hover:border-blue-400 hover:bg-blue-50/50 text-slate-700 text-[11px] font-bold cursor-pointer flex items-center justify-center gap-1.5 transition"
                    >
                      <Camera className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                      <span>Live Cam View</span>
                    </button>

                    {/* Gallery / File Browser */}
                    <label className="px-2.5 py-2 rounded-xl bg-white border border-slate-300 hover:border-blue-400 hover:bg-blue-50/50 text-slate-700 text-[11px] font-bold cursor-pointer flex items-center justify-center gap-1.5 transition">
                      <Upload className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
                      <span>Browse File</span>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={(e) => handleFileUpload(e, 'upload')}
                        className="hidden"
                      />
                    </label>
                  </div>
                </div>

                <span className="text-[10px] text-slate-400 block">
                  Tap "Open Camera & Take Photo" on mobile, or "Live Cam View" on laptop/webcam.
                </span>
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-2">
                Or Select Realistic Demo Photo
              </label>
              <div className="grid grid-cols-2 gap-2">
                {SAMPLE_PHOTO_PRESETS.map((preset, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => {
                      setImagePreview(preset.url);
                      setPhotoSource('preset');
                    }}
                    className={`p-1 rounded-lg border text-left overflow-hidden transition cursor-pointer ${
                      imagePreview === preset.url
                        ? 'ring-2 ring-blue-600 border-blue-600'
                        : 'border-slate-200 hover:border-slate-300'
                    }`}
                  >
                    <img
                      src={preset.url}
                      alt={preset.name}
                      className="w-full h-16 object-cover rounded"
                    />
                    <span className="text-[10px] font-bold text-slate-700 block truncate mt-1">
                      {preset.name}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Active Preview */}
          {imagePreview && (
            <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 flex items-center gap-4">
              <img
                src={imagePreview}
                alt="Selected Preview"
                className="w-20 h-20 rounded-lg object-cover border border-slate-200 shrink-0"
              />
              <div className="text-xs min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-bold text-slate-800">Photo Attached</span>
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase bg-blue-100 text-blue-700">
                    {photoSource === 'camera'
                      ? 'Camera Capture'
                      : photoSource === 'upload'
                      ? 'Uploaded File'
                      : 'Sample Preset'}
                  </span>
                </div>
                <span className="text-slate-500 text-[11px] block mt-0.5">
                  This image will be stored with your report and visible to municipal inspectors and repair vendors.
                </span>
              </div>
            </div>
          )}
        </div>

        {/* Submit Action */}
        <div className="pt-4 border-t border-slate-200 flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-end gap-3">
          <button
            type="button"
            onClick={() => navigate(-1)}
            className="px-4 py-2.5 rounded-xl border border-slate-300 text-slate-700 text-xs font-semibold hover:bg-slate-50 text-center cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={submitting}
            className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white font-bold text-xs shadow-md transition flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
          >
            {submitting ? 'Registering Report...' : 'Submit Civic Report'}
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </form>

      {/* Live Camera Capture Modal */}
      {cameraModalOpen && (
        <CameraCaptureModal
          isOpen={cameraModalOpen}
          onClose={() => setCameraModalOpen(false)}
          onCapture={(capturedImg) => {
            setImagePreview(capturedImg);
            setPhotoSource('camera');
          }}
        />
      )}

      {/* Success Modal */}
      {createdIssue && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-in fade-in">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 text-center space-y-4 shadow-2xl border border-slate-200">
            <div className="w-14 h-14 mx-auto rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center">
              <CheckCircle2 className="w-8 h-8" />
            </div>

            <h3 className="text-xl font-extrabold text-slate-900">
              Report Successfully Submitted!
            </h3>

            <p className="text-xs text-slate-600">
              Your civic report has been queued for municipal verification. Your official tracking code is:
            </p>

            <div className="bg-blue-50 border-2 border-dashed border-blue-400 p-4 rounded-xl">
              <span className="font-mono text-2xl font-black text-blue-700 tracking-wider">
                {createdIssue.tracking_code}
              </span>
              <p className="text-[11px] text-blue-600 mt-1 font-medium">
                Save this code to check progress publicly at any time.
              </p>
            </div>

            <div className="flex flex-col gap-2 pt-2">
              <Link
                to={`/issue/${createdIssue.issue_id}`}
                className="w-full py-2.5 rounded-xl bg-blue-600 text-white font-bold text-xs hover:bg-blue-700 transition"
              >
                View Full Tracking Details & Timeline
              </Link>
              <Link
                to="/citizen"
                className="w-full py-2 rounded-xl text-slate-600 hover:bg-slate-100 font-semibold text-xs transition"
              >
                Return to Dashboard
              </Link>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
