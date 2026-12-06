import type { LoaderFunctionArgs } from '@remix-run/node';
import { Link } from '@remix-run/react';
import { ArrowLeft, Download, FileDown, FileUp } from 'lucide-react';
import { requireAdmin } from '~/session.server';
import { BLOG_MARKDOWN_TEMPLATE } from '~/data/blogMarkdownTemplate';
import { BLOG_CATEGORIES } from '~/utils/blogMarkdown';
import { SUPPORTED_VIDEO_SOURCES } from '~/utils/video';

export const loader = async ({ request }: LoaderFunctionArgs) => {
  await requireAdmin(request);
  return null;
};

const FRONT_MATTER = [
  ['title', 'Post title. If missing, a "# Heading" on the first line is used instead.'],
  ['slug', 'URL path, for example my-post. Lowercase letters, numbers and hyphens.'],
  ['excerpt', 'Short summary for blog cards and search results.'],
  ['category', `One of: ${BLOG_CATEGORIES.join(', ')}.`],
  ['tags', 'A list like ["Shopify", "Liquid"], or Shopify, Liquid.'],
  ['readTime', 'For example "6 min read".'],
  ['coverImage', 'Full image URL, or a path to an image you select together with the file (see Images below). Optional: leave it empty, or write placeholder, to add a cover later.'],
  ['published', 'true or false. Importing never saves on its own; the post goes live only when you click Save Now.'],
];

const BLOCKS: { block: string; how: string; example: string }[] = [
  {
    block: 'Inline formatting',
    how: 'Works inside paragraphs, list items, callouts, table cells and captions. Headings show bold, italic and code, but not links.',
    example: '**bold**, *italic*, `inline code` and [a link](https://www.nazmulcodes.org/blog)',
  },
  {
    block: 'Heading',
    how: '# to #### at the start of a line (H1 to H4). Use ## for main sections.',
    example: '## Why speed matters\n\n### Measuring it',
  },
  {
    block: 'Paragraph',
    how: 'Plain text. Leave an empty line between paragraphs.',
    example: 'First paragraph.\n\nSecond paragraph.',
  },
  {
    block: 'List',
    how: 'Lines starting with - for bullets, or 1. 2. 3. for an ordered list.',
    example: '- First point\n- Second point\n\n1. Step one\n2. Step two',
  },
  {
    block: 'Image',
    how: 'One image per line. The text in quotes becomes the caption. Use a full URL, or a path like ./images/photo.webp and select that image together with the .md file when importing: it is uploaded to image storage and the path is replaced with its new URL.',
    example: '![Alt text for screen readers](./images/photo.webp "Caption")',
  },
  {
    block: 'Image placeholder',
    how: 'An image with no address, or with the word placeholder, keeps a spot for an image you will add later. The editor shows it as an upload box. The live site leaves it out until an image is added. A local path that was not selected with the .md file also becomes a placeholder.',
    example: '![Alt text for the image to come]()\n\n![Alt text](placeholder "Caption")',
  },
  {
    block: 'Video',
    how: `A video link on its own line: ${SUPPORTED_VIDEO_SOURCES}. The platform is detected from the link. Write it as [title](link "caption") to add a title and caption.`,
    example: 'https://www.youtube.com/watch?v=VIDEO_ID\n\n[Theme editor tour](https://vimeo.com/123456789 "Caption")',
  },
  {
    block: 'Callout',
    how: 'A quote starting with [!TIP] (Pro Tip), [!NOTE] (Note) or [!WARNING] (Warning).',
    example: '> [!TIP]\n> Preload your hero image.',
  },
  {
    block: 'Code',
    how: 'Three backticks, the language, and an optional file name.',
    example: '```liquid title="sections/hero.liquid"\n{{ section.settings.heading }}\n```',
  },
  {
    block: 'Table',
    how: 'A header row, a --- row, then one row per line. Add "Table: …" on the next paragraph for a caption.',
    example: '| Plan | Price |\n| --- | --- |\n| Basic | $39 |\n\nTable: Shopify plans',
  },
];

function downloadTemplate() {
  const url = URL.createObjectURL(new Blob([BLOG_MARKDOWN_TEMPLATE], { type: 'text/markdown;charset=utf-8' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = 'blog-post-template.md';
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

const card: React.CSSProperties = {
  background: 'var(--bg-secondary)',
  border: '1px solid var(--border-subtle)',
  borderRadius: 'var(--radius-lg)',
  padding: '1.5rem',
  marginBottom: '1.5rem',
};

export default function MarkdownGuide() {
  return (
    <div className="admin-md-guide" style={{ maxWidth: 960 }}>
      <div className="admin-page-header">
        <div>
          <h1 className="admin-page-title">Markdown Guide</h1>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.88rem', margin: '0.25rem 0 0 0' }}>
            Write a post in a .md file, import it into the editor, and export any post back to .md.
          </p>
        </div>
        <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
          <Link to="/admin/blogs" className="btn btn-secondary btn-sm">
            <ArrowLeft size={16} />
            <span>Blog Posts</span>
          </Link>
          <button type="button" className="btn btn-primary btn-sm" onClick={downloadTemplate}>
            <Download size={16} />
            <span>Download Template</span>
          </button>
        </div>
      </div>

      <section style={card}>
        <h2>How it works</h2>
        <p>
          Markdown is only used to move posts in and out. Posts are still saved as content blocks in the database, so
          nothing changes for the public blog.
        </p>
        <ul>
          <li>
            <FileUp size={14} aria-hidden="true" /> <strong>Import:</strong> open a new or existing post and click{' '}
            <strong>Import .md</strong>. The file fills the post details and replaces the content blocks. Review it, then
            click <strong>Save Now</strong>.
          </li>
          <li>
            <FileDown size={14} aria-hidden="true" /> <strong>Export:</strong> click <strong>Export .md</strong> in the
            editor (includes unsaved changes), or the download icon in the post list (the saved version).
          </li>
          <li>An exported file can be edited and imported again without losing any blocks.</li>
        </ul>
      </section>

      <section style={card}>
        <h2>Post details (front matter)</h2>
        <p>
          Put the post details at the very top of the file, between two lines of <code>---</code>. Every line is
          optional. Details missing from the file keep their current value in the editor.
        </p>
        <pre>{BLOG_MARKDOWN_TEMPLATE.split('\n---\n')[0]}{'\n---'}</pre>
        <div className="admin-md-guide-table">
          <table>
            <thead>
              <tr>
                <th scope="col">Key</th>
                <th scope="col">What to write</th>
              </tr>
            </thead>
            <tbody>
              {FRONT_MATTER.map(([key, text]) => (
                <tr key={key}>
                  <td>
                    <code>{key}</code>
                  </td>
                  <td>{text}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section style={card}>
        <h2>Content blocks</h2>
        <p>Each part of the file becomes one block in the editor.</p>
        <div className="admin-md-guide-table">
          <table>
            <thead>
              <tr>
                <th scope="col">Block</th>
                <th scope="col">How to write it</th>
                <th scope="col">Example</th>
              </tr>
            </thead>
            <tbody>
              {BLOCKS.map(({ block, how, example }) => (
                <tr key={block}>
                  <td>
                    <strong>{block}</strong>
                  </td>
                  <td>{how}</td>
                  <td>
                    <pre>{example}</pre>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section style={card}>
        <h2>Good to know</h2>
        <ul>
          <li>
            Text is stored exactly as you type it, including the <code>**</code> and <code>`</code> marks. The blog
            turns them into bold, italic, code and links when it shows the post. Put a backslash before a mark to show
            it as a plain character, for example <code>\*</code>.
          </li>
          <li>Links to other websites open in a new tab. Links to nazmulcodes.org open in the same tab.</li>
          <li>
            Images are stored in your own image storage (Cloudflare R2). Uploaded images get a new address under
            media.nazmulcodes.org. Images from other websites can be copied there with{' '}
            <strong>Copy external images to storage</strong> in the editor.
          </li>
          <li>
            Image placeholders and posts without a cover never show an empty box on the live site. Upload the image in
            the editor whenever it is ready.
          </li>
          <li>Videos are never uploaded. The post keeps the link and plays the video from its own platform.</li>
          <li>Nested lists are flattened into one level.</li>
          <li>Horizontal rules (---) and raw HTML have no matching block and are skipped. The import message lists them.</li>
          <li>Files up to 1 MB can be imported.</li>
        </ul>
      </section>
    </div>
  );
}
