import type { MetaDescriptor } from '@remix-run/node';

export const SITE_URL = 'https://www.nazmulcodes.org';

/**
 * Site-wide social preview image, used when a page has no image of its own.
 * Must be a 1200×630 raster image (social networks don't render SVG previews).
 */
export const DEFAULT_OG_IMAGE = {
  url: `${SITE_URL}/assets/images/og/nazmulcodes-og.png`,
  width: 1200,
  height: 630,
  alt: 'NazmulCodes | Senior Shopify Expert & Full-Stack App Developer',
};

/** An absolute https://www.nazmulcodes.org URL for a site path; absolute URLs are returned unchanged. */
export function absoluteUrl(pathOrUrl: string): string {
  if (/^https?:\/\//i.test(pathOrUrl)) return pathOrUrl;
  return `${SITE_URL}${pathOrUrl.startsWith('/') ? '' : '/'}${pathOrUrl}`;
}

type MetaMatches = ReadonlyArray<{ meta?: MetaDescriptor[] | null }>;
type Entry = Record<string, unknown>;

/** What makes two descriptors "the same tag". Entries without a key (JSON-LD, other links) are always kept. */
function metaKey(meta: MetaDescriptor): string | null {
  const entry = meta as Entry;
  if ('charSet' in entry) return 'charSet';
  if ('title' in entry) return 'title';
  if (typeof entry.name === 'string') return `name:${entry.name}`;
  if (typeof entry.property === 'string') return `property:${entry.property}`;
  if (entry.tagName === 'link' && entry.rel === 'canonical') return 'canonical';
  return null;
}

/**
 * The page's meta merged over its parents' (the root route's site-wide defaults).
 * A page value replaces the default with the same key instead of being rendered next to it, so every
 * tag appears once. When a page sets a title, description, canonical URL or og:image but not the
 * matching social tags, those are filled from the page's own values rather than the site defaults.
 */
export function mergeMeta(matches: MetaMatches, page: MetaDescriptor[]): MetaDescriptor[] {
  const content = (key: string) => {
    const entry = page.find((m) => metaKey(m) === key) as Entry | undefined;
    if (!entry) return undefined;
    const value = key === 'title' ? entry.title : key === 'canonical' ? entry.href : entry.content;
    return typeof value === 'string' ? value : undefined;
  };

  const own = [...page];
  const fill = (key: string, descriptor: MetaDescriptor, value: string | undefined) => {
    if (value !== undefined && !own.some((m) => metaKey(m) === key)) own.push(descriptor);
  };
  const title = content('property:og:title') ?? content('title');
  const description = content('property:og:description') ?? content('name:description');
  const url = content('property:og:url') ?? content('canonical');
  const image = content('property:og:image');
  fill('property:og:title', { property: 'og:title', content: title }, title);
  fill('property:og:description', { property: 'og:description', content: description }, description);
  fill('property:og:url', { property: 'og:url', content: url }, url);
  fill('name:twitter:title', { name: 'twitter:title', content: title }, title);
  fill('name:twitter:description', { name: 'twitter:description', content: description }, description);
  fill('name:twitter:image', { name: 'twitter:image', content: image }, image);

  // Page tags grouped by key; a key can repeat within a page (e.g. several article:tag).
  const groups = new Map<string, MetaDescriptor[]>();
  for (const meta of own) {
    const key = metaKey(meta);
    if (key) groups.set(key, [...(groups.get(key) ?? []), meta]);
  }

  const merged: MetaDescriptor[] = [];
  const emitted = new Set<string>();
  for (const meta of matches.flatMap((match) => match.meta ?? [])) {
    const key = metaKey(meta);
    if (key && groups.has(key)) {
      // Put the page's value where the default was, so the head keeps the root's order.
      if (!emitted.has(key)) merged.push(...groups.get(key)!);
      emitted.add(key);
    } else if (key === null || emitted.has(key)) {
      if (key === null) merged.push(meta);
    } else if (!(image && key.startsWith('property:og:image:'))) {
      // The default image's alt/width/height don't describe the page's own image.
      merged.push(meta);
      emitted.add(key);
    }
  }
  for (const meta of own) {
    const key = metaKey(meta);
    if (key === null) merged.push(meta);
    else if (!emitted.has(key)) {
      merged.push(...groups.get(key)!);
      emitted.add(key);
    }
  }
  return merged;
}
