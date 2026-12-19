import React, { createContext, useContext, useEffect, ReactNode } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { AppColors, LIGHT_COLORS } from '../theme/colors';

const THEME_STORAGE_KEY = '@shivani_theme';

interface ThemeContextValue {
  isDark: boolean;
  colors: AppColors;
  toggleTheme: () => void;
}

const noop = () => {};

const ThemeContext = createContext<ThemeContextValue>({
  isDark: false,
  colors: LIGHT_COLORS,
  toggleTheme: noop,
});

export const useTheme = () => useContext(ThemeContext);

export const ThemeProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  useEffect(() => {
    AsyncStorage.removeItem(THEME_STORAGE_KEY).catch(() => {});
  }, []);

  return (
    <ThemeContext.Provider
      value={{
        isDark: false,
        colors: LIGHT_COLORS,
        toggleTheme: noop,
      }}
    >
      {children}
    </ThemeContext.Provider>
  );
};
