import React from 'react';
import { FileText } from 'lucide-react';
import { DynamicIcon } from './DynamicIcon';
import { getCategoryTokens, getToolGradient, CATEGORY_GRADIENTS } from '../../utils/toolColors';

export { CATEGORY_GRADIENTS, getToolGradient };

export interface ClinchAppIconProps {
  iconName?: string;
  size?: number;
  gradient?: string;
  category?: string;
  showBadge?: boolean;
  className?: string;
}

export const ClinchAppIcon: React.FC<ClinchAppIconProps> = ({
  iconName,
  size = 34,
  category,
  className = '',
}) => {
  const tokens = getCategoryTokens(category || 'organize');
  const iconSize = Math.max(14, Math.round(size * 0.52));

  return (
    <div className={`relative inline-flex shrink-0 ${className}`}>
      <div
        className="flex items-center justify-center rounded-[8px] shrink-0 select-none transition-colors"
        style={{
          width: `${size}px`,
          height: `${size}px`,
          backgroundColor: tokens.bg,
          color: tokens.fg,
        }}
        aria-hidden="true"
      >
        {iconName ? (
          <DynamicIcon name={iconName} className="stroke-[1.8]" size={iconSize} />
        ) : (
          <FileText className="stroke-[1.8]" size={iconSize} />
        )}
      </div>
    </div>
  );
};
