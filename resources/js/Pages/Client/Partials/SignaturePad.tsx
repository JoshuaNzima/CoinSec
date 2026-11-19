import React, { useCallback, useEffect, useRef, useState } from 'react';
import IconMapper from '@/Components/IconMapper';

interface SignaturePadProps {
  value: string | null;
  onChange: (dataUrl: string | null) => void;
  disabled?: boolean;
}

/** Accepted signature image types, mirrored by the server validation rule. */
const ACCEPTED_MIME_TYPES = ['image/png', 'image/jpeg', 'image/webp'];
const ACCEPTED_MIME_LABEL = 'PNG, JPG, or WebP';
const MAX_UPLOAD_MB = 4;

/** Ink colour and stroke width shared by the canvas setup and the clear reset. */
const INK_COLOR = '#111827';
const INK_WIDTH = 2.5;

/**
 * Canvas-based signature capture with pointer events (mouse/pen/touch)
 * plus an option to upload an existing signature image.
 *
 * The canvas is sized to its CSS box multiplied by the device pixel ratio and
 * its 2D context carries that scale for the whole of its life. Every reset
 * (mount, mode switch, Clear) re-establishes that one scale exactly once, so
 * the pointer-to-ink mapping never drifts.
 */
export default function SignaturePad({ value, onChange, disabled = false }: SignaturePadProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const drawing = useRef(false);
  const lastPoint = useRef<{ x: number; y: number } | null>(null);
  const hasDrawn = useRef(false);

  const [uploadedUrl, setUploadedUrl] = useState<string | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [mode, setMode] = useState<'draw' | 'upload'>('draw');

  /**
   * Paint a blank white surface that fills the whole canvas and re-apply the
   * ink settings. Called on mount, on mode switch and by Clear.
   */
  const resetSurface = useCallback(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;

    const dpr = window.devicePixelRatio || 1;
    const rect = canvas.getBoundingClientRect();
    canvas.width = Math.max(1, Math.round(rect.width * dpr));
    canvas.height = Math.max(1, Math.round(rect.height * dpr));

    // One scale, applied once. setTransform replaces any prior transform
    // rather than compounding with it.
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, rect.width, rect.height);
    ctx.strokeStyle = INK_COLOR;
    ctx.lineWidth = INK_WIDTH;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
  }, []);

  useEffect(() => {
    const t = window.setTimeout(resetSurface, 50);
    return () => window.clearTimeout(t);
  }, [mode, resetSurface]);

  // ── Pointer helpers ─────────────────────────────────────────────────
  const getPos = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    return {
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
    };
  };

  const onPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (disabled || mode !== 'draw') return;
    e.preventDefault();
    const canvas = canvasRef.current;
    canvas?.setPointerCapture(e.pointerId);
    drawing.current = true;
    hasDrawn.current = true;
    lastPoint.current = getPos(e);
    onChange(null);
  };

  const onPointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!drawing.current || disabled || mode !== 'draw') return;
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    const pos = getPos(e);
    if (!ctx || !pos || !lastPoint.current) return;

    ctx.beginPath();
    ctx.moveTo(lastPoint.current.x, lastPoint.current.y);
    ctx.lineTo(pos.x, pos.y);
    ctx.stroke();
    lastPoint.current = pos;
  };

  const emitDataUrl = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    try {
      onChange(canvas.toDataURL('image/png'));
    } catch {
      // A tainted canvas cannot be exported; the caller simply keeps its
      // previous value, so there is nothing further to recover here.
    }
  };

  const endStroke = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!drawing.current) return;
    drawing.current = false;
    lastPoint.current = null;
    const canvas = canvasRef.current;
    try {
      canvas?.releasePointerCapture(e.pointerId);
    } catch {
      // releasePointerCapture throws if the pointer was already released.
    }
    if (hasDrawn.current) {
      emitDataUrl();
    }
  };

  const clearPad = () => {
    hasDrawn.current = false;
    resetSurface();
    onChange(null);
  };

  const onUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!ACCEPTED_MIME_TYPES.includes(file.type)) {
      setUploadError(`Please upload a ${ACCEPTED_MIME_LABEL} image of your signature.`);
      e.target.value = '';
      return;
    }

    if (file.size > MAX_UPLOAD_MB * 1024 * 1024) {
      setUploadError(`That image is larger than ${MAX_UPLOAD_MB} MB. Please choose a smaller file.`);
      e.target.value = '';
      return;
    }

    setUploadError(null);
    const reader = new FileReader();
    reader.onload = () => {
      const url = typeof reader.result === 'string' ? reader.result : null;
      setUploadedUrl(url);
      if (url) onChange(url);
    };
    reader.readAsDataURL(file);
  };

  const switchMode = (next: 'draw' | 'upload') => {
    if (next === 'draw') {
      setMode('draw');
      setUploadError(null);
      onChange(null);
    } else {
      setMode('upload');
      // Keep an already-uploaded signature if one was set.
    }
  };

  return (
    <div className="space-y-3">
      {/* Mode tabs */}
      <div className="flex items-center gap-2">
        <button
          type="button"
          disabled={disabled}
          onClick={() => switchMode('draw')}
          className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
            mode === 'draw'
              ? 'bg-coin-700 text-white hover:bg-coin-600'
              : 'bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-700'
          } disabled:opacity-50 disabled:pointer-events-none`}
        >
          <IconMapper name="Pen" size={14} />
          Scribble
        </button>
        <button
          type="button"
          disabled={disabled}
          onClick={() => switchMode('upload')}
          className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
            mode === 'upload'
              ? 'bg-coin-700 text-white hover:bg-coin-600'
              : 'bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-700'
          } disabled:opacity-50 disabled:pointer-events-none`}
        >
          <IconMapper name="Upload" size={14} />
          Upload image
        </button>
      </div>

      {mode === 'draw' ? (
        <div className="relative">
          <canvas
            ref={canvasRef}
            aria-label="Signature drawing area"
            className={`w-full h-40 border-2 border-dashed border-gray-300 dark:border-gray-600 rounded-xl bg-white touch-none select-none ${
              disabled ? 'opacity-60 cursor-not-allowed' : 'cursor-crosshair'
            }`}
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={endStroke}
            onPointerLeave={endStroke}
            onPointerCancel={endStroke}
          />
          {!value && (
            <div className="pointer-events-none absolute inset-0 flex items-center justify-center text-gray-400 dark:text-gray-500 text-sm">
              Sign here with your finger, mouse, or stylus
            </div>
          )}
          <button
            type="button"
            disabled={disabled}
            onClick={clearPad}
            className="mt-2 inline-flex items-center gap-1 text-xs text-gray-500 dark:text-gray-400 hover:text-coin-700 dark:hover:text-coin-300 transition-colors disabled:opacity-50 disabled:pointer-events-none"
          >
            <IconMapper name="Trash2" size={14} />
            Clear
          </button>
        </div>
      ) : (
        <div>
          <button
            type="button"
            disabled={disabled}
            onClick={() => fileInputRef.current?.click()}
            className="w-full h-40 flex flex-col items-center justify-center gap-2 border-2 border-dashed border-gray-300 dark:border-gray-600 rounded-xl bg-gray-50 dark:bg-gray-800 hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors disabled:opacity-50 disabled:pointer-events-none"
          >
            {uploadedUrl ? (
              <img src={uploadedUrl} alt="Uploaded signature" className="max-h-28 max-w-full object-contain" />
            ) : (
              <>
                <IconMapper name="Image" size={28} className="text-gray-400" />
                <span className="text-sm text-gray-500 dark:text-gray-400">Click to upload a signature image</span>
                <span className="text-xs text-gray-400 dark:text-gray-500">
                  {ACCEPTED_MIME_LABEL} · up to {MAX_UPLOAD_MB} MB
                </span>
              </>
            )}
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept={ACCEPTED_MIME_TYPES.join(',')}
            className="hidden"
            onChange={onUpload}
          />
          {uploadError && (
            <p className="mt-2 flex items-center gap-1.5 text-xs text-red-600 dark:text-red-400">
              <IconMapper name="AlertCircle" size={13} className="shrink-0" />
              {uploadError}
            </p>
          )}
        </div>
      )}

      {mode === 'draw' && value && (
        <div className="flex justify-end">
          <span className="inline-flex items-center gap-1 text-xs text-emerald-600 dark:text-emerald-400">
            <IconMapper name="CheckCircle" size={14} />
            Signature captured
          </span>
        </div>
      )}
    </div>
  );
}
