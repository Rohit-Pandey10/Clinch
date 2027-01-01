import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import type { PDFDocumentProxy } from 'pdfjs-dist';
import {
  FilePlus2,
  StickyNote,
  Check,
  X,
  RotateCcw,
} from 'lucide-react';
import { pdfjsLib } from '../services/pdf/pdfjsConfig';
import { FileDropzone } from '../components/upload/FileDropzone';
import { EditorToolbar } from '../components/editor/EditorToolbar';
import { EditorThumbnails } from '../components/editor/EditorThumbnails';
import { EditorProperties } from '../components/editor/EditorProperties';
import { SignatureModal } from '../components/editor/SignatureModal';
import {
  clampCropInsets,
  createBlankPdfBytes,
  deletePageState,
  duplicatePageState,
  exportEditedPDF,
  insertBlankPageAfter,
  loadPdfPageStates,
  reorderPageStates,
  rotatePageState,
} from '../services/pdf/editorEngine';
import {
  createEditorId,
  EMPTY_CROP,
  getVisualPageSize,
  hasCrop,
  STAMP_OPTIONS,
  type CropInsets,
  type EditorAnnotation,
  type EditorFontFamily,
  type EditorPageState,
  type EditorSnapshot,
  type EditorSourceDoc,
  type EditorTool,
  type StampLabel,
} from '../services/pdf/editorTypes';
import { downloadFile } from '../utils/download';
import { readFileBytes } from '../utils/readFile';

interface ExtractedTextBox {
  id: string;
  text: string;
  x: number;
  y: number;
  width: number;
  height: number;
  fontSizePt: number;
}

type DragState =
  | {
      kind: 'move';
      id: string;
      startX: number;
      startY: number;
      origX: number;
      origY: number;
      origX1?: number;
      origY1?: number;
      origX2?: number;
      origY2?: number;
      origPoints?: Array<{ x: number; y: number }>;
    }
  | {
      kind: 'resize';
      id: string;
      corner: 'nw' | 'ne' | 'sw' | 'se';
      origX: number;
      origY: number;
      origW: number;
      origH: number;
    }
  | {
      kind: 'create-shape';
      startX: number;
      startY: number;
      curX: number;
      curY: number;
      tool: 'rect' | 'ellipse' | 'line' | 'arrow' | 'highlight' | 'whiteout';
    }
  | {
      kind: 'draw';
      points: Array<{ x: number; y: number }>;
    }
  | {
      kind: 'crop-edge';
      edge: 'top' | 'right' | 'bottom' | 'left';
    }
  | {
      kind: 'pan';
      startClientX: number;
      startClientY: number;
      origScrollLeft: number;
      origScrollTop: number;
    };

const MAX_HISTORY = 50;

export const PDFEditor: React.FC = () => {
  const location = useLocation();
  const [sourceDocs, setSourceDocs] = useState<EditorSourceDoc[]>([]);
  const [pdfDocs, setPdfDocs] = useState<PDFDocumentProxy[]>([]);
  const [pages, setPages] = useState<EditorPageState[]>([]);
  const [annotations, setAnnotations] = useState<EditorAnnotation[]>([]);
  const [activePageId, setActivePageId] = useState<string>('');
  const [activeTool, setActiveTool] = useState<EditorTool>('select');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [editingTextId, setEditingTextId] = useState<string | null>(null);
  const [zoom, setZoom] = useState<number>(1.15);
  const [showLeftRail, setShowLeftRail] = useState<boolean>(() => window.innerWidth >= 1024);
  const [showRightRail, setShowRightRail] = useState<boolean>(() => window.innerWidth >= 1024);
  const [isSignatureOpen, setIsSignatureOpen] = useState<boolean>(false);
  const [isExporting, setIsExporting] = useState<boolean>(false);
  const [statusToast, setStatusToast] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(false);

  // Tool defaults
  const [strokeColor, setStrokeColor] = useState<string>('#181715');
  const [fillColor, setFillColor] = useState<string>('#FDE047');
  const [strokeWidth, setStrokeWidth] = useState<number>(2);
  const [fontSize, setFontSize] = useState<number>(14);
  const [fontFamily, setFontFamily] = useState<EditorFontFamily>('Helvetica');
  const [activeStamp, setActiveStamp] = useState<StampLabel>('APPROVED');

  // Existing PDF text overlay boxes (for Acrobat-style "Edit PDF Text")
  const [textBoxes, setTextBoxes] = useState<ExtractedTextBox[]>([]);

  // Undo / Redo stacks
  const [historyPast, setHistoryPast] = useState<EditorSnapshot[]>([]);
  const [historyFuture, setHistoryFuture] = useState<EditorSnapshot[]>([]);
  const clipboardRef = useRef<EditorAnnotation | null>(null);

  // Refs for DOM & drag interaction
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const editingTextRef = useRef<HTMLTextAreaElement>(null);
  const pageSurfaceRef = useRef<HTMLDivElement>(null);
  const viewportRef = useRef<HTMLDivElement>(null);
  const imageInputRef = useRef<HTMLInputElement>(null);
  const insertPdfInputRef = useRef<HTMLInputElement>(null);
  const openNewPdfInputRef = useRef<HTMLInputElement>(null);
  const [dragState, setDragState] = useState<DragState | null>(null);

  const pdfDocsRef = useRef(pdfDocs);
  const openRequestRef = useRef(0);
  const cleanupTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const consumedInitialFilesRef = useRef(false);
  const pagesRef = useRef(pages);
  const annotationsRef = useRef(annotations);
  pdfDocsRef.current = pdfDocs;
  pagesRef.current = pages;
  annotationsRef.current = annotations;

  const toast = useCallback((msg: string) => {
    setStatusToast(msg);
    window.setTimeout(() => {
      setStatusToast((prev) => (prev === msg ? null : prev));
    }, 2400);
  }, []);

  const pushHistory = useCallback(() => {
    const snap: EditorSnapshot = {
      pages: pagesRef.current.map((p) => ({ ...p, crop: { ...p.crop } })),
      annotations: annotationsRef.current.map((a) => ({ ...a })),
    };
    setHistoryPast((prev) => [...prev.slice(-MAX_HISTORY + 1), snap]);
    setHistoryFuture([]);
  }, []);

  const handleUndo = useCallback(() => {
    const previous = historyPast[historyPast.length - 1];
    if (!previous) return;
    const current: EditorSnapshot = {
      pages: pagesRef.current,
      annotations: annotationsRef.current,
    };
    setHistoryPast(historyPast.slice(0, -1));
    setHistoryFuture(future => [current, ...future].slice(0, MAX_HISTORY));
    setPages(previous.pages);
    setAnnotations(previous.annotations);
    setSelectedId(null);
    setEditingTextId(null);
    if (!previous.pages.some(p => p.id === activePageId)) setActivePageId(previous.pages[0]?.id || '');
  }, [activePageId, historyPast]);

  const handleRedo = useCallback(() => {
    const next = historyFuture[0];
    if (!next) return;
    const current: EditorSnapshot = {
      pages: pagesRef.current,
      annotations: annotationsRef.current,
    };
    setHistoryFuture(historyFuture.slice(1));
    setHistoryPast(past => [...past, current].slice(-MAX_HISTORY));
    setPages(next.pages);
    setAnnotations(next.annotations);
    setSelectedId(null);
    setEditingTextId(null);
    if (!next.pages.some(p => p.id === activePageId)) setActivePageId(next.pages[0]?.id || '');
  }, [activePageId, historyFuture]);

  const activePageIndex = useMemo(
    () => Math.max(0, pages.findIndex((p) => p.id === activePageId)),
    [pages, activePageId]
  );
  const activePage = pages[activePageIndex] || null;
  const pageAnnotations = useMemo(
    () =>
      annotations
        .filter((a) => a.pageId === activePageId)
        .sort((a, b) => a.zIndex - b.zIndex),
    [annotations, activePageId]
  );
  const selectedAnnotation = useMemo(
    () => annotations.find((a) => a.id === selectedId) || null,
    [annotations, selectedId]
  );
  const annotationCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const a of annotations) {
      counts[a.pageId] = (counts[a.pageId] || 0) + 1;
    }
    return counts;
  }, [annotations]);

  useEffect(() => {
    if (cleanupTimerRef.current) clearTimeout(cleanupTimerRef.current);
    return () => {
      cleanupTimerRef.current = setTimeout(() => {
        openRequestRef.current += 1;
        pdfDocsRef.current.forEach(doc => { void doc.destroy().catch(() => {}); });
      }, 0);
    };
  }, []);

  useEffect(() => {
    if (!historyPast.length) return;
    const warn = (event: BeforeUnloadEvent) => { event.preventDefault(); event.returnValue = ''; };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [historyPast.length]);

  const openPdfBytes = useCallback(async (bytes: Uint8Array, name: string) => {
    const request = ++openRequestRef.current;
    setIsLoading(true);
    setErrorMsg(null);
    try {
      const task = pdfjsLib.getDocument({ data: bytes.slice() });
      const proxy = await task.promise;
      const loadedPages = await loadPdfPageStates(bytes, 0);
      if (loadedPages.length === 0) throw new Error('PDF contains no pages.');

      if (request !== openRequestRef.current) {
        await proxy.destroy();
        return;
      }
      // Clean up previous pdfjs proxies
      pdfDocsRef.current.forEach((d) => {
        try {
          d.destroy();
        } catch {
          // noop
        }
      });

      setSourceDocs([{ id: createEditorId('doc'), name, bytes }]);
      setPdfDocs([proxy]);
      setPages(loadedPages);
      if (window.innerWidth < 768) {
        setZoom(Math.max(0.1, Math.min(1.15, (window.innerWidth - 24) / getVisualPageSize(loadedPages[0]).width)));
      }
      setAnnotations([]);
      setActivePageId(loadedPages[0].id);
      setSelectedId(null);
      setEditingTextId(null);
      setHistoryPast([]);
      setHistoryFuture([]);
      setActiveTool('select');
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : 'Could not open this PDF. If it is password-protected, unlock it first.'
      );
    } finally {
      setIsLoading(false);
    }
  }, []);

  const handleOpenFiles = useCallback(async (files: File[]) => {
    const file = files[0];
    if (!file) return;
    if (historyPast.length && !window.confirm('Open another PDF? Unsaved edits will be discarded.')) return;
    if (file.size > 500 * 1024 * 1024) {
      setErrorMsg('This editor supports PDF files up to 500 MB.');
      return;
    }
    try {
      const bytes = await readFileBytes(file);
      await openPdfBytes(bytes, file.name);
    } catch {
      setErrorMsg('Could not read this file. Please try again.');
    }
  }, [openPdfBytes, historyPast.length]);

  const handleCreateBlank = useCallback(async () => {
    const bytes = await createBlankPdfBytes(612, 792);
    await openPdfBytes(bytes, 'Untitled.pdf');
    toast('Created blank US Letter PDF');
  }, [openPdfBytes, toast]);

  // Accept initial files routed from Home dropzone
  useEffect(() => {
    const state = location.state as { initialFiles?: File[] } | null;
    if (state?.initialFiles?.length && !consumedInitialFilesRef.current) {
      consumedInitialFilesRef.current = true;
      void handleOpenFiles(state.initialFiles);
      window.history.replaceState({}, document.title);
    }
  }, [location.state, handleOpenFiles]);

  // Collapse rails by default on narrower viewports
  useEffect(() => {
    if (window.innerWidth < 1024) {
      setShowLeftRail(false);
      setShowRightRail(false);
    }
  }, []);

  // Insert pages from another PDF into the active workspace
  const handleInsertPdfFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const bytes = await readFileBytes(file);
      const task = pdfjsLib.getDocument({ data: bytes.slice() });
      const proxy = await task.promise;
      const newDocIndex = sourceDocs.length;
      const extraPages = await loadPdfPageStates(bytes, newDocIndex);
      pushHistory();
      setSourceDocs((prev) => [...prev, { id: createEditorId('doc'), name: file.name, bytes }]);
      setPdfDocs((prev) => [...prev, proxy]);
      setPages((prev) => [...prev, ...extraPages]);
      if (extraPages[0]) setActivePageId(extraPages[0].id);
      toast(`Inserted ${extraPages.length} page${extraPages.length === 1 ? '' : 's'} from ${file.name}`);
    } catch {
      setErrorMsg('Could not insert that PDF. Make sure it is valid and unlocked.');
    }
  };

  // Fit active page width inside viewport
  const handleFitWidth = useCallback(() => {
    if (!viewportRef.current || !activePage) return;
    const size = getVisualPageSize(activePage);
    const available = Math.max(1, viewportRef.current.clientWidth - 24);
    const fit = Math.max(0.1, Math.min(2.2, Number((available / size.width).toFixed(2))));
    setZoom(fit);
  }, [activePage]);

  // Render active page to canvas via pdfjs-dist
  useEffect(() => {
    let cancelled = false;
    const canvas = canvasRef.current;
    if (!canvas || !activePage) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const size = getVisualPageSize(activePage);
    const cssW = Math.round(size.width * zoom);
    const cssH = Math.round(size.height * zoom);
    const dpr = Math.min(
      2, window.devicePixelRatio || 1,
      16384 / Math.max(1, cssW), 16384 / Math.max(1, cssH),
      Math.sqrt(16_000_000 / Math.max(1, cssW * cssH))
    );

    canvas.width = Math.round(cssW * dpr);
    canvas.height = Math.round(cssH * dpr);
    canvas.style.width = `${cssW}px`;
    canvas.style.height = `${cssH}px`;

    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    if (activePage.kind === 'blank' || activePage.sourceDocIndex < 0) return;
    const doc = pdfDocs[activePage.sourceDocIndex];
    if (!doc) return;

    let renderTask: { cancel: () => void; promise: Promise<void> } | null = null;
    doc
      .getPage(activePage.sourcePageIndex + 1)
      .then((pdfPage) => {
        if (cancelled) return;
        const baseVp = pdfPage.getViewport({ scale: 1 });
        const totalRot = (baseVp.rotation + activePage.rotationDelta) % 360;
        const vp = pdfPage.getViewport({ scale: zoom * dpr, rotation: totalRot });
        renderTask = pdfPage.render({ canvasContext: ctx, viewport: vp });
        return renderTask.promise;
      })
      .catch(() => {
        // Ignore cancelled render tasks
      });

    return () => {
      cancelled = true;
      try {
        renderTask?.cancel();
      } catch {
        // noop
      }
    };
  }, [activePage, pdfDocs, zoom]);

  // Extract existing PDF text lines when "Edit PDF Text" mode is active
  useEffect(() => {
    if (activeTool !== 'edit-text' || !activePage || activePage.kind === 'blank') {
      setTextBoxes([]);
      return;
    }
    const doc = pdfDocs[activePage.sourceDocIndex];
    if (!doc) return;
    let cancelled = false;

    doc
      .getPage(activePage.sourcePageIndex + 1)
      .then(async (pdfPage) => {
        const baseVp = pdfPage.getViewport({ scale: 1 });
        const totalRot = (baseVp.rotation + activePage.rotationDelta) % 360;
        const vp = pdfPage.getViewport({ scale: 1, rotation: totalRot });
        const tc = await pdfPage.getTextContent();
        if (cancelled) return;

        const boxes: ExtractedTextBox[] = [];
        for (const item of tc.items as Array<{ str?: string; transform?: number[]; width?: number; height?: number }>) {
          const str = (item.str || '').trim();
          if (!str || !item.transform) continue;
          const tx = pdfjsLib.Util.transform(vp.transform, item.transform);
          const fontHeight = Math.max(6, Math.hypot(tx[2], tx[3]) || item.height || 12);
          const x = tx[4] / vp.width;
          const y = (tx[5] - fontHeight * 0.88) / vp.height;
          const w = Math.max(0.03, (item.width || str.length * fontHeight * 0.5) / vp.width);
          const h = Math.max(0.015, (fontHeight * 1.25) / vp.height);
          if (x < 0 || y < 0 || x > 1 || y > 1) continue;
          boxes.push({
            id: createEditorId('txtbox'),
            text: str,
            x: Math.max(0, x - 0.002),
            y: Math.max(0, y - 0.002),
            width: Math.min(1 - x, w + 0.01),
            height: Math.min(1 - y, h + 0.004),
            fontSizePt: Math.round(fontHeight),
          });
        }
        setTextBoxes(boxes);
      })
      .catch(() => {
        setTextBoxes([]);
      });

    return () => {
      cancelled = true;
    };
  }, [activeTool, activePage, pdfDocs]);

  const addAnnotation = useCallback((annot: EditorAnnotation, select = true) => {
    pushHistory();
    setAnnotations((prev) => [...prev, annot]);
    if (select) setSelectedId(annot.id);
  }, [pushHistory]);

  const updateAnnotation = useCallback((id: string, patch: Partial<EditorAnnotation>) => {
    setAnnotations((prev) =>
      prev.map((a) => (a.id === id ? ({ ...a, ...patch } as EditorAnnotation) : a))
    );
  }, []);

  const deleteAnnotation = useCallback((id: string) => {
    pushHistory();
    setAnnotations((prev) => prev.filter((a) => a.id !== id));
    setSelectedId((prev) => (prev === id ? null : prev));
    setEditingTextId((prev) => (prev === id ? null : prev));
  }, [pushHistory]);

  const duplicateAnnotation = useCallback((id: string) => {
    const src = annotationsRef.current.find((a) => a.id === id);
    if (!src) return;
    const copy: EditorAnnotation = {
      ...src,
      id: createEditorId(src.type),
      x: Math.min(0.92, src.x + 0.025),
      y: Math.min(0.92, src.y + 0.025),
      zIndex: Date.now(),
      ...(src.type === 'line' || src.type === 'arrow'
        ? { x1: src.x1 + 0.025, y1: src.y1 + 0.025, x2: src.x2 + 0.025, y2: src.y2 + 0.025 }
        : {}),
      ...(src.type === 'draw'
        ? { points: src.points.map((pt) => ({ x: pt.x + 0.025, y: pt.y + 0.025 })) }
        : {}),
    };
    addAnnotation(copy, true);
  }, [addAnnotation]);

  const moveLayer = useCallback((id: string, direction: 'up' | 'down') => {
    pushHistory();
    setAnnotations((prev) => {
      const idx = prev.findIndex((a) => a.id === id);
      if (idx === -1) return prev;
      const target = prev[idx];
      const delta = direction === 'up' ? 1 : -1;
      return prev.map((a) =>
        a.id === id ? { ...a, zIndex: target.zIndex + delta * 10 } : a
      );
    });
  }, [pushHistory]);

  const getNormPoint = (e: React.PointerEvent): { x: number; y: number } => {
    const rect = pageSurfaceRef.current!.getBoundingClientRect();
    return {
      x: Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width)),
      y: Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height)),
    };
  };

  const handleSurfacePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!activePage) return;
    if (activeTool === 'hand' && viewportRef.current) {
      setDragState({
        kind: 'pan',
        startClientX: e.clientX,
        startClientY: e.clientY,
        origScrollLeft: viewportRef.current.scrollLeft,
        origScrollTop: viewportRef.current.scrollTop,
      });
      e.currentTarget.setPointerCapture(e.pointerId);
      return;
    }

    if (activeTool === 'select' || activeTool === 'crop' || activeTool === 'edit-text') {
      setSelectedId(null);
      setEditingTextId(null);
      return;
    }

    const pt = getNormPoint(e);

    if (activeTool === 'text') {
      e.preventDefault();
      const id = createEditorId('text');
      addAnnotation({
        id,
        pageId: activePage.id,
        type: 'text',
        x: Math.min(0.75, pt.x),
        y: Math.min(0.9, pt.y),
        width: 0.28,
        height: 0.06,
        opacity: 1,
        zIndex: annotationsRef.current.length + 1,
        text: 'Type here',
        fontSize,
        fontFamily,
        bold: false,
        italic: false,
        color: strokeColor === '#FFFFFF' ? '#181715' : strokeColor,
      });
      setEditingTextId(id);
      setActiveTool('select');
      return;
    }

    if (activeTool === 'note') {
      const id = createEditorId('note');
      addAnnotation({
        id,
        pageId: activePage.id,
        type: 'note',
        x: Math.min(0.94, pt.x),
        y: Math.min(0.94, pt.y),
        width: 0.04,
        height: 0.04,
        opacity: 1,
        zIndex: annotationsRef.current.length + 1,
        text: 'Review note',
        color: '#FDE047',
      });
      setShowRightRail(true);
      setActiveTool('select');
      return;
    }

    if (activeTool === 'stamp') {
      const opt = STAMP_OPTIONS.find((s) => s.label === activeStamp) || STAMP_OPTIONS[0];
      addAnnotation({
        id: createEditorId('stamp'),
        pageId: activePage.id,
        type: 'stamp',
        x: Math.max(0.02, Math.min(0.72, pt.x - 0.12)),
        y: Math.max(0.02, Math.min(0.9, pt.y - 0.03)),
        width: 0.24,
        height: 0.06,
        opacity: 0.9,
        zIndex: annotationsRef.current.length + 1,
        label: opt.label,
        color: opt.color,
      });
      setActiveTool('select');
      return;
    }

    if (activeTool === 'draw') {
      e.currentTarget.setPointerCapture(e.pointerId);
      setDragState({ kind: 'draw', points: [pt] });
      return;
    }

    if (
      activeTool === 'rect' ||
      activeTool === 'ellipse' ||
      activeTool === 'line' ||
      activeTool === 'arrow' ||
      activeTool === 'highlight' ||
      activeTool === 'whiteout'
    ) {
      e.currentTarget.setPointerCapture(e.pointerId);
      setDragState({
        kind: 'create-shape',
        startX: pt.x,
        startY: pt.y,
        curX: pt.x,
        curY: pt.y,
        tool: activeTool,
      });
    }
  };

  const handleSurfacePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragState || !activePage) return;

    if (dragState.kind === 'pan' && viewportRef.current) {
      viewportRef.current.scrollLeft = dragState.origScrollLeft - (e.clientX - dragState.startClientX);
      viewportRef.current.scrollTop = dragState.origScrollTop - (e.clientY - dragState.startClientY);
      return;
    }

    const pt = getNormPoint(e);

    if (dragState.kind === 'draw') {
      setDragState({ ...dragState, points: [...dragState.points, pt] });
      return;
    }

    if (dragState.kind === 'create-shape') {
      setDragState({ ...dragState, curX: pt.x, curY: pt.y });
      return;
    }

    if (dragState.kind === 'move') {
      const dx = pt.x - dragState.startX;
      const dy = pt.y - dragState.startY;
      setAnnotations((prev) =>
        prev.map((a) => {
          if (a.id !== dragState.id) return a;
          if ((a.type === 'line' || a.type === 'arrow') && dragState.origX1 !== undefined) {
            return {
              ...a,
              x: dragState.origX + dx,
              y: dragState.origY + dy,
              x1: dragState.origX1! + dx,
              y1: dragState.origY1! + dy,
              x2: dragState.origX2! + dx,
              y2: dragState.origY2! + dy,
            };
          }
          if (a.type === 'draw' && dragState.origPoints) {
            return {
              ...a,
              x: dragState.origX + dx,
              y: dragState.origY + dy,
              points: dragState.origPoints.map((p) => ({ x: p.x + dx, y: p.y + dy })),
            };
          }
          return {
            ...a,
            x: Math.max(0, Math.min(1 - a.width, dragState.origX + dx)),
            y: Math.max(0, Math.min(1 - a.height, dragState.origY + dy)),
          };
        })
      );
      return;
    }

    if (dragState.kind === 'resize') {
      setAnnotations((prev) =>
        prev.map((a) => {
          if (a.id !== dragState.id) return a;
          let x = dragState.origX;
          let y = dragState.origY;
          let w = dragState.origW;
          let h = dragState.origH;
          if (dragState.corner.includes('e')) w = Math.max(0.03, pt.x - x);
          if (dragState.corner.includes('s')) h = Math.max(0.02, pt.y - y);
          if (dragState.corner.includes('w')) {
            const right = x + w;
            x = Math.min(right - 0.03, pt.x);
            w = right - x;
          }
          if (dragState.corner.includes('n')) {
            const bottom = y + h;
            y = Math.min(bottom - 0.02, pt.y);
            h = bottom - y;
          }
          return { ...a, x, y, width: w, height: h };
        })
      );
      return;
    }

    if (dragState.kind === 'crop-edge') {
      setPages((prev) =>
        prev.map((p) => {
          if (p.id !== activePage.id) return p;
          const next: CropInsets = { ...p.crop };
          if (dragState.edge === 'top') next.top = pt.y;
          if (dragState.edge === 'left') next.left = pt.x;
          if (dragState.edge === 'bottom') next.bottom = 1 - pt.y;
          if (dragState.edge === 'right') next.right = 1 - pt.x;
          return { ...p, crop: clampCropInsets(next) };
        })
      );
    }
  };

  const handleSurfacePointerUp = () => {
    if (!dragState || !activePage) return;

    if (dragState.kind === 'draw' && dragState.points.length >= 2) {
      const xs = dragState.points.map((p) => p.x);
      const ys = dragState.points.map((p) => p.y);
      const minX = Math.min(...xs);
      const minY = Math.min(...ys);
      const maxX = Math.max(...xs);
      const maxY = Math.max(...ys);
      addAnnotation(
        {
          id: createEditorId('draw'),
          pageId: activePage.id,
          type: 'draw',
          x: minX,
          y: minY,
          width: Math.max(0.01, maxX - minX),
          height: Math.max(0.01, maxY - minY),
          points: dragState.points,
          opacity: 1,
          zIndex: annotationsRef.current.length + 1,
          strokeColor,
          strokeWidth,
        },
        false
      );
    } else if (dragState.kind === 'create-shape') {
      const x = Math.min(dragState.startX, dragState.curX);
      const y = Math.min(dragState.startY, dragState.curY);
      const width = Math.abs(dragState.curX - dragState.startX);
      const height = Math.abs(dragState.curY - dragState.startY);
      if (width > 0.008 || height > 0.008) {
        if (dragState.tool === 'line' || dragState.tool === 'arrow') {
          addAnnotation({
            id: createEditorId(dragState.tool),
            pageId: activePage.id,
            type: dragState.tool,
            x,
            y,
            width: Math.max(0.01, width),
            height: Math.max(0.01, height),
            x1: dragState.startX,
            y1: dragState.startY,
            x2: dragState.curX,
            y2: dragState.curY,
            opacity: 1,
            zIndex: annotationsRef.current.length + 1,
            strokeColor,
            strokeWidth,
          });
        } else if (dragState.tool === 'highlight') {
          addAnnotation({
            id: createEditorId('highlight'),
            pageId: activePage.id,
            type: 'highlight',
            x,
            y,
            width: Math.max(0.02, width),
            height: Math.max(0.015, height),
            opacity: 0.4,
            zIndex: annotationsRef.current.length + 1,
            strokeColor: 'transparent',
            fillColor,
            strokeWidth: 0,
          });
        } else if (dragState.tool === 'whiteout') {
          addAnnotation({
            id: createEditorId('whiteout'),
            pageId: activePage.id,
            type: 'whiteout',
            x,
            y,
            width: Math.max(0.02, width),
            height: Math.max(0.015, height),
            opacity: 1,
            zIndex: annotationsRef.current.length + 1,
            strokeColor: 'transparent',
            fillColor: '#FFFFFF',
            strokeWidth: 0,
          });
        } else {
          addAnnotation({
            id: createEditorId(dragState.tool),
            pageId: activePage.id,
            type: dragState.tool,
            x,
            y,
            width: Math.max(0.02, width),
            height: Math.max(0.02, height),
            opacity: 1,
            zIndex: annotationsRef.current.length + 1,
            strokeColor,
            fillColor: 'transparent',
            strokeWidth,
          });
        }
      }
    }

    setDragState(null);
  };

  // Replace existing PDF text line (whiteout + editable text box matched to line)
  const handleReplaceExistingText = (box: ExtractedTextBox) => {
    if (!activePage) return;
    const id = createEditorId('text');
    addAnnotation({
      id,
      pageId: activePage.id,
      type: 'text',
      x: box.x,
      y: box.y,
      width: Math.max(0.18, box.width + 0.04),
      height: Math.max(0.03, box.height + 0.01),
      opacity: 1,
      zIndex: annotationsRef.current.length + 1,
      text: box.text,
      fontSize: Math.max(8, Math.min(48, box.fontSizePt)),
      fontFamily: 'Helvetica',
      bold: false,
      italic: false,
      color: '#181715',
      backgroundColor: '#FFFFFF',
    });
    setEditingTextId(id);
    setActiveTool('select');
  };

  // Place image / signature centered on active page
  const placeImageData = useCallback(
    (
      type: 'image' | 'signature',
      dataUrl: string,
      mimeType: 'image/png' | 'image/jpeg',
      naturalW: number,
      naturalH: number
    ) => {
      if (!activePage) return;
      const pageSize = getVisualPageSize(activePage);
      const targetWidthFrac = type === 'signature' ? 0.28 : 0.34;
      const aspect = naturalH / Math.max(1, naturalW);
      const targetHeightFrac = Math.min(
        0.6,
        (targetWidthFrac * pageSize.width * aspect) / Math.max(1, pageSize.height)
      );
      addAnnotation({
        id: createEditorId(type),
        pageId: activePage.id,
        type,
        x: (1 - targetWidthFrac) / 2,
        y: type === 'signature' ? 0.68 : 0.28,
        width: targetWidthFrac,
        height: Math.max(0.04, targetHeightFrac),
        opacity: 1,
        zIndex: annotationsRef.current.length + 1,
        dataUrl,
        mimeType,
        naturalWidth: naturalW,
        naturalHeight: naturalH,
      });
      setActiveTool('select');
    },
    [activePage, addAnnotation]
  );

  const handleImageFilePicked = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const rawUrl = String(reader.result);
      const img = new Image();
      img.onload = () => {
        if (file.type === 'image/png' || file.type === 'image/jpeg') {
          placeImageData('image', rawUrl, file.type, img.naturalWidth, img.naturalHeight);
        } else {
          // Convert WebP/GIF/AVIF to PNG via canvas for pdf-lib compatibility
          const c = document.createElement('canvas');
          c.width = img.naturalWidth;
          c.height = img.naturalHeight;
          c.getContext('2d')?.drawImage(img, 0, 0);
          placeImageData('image', c.toDataURL('image/png'), 'image/png', img.naturalWidth, img.naturalHeight);
        }
      };
      img.src = rawUrl;
    };
    reader.readAsDataURL(file);
  };

  useEffect(() => {
    if (!editingTextId) return;
    const frame = requestAnimationFrame(() => {
      editingTextRef.current?.focus();
      editingTextRef.current?.select();
    });
    return () => cancelAnimationFrame(frame);
  }, [editingTextId]);

  // Keyboard shortcuts
  useEffect(() => {
    if (pages.length === 0) return;
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isTyping =
        target?.tagName === 'INPUT' ||
        target?.tagName === 'TEXTAREA' ||
        target?.tagName === 'SELECT' ||
        target?.isContentEditable;

      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z') {
        if (isTyping) return;
        e.preventDefault();
        if (e.shiftKey) handleRedo();
        else handleUndo();
        return;
      }

      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'c' && selectedId && !isTyping) {
        const found = annotationsRef.current.find((a) => a.id === selectedId);
        if (found) clipboardRef.current = found;
        return;
      }

      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'v' && clipboardRef.current && activePage && !isTyping) {
        e.preventDefault();
        const src = clipboardRef.current;
        addAnnotation({
          ...src,
          id: createEditorId(src.type),
          pageId: activePage.id,
          x: Math.min(0.9, src.x + 0.03),
          y: Math.min(0.9, src.y + 0.03),
          zIndex: annotationsRef.current.length + 1,
        });
        return;
      }

      if (e.key === 'Escape') {
        setSelectedId(null);
        setEditingTextId(null);
        if (activeTool === 'crop') setActiveTool('select');
        return;
      }

      if (isTyping || e.metaKey || e.ctrlKey || e.altKey) return;

      if ((e.key === 'Delete' || e.key === 'Backspace') && selectedId) {
        e.preventDefault();
        deleteAnnotation(selectedId);
        return;
      }

      if (selectedId && ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.key)) {
        e.preventDefault();
        const step = e.shiftKey ? 0.02 : 0.004;
        setAnnotations((prev) =>
          prev.map((a) => {
            if (a.id !== selectedId) return a;
            if (e.key === 'ArrowUp') return { ...a, y: Math.max(0, a.y - step) };
            if (e.key === 'ArrowDown') return { ...a, y: Math.min(1 - a.height, a.y + step) };
            if (e.key === 'ArrowLeft') return { ...a, x: Math.max(0, a.x - step) };
            return { ...a, x: Math.min(1 - a.width, a.x + step) };
          })
        );
        return;
      }

      const keyMap: Record<string, EditorTool> = {
        v: 'select',
        h: 'hand',
        e: 'edit-text',
        t: 'text',
        m: 'highlight',
        d: 'draw',
        w: 'whiteout',
        n: 'note',
        r: 'rect',
        o: 'ellipse',
        l: 'line',
        a: 'arrow',
        c: 'crop',
      };
      const mapped = keyMap[e.key.toLowerCase()];
      if (mapped && !e.metaKey && !e.ctrlKey && !e.altKey) {
        setActiveTool(mapped);
        return;
      }
      if (e.key.toLowerCase() === 's' && !e.metaKey && !e.ctrlKey) {
        setIsSignatureOpen(true);
      }
      if (e.key.toLowerCase() === 'i' && !e.metaKey && !e.ctrlKey) {
        imageInputRef.current?.click();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [pages.length, selectedId, activeTool, activePage, handleUndo, handleRedo, deleteAnnotation, addAnnotation]);

  // Page operations
  const handleRotatePage = (pageId: string, delta = 90) => {
    pushHistory();
    setPages((prev) => rotatePageState(prev, pageId, delta));
  };

  const handleDuplicatePage = (pageId: string) => {
    pushHistory();
    const res = duplicatePageState(pages, pageId);
    setPages(res.pages);
    if (res.newPageId) {
      const newPageId = res.newPageId;
      setAnnotations(prev => [...prev, ...prev.filter(a => a.pageId === pageId).map(a => ({
        ...a, id: createEditorId(a.type), pageId: newPageId,
      }))]);
      setActivePageId(newPageId);
    }
  };

  const handleDeletePage = (pageId: string) => {
    if (pages.length <= 1) return;
    pushHistory();
    const remaining = deletePageState(pages, pageId);
    setPages(remaining);
    setAnnotations((prev) => prev.filter((a) => a.pageId !== pageId));
    if (activePageId === pageId && remaining[0]) {
      setActivePageId(remaining[0].id);
    }
    toast('Page removed');
  };

  const handleInsertBlank = (afterPageId: string | null) => {
    pushHistory();
    const base = activePage ? getVisualPageSize(activePage) : { width: 612, height: 792 };
    const res = insertBlankPageAfter(pages, afterPageId, base.width, base.height);
    setPages(res.pages);
    setActivePageId(res.newPageId);
    toast('Blank page inserted');
  };

  const handleReorderPages = (fromIdx: number, toIdx: number) => {
    pushHistory();
    setPages((prev) => reorderPageStates(prev, fromIdx, toIdx));
  };

  const handleResetCrop = () => {
    if (!activePage) return;
    pushHistory();
    setPages((prev) =>
      prev.map((p) => (p.id === activePage.id ? { ...p, crop: { ...EMPTY_CROP } } : p))
    );
  };

  const handleApplyCropToAll = () => {
    if (!activePage) return;
    pushHistory();
    const c = { ...activePage.crop };
    setPages((prev) => prev.map((p) => ({ ...p, crop: { ...c } })));
    toast('Crop applied to all pages');
  };

  const handleExport = async () => {
    if (sourceDocs.length === 0 || pages.length === 0) return;
    setIsExporting(true);
    setErrorMsg(null);
    try {
      const outBytes = await exportEditedPDF(sourceDocs, pages, annotations);
      const baseName = sourceDocs[0].name.replace(/\.pdf$/i, '') || 'document';
      const blob = new Blob([outBytes.slice().buffer as ArrayBuffer], { type: 'application/pdf' });
      downloadFile(blob, `${baseName}-edited.pdf`);
      toast(`Exported ${baseName}-edited.pdf`);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Export failed. Please try again.');
    } finally {
      setIsExporting(false);
    }
  };

  // EMPTY STATE: Open PDF or Create Blank
  if (pages.length === 0) {
    return (
      <div className="flex-1 w-full overflow-y-auto px-4 sm:px-8 py-8 sm:py-12">
        <div className="max-w-[780px] mx-auto space-y-6">
          <div className="space-y-2">
            <h1 className="font-display text-4xl font-bold text-[var(--text-1)] tracking-[-0.025em]">
              PDF Editor
            </h1>
            <p className="font-body text-body-lg text-[var(--text-2)] max-w-[56ch]">
              Edit text, annotate, highlight, draw, whiteout, sign, insert images, crop, and manage pages inside one local workspace.
            </p>
          </div>

          {errorMsg && (
            <div className="p-3.5 rounded-card bg-[var(--danger-bg)] border border-[var(--danger-fg)]/25 text-caption text-[var(--danger-fg)]">
              {errorMsg}
            </div>
          )}

          <FileDropzone
            onFilesSelected={handleOpenFiles}
            accept=".pdf,application/pdf"
            multiple={false}
            title={isLoading ? 'Opening PDF…' : 'Open a PDF to start editing'}
            acceptedSentence="PDF up to 500 MB · Runs 100% locally"
          />

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <button
              type="button"
              onClick={handleCreateBlank}
              className="h-9 px-3.5 rounded-control border border-[var(--border)] bg-[var(--bg-card)] hover:bg-[var(--bg-hover)] text-caption font-medium text-[var(--text-1)] inline-flex items-center gap-2 transition-colors"
            >
              <FilePlus2 className="w-4 h-4 text-[var(--text-2)]" />
              <span>Start with a blank PDF</span>
            </button>
            <span className="font-mono text-xs text-[var(--text-3)]">
              Text · Highlight · Draw · Shapes · Sign · Whiteout · Crop · Pages
            </span>
          </div>
        </div>
      </div>
    );
  }

  const pageSize = activePage ? getVisualPageSize(activePage) : { width: 612, height: 792 };
  const pageCssW = Math.round(pageSize.width * zoom);
  const pageCssH = Math.round(pageSize.height * zoom);
  const crop = activePage?.crop || EMPTY_CROP;
  const cursorClass =
    activeTool === 'hand'
      ? 'cursor-grab active:cursor-grabbing'
      : activeTool === 'text'
      ? 'cursor-text'
      : activeTool === 'select'
      ? 'cursor-default'
      : 'cursor-crosshair';

  return (
    <div className="flex-1 flex flex-col min-h-0 w-full bg-[var(--bg-canvas)] overflow-hidden">
      {/* Hidden file pickers */}
      <input
        ref={imageInputRef}
        type="file"
        accept="image/png,image/jpeg,image/webp"
        onChange={handleImageFilePicked}
        className="hidden"
      />
      <input
        ref={insertPdfInputRef}
        type="file"
        accept=".pdf,application/pdf"
        onChange={handleInsertPdfFile}
        className="hidden"
      />
      <input
        ref={openNewPdfInputRef}
        type="file"
        accept=".pdf,application/pdf"
        onChange={(e) => {
          const files = e.target.files ? Array.from(e.target.files) : [];
          e.target.value = '';
          handleOpenFiles(files);
        }}
        className="hidden"
      />

      {/* Top Adobe-style Tool Ribbon */}
      <EditorToolbar
        activeTool={activeTool}
        onSelectTool={setActiveTool}
        onOpenSignature={() => setIsSignatureOpen(true)}
        onInsertImage={() => imageInputRef.current?.click()}
        canUndo={historyPast.length > 0}
        canRedo={historyFuture.length > 0}
        onUndo={handleUndo}
        onRedo={handleRedo}
        zoom={zoom}
        onZoomChange={setZoom}
        onFitWidth={handleFitWidth}
        onExport={handleExport}
        isExporting={isExporting}
        onOpenNewFile={() => openNewPdfInputRef.current?.click()}
        showLeftRail={showLeftRail}
        onToggleLeftRail={() => setShowLeftRail((v) => !v)}
        showRightRail={showRightRail}
        onToggleRightRail={() => setShowRightRail((v) => !v)}
        fileName={sourceDocs[0]?.name || 'document.pdf'}
      />

      {/* Contextual Crop Action Strip */}
      {activeTool === 'crop' && activePage && (
        <div className="bg-[var(--bg-card)] border-b border-[var(--border)] px-4 py-2 flex flex-wrap items-center justify-between gap-2 text-caption shrink-0">
          <span className="text-[var(--text-2)]">
            Drag any edge handle on page {activePageIndex + 1} to crop.
            {hasCrop(crop) && (
              <span className="font-mono text-xs text-[var(--text-1)] ml-2 tabular-nums">
                T {Math.round(crop.top * 100)}% · R {Math.round(crop.right * 100)}% · B {Math.round(crop.bottom * 100)}% · L {Math.round(crop.left * 100)}%
              </span>
            )}
          </span>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={handleResetCrop}
              className="h-7 px-2.5 rounded-control border border-[var(--border)] text-xs text-[var(--text-2)] hover:text-[var(--text-1)] inline-flex items-center gap-1"
            >
              <RotateCcw className="w-3 h-3" />
              <span>Reset</span>
            </button>
            <button
              type="button"
              onClick={handleApplyCropToAll}
              className="h-7 px-2.5 rounded-control border border-[var(--border)] text-xs text-[var(--text-1)] hover:bg-[var(--bg-hover)]"
            >
              Apply to all
            </button>
            <button
              type="button"
              onClick={() => setActiveTool('select')}
              className="h-7 px-2.5 rounded-control bg-[var(--primary)] text-[var(--primary-fg)] text-xs font-semibold inline-flex items-center gap-1"
            >
              <Check className="w-3 h-3" />
              <span>Done</span>
            </button>
          </div>
        </div>
      )}

      {/* Contextual Edit-Text Hint Strip */}
      {activeTool === 'edit-text' && (
        <div className="bg-[var(--bg-card)] border-b border-[var(--border)] px-4 py-1.5 flex items-center justify-between text-xs text-[var(--text-2)] shrink-0">
          <span>Click an outlined line to overlay new text. The original text remains in the PDF.</span>
          <button
            type="button"
            onClick={() => setActiveTool('select')}
            aria-label="Exit edit text mode"
            className="text-[var(--text-3)] hover:text-[var(--text-1)] p-0.5"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {activeTool === 'whiteout' && (
        <div role="note" className="bg-[var(--bg-card)] border-b border-[var(--border)] px-4 py-2 text-caption text-[var(--text-2)]">
          Whiteout covers content visually. The original content remains in the PDF.
        </div>
      )}

      {errorMsg && (
        <div className="bg-[var(--danger-bg)] border-b border-[var(--danger-fg)]/25 px-4 py-2 text-xs text-[var(--danger-fg)] flex items-center justify-between shrink-0">
          <span>{errorMsg}</span>
          <button type="button" onClick={() => setErrorMsg(null)} aria-label="Dismiss error">
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Main 3-Pane Workspace */}
      <div className="relative flex-1 flex min-h-0 overflow-hidden">
        {showLeftRail && (
          <div className="absolute inset-y-0 left-0 z-50 shadow-elevated lg:static lg:shadow-none flex">
          <EditorThumbnails
            pages={pages}
            activePageId={activePageId}
            pdfDocs={pdfDocs}
            annotationCounts={annotationCounts}
            onSelectPage={(id) => {
              setActivePageId(id);
              setSelectedId(null);
              setEditingTextId(null);
            }}
            onRotatePage={(id) => handleRotatePage(id, 90)}
            onDuplicatePage={handleDuplicatePage}
            onDeletePage={handleDeletePage}
            onInsertBlankAfter={handleInsertBlank}
            onReorderPages={handleReorderPages}
            onAddBlankAtEnd={() => handleInsertBlank(null)}
            onInsertPdfFile={() => insertPdfInputRef.current?.click()}
          />
          </div>
        )}

        {/* Center Drafting Table Viewport */}
        <div
          ref={viewportRef}
          className="flex-1 overflow-auto p-2 sm:p-6 lg:p-10 flex items-start min-w-0 min-h-0 relative"
        >
          <div
            ref={pageSurfaceRef}
            onPointerDown={handleSurfacePointerDown}
            onPointerMove={handleSurfacePointerMove}
            onPointerUp={handleSurfacePointerUp}
            onPointerCancel={handleSurfacePointerUp}
            className={`relative m-auto bg-white shadow-elevated shrink-0 select-none ${cursorClass}`}
            style={{ width: `${pageCssW}px`, height: `${pageCssH}px` }}
          >
            {/* PDF.js rendered page bitmap */}
            <canvas ref={canvasRef} className="block w-full h-full pointer-events-none" />

            {/* Existing PDF selectable text lines overlay (Edit PDF Text tool) */}
            {activeTool === 'edit-text' &&
              textBoxes.map((box) => (
                <button
                  key={box.id}
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleReplaceExistingText(box);
                  }}
                  title={`Click to edit: "${box.text}"`}
                  className="absolute border border-dashed border-[var(--accent)]/60 hover:border-[var(--primary)] hover:bg-[var(--primary)]/10 rounded-[2px] transition-colors z-10"
                  style={{
                    left: `${box.x * 100}%`,
                    top: `${box.y * 100}%`,
                    width: `${box.width * 100}%`,
                    height: `${box.height * 100}%`,
                  }}
                />
              ))}

            {/* SVG layer for lines, arrows, and freehand paths */}
            <svg
              className="absolute inset-0 w-full h-full pointer-events-none z-10"
              viewBox={`0 0 ${pageSize.width} ${pageSize.height}`}
              preserveAspectRatio="none"
            >
              {pageAnnotations.map((a) => {
                if (a.type === 'line' || a.type === 'arrow') {
                  const x1 = a.x1 * pageSize.width;
                  const y1 = a.y1 * pageSize.height;
                  const x2 = a.x2 * pageSize.width;
                  const y2 = a.y2 * pageSize.height;
                  const angle = Math.atan2(y2 - y1, x2 - x1);
                  const headLen = Math.max(8, a.strokeWidth * 4);
                  const spread = Math.PI / 6;
                  return (
                    <g key={a.id} opacity={a.opacity}>
                      <line
                        x1={x1}
                        y1={y1}
                        x2={x2}
                        y2={y2}
                        stroke={a.strokeColor}
                        strokeWidth={a.strokeWidth}
                        strokeLinecap="round"
                      />
                      {a.type === 'arrow' && (
                        <>
                          <line
                            x1={x2}
                            y1={y2}
                            x2={x2 - headLen * Math.cos(angle - spread)}
                            y2={y2 - headLen * Math.sin(angle - spread)}
                            stroke={a.strokeColor}
                            strokeWidth={a.strokeWidth}
                            strokeLinecap="round"
                          />
                          <line
                            x1={x2}
                            y1={y2}
                            x2={x2 - headLen * Math.cos(angle + spread)}
                            y2={y2 - headLen * Math.sin(angle + spread)}
                            stroke={a.strokeColor}
                            strokeWidth={a.strokeWidth}
                            strokeLinecap="round"
                          />
                        </>
                      )}
                    </g>
                  );
                }
                if (a.type === 'draw' && a.points.length >= 2) {
                  const d = a.points
                    .map((p, idx) => `${idx === 0 ? 'M' : 'L'} ${p.x * pageSize.width} ${p.y * pageSize.height}`)
                    .join(' ');
                  return (
                    <path
                      key={a.id}
                      d={d}
                      fill="none"
                      stroke={a.strokeColor}
                      strokeWidth={a.strokeWidth}
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      opacity={a.opacity}
                    />
                  );
                }
                return null;
              })}

              {/* Active freehand preview */}
              {dragState?.kind === 'draw' && dragState.points.length >= 2 && (
                <path
                  d={dragState.points
                    .map((p, idx) => `${idx === 0 ? 'M' : 'L'} ${p.x * pageSize.width} ${p.y * pageSize.height}`)
                    .join(' ')}
                  fill="none"
                  stroke={strokeColor}
                  strokeWidth={strokeWidth}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              )}

              {/* Active line/arrow preview */}
              {dragState?.kind === 'create-shape' &&
                (dragState.tool === 'line' || dragState.tool === 'arrow') && (
                  <line
                    x1={dragState.startX * pageSize.width}
                    y1={dragState.startY * pageSize.height}
                    x2={dragState.curX * pageSize.width}
                    y2={dragState.curY * pageSize.height}
                    stroke={strokeColor}
                    strokeWidth={strokeWidth}
                    strokeDasharray="4 3"
                  />
                )}
            </svg>

            {/* Interactive DOM Annotation Layer */}
            {pageAnnotations.map((a) => {
              const isSelected = a.id === selectedId;
              const isEditing = a.id === editingTextId;

              const startMove = (e: React.PointerEvent) => {
                if (activeTool !== 'select' || isEditing) return;
                e.stopPropagation();
                setSelectedId(a.id);
                const pt = getNormPoint(e);
                pushHistory();
                setDragState({
                  kind: 'move',
                  id: a.id,
                  startX: pt.x,
                  startY: pt.y,
                  origX: a.x,
                  origY: a.y,
                  ...(a.type === 'line' || a.type === 'arrow'
                    ? { origX1: a.x1, origY1: a.y1, origX2: a.x2, origY2: a.y2 }
                    : {}),
                  ...(a.type === 'draw' ? { origPoints: a.points } : {}),
                });
                pageSurfaceRef.current?.setPointerCapture(e.pointerId);
              };

              const startResize = (corner: 'nw' | 'ne' | 'sw' | 'se') => (e: React.PointerEvent) => {
                e.stopPropagation();
                pushHistory();
                setDragState({
                  kind: 'resize',
                  id: a.id,
                  corner,
                  origX: a.x,
                  origY: a.y,
                  origW: a.width,
                  origH: a.height,
                });
                pageSurfaceRef.current?.setPointerCapture(e.pointerId);
              };

              const boxStyle: React.CSSProperties = {
                left: `${a.x * 100}%`,
                top: `${a.y * 100}%`,
                width: `${a.width * 100}%`,
                height: `${a.height * 100}%`,
                opacity: a.opacity,
                zIndex: isSelected ? 30 : 20,
              };

              const resizeHandles =
                isSelected && !isEditing && a.type !== 'note' && a.type !== 'line' && a.type !== 'arrow' && a.type !== 'draw' ? (
                  <>
                    {(['nw', 'ne', 'sw', 'se'] as const).map((corner) => (
                      <div
                        key={corner}
                        onPointerDown={startResize(corner)}
                        className="absolute w-2.5 h-2.5 rounded-full bg-white border-2 border-[var(--primary)] z-40"
                        style={{
                          top: corner.includes('n') ? -5 : undefined,
                          bottom: corner.includes('s') ? -5 : undefined,
                          left: corner.includes('w') ? -5 : undefined,
                          right: corner.includes('e') ? -5 : undefined,
                          cursor: `${corner}-resize`,
                        }}
                      />
                    ))}
                  </>
                ) : null;

              if (a.type === 'text') {
                return (
                  <div
                    key={a.id}
                    onPointerDown={startMove}
                    onDoubleClick={(e) => {
                      e.stopPropagation();
                      setSelectedId(a.id);
                      setEditingTextId(a.id);
                    }}
                    className={`absolute ${isSelected ? 'ring-2 ring-[var(--primary)]' : 'hover:ring-1 hover:ring-[var(--primary)]/50'}`}
                    style={{
                      ...boxStyle,
                      backgroundColor: a.backgroundColor || 'transparent',
                      cursor: isEditing ? 'text' : 'move',
                    }}
                  >
                    {isEditing ? (
                      <textarea
                        ref={editingTextRef}
                        aria-label="Edit text annotation"
                        autoFocus
                        value={a.text}
                        onChange={(e) => updateAnnotation(a.id, { text: e.target.value })}
                        onBlur={() => setEditingTextId(null)}
                        onPointerDown={(e) => e.stopPropagation()}
                        className="w-full h-full bg-transparent outline-none resize-none p-0.5 leading-tight"
                        style={{
                          fontSize: `${a.fontSize * zoom}px`,
                          fontWeight: a.bold ? 700 : 400,
                          fontStyle: a.italic ? 'italic' : 'normal',
                          fontFamily:
                            a.fontFamily === 'Times'
                              ? 'Georgia, serif'
                              : a.fontFamily === 'Courier'
                              ? 'monospace'
                              : 'Helvetica, Arial, sans-serif',
                          color: a.color,
                        }}
                      />
                    ) : (
                      <div
                        className="w-full h-full p-0.5 whitespace-pre-wrap break-words leading-tight overflow-hidden"
                        style={{
                          fontSize: `${a.fontSize * zoom}px`,
                          fontWeight: a.bold ? 700 : 400,
                          fontStyle: a.italic ? 'italic' : 'normal',
                          fontFamily:
                            a.fontFamily === 'Times'
                              ? 'Georgia, serif'
                              : a.fontFamily === 'Courier'
                              ? 'monospace'
                              : 'Helvetica, Arial, sans-serif',
                          color: a.color,
                        }}
                      >
                        {a.text}
                      </div>
                    )}
                    {resizeHandles}
                  </div>
                );
              }

              if (a.type === 'image' || a.type === 'signature') {
                return (
                  <div
                    key={a.id}
                    onPointerDown={startMove}
                    className={`absolute cursor-move ${isSelected ? 'ring-2 ring-[var(--primary)]' : 'hover:ring-1 hover:ring-[var(--primary)]/40'}`}
                    style={boxStyle}
                  >
                    <img
                      src={a.dataUrl}
                      alt={a.type === 'signature' ? 'Signature' : 'Inserted image'}
                      className="w-full h-full object-contain pointer-events-none select-none"
                      draggable={false}
                    />
                    {resizeHandles}
                  </div>
                );
              }

              if (a.type === 'rect' || a.type === 'highlight' || a.type === 'whiteout') {
                return (
                  <div
                    key={a.id}
                    onPointerDown={startMove}
                    className={`absolute cursor-move ${isSelected ? 'ring-2 ring-[var(--primary)] ring-offset-1' : ''}`}
                    style={{
                      ...boxStyle,
                      backgroundColor: a.fillColor === 'transparent' ? 'transparent' : a.fillColor,
                      border:
                        a.strokeWidth > 0 && a.strokeColor !== 'transparent'
                          ? `${a.strokeWidth * zoom}px solid ${a.strokeColor}`
                          : a.type === 'whiteout' && isSelected
                          ? '1px dashed #B8341A'
                          : 'none',
                    }}
                  >
                    {resizeHandles}
                  </div>
                );
              }

              if (a.type === 'ellipse') {
                return (
                  <div
                    key={a.id}
                    onPointerDown={startMove}
                    className={`absolute cursor-move ${isSelected ? 'ring-2 ring-[var(--primary)] ring-offset-1' : ''}`}
                    style={{
                      ...boxStyle,
                      borderRadius: '9999px',
                      backgroundColor: a.fillColor === 'transparent' ? 'transparent' : a.fillColor,
                      border:
                        a.strokeWidth > 0 && a.strokeColor !== 'transparent'
                          ? `${a.strokeWidth * zoom}px solid ${a.strokeColor}`
                          : 'none',
                    }}
                  >
                    {resizeHandles}
                  </div>
                );
              }

              if (a.type === 'stamp') {
                return (
                  <div
                    key={a.id}
                    onPointerDown={startMove}
                    className={`absolute cursor-move flex items-center justify-center font-mono font-bold tracking-widest uppercase ${
                      isSelected ? 'ring-2 ring-[var(--primary)] ring-offset-2' : ''
                    }`}
                    style={{
                      ...boxStyle,
                      color: a.color,
                      border: `2px solid ${a.color}`,
                      backgroundColor: `${a.color}14`,
                      fontSize: `${Math.max(10, Math.min(20, a.width * pageCssW * 0.12))}px`,
                    }}
                  >
                    {a.label}
                    {resizeHandles}
                  </div>
                );
              }

              if (a.type === 'note') {
                return (
                  <button
                    key={a.id}
                    type="button"
                    onPointerDown={startMove}
                    onClick={(e) => {
                      e.stopPropagation();
                      setSelectedId(a.id);
                      setShowRightRail(true);
                    }}
                    title={a.text}
                    aria-label="Sticky note"
                    className={`absolute w-7 h-7 rounded-control flex items-center justify-center shadow-card border border-[var(--border-strong)] cursor-move ${
                      isSelected ? 'ring-2 ring-[var(--primary)]' : ''
                    }`}
                    style={{
                      left: `${a.x * 100}%`,
                      top: `${a.y * 100}%`,
                      backgroundColor: a.color,
                      color: '#181715',
                      zIndex: isSelected ? 35 : 25,
                    }}
                  >
                    <StickyNote className="w-4 h-4" />
                  </button>
                );
              }

              // Hit box for lines/arrows/freehand
              return (
                <div
                  key={a.id}
                  onPointerDown={startMove}
                  className={`absolute cursor-move ${isSelected ? 'ring-1 ring-dashed ring-[var(--primary)]' : ''}`}
                  style={boxStyle}
                />
              );
            })}

            {/* Live box preview when dragging rect / ellipse / highlight / whiteout */}
            {dragState?.kind === 'create-shape' &&
              dragState.tool !== 'line' &&
              dragState.tool !== 'arrow' && (
                <div
                  className="absolute pointer-events-none z-30"
                  style={{
                    left: `${Math.min(dragState.startX, dragState.curX) * 100}%`,
                    top: `${Math.min(dragState.startY, dragState.curY) * 100}%`,
                    width: `${Math.abs(dragState.curX - dragState.startX) * 100}%`,
                    height: `${Math.abs(dragState.curY - dragState.startY) * 100}%`,
                    borderRadius: dragState.tool === 'ellipse' ? '9999px' : '0px',
                    backgroundColor:
                      dragState.tool === 'highlight'
                        ? fillColor
                        : dragState.tool === 'whiteout'
                        ? '#FFFFFF'
                        : 'transparent',
                    opacity: dragState.tool === 'highlight' ? 0.4 : 1,
                    border:
                      dragState.tool === 'highlight' || dragState.tool === 'whiteout'
                        ? '1px dashed #B8341A'
                        : `${strokeWidth * zoom}px solid ${strokeColor}`,
                  }}
                />
              )}

            {/* Visual crop shade (always visible if cropped, interactive handles when crop tool active) */}
            {(hasCrop(crop) || activeTool === 'crop') && (
              <div className="absolute inset-0 pointer-events-none z-40">
                {/* Outer shaded bands */}
                <div
                  className="absolute top-0 left-0 right-0"
                  style={{ height: `${crop.top * 100}%`, backgroundColor: 'rgba(13, 12, 11, 0.45)' }}
                />
                <div
                  className="absolute bottom-0 left-0 right-0"
                  style={{ height: `${crop.bottom * 100}%`, backgroundColor: 'rgba(13, 12, 11, 0.45)' }}
                />
                <div
                  className="absolute left-0"
                  style={{
                    top: `${crop.top * 100}%`,
                    bottom: `${crop.bottom * 100}%`,
                    width: `${crop.left * 100}%`,
                    backgroundColor: 'rgba(13, 12, 11, 0.45)',
                  }}
                />
                <div
                  className="absolute right-0"
                  style={{
                    top: `${crop.top * 100}%`,
                    bottom: `${crop.bottom * 100}%`,
                    width: `${crop.right * 100}%`,
                    backgroundColor: 'rgba(13, 12, 11, 0.45)',
                  }}
                />

                {/* Crop border */}
                <div
                  className="absolute border-2 border-[var(--primary)]"
                  style={{
                    top: `${crop.top * 100}%`,
                    right: `${crop.right * 100}%`,
                    bottom: `${crop.bottom * 100}%`,
                    left: `${crop.left * 100}%`,
                  }}
                >
                  {activeTool === 'crop' &&
                    (['top', 'right', 'bottom', 'left'] as const).map((edge) => (
                      <div
                        key={edge}
                        onPointerDown={(e) => {
                          e.stopPropagation();
                          pushHistory();
                          setDragState({ kind: 'crop-edge', edge });
                          pageSurfaceRef.current?.setPointerCapture(e.pointerId);
                        }}
                        className="pointer-events-auto absolute bg-[var(--primary)] rounded-full"
                        style={{
                          width: edge === 'top' || edge === 'bottom' ? 36 : 8,
                          height: edge === 'top' || edge === 'bottom' ? 8 : 36,
                          top: edge === 'top' ? -4 : edge === 'bottom' ? undefined : '50%',
                          bottom: edge === 'bottom' ? -4 : undefined,
                          left: edge === 'left' ? -4 : edge === 'right' ? undefined : '50%',
                          right: edge === 'right' ? -4 : undefined,
                          transform:
                            edge === 'top' || edge === 'bottom'
                              ? 'translateX(-50%)'
                              : 'translateY(-50%)',
                          cursor: edge === 'top' || edge === 'bottom' ? 'ns-resize' : 'ew-resize',
                        }}
                      />
                    ))}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Right Contextual Properties Inspector */}
        {showRightRail && (
          <div className="absolute inset-y-0 right-0 z-50 shadow-elevated lg:static lg:shadow-none flex">
          <EditorProperties
            activeTool={activeTool}
            activePage={activePage}
            pageNumber={activePageIndex + 1}
            selectedAnnotation={selectedAnnotation}
            pageAnnotations={pageAnnotations}
            strokeColor={strokeColor}
            onStrokeColorChange={setStrokeColor}
            fillColor={fillColor}
            onFillColorChange={setFillColor}
            strokeWidth={strokeWidth}
            onStrokeWidthChange={setStrokeWidth}
            fontSize={fontSize}
            onFontSizeChange={setFontSize}
            fontFamily={fontFamily}
            onFontFamilyChange={setFontFamily}
            activeStamp={activeStamp}
            onActiveStampChange={setActiveStamp}
            onUpdateAnnotation={(id, patch) => {
              pushHistory();
              updateAnnotation(id, patch);
            }}
            onSelectAnnotation={(id) => {
              setSelectedId(id);
              setActiveTool('select');
            }}
            onDeleteAnnotation={deleteAnnotation}
            onDuplicateAnnotation={duplicateAnnotation}
            onMoveLayer={moveLayer}
            onRotatePage={(delta) => activePage && handleRotatePage(activePage.id, delta)}
            onResetCrop={handleResetCrop}
            onApplyCropToAll={handleApplyCropToAll}
            onEnterCropMode={() => setActiveTool('crop')}
          />
          </div>
        )}
      </div>

      {/* Bottom slim status bar */}
      <div className="h-7 bg-[var(--bg-sidebar)] border-t border-[var(--border)] px-3 flex items-center justify-between font-mono text-xs text-[var(--text-3)] shrink-0 tabular-nums">
        <span className="truncate">{sourceDocs[0]?.name}</span>
        <div className="flex items-center gap-3 shrink-0">
          {statusToast && <span className="text-[var(--success-fg)]">{statusToast}</span>}
          <span>
            Page {activePageIndex + 1} / {pages.length}
          </span>
          <span className="hidden sm:inline">{annotations.length} edits</span>
        </div>
      </div>

      {/* Signature Modal */}
      <SignatureModal
        isOpen={isSignatureOpen}
        onClose={() => setIsSignatureOpen(false)}
        onSave={(dataUrl, mimeType, w, h) =>
          placeImageData('signature', dataUrl, mimeType, w, h)
        }
      />
    </div>
  );
};
