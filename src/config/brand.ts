/**
 * Single source of truth for Clinch application brand and identity.
 */

const getEnvSiteUrl = (): string | undefined => {
  try {
    if (typeof import.meta !== 'undefined' && (import.meta as any).env?.VITE_SITE_URL) {
      return (import.meta as any).env.VITE_SITE_URL;
    }
  } catch {}
  try {
    if (typeof process !== 'undefined' && process.env?.VITE_SITE_URL) {
      return process.env.VITE_SITE_URL;
    }
  } catch {}
  return undefined;
};

// Brand constants - change 'name' to rename everywhere
export const name = 'Clinch';
export const fullName = `${name} Files`;

// Aliases for backwards compatibility across existing modules
export const APP_NAME = name;
export const APP_FULL_NAME = fullName;
export const APP_TAGLINE = 'Fast, private PDF tools that run in your browser.';
export const APP_DESCRIPTION =
  'Merge, split, compress, convert, and edit PDFs directly on your device. Free, offline-ready, and zero file uploads.';
export const APP_URL = getEnvSiteUrl() || 'https://clinch-file.vercel.app';
export const REPO_URL = 'https://github.com/Rohit-Pandey10/clinch';
export const CACHE_PREFIX = 'clinch-app';
export const DEFAULT_OG_IMAGE = `${APP_URL}/og-image.png`;
