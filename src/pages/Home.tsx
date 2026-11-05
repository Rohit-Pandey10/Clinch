import React, { useState, useRef, useEffect, useMemo } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { FileText } from 'lucide-react';
import { TOOLS } from '../data/tools';
import { DynamicIcon } from '../components/common/DynamicIcon';
import { getToolGradient } from '../utils/toolColors';
import { Spotlight } from '../components/spotlight/Spotlight';

const CATEGORIES = [
  { id: 'all', label: 'All Tools' },
  { id: 'organize', label: 'Organize' },
  { id: 'convert', label: 'Convert' },
  { id: 'edit', label: 'Edit' },
  { id: 'optimize', label: 'Optimize' },
  { id: 'advanced', label: 'Advanced' },
];

export const Home: React.FC = () => {
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState<string>('all');
  const [isSpotlightOpen, setIsSpotlightOpen] = useState(false);
  const [droppedFiles, setDroppedFiles] = useState<File[] | null>(null);
  const [dragOverToolId, setDragOverToolId] = useState<string | null>(null);
  const [dragToast, setDragToast] = useState<string | null>(null);

  const fileDropInputRef = useRef<HTMLInputElement>(null);

  // Global keyboard shortcut for ⌘K / Ctrl+K on Home
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        const input = document.querySelector<HTMLInputElement>('input[role="combobox"]');
        input?.focus();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  // Launchpad grid tools: filtered by active category tab and search query
  const filteredGridTools = useMemo(() => {
    let list = TOOLS;
    if (activeCategory !== 'all') {
      list = list.filter((tool) => tool.category === activeCategory);
    }
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      list = list.filter((tool) => 
        tool.name.toLowerCase().includes(q) ||
        tool.description.toLowerCase().includes(q) ||
        tool.category.toLowerCase().includes(q)
      );
    }
    return list;
  }, [activeCategory, searchQuery]);

  // Determine if a specific tool accepts a given file
  const doesToolAcceptFile = (toolId: string, fileName: string): boolean => {
    const lower = fileName.toLowerCase();
    if (toolId === 'powerpoint-to-pdf') return lower.endsWith('.pptx') || lower.endsWith('.ppt');
    if (toolId === 'word-to-pdf') return lower.endsWith('.docx') || lower.endsWith('.doc');
    if (toolId === 'excel-to-pdf') return lower.endsWith('.xlsx') || lower.endsWith('.xls') || lower.endsWith('.csv');
    if (toolId === 'jpg-to-pdf') return lower.endsWith('.jpg') || lower.endsWith('.jpeg') || lower.endsWith('.png') || lower.endsWith('.webp');
    return lower.endsWith('.pdf');
  };

  const handleToolDrop = (tool: typeof TOOLS[0], e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragOverToolId(null);

    const files = e.dataTransfer.files ? Array.from(e.dataTransfer.files) : [];
    if (files.length === 0) return;
    const file = files[0];

    if (doesToolAcceptFile(tool.id, file.name)) {
      navigate(tool.path, { state: { initialFiles: files } });
    } else {
      // Find the right tool
      const rightTool = TOOLS.find(t => doesToolAcceptFile(t.id, file.name));
      const rightMsg = rightTool 
        ? `${tool.name} requires ${tool.id === 'jpg-to-pdf' ? 'image files' : tool.id.includes('office') ? 'Office files' : '.pdf files'}. Try dropping onto ${rightTool.name}.`
        : `Invalid file for ${tool.name}.`;
      setDragToast(rightMsg);
      setTimeout(() => setDragToast(null), 4000);
    }
  };

  // Handle quick file drops onto Home
  const handleQuickUpload = (files: File[]) => {
    if (!files || files.length === 0) return;
    const file = files[0];
    const fileName = file.name.toLowerCase();

    if (fileName.endsWith('.xlsx') || fileName.endsWith('.xls') || fileName.endsWith('.csv')) {
      navigate('/excel-to-pdf', { state: { initialFiles: files } });
    } else if (fileName.endsWith('.pptx')) {
      navigate('/powerpoint-to-pdf', { state: { initialFiles: files } });
    } else if (fileName.endsWith('.docx')) {
      navigate('/word-to-pdf', { state: { initialFiles: files } });
    } else if (fileName.endsWith('.jpg') || fileName.endsWith('.jpeg') || fileName.endsWith('.png') || fileName.endsWith('.webp')) {
      navigate('/jpg-to-pdf', { state: { initialFiles: files } });
    } else if (fileName.endsWith('.pdf')) {
      setDroppedFiles(files);
    }
  };

  return (
    <div 
      className="relative min-h-[calc(100vh-28px)] flex flex-col justify-between px-3 sm:px-6 lg:px-8 select-none"
      onDragOver={(e) => { e.preventDefault(); }}
      onDrop={(e) => {
        e.preventDefault();
        if (e.dataTransfer.files) {
          handleQuickUpload(Array.from(e.dataTransfer.files));
        }
      }}
    >
      {/* Floating Drag Rejection Notification Toast */}
      {dragToast && (
        <div 
          role="alert"
          className="fixed top-12 left-1/2 -translate-x-1/2 z-50 px-4 py-2 rounded-full bg-amber-500/90 text-white font-medium text-xs shadow-xl backdrop-blur-md flex items-center gap-2 animate-in fade-in slide-in-from-top-2 duration-150 dropzone-shake"
        >
          <span>{dragToast}</span>
        </div>
      )}

      {/* Hidden file input for auto-routing and drag/drop test compliance */}
      <input
        ref={fileDropInputRef}
        type="file"
        className="hidden"
        onChange={(e) => {
          if (e.target.files) {
            handleQuickUpload(Array.from(e.target.files));
            e.target.value = '';
          }
        }}
      />

      {/* Main Single Centered Column (shifted upward so capsule sits ~20% of viewport) */}
      <div className="w-full flex flex-col items-center pt-[5vh] sm:pt-[7vh]">
        
        {/* =========================================================================
            SECTION 1: ARCHIVAL FORGE STUDIO HEADER & SEARCH (~20% from top)
           ========================================================================= */}
        <div className="w-full max-w-[700px] mx-auto flex flex-col items-center relative z-30">
          
          {/* Studio Brand Mark & Architectural Telemetry Pill */}
          <div className="text-center mb-3 flex flex-col items-center select-none">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-surface border border-border shadow-xs mb-2">
              <span className="w-1.5 h-1.5 rounded-full bg-success animate-pulse" />
              <span className="text-[10px] sm:text-[11px] font-mono tracking-wider uppercase font-semibold text-mac-secondary">
                100% In-Memory RAM · Zero Cloud Uploads
              </span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-display font-bold tracking-tight text-mac-text">
              PaperForge Studio
            </h1>
            <p className="text-[13px] font-medium text-mac-secondary dark:text-white/70 mt-1 tracking-normal">
              What would you like to do?
            </p>
          </div>

          {/* macOS Tahoe Liquid Glass Spotlight (Inline mode) */}
          <Spotlight
            mode="inline"
            query={searchQuery}
            onQueryChange={setSearchQuery}
            activeCategory={activeCategory}
            onCategoryChange={setActiveCategory}
            onPanelStateChange={setIsSpotlightOpen}
          />
        </div>

        {/* =========================================================================
            SECTION 2: SEGMENTED CONTROL (Hidden while Spotlight panel is open)
           ========================================================================= */}
        <div 
          className={`flex items-center justify-center mt-5 relative z-10 transition-opacity duration-150 ${
            isSpotlightOpen ? 'hidden' : 'flex'
          }`}
        >
          <div 
            role="tablist"
            className="inline-flex p-0.5 rounded-[8px] bg-black/5 dark:bg-white/10 backdrop-blur-md border border-black/5 dark:border-white/10 max-w-full overflow-x-auto shadow-xs"
          >
            {CATEGORIES.map((cat) => {
              const isActive = activeCategory === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => setActiveCategory(cat.id)}
                  className={`px-3 sm:px-3.5 py-1 text-[12px] font-medium rounded-[6px] transition-all duration-120 whitespace-nowrap ${
                    isActive 
                      ? 'bg-white text-mac-text shadow-sm dark:bg-white/18 dark:text-white dark:shadow-[0_1px_3px_rgba(0,0,0,0.3),inset_0_1px_0_rgba(255,255,255,0.35)] font-semibold' 
                      : 'text-mac-secondary hover:text-mac-text dark:text-white/70 dark:hover:text-white'
                  }`}
                >
                  {cat.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* =========================================================================
            SECTION 3: ICON GRID (Grid kept behind results panel, styled when open)
           ========================================================================= */}
        <div 
          className={`w-full max-w-[1040px] mx-auto mt-6 mb-4 relative z-10 transition-all duration-200 ease-out ${
            isSpotlightOpen 
              ? 'scale-[0.985] blur-[6px] brightness-[0.55] opacity-90 pointer-events-none' 
              : 'scale-100 blur-0 brightness-100 opacity-100'
          }`}
        >
          <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 lg:grid-cols-7 xl:grid-cols-8 gap-x-2 sm:gap-x-4 gap-y-5 justify-items-center">
            {filteredGridTools.map((tool) => {
              const gradient = getToolGradient(tool.category);
              const isDragOverThis = dragOverToolId === tool.id;

              return (
                <Link
                  key={tool.id}
                  to={tool.path}
                  onDragOver={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    setDragOverToolId(tool.id);
                  }}
                  onDragLeave={(e) => {
                    e.preventDefault();
                    if (dragOverToolId === tool.id) {
                      setDragOverToolId(null);
                    }
                  }}
                  onDrop={(e) => handleToolDrop(tool, e)}
                  className={`w-[110px] h-[100px] flex flex-col items-center group cursor-pointer text-center select-none transition-transform duration-120 ${
                    isDragOverThis ? 'scale-105' : ''
                  }`}
                >
                  {/* Architectural Tool Icon Tile */}
                  <div 
                    className={`w-[60px] h-[60px] rounded-[13.4px] flex items-center justify-center text-white shrink-0 shadow-[0_2px_8px_rgba(0,0,0,0.18),inset_0_1px_0_rgba(255,255,255,0.35)] border border-black/10 dark:border-white/10 transition-all duration-120 group-hover:scale-105 group-hover:shadow-[0_6px_16px_rgba(0,0,0,0.25)] group-active:scale-95 ${
                      isDragOverThis ? 'ring-2 ring-mac-accent scale-110 shadow-lg' : ''
                    }`}
                    style={{ background: gradient }}
                  >
                    <DynamicIcon name={tool.iconName} className="w-7 h-7 stroke-[1.6]" />
                  </div>

                  {/* 12px Label: two lines max, text-wrap: balance, NO ellipsis */}
                  <div className="mt-1.5 w-full h-[32px] flex items-center justify-center px-1">
                    <h3 className="text-[12px] font-display font-medium text-mac-text leading-[1.25] text-center [text-wrap:balance] line-clamp-2 group-hover:text-mac-accent transition-colors">
                      {tool.name}
                      {(tool.status === 'beta' || tool.badge === 'Beta') && (
                        <span 
                          title="Beta tool" 
                          className="inline-block ml-1 px-1 py-0.2 rounded-[4px] bg-[#FF9500]/15 text-[#FF9500] border border-[#FF9500]/30 text-[9px] font-semibold tracking-wide uppercase leading-none align-middle"
                        >
                          Beta
                        </span>
                      )}
                    </h3>
                  </div>
                </Link>
              );
            })}
          </div>
        </div>

      </div>

      {/* =========================================================================
          SMART TOOL CHOOSER MODAL (When file is dropped onto Home)
         ========================================================================= */}
      {droppedFiles && (
        <div 
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm animate-in fade-in duration-150"
          onClick={() => setDroppedFiles(null)}
        >
          <div 
            className="mac-glass-window rounded-mac p-6 max-w-md w-full shadow-2xl border border-white/20 text-center space-y-4"
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
          >
            <div className="w-10 h-10 rounded-full bg-mac-accent/10 text-mac-accent flex items-center justify-center mx-auto">
              <FileText className="w-5 h-5 stroke-[1.75]" />
            </div>

            <div>
              <div className="text-sm font-semibold text-mac-text truncate">
                {droppedFiles[0].name}
              </div>
              <p className="text-xs text-mac-secondary mt-1">
                Choose an action for this document:
              </p>
            </div>

            <div className="grid grid-cols-2 gap-2 pt-2">
              <button
                type="button"
                onClick={() => navigate('/compress-pdf', { state: { initialFiles: droppedFiles } })}
                className="p-3 rounded-control mac-glass-window hover:bg-mac-accent hover:text-white transition-colors text-xs font-medium text-mac-text shadow-xs"
              >
                Compress PDF
              </button>
              <button
                type="button"
                onClick={() => navigate('/split-pdf', { state: { initialFiles: droppedFiles } })}
                className="p-3 rounded-control mac-glass-window hover:bg-mac-accent hover:text-white transition-colors text-xs font-medium text-mac-text shadow-xs"
              >
                Split PDF
              </button>
              <button
                type="button"
                onClick={() => navigate('/organize-pdf', { state: { initialFiles: droppedFiles } })}
                className="p-3 rounded-control mac-glass-window hover:bg-mac-accent hover:text-white transition-colors text-xs font-medium text-mac-text shadow-xs"
              >
                Organize PDF
              </button>
              <button
                type="button"
                onClick={() => navigate('/protect-pdf', { state: { initialFiles: droppedFiles } })}
                className="p-3 rounded-control mac-glass-window hover:bg-mac-accent hover:text-white transition-colors text-xs font-medium text-mac-text shadow-xs"
              >
                Protect PDF
              </button>
            </div>

            <div className="pt-2">
              <button
                type="button"
                onClick={() => setDroppedFiles(null)}
                className="text-xs text-mac-tertiary hover:text-mac-text transition-colors"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
