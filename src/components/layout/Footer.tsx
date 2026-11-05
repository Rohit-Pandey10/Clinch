import React from 'react';

export const Footer: React.FC = () => {
  return (
    <footer className="mt-auto py-4 px-4 text-center text-[11px] font-mono text-mac-tertiary select-none tracking-tight overflow-hidden border-t border-border/40">
      <div className="max-w-[1040px] mx-auto flex flex-wrap items-center justify-center gap-x-2.5 gap-y-1 opacity-75 hover:opacity-100 transition-opacity text-center px-2">
        <span className="font-semibold text-mac-secondary">PaperForge Studio</span>
        <span>·</span>
        <span>Origin-Isolated WebAssembly Engine</span>
        <span>·</span>
        <span>100% In-Memory RAM · Zero Cloud Uploads</span>
      </div>
    </footer>
  );
};
