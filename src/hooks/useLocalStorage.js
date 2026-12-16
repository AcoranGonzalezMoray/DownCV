import { useState, useCallback, useRef } from 'react';

const STORAGE_KEY_PREFIX = 'downcv_';

function reportStorageError(key, error) {
  try {
    window.dispatchEvent(new CustomEvent('downcv:storage-error', { detail: { key, error } }));
  } catch (_e) {}
}

export default function useLocalStorage(key, initialValue) {
  const initialRef = useRef(initialValue);
  const [storedValue, setStoredValue] = useState(() => {
    try {
      const item = window.localStorage.getItem(STORAGE_KEY_PREFIX + key);
      return item ? JSON.parse(item) : initialRef.current;
    } catch (_e) {
      return initialRef.current;
    }
  });

  const setValue = useCallback(
    (value) => {
      setStoredValue((previous) => {
        const next = value instanceof Function ? value(previous) : value;
        try {
          window.localStorage.setItem(STORAGE_KEY_PREFIX + key, JSON.stringify(next));
        } catch (error) {
          reportStorageError(key, error);
        }
        return next;
      });
    },
    [key],
  );

  const removeValue = useCallback(() => {
    try {
      window.localStorage.removeItem(STORAGE_KEY_PREFIX + key);
    } catch (error) {
      reportStorageError(key, error);
    }
    setStoredValue(initialRef.current);
  }, [key]);

  return [storedValue, setValue, removeValue];
}
