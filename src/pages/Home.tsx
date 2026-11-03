import React, { useState, useRef, useEffect, useMemo } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { FileText } from 'lucide-react';
import { TOOLS } from '../data/tools';
import { ToolDefinition } from '../types';
import { DynamicIcon } from '../components/common/DynamicIcon';
import { PaperForgeAppIcon, CATEGORY_GRADIENTS } from '../components/common/PaperForgeAppIcon';
import { Spotlight } from '../components/spotlight/Spotlight';

const CATEGORIES = [
  { id: 'all', label: 'All Tools' },
  { id: 'popular', label: 'Popular' },
  { id: 'organize', label: 'Organize' },
  { id: 'convert', label: 'Convert' },
  { id: 'edit', label: 'Edit' },
  { id: 'optimize', label: 'Optimize' },
  { id: 'advanced', label: 'Advanced' },
];

function getToolGradient(tool: ToolDefinition): string {
  if (tool.id === 'compress-pdf') return CATEGORY_GRADIENTS.optimize;
  if (tool.id === 'merge-pdf' || tool.id === 'split-pdf') return CATEGORY_GRADIENTS.organize;
  if (tool.id === 'pdf-to-jpg' || tool.id === 'jpg-to-pdf') return CATEGORY_GRADIENTS.convert;
  return CATEGORY_GRADIENTS[tool.category] || CATEGORY_GRADIENTS.organize;
}

export const Home: React.FC = () => {
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState<string>('all');
  const [droppedFiles, setDroppedFiles] = useState<File[] | null>(null);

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

  // Launchpad grid tools filtered by category and search
  const filteredGridTools = useMemo(() => {
    return TOOLS.filter((tool) => {
      const q = searchQuery.trim().toLowerCase();
      const matchesSearch =
        !q ||
        tool.name.toLowerCase().includes(q) ||
        tool.description.toLowerCase().includes(q) ||
        tool.category.toLowerCase().includes(q);

      if (!matchesSearch) return false;

      if (activeCategory === 'all') return true;
      if (activeCategory === 'popular') return tool.isPopular || tool.category === 'popular';
      if (activeCategory === 'optimize') return tool.id === 'compress-pdf';
      if (activeCategory === 'organize') return tool.category === 'organize' || tool.id === 'merge-pdf' || tool.id === 'split-pdf';
      if (activeCategory === 'convert') return tool.category === 'convert' || tool.id === 'pdf-to-jpg' || tool.id === 'jpg-to-pdf';
      if (activeCategory === 'advanced') return tool.category === 'advanced';
      if (activeCategory === 'edit') return tool.category === 'edit';

      return tool.category === activeCategory;
    });
  }, [activeCategory, searchQuery]);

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

      {/* Main Single Centered Column */}
      <div className="w-full flex flex-col items-center pt-[14vh] sm:pt-[18vh]">
        
        {/* =========================================================================
            SECTION 1: GREETING & LIQUID GLASS SPOTLIGHT (22-28% from top)
           ========================================================================= */}
        <div className="w-full max-w-[840px] mx-auto flex flex-col items-center relative z-30">
          
          {/* Small greeting line */}
          <div className="text-center text-[13px] font-medium text-mac-secondary dark:text-mac-text/80 mb-3 tracking-normal">
            What would you like to do?
          </div>

          {/* macOS Tahoe Liquid Glass Spotlight (Inline mode) */}
          <Spotlight
            mode="inline"
            query={searchQuery}
            onQueryChange={setSearchQuery}
            activeCategory={activeCategory}
            onCategoryChange={setActiveCategory}
          />
        </div>

        {/* =========================================================================
            SECTION 2: SEGMENTED CONTROL (Below Spotlight, mt-8)
           ========================================================================= */}
        <div className="flex items-center justify-center mt-8 relative z-10">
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
                      ? 'bg-white dark:bg-[#3A3A3C] text-mac-text shadow-sm font-semibold' 
                      : 'text-mac-secondary hover:text-mac-text'
                  }`}
                >
                  {cat.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* =========================================================================
            SECTION 3: ICON GRID (Grid starts 48px below segmented control, max 1040px)
           ========================================================================= */}
        <div className="w-full max-w-[1040px] mx-auto mt-12 mb-8 relative z-10">
          <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 lg:grid-cols-7 xl:grid-cols-8 gap-x-2 sm:gap-x-4 gap-y-6 justify-items-center">
            {filteredGridTools.map((tool) => {
              const gradient = getToolGradient(tool);

              return (
                <Link
                  key={tool.id}
                  to={tool.path}
                  className="w-[112px] h-[106px] flex flex-col items-center group cursor-pointer text-center select-none"
                >
                  {/* Big Sur Flat Squircle App Icon (60px, two-stop gradient, inner highlight, soft shadow) */}
                  <div 
                    className="w-[60px] h-[60px] rounded-[13.5px] flex items-center justify-center text-white shrink-0 shadow-[0_2px_6px_rgba(0,0,0,0.25),inset_0_1px_0_rgba(255,255,255,0.35)] transition-transform duration-120 group-hover:scale-105 group-active:scale-95"
                    style={{ background: gradient }}
                  >
                    <DynamicIcon name={tool.iconName} className="w-7 h-7 stroke-[1.6]" />
                  </div>

                  {/* 12px Label: two lines max, text-wrap: balance, NO ellipsis */}
                  <div className="mt-2 w-full h-[32px] flex items-center justify-center px-1">
                    <h3 className="text-[12px] font-normal text-mac-text leading-[1.25] text-center [text-wrap:balance] line-clamp-2 group-hover:text-mac-accent transition-colors">
                      {tool.name}
                      {tool.badge?.toLowerCase().includes('exp') && (
                        <span 
                          title="Experimental feature" 
                          className="inline-block w-1.5 h-1.5 rounded-full bg-[#FF9500] align-middle ml-1 cursor-help"
                          aria-label="Experimental"
                        />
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
