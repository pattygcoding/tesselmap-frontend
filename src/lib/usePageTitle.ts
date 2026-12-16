import { useEffect } from 'react';

/**
 * Sets document.title for the active page (WCAG 2.4.2 Page Titled) and restores the previous
 * title when the page unmounts. Pass the fully composed, localized title.
 */
export function usePageTitle(title: string): void {
  useEffect(() => {
    const previous = document.title;
    document.title = title;
    return () => {
      document.title = previous;
    };
  }, [title]);
}
