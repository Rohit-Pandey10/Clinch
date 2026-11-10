import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  Share2, 
  FileText, 
  Image as ImageIcon, 
  ArrowRight, 
  Info, 
  Layers, 
  Minimize2, 
  LayoutGrid, 
  Scissors, 
  ScanText, 
  Lock
} from 'lucide-react';
import { ToolLayout } from '../components/tools/ToolLayout';
import { Button } from '../components/common/Button';
import { formatFileSize } from '../utils/formatFileSize';
import { strings } from '../i18n/strings';

interface SharedFileItem {
  file: File;
  name: string;
  size: number;
  type: string;
}

export const ShareTarget: React.FC = () => {
  const navigate = useNavigate();
  const [sharedFiles, setSharedFiles] = useState<SharedFileItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadCachedShareFiles() {
      try {
        if (typeof caches !== 'undefined') {
          const cache = await caches.open('paperforge-share-target');
          const requests = await cache.keys();
          const items: SharedFileItem[] = [];

          for (const req of requests) {
            const res = await cache.match(req);
            if (res) {
              const blob = await res.blob();
              const rawName = res.headers.get('x-file-name');
              const name = rawName ? decodeURIComponent(rawName) : 'shared_document.pdf';
              const file = new File([blob], name, { type: blob.type || 'application/pdf' });
              items.push({
                file,
                name,
                size: blob.size,
                type: blob.type || 'application/pdf',
              });
            }
          }

          setSharedFiles(items);
        }
      } catch (err) {
        console.error('Failed to load shared files from cache', err);
      } finally {
        setLoading(false);
      }
    }

    loadCachedShareFiles();
  }, []);

  const handleOpenTool = (path: string) => {
    const rawFiles = sharedFiles.map((sf) => sf.file);
    navigate(path, { state: { initialFiles: rawFiles } });
  };

  const isImageBatch = sharedFiles.some(
    (f) => f.type.startsWith('image/') || f.name.match(/\.(jpg|jpeg|png|webp)$/i)
  );

  return (
    <ToolLayout
      title={strings.shareTarget.title}
      description={strings.shareTarget.subtitle}
      iconName="Share2"
    >
      <div className="space-y-6">
        {/* Loading state */}
        {loading && (
          <div className="p-8 text-center text-mac-secondary text-xs">
            Retrieving shared files from local storage...
          </div>
        )}

        {/* No files state */}
        {!loading && sharedFiles.length === 0 && (
          <div className="p-8 rounded-card border border-border text-center space-y-4 bg-surface">
            <Share2 className="w-10 h-10 text-mac-secondary mx-auto opacity-60" />
            <h3 className="text-sm font-semibold text-mac-text">
              {strings.shareTarget.noFilesFound}
            </h3>
            <p className="text-xs text-mac-secondary max-w-sm mx-auto">
              Share a PDF or image directly from your Android phone's share sheet into PaperForge.
            </p>
            <Button variant="secondary" onClick={() => navigate('/')}>
              Return to Home
            </Button>
          </div>
        )}

        {/* Files received card */}
        {!loading && sharedFiles.length > 0 && (
          <>
            <div className="bg-surface rounded-card border border-border p-4 space-y-3 shadow-subtle">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-mac-secondary">
                {sharedFiles.length} Shared {sharedFiles.length === 1 ? 'File' : 'Files'}
              </h3>

              <div className="space-y-2">
                {sharedFiles.map((f, i) => (
                  <div
                    key={i}
                    className="flex items-center gap-3 p-2.5 rounded-control bg-black/5 dark:bg-white/5 border border-mac-separator/40"
                  >
                    <div className="w-8 h-8 rounded-[6px] bg-mac-accent/15 text-mac-accent flex items-center justify-center shrink-0">
                      {f.type.includes('pdf') ? (
                        <FileText className="w-4 h-4" />
                      ) : (
                        <ImageIcon className="w-4 h-4" />
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="text-xs font-semibold text-mac-text truncate" title={f.name}>
                        {f.name}
                      </div>
                      <div className="text-[11px] text-mac-secondary tabular-nums">
                        {formatFileSize(f.size)}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Action Tool Chooser */}
            <div className="space-y-2.5">
              <h4 className="text-xs font-semibold text-mac-text">
                {strings.shareTarget.chooseToolPrompt}
              </h4>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {isImageBatch ? (
                  <button
                    type="button"
                    onClick={() => handleOpenTool('/jpg-to-pdf')}
                    className="min-h-[52px] p-3 rounded-card bg-surface hover:bg-black/5 dark:hover:bg-white/5 border border-border flex items-center justify-between text-left transition-colors group"
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-full bg-blue-500/15 text-blue-500 flex items-center justify-center">
                        <ImageIcon className="w-4 h-4" />
                      </div>
                      <div>
                        <span className="text-xs font-semibold text-mac-text block">JPG to PDF</span>
                        <span className="text-[11px] text-mac-secondary">Convert images into a clean PDF</span>
                      </div>
                    </div>
                    <ArrowRight className="w-4 h-4 text-mac-secondary group-hover:text-mac-text" />
                  </button>
                ) : (
                  <>
                    <button
                      type="button"
                      onClick={() => handleOpenTool('/compress-pdf')}
                      className="min-h-[52px] p-3 rounded-card bg-surface hover:bg-black/5 dark:hover:bg-white/5 border border-border flex items-center justify-between text-left transition-colors group"
                    >
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-full bg-emerald-500/15 text-emerald-500 flex items-center justify-center">
                          <Minimize2 className="w-4 h-4" />
                        </div>
                        <div>
                          <span className="text-xs font-semibold text-mac-text block">Compress PDF</span>
                          <span className="text-[11px] text-mac-secondary">Shrink file size for easy sharing</span>
                        </div>
                      </div>
                      <ArrowRight className="w-4 h-4 text-mac-secondary group-hover:text-mac-text" />
                    </button>

                    <button
                      type="button"
                      onClick={() => handleOpenTool('/merge-pdf')}
                      className="min-h-[52px] p-3 rounded-card bg-surface hover:bg-black/5 dark:hover:bg-white/5 border border-border flex items-center justify-between text-left transition-colors group"
                    >
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-full bg-indigo-500/15 text-indigo-500 flex items-center justify-center">
                          <Layers className="w-4 h-4" />
                        </div>
                        <div>
                          <span className="text-xs font-semibold text-mac-text block">Merge PDF</span>
                          <span className="text-[11px] text-mac-secondary">Combine with other documents</span>
                        </div>
                      </div>
                      <ArrowRight className="w-4 h-4 text-mac-secondary group-hover:text-mac-text" />
                    </button>

                    <button
                      type="button"
                      onClick={() => handleOpenTool('/organize-pdf')}
                      className="min-h-[52px] p-3 rounded-card bg-surface hover:bg-black/5 dark:hover:bg-white/5 border border-border flex items-center justify-between text-left transition-colors group"
                    >
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-full bg-purple-500/15 text-purple-500 flex items-center justify-center">
                          <LayoutGrid className="w-4 h-4" />
                        </div>
                        <div>
                          <span className="text-xs font-semibold text-mac-text block">Organize Pages</span>
                          <span className="text-[11px] text-mac-secondary">Rearrange, rotate, delete</span>
                        </div>
                      </div>
                      <ArrowRight className="w-4 h-4 text-mac-secondary group-hover:text-mac-text" />
                    </button>

                    <button
                      type="button"
                      onClick={() => handleOpenTool('/split-pdf')}
                      className="min-h-[52px] p-3 rounded-card bg-surface hover:bg-black/5 dark:hover:bg-white/5 border border-border flex items-center justify-between text-left transition-colors group"
                    >
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-full bg-orange-500/15 text-orange-500 flex items-center justify-center">
                          <Scissors className="w-4 h-4" />
                        </div>
                        <div>
                          <span className="text-xs font-semibold text-mac-text block">Split PDF</span>
                          <span className="text-[11px] text-mac-secondary">Extract specific page ranges</span>
                        </div>
                      </div>
                      <ArrowRight className="w-4 h-4 text-mac-secondary group-hover:text-mac-text" />
                    </button>

                    <button
                      type="button"
                      onClick={() => handleOpenTool('/ocr-pdf')}
                      className="min-h-[52px] p-3 rounded-card bg-surface hover:bg-black/5 dark:hover:bg-white/5 border border-border flex items-center justify-between text-left transition-colors group"
                    >
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-full bg-cyan-500/15 text-cyan-500 flex items-center justify-center">
                          <ScanText className="w-4 h-4" />
                        </div>
                        <div>
                          <span className="text-xs font-semibold text-mac-text block">OCR PDF</span>
                          <span className="text-[11px] text-mac-secondary">Extract text from scanned PDF</span>
                        </div>
                      </div>
                      <ArrowRight className="w-4 h-4 text-mac-secondary group-hover:text-mac-text" />
                    </button>

                    <button
                      type="button"
                      onClick={() => handleOpenTool('/protect-pdf')}
                      className="min-h-[52px] p-3 rounded-card bg-surface hover:bg-black/5 dark:hover:bg-white/5 border border-border flex items-center justify-between text-left transition-colors group"
                    >
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-full bg-red-500/15 text-red-500 flex items-center justify-center">
                          <Lock className="w-4 h-4" />
                        </div>
                        <div>
                          <span className="text-xs font-semibold text-mac-text block">Protect PDF</span>
                          <span className="text-[11px] text-mac-secondary">Encrypt with password</span>
                        </div>
                      </div>
                      <ArrowRight className="w-4 h-4 text-mac-secondary group-hover:text-mac-text" />
                    </button>
                  </>
                )}
              </div>
            </div>
          </>
        )}

        {/* Privacy & OS Compatibility Note */}
        <div className="p-3.5 rounded-[10px] bg-black/[0.02] dark:bg-white/[0.02] border border-mac-separator/60 text-xs text-mac-secondary space-y-2">
          <div className="flex items-center gap-2 font-semibold text-mac-text text-[11px] uppercase tracking-wider">
            <Info className="w-3.5 h-3.5 text-mac-accent" />
            <span>PWA Share Target &amp; iOS Compatibility Note</span>
          </div>
          <p>{strings.shareTarget.iosNote}</p>
          <p className="text-[11px] text-mac-tertiary">
            {strings.common.zeroUploadsNotice}
          </p>
        </div>
      </div>
    </ToolLayout>
  );
};

