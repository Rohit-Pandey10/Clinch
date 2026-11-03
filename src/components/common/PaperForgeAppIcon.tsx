import React from 'react';
import { FileText, LucideIcon } from 'lucide-react';
import { DynamicIcon } from './DynamicIcon';

interface PaperForgeAppIconProps {
  iconName?: string;
  size?: number;
  gradient?: string;
  className?: string;
}

export const PaperForgeAppIcon: React.FC<PaperForgeAppIconProps> = ({
  iconName,
  size = 34,
  gradient = 'linear-gradient(180deg, #2A8BF5 0%, #0062CC 100%)',
  className = '',
}) => {
  const radius = Math.round(size * 0.28);
  const iconSize = Math.round(size * 0.52);

  return (
    <div
      className={`flex items-center justify-center text-white shrink-0 select-none ${className}`}
      style={{
        width: `${size}px`,
        height: `${size}px`,
        borderRadius: `${radius}px`,
        background: gradient,
        boxShadow: '0 2px 6px rgba(0, 0, 0, 0.25), inset 0 1px 0 rgba(255, 255, 255, 0.4)',
      }}
      aria-hidden="true"
    >
      {iconName ? (
        <DynamicIcon name={iconName} className="stroke-[1.6]" size={iconSize} />
      ) : (
        <FileText className="stroke-[1.6]" size={iconSize} />
      )}
    </div>
  );
};
