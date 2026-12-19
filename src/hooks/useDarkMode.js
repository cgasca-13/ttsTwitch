import { useCallback, useEffect } from 'react';
import { useLocalStorage } from './useLocalStorage';

/**
 * Hook para manejar el modo oscuro.
 * La clase inicial la aplica un script en layout.js antes de pintar, para evitar parpadeos.
 * @returns {[boolean, Function]} - [isDarkMode, toggleDarkMode]
 */
export const useDarkMode = () => {
  const [isDarkMode, setIsDarkMode, isLoaded] = useLocalStorage('darkMode', true);

  useEffect(() => {
    if (!isLoaded) return;
    document.documentElement.classList.toggle('dark', Boolean(isDarkMode));
  }, [isDarkMode, isLoaded]);

  const toggleDarkMode = useCallback(() => {
    setIsDarkMode((previous) => !previous);
  }, [setIsDarkMode]);

  return [isDarkMode, toggleDarkMode];
};
