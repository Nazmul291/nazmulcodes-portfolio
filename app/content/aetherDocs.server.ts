import source from './aether-docs.md?raw';
import { renderMarkdownDoc, type RenderedDoc } from './markdown.server';

let cached: RenderedDoc | null = null;

/** The Aether docs as HTML plus a table of contents. Rendered once per server instance. */
export function getAetherDocs(): RenderedDoc {
  if (!cached || import.meta.env.DEV) cached = renderMarkdownDoc(source);
  return cached;
}
