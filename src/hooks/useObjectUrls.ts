import { useRef, useEffect, useCallback } from 'react';

export interface UseObjectUrlsReturn {
  /** Creates an Object URL for a Blob/File and registers it for lifecycle tracking */
  createUrl: (blobOrFile: Blob | File) => string;
  /** Registers an existing blob: URL so it is cleanly revoked on unmount/reset */
  trackUrl: (url?: string) => string | undefined;
  /** Revokes a specific managed Object URL */
  revokeUrl: (url?: string) => void;
  /** Revokes all registered Object URLs immediately */
  revokeAll: () => void;
}

/**
 * Custom hook to safely manage browser Object URLs (blob: URLs).
 * Automatically revokes all registered URLs when the component unmounts
 * and provides revokeAll() to flush memory before starting new runs.
 */
export function useObjectUrls(): UseObjectUrlsReturn {
  const urlsRef = useRef<Set<string>>(new Set());

  const createUrl = useCallback((blobOrFile: Blob | File): string => {
    const url = URL.createObjectURL(blobOrFile);
    urlsRef.current.add(url);
    return url;
  }, []);

  const trackUrl = useCallback((url?: string): string | undefined => {
    if (url && typeof url === 'string' && url.startsWith('blob:')) {
      urlsRef.current.add(url);
    }
    return url;
  }, []);

  const revokeUrl = useCallback((url?: string) => {
    if (url && urlsRef.current.has(url)) {
      try {
        URL.revokeObjectURL(url);
      } catch {}
      urlsRef.current.delete(url);
    }
  }, []);

  const revokeAll = useCallback(() => {
    urlsRef.current.forEach((url) => {
      try {
        URL.revokeObjectURL(url);
      } catch {}
    });
    urlsRef.current.clear();
  }, []);

  useEffect(() => {
    return () => {
      revokeAll();
    };
  }, [revokeAll]);

  return {
    createUrl,
    trackUrl,
    revokeUrl,
    revokeAll,
  };
}

