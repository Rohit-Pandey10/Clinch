import React, { useEffect, useRef, useState } from 'react';
import { X, Eraser, Upload } from 'lucide-react';
import { EDITOR_COLORS } from '../../services/pdf/editorTypes';

interface SignatureModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (dataUrl: string, mimeType: 'image/png' | 'image/jpeg', w: number, h: number) => void;
}

export const SignatureModal: React.FC<SignatureModalProps> = ({ isOpen, onClose, onSave }) => {
  const [tab, setTab] = useState<'draw' | 'type' | 'upload'>('draw');
  const [inkColor, setInkColor] = useState<string>('#181715');
  const [typedName, setTypedName] = useState('');
  const [hasDrawing, setHasDrawing] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const drawingRef = useRef(false);
  const uploadRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  const clearCanvas = () => {
    const c = canvasRef.current;
    if (!c) return;
    const ctx = c.getContext('2d');
    ctx?.clearRect(0, 0, c.width, c.height);
    setHasDrawing(false);
  };

  const getPos = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const c = canvasRef.current!;
    const rect = c.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * c.width,
      y: ((e.clientY - rect.top) / rect.height) * c.height,
    };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const c = canvasRef.current;
    if (!c) return;
    const ctx = c.getContext('2d');
    if (!ctx) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    drawingRef.current = true;
    const p = getPos(e);
    ctx.beginPath();
    ctx.moveTo(p.x, p.y);
    ctx.strokeStyle = inkColor;
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    setHasDrawing(true);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!drawingRef.current || !canvasRef.current) return;
    const ctx = canvasRef.current.getContext('2d');
    if (!ctx) return;
    const p = getPos(e);
    ctx.lineTo(p.x, p.y);
    ctx.stroke();
  };

  const handlePointerUp = () => {
    drawingRef.current = false;
  };

  const saveDrawn = () => {
    const c = canvasRef.current;
    if (!c || !hasDrawing) return;
    onSave(c.toDataURL('image/png'), 'image/png', c.width, c.height);
    clearCanvas();
    onClose();
  };

  const saveTyped = () => {
    const text = typedName.trim();
    if (!text) return;
    const c = document.createElement('canvas');
    c.width = 640;
    c.height = 180;
    const ctx = c.getContext('2d');
    if (!ctx) return;
    ctx.fillStyle = inkColor;
    ctx.font = 'italic 600 84px Georgia, "Times New Roman", serif';
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'center';
    ctx.fillText(text, c.width / 2, c.height / 2, c.width - 40);
    onSave(c.toDataURL('image/png'), 'image/png', c.width, c.height);
    setTypedName('');
    onClose();
  };

  const handleUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = String(reader.result);
      const img = new Image();
      img.onload = () => {
        const mimeType = file.type === 'image/jpeg' ? 'image/jpeg' : 'image/png';
        onSave(dataUrl, mimeType, img.naturalWidth || 400, img.naturalHeight || 160);
        onClose();
      };
      img.src = dataUrl;
    };
    reader.readAsDataURL(file);
  };

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-[110] bg-[var(--bg-overlay)] flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Create signature"
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-[480px] rounded-card bg-[var(--bg-card)] border border-[var(--border)] shadow-elevated overflow-hidden"
      >
        <div className="px-4 py-3 border-b border-[var(--border)] flex items-center justify-between">
          <h2 className="font-headline text-lg font-semibold text-[var(--text-1)]">
            Add Signature
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="w-7 h-7 rounded-control flex items-center justify-center text-[var(--text-2)] hover:text-[var(--text-1)] hover:bg-[var(--bg-hover)]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="px-4 pt-3 flex items-center gap-1 border-b border-[var(--border-subtle)]">
          {(['draw', 'type', 'upload'] as const).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setTab(t)}
              className={`px-3 py-2 text-caption font-medium border-b-2 transition-colors capitalize ${
                tab === t
                  ? 'border-[var(--primary)] text-[var(--text-1)]'
                  : 'border-transparent text-[var(--text-2)] hover:text-[var(--text-1)]'
              }`}
            >
              {t}
            </button>
          ))}
        </div>

        <div className="p-4 space-y-4">
          {tab !== 'upload' && (
            <div className="flex items-center justify-between">
              <span className="font-mono text-xs text-[var(--text-3)]">Ink color</span>
              <div className="flex items-center gap-1.5">
                {EDITOR_COLORS.slice(0, 4).map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setInkColor(c)}
                    aria-label={`Ink ${c}`}
                    className={`w-6 h-6 rounded-full border ${
                      inkColor === c
                        ? 'border-[var(--primary)] ring-2 ring-[var(--primary)]/35'
                        : 'border-[var(--border-strong)]/50'
                    }`}
                    style={{ backgroundColor: c }}
                  />
                ))}
              </div>
            </div>
          )}

          {tab === 'draw' && (
            <>
              <div className="relative rounded-control border border-dashed border-[var(--border-strong)] bg-white overflow-hidden">
                <canvas
                  ref={canvasRef}
                  width={640}
                  height={220}
                  onPointerDown={handlePointerDown}
                  onPointerMove={handlePointerMove}
                  onPointerUp={handlePointerUp}
                  onPointerCancel={handlePointerUp}
                  className="w-full h-[160px] touch-none cursor-crosshair block"
                />
                {!hasDrawing && (
                  <span
                    className="pointer-events-none absolute inset-0 flex items-center justify-center text-caption"
                    style={{ color: '#686259' }}
                  >
                    Draw your signature here
                  </span>
                )}
              </div>
              <div className="flex items-center justify-between">
                <button
                  type="button"
                  onClick={clearCanvas}
                  className="h-9 px-3 rounded-control border border-[var(--border)] text-caption text-[var(--text-2)] hover:text-[var(--text-1)] inline-flex items-center gap-1.5"
                >
                  <Eraser className="w-3.5 h-3.5" />
                  <span>Clear</span>
                </button>
                <button
                  type="button"
                  onClick={saveDrawn}
                  disabled={!hasDrawing}
                  className="h-9 px-4 rounded-control bg-[var(--primary)] hover:bg-[var(--primary-hover)] text-[var(--primary-fg)] text-label-md font-semibold disabled:opacity-40"
                >
                  Place signature
                </button>
              </div>
            </>
          )}

          {tab === 'type' && (
            <>
              <input
                type="text"
                value={typedName}
                onChange={(e) => setTypedName(e.target.value)}
                placeholder="Type your full name"
                className="w-full h-10 rounded-control border border-[var(--border)] bg-[var(--bg-card)] px-3 text-body-md text-[var(--text-1)] focus:outline-none focus:border-[var(--primary)]"
                autoFocus
              />
              <div className="h-[110px] rounded-control border border-[var(--border)] bg-white flex items-center justify-center px-4 overflow-hidden">
                <span
                  className="italic font-semibold text-4xl truncate"
                  style={{ color: inkColor, fontFamily: 'Georgia, "Times New Roman", serif' }}
                >
                  {typedName || 'Your Signature'}
                </span>
              </div>
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={saveTyped}
                  disabled={!typedName.trim()}
                  className="h-9 px-4 rounded-control bg-[var(--primary)] hover:bg-[var(--primary-hover)] text-[var(--primary-fg)] text-label-md font-semibold disabled:opacity-40"
                >
                  Place signature
                </button>
              </div>
            </>
          )}

          {tab === 'upload' && (
            <div className="py-6 text-center space-y-3">
              <input
                ref={uploadRef}
                type="file"
                accept="image/png,image/jpeg"
                onChange={handleUpload}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => uploadRef.current?.click()}
                className="h-10 px-4 rounded-control border border-[var(--border)] bg-[var(--bg-card)] hover:bg-[var(--bg-hover)] text-caption font-medium text-[var(--text-1)] inline-flex items-center gap-2"
              >
                <Upload className="w-4 h-4" />
                <span>Upload PNG or JPG signature</span>
              </button>
              <p className="text-xs text-[var(--text-3)]">
                Transparent PNG works best over document lines.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
