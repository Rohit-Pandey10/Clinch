import React, { createContext, useContext, useState } from 'react';

interface DockContextType {
  showDock: boolean;
  setShowDock: (show: boolean) => void;
  toggleDock: () => void;
}

const DockContext = createContext<DockContextType | undefined>(undefined);

export const DockProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [showDock, setShowDockState] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem('paperforge-show-dock');
      // Default is false: user requested "Remove the Dock by default"
      return saved === 'true';
    } catch {
      return false;
    }
  });

  const setShowDock = (show: boolean) => {
    setShowDockState(show);
    try {
      localStorage.setItem('paperforge-show-dock', String(show));
    } catch {}
  };

  const toggleDock = () => {
    setShowDock(!showDock);
  };

  return (
    <DockContext.Provider value={{ showDock, setShowDock, toggleDock }}>
      {children}
    </DockContext.Provider>
  );
};

export const useDock = (): DockContextType => {
  const ctx = useContext(DockContext);
  if (!ctx) {
    return {
      showDock: false,
      setShowDock: () => {},
      toggleDock: () => {},
    };
  }
  return ctx;
};

