import React from 'react';
import { ToolHeader } from './ToolHeader';

interface ToolLayoutProps {
  title: string;
  description: string;
  iconName: string;
  badge?: string;
  children: React.ReactNode;
}

export const ToolLayout: React.FC<ToolLayoutProps> = ({
  title,
  description,
  iconName,
  badge,
  children,
}) => {
  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8 sm:py-10">
      <ToolHeader
        title={title}
        description={description}
        iconName={iconName}
        badge={badge}
      />
      <div className="w-full">
        {children}
      </div>
    </div>
  );
};

