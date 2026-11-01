import React, { Suspense, lazy, useEffect } from 'react';
import { BrowserRouter, Routes, Route, useLocation, Navigate } from 'react-router-dom';
import { Header } from './components/layout/Header';
import { Footer } from './components/layout/Footer';
import { Loader2 } from 'lucide-react';

// Lazy loaded pages for optimal code splitting & initial performance
const Home = lazy(() => import('./pages/Home').then(m => ({ default: m.Home })));
const MergePDF = lazy(() => import('./pages/MergePDF').then(m => ({ default: m.MergePDF })));
const SplitPDF = lazy(() => import('./pages/SplitPDF').then(m => ({ default: m.SplitPDF })));
const CompressPDF = lazy(() => import('./pages/CompressPDF').then(m => ({ default: m.CompressPDF })));
const PDFToJPG = lazy(() => import('./pages/PDFToJPG').then(m => ({ default: m.PDFToJPG })));
const JPGToPDF = lazy(() => import('./pages/JPGToPDF').then(m => ({ default: m.JPGToPDF })));
const RotatePDF = lazy(() => import('./pages/RotatePDF').then(m => ({ default: m.RotatePDF })));
const OrganizePDF = lazy(() => import('./pages/OrganizePDF').then(m => ({ default: m.OrganizePDF })));
const DeletePages = lazy(() => import('./pages/DeletePages').then(m => ({ default: m.DeletePages })));
const ExtractPages = lazy(() => import('./pages/ExtractPages').then(m => ({ default: m.ExtractPages })));
const AddPageNumbers = lazy(() => import('./pages/AddPageNumbers').then(m => ({ default: m.AddPageNumbers })));
const WatermarkPDF = lazy(() => import('./pages/WatermarkPDF').then(m => ({ default: m.WatermarkPDF })));
const PDFToWord = lazy(() => import('./pages/PDFToWord').then(m => ({ default: m.PDFToWord })));
const WordToPDF = lazy(() => import('./pages/WordToPDF').then(m => ({ default: m.WordToPDF })));
const AddTextPDF = lazy(() => import('./pages/AddTextPDF').then(m => ({ default: m.AddTextPDF })));
const CropPDF = lazy(() => import('./pages/CropPDF').then(m => ({ default: m.CropPDF })));
const PDFMetadata = lazy(() => import('./pages/PDFMetadata').then(m => ({ default: m.PDFMetadata })));
const OCRPDF = lazy(() => import('./pages/OCRPDF').then(m => ({ default: m.OCRPDF })));
const UnlockPDF = lazy(() => import('./pages/UnlockPDF').then(m => ({ default: m.UnlockPDF })));
const ProtectPDF = lazy(() => import('./pages/ProtectPDF').then(m => ({ default: m.ProtectPDF })));
const ExcelToPDF = lazy(() => import('./pages/ExcelToPDF').then(m => ({ default: m.ExcelToPDF })));
const PowerPointToPDF = lazy(() => import('./pages/PowerPointToPDF').then(m => ({ default: m.PowerPointToPDF })));
const UnsupportedOffice = lazy(() => import('./pages/UnsupportedOffice').then(m => ({ default: m.UnsupportedOffice })));
const Privacy = lazy(() => import('./pages/Privacy').then(m => ({ default: m.Privacy })));

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
}

function PageLoader() {
  return (
    <div className="min-h-[50vh] flex flex-col items-center justify-center gap-3">
      <Loader2 className="w-8 h-8 animate-spin text-accent" />
      <span className="text-xs text-secondary font-medium">Loading tool workspace...</span>
    </div>
  );
}

export function App() {
  return (
    <BrowserRouter>
      <ScrollToTop />
      <div className="flex flex-col min-h-screen bg-bg text-primary">
        <Header />
        <main className="flex-grow">
          <Suspense fallback={<PageLoader />}>
            <Routes>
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
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </Suspense>
        </main>
        <Footer />
      </div>
    </BrowserRouter>
  );
}

export default App;
