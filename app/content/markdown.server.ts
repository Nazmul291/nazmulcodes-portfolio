import { Lexer, Marked, type Tokens, type TokenizerAndRendererExtension } from 'marked';

export interface TocEntry {
  id: string;
  text: string;
  level: 2 | 3;
  children: TocEntry[];
}

export interface RenderedDoc {
  html: string;
  toc: TocEntry[];
}

const CUSTOM_ID = /\s*\{#([a-z0-9][a-z0-9-]*)\}\s*$/;

const escapeHtml = (value: string) =>
  value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

const stripTags = (html: string) =>
  html
    .replace(/<[^>]*>/g, '')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .trim();

function slugify(text: string): string {
  return (
    text
      .toLowerCase()
      .replace(/&/g, ' and ')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'section'
  );
}

/** "[Screenshot: Theme editor, color schemes]" on its own line becomes a gray placeholder box. */
const screenshotPlaceholder: TokenizerAndRendererExtension = {
  name: 'screenshot',
  level: 'block',
  start(src) {
    return src.match(/^\[Screenshot: /m)?.index;
  },
  tokenizer(src) {
    const match = /^\[Screenshot: ([^\]\n]+)\][ \t]*(?:\n+|$)/.exec(src);
    if (match) return { type: 'screenshot', raw: match[0], text: match[1].trim() };
    return undefined;
  },
  renderer(token) {
    return `<div class="doc-shot-placeholder"><span>Screenshot: ${escapeHtml(token.text)}</span></div>\n`;
  },
};

/**
 * Renders a Markdown document. Headings get stable ids, written as "## Title {#my-id}"
 * (or made from the heading text), plus a link to themselves. Level 2 and 3 headings make up the TOC.
 */
export function renderMarkdownDoc(source: string): RenderedDoc {
  const toc: TocEntry[] = [];
  const usedIds = new Set<string>();
  const marked = new Marked({ gfm: true });

  marked.use({
    extensions: [screenshotPlaceholder],
    walkTokens(token) {
      if (token.type !== 'heading') return;
      const heading = token as Tokens.Heading & { anchorId?: string };
      const match = CUSTOM_ID.exec(heading.text);
      if (match) {
        heading.text = heading.text.replace(CUSTOM_ID, '');
        heading.tokens = Lexer.lexInline(heading.text);
        heading.anchorId = match[1];
      }
    },
    renderer: {
      heading(token) {
        const heading = token as Tokens.Heading & { anchorId?: string };
        const inner = this.parser.parseInline(heading.tokens);
        const text = stripTags(inner);
        let id = heading.anchorId ?? slugify(text);
        if (usedIds.has(id)) {
          let n = 2;
          while (usedIds.has(`${id}-${n}`)) n++;
          id = `${id}-${n}`;
        }
        usedIds.add(id);

        if (heading.depth === 2) toc.push({ id, text, level: 2, children: [] });
        if (heading.depth === 3 && toc.length) toc[toc.length - 1].children.push({ id, text, level: 3, children: [] });

        const tag = `h${heading.depth}`;
        return (
          `<${tag} id="${id}" class="doc-heading">${inner}` +
          `<a class="doc-anchor" href="#${id}" aria-label="Link to this section: ${escapeHtml(text)}">#</a></${tag}>\n`
        );
      },
      table(token) {
        const header = token.header.map((cell) => `<th scope="col">${this.parser.parseInline(cell.tokens)}</th>`).join('');
        const rows = token.rows
          .map((row) => `<tr>${row.map((cell) => `<td>${this.parser.parseInline(cell.tokens)}</td>`).join('')}</tr>`)
          .join('\n');
        return `<div class="doc-table-wrap"><table><thead><tr>${header}</tr></thead><tbody>${rows}</tbody></table></div>\n`;
      },
    },
  });

  // Editing notes in HTML comments stay in the source file, not the public page.
  const html = marked.parse(source.replace(/<!--[\s\S]*?-->\s*/g, ''), { async: false });
  return { html, toc };
}
