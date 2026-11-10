import React, { createContext, useContext, useState } from 'react';

export interface WindowContextType {
  toolbarActions: React.ReactNode;
  setToolbarActions: (actions: React.ReactNode) => void;
  customTitle: string | null;
  setCustomTitle: (title: string | null) => void;
  isSidebarOpen: boolean;
  setIsSidebarOpen: React.Dispatch<React.SetStateAction<boolean>>;
  isMaximized: boolean;
  setIsMaximized: React.Dispatch<React.SetStateAction<boolean>>;
  isMinimized: boolean;
  setIsMinimized: React.Dispatch<React.SetStateAction<boolean>>;
}

const WindowContext = createContext<WindowContextType | undefined>(undefined);

export const WindowProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [toolbarActions, setToolbarActions] = useState<React.ReactNode>(null);
  const [customTitle, setCustomTitle] = useState<string | null>(null);
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const [isMaximized, setIsMaximized] = useState(false);
  const [isMinimized, setIsMinimized] = useState(false);

  return (
    <WindowContext.Provider
      value={{
        toolbarActions,
        setToolbarActions,
        customTitle,
        setCustomTitle,
        isSidebarOpen,
        setIsSidebarOpen,
        isMaximized,
        setIsMaximized,
        isMinimized,
        setIsMinimized,
      }}
    >
      {children}
    </WindowContext.Provider>
  );
};

export const useWindowContext = (): WindowContextType => {
  const ctx = useContext(WindowContext);
  if (!ctx) {
    // Graceful fallback if used outside provider
    return {
      toolbarActions: null,
      setToolbarActions: () => {},
      customTitle: null,
      setCustomTitle: () => {},
      isSidebarOpen: true,
      setIsSidebarOpen: () => {},
      isMaximized: false,
      setIsMaximized: () => {},
      isMinimized: false,
      setIsMinimized: () => {},
    };
  }
  return ctx;
};
