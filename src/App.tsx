import React, { Suspense, useEffect } from 'react';
import { BrowserRouter, Routes, Route, useLocation } from 'react-router-dom';
import { ThemeProvider } from './context/ThemeContext';
import { DockProvider } from './context/DockContext';
import { WindowProvider } from './context/WindowContext';
import { AppWindowLayout } from './components/layout/AppWindowLayout';
import { Header } from './components/layout/Header';
import { Dock } from './components/layout/Dock';
import { ErrorBoundary } from './components/common/ErrorBoundary';
import { UnsupportedBrowserBanner } from './components/common/UnsupportedBrowserBanner';
import { lazyWithRetry } from './utils/lazyWithRetry';
import { useIsMobile } from './hooks/useIsMobile';
import { ArrowLeft, Loader2 } from 'lucide-react';
import { GlobalSpotlightModal } from './components/spotlight/GlobalSpotlightModal';
import { updateRouteSEO } from './utils/seo';

// Lazy loaded desktop pages with automatic retry on chunk-hash mismatch after new deploys
const Home = lazyWithRetry(() => import('./pages/Home').then(m => ({ default: m.Home })));
const MergePDF = lazyWithRetry(() => import('./pages/MergePDF').then(m => ({ default: m.MergePDF })));
const SplitPDF = lazyWithRetry(() => import('./pages/SplitPDF').then(m => ({ default: m.SplitPDF })));
const CompressPDF = lazyWithRetry(() => import('./pages/CompressPDF').then(m => ({ default: m.CompressPDF })));
const PDFToJPG = lazyWithRetry(() => import('./pages/PDFToJPG').then(m => ({ default: m.PDFToJPG })));
const JPGToPDF = lazyWithRetry(() => import('./pages/JPGToPDF').then(m => ({ default: m.JPGToPDF })));
const RotatePDF = lazyWithRetry(() => import('./pages/RotatePDF').then(m => ({ default: m.RotatePDF })));
const OrganizePDF = lazyWithRetry(() => import('./pages/OrganizePDF').then(m => ({ default: m.OrganizePDF })));
const DeletePages = lazyWithRetry(() => import('./pages/DeletePages').then(m => ({ default: m.DeletePages })));
const ExtractPages = lazyWithRetry(() => import('./pages/ExtractPages').then(m => ({ default: m.ExtractPages })));
const AddPageNumbers = lazyWithRetry(() => import('./pages/AddPageNumbers').then(m => ({ default: m.AddPageNumbers })));
const WatermarkPDF = lazyWithRetry(() => import('./pages/WatermarkPDF').then(m => ({ default: m.WatermarkPDF })));
const PDFEditor = lazyWithRetry(() => import('./pages/PDFEditor').then(m => ({ default: m.PDFEditor })));
const PDFToWord = lazyWithRetry(() => import('./pages/PDFToWord').then(m => ({ default: m.PDFToWord })));
const WordToPDF = lazyWithRetry(() => import('./pages/WordToPDF').then(m => ({ default: m.WordToPDF })));
const AddTextPDF = lazyWithRetry(() => import('./pages/AddTextPDF').then(m => ({ default: m.AddTextPDF })));
const CropPDF = lazyWithRetry(() => import('./pages/CropPDF').then(m => ({ default: m.CropPDF })));
const PDFMetadata = lazyWithRetry(() => import('./pages/PDFMetadata').then(m => ({ default: m.PDFMetadata })));
const OCRPDF = lazyWithRetry(() => import('./pages/OCRPDF').then(m => ({ default: m.OCRPDF })));
const UnlockPDF = lazyWithRetry(() => import('./pages/UnlockPDF').then(m => ({ default: m.UnlockPDF })));
const ProtectPDF = lazyWithRetry(() => import('./pages/ProtectPDF').then(m => ({ default: m.ProtectPDF })));
const ExcelToPDF = lazyWithRetry(() => import('./pages/ExcelToPDF').then(m => ({ default: m.ExcelToPDF })));
const PowerPointToPDF = lazyWithRetry(() => import('./pages/PowerPointToPDF').then(m => ({ default: m.PowerPointToPDF })));
const ImageStudio = lazyWithRetry(() => import('./pages/ImageStudio').then(m => ({ default: m.ImageStudio })));
const MacConverter = lazyWithRetry(() => import('./pages/MacConverter').then(m => ({ default: m.MacConverter })));
const VideoConverter = lazyWithRetry(() => import('./pages/VideoConverter').then(m => ({ default: m.VideoConverter })));
const Privacy = lazyWithRetry(() => import('./pages/Privacy').then(m => ({ default: m.Privacy })));
const Terms = lazyWithRetry(() => import('./pages/Terms').then(m => ({ default: m.Terms })));
const Licenses = lazyWithRetry(() => import('./pages/Licenses').then(m => ({ default: m.Licenses })));
const ShareTarget = lazyWithRetry(() => import('./pages/ShareTarget').then(m => ({ default: m.ShareTarget })));
const NotFound = lazyWithRetry(() => import('./pages/NotFound').then(m => ({ default: m.NotFound })));
const Styleguide = import.meta.env.DEV ? lazyWithRetry(() => import('./pages/Styleguide').then(m => ({ default: m.Styleguide }))) : null;

// Lazy-loaded phone-specific mobile shell & screens (< 768px)
const MobileLayout = lazyWithRetry(() => import('./components/mobile/MobileLayout').then(m => ({ default: m.MobileLayout })));
const MobileHome = lazyWithRetry(() => import('./pages/mobile/MobileHome').then(m => ({ default: m.MobileHome })));
const MobileAllTools = lazyWithRetry(() => import('./pages/mobile/MobileAllTools').then(m => ({ default: m.MobileAllTools })));
const MobileRecent = lazyWithRetry(() => import('./pages/mobile/MobileRecent').then(m => ({ default: m.MobileRecent })));
const MobileSettings = lazyWithRetry(() => import('./pages/mobile/MobileSettings').then(m => ({ default: m.MobileSettings })));
const MobileCompress = lazyWithRetry(() => import('./pages/mobile/tools/MobileCompress').then(m => ({ default: m.MobileCompress })));
const MobileMerge = lazyWithRetry(() => import('./pages/mobile/tools/MobileMerge').then(m => ({ default: m.MobileMerge })));
const MobileProtect = lazyWithRetry(() => import('./pages/mobile/tools/MobileProtect').then(m => ({ default: m.MobileProtect })));

function RouteMetaManager() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
    updateRouteSEO(pathname);

    // Ensure favicon links include cache-busting version parameter to defeat stale browser icon cache
    const faviconLinks = document.querySelectorAll<HTMLLinkElement>("link[rel='icon'], link[rel='shortcut icon']");
    faviconLinks.forEach(link => {
      const rawHref = link.getAttribute('href');
      if (rawHref && !rawHref.includes('v=')) {
        const separator = rawHref.includes('?') ? '&' : '?';
        link.setAttribute('href', `${rawHref}${separator}v=3`);
      }
    });
  }, [pathname]);
  return null;
}

function PageLoader() {
  return (
    <div className="min-h-[50vh] flex flex-col items-center justify-center gap-3">
      <Loader2 className="w-8 h-8 animate-spin text-mac-accent" />
      <span className="text-caption text-text-2 font-medium">Loading tool workspace...</span>
    </div>
  );
}

function GlobalSpotlightManager() {
  const [isOpen, setIsOpen] = React.useState(false);
  const location = useLocation();

  useEffect(() => {
    const handleOpen = () => setIsOpen(true);
    window.addEventListener('open-global-spotlight', handleOpen);
    return () => window.removeEventListener('open-global-spotlight', handleOpen);
  }, []);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        if (location.pathname === '/') {
          return;
        }
        e.preventDefault();
        setIsOpen(prev => !prev);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [location.pathname]);

  useEffect(() => {
    setIsOpen(false);
  }, [location.pathname]);

  return <GlobalSpotlightModal isOpen={isOpen} onClose={() => setIsOpen(false)} />;
}

// Component to test ErrorBoundary recovery deterministically
function TestCrash(): JSX.Element {
  throw new Error('Simulated unrecoverable crash');
}

function AppShell() {
  const location = useLocation();
  const isMobile = useIsMobile();

  // Keep the editor mounted across viewport changes so in-memory edits survive resizing.
  if (location.pathname === '/edit-pdf') {
    return (
      <div className="h-[100dvh] w-full flex flex-col overflow-hidden bg-[var(--bg-canvas)] text-[var(--text-1)]">
        <header className="h-12 shrink-0 flex items-center gap-3 px-3 sm:px-5 border-b border-[var(--border)] bg-[var(--bg-sidebar)]">
          <a href="/" aria-label="Back to Clinch home" className="inline-flex items-center gap-2 rounded-control px-2 py-1.5 text-label-md text-[var(--text-2)] hover:bg-[var(--bg-hover)] focus-visible:outline-2 focus-visible:outline-[var(--focus-ring)]">
            <ArrowLeft className="w-4 h-4" aria-hidden="true" /> Clinch
          </a>
          <span className="h-4 w-px bg-[var(--border)]" aria-hidden="true" />
          <span className="font-headline text-label-md font-semibold">PDF Editor</span>
        </header>
        <main id="main-content" className="flex-1 min-h-0 flex flex-col">
          <ErrorBoundary resetKey={location.pathname}>
            <Suspense fallback={<PageLoader />}><PDFEditor /></Suspense>
          </ErrorBoundary>
        </main>
      </div>
    );
  }

  // Mobile Phone Experience (< 768px)
  if (isMobile) {
    return (
      <>
        <a
          href="#mobile-main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-[9999] focus:px-4 focus:py-2 focus:bg-light-primary dark:focus:bg-dark-primary focus:text-white focus:rounded-control text-xs font-medium shadow-lg transition-transform"
        >
          Skip to main content
        </a>
        <div className="min-h-[100dvh] w-full min-w-[320px] bg-light-background dark:bg-dark-background text-light-on-surface dark:text-dark-on-surface flex flex-col items-center overflow-x-auto">
          <div className="w-full min-w-[320px] max-w-[430px] flex-1 flex flex-col">
            <UnsupportedBrowserBanner />
          <ErrorBoundary resetKey={location.pathname}>
            <Suspense fallback={<PageLoader />}>
              <Routes>
                {(import.meta.env.DEV || import.meta.env.MODE === 'test' || (typeof window !== 'undefined' && new URLSearchParams(window.location.search).get('test') === '1')) && (
                  <Route path="/_test-crash" element={<TestCrash />} />
                )}
                <Route element={<MobileLayout />}>
                  <Route path="/" element={<MobileHome />} />
                  <Route path="/all-tools" element={<MobileAllTools />} />
                  <Route path="/recent" element={<MobileRecent />} />
                  <Route path="/settings" element={<MobileSettings />} />
                  <Route path="/compress-pdf" element={<MobileCompress />} />
                  <Route path="/merge-pdf" element={<MobileMerge />} />
                  <Route path="/protect-pdf" element={<MobileProtect />} />

                  {/* Standard tool routes in mobile container */}
                  <Route path="/split-pdf" element={<SplitPDF />} />
                  <Route path="/pdf-to-jpg" element={<PDFToJPG />} />
                  <Route path="/jpg-to-pdf" element={<JPGToPDF />} />
                  <Route path="/rotate-pdf" element={<RotatePDF />} />
                  <Route path="/organize-pdf" element={<OrganizePDF />} />
                  <Route path="/delete-pages" element={<DeletePages />} />
                  <Route path="/extract-pages" element={<ExtractPages />} />
                  <Route path="/add-page-numbers" element={<AddPageNumbers />} />
                  <Route path="/watermark" element={<WatermarkPDF />} />
                  <Route path="/pdf-to-word" element={<PDFToWord />} />
                  <Route path="/word-to-pdf" element={<WordToPDF />} />
                  <Route path="/add-text" element={<AddTextPDF />} />
                  <Route path="/crop-pdf" element={<CropPDF />} />
                  <Route path="/metadata" element={<PDFMetadata />} />
                  <Route path="/ocr-pdf" element={<OCRPDF />} />
                  <Route path="/unlock-pdf" element={<UnlockPDF />} />
                  <Route path="/excel-to-pdf" element={<ExcelToPDF />} />
                  <Route path="/powerpoint-to-pdf" element={<PowerPointToPDF />} />
                  <Route path="/resize-image" element={<ImageStudio initialMode="resize" />} />
                  <Route path="/compress-image" element={<ImageStudio initialMode="compress" />} />
                  <Route path="/convert-image" element={<ImageStudio initialMode="convert" />} />
                  <Route path="/edit-image" element={<ImageStudio initialMode="edit" />} />
                  <Route path="/image-studio" element={<ImageStudio initialMode="resize" />} />
                  <Route path="/mac-files" element={<MacConverter />} />
                  <Route path="/video-converter" element={<VideoConverter />} />
                  <Route path="/privacy" element={<Privacy />} />
                  <Route path="/terms" element={<Terms />} />
                  <Route path="/licenses" element={<Licenses />} />
                  <Route path="/share-target" element={<ShareTarget />} />
                  <Route path="*" element={<NotFound />} />
                </Route>
              </Routes>
            </Suspense>
          </ErrorBoundary>
          </div>
        </div>
      </>
    );
  }

  // Desktop Shell (>= 768px) - 100% Unchanged
  return (
    <>
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-[9999] focus:px-4 focus:py-2 focus:bg-mac-accent focus:text-white focus:rounded-control text-xs font-medium shadow-lg transition-transform"
      >
        Skip to main content
      </a>
      <div className="w-full min-h-screen bg-[var(--bg-canvas)] text-mac-text flex flex-col items-center overflow-x-auto">
        <div className="w-full min-w-[768px] max-w-[1440px] flex flex-col min-h-screen min-[901px]:h-screen min-[901px]:overflow-hidden bg-[var(--bg-window)] border-x border-[var(--border)] shadow-sm">
          <UnsupportedBrowserBanner />
          <Header />
          <main id="main-content" tabIndex={-1} className="flex-grow min-h-0 outline-none flex flex-col min-[901px]:overflow-hidden">
          <ErrorBoundary resetKey={location.pathname}>
            <Suspense fallback={<PageLoader />}>
              <Routes>
                {(import.meta.env.DEV || import.meta.env.MODE === 'test' || (typeof window !== 'undefined' && new URLSearchParams(window.location.search).get('test') === '1')) && (
                  <Route path="/_test-crash" element={<TestCrash />} />
                )}
                <Route element={<AppWindowLayout />}>
                  <Route path="/" element={<Home />} />
                  <Route path="/all-tools" element={<Home />} />
                  <Route path="/recent" element={<Home />} />
                  <Route path="/settings" element={<Home />} />
                  <Route path="/merge-pdf" element={<MergePDF />} />
                  <Route path="/split-pdf" element={<SplitPDF />} />
                  <Route path="/compress-pdf" element={<CompressPDF />} />
                  <Route path="/pdf-to-jpg" element={<PDFToJPG />} />
                  <Route path="/jpg-to-pdf" element={<JPGToPDF />} />
                  <Route path="/rotate-pdf" element={<RotatePDF />} />
                  <Route path="/organize-pdf" element={<OrganizePDF />} />
                  <Route path="/delete-pages" element={<DeletePages />} />
                  <Route path="/extract-pages" element={<ExtractPages />} />
                  <Route path="/add-page-numbers" element={<AddPageNumbers />} />
                  <Route path="/watermark" element={<WatermarkPDF />} />
                  <Route path="/pdf-to-word" element={<PDFToWord />} />
                  <Route path="/word-to-pdf" element={<WordToPDF />} />
                  <Route path="/add-text" element={<AddTextPDF />} />
                  <Route path="/crop-pdf" element={<CropPDF />} />
                  <Route path="/metadata" element={<PDFMetadata />} />
                  <Route path="/ocr-pdf" element={<OCRPDF />} />
                  <Route path="/unlock-pdf" element={<UnlockPDF />} />
                  <Route path="/protect-pdf" element={<ProtectPDF />} />
                  <Route path="/excel-to-pdf" element={<ExcelToPDF />} />
                  <Route path="/powerpoint-to-pdf" element={<PowerPointToPDF />} />
                  <Route path="/resize-image" element={<ImageStudio initialMode="resize" />} />
                  <Route path="/compress-image" element={<ImageStudio initialMode="compress" />} />
                  <Route path="/convert-image" element={<ImageStudio initialMode="convert" />} />
                  <Route path="/edit-image" element={<ImageStudio initialMode="edit" />} />
                  <Route path="/image-studio" element={<ImageStudio initialMode="resize" />} />
                  <Route path="/mac-files" element={<MacConverter />} />
                  <Route path="/video-converter" element={<VideoConverter />} />
                  <Route path="/privacy" element={<Privacy />} />
                  <Route path="/terms" element={<Terms />} />
                  <Route path="/licenses" element={<Licenses />} />
                  <Route path="/share-target" element={<ShareTarget />} />
                  {import.meta.env.DEV && Styleguide && <Route path="/_styleguide" element={<Styleguide />} />}
                  <Route path="*" element={<NotFound />} />
                </Route>
              </Routes>
            </Suspense>
          </ErrorBoundary>
        </main>
        <Dock />
        </div>
      </div>
    </>
  );
}

export function App() {
  return (
    <ThemeProvider>
      <DockProvider>
        <WindowProvider>
          <BrowserRouter>
            <RouteMetaManager />
            <GlobalSpotlightManager />
            <AppShell />
          </BrowserRouter>
        </WindowProvider>
      </DockProvider>
    </ThemeProvider>
  );
}

export default App;
