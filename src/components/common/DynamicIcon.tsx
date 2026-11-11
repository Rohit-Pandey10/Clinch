import React from 'react';
import {
  LucideIcon,
  Combine,
  Scissors,
  Minimize2,
  FileImage,
  Image,
  RotateCw,
  LayoutGrid,
  Trash2,
  FileSymlink,
  Hash,
  FileText,
  FileEdit,
  FileType2,
  Stamp,
  Type,
  Crop,
  Info,
  ScanText,
  Unlock,
  Lock,
  Layers,
  FileCheck,
  ShieldCheck,
  Download,
  AlertCircle,
  FileSpreadsheet,
  Table,
  Presentation
} from 'lucide-react';

const ICON_MAP: Record<string, LucideIcon> = {
  Combine,
  Scissors,
  Minimize2,
  FileImage,
  Image,
  RotateCw,
  LayoutGrid,
  Trash2,
  FileSymlink,
  Hash,
  FileText,
  FileEdit,
  FileType2,
  Stamp,
  Type,
  Crop,
  Info,
  ScanText,
  Unlock,
  Lock,
  Layers,
  FileSpreadsheet,
  Table,
  Presentation,
  FileCheck,
  ShieldCheck,
  Download,
  AlertCircle
};

interface DynamicIconProps {
  name: string;
  className?: string;
  size?: number | string;
  style?: React.CSSProperties;
}

export const DynamicIcon: React.FC<DynamicIconProps> = ({ name, className = 'w-5 h-5', size, style }) => {
  const IconComponent = ICON_MAP[name] || FileText;
  return <IconComponent className={className} size={size} style={style} />;
};
