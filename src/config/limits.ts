const MB = 1024 * 1024;
const GB = 1024 * MB;

/**
 * Local-compute file size, count, and memory thresholds.
 * Hard caps exist only to avoid browser/WASM out-of-memory crashes;
 * warning thresholds inform users without blocking processing.
 */
export const LOCAL_LIMITS = {
  pdfWarnMB: 500,
  pdfWarnBytes: 500 * MB,
  pdfMergeTotalLabel: '1 GB',

  docxMaxMB: 250,
  docxMaxBytes: 250 * MB,
  docxWarnMB: 100,
  docxWarnBytes: 100 * MB,

  sheetMaxMB: 250,
  sheetMaxBytes: 250 * MB,
  sheetWarnMB: 75,
  sheetWarnBytes: 75 * MB,

  pptxMaxMB: 500,
  pptxMaxBytes: 500 * MB,
  pptxWarnMB: 150,
  pptxWarnBytes: 150 * MB,
  pptxInspectMaxBytes: 250 * MB,

  imageLabelMB: 500,
  ocrMaxLabelMB: 250,
  videoRecommendedMB: 500,

  rasterMemoryStandardBytes: 1 * GB,
  rasterMemoryLowBytes: 256 * MB,
  rasterLowMemoryPageThreshold: 25,

  pdfToWordMaxExtractedImages: 250,
  pdfToWordMaxSingleImageBytes: 32 * MB,
  pdfToWordMaxDecompressBytes: 128 * MB,
} as const;
