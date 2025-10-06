// context/ThemeContext.js
import React, { createContext, useState, useContext, useEffect } from 'react';
import { useColorScheme } from 'react-native';

const ThemeContext = createContext();

export const useTheme = () => {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error('useTheme must be used within a ThemeProvider');
  }
  return context;
};

export const ThemeProvider = ({ children }) => {
  const systemColorScheme = useColorScheme();
  const [isDarkMode, setIsDarkMode] = useState(systemColorScheme === 'dark');
  const [autoTheme, setAutoTheme] = useState(true);

  // Sync with system theme when autoTheme is enabled
  useEffect(() => {
    if (autoTheme) {
      setIsDarkMode(systemColorScheme === 'dark');
    }
  }, [systemColorScheme, autoTheme]);

  const toggleDarkMode = (value) => {
    if (value !== undefined) {
      setIsDarkMode(value);
    } else {
      setIsDarkMode(prev => !prev);
    }
  };

  const setAutoThemeMode = (value) => {
    setAutoTheme(value);
    if (value) {
      setIsDarkMode(systemColorScheme === 'dark');
    }
  };

  const theme = {
    isDarkMode,
    autoTheme,
    toggleDarkMode,
    setAutoThemeMode,
    colors: isDarkMode ? darkColors : lightColors,
  };

  return (
    <ThemeContext.Provider value={theme}>
      {children}
    </ThemeContext.Provider>
  );
};

// Define your color schemes
export const lightColors = {
  primary: '#0ea5e9',
  background: '#f8fafc',
  card: '#ffffff',
  text: '#1a202c',
  textSecondary: '#64748b',
  border: '#e2e8f0',
  error: '#ef4444',
  success: '#10b981',
  warning: '#f59e0b',
};

export const darkColors = {
  primary: '#0ea5e9',
  background: '#0f172a',
  card: '#1e293b',
  text: '#f1f5f9',
  textSecondary: '#94a3b8',
  border: '#334155',
  error: '#ef4444',
  success: '#10b981',
  warning: '#f59e0b',
};