import { useCallback, useEffect, useRef, useState } from 'react';

/**
 * Hook personalizado para manejar localStorage de forma reactiva
 * @param {string} key - La clave del localStorage
 * @param {any} initialValue - Valor inicial si no existe en localStorage
 * @returns {[any, Function, boolean]} - [valor, función para actualizar, si ya se cargó]
 */
export const useLocalStorage = (key, initialValue) => {
  const [storedValue, setStoredValue] = useState(initialValue);
  const [isLoaded, setIsLoaded] = useState(false);
  const valueRef = useRef(initialValue);

  useEffect(() => {
    try {
      const item = window.localStorage.getItem(key);

      if (item !== null) {
        const parsed = JSON.parse(item);
        valueRef.current = parsed;
        setStoredValue(parsed);
      }
    } catch (error) {
      console.error(`Error loading localStorage key "${key}":`, error);
    }

    setIsLoaded(true);
  }, [key]);

  // Estable entre renders y siempre parte del valor más reciente,
  // así las actualizaciones funcionales seguidas no se pisan.
  const setValue = useCallback((value) => {
    const valueToStore = value instanceof Function ? value(valueRef.current) : value;
    valueRef.current = valueToStore;
    setStoredValue(valueToStore);

    try {
      window.localStorage.setItem(key, JSON.stringify(valueToStore));
    } catch (error) {
      console.error(`Error saving localStorage key "${key}":`, error);
    }
  }, [key]);

  return [storedValue, setValue, isLoaded];
};
