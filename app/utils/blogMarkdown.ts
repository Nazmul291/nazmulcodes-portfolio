// Blog posts <-> Markdown. Markdown is only an import/export format: posts are always stored as content blocks.
// This file writes Markdown; blogMarkdownImport.ts reads it.

import type { ContentBlock } from '~/types/blog';

export const BLOG_CATEGORIES = [
  'Shopify & E-Commerce',
  'Performance & Web Vitals',
  'React & Frontend',
  'Full-Stack & APIs',
  'Freelancing & Career',
  'Founder Journey',
] as const;

/** Post details carried in the front matter at the top of the file. */
export interface BlogMarkdownMeta {
  title: string;
  slug: string;
  excerpt: string;
  category: string;
  tags: string[];
  readTime: string;
  coverImage: string;
  published: boolean;
}

export const FRONT_MATTER_KEYS = [
  'title',
  'slug',
  'excerpt',
  'category',
  'tags',
  'readTime',
  'coverImage',
  'published',
] as const;

export const CALLOUT_MARKERS = { info: 'NOTE', tip: 'TIP', warning: 'WARNING' } as const;

/** Caption line written straight after a table, e.g. "Table: Plan comparison". */
export const TABLE_CAPTION_PREFIX = 'Table: ';

// Lines that Markdown would read as the start of a new block (heading, list, quote, code, table, HTML...).
const BLOCK_START = /^(\s*)(#{1,6}(\s|$)|[-*+](\s|$)|\d{1,9}[.)](\s|$)|>|`{3,}|~{3,}|\||!\[|<|-{3,}\s*$|={3,}\s*$|\*{3,}\s*$|_{3,}\s*$)/;

/** Keeps text literal: block markers at the start of a line are escaped, so the line stays part of this block. */
function escapeLineStarts(text: string): string {
  return text
    .split('\n')
    .map((line) => {
      const trimmed = line.replace(/^\s+/, '');
      if (!BLOCK_START.test(trimmed)) return trimmed;
      const ordered = /^(\d{1,9})([.)])/.exec(trimmed);
      if (ordered) return `${ordered[1]}\\${ordered[2]}${trimmed.slice(ordered[0].length)}`;
      return `\\${trimmed}`;
    })
    .join('\n');
}

const oneLine = (text: string) => text.replace(/\s*\n\s*/g, ' ').trim();

function frontMatterValue(value: string | string[] | boolean): string {
  if (typeof value === 'boolean') return value ? 'true' : 'false';
  // JSON strings and arrays are valid YAML, and keep quotes, colons and # safe.
  if (Array.isArray(value)) return `[${value.map((item) => JSON.stringify(item)).join(', ')}]`;
  return JSON.stringify(value);
}

function tableToMarkdown(headers: string[], rows: string[][]): string {
  const cell = (text: string) => oneLine(text).replace(/\|/g, '\\|') || ' ';
  const columns = Math.max(headers.length, ...rows.map((row) => row.length), 1);
  const pad = (row: string[]) => Array.from({ length: columns }, (_, i) => cell(row[i] ?? ''));
  const line = (cells: string[]) => `| ${cells.join(' | ')} |`;
  return [line(pad(headers)), line(Array.from({ length: columns }, () => '---')), ...rows.map((row) => line(pad(row)))].join('\n');
}

export function blockToMarkdown(block: ContentBlock): string {
  switch (block.type) {
    case 'heading':
      return `${'#'.repeat(block.level)} ${oneLine(block.text)}`;

    case 'paragraph':
      return escapeLineStarts(block.text.trim());

    case 'code': {
      const longestRun = Math.max(2, ...(block.code.match(/`+/g) ?? []).map((run) => run.length));
      const fence = '`'.repeat(longestRun + 1);
      const info = [block.language, block.filename ? `title=${JSON.stringify(block.filename)}` : '']
        .filter(Boolean)
        .join(' ');
      return `${fence}${info}\n${block.code.replace(/\n$/, '')}\n${fence}`;
    }

    case 'callout': {
      const body = escapeLineStarts(block.text.trim())
        .split('\n')
        .map((line) => (line ? `> ${line}` : '>'))
        .join('\n');
      return `> [!${CALLOUT_MARKERS[block.variant]}]\n${body}`;
    }

    case 'image': {
      const alt = oneLine(block.alt).replace(/[[\]]/g, '\\$&');
      const url = block.url.trim().replace(/\s/g, '%20').replace(/[()]/g, (c) => encodeURIComponent(c));
      const caption = block.caption?.trim() ? ` ${JSON.stringify(oneLine(block.caption))}` : '';
      // An image placeholder has no source: ![alt]() or ![alt](<> "caption").
      return `![${alt}](${url || (caption ? '<>' : '')}${caption})`;
    }

    case 'list': {
      const items = block.items.filter((item) => item.trim());
      return items
        .map((item, i) => {
          const marker = block.style === 'ordered' ? `${i + 1}.` : '-';
          const indent = ' '.repeat(marker.length + 1);
          const [first, ...rest] = escapeLineStarts(item.trim()).split('\n');
          return [`${marker} ${first}`, ...rest.map((line) => `${indent}${line}`)].join('\n');
        })
        .join('\n');
    }

    case 'table': {
      const table = tableToMarkdown(block.headers, block.rows);
      return block.caption?.trim() ? `${table}\n\n${TABLE_CAPTION_PREFIX}${oneLine(block.caption)}` : table;
    }

    case 'video': {
      // A link on its own line. The import turns any line holding only a video link into a Video block.
      const url = block.url.trim().replace(/\s/g, '%20').replace(/[()<>]/g, (c) => encodeURIComponent(c));
      const title = block.title?.trim() ? oneLine(block.title) : '';
      const caption = block.caption?.trim() ? oneLine(block.caption) : '';
      if (!title && !caption) return `<${url}>`;
      const text = (title || url).replace(/[[\]\\]/g, '\\$&');
      return `[${text}](${url}${caption ? ` ${JSON.stringify(caption)}` : ''})`;
    }
  }
}

/** The whole post as a Markdown file: front matter with the post details, then one section per block. */
export function postToMarkdown(meta: BlogMarkdownMeta, blocks: ContentBlock[]): string {
  const frontMatter = FRONT_MATTER_KEYS.map((key) => `${key}: ${frontMatterValue(meta[key])}`).join('\n');
  const body = blocks
    .map(blockToMarkdown)
    .filter((chunk) => chunk.trim())
    .join('\n\n');
  return `---\n${frontMatter}\n---\n\n${body}\n`;
}

export function markdownFileName(slug: string): string {
  return `${slug.trim() || 'untitled-post'}.md`;
}
