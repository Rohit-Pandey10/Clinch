import React from 'react';
import {
  Trash2,
  Copy,
  Bold,
  Italic,
  ArrowUp,
  ArrowDown,
  RotateCw,
  RotateCcw,
  Crop,
  Type,
  Highlighter,
  PenTool,
  Square,
  StickyNote,
  Stamp,
  Image as ImageIcon,
} from 'lucide-react';
import {
  EDITOR_COLORS,
  HIGHLIGHT_COLORS,
  STAMP_OPTIONS,
  getVisualPageSize,
  hasCrop,
  type EditorAnnotation,
  type EditorFontFamily,
  type EditorPageState,
  type EditorTool,
  type StampLabel,
} from '../../services/pdf/editorTypes';

interface EditorPropertiesProps {
  activeTool: EditorTool;
  activePage: EditorPageState | null;
  pageNumber: number;
  selectedAnnotation: EditorAnnotation | null;
  pageAnnotations: EditorAnnotation[];
  // Defaults for newly created annotations
  strokeColor: string;
  onStrokeColorChange: (c: string) => void;
  fillColor: string;
  onFillColorChange: (c: string) => void;
  strokeWidth: number;
  onStrokeWidthChange: (w: number) => void;
  fontSize: number;
  onFontSizeChange: (s: number) => void;
  fontFamily: EditorFontFamily;
  onFontFamilyChange: (f: EditorFontFamily) => void;
  activeStamp: StampLabel;
  onActiveStampChange: (label: StampLabel) => void;
  // Mutators
  onUpdateAnnotation: (id: string, patch: Partial<EditorAnnotation>) => void;
  onSelectAnnotation: (id: string) => void;
  onDeleteAnnotation: (id: string) => void;
  onDuplicateAnnotation: (id: string) => void;
  onMoveLayer: (id: string, direction: 'up' | 'down') => void;
  // Page actions
  onRotatePage: (delta: number) => void;
  onResetCrop: () => void;
  onApplyCropToAll: () => void;
  onEnterCropMode: () => void;
}

function getAnnotIcon(type: EditorAnnotation['type']) {
  switch (type) {
    case 'text':
      return Type;
    case 'highlight':
      return Highlighter;
    case 'draw':
      return PenTool;
    case 'note':
      return StickyNote;
    case 'stamp':
      return Stamp;
    case 'image':
    case 'signature':
      return ImageIcon;
    default:
      return Square;
  }
}

function getAnnotLabel(a: EditorAnnotation): string {
  if (a.type === 'text') return a.text.slice(0, 22) || 'Empty text';
  if (a.type === 'note') return a.text.slice(0, 22) || 'Sticky note';
  if (a.type === 'stamp') return a.label;
  if (a.type === 'signature') return 'Signature';
  if (a.type === 'image') return 'Image';
  if (a.type === 'whiteout') return 'Whiteout';
  if (a.type === 'highlight') return 'Highlight';
  if (a.type === 'draw') return 'Drawing';
  return a.type.charAt(0).toUpperCase() + a.type.slice(1);
}

const SwatchRow: React.FC<{
  colors: readonly string[];
  value: string;
  onChange: (c: string) => void;
  allowTransparent?: boolean;
}> = ({ colors, value, onChange, allowTransparent = false }) => (
  <div className="flex flex-wrap items-center gap-1.5">
    {allowTransparent && (
      <button
        type="button"
        onClick={() => onChange('transparent')}
        aria-label="No fill"
        title="No fill"
        className={`w-6 h-6 rounded-full border text-xs flex items-center justify-center bg-[var(--bg-inset)] ${
          value === 'transparent'
            ? 'border-[var(--primary)] ring-2 ring-[var(--primary)]/30'
            : 'border-[var(--border-strong)]/60'
        }`}
      >
        <span className="text-[var(--danger-fg)] leading-none">/</span>
      </button>
    )}
    {colors.map((c) => {
      const active = value.toLowerCase() === c.toLowerCase();
      return (
        <button
          key={c}
          type="button"
          onClick={() => onChange(c)}
          aria-label={`Color ${c}`}
          aria-pressed={active}
          className={`w-6 h-6 rounded-full border transition-transform ${
            active
              ? 'border-[var(--primary)] ring-2 ring-[var(--primary)]/35 scale-110'
              : 'border-[var(--border-strong)]/50 hover:scale-105'
          }`}
          style={{ backgroundColor: c }}
        />
      );
    })}
  </div>
);

export const EditorProperties: React.FC<EditorPropertiesProps> = ({
  activeTool,
  activePage,
  pageNumber,
  selectedAnnotation,
  pageAnnotations,
  strokeColor,
  onStrokeColorChange,
  fillColor,
  onFillColorChange,
  strokeWidth,
  onStrokeWidthChange,
  fontSize,
  onFontSizeChange,
  fontFamily,
  onFontFamilyChange,
  activeStamp,
  onActiveStampChange,
  onUpdateAnnotation,
  onSelectAnnotation,
  onDeleteAnnotation,
  onDuplicateAnnotation,
  onMoveLayer,
  onRotatePage,
  onResetCrop,
  onApplyCropToAll,
  onEnterCropMode,
}) => {
  const pageSize = activePage ? getVisualPageSize(activePage) : null;
  const pageCropped = activePage ? hasCrop(activePage.crop) : false;

  return (
    <aside
      aria-label="Properties inspector"
      className="w-[248px] shrink-0 bg-[var(--bg-sidebar)] border-l border-[var(--border)] flex flex-col min-h-0 overflow-y-auto"
    >
      <div className="px-3.5 py-2.5 border-b border-[var(--border-subtle)] shrink-0">
        <span className="font-mono text-xs uppercase tracking-[0.06em] text-[var(--text-3)]">
          {selectedAnnotation ? selectedAnnotation.type : `Page ${pageNumber}`}
        </span>
      </div>

      <div className="p-3.5 space-y-5 flex-1">
        {/* SELECTED ANNOTATION INSPECTOR */}
        {selectedAnnotation ? (
          <>
            {/* Text / Note Content */}
            {(selectedAnnotation.type === 'text' || selectedAnnotation.type === 'note') && (
              <div className="space-y-1.5">
                <label className="font-mono text-xs uppercase tracking-[0.05em] text-[var(--text-3)] block">
                  {selectedAnnotation.type === 'note' ? 'Note text' : 'Text'}
                </label>
                <textarea
                  rows={3}
                  value={selectedAnnotation.text}
                  onChange={(e) =>
                    onUpdateAnnotation(selectedAnnotation.id, { text: e.target.value })
                  }
                  className="w-full rounded-control border border-[var(--border)] bg-[var(--bg-card)] px-2.5 py-2 text-caption text-[var(--text-1)] focus:outline-none focus:border-[var(--primary)] resize-y"
                />
              </div>
            )}

            {/* Text Formatting */}
            {selectedAnnotation.type === 'text' && (
              <div className="space-y-3">
                <div className="space-y-1.5">
                  <label className="font-mono text-xs uppercase tracking-[0.05em] text-[var(--text-3)] block">
                    Font
                  </label>
                  <select
                    value={selectedAnnotation.fontFamily}
                    onChange={(e) =>
                      onUpdateAnnotation(selectedAnnotation.id, {
                        fontFamily: e.target.value as EditorFontFamily,
                      })
                    }
                    className="w-full h-9 rounded-control border border-[var(--border)] bg-[var(--bg-card)] px-2.5 text-caption text-[var(--text-1)]"
                  >
                    <option value="Helvetica">Helvetica (Sans)</option>
                    <option value="Times">Times (Serif)</option>
                    <option value="Courier">Courier (Mono)</option>
                  </select>
                </div>

                <div className="flex items-center gap-2">
                  <div className="flex-1 space-y-1">
                    <label className="font-mono text-xs text-[var(--text-3)] block">
                      Size (pt)
                    </label>
                    <input
                      type="number"
                      min={6}
                      max={120}
                      value={selectedAnnotation.fontSize}
                      onChange={(e) =>
                        onUpdateAnnotation(selectedAnnotation.id, {
                          fontSize: Math.max(6, Math.min(120, Number(e.target.value) || 14)),
                        })
                      }
                      className="w-full h-9 rounded-control border border-[var(--border)] bg-[var(--bg-card)] px-2 font-mono text-caption tabular-nums text-[var(--text-1)]"
                    />
                  </div>
                  <div className="flex items-end gap-1 pt-5">
                    <button
                      type="button"
                      onClick={() =>
                        onUpdateAnnotation(selectedAnnotation.id, {
                          bold: !selectedAnnotation.bold,
                        })
                      }
                      aria-label="Bold"
                      aria-pressed={selectedAnnotation.bold}
                      className={`w-9 h-9 rounded-control border flex items-center justify-center ${
                        selectedAnnotation.bold
                          ? 'bg-[var(--primary)] text-[var(--primary-fg)] border-[var(--primary)]'
                          : 'bg-[var(--bg-card)] text-[var(--text-2)] border-[var(--border)]'
                      }`}
                    >
                      <Bold className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        onUpdateAnnotation(selectedAnnotation.id, {
                          italic: !selectedAnnotation.italic,
                        })
                      }
                      aria-label="Italic"
                      aria-pressed={selectedAnnotation.italic}
                      className={`w-9 h-9 rounded-control border flex items-center justify-center ${
                        selectedAnnotation.italic
                          ? 'bg-[var(--primary)] text-[var(--primary-fg)] border-[var(--primary)]'
                          : 'bg-[var(--bg-card)] text-[var(--text-2)] border-[var(--border)]'
                      }`}
                    >
                      <Italic className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <span className="font-mono text-xs text-[var(--text-3)] block">Text color</span>
                  <SwatchRow
                    colors={EDITOR_COLORS}
                    value={selectedAnnotation.color}
                    onChange={(color) => onUpdateAnnotation(selectedAnnotation.id, { color })}
                  />
                </div>

                <div className="space-y-1.5">
                  <span className="font-mono text-xs text-[var(--text-3)] block">Background</span>
                  <SwatchRow
                    colors={['#FFFFFF', '#FDE047', '#F5F2EB']}
                    value={selectedAnnotation.backgroundColor || 'transparent'}
                    onChange={(backgroundColor) =>
                      onUpdateAnnotation(selectedAnnotation.id, {
                        backgroundColor:
                          backgroundColor === 'transparent' ? undefined : backgroundColor,
                      })
                    }
                    allowTransparent
                  />
                </div>
              </div>
            )}

            {/* Stamp label switcher */}
            {selectedAnnotation.type === 'stamp' && (
              <div className="space-y-2">
                <span className="font-mono text-xs uppercase tracking-[0.05em] text-[var(--text-3)] block">
                  Stamp label
                </span>
                <div className="grid grid-cols-2 gap-1.5">
                  {STAMP_OPTIONS.map((opt) => (
                    <button
                      key={opt.label}
                      type="button"
                      onClick={() =>
                        onUpdateAnnotation(selectedAnnotation.id, {
                          label: opt.label,
                          color: opt.color,
                        })
                      }
                      className={`h-8 rounded-control border font-mono text-xs font-semibold transition-colors ${
                        selectedAnnotation.label === opt.label
                          ? 'border-[var(--primary)] bg-[var(--bg-hover)] text-[var(--text-1)]'
                          : 'border-[var(--border)] bg-[var(--bg-card)] text-[var(--text-2)]'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Shape / Highlight / Stroke Colors */}
            {(selectedAnnotation.type === 'rect' ||
              selectedAnnotation.type === 'ellipse' ||
              selectedAnnotation.type === 'highlight' ||
              selectedAnnotation.type === 'whiteout') && (
              <div className="space-y-3">
                {selectedAnnotation.type !== 'whiteout' && selectedAnnotation.type !== 'highlight' && (
                  <div className="space-y-1.5">
                    <span className="font-mono text-xs text-[var(--text-3)] block">Border</span>
                    <SwatchRow
                      colors={EDITOR_COLORS}
                      value={selectedAnnotation.strokeColor}
                      onChange={(c) =>
                        onUpdateAnnotation(selectedAnnotation.id, { strokeColor: c })
                      }
                      allowTransparent
                    />
                  </div>
                )}
                <div className="space-y-1.5">
                  <span className="font-mono text-xs text-[var(--text-3)] block">Fill</span>
                  <SwatchRow
                    colors={selectedAnnotation.type === 'highlight' ? HIGHLIGHT_COLORS : EDITOR_COLORS}
                    value={selectedAnnotation.fillColor}
                    onChange={(c) =>
                      onUpdateAnnotation(selectedAnnotation.id, { fillColor: c })
                    }
                    allowTransparent={selectedAnnotation.type !== 'highlight'}
                  />
                </div>
                {selectedAnnotation.type !== 'whiteout' && selectedAnnotation.type !== 'highlight' && (
                  <div className="space-y-1">
                    <div className="flex justify-between font-mono text-xs text-[var(--text-3)]">
                      <span>Stroke width</span>
                      <span className="tabular-nums">{selectedAnnotation.strokeWidth} pt</span>
                    </div>
                    <input
                      type="range"
                      min={0.5}
                      max={12}
                      step={0.5}
                      value={selectedAnnotation.strokeWidth}
                      onChange={(e) =>
                        onUpdateAnnotation(selectedAnnotation.id, {
                          strokeWidth: Number(e.target.value),
                        })
                      }
                      className="w-full accent-[var(--primary)]"
                    />
                  </div>
                )}
              </div>
            )}

            {/* Line / Arrow / Freehand */}
            {(selectedAnnotation.type === 'line' ||
              selectedAnnotation.type === 'arrow' ||
              selectedAnnotation.type === 'draw') && (
              <div className="space-y-3">
                <div className="space-y-1.5">
                  <span className="font-mono text-xs text-[var(--text-3)] block">Stroke color</span>
                  <SwatchRow
                    colors={EDITOR_COLORS}
                    value={selectedAnnotation.strokeColor}
                    onChange={(c) =>
                      onUpdateAnnotation(selectedAnnotation.id, { strokeColor: c })
                    }
                  />
                </div>
                <div className="space-y-1">
                  <div className="flex justify-between font-mono text-xs text-[var(--text-3)]">
                    <span>Thickness</span>
                    <span className="tabular-nums">{selectedAnnotation.strokeWidth} pt</span>
                  </div>
                  <input
                    type="range"
                    min={1}
                    max={14}
                    step={0.5}
                    value={selectedAnnotation.strokeWidth}
                    onChange={(e) =>
                      onUpdateAnnotation(selectedAnnotation.id, {
                        strokeWidth: Number(e.target.value),
                      })
                    }
                    className="w-full accent-[var(--primary)]"
                  />
                </div>
              </div>
            )}

            {/* Sticky Note color */}
            {selectedAnnotation.type === 'note' && (
              <div className="space-y-1.5">
                <span className="font-mono text-xs text-[var(--text-3)] block">Pin color</span>
                <SwatchRow
                  colors={HIGHLIGHT_COLORS}
                  value={selectedAnnotation.color}
                  onChange={(color) => onUpdateAnnotation(selectedAnnotation.id, { color })}
                />
              </div>
            )}

            {/* Opacity */}
            <div className="space-y-1">
              <div className="flex justify-between font-mono text-xs text-[var(--text-3)]">
                <span>Opacity</span>
                <span className="tabular-nums">{Math.round(selectedAnnotation.opacity * 100)}%</span>
              </div>
              <input
                type="range"
                min={0.1}
                max={1}
                step={0.05}
                value={selectedAnnotation.opacity}
                onChange={(e) =>
                  onUpdateAnnotation(selectedAnnotation.id, {
                    opacity: Number(e.target.value),
                  })
                }
                className="w-full accent-[var(--primary)]"
              />
            </div>

            {/* Layer & actions */}
            <div className="pt-3 border-t border-[var(--border-subtle)] grid grid-cols-2 gap-1.5">
              <button
                type="button"
                onClick={() => onMoveLayer(selectedAnnotation.id, 'up')}
                className="h-8 rounded-control border border-[var(--border)] bg-[var(--bg-card)] hover:bg-[var(--bg-hover)] text-xs text-[var(--text-1)] inline-flex items-center justify-center gap-1"
              >
                <ArrowUp className="w-3.5 h-3.5" />
                <span>Forward</span>
              </button>
              <button
                type="button"
                onClick={() => onMoveLayer(selectedAnnotation.id, 'down')}
                className="h-8 rounded-control border border-[var(--border)] bg-[var(--bg-card)] hover:bg-[var(--bg-hover)] text-xs text-[var(--text-1)] inline-flex items-center justify-center gap-1"
              >
                <ArrowDown className="w-3.5 h-3.5" />
                <span>Back</span>
              </button>
              <button
                type="button"
                onClick={() => onDuplicateAnnotation(selectedAnnotation.id)}
                className="h-8 rounded-control border border-[var(--border)] bg-[var(--bg-card)] hover:bg-[var(--bg-hover)] text-xs text-[var(--text-1)] inline-flex items-center justify-center gap-1"
              >
                <Copy className="w-3.5 h-3.5" />
                <span>Duplicate</span>
              </button>
              <button
                type="button"
                onClick={() => onDeleteAnnotation(selectedAnnotation.id)}
                className="h-8 rounded-control border border-[var(--danger-fg)]/30 bg-[var(--danger-bg)] text-xs text-[var(--danger-fg)] inline-flex items-center justify-center gap-1 font-medium"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Delete</span>
              </button>
            </div>
          </>
        ) : (
          /* NO SELECTION: TOOL DEFAULTS + PAGE CONTROLS */
          <>
            {/* Active Tool Quick Options */}
            {(activeTool === 'text' || activeTool === 'edit-text') && (
              <div className="space-y-3 pb-4 border-b border-[var(--border-subtle)]">
                <span className="font-mono text-xs uppercase tracking-[0.05em] text-[var(--text-3)] block">
                  New text style
                </span>
                <select
                  value={fontFamily}
                  onChange={(e) => onFontFamilyChange(e.target.value as EditorFontFamily)}
                  className="w-full h-9 rounded-control border border-[var(--border)] bg-[var(--bg-card)] px-2.5 text-caption text-[var(--text-1)]"
                >
                  <option value="Helvetica">Helvetica (Sans)</option>
                  <option value="Times">Times (Serif)</option>
                  <option value="Courier">Courier (Mono)</option>
                </select>
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-xs text-[var(--text-3)]">Size</span>
                  <input
                    type="number"
                    min={6}
                    max={120}
                    value={fontSize}
                    onChange={(e) => onFontSizeChange(Math.max(6, Math.min(120, Number(e.target.value) || 14)))}
                    className="w-20 h-8 rounded-control border border-[var(--border)] bg-[var(--bg-card)] px-2 font-mono text-caption tabular-nums text-[var(--text-1)]"
                  />
                </div>
                <SwatchRow colors={EDITOR_COLORS} value={strokeColor} onChange={onStrokeColorChange} />
              </div>
            )}

            {activeTool === 'stamp' && (
              <div className="space-y-2 pb-4 border-b border-[var(--border-subtle)]">
                <span className="font-mono text-xs uppercase tracking-[0.05em] text-[var(--text-3)] block">
                  Stamp to place
                </span>
                <div className="grid grid-cols-2 gap-1.5">
                  {STAMP_OPTIONS.map((opt) => (
                    <button
                      key={opt.label}
                      type="button"
                      onClick={() => onActiveStampChange(opt.label)}
                      className={`h-8 rounded-control border font-mono text-xs font-semibold ${
                        activeStamp === opt.label
                          ? 'border-[var(--primary)] bg-[var(--bg-hover)] text-[var(--text-1)]'
                          : 'border-[var(--border)] bg-[var(--bg-card)] text-[var(--text-2)]'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {(activeTool === 'draw' ||
              activeTool === 'rect' ||
              activeTool === 'ellipse' ||
              activeTool === 'line' ||
              activeTool === 'arrow' ||
              activeTool === 'highlight') && (
              <div className="space-y-3 pb-4 border-b border-[var(--border-subtle)]">
                <span className="font-mono text-xs uppercase tracking-[0.05em] text-[var(--text-3)] block">
                  {activeTool === 'highlight' ? 'Highlight color' : 'Drawing style'}
                </span>
                <SwatchRow
                  colors={activeTool === 'highlight' ? HIGHLIGHT_COLORS : EDITOR_COLORS}
                  value={activeTool === 'highlight' ? fillColor : strokeColor}
                  onChange={activeTool === 'highlight' ? onFillColorChange : onStrokeColorChange}
                />
                {activeTool !== 'highlight' && (
                  <div className="space-y-1">
                    <div className="flex justify-between font-mono text-xs text-[var(--text-3)]">
                      <span>Stroke</span>
                      <span className="tabular-nums">{strokeWidth} pt</span>
                    </div>
                    <input
                      type="range"
                      min={1}
                      max={12}
                      step={0.5}
                      value={strokeWidth}
                      onChange={(e) => onStrokeWidthChange(Number(e.target.value))}
                      className="w-full accent-[var(--primary)]"
                    />
                  </div>
                )}
              </div>
            )}

            {/* Page Info & Controls */}
            {pageSize && (
              <div className="space-y-3">
                <div className="flex items-center justify-between text-caption">
                  <span className="text-[var(--text-2)]">Size</span>
                  <span className="font-mono text-xs text-[var(--text-1)] tabular-nums">
                    {Math.round(pageSize.width)} × {Math.round(pageSize.height)} pt
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    onClick={() => onRotatePage(-90)}
                    className="h-8 rounded-control border border-[var(--border)] bg-[var(--bg-card)] hover:bg-[var(--bg-hover)] text-xs text-[var(--text-1)] inline-flex items-center justify-center gap-1"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>Left 90°</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onRotatePage(90)}
                    className="h-8 rounded-control border border-[var(--border)] bg-[var(--bg-card)] hover:bg-[var(--bg-hover)] text-xs text-[var(--text-1)] inline-flex items-center justify-center gap-1"
                  >
                    <RotateCw className="w-3.5 h-3.5" />
                    <span>Right 90°</span>
                  </button>
                </div>

                <button
                  type="button"
                  onClick={onEnterCropMode}
                  className="w-full h-8 rounded-control border border-[var(--border)] bg-[var(--bg-card)] hover:bg-[var(--bg-hover)] text-xs font-medium text-[var(--text-1)] inline-flex items-center justify-center gap-1.5"
                >
                  <Crop className="w-3.5 h-3.5 text-[var(--text-2)]" />
                  <span>{pageCropped ? 'Adjust crop box' : 'Crop this page'}</span>
                </button>

                {pageCropped && (
                  <div className="grid grid-cols-2 gap-1.5">
                    <button
                      type="button"
                      onClick={onApplyCropToAll}
                      className="h-8 rounded-control border border-[var(--border)] bg-[var(--bg-card)] hover:bg-[var(--bg-hover)] text-xs text-[var(--text-1)]"
                    >
                      Crop all
                    </button>
                    <button
                      type="button"
                      onClick={onResetCrop}
                      className="h-8 rounded-control border border-[var(--border)] bg-[var(--bg-card)] hover:bg-[var(--bg-hover)] text-xs text-[var(--text-2)]"
                    >
                      Reset crop
                    </button>
                  </div>
                )}
              </div>
            )}

            {/* Objects on current page */}
            <div className="pt-3 border-t border-[var(--border-subtle)] space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-mono text-xs uppercase tracking-[0.05em] text-[var(--text-3)]">
                  Page edits
                </span>
                <span className="font-mono text-xs text-[var(--text-3)] tabular-nums">
                  {pageAnnotations.length}
                </span>
              </div>

              {pageAnnotations.length === 0 ? (
                <p className="text-xs text-[var(--text-3)] leading-relaxed">
                  Click a tool above and click or drag on the page. Select any item to edit or remove it.
                </p>
              ) : (
                <div className="space-y-1">
                  {pageAnnotations.map((a) => {
                    const Icon = getAnnotIcon(a.type);
                    return (
                      <div
                        key={a.id}
                        onClick={() => onSelectAnnotation(a.id)}
                        className="flex items-center justify-between gap-2 px-2 py-1.5 rounded-control hover:bg-[var(--bg-hover)] cursor-pointer text-xs text-[var(--text-1)]"
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <Icon className="w-3.5 h-3.5 text-[var(--text-3)] shrink-0" />
                          <span className="truncate">{getAnnotLabel(a)}</span>
                        </div>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onDeleteAnnotation(a.id);
                          }}
                          aria-label="Remove item"
                          className="text-[var(--text-3)] hover:text-[var(--danger-fg)] p-0.5 shrink-0"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </>
        )}
      </div>
    </aside>
  );
};
