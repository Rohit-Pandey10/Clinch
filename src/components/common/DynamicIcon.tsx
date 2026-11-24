import React from 'react';
import {
  LucideIcon,
  Layers,
  Table,
  FileCheck,
  ShieldCheck,
  Download,
  AlertCircle,
  FileText,
} from 'lucide-react';
import { TOOL_ICON_MAP } from '../../config/tools';

const EXTENDED_ICON_MAP: Record<string, LucideIcon> = {
  ...TOOL_ICON_MAP,
  Layers,
  Table,
  FileCheck,
  ShieldCheck,
  Download,
  AlertCircle,
  FileText,
};

interface DynamicIconProps {
  name: string;
  className?: string;
  size?: number | string;
  strokeWidth?: number;
  style?: React.CSSProperties;
}

export const DynamicIcon: React.FC<DynamicIconProps> = ({
  name,
  className = 'w-5 h-5',
  size,
  strokeWidth = 1.75,
  style,
}) => {
  const IconComponent = EXTENDED_ICON_MAP[name] || FileText;
  return <IconComponent className={className} size={size} strokeWidth={strokeWidth} style={style} />;
};
