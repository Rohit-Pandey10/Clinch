import React, { createContext, useContext, useEffect, useState } from 'react';

export type Theme = 'light' | 'dark';
export type ThemeMode = 'light' | 'dark' | 'system';
export type TextSize = 'smaller' | 'default' | 'larger';

interface ThemeContextType {
  theme: Theme;
  themeMode: ThemeMode;
  textSize: TextSize;
  toggleTheme: () => void;
  setTheme: (theme: Theme) => void;
  setThemeMode: (mode: ThemeMode) => void;
  setTextSize: (size: TextSize) => void;
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

export const ThemeProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [textSize, setTextSizeState] = useState<TextSize>(() => {
    try {
      const saved = localStorage.getItem('paperforge-text-size');
      if (saved === 'smaller' || saved === 'default' || saved === 'larger') return saved as TextSize;
    } catch {
      // Fallback
    }
    return 'default';
  });

  const [themeMode, setThemeModeState] = useState<ThemeMode>(() => {
    try {
      const saved = localStorage.getItem('paperforge-theme-mode') || localStorage.getItem('paperforge-theme');
      if (saved === 'dark' || saved === 'light' || saved === 'system') return saved as ThemeMode;
    } catch {
      // Fallback
    }
    return 'system';
  });

  const [systemIsDark, setSystemIsDark] = useState<boolean>(() => {
    if (typeof window !== 'undefined' && window.matchMedia) {
      return window.matchMedia('(prefers-color-scheme: dark)').matches;
    }
    return false;
  });

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const media = window.matchMedia('(prefers-color-scheme: dark)');
    const listener = (e: MediaQueryListEvent) => {
      setSystemIsDark(e.matches);
    };
    media.addEventListener('change', listener);
    return () => media.removeEventListener('change', listener);
  }, []);

  const activeTheme: Theme = themeMode === 'system' 
    ? (systemIsDark ? 'dark' : 'light') 
    : themeMode;

  useEffect(() => {
    try {
      if (activeTheme === 'dark') {
        document.documentElement.classList.add('dark');
      } else {
        document.documentElement.classList.remove('dark');
      }
      localStorage.setItem('paperforge-theme', activeTheme);
      localStorage.setItem('paperforge-theme-mode', themeMode);
    } catch {}
  }, [activeTheme, themeMode]);

  useEffect(() => {
    try {
      const pxSize = textSize === 'smaller' ? '15px' : textSize === 'larger' ? '18px' : '16px';
      document.documentElement.style.fontSize = pxSize;
      localStorage.setItem('paperforge-text-size', textSize);
    } catch {}
  }, [textSize]);

  const toggleTheme = () => {
    const nextTheme: Theme = activeTheme === 'dark' ? 'light' : 'dark';
    setThemeModeState(nextTheme);
  };

  const setTheme = (newTheme: Theme) => {
    setThemeModeState(newTheme);
  };

  const setThemeMode = (mode: ThemeMode) => {
    setThemeModeState(mode);
  };

  const setTextSize = (size: TextSize) => {
    setTextSizeState(size);
  };

  return (
    <ThemeContext.Provider value={{ theme: activeTheme, themeMode, textSize, toggleTheme, setTheme, setThemeMode, setTextSize }}>
      {children}
    </ThemeContext.Provider>
  );
};

export const useTheme = (): ThemeContextType => {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error('useTheme must be used within a ThemeProvider');
  }
  return context;
};
