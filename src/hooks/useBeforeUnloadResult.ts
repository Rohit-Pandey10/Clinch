import { useEffect } from 'react';

/**
 * Prevents accidental loss of unsaved processed PDF documents in browser memory.
 * Prompts the user before unload/reload if a processed result has not yet been downloaded.
 */
export function useBeforeUnloadResult(hasUnsavedResult: boolean) {
  useEffect(() => {
    if (!hasUnsavedResult) return;

    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      const message = 'You have a processed PDF document in memory that has not been downloaded yet. Are you sure you want to leave?';
      e.returnValue = message;
      return message;
    };

    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => {
      window.removeEventListener('beforeunload', handleBeforeUnload);
    };
  }, [hasUnsavedResult]);
}

