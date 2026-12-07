import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  Camera,
  X,
  RotateCcw,
  Check,
  RefreshCw,
  AlertCircle,
  Upload
} from 'lucide-react';

/**
 * Live Camera Capture Modal
 * Uses WebRTC (getUserMedia) for direct camera capture on laptops, tablets, and phones,
 * with front/rear camera switching, automatic image resizing for storage safety,
 * and a native device camera fallback (`capture="environment"`).
 */
export default function CameraCaptureModal({ isOpen, onClose, onCapture }) {
  const videoRef = useRef(null);
  const streamRef = useRef(null);
  const nativeCameraInputRef = useRef(null);

  const [facingMode, setFacingMode] = useState('environment');
  const [capturedDataUrl, setCapturedDataUrl] = useState(null);
  const [cameraError, setCameraError] = useState('');
  const [starting, setStarting] = useState(false);

  const stopCameraStream = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
  }, []);

  const startCamera = useCallback(async (preferredFacing = 'environment') => {
    stopCameraStream();
    setCameraError('');
    setStarting(true);

    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setCameraError(
        'Live camera preview is not supported in this browser context. Use "Open Device Camera" below instead.'
      );
      setStarting(false);
      return;
    }

    try {
      let stream;
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: {
            facingMode: { ideal: preferredFacing },
            width: { ideal: 1280 },
            height: { ideal: 720 }
          },
          audio: false
        });
      } catch (firstErr) {
        // Only fall back to generic video constraint if facingMode/resolution is unsupported
        if (
          firstErr?.name === 'OverconstrainedError' ||
          firstErr?.name === 'ConstraintNotSatisfiedError'
        ) {
          stream = await navigator.mediaDevices.getUserMedia({
            video: true,
            audio: false
          });
        } else {
          throw firstErr;
        }
      }

      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play().catch(() => {});
      }
    } catch (err) {
      if (err?.name === 'NotAllowedError' || err?.name === 'PermissionDeniedError') {
        setCameraError(
          'Browser camera permission was blocked or dismissed. If Android says "Close any bubbles or overlays", close floating sidebars, chat bubbles, or screen recorders and tap "Retry Permission" — OR tap "Open Phone Camera" below to capture directly without browser popups.'
        );
      } else if (err?.name === 'NotFoundError' || err?.name === 'DevicesNotFoundError') {
        setCameraError(
          'No active camera was detected on this device. Tap "Open Phone Camera" below or upload an image file.'
        );
      } else {
        setCameraError(
          'Unable to start live camera feed. Tap "Open Phone Camera" below to take a photo directly.'
        );
      }
    } finally {
      setStarting(false);
    }
  }, [stopCameraStream]);

  useEffect(() => {
    if (isOpen) {
      startCamera(facingMode);
    } else {
      stopCameraStream();
    }
    return () => {
      stopCameraStream();
    };
  }, [isOpen, facingMode, startCamera, stopCameraStream]);

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape' && isOpen) {
        stopCameraStream();
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose, stopCameraStream]);

  if (!isOpen) return null;

  const compressImageDataUrl = (sourceCanvasOrImg, sourceWidth, sourceHeight) => {
    const MAX_DIM = 1200;
    let targetW = sourceWidth;
    let targetH = sourceHeight;

    if (targetW > MAX_DIM || targetH > MAX_DIM) {
      if (targetW >= targetH) {
        targetH = Math.round((targetH * MAX_DIM) / targetW);
        targetW = MAX_DIM;
      } else {
        targetW = Math.round((targetW * MAX_DIM) / targetH);
        targetH = MAX_DIM;
      }
    }

    const outCanvas = document.createElement('canvas');
    outCanvas.width = targetW;
    outCanvas.height = targetH;
    const ctx = outCanvas.getContext('2d');
    ctx.drawImage(sourceCanvasOrImg, 0, 0, targetW, targetH);
    return outCanvas.toDataURL('image/jpeg', 0.85);
  };

  const handleSnapPhoto = () => {
    const video = videoRef.current;
    if (!video || video.videoWidth === 0 || video.videoHeight === 0) return;

    const dataUrl = compressImageDataUrl(video, video.videoWidth, video.videoHeight);
    setCapturedDataUrl(dataUrl);
    stopCameraStream();
  };

  const handleRetake = () => {
    setCapturedDataUrl(null);
    startCamera(facingMode);
  };

  const handleConfirmCapture = () => {
    if (!capturedDataUrl) return;
    stopCameraStream();
    onCapture(capturedDataUrl);
    onClose();
  };

  const handleSwitchCamera = () => {
    setFacingMode((prev) => (prev === 'environment' ? 'user' : 'environment'));
  };

  const handleNativeCameraFile = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (ev) => {
      const img = new Image();
      img.onload = () => {
        const compressed = compressImageDataUrl(img, img.width, img.height);
        stopCameraStream();
        onCapture(compressed);
        onClose();
      };
      img.src = ev.target.result;
    };
    reader.readAsDataURL(file);
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 animate-in fade-in duration-150"
      onClick={() => {
        stopCameraStream();
        onClose();
      }}
    >
      <div
        className="bg-white rounded-2xl sm:rounded-3xl max-w-xl w-full max-h-[92vh] overflow-y-auto shadow-2xl border border-slate-200 overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="bg-slate-900 text-white px-4 sm:px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <span className="p-2 rounded-xl bg-blue-600/25 text-blue-400">
              <Camera className="w-5 h-5" />
            </span>
            <div>
              <h3 className="font-bold text-sm sm:text-base leading-tight">
                Capture Civic Issue Photo
              </h3>
              <p className="text-[11px] text-slate-400">
                Take a live photo directly from your camera
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              stopCameraStream();
              onClose();
            }}
            className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-white/10 transition cursor-pointer"
            aria-label="Close camera"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Camera Viewport / Preview */}
        <div className="p-4 sm:p-6 space-y-4">
          <div className="relative bg-slate-950 rounded-2xl overflow-hidden aspect-[4/3] sm:aspect-video flex items-center justify-center border border-slate-800">
            {capturedDataUrl ? (
              <img
                src={capturedDataUrl}
                alt="Captured issue preview"
                className="w-full h-full object-contain"
              />
            ) : cameraError ? (
              <div className="p-4 sm:p-6 text-center space-y-3.5 max-w-md">
                <AlertCircle className="w-9 h-9 sm:w-10 sm:h-10 text-amber-400 mx-auto" />
                <p className="text-[11px] sm:text-xs text-slate-200 leading-relaxed">
                  {cameraError}
                </p>
                <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => nativeCameraInputRef.current?.click()}
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs shadow-md transition cursor-pointer"
                  >
                    <Camera className="w-4 h-4" />
                    <span>Open Phone Camera</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => startCamera(facingMode)}
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-100 border border-slate-600 font-bold text-xs transition cursor-pointer"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    <span>Retry Permission</span>
                  </button>
                </div>
              </div>
            ) : (
              <>
                <video
                  ref={videoRef}
                  autoPlay
                  playsInline
                  muted
                  className="w-full h-full object-cover"
                />
                {starting && (
                  <div className="absolute inset-0 bg-slate-950/75 flex flex-col items-center justify-center gap-2 text-white text-xs">
                    <div className="w-7 h-7 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />
                    <span>Starting camera...</span>
                  </div>
                )}

                {/* Switch front/rear camera overlay button */}
                {!starting && (
                  <button
                    type="button"
                    onClick={handleSwitchCamera}
                    className="absolute top-3 right-3 px-2.5 py-1.5 rounded-xl bg-slate-900/75 hover:bg-slate-900 text-white text-[11px] font-semibold border border-white/20 backdrop-blur-xs flex items-center gap-1.5 cursor-pointer transition"
                    title="Switch Front / Rear Camera"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    <span>{facingMode === 'environment' ? 'Rear' : 'Front'}</span>
                  </button>
                )}
              </>
            )}
          </div>

          {/* Native camera file input (opens camera directly on phones/tablets) */}
          <input
            ref={nativeCameraInputRef}
            type="file"
            accept="image/*"
            capture="environment"
            onChange={handleNativeCameraFile}
            className="hidden"
          />

          {/* Controls */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            {capturedDataUrl ? (
              <>
                <button
                  type="button"
                  onClick={handleRetake}
                  className="flex-1 sm:flex-initial px-4 py-2.5 rounded-xl border border-slate-300 text-slate-700 hover:bg-slate-50 font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer transition"
                >
                  <RotateCcw className="w-4 h-4" />
                  <span>Retake Photo</span>
                </button>

                <button
                  type="button"
                  onClick={handleConfirmCapture}
                  className="flex-1 sm:flex-initial px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-md flex items-center justify-center gap-1.5 cursor-pointer transition"
                >
                  <Check className="w-4 h-4" />
                  <span>Use This Photo</span>
                </button>
              </>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => nativeCameraInputRef.current?.click()}
                  className="px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700 font-semibold text-xs flex items-center gap-1.5 cursor-pointer transition"
                  title="Use your device's built-in camera app directly"
                >
                  <Upload className="w-3.5 h-3.5" />
                  <span>Device Camera App</span>
                </button>

                <div className="flex items-center gap-2 ml-auto">
                  <button
                    type="button"
                    onClick={() => {
                      stopCameraStream();
                      onClose();
                    }}
                    className="px-4 py-2.5 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50 font-semibold text-xs cursor-pointer"
                  >
                    Cancel
                  </button>

                  {!cameraError && (
                    <button
                      type="button"
                      onClick={handleSnapPhoto}
                      disabled={starting}
                      className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white font-bold text-xs shadow-md flex items-center gap-2 cursor-pointer disabled:opacity-50 transition"
                    >
                      <Camera className="w-4 h-4" />
                      <span>Capture Photo</span>
                    </button>
                  )}
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
