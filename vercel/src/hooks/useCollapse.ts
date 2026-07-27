import { useCallback, useState } from 'react';

/**
 * Tracks collapse state as a set of keys toggled away from `defaultCollapsed`,
 * so groups can default to collapsed — including ones created later — without
 * having to seed the set every time the data changes.
 *
 * `forceExpanded` lets an active search reveal everything without discarding
 * what the user had collapsed by hand.
 */
export function useCollapse<T>(defaultCollapsed = false) {
  const [toggled, setToggled] = useState<Set<T>>(() => new Set());

  const toggle = useCallback((key: T) => {
    setToggled(prev => {
      const next = new Set(prev);
      if (next.has(key)) {
        next.delete(key);
      } else {
        next.add(key);
      }
      return next;
    });
  }, []);

  const isCollapsed = useCallback(
    (key: T, forceExpanded = false) => {
      if (forceExpanded) return false;
      return defaultCollapsed ? !toggled.has(key) : toggled.has(key);
    },
    [toggled, defaultCollapsed]
  );

  return { isCollapsed, toggle };
}
