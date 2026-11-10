/**
 * Centralized English UI Strings Module for PaperForge
 * 
 * Contains all user-facing UI copy for accessibility, localizability,
 * consistency, and maintainability across mobile and desktop surfaces.
 */

export const strings = {
  common: {
    appName: 'PaperForge',
    tagline: 'Client-side PDF toolkit running 100% in your browser',
    privacyPill: 'Processed on your device',
    zeroUploadsNotice: 'Zero server uploads — 100% in-browser client-side RAM execution.',
    back: 'Back',
    backToAllTools: 'Back to all tools',
    forward: 'Forward',
    close: 'Close',
    done: 'Done',
    cancel: 'Cancel',
    remove: 'Remove',
    reset: 'Reset',
    retry: 'Try Again',
    startOver: 'Select Another File',
    download: 'Download PDF',
    downloadAgain: 'Download again',
    shareOrSave: 'Share / Save to Files',
    shareFallback: 'Save File',
    search: 'Search',
    searchPlaceholder: 'Search tools or drag a file...',
    searchShortcutHint: '⌘K',
    loading: 'Loading...',
    loadingToolWorkspace: 'Loading tool workspace...',
    tools: 'Tools',
    allTools: 'All Tools',
    switchTool: 'Switch PDF Tool',
    active: 'Active',
    beta: 'Beta',
    popular: 'Popular',
    dropFilesHere: 'Drop PDF files here',
    browseFiles: 'Browse files',
    chooseFiles: 'Choose files',
    fileSize: 'File size',
    pages: 'pages',
    page: 'page',
    moveUp: 'Move up',
    moveDown: 'Move down',
    moveLeft: 'Move left',
    moveRight: 'Move right',
    dragToReorder: 'Drag to reorder',
    dragHandle: 'Reorder handle',
  },

  navigation: {
    home: 'Home',
    toolsMenu: 'Tools',
    viewMenu: 'View',
    helpMenu: 'Help',
    lightTheme: 'Light Theme',
    darkTheme: 'Dark Theme',
    matchSystem: 'Match System',
    keyboardShortcuts: 'Keyboard Shortcuts',
    privacyArchitecture: 'Privacy Architecture',
    gitHubRepo: 'GitHub Repository',
    toggleSidebar: 'Toggle Sidebar',
    minimize: 'Minimize window',
    maximize: 'Expand window full screen',
    restore: 'Restore window',
    skipToMain: 'Skip to main content',
  },

  mobile: {
    searchButton: 'Search',
    toolsButton: 'Tools',
    openToolPicker: 'Open tool picker',
    quickActions: 'Quick actions',
    stickyActionLabel: 'Execute action',
  },

  offline: {
    statusOnline: 'Online',
    statusOffline: 'Offline ready',
    airplaneModeTipTitle: 'Offline Proof & Airplane Mode',
    airplaneModeTipBody: 'PaperForge runs 100% client-side in browser RAM with no server uploads. You can turn on Airplane mode right now to prove that all PDF processing happens locally on your device.',
    airplaneModeButton: 'Try airplane mode test',
    airplaneModeActive: 'You are currently offline. PaperForge continues to work completely.',
  },

  engineNotice: {
    ocr: {
      name: 'Neural OCR Engine',
      size: '~15 MB',
      description: 'First run downloads the offline Tesseract neural model once. It is cached in browser storage for instant offline use thereafter.',
      cachedBadge: 'Cached in browser',
    },
    office: {
      name: 'Client-side Office Engine',
      size: '~1.5 MB',
      description: 'Converts Office spreadsheets and presentations locally without sending documents to third-party cloud servers.',
    },
    qpdf: {
      name: 'QPDF WebAssembly Engine',
      size: '~1.8 MB WASM',
      description: 'Loads the compiled client-side QPDF binary into local WebAssembly memory to repair, linearize, or decrypt protected PDFs.',
    },
  },

  jpgToPdf: {
    scanWithCamera: 'Scan with camera',
    multiCaptureHint: 'Take photos with your phone camera or browse images to convert to PDF.',
    rotate90: 'Rotate 90°',
    cropEdges: 'Auto crop edges',
    addMoreImages: 'Add more images',
    generatePdf: 'Convert to PDF',
  },

  compressTarget: {
    title: 'Compress to Target Size',
    preset200KB: 'Under 200 KB',
    preset500KB: 'Under 500 KB',
    preset1MB: 'Under 1 MB',
    preset2MB: 'Under 2 MB',
    presetCustom: 'Custom target',
    targetSizeLabel: 'Target file size',
    customSizePlaceholder: 'Enter size in KB (e.g. 350)',
    estimating: 'Estimating optimal resolution and quality...',
    targetReached: 'Target reached',
    targetUnreachable: 'Cannot reach target size without making text unreadable. Compressed to closest readable size.',
    currentSize: 'Current size',
    targetSize: 'Target size',
    resultingSize: 'Resulting size',
    memoryGuardrailApplied: 'Optimized render DPI to stay safely within your device memory limit.',
  },

  shareTarget: {
    title: 'Received Shared Files',
    subtitle: 'PaperForge received files via Web Share Target. Processing occurs 100% locally on your phone.',
    chooseToolPrompt: 'Choose what you would like to do with these files:',
    noFilesFound: 'No shared files found in the temporary cache. Please try sharing from your app again.',
    iosNote: 'Note: Web Share Target is supported on Android Chrome (PWA installed). iOS Safari does not support the PWA Share Target standard yet; use standard file picker instead.',
    openInTool: 'Open in',
  },

  errors: {
    friendlyTitle: 'Operation Could Not Complete',
    copyDetails: 'Copy details',
    detailsCopied: 'Details copied to clipboard',
    reportProblem: 'Report a problem',
    githubIssue: 'Open GitHub Issue',
    mailto: 'Email Support',
    encryptedPdfNotice: 'This PDF is password-protected. Unlock it first.',
    unlockLink: 'Go to Unlock PDF',
  },
} as const;

export type UIStrings = typeof strings;

