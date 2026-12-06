// Reads a Markdown file into post details and content blocks. See blogMarkdown.ts for the format.

import { Lexer, type Token, type Tokens } from 'marked';
import type { CodeBlock, ContentBlock, VideoBlock } from '~/types/blog';
import { parseVideoUrl } from './video';
import {
  BLOG_CATEGORIES,
  FRONT_MATTER_KEYS,
  TABLE_CAPTION_PREFIX,
  type BlogMarkdownMeta,
} from './blogMarkdown';

export interface MarkdownImportResult {
  meta: Partial<BlogMarkdownMeta>;
  blocks: ContentBlock[];
  warnings: string[];
}

const CALLOUT_VARIANTS: Record<string, 'info' | 'tip' | 'warning'> = {
  NOTE: 'info',
  INFO: 'info',
  IMPORTANT: 'info',
  TIP: 'tip',
  WARNING: 'warning',
  CAUTION: 'warning',
};

/** Removes Markdown backslash escapes, so "\- item" stays the literal text "- item". */
const unescapeMarkdown = (text: string) => text.replace(/\\([!-/:-@[-`{-~])/g, '$1');
const cleanText = (text: string) => unescapeMarkdown(text).trim();

function unquote(raw: string): string {
  const value = raw.trim();
  if (value.startsWith('"') && value.endsWith('"') && value.length >= 2) {
    try {
      return JSON.parse(value);
    } catch {
      return value.slice(1, -1);
    }
  }
  if (value.startsWith("'") && value.endsWith("'") && value.length >= 2) return value.slice(1, -1).replace(/''/g, "'");
  return value;
}

function parseTags(raw: string): string[] {
  const value = raw.trim();
  if (value.startsWith('[')) {
    try {
      const parsed = JSON.parse(value);
      if (Array.isArray(parsed)) return parsed.map((tag) => String(tag).trim()).filter(Boolean);
    } catch {
      // Fall through to the forgiving comma split below.
    }
  }
  return value
    .replace(/^\[|\]$/g, '')
    .split(',')
    .map((tag) => unquote(tag))
    .filter(Boolean);
}

function slugify(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 100);
}

function parseFrontMatter(source: string, warnings: string[]) {
  const match = /^---[ \t]*\n([\s\S]*?)\n---[ \t]*(?:\n|$)/.exec(source);
  if (!match) return { meta: {} as Partial<BlogMarkdownMeta>, body: source };

  const meta: Partial<BlogMarkdownMeta> = {};
  const unknown: string[] = [];
  for (const line of match[1].split('\n')) {
    if (!line.trim() || line.trim().startsWith('#')) continue;
    const pair = /^([A-Za-z][\w-]*)\s*:\s*(.*)$/.exec(line);
    if (!pair) {
      warnings.push(`Front matter line not understood and skipped: "${line.trim()}"`);
      continue;
    }
    const [, rawKey, rawValue] = pair;
    const key = rawKey === 'description' ? 'excerpt' : rawKey === 'cover' || rawKey === 'image' ? 'coverImage' : rawKey;
    switch (key as (typeof FRONT_MATTER_KEYS)[number]) {
      case 'tags':
        meta.tags = parseTags(rawValue);
        break;
      case 'published':
        meta.published = /^(true|yes|1)$/i.test(unquote(rawValue));
        break;
      case 'slug': {
        const slug = slugify(unquote(rawValue));
        if (slug) meta.slug = slug;
        break;
      }
      case 'category': {
        const category = unquote(rawValue);
        const known = BLOG_CATEGORIES.find((c) => c.toLowerCase() === category.toLowerCase());
        if (known) meta.category = known;
        else if (category) warnings.push(`Unknown category "${category}" ignored. Use one of: ${BLOG_CATEGORIES.join(', ')}.`);
        break;
      }
      case 'title':
      case 'excerpt':
      case 'readTime':
        meta[key as 'title'] = unquote(rawValue);
        break;
      case 'coverImage': {
        const cover = unquote(rawValue);
        meta.coverImage = isPlaceholderImage(cover) ? '' : cover;
        break;
      }
      default:
        unknown.push(rawKey);
    }
  }
  if (unknown.length) warnings.push(`Front matter keys ignored: ${unknown.join(', ')}.`);
  return { meta, body: source.slice(match[0].length) };
}

function codeBlock(token: Tokens.Code): CodeBlock {
  const info = (token.lang ?? '').trim();
  const [rawLang = ''] = info.split(/\s+/, 1);
  const title = /(?:title|filename|file)=(?:"([^"]*)"|'([^']*)'|(\S+))/.exec(info);
  const lang = rawLang.toLowerCase().replace(/^language-/, '');
  const block: CodeBlock = { type: 'code', language: lang || 'text', code: token.text };
  const filename = title?.[1] ?? title?.[2] ?? title?.[3];
  if (filename) block.filename = filename;
  return block;
}

/**
 * An image placeholder: ![Alt]() or ![Alt](placeholder). It becomes an Image block with no source,
 * which the editor shows as a box to upload into and the live site leaves out.
 */
const PLACEHOLDER_IMAGE = /^(?:placeholder|todo|tbd|#)?$/i;
export const isPlaceholderImage = (url: string | undefined) => PLACEHOLDER_IMAGE.test(url?.trim() ?? '');

function videoBlock(url: string, text: string, caption?: string | null): VideoBlock {
  const title = unescapeMarkdown(text).trim();
  return {
    type: 'video',
    url,
    ...(title && title !== url ? { title } : {}),
    ...(caption ? { caption } : {}),
  };
}

/**
 * A paragraph made only of images (one per line) becomes image blocks. An image whose address is a
 * video link (YouTube, Vimeo…) becomes a Video block instead.
 */
function imagesFromParagraph(token: Tokens.Paragraph): ContentBlock[] | null {
  const inline = token.tokens ?? [];
  const images = inline.filter((t): t is Tokens.Image => t.type === 'image');
  const onlyImages = images.length > 0 && inline.every((t) => t.type === 'image' || t.type === 'br' || (t.type === 'text' && !t.raw.trim()));
  if (!onlyImages) return null;
  return images.map((image) =>
    parseVideoUrl(image.href)
      ? videoBlock(image.href, image.text, image.title)
      : {
          type: 'image' as const,
          url: isPlaceholderImage(image.href) ? '' : image.href,
          alt: unescapeMarkdown(image.text),
          ...(image.title ? { caption: image.title } : {}),
        }
  );
}

/** A paragraph holding only one link, and that link is a video, becomes a Video block. */
function videoFromParagraph(token: Tokens.Paragraph): VideoBlock | null {
  const inline = (token.tokens ?? []).filter((t) => !(t.type === 'text' && !t.raw.trim()) && t.type !== 'br');
  if (inline.length !== 1 || inline[0].type !== 'link') return null;
  const link = inline[0] as Tokens.Link;
  if (!parseVideoUrl(link.href)) return null;
  return videoBlock(link.href, link.text, link.title);
}

function listItems(list: Tokens.List, warnings: { nested: boolean }): string[] {
  const items: string[] = [];
  for (const item of list.items) {
    const nested = (item.tokens ?? []).filter((t): t is Tokens.List => t.type === 'list');
    if (!nested.length) {
      items.push(cleanText(item.text));
      continue;
    }
    warnings.nested = true;
    const own = (item.tokens ?? [])
      .filter((t) => t.type !== 'list' && t.type !== 'checkbox')
      .map((t) => ('text' in t && typeof t.text === 'string' ? t.text : t.raw))
      .join('\n');
    if (own.trim()) items.push(cleanText(own));
    for (const sub of nested) items.push(...listItems(sub, warnings));
  }
  return items.filter(Boolean);
}

export function markdownToPost(markdown: string): MarkdownImportResult {
  const warnings: string[] = [];
  const source = markdown.replace(/^﻿/, '').replace(/\r\n?/g, '\n');
  const { meta, body } = parseFrontMatter(source, warnings);
  const tokens = new Lexer({ gfm: true }).lex(body);

  const blocks: ContentBlock[] = [];
  const skipped: Record<string, number> = {};
  const nestedLists = { nested: false };
  const skip = (kind: string) => (skipped[kind] = (skipped[kind] ?? 0) + 1);

  tokens.forEach((token: Token) => {
    switch (token.type) {
      case 'heading': {
        const level = Math.min(Math.max(token.depth, 1), 4) as 1 | 2 | 3 | 4;
        blocks.push({ type: 'heading', level, text: cleanText(token.text) });
        break;
      }
      case 'paragraph': {
        const paragraph = token as Tokens.Paragraph;
        const images = imagesFromParagraph(paragraph);
        if (images) {
          blocks.push(...images);
          break;
        }
        const video = videoFromParagraph(paragraph);
        if (video) {
          blocks.push(video);
          break;
        }
        const previous = blocks[blocks.length - 1];
        if (previous?.type === 'table' && !previous.caption && paragraph.text.startsWith(TABLE_CAPTION_PREFIX)) {
          previous.caption = cleanText(paragraph.text.slice(TABLE_CAPTION_PREFIX.length));
          break;
        }
        blocks.push({ type: 'paragraph', text: cleanText(paragraph.text) });
        break;
      }
      case 'code':
        blocks.push(codeBlock(token as Tokens.Code));
        break;
      case 'blockquote': {
        const quote = token as Tokens.Blockquote;
        const marker = /^\s*\[!(\w+)\]\s*(?:\n|$)/.exec(quote.text);
        const variant = (marker && CALLOUT_VARIANTS[marker[1].toUpperCase()]) || 'info';
        const text = cleanText(marker ? quote.text.slice(marker[0].length) : quote.text);
        if (text) blocks.push({ type: 'callout', variant, text });
        break;
      }
      case 'list': {
        const list = token as Tokens.List;
        const items = listItems(list, nestedLists);
        if (items.length) blocks.push({ type: 'list', style: list.ordered ? 'ordered' : 'bullet', items });
        break;
      }
      case 'table': {
        const table = token as Tokens.Table;
        const headers = table.header.map((cell) => cleanText(cell.text));
        const rows = table.rows.map((row) => headers.map((_, i) => cleanText(row[i]?.text ?? '')));
        blocks.push({ type: 'table', headers, rows });
        break;
      }
      case 'space':
      case 'def':
        break;
      case 'html':
        if (!/^\s*<!--[\s\S]*-->\s*$/.test(token.raw)) skip('HTML block');
        break;
      case 'hr':
        skip('horizontal rule');
        break;
      default:
        skip(token.type);
    }
  });

  // No title in the front matter: use a leading "# Title" heading.
  if (!meta.title && blocks[0]?.type === 'heading' && blocks[0].level === 1) {
    meta.title = blocks[0].text;
    blocks.shift();
  }

  if (nestedLists.nested) warnings.push('Nested lists were flattened into one level.');
  for (const [kind, count] of Object.entries(skipped)) {
    warnings.push(`${count} ${kind}${count === 1 ? ' was' : 's were'} skipped (no matching block type).`);
  }

  return { meta, blocks, warnings };
}
