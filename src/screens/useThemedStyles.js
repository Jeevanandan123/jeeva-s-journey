// hooks/useThemedStyles.js
import { useMemo } from 'react';
import { StyleSheet } from 'react-native';
import { useTheme } from '../context/ThemeContext';

export const useThemedStyles = (styles) => {
  const { colors, isDarkMode } = useTheme();
  
  return useMemo(() => {
    const styleFn = typeof styles === 'function' ? styles : () => styles;
    return StyleSheet.create(styleFn(colors, isDarkMode));
  }, [styles, colors, isDarkMode]);
};