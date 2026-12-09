import { useEffect, useState } from 'react';

/**
 * State mirrored to localStorage, so the app reopens where it was left. The
 * saved value is read after mount to keep server and client markup identical.
 */
export function usePersistedState<T extends string>(
  key: string,
  fallback: T,
  isValid: (value: unknown) => value is T
) {
  const [value, setValue] = useState<T>(fallback);

  useEffect(() => {
    const saved = localStorage.getItem(key);
    if (isValid(saved)) setValue(saved);
  }, [key, isValid]);

  const update = (next: T) => {
    setValue(next);
    localStorage.setItem(key, next);
  };

  return [value, update] as const;
}
