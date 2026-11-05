import React, { Suspense, useEffect } from 'react';
import { BrowserRouter, Routes, Route, useLocation, Navigate } from 'react-router-dom';
import { ThemeProvider } from './context/ThemeContext';
import { Header } from './components/layout/Header';
import { Footer } from './components/layout/Footer';
import { Dock } from './components/layout/Dock';
import { ErrorBoundary } from './components/common/ErrorBoundary';
import { lazyWithRetry } from './utils/lazyWithRetry';
import { Loader2 } from 'lucide-react';
import { GlobalSpotlightModal } from './components/spotlight/GlobalSpotlightModal';

// Lazy loaded pages with automatic retry on chunk-hash mismatch after new deploys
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
const UnsupportedOffice = lazyWithRetry(() => import('./pages/UnsupportedOffice').then(m => ({ default: m.UnsupportedOffice })));
const Privacy = lazyWithRetry(() => import('./pages/Privacy').then(m => ({ default: m.Privacy })));
const NotFound = lazyWithRetry(() => import('./pages/NotFound').then(m => ({ default: m.NotFound })));

const ROUTE_METADATA: Record<string, { title: string; description: string }> = {
  '/': {
    title: 'PaperForge — 100% Client-Side PDF Toolkit',
    description: 'Merge, split, compress, organize, convert, and protect PDF files directly in your web browser. Zero server uploads, private and local processing.',
  },
  '/merge-pdf': {
    title: 'Merge PDF — PaperForge',
    description: 'Combine multiple PDF files into a single unified document in any order directly in your browser.',
  },
  '/split-pdf': {
    title: 'Split PDF — PaperForge',
    description: 'Separate individual pages or extract custom page ranges into new PDFs locally.',
  },
  '/compress-pdf': {
    title: 'Compress PDF — PaperForge',
    description: 'Reduce PDF file size while maintaining readability using client-side image recompression or stream optimization.',
  },
  '/pdf-to-jpg': {
    title: 'PDF to JPG / PNG — PaperForge',
    description: 'Convert every PDF page into high-resolution JPG or PNG images and download individually or as a ZIP archive.',
  },
  '/jpg-to-pdf': {
    title: 'JPG to PDF — PaperForge',
    description: 'Convert JPG, PNG, and WebP images into a clean PDF with custom margins and page sizing.',
  },
  '/rotate-pdf': {
    title: 'Rotate PDF Pages — PaperForge',
    description: 'Rotate individual pages or all pages 90°, 180°, or 270° clockwise in your browser.',
  },
  '/organize-pdf': {
    title: 'Organize PDF Pages — PaperForge',
    description: 'Drag and drop to reorder, delete, rotate, or duplicate pages visually.',
  },
  '/delete-pages': {
    title: 'Delete Pages from PDF — PaperForge',
    description: 'Select unwanted pages from your document and generate a trimmed PDF.',
  },
  '/extract-pages': {
    title: 'Extract Pages from PDF — PaperForge',
    description: 'Extract specific page numbers or ranges into separate PDF documents.',
  },
  '/add-page-numbers': {
    title: 'Add Page Numbers to PDF — PaperForge',
    description: 'Insert customizable page numbers, header/footer positioning, and formats.',
  },
  '/watermark': {
    title: 'Add Watermark to PDF — PaperForge',
    description: 'Apply custom text watermarks with opacity, rotation, and color controls.',
  },
  '/pdf-to-word': {
    title: 'PDF to Word (DOCX) — PaperForge',
    description: 'Client-side text and paragraph extraction into an editable DOCX Word document.',
  },
  '/word-to-pdf': {
    title: 'Word to PDF — PaperForge',
    description: 'Client-side typesetting of DOCX files into paginated, readable PDFs.',
  },
  '/excel-to-pdf': {
    title: 'Excel to PDF — PaperForge',
    description: 'Convert Excel spreadsheets (.xlsx, .xls) and CSV files into paginated PDF tables in your browser.',
  },
  '/powerpoint-to-pdf': {
    title: 'PowerPoint to PDF — PaperForge',
    description: 'Convert PowerPoint presentations (.pptx) into paginated PDF slide decks in your browser.',
  },
  '/add-text': {
    title: 'Add Text to PDF — PaperForge',
    description: 'Stamp custom text labels, notes, or coordinates onto any page.',
  },
  '/crop-pdf': {
    title: 'Crop PDF — PaperForge',
    description: 'Trim page margins and viewports to focus on essential document content.',
  },
  '/metadata': {
    title: 'PDF Metadata Editor — PaperForge',
    description: 'Inspect and edit document properties: Title, Author, Subject, and Keywords.',
  },
  '/ocr-pdf': {
    title: 'OCR Scanned PDF — PaperForge',
    description: 'Extract searchable text from scanned PDFs in-browser via Tesseract neural net.',
  },
  '/unlock-pdf': {
    title: 'Unlock PDF — PaperForge',
    description: 'Decrypt and remove password restrictions while preserving original text and vectors.',
  },
  '/protect-pdf': {
    title: 'Protect PDF (AES-256) — PaperForge',
    description: 'Encrypt any PDF with industry-standard AES-256 password protection entirely in your browser.',
  },
  '/privacy': {
    title: 'Privacy & Architecture — PaperForge',
    description: 'Learn how PaperForge protects confidential documents with 100% in-browser processing and zero cloud uploads.',
  },
};

function RouteMetaManager() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
    const meta = ROUTE_METADATA[pathname] || {
      title: 'Page Not Found (404) — PaperForge',
      description: 'The requested tool or page could not be found.',
    };
    document.title = meta.title;
    const metaDesc = document.querySelector('meta[name="description"]');
    if (metaDesc) {
      metaDesc.setAttribute('content', meta.description);
    }
  }, [pathname]);
  return null;
}

function PageLoader() {
  return (
    <div className="min-h-[50vh] flex flex-col items-center justify-center gap-3">
      <Loader2 className="w-8 h-8 animate-spin text-mac-accent" />
      <span className="text-[13px] text-mac-secondary font-medium">Loading tool workspace...</span>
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

export function App() {
  return (
    <ThemeProvider>
      <BrowserRouter>
        <RouteMetaManager />
        <GlobalSpotlightManager />
        <ErrorBoundary>
          <div className="flex flex-col min-h-screen bg-transparent text-mac-text">
            <Header />
            <main className="flex-grow pb-16 sm:pb-20">
              <Suspense fallback={<PageLoader />}>
                <Routes>
                  <Route path="/_test-crash" element={<TestCrash />} />
                  <Route path="/" element={<Home />} />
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
                  <Route path="/privacy" element={<Privacy />} />
                  <Route path="*" element={<NotFound />} />
                </Routes>
              </Suspense>
            </main>
            <Footer />
            <Dock />
          </div>
        </ErrorBoundary>
      </BrowserRouter>
    </ThemeProvider>
  );
}

export default App;
