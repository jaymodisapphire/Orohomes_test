import { useEffect } from 'react';

/**
 * Updates per-route <title> and <meta name="description"> dynamically for SPA SEO.
 */
export function SeoHead({
  title,
  description,
}: {
  title: string;
  description?: string;
}) {
  useEffect(() => {
    const prevTitle = document.title;
    document.title = title;

    const meta = document.querySelector<HTMLMetaElement>('meta[name="description"]');
    const prevDesc = meta?.getAttribute('content') ?? null;
    if (meta && description) {
      meta.setAttribute('content', description);
    }

    return () => {
      document.title = prevTitle;
      if (meta && prevDesc) meta.setAttribute('content', prevDesc);
    };
  }, [title, description]);

  return null;
}
