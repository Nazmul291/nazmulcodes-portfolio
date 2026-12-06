import type { MetaDescriptor } from '@remix-run/node';

type MetaMatches = ReadonlyArray<{ meta?: MetaDescriptor[] | null }>;

// Root defaults that a page with its own title and social tags replaces.
function isReplacedByPage(meta: MetaDescriptor): boolean {
  const entry = meta as Record<string, unknown>;
  if ('title' in entry) return true;
  if (typeof entry.property === 'string' && entry.property.startsWith('og:')) return true;
  if (typeof entry.name === 'string') {
    return entry.name === 'description' || entry.name === 'keywords' || entry.name.startsWith('twitter:');
  }
  return false;
}

/** Parent meta (charset, viewport, robots, verification tags) minus anything this page sets itself. */
export function inheritedMeta(matches: MetaMatches): MetaDescriptor[] {
  return matches.flatMap((match) => match.meta ?? []).filter((m) => !isReplacedByPage(m));
}
