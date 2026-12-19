const MAX_TRACKED_URLS = 240;
const preloadedUrls = new Set<string>();

export function resolveCardImageSrc(url: string): string {
  if (!url.startsWith('/cards/')) return url;
  const base = import.meta.env.BASE_URL || '/';
  const normalizedBase = base.endsWith('/') ? base : `${base}/`;
  return `${normalizedBase}${url.slice(1)}`;
}

/**
 * Preloads and asynchronously decodes card artwork ahead of reveal transitions
 * so large .webp images do not stall the main thread mid-animation.
 */
export function preloadCardImages(urls: readonly (string | null | undefined)[]): void {
  if (typeof window === 'undefined' || typeof Image === 'undefined') {
    return;
  }

  for (const rawUrl of urls) {
    const trimmed = rawUrl?.trim();
    if (!trimmed) continue;

    const url = resolveCardImageSrc(trimmed);
    if (preloadedUrls.has(url)) {
      continue;
    }

    if (preloadedUrls.size >= MAX_TRACKED_URLS) {
      const oldest = preloadedUrls.values().next().value;
      if (oldest !== undefined) {
        preloadedUrls.delete(oldest);
      }
    }
    preloadedUrls.add(url);

    const img = new Image();
    img.decoding = 'async';
    img.src = url;
    if (typeof img.decode === 'function') {
      void img.decode().catch(() => {
        // Ignore decode rejection for missing/aborted URLs; fallback renders normally.
      });
    }
  }
}
