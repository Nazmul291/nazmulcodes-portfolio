import { useEffect, useRef, useState } from 'react';
import type { MetaFunction } from '@remix-run/node';
import { Link, useLoaderData, useOutletContext } from '@remix-run/react';
import { BookOpen, LifeBuoy, ListTree } from 'lucide-react';
import { Navbar } from '~/components/Navbar';
import { Footer } from '~/components/Footer';
import { getAetherDocs } from '~/content/aetherDocs.server';
import type { TocEntry } from '~/content/markdown.server';
import { AETHER, AETHER_PATHS, AETHER_URLS } from '~/data/aether';
import { inheritedMeta } from '~/utils/meta';
import '~/styles/theme-docs.css';

const TITLE = 'Aether Shopify Theme Documentation | Nazmulcodes';
const DESCRIPTION =
  'How to set up and use the Aether Shopify theme: theme settings, homepage sections, the supplement facts panel, subscriptions, filters, cart and troubleshooting.';

export const meta: MetaFunction = ({ matches }) => [
  ...inheritedMeta(matches),
  { title: TITLE },
  { name: 'description', content: DESCRIPTION },
  { tagName: 'link', rel: 'canonical', href: AETHER_URLS.docs },
  { property: 'og:type', content: 'article' },
  { property: 'og:site_name', content: 'NazmulCodes' },
  { property: 'og:title', content: TITLE },
  { property: 'og:description', content: DESCRIPTION },
  { property: 'og:url', content: AETHER_URLS.docs },
  { property: 'og:locale', content: 'en_US' },
  { name: 'twitter:card', content: 'summary' },
  { name: 'twitter:site', content: '@NHawlader79489' },
  { name: 'twitter:title', content: TITLE },
  { name: 'twitter:description', content: DESCRIPTION },
];

export const loader = () => getAetherDocs();

/** The id of the heading the reader is currently in, for highlighting the table of contents. */
function useActiveHeading(ids: string[]) {
  const [active, setActive] = useState<string | null>(null);

  useEffect(() => {
    const headings = ids.map((id) => document.getElementById(id)).filter((el): el is HTMLElement => !!el);
    if (!headings.length) return;

    const update = () => {
      const offset = 120;
      let current: string | null = null;
      for (const heading of headings) {
        if (heading.getBoundingClientRect().top - offset <= 0) current = heading.id;
        else break;
      }
      setActive(current ?? headings[0].id);
    };

    let frame = 0;
    const onScroll = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(update);
    };
    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, [ids]);

  return active;
}

function TocList({ entries, active, nested }: { entries: TocEntry[]; active: string | null; nested: boolean }) {
  return (
    <ol className="doc-toc-list">
      {entries.map((entry) => {
        const inSection = entry.id === active || entry.children.some((child) => child.id === active);
        return (
          <li key={entry.id}>
            <a href={`#${entry.id}`} aria-current={entry.id === active ? 'location' : undefined} data-in-section={inSection || undefined}>
              {entry.text}
            </a>
            {nested && entry.children.length > 0 && (
              <ol className="doc-toc-sublist">
                {entry.children.map((child) => (
                  <li key={child.id}>
                    <a href={`#${child.id}`} aria-current={child.id === active ? 'location' : undefined}>
                      {child.text}
                    </a>
                  </li>
                ))}
              </ol>
            )}
          </li>
        );
      })}
    </ol>
  );
}

export default function AetherDocsPage() {
  const { theme, toggleTheme } = useOutletContext<{ theme: 'dark' | 'light'; toggleTheme: () => void }>();
  const { html, toc } = useLoaderData<typeof loader>();
  const [ids] = useState(() => toc.flatMap((entry) => [entry.id, ...entry.children.map((child) => child.id)]));
  const active = useActiveHeading(ids);
  const mobileToc = useRef<HTMLDetailsElement>(null);

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      <Navbar theme={theme} toggleTheme={toggleTheme} />

      <main className="doc-page" style={{ flex: 1, paddingBottom: '5rem' }}>
        <div className="site-container">
          <header className="doc-hero">
            <div className="section-badge">Shopify theme documentation</div>
            <h1>
              <span className="text-gradient">{AETHER.name}</span> documentation
            </h1>
            <p className="doc-lead">
              Everything you need to set up Aether, the Shopify theme for health, wellness and supplement brands. Start
              with <a href="#getting-started">Getting started</a>, or jump to a topic.
            </p>
            <ul className="doc-meta" aria-label="Theme details">
              <li>
                Version <strong>{AETHER.version}</strong>
              </li>
              <li>
                By <strong>{AETHER.author}</strong>
              </li>
              <li>
                <strong>Online Store 2.0</strong>
              </li>
            </ul>
            <div className="doc-actions">
              <Link to={AETHER_PATHS.support} className="btn btn-secondary">
                <LifeBuoy size={17} aria-hidden="true" />
                <span>Get support</span>
              </Link>
            </div>
          </header>

          <div className="doc-layout">
            <aside className="doc-toc-desktop">
              <nav aria-label="Table of contents">
                <p className="doc-toc-title">
                  <BookOpen size={15} aria-hidden="true" />
                  On this page
                </p>
                <TocList entries={toc} active={active} nested />
              </nav>
            </aside>

            <div className="doc-main">
              <details className="doc-toc-mobile" ref={mobileToc}>
                <summary>
                  <ListTree size={17} aria-hidden="true" />
                  <span>On this page</span>
                </summary>
                <nav
                  aria-label="Table of contents"
                  onClick={(event) => {
                    if ((event.target as HTMLElement).closest('a') && mobileToc.current) mobileToc.current.open = false;
                  }}
                >
                  <TocList entries={toc} active={active} nested={false} />
                </nav>
              </details>

              <article className="doc-prose" dangerouslySetInnerHTML={{ __html: html }} />

              <aside className="doc-help glass-card" aria-labelledby="doc-help-title">
                <h2 id="doc-help-title">Can't find what you need?</h2>
                <p>
                  Aether support is open {AETHER.supportHours}. Send a request and we'll reply{' '}
                  {AETHER.responseTime}.
                </p>
                <Link to={AETHER_PATHS.support} className="btn btn-primary">
                  <LifeBuoy size={17} aria-hidden="true" />
                  <span>Contact Aether support</span>
                </Link>
              </aside>
            </div>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}
