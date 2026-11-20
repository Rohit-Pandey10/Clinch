import { REPO_URL } from '../config/brand';

/**
 * Sanitized friendly error classification and diagnostic reporting.
 * Strictly guarantees that file names, file contents, and personal data are NEVER captured.
 */

export interface FriendlyErrorInfo {
  code: string;
  title: string;
  whatHappened: string;
  whatToDoNext: string;
  browserInfo: string;
  fileSizeBucket: string;
  appVersion: string;
  rawMessage: string;
}

export const APP_VERSION = '1.0.0';
export const GITHUB_REPO_URL = REPO_URL;

/**
 * Returns a coarse file size bucket without exposing exact bytes.
 */
export function getFileSizeBucket(bytes?: number): string {
  if (bytes === undefined || bytes === null || isNaN(bytes)) return 'Unknown';
  if (bytes < 1 * 1024 * 1024) return '< 1 MB';
  if (bytes < 5 * 1024 * 1024) return '1 – 5 MB';
  if (bytes < 25 * 1024 * 1024) return '5 – 25 MB';
  if (bytes < 50 * 1024 * 1024) return '25 – 50 MB';
  if (bytes < 100 * 1024 * 1024) return '50 – 100 MB';
  return '> 100 MB';
}

/**
 * Returns a clean browser summary without full user agent tracking strings.
 */
export function getSanitizedBrowserInfo(): string {
  if (typeof navigator === 'undefined') return 'Unknown Browser';
  const ua = navigator.userAgent;

  let os = 'Unknown OS';
  if (/Macintosh|Mac OS X/i.test(ua)) os = 'macOS';
  else if (/iPhone|iPad|iPod/i.test(ua)) os = 'iOS';
  else if (/Windows/i.test(ua)) os = 'Windows';
  else if (/Android/i.test(ua)) os = 'Android';
  else if (/Linux/i.test(ua)) os = 'Linux';

  let browser = 'Unknown Browser';
  if (/Firefox\/(\d+)/i.test(ua)) {
    browser = `Firefox ${RegExp.$1}`;
  } else if (/Edg\/(\d+)/i.test(ua)) {
    browser = `Edge ${RegExp.$1}`;
  } else if (/Chrome\/(\d+)/i.test(ua) && !/Edg/i.test(ua)) {
    browser = `Chrome ${RegExp.$1}`;
  } else if (/Version\/(\d+).*Safari/i.test(ua)) {
    browser = `Safari ${RegExp.$1}`;
  }

  return `${browser} on ${os}`;
}

/**
 * Classifies any error into a user-friendly code, plain-English summary, and next steps.
 */
export function categorizeError(
  error: unknown,
  _toolName: string = 'PDF Tool',
  fileSize?: number
): FriendlyErrorInfo {
  const message = error instanceof Error ? error.message : String(error || 'Unknown error');
  const lowerMsg = message.toLowerCase();

  const browserInfo = getSanitizedBrowserInfo();
  const fileSizeBucket = getFileSizeBucket(fileSize);

  // 1. Password protection / encryption
  if (
    lowerMsg.includes('password') ||
    lowerMsg.includes('encrypted') ||
    lowerMsg.includes('passwordexception') ||
    lowerMsg.includes('needs a password')
  ) {
    return {
      code: 'ERR_PASSWORD_PROTECTED',
      title: 'Password Protected File',
      whatHappened: 'This PDF document is encrypted with a password.',
      whatToDoNext: 'Unlock this document first using your password in the Unlock PDF tool.',
      browserInfo,
      fileSizeBucket,
      appVersion: APP_VERSION,
      rawMessage: message,
    };
  }

  // 2. Memory / Capacity / OOM
  if (
    lowerMsg.includes('out of memory') ||
    lowerMsg.includes('memory') ||
    lowerMsg.includes('allocation') ||
    lowerMsg.includes('exceeded') ||
    lowerMsg.includes('heap')
  ) {
    return {
      code: 'ERR_MEM_CAPACITY',
      title: 'Device Memory Limit Exceeded',
      whatHappened: 'The document requires more memory than your browser can allocate.',
      whatToDoNext: 'Try choosing a lighter quality preset, splitting the document into smaller parts, or closing background browser tabs.',
      browserInfo,
      fileSizeBucket,
      appVersion: APP_VERSION,
      rawMessage: message,
    };
  }

  // 3. Canvas size or dimension limit
  if (
    lowerMsg.includes('canvas') ||
    lowerMsg.includes('pixel') ||
    lowerMsg.includes('dimension') ||
    lowerMsg.includes('context not available')
  ) {
    return {
      code: 'ERR_CANVAS_LIMIT',
      title: 'Canvas Surface Dimension Limit',
      whatHappened: 'The page pixel dimensions exceed your browser’s maximum graphic surface limits.',
      whatToDoNext: 'Try reducing the raster DPI or scale setting.',
      browserInfo,
      fileSizeBucket,
      appVersion: APP_VERSION,
      rawMessage: message,
    };
  }

  // 4. Cancellation
  if (lowerMsg.includes('abort') || lowerMsg.includes('cancel')) {
    return {
      code: 'ERR_CANCELLED',
      title: 'Operation Cancelled',
      whatHappened: 'The operation was stopped by user request.',
      whatToDoNext: 'Click Try Again whenever you are ready to resume processing.',
      browserInfo,
      fileSizeBucket,
      appVersion: APP_VERSION,
      rawMessage: message,
    };
  }

  // 5. Corrupt / invalid PDF format
  if (
    lowerMsg.includes('corrupt') ||
    lowerMsg.includes('invalid pdf') ||
    lowerMsg.includes('bad xref') ||
    lowerMsg.includes('magic bytes') ||
    lowerMsg.includes('not a pdf') ||
    lowerMsg.includes('parse')
  ) {
    return {
      code: 'ERR_CORRUPT_INPUT',
      title: 'Invalid or Damaged Document',
      whatHappened: 'The document file format is damaged, malformed, or missing standard headers.',
      whatToDoNext: 'Open the file in a PDF viewer and re-export it, or check that the file is not corrupted.',
      browserInfo,
      fileSizeBucket,
      appVersion: APP_VERSION,
      rawMessage: message,
    };
  }

  // 6. WebAssembly / Worker issue
  if (lowerMsg.includes('wasm') || lowerMsg.includes('worker')) {
    return {
      code: 'ERR_WORKER_SUBSYSTEM',
      title: 'Browser Engine Worker Error',
      whatHappened: 'A background WebAssembly or Web Worker task could not initialize.',
      whatToDoNext: 'Ensure WebAssembly and Web Workers are supported and enabled in your browser settings.',
      browserInfo,
      fileSizeBucket,
      appVersion: APP_VERSION,
      rawMessage: message,
    };
  }

  // Default catch-all
  return {
    code: 'ERR_PROCESSING_FAILED',
    title: 'Processing Interrupted',
    whatHappened: message || 'An unexpected error prevented this file from being processed.',
    whatToDoNext: 'Try reloading the file or selecting another file. If the problem persists, please report it.',
    browserInfo,
    fileSizeBucket,
    appVersion: APP_VERSION,
    rawMessage: message,
  };
}

/**
 * Formats a clean, sanitized diagnostic report for copying or issue reporting.
 * NEVER includes file names, contents, or user data.
 */
export function formatDiagnosticDetails(
  info: FriendlyErrorInfo,
  toolName: string
): string {
  return [
    '--- Clinch Diagnostic Report ---',
    `Tool: ${toolName}`,
    `Error Code: ${info.code}`,
    `Issue: ${info.title}`,
    `Description: ${info.whatHappened}`,
    `Browser: ${info.browserInfo}`,
    `File Size Bucket: ${info.fileSizeBucket}`,
    `App Version: v${info.appVersion}`,
    '------------------------------------',
    'Note: No file names, contents, or user data are included in this report.',
  ].join('\n');
}

/**
 * Generates a prefilled GitHub issue URL.
 */
export function generateGitHubIssueUrl(
  info: FriendlyErrorInfo,
  toolName: string
): string {
  const title = encodeURIComponent(`[Bug][${info.code}] Failure in ${toolName}`);
  const body = encodeURIComponent(
    `### Problem Description\nAn error occurred while using **${toolName}**.\n\n` +
    `### Diagnostic Information (Sanitized)\n\`\`\`\n${formatDiagnosticDetails(info, toolName)}\n\`\`\`\n\n` +
    `### Steps to Reproduce\n1. Go to '${toolName}'\n2. Attempted operation\n3. Received error code: ${info.code}\n\n` +
    `### Expected Behaviour\nThe document completes successfully.`
  );
  return `${GITHUB_REPO_URL}/issues/new?title=${title}&body=${body}`;
}

