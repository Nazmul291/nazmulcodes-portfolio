import { useEffect, useRef } from 'react';
import type { ActionFunctionArgs, MetaDescriptor, MetaFunction } from '@remix-run/node';
import { json } from '@remix-run/node';
import { Link, useFetcher, useOutletContext } from '@remix-run/react';
import {
  Accessibility,
  Blocks,
  BookOpen,
  CircleAlert,
  CircleCheck,
  Clock,
  Download,
  ExternalLink,
  Languages,
  LayoutTemplate,
  LifeBuoy,
  LoaderCircle,
  Mail,
  MessagesSquare,
  Moon,
  Palette,
  Rocket,
  Scale,
  ScrollText,
  Sparkles,
  Zap,
} from 'lucide-react';
import { Navbar } from '~/components/Navbar';
import { Footer } from '~/components/Footer';
import { siteConfig } from '~/data/siteConfig';
import {
  CODESPRESS_BLOCK_STYLES,
  CODESPRESS_FAQ,
  CODESPRESS_FEATURES,
  CODESPRESS_META,
  CODESPRESS_PATTERNS,
  CODESPRESS_PRO_FEATURES,
  CODESPRESS_SCREENSHOT,
  CODESPRESS_TEMPLATES,
  CODESPRESS_URLS,
  CODESPRESS_WPORG_LIVE,
} from '~/data/codespress';
import { joinWaitlist } from '~/models/waitlist.server';
import '~/styles/codespress.css';

const TITLE = 'CodesPress: Free WordPress Block Theme for AI and SaaS';
const DESCRIPTION =
  'CodesPress is a free, dark-first WordPress block theme for AI tools, SaaS products and tech startups, with 22 block patterns, a Light style variation and full documentation.';
const WAITLIST = 'codespress-pro';
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const FEATURE_ICONS = {
  layout: LayoutTemplate,
  blocks: Blocks,
  palette: Palette,
  moon: Moon,
  zap: Zap,
  accessibility: Accessibility,
  languages: Languages,
  sparkles: Sparkles,
};

const SECTIONS = [
  { id: 'features', label: 'Features' },
  { id: 'included', label: "What's included" },
  { id: 'documentation', label: 'Documentation' },
  { id: 'faq', label: 'FAQ' },
  { id: 'pro', label: 'Pro' },
  { id: 'support', label: 'Support' },
  { id: 'changelog', label: 'Changelog' },
  { id: 'license', label: 'License' },
];

// Drop root defaults this page replaces, so each tag appears once.
function isReplacedByPage(meta: MetaDescriptor): boolean {
  const entry = meta as Record<string, unknown>;
  if ('title' in entry) return true;
  if (typeof entry.property === 'string' && entry.property.startsWith('og:')) return true;
  if (typeof entry.name === 'string') {
    return entry.name === 'description' || entry.name === 'keywords' || entry.name.startsWith('twitter:');
  }
  return false;
}

export const meta: MetaFunction = ({ matches }) => {
  const parentMeta = matches.flatMap((match) => match.meta ?? []).filter((m) => !isReplacedByPage(m));

  return [
    ...parentMeta,
    { title: TITLE },
    { name: 'description', content: DESCRIPTION },
    { tagName: 'link', rel: 'canonical', href: CODESPRESS_URLS.page },
    { property: 'og:type', content: 'website' },
    { property: 'og:site_name', content: 'NazmulCodes' },
    { property: 'og:title', content: TITLE },
    { property: 'og:description', content: DESCRIPTION },
    { property: 'og:url', content: CODESPRESS_URLS.page },
    { property: 'og:image', content: CODESPRESS_SCREENSHOT.og },
    { property: 'og:image:width', content: String(CODESPRESS_SCREENSHOT.width) },
    { property: 'og:image:height', content: String(CODESPRESS_SCREENSHOT.height) },
    { property: 'og:image:alt', content: 'CodesPress theme front page in the dark style' },
    { property: 'og:locale', content: 'en_US' },
    { name: 'twitter:card', content: 'summary_large_image' },
    { name: 'twitter:site', content: '@NHawlader79489' },
    { name: 'twitter:title', content: TITLE },
    { name: 'twitter:description', content: DESCRIPTION },
    { name: 'twitter:image', content: CODESPRESS_SCREENSHOT.og },
  ];
};

export const action = async ({ request }: ActionFunctionArgs) => {
  const formData = await request.formData();

  if (formData.get('company')) {
    return json({ success: true, message: "You're on the list. We'll email you when CodesPress Pro launches." });
  }

  const email = String(formData.get('email') ?? '').trim();
  if (email.length > 254 || !EMAIL_PATTERN.test(email)) {
    return json({ error: 'Please enter a valid email address.' }, { status: 400 });
  }

  try {
    const { created } = await joinWaitlist(email, WAITLIST);
    return json({
      success: true,
      message: created
        ? "You're on the list. We'll email you when CodesPress Pro launches."
        : "You're already on the CodesPress Pro waitlist.",
    });
  } catch (error) {
    console.error('[codespress] waitlist signup failed', error);
    return json({ error: 'Something went wrong. Please try again in a moment.' }, { status: 500 });
  }
};

function PendingPill() {
  return <span className="cp-pill">Available after approval</span>;
}

function SectionHeader({ badge, title, subtitle }: { badge: string; title: string; subtitle?: string }) {
  return (
    <div className="section-header">
      <div className="section-badge">{badge}</div>
      <h2 className="section-title">{title}</h2>
      {subtitle && <p className="section-subtitle">{subtitle}</p>}
    </div>
  );
}

function Path({ children }: { children: string }) {
  return <span className="cp-path">{children}</span>;
}

function WaitlistForm() {
  const fetcher = useFetcher<{ success?: boolean; message?: string; error?: string }>();
  const formRef = useRef<HTMLFormElement>(null);
  const isSubmitting = fetcher.state === 'submitting';
  const error = fetcher.data?.error;

  useEffect(() => {
    if (fetcher.data?.success) formRef.current?.reset();
  }, [fetcher.data]);

  if (fetcher.data?.success) {
    return (
      <p className="cp-status cp-status-success" role="status">
        <CircleCheck size={18} aria-hidden="true" />
        <span>{fetcher.data.message}</span>
      </p>
    );
  }

  return (
    <fetcher.Form ref={formRef} method="post" className="cp-form">
      <label htmlFor="cp-waitlist-email">Join the CodesPress Pro waitlist</label>
      <div className="cp-form-row">
        <input
          id="cp-waitlist-email"
          type="email"
          name="email"
          required
          autoComplete="email"
          placeholder="you@example.com"
          aria-invalid={error ? true : undefined}
          aria-describedby="cp-waitlist-help"
          disabled={isSubmitting}
        />
        <div className="cp-honeypot" aria-hidden="true">
          <label htmlFor="cp-company">Company</label>
          <input id="cp-company" type="text" name="company" tabIndex={-1} autoComplete="off" />
        </div>
        <button type="submit" className="btn btn-primary" disabled={isSubmitting}>
          {isSubmitting ? (
            <>
              <LoaderCircle size={16} className="animate-spin" aria-hidden="true" />
              <span>Joining…</span>
            </>
          ) : (
            <span>Notify me</span>
          )}
        </button>
      </div>
      {error && (
        <p className="cp-status cp-status-error" role="alert">
          <CircleAlert size={16} aria-hidden="true" />
          <span>{error}</span>
        </p>
      )}
      <p id="cp-waitlist-help" className="cp-note">
        We'll only use your email to tell you when CodesPress Pro is available. See the{' '}
        <Link to="/privacy" className="text-emerald">
          Privacy Policy
        </Link>
        .
      </p>
    </fetcher.Form>
  );
}

export default function CodesPressPage() {
  const { theme, toggleTheme } = useOutletContext<{ theme: 'dark' | 'light'; toggleTheme: () => void }>();

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      <Navbar theme={theme} toggleTheme={toggleTheme} />

      <main className="cp-page" style={{ flex: 1, paddingBottom: '5rem' }}>
        <div className="site-container">
          {/* Hero */}
          <div className="cp-hero">
            <div>
              <div className="section-badge">Free WordPress block theme</div>
              <h1>
                Codes<span className="text-gradient">Press</span>
              </h1>
              <p className="cp-tagline">A modern block theme for AI tools, SaaS products and tech startups.</p>
              <p className="cp-lead">
                CodesPress is a Full Site Editing theme with a dark-first design, a Light style variation, fluid
                typography and 22 block patterns for landing pages, pricing, changelogs and more. It is free and
                licensed GPLv2 or later.
              </p>

              <div className="cp-actions">
                {CODESPRESS_WPORG_LIVE ? (
                  <a
                    href={CODESPRESS_URLS.wporgTheme}
                    className="btn btn-primary"
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    <Download size={17} aria-hidden="true" />
                    <span>Download on WordPress.org</span>
                  </a>
                ) : (
                  <span className="btn btn-primary cp-btn-pending" aria-disabled="true">
                    <Clock size={17} aria-hidden="true" />
                    <span>Coming soon to WordPress.org</span>
                  </span>
                )}
                <a href="#documentation" className="btn btn-secondary">
                  <BookOpen size={17} aria-hidden="true" />
                  <span>Read the documentation</span>
                </a>
              </div>
              {!CODESPRESS_WPORG_LIVE && (
                <p className="cp-note">The WordPress.org download link will work once the theme is approved.</p>
              )}

              <ul className="cp-meta" aria-label="Theme details">
                {CODESPRESS_META.map((item) => (
                  <li key={item.label}>
                    {item.label}: <strong>{item.value}</strong>
                  </li>
                ))}
              </ul>
            </div>

            <figure className="cp-shot">
              <img
                src={CODESPRESS_SCREENSHOT.src}
                srcSet={CODESPRESS_SCREENSHOT.srcSet}
                sizes="(min-width: 1024px) 640px, 100vw"
                width={CODESPRESS_SCREENSHOT.width}
                height={CODESPRESS_SCREENSHOT.height}
                alt="CodesPress front page in the dark style: navigation, a centered hero with two buttons and a product dashboard screenshot."
                {...{ fetchpriority: 'high' }}
                decoding="async"
              />
              <figcaption>Front page in the Dark style. Names and numbers shown are placeholder demo content.</figcaption>
            </figure>
          </div>

          <nav className="cp-toc" aria-label="On this page">
            {SECTIONS.map((s) => (
              <a key={s.id} href={`#${s.id}`}>
                {s.label}
              </a>
            ))}
          </nav>

          {/* Features */}
          <section id="features" className="cp-section" aria-labelledby="features-title">
            <div className="section-header">
              <div className="section-badge">Features</div>
              <h2 id="features-title" className="section-title">
                Built for product sites
              </h2>
              <p className="section-subtitle">
                Everything is made with blocks, so you edit the whole site in the WordPress Site Editor.
              </p>
            </div>
            <div className="cp-grid">
              {CODESPRESS_FEATURES.map((feature) => {
                const Icon = FEATURE_ICONS[feature.icon];
                return (
                  <article key={feature.title} className="glass-card cp-card">
                    <span className="cp-icon" aria-hidden="true">
                      <Icon size={20} />
                    </span>
                    <h3>{feature.title}</h3>
                    <p>{feature.text}</p>
                  </article>
                );
              })}
            </div>
          </section>

          {/* What's included */}
          <section id="included" className="cp-section" aria-labelledby="included-title">
            <div className="section-header">
              <div className="section-badge">What's included</div>
              <h2 id="included-title" className="section-title">
                Templates, patterns and block styles
              </h2>
            </div>

            <div className="cp-grid" style={{ marginBottom: '1.25rem' }}>
              <div className="glass-card">
                <div className="cp-card-title">
                  <h3>Templates</h3>
                  <span className="cp-count">{CODESPRESS_TEMPLATES.length} templates</span>
                </div>
                <ul className="cp-chips">
                  {CODESPRESS_TEMPLATES.map((t) => (
                    <li key={t}>{t}</li>
                  ))}
                </ul>
              </div>
              <div className="glass-card">
                <div className="cp-card-title">
                  <h3>Block styles</h3>
                  <span className="cp-count">{CODESPRESS_BLOCK_STYLES.length} styles</span>
                </div>
                <ul className="cp-chips">
                  {CODESPRESS_BLOCK_STYLES.map((s) => (
                    <li key={`${s.block}-${s.name}`}>
                      {s.name} <small>{s.block}</small>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            <div className="glass-card">
              <div className="cp-card-title">
                <h3>Block patterns</h3>
                <span className="cp-count">
                  {CODESPRESS_PATTERNS.reduce((n, c) => n + c.patterns.length, 0)} patterns
                </span>
              </div>
              <div className="cp-grid" style={{ gap: '1.5rem' }}>
                {CODESPRESS_PATTERNS.map((group) => (
                  <div key={group.category}>
                    <h4 style={{ fontSize: '0.95rem', marginBottom: '0.4rem' }}>{group.category}</h4>
                    <ul className="cp-list">
                      {group.patterns.map((p) => (
                        <li key={p}>{p}</li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            </div>

            <p className="cp-note" style={{ marginTop: '1rem', textAlign: 'center' }}>
              Also included: a footer copyright that updates its year and site name automatically, and an{' '}
              <Path>Appearance &gt; CodesPress</Path> welcome page with getting-started links.
            </p>
          </section>

          {/* Documentation */}
          <section id="documentation" className="cp-section" aria-labelledby="documentation-title">
            <SectionHeader
              badge="Documentation"
              title="Get started with CodesPress"
              subtitle="Everything below happens in your WordPress dashboard. No code required."
            />
            <div className="cp-docs">
              <article id="docs-install" className="glass-card cp-doc cp-anchor">
                <h3>Install the theme</h3>
                <p>
                  <strong>From the theme directory:</strong> go to <Path>Appearance &gt; Themes &gt; Add Theme</Path>,
                  search for “CodesPress”, then click Install and Activate.{' '}
                  {!CODESPRESS_WPORG_LIVE && <PendingPill />}
                </p>
                <p>
                  <strong>From a zip file:</strong> go to <Path>Appearance &gt; Themes &gt; Add Theme</Path>, click
                  Upload Theme, choose the CodesPress zip file, then click Install Now and Activate.
                </p>
                <p>
                  After activating, open <Path>Appearance &gt; CodesPress</Path> for getting-started links.
                </p>
              </article>

              <article id="docs-site-editor" className="glass-card cp-doc cp-anchor">
                <h3>Customize in the Site Editor</h3>
                <p>
                  Open <Path>Appearance &gt; Editor</Path>. From there you can edit your pages, templates and
                  patterns, including the header and footer. Changes to templates and template parts apply across
                  the whole site when you save.
                </p>
              </article>

              <article id="docs-styles" className="glass-card cp-doc cp-anchor">
                <h3>Change colors and fonts, and switch Dark or Light</h3>
                <ul>
                  <li>
                    In <Path>Appearance &gt; Editor</Path>, open <strong>Styles</strong>.
                  </li>
                  <li>
                    Browse the available styles to switch between the default Dark style and the Light variation.
                  </li>
                  <li>
                    Under <strong>Colors</strong>, edit the palette. Gradients, shadows and icon colors all follow
                    the palette, so changing the accent color updates the whole site.
                  </li>
                  <li>
                    Under <strong>Typography</strong>, choose fonts and sizes. Inter and JetBrains Mono are bundled
                    with the theme.
                  </li>
                </ul>
              </article>

              <article id="docs-starter-layouts" className="glass-card cp-doc cp-anchor">
                <h3>Build a page from a starter layout</h3>
                <p>
                  Go to <Path>Pages &gt; Add New</Path>. In the “Choose a pattern” dialog, pick one of the full-page
                  starter layouts: Home, Pricing, Product or Changelog. You can also insert them later from the{' '}
                  <strong>CodesPress: Pages</strong> pattern category.
                </p>
                <p>
                  For a landing page without the page title above the content, open the page settings and set the
                  template to <strong>Page without title</strong>.
                </p>
              </article>

              <article id="docs-patterns" className="glass-card cp-doc cp-anchor">
                <h3>Add sections from patterns</h3>
                <p>
                  Open the block inserter (the <strong>+</strong> button), switch to the <strong>Patterns</strong>{' '}
                  tab and pick a category that starts with “CodesPress:”: Hero, Features, Social proof, Pricing,
                  Call to action, Content or Pages. Click a pattern to insert it, then replace the text, images and
                  links with your own.
                </p>
              </article>

              <article id="docs-icons" className="glass-card cp-doc cp-anchor">
                <h3>Change icons with the Icon block</h3>
                <p>
                  Icons in CodesPress are Icon blocks. Select one to choose a different icon; the theme’s CodesPress
                  collection includes sparkles, bolt, code and plug. In the block settings you can also change the
                  icon color, background and border.
                </p>
              </article>

              <article id="docs-menu" className="glass-card cp-doc cp-anchor">
                <h3>Replace the header menu</h3>
                <p>
                  The default header menu links to sections of the front page: <code>#features</code>,{' '}
                  <code>#how-it-works</code>, <code>#pricing</code> and <code>#faq</code>. To use your own menu,
                  open the Header template part in <Path>Appearance &gt; Editor</Path>, select the Navigation block,
                  and edit its links or create a new menu.
                </p>
              </article>

              <article id="docs-footer" className="glass-card cp-doc cp-anchor">
                <h3>Footer copyright</h3>
                <p>
                  The copyright line in the footer updates automatically: the year and site name come from block
                  bindings, so you never need to edit it by hand. The site name is the Site Title in{' '}
                  <Path>Settings &gt; General</Path>.
                </p>
              </article>
            </div>
          </section>

          {/* FAQ */}
          <section id="faq" className="cp-section" aria-labelledby="faq-title">
            <div className="section-header">
              <div className="section-badge">FAQ</div>
              <h2 id="faq-title" className="section-title">
                Frequently asked questions
              </h2>
            </div>
            <div className="cp-faq">
              {CODESPRESS_FAQ.map((item) => (
                <details key={item.question}>
                  <summary>{item.question}</summary>
                  <p>{item.answer}</p>
                </details>
              ))}
            </div>
          </section>

          {/* Pro */}
          <section id="pro" className="cp-section" aria-labelledby="pro-title">
            <div className="glass-card cp-pro">
              <div>
                <div className="section-badge">
                  <Rocket size={13} aria-hidden="true" />
                  <span>Coming soon</span>
                </div>
                <h2 id="pro-title" style={{ marginBottom: '0.75rem' }}>
                  CodesPress <span className="text-gradient">Pro</span>
                </h2>
                <p className="cp-lead" style={{ marginBottom: '1.25rem' }}>
                  CodesPress Pro is not available yet. It will be an optional add-on to the free theme. Planned
                  features:
                </p>
                <ul className="cp-checklist">
                  {CODESPRESS_PRO_FEATURES.map((f) => (
                    <li key={f}>
                      <CircleCheck size={17} aria-hidden="true" />
                      <span>{f}</span>
                    </li>
                  ))}
                </ul>
                <p className="cp-note" style={{ marginTop: '1.25rem' }}>
                  Pricing and a release date have not been announced yet.
                </p>
              </div>
              <WaitlistForm />
            </div>
          </section>

          {/* Support */}
          <section id="support" className="cp-section" aria-labelledby="support-title">
            <SectionHeader badge="Support" title="Get help" />
            <div className="cp-support-links">
              <div className="glass-card cp-card">
                <span className="cp-icon" aria-hidden="true">
                  <MessagesSquare size={20} />
                </span>
                <h3>WordPress.org support forum</h3>
                <p style={{ marginBottom: '0.9rem' }}>Ask questions and report issues in the public support forum.</p>
                {CODESPRESS_WPORG_LIVE ? (
                  <a
                    href={CODESPRESS_URLS.wporgSupport}
                    className="text-emerald"
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem', fontWeight: 600 }}
                  >
                    <span>Open the support forum</span>
                    <ExternalLink size={14} aria-hidden="true" />
                  </a>
                ) : (
                  <PendingPill />
                )}
              </div>
              <div className="glass-card cp-card">
                <span className="cp-icon" aria-hidden="true">
                  <Mail size={20} />
                </span>
                <h3>Email</h3>
                <p style={{ marginBottom: '0.9rem' }}>For anything else, email me directly.</p>
                <a href={`mailto:${siteConfig.email}`} className="text-emerald" style={{ fontWeight: 600 }}>
                  {siteConfig.email}
                </a>
              </div>
              <div className="glass-card cp-card">
                <span className="cp-icon" aria-hidden="true">
                  <LifeBuoy size={20} />
                </span>
                <h3>Contact page</h3>
                <p style={{ marginBottom: '0.9rem' }}>All the ways to reach me, in one place.</p>
                <Link to="/contact" className="text-emerald" style={{ fontWeight: 600 }}>
                  Go to the contact page
                </Link>
              </div>
            </div>
          </section>

          {/* Changelog */}
          <section id="changelog" className="cp-section" aria-labelledby="changelog-title">
            <SectionHeader badge="Changelog" title="Release history" />
            <div className="glass-card cp-changelog" style={{ maxWidth: '860px', margin: '0 auto' }}>
              <h3>
                <ScrollText size={18} aria-hidden="true" className="text-emerald" />
                <span>1.0.0</span>
              </h3>
              <ul className="cp-list">
                <li>Initial release.</li>
              </ul>
            </div>
          </section>

          {/* License */}
          <section id="license" className="cp-section" aria-labelledby="license-title">
            <SectionHeader badge="License" title="Free and open source" />
            <div className="glass-card" style={{ maxWidth: '860px', margin: '0 auto' }}>
              <ul className="cp-checklist">
                <li>
                  <Scale size={17} aria-hidden="true" />
                  <span>CodesPress is licensed under the GNU General Public License v2 or later (GPLv2+).</span>
                </li>
                <li>
                  <Scale size={17} aria-hidden="true" />
                  <span>The bundled Inter and JetBrains Mono fonts are licensed under the SIL Open Font License 1.1.</span>
                </li>
                <li>
                  <Scale size={17} aria-hidden="true" />
                  <span>The theme’s images and icons are original works, licensed under the GPL.</span>
                </li>
              </ul>
            </div>
            <p className="cp-disclaimer">
              CodesPress is an independent theme by Nazmul Hawlader. It is not affiliated with or endorsed by
              WordPress.org or the WordPress Foundation.
            </p>
          </section>
        </div>
      </main>

      <Footer />
    </div>
  );
}
