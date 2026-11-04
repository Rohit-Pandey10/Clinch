import React from 'react';
import { FileText } from 'lucide-react';
import { DynamicIcon } from './DynamicIcon';
import { getToolGradient, CATEGORY_GRADIENTS } from '../../utils/toolColors';

export { CATEGORY_GRADIENTS, getToolGradient };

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
  className = '',
}) => {
  // macOS Big Sur squircle curvature: 22.4%
  const radius = Math.round(size * 0.224);
  const iconSize = Math.round(size * 0.52);

  const effectiveGradient =
    gradient ||
    (category ? getToolGradient(category) : CATEGORY_GRADIENTS.organize);

  return (
    <div className={`relative inline-flex shrink-0 ${className}`}>
      <div
        className="flex items-center justify-center text-white shrink-0 select-none"
        style={{
          width: `${size}px`,
          height: `${size}px`,
          borderRadius: `${radius}px`,
          background: effectiveGradient,
          boxShadow: '0 2px 6px rgba(0, 0, 0, 0.25), inset 0 1px 0 rgba(255, 255, 255, 0.35)',
        }}
        aria-hidden="true"
      >
        {iconName ? (
          <DynamicIcon name={iconName} className="stroke-[1.6]" size={iconSize} />
        ) : (
          <FileText className="stroke-[1.6]" size={iconSize} />
        )}
      </div>
    </div>
  );
};
