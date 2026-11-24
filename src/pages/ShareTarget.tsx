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
          const cache = await caches.open('clinch-share-target');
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
              Share a PDF or image directly from your Android phone's share sheet into Clinch.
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
                    className="flex items-center gap-3 p-2.5 rounded-control bg-[var(--bg-inset)] border border-[var(--border)]"
                  >
                    <div className="w-8 h-8 rounded-[6px] bg-[var(--accent-tint)] text-[var(--accent-text)] flex items-center justify-center shrink-0">
                      {f.type.includes('pdf') ? (
                        <FileText className="w-4 h-4" />
                      ) : (
                        <ImageIcon className="w-4 h-4" />
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="text-base font-medium text-text-1 truncate" title={f.name}>
                        {f.name}
                      </div>
                      <div className="text-caption text-text-2 tabular-nums">
                        {formatFileSize(f.size)}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Action Tool Chooser */}
            <div className="space-y-2.5">
              <h4 className="text-sm font-semibold text-text-1">
                {strings.shareTarget.chooseToolPrompt}
              </h4>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {isImageBatch ? (
                  <button
                    type="button"
                    onClick={() => handleOpenTool('/jpg-to-pdf')}
                    className="min-h-[52px] p-3 rounded-card bg-[var(--bg-card)] hover:bg-[var(--bg-hover)] border border-[var(--border)] flex items-center justify-between text-left transition-colors group"
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-full bg-[var(--cat-convert-bg)] text-[var(--cat-convert)] flex items-center justify-center">
                        <ImageIcon className="w-4 h-4" />
                      </div>
                      <div>
                        <span className="text-sm font-semibold text-text-1 block">JPG to PDF</span>
                        <span className="text-caption text-text-2">Convert images into a clean PDF</span>
                      </div>
                    </div>
                    <ArrowRight className="w-4 h-4 text-text-2 group-hover:text-text-1" />
                  </button>
                ) : (
                  <>
                    <button
                      type="button"
                      onClick={() => handleOpenTool('/compress-pdf')}
                      className="min-h-[52px] p-3 rounded-card bg-[var(--bg-card)] hover:bg-[var(--bg-hover)] border border-[var(--border)] flex items-center justify-between text-left transition-colors group"
                    >
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-full bg-[var(--cat-optimize-bg)] text-[var(--cat-optimize)] flex items-center justify-center">
                          <Minimize2 className="w-4 h-4" />
                        </div>
                        <div>
                          <span className="text-sm font-semibold text-text-1 block">Compress PDF</span>
                          <span className="text-caption text-text-2">Shrink file size for easy sharing</span>
                        </div>
                      </div>
                      <ArrowRight className="w-4 h-4 text-text-2 group-hover:text-text-1" />
                    </button>

                    <button
                      type="button"
                      onClick={() => handleOpenTool('/merge-pdf')}
                      className="min-h-[52px] p-3 rounded-card bg-[var(--bg-card)] hover:bg-[var(--bg-hover)] border border-[var(--border)] flex items-center justify-between text-left transition-colors group"
                    >
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-full bg-[var(--cat-organize-bg)] text-[var(--cat-organize)] flex items-center justify-center">
                          <Layers className="w-4 h-4" />
                        </div>
                        <div>
                          <span className="text-sm font-semibold text-text-1 block">Merge PDF</span>
                          <span className="text-caption text-text-2">Combine with other documents</span>
                        </div>
                      </div>
                      <ArrowRight className="w-4 h-4 text-text-2 group-hover:text-text-1" />
                    </button>

                    <button
                      type="button"
                      onClick={() => handleOpenTool('/organize-pdf')}
                      className="min-h-[52px] p-3 rounded-card bg-[var(--bg-card)] hover:bg-[var(--bg-hover)] border border-[var(--border)] flex items-center justify-between text-left transition-colors group"
                    >
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-full bg-[var(--cat-organize-bg)] text-[var(--cat-organize)] flex items-center justify-center">
                          <LayoutGrid className="w-4 h-4" />
                        </div>
                        <div>
                          <span className="text-sm font-semibold text-text-1 block">Organize Pages</span>
                          <span className="text-caption text-text-2">Rearrange, rotate, delete</span>
                        </div>
                      </div>
                      <ArrowRight className="w-4 h-4 text-text-2 group-hover:text-text-1" />
                    </button>

                    <button
                      type="button"
                      onClick={() => handleOpenTool('/split-pdf')}
                      className="min-h-[52px] p-3 rounded-card bg-[var(--bg-card)] hover:bg-[var(--bg-hover)] border border-[var(--border)] flex items-center justify-between text-left transition-colors group"
                    >
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-full bg-[var(--cat-organize-bg)] text-[var(--cat-organize)] flex items-center justify-center">
                          <Scissors className="w-4 h-4" />
                        </div>
                        <div>
                          <span className="text-sm font-semibold text-text-1 block">Split PDF</span>
                          <span className="text-caption text-text-2">Extract specific page ranges</span>
                        </div>
                      </div>
                      <ArrowRight className="w-4 h-4 text-text-2 group-hover:text-text-1" />
                    </button>

                    <button
                      type="button"
                      onClick={() => handleOpenTool('/ocr-pdf')}
                      className="min-h-[52px] p-3 rounded-card bg-[var(--bg-card)] hover:bg-[var(--bg-hover)] border border-[var(--border)] flex items-center justify-between text-left transition-colors group"
                    >
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-full bg-[var(--cat-convert-bg)] text-[var(--cat-convert)] flex items-center justify-center">
                          <ScanText className="w-4 h-4" />
                        </div>
                        <div>
                          <span className="text-sm font-semibold text-text-1 block">OCR PDF</span>
                          <span className="text-caption text-text-2">Extract text from scanned PDF</span>
                        </div>
                      </div>
                      <ArrowRight className="w-4 h-4 text-text-2 group-hover:text-text-1" />
                    </button>

                    <button
                      type="button"
                      onClick={() => handleOpenTool('/protect-pdf')}
                      className="min-h-[52px] p-3 rounded-card bg-[var(--bg-card)] hover:bg-[var(--bg-hover)] border border-[var(--border)] flex items-center justify-between text-left transition-colors group"
                    >
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-full bg-[var(--cat-edit-bg)] text-[var(--cat-edit)] flex items-center justify-center">
                          <Lock className="w-4 h-4" />
                        </div>
                        <div>
                          <span className="text-sm font-semibold text-text-1 block">Protect PDF</span>
                          <span className="text-caption text-text-2">Encrypt with password</span>
                        </div>
                      </div>
                      <ArrowRight className="w-4 h-4 text-text-2 group-hover:text-text-1" />
                    </button>
                  </>
                )}
              </div>
            </div>
          </>
        )}

        {/* Privacy & OS Compatibility Note */}
        <div className="p-3.5 rounded-[10px] bg-[var(--bg-card)] border border-[var(--border)] text-sm text-text-2 space-y-2">
          <div className="flex items-center gap-2 font-semibold text-text-1 text-xs capitalize tracking-normal">
            <Info className="w-3.5 h-3.5 text-accent" />
            <span>PWA share target &amp; iOS compatibility note</span>
          </div>
          <p>{strings.shareTarget.iosNote}</p>
          <p className="text-sm text-text-3">
            {strings.common.zeroUploadsNotice}
          </p>
        </div>
      </div>
    </ToolLayout>
  );
};

