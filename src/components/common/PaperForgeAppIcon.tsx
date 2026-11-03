import React from 'react';
import { FileText, Layers, RefreshCw, Edit3, Gauge, Shield } from 'lucide-react';
import { DynamicIcon } from './DynamicIcon';

export const CATEGORY_GRADIENTS: Record<string, string> = {
  organize: 'linear-gradient(180deg, #2A8BF5 0%, #0B6CD8 100%)',
  convert: 'linear-gradient(180deg, #2ED3C6 0%, #109E94 100%)',
  edit: 'linear-gradient(180deg, #FFA31A 0%, #E66A00 100%)',
  optimize: 'linear-gradient(180deg, #6C6C76 0%, #48484E 100%)',
  advanced: 'linear-gradient(180deg, #FF453A 0%, #D32027 100%)',
};

const CATEGORY_BADGE_COLORS: Record<string, string> = {
  organize: '#007AFF',
  convert: '#109E94',
  edit: '#E66A00',
  optimize: '#6C6C76',
  advanced: '#FF453A',
};

interface PaperForgeAppIconProps {
  iconName?: string;
  size?: number;
  gradient?: string;
  category?: string;
  showBadge?: boolean;
  className?: string;
}

export const PaperForgeAppIcon: React.FC<PaperForgeAppIconProps> = ({
  iconName,
  size = 34,
  gradient,
  category,
  showBadge = false,
  className = '',
}) => {
  const radius = Math.round(size * 0.224); // 22.4% squircle curvature
  const iconSize = Math.round(size * 0.52);

  const effectiveGradient =
    gradient ||
    (category && CATEGORY_GRADIENTS[category.toLowerCase()]) ||
    CATEGORY_GRADIENTS.organize;

  const badgeColor =
    (category && CATEGORY_BADGE_COLORS[category.toLowerCase()]) ||
    '#007AFF';

  return (
    <div className={`relative inline-flex shrink-0 ${className}`}>
      <div
        className="flex items-center justify-center text-white shrink-0 select-none"
        style={{
          width: `${size}px`,
          height: `${size}px`,
          borderRadius: `${radius}px`,
          background: effectiveGradient,
          boxShadow: '0 2px 6px rgba(0, 0, 0, 0.25), inset 0 1px 0 rgba(255, 255, 255, 0.38)',
        }}
        aria-hidden="true"
      >
        {iconName ? (
          <DynamicIcon name={iconName} className="stroke-[1.6]" size={iconSize} />
        ) : (
          <FileText className="stroke-[1.6]" size={iconSize} />
        )}
      </div>

      {showBadge && category && (
        <span
          className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full ring-2 ring-[var(--glass-panel-bg,#16161A)]"
          style={{ backgroundColor: badgeColor }}
          aria-hidden="true"
        />
      )}
    </div>
  );
};
