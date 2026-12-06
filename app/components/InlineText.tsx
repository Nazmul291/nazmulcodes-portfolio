import { Fragment, type ReactNode } from 'react';

/**
 * Renders the inline Markdown used inside blog block text as React elements (never raw HTML):
 * **bold**, *italic*, `code`, [links](https://…) and bare https:// addresses.
 * A backslash keeps a character literal, e.g. \*not italic\*.
 */

const INLINE = new RegExp(
  [
    /\\([\\`*_{}[\]()#+\-.!|>~<])/.source, // 1: escaped character
    /(`+)([^`][\s\S]*?)\2(?!`)/.source, // 2, 3: code span
    /\[((?:\\.|[^\]\\\n])+)\]\(\s*<?([^\s)>]+)>?(?:\s+"([^"]*)")?\s*\)/.source, // 4, 5, 6: [text](url "title")
    /(https?:\/\/[^\s<>`]*[^\s<>`.,:;"'!?)\]])/.source, // 7: bare URL
    /\*\*(?=\S)([\s\S]*?\S)\*\*/.source, // 8: bold
    /\*(?=[^\s*])([\s\S]*?[^\s*\\])\*(?!\*)/.source, // 9: italic
  ].join('|'),
  'g'
);

const SAFE_HREF = /^(https?:\/\/|mailto:|\/(?!\/)|#)/i;
const OWN_SITE = /^https?:\/\/(www\.)?nazmulcodes\.org(\/|$)/i;

function link(href: string, children: ReactNode, key: string, title?: string) {
  const url = href.replace(/\\([^\w\s])/g, '$1');
  if (!SAFE_HREF.test(url)) return <Fragment key={key}>{children}</Fragment>;
  const external = /^https?:\/\//i.test(url) && !OWN_SITE.test(url);
  return (
    <a
      key={key}
      href={url}
      title={title}
      {...(external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
    >
      {children}
    </a>
  );
}

function parse(text: string, keyPrefix: string, allowLinks: boolean): ReactNode[] {
  const nodes: ReactNode[] = [];
  let last = 0;
  let i = 0;
  const matches = [...text.matchAll(INLINE)];

  for (const m of matches) {
    const start = m.index ?? 0;
    if (start > last) nodes.push(text.slice(last, start));
    const key = `${keyPrefix}${i++}`;
    const [whole, escaped, , code, linkText, linkUrl, linkTitle, bareUrl, bold, italic] = m;

    if (escaped !== undefined) nodes.push(escaped);
    else if (code !== undefined) nodes.push(<code key={key}>{code.replace(/^ (.+) $/, '$1')}</code>);
    else if (linkText !== undefined) {
      const inner = parse(linkText, `${key}-`, false);
      nodes.push(allowLinks ? link(linkUrl, inner, key, linkTitle) : <Fragment key={key}>{inner}</Fragment>);
    } else if (bareUrl !== undefined) nodes.push(allowLinks ? link(bareUrl, bareUrl, key) : bareUrl);
    else if (bold !== undefined) nodes.push(<strong key={key}>{parse(bold, `${key}-`, allowLinks)}</strong>);
    else if (italic !== undefined) nodes.push(<em key={key}>{parse(italic, `${key}-`, allowLinks)}</em>);
    else nodes.push(whole);

    last = start + whole.length;
  }
  if (last < text.length) nodes.push(text.slice(last));
  return nodes;
}

export function InlineText({ text, links = true }: { text: string; links?: boolean }) {
  return <>{parse(text, 'i', links)}</>;
}
