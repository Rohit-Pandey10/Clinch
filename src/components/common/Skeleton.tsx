import React from 'react';

interface SkeletonProps {
  className?: string;
  width?: string | number;
  height?: string | number;
  borderRadius?: string | number;
  style?: React.CSSProperties;
}

/**
 * Base macOS shimmer skeleton component.
 * Shimmers over 1.4s linearly (static under prefers-reduced-motion).
 */
export const Skeleton: React.FC<SkeletonProps> = ({
  className = '',
  width,
  height,
  borderRadius,
  style,
}) => {
  return (
    <div
      className={`mac-skeleton shrink-0 select-none pointer-events-none ${className}`}
      style={{
        width: typeof width === 'number' ? `${width}px` : width,
        height: typeof height === 'number' ? `${height}px` : height,
        borderRadius: typeof borderRadius === 'number' ? `${borderRadius}px` : borderRadius,
        ...style,
      }}
      aria-hidden="true"
    />
  );
};

/**
 * Thumbnail skeleton matching thumbnail preview dimensions.
 */
export const ThumbnailSkeleton: React.FC<{ size?: number; className?: string }> = ({
  size = 32,
  className = '',
}) => {
  return (
    <Skeleton
      width={size}
      height={size}
      borderRadius={6}
      className={`border border-mac-separator/40 ${className}`}
    />
  );
};

/**
 * Finder-style 44px File List Row Skeleton (prevents CLS).
 */
export const FileListRowSkeleton: React.FC<{ className?: string }> = ({
  className = '',
}) => {
  return (
    <div
      className={`h-[44px] px-3 flex items-center justify-between border-b border-mac-separator/40 select-none ${className}`}
      aria-hidden="true"
    >
      <div className="flex items-center gap-3 flex-1 min-w-0">
        <Skeleton width={16} height={16} borderRadius={4} />
        <ThumbnailSkeleton size={32} />
        <div className="space-y-1.5 flex-1 max-w-sm">
          <Skeleton height={12} width="65%" borderRadius={4} />
          <Skeleton height={10} width="40%" borderRadius={3} className="sm:hidden" />
        </div>
      </div>
      <div className="hidden sm:flex items-center gap-6 text-right">
        <Skeleton height={12} width={80} borderRadius={4} />
        <Skeleton height={12} width={50} borderRadius={4} />
        <Skeleton height={12} width={45} borderRadius={4} />
        <Skeleton width={24} height={24} borderRadius={4} />
      </div>
    </div>
  );
};

/**
 * Page Grid Cell Skeleton (for PDF PageGrid thumbnail generation).
 */
export const PageGridCellSkeleton: React.FC<{ className?: string }> = ({
  className = '',
}) => {
  return (
    <div
      className={`relative flex flex-col bg-surface rounded-card border border-mac-separator overflow-hidden select-none ${className}`}
      aria-hidden="true"
    >
      <div className="aspect-[3/4] p-3 flex items-center justify-center bg-surface-muted/30">
        <Skeleton width="85%" height="88%" borderRadius={4} />
      </div>
      <div className="p-2 border-t border-mac-separator flex items-center justify-between">
        <Skeleton width={36} height={12} borderRadius={3} />
        <Skeleton width={20} height={20} borderRadius={4} />
      </div>
    </div>
  );
};

