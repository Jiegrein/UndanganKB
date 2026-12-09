import { useEffect, useState } from 'react';

/**
 * Keeps the last non-null value so a sheet can finish its slide-out animation
 * after its subject has already been cleared.
 */
export function useRetained<T>(value: T | null): T | null {
  const [retained, setRetained] = useState<T | null>(value);

  useEffect(() => {
    if (value !== null) setRetained(value);
  }, [value]);

  return value ?? retained;
}
