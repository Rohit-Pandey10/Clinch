import { useState, useMemo, useEffect, useCallback } from 'react';
import { ToolDefinition } from '../../types';

export interface UseSpotlightKeyboardOptions {
  flatItems: ToolDefinition[];
  topHit: ToolDefinition | null;
  ghostCompletion: { displayText: string; remainder: string } | null;
  query: string;
  mode: 'inline' | 'overlay';
  onSelectTool: (tool: ToolDefinition) => void;
  onSetQuery: (q: string) => void;
  onClose?: () => void;
  onDismissInline?: () => void;
}

export function useSpotlightKeyboard({
  flatItems,
  topHit,
  ghostCompletion,
  query,
  mode,
  onSelectTool,
  onSetQuery,
  onClose,
  onDismissInline,
}: UseSpotlightKeyboardOptions) {
  const [selectedIndex, setSelectedIndex] = useState(0);

  // Reset selected index when items change
  useEffect(() => {
    setSelectedIndex(0);
  }, [flatItems]);

  // Glider positioning calculation
  // Top Hit row has height 58px, subsequent rows have height 52px, with 4px gap between items
  const gliderGeometry = useMemo(() => {
    if (flatItems.length === 0) return { top: 0, height: 0, visible: false };
    if (selectedIndex === 0) {
      return { top: 0, height: 58, visible: true };
    }
    const top = 58 + 4 + (selectedIndex - 1) * 56;
    return { top, height: 52, visible: true };
  }, [selectedIndex, flatItems.length]);

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent<HTMLInputElement>) => {
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        if (flatItems.length > 0) {
          setSelectedIndex((prev) => (prev + 1) % flatItems.length);
        }
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        if (flatItems.length > 0) {
          setSelectedIndex((prev) => (prev - 1 + flatItems.length) % flatItems.length);
        }
      } else if (e.key === 'Tab' || e.key === 'ArrowRight') {
        if (ghostCompletion && ghostCompletion.remainder && topHit) {
          e.preventDefault();
          onSetQuery(topHit.name);
        }
      } else if (e.key === 'Enter') {
        e.preventDefault();
        if (flatItems[selectedIndex]) {
          onSelectTool(flatItems[selectedIndex]);
        } else if (topHit) {
          onSelectTool(topHit);
        }
      } else if (e.key === 'Escape') {
        e.preventDefault();
        if (query) {
          onSetQuery('');
        } else if (mode === 'overlay') {
          onClose?.();
        } else {
          onDismissInline?.();
        }
      }
    },
    [flatItems, selectedIndex, ghostCompletion, topHit, onSetQuery, onSelectTool, query, mode, onClose, onDismissInline]
  );

  return {
    selectedIndex,
    setSelectedIndex,
    gliderGeometry,
    handleKeyDown,
  };
}

