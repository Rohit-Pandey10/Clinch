import React from 'react';
import {
  MousePointer2,
  Hand,
  Type,
  Highlighter,
  PenTool,
  Square,
  Circle,
  Minus,
  MoveUpRight,
  Eraser,
  StickyNote,
  Stamp,
  Crop,
  ImagePlus,
  Signature,
  Undo2,
  Redo2,
  ZoomIn,
  ZoomOut,
  Download,
  FilePlus2,
  PanelLeft,
  PanelRight,
  FilePenLine,
  Loader2,
} from 'lucide-react';
import type { EditorTool } from '../../services/pdf/editorTypes';

interface EditorToolbarProps {
  activeTool: EditorTool;
  onSelectTool: (tool: EditorTool) => void;
  onOpenSignature: () => void;
  onInsertImage: () => void;
  canUndo: boolean;
  canRedo: boolean;
  onUndo: () => void;
  onRedo: () => void;
  zoom: number;
  onZoomChange: (zoom: number) => void;
  onFitWidth: () => void;
  onExport: () => void;
  isExporting: boolean;
  onOpenNewFile: () => void;
  showLeftRail: boolean;
  onToggleLeftRail: () => void;
  showRightRail: boolean;
  onToggleRightRail: () => void;
  fileName: string;
}

interface ToolButtonDef {
  id: EditorTool;
  label: string;
  shortcut?: string;
  icon: React.FC<{ className?: string }>;
}

const SELECT_TOOLS: ToolButtonDef[] = [
  { id: 'select', label: 'Select', shortcut: 'V', icon: MousePointer2 },
  { id: 'hand', label: 'Pan', shortcut: 'H', icon: Hand },
  { id: 'edit-text', label: 'Edit PDF Text', shortcut: 'E', icon: FilePenLine },
  { id: 'text', label: 'Add Text', shortcut: 'T', icon: Type },
];

const MARKUP_TOOLS: ToolButtonDef[] = [
  { id: 'highlight', label: 'Highlight', shortcut: 'M', icon: Highlighter },
  { id: 'draw', label: 'Draw', shortcut: 'D', icon: PenTool },
  { id: 'whiteout', label: 'Whiteout (visual cover)', shortcut: 'W', icon: Eraser },
  { id: 'note', label: 'Sticky Note', shortcut: 'N', icon: StickyNote },
  { id: 'stamp', label: 'Stamp', icon: Stamp },
];

const SHAPE_TOOLS: ToolButtonDef[] = [
  { id: 'rect', label: 'Rectangle', shortcut: 'R', icon: Square },
  { id: 'ellipse', label: 'Ellipse', shortcut: 'O', icon: Circle },
  { id: 'line', label: 'Line', shortcut: 'L', icon: Minus },
  { id: 'arrow', label: 'Arrow', shortcut: 'A', icon: MoveUpRight },
];

export const EditorToolbar: React.FC<EditorToolbarProps> = ({
  activeTool,
  onSelectTool,
  onOpenSignature,
  onInsertImage,
  canUndo,
  canRedo,
  onUndo,
  onRedo,
  zoom,
  onZoomChange,
  onFitWidth,
  onExport,
  isExporting,
  onOpenNewFile,
  showLeftRail,
  onToggleLeftRail,
  showRightRail,
  onToggleRightRail,
  fileName,
}) => {
  const renderToolBtn = (tool: ToolButtonDef) => {
    const Icon = tool.icon;
    const isActive = activeTool === tool.id;
    return (
      <button
        key={tool.id}
        type="button"
        onClick={() => onSelectTool(tool.id)}
        aria-label={tool.label}
        aria-pressed={isActive}
        title={tool.shortcut ? `${tool.label} (${tool.shortcut})` : tool.label}
        className={`h-8 w-8 rounded-control flex items-center justify-center shrink-0 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)] ${
          isActive
            ? 'bg-[var(--primary)] text-[var(--primary-fg)]'
            : 'text-[var(--text-2)] hover:text-[var(--text-1)] hover:bg-[var(--bg-hover)]'
        }`}
      >
        <Icon className="w-4 h-4 stroke-[1.8]" />
      </button>
    );
  };

  return (
    <div
      role="toolbar"
      aria-label="PDF editor tools"
      className="w-full bg-[var(--bg-sidebar)] border-b border-[var(--border)] px-2 sm:px-3 py-1.5 flex flex-wrap lg:flex-nowrap items-center justify-between gap-2 shrink-0"
    >
      {/* Left: Panel toggle, open file, Undo/Redo */}
      <div className="flex items-center gap-1 shrink-0">
        <button
          type="button"
          onClick={onToggleLeftRail}
          aria-label="Toggle pages panel"
          aria-pressed={showLeftRail}
          title="Pages panel"
          className={`h-8 w-8 rounded-control flex items-center justify-center transition-colors ${
            showLeftRail
              ? 'bg-[var(--bg-hover)] text-[var(--text-1)]'
              : 'text-[var(--text-2)] hover:text-[var(--text-1)] hover:bg-[var(--bg-hover)]'
          }`}
        >
          <PanelLeft className="w-4 h-4 stroke-[1.75]" />
        </button>

        <button
          type="button"
          onClick={onOpenNewFile}
          title={`Open another PDF (current: ${fileName})`}
          aria-label="Open another PDF"
          className="h-8 w-8 rounded-control flex items-center justify-center text-[var(--text-2)] hover:text-[var(--text-1)] hover:bg-[var(--bg-hover)] transition-colors"
        >
          <FilePlus2 className="w-4 h-4 stroke-[1.75]" />
        </button>

        <span className="h-4 w-px bg-[var(--border)] mx-0.5 shrink-0" aria-hidden="true" />

        <button
          type="button"
          onClick={onUndo}
          disabled={!canUndo}
          aria-label="Undo"
          title="Undo (⌘Z)"
          className="h-8 w-8 rounded-control flex items-center justify-center text-[var(--text-2)] hover:text-[var(--text-1)] hover:bg-[var(--bg-hover)] disabled:opacity-35 disabled:pointer-events-none transition-colors"
        >
          <Undo2 className="w-4 h-4 stroke-[1.75]" />
        </button>
        <button
          type="button"
          onClick={onRedo}
          disabled={!canRedo}
          aria-label="Redo"
          title="Redo (⌘⇧Z)"
          className="h-8 w-8 rounded-control flex items-center justify-center text-[var(--text-2)] hover:text-[var(--text-1)] hover:bg-[var(--bg-hover)] disabled:opacity-35 disabled:pointer-events-none transition-colors"
        >
          <Redo2 className="w-4 h-4 stroke-[1.75]" />
        </button>
      </div>

      {/* Center: Core Editing Tools */}
      <div className="order-last lg:order-none flex items-center gap-0.5 w-full lg:w-auto min-w-0 lg:shrink-0 overflow-x-auto bg-[var(--bg-card)] border border-[var(--border)] rounded-card p-0.5">
        {SELECT_TOOLS.map(renderToolBtn)}

        <span className="h-4 w-px bg-[var(--border)] mx-1 shrink-0" aria-hidden="true" />

        {MARKUP_TOOLS.map(renderToolBtn)}

        <span className="h-4 w-px bg-[var(--border)] mx-1 shrink-0" aria-hidden="true" />

        {SHAPE_TOOLS.map(renderToolBtn)}

        <span className="h-4 w-px bg-[var(--border)] mx-1 shrink-0" aria-hidden="true" />

        <button
          type="button"
          onClick={onOpenSignature}
          aria-label="Add Signature"
          title="Sign PDF (S)"
          className="h-8 w-8 rounded-control flex items-center justify-center shrink-0 text-[var(--text-2)] hover:text-[var(--text-1)] hover:bg-[var(--bg-hover)] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)]"
        >
          <Signature className="w-4 h-4 stroke-[1.8]" />
        </button>

        <button
          type="button"
          onClick={onInsertImage}
          aria-label="Insert Image"
          title="Insert image (I)"
          className="h-8 w-8 rounded-control flex items-center justify-center shrink-0 text-[var(--text-2)] hover:text-[var(--text-1)] hover:bg-[var(--bg-hover)] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)]"
        >
          <ImagePlus className="w-4 h-4 stroke-[1.8]" />
        </button>

        <button
          type="button"
          onClick={() => onSelectTool('crop')}
          aria-label="Crop Page"
          aria-pressed={activeTool === 'crop'}
          title="Crop page (C)"
          className={`h-8 w-8 rounded-control flex items-center justify-center shrink-0 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)] ${
            activeTool === 'crop'
              ? 'bg-[var(--primary)] text-[var(--primary-fg)]'
              : 'text-[var(--text-2)] hover:text-[var(--text-1)] hover:bg-[var(--bg-hover)]'
          }`}
        >
          <Crop className="w-4 h-4 stroke-[1.8]" />
        </button>
      </div>

      {/* Right: Zoom, Inspector toggle, Export */}
      <div className="flex items-center gap-1.5 shrink-0">
        <div className="hidden lg:flex items-center gap-0.5 bg-[var(--bg-card)] border border-[var(--border)] rounded-control px-1 h-8">
          <button
            type="button"
            onClick={() => onZoomChange(Math.max(0.4, Number((zoom - 0.15).toFixed(2))))}
            aria-label="Zoom out"
            className="w-6 h-6 rounded flex items-center justify-center text-[var(--text-2)] hover:text-[var(--text-1)] hover:bg-[var(--bg-hover)]"
          >
            <ZoomOut className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={onFitWidth}
            title="Fit page width"
            className="font-mono text-xs tabular-nums px-1.5 h-6 rounded text-[var(--text-1)] hover:bg-[var(--bg-hover)] min-w-[46px] text-center"
          >
            {Math.round(zoom * 100)}%
          </button>
          <button
            type="button"
            onClick={() => onZoomChange(Math.min(3, Number((zoom + 0.15).toFixed(2))))}
            aria-label="Zoom in"
            className="w-6 h-6 rounded flex items-center justify-center text-[var(--text-2)] hover:text-[var(--text-1)] hover:bg-[var(--bg-hover)]"
          >
            <ZoomIn className="w-3.5 h-3.5" />
          </button>
        </div>

        <button
          type="button"
          onClick={onToggleRightRail}
          aria-label="Toggle properties panel"
          aria-pressed={showRightRail}
          title="Properties panel"
          className={`h-8 w-8 rounded-control flex items-center justify-center transition-colors ${
            showRightRail
              ? 'bg-[var(--bg-hover)] text-[var(--text-1)]'
              : 'text-[var(--text-2)] hover:text-[var(--text-1)] hover:bg-[var(--bg-hover)]'
          }`}
        >
          <PanelRight className="w-4 h-4 stroke-[1.75]" />
        </button>

        <button
          type="button"
          onClick={onExport}
          disabled={isExporting}
          className="h-8 px-3 rounded-control bg-[var(--primary)] hover:bg-[var(--primary-hover)] text-[var(--primary-fg)] text-label-md font-semibold inline-flex items-center gap-1.5 shrink-0 disabled:opacity-60 transition-colors active:scale-[0.98]"
        >
          {isExporting ? (
            <>
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
              <span>Exporting…</span>
            </>
          ) : (
            <>
              <Download className="w-3.5 h-3.5" />
              <span>Export PDF</span>
            </>
          )}
        </button>
      </div>
    </div>
  );
};
