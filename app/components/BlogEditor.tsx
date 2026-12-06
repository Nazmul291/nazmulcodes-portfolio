import React, { useState, useCallback, useRef, useEffect, useMemo, useId } from 'react';
import { Form, useNavigation, Link, useNavigate } from '@remix-run/react';
import {
  Plus,
  ChevronUp,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Trash2,
  Type,
  AlignLeft,
  Code,
  AlertCircle,
  Image,
  List,
  ArrowLeft,
  Save,
  Eye,
  Table,
  Upload,
  Download,
  BookOpen,
  X,
  Video as VideoIcon,
  CloudUpload,
  Loader2,
} from 'lucide-react';
import type { ContentBlock, DbBlogPost, TableBlock, VideoBlock } from '~/types/blog';
import type { AdjacentAdminPost } from '~/models/blog.server';
import { BLOG_CATEGORIES, markdownFileName, postToMarkdown } from '~/utils/blogMarkdown';
import { markdownToPost } from '~/utils/blogMarkdownImport';
import { IMAGE_UPLOAD_ACCEPT, isImageUploadType } from '~/utils/imageUpload';
import {
  copyImageUrl,
  fetchMediaSettings,
  isExternalImageUrl,
  uploadImageFile,
  type MediaSettings,
} from '~/utils/imageUploadClient';
import { SUPPORTED_VIDEO_SOURCES, parseVideoUrl } from '~/utils/video';
import { ImageUploadButton } from './ImageUploadButton';
import { VideoEmbed } from './VideoEmbed';

// ─── Constants ────────────────────────────────────────────────────────────────

const CATEGORIES: string[] = [...BLOG_CATEGORIES];
const MAX_IMPORT_BYTES = 1_000_000;

interface ImportNotice {
  kind: 'success' | 'error';
  message: string;
  warnings: string[];
}

const CODE_LANGUAGES = [
  'typescript', 'javascript', 'html', 'css', 'liquid', 'json',
  'bash', 'sql', 'graphql', 'python', 'yaml', 'markdown', 'text',
];

const AVAILABLE_BLOCKS = [
  { type: 'heading' as const, icon: <Type size={14} />, label: 'Heading' },
  { type: 'paragraph' as const, icon: <AlignLeft size={14} />, label: 'Paragraph' },
  { type: 'code' as const, icon: <Code size={14} />, label: 'Code' },
  { type: 'callout' as const, icon: <AlertCircle size={14} />, label: 'Callout' },
  { type: 'image' as const, icon: <Image size={14} />, label: 'Image' },
  { type: 'video' as const, icon: <VideoIcon size={14} />, label: 'Video' },
  { type: 'list' as const, icon: <List size={14} />, label: 'List' },
  { type: 'table' as const, icon: <Table size={14} />, label: 'Table' },
] as const;

// ─── Types ────────────────────────────────────────────────────────────────────

interface BlogEditorProps {
  post?: DbBlogPost;
  errors?: Record<string, string>;
  successMessage?: string | undefined;
  adjacentPosts?: {
    prev: AdjacentAdminPost | null;
    next: AdjacentAdminPost | null;
  };
}

interface FormSnapshot {
  title: string;
  slug: string;
  excerpt: string;
  category: string;
  tags: string;
  coverImage: string;
  readTime: string;
  isPublished: boolean;
  blocksJson: string;
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

function slugify(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 100);
}

function createBlockInstance(type: ContentBlock['type']): ContentBlock {
  switch (type) {
    case 'heading':
      return { type: 'heading', level: 2, text: '' };
    case 'paragraph':
      return { type: 'paragraph', text: '' };
    case 'code':
      return { type: 'code', language: 'typescript', code: '', filename: '' };
    case 'callout':
      return { type: 'callout', variant: 'tip', text: '' };
    case 'image':
      return { type: 'image', url: '', alt: '', caption: '' };
    case 'list':
      return { type: 'list', style: 'bullet', items: [''] };
    case 'table':
      return { type: 'table', headers: ['Column 1', 'Column 2'], rows: [['', '']], caption: '' };
    case 'video':
      return { type: 'video', url: '', title: '', caption: '' };
  }
}

/** An image path relative to the Markdown file (./images/hero.png), not a web address or site path. */
function isLocalImageRef(url: string | undefined): url is string {
  const ref = url?.trim();
  return Boolean(ref) && !/^(?:[a-z][a-z0-9+.-]*:|\/\/|\/|#)/i.test(ref!);
}

/** The selected file a Markdown image path points to, matched by file name. */
function findImageFile(ref: string, files: File[]): File | undefined {
  let path = ref.trim().split(/[?#]/)[0];
  try {
    path = decodeURIComponent(path);
  } catch {
    // Keep the path as written.
  }
  const name = path.split('/').pop()?.toLowerCase();
  return files.find((file) => file.name.toLowerCase() === name);
}

const plural = (count: number, word: string) => `${count} ${word}${count === 1 ? '' : 's'}`;

function describeBlocks(blocks: ContentBlock[]): string {
  const counts = new Map<string, number>();
  for (const block of blocks) counts.set(block.type, (counts.get(block.type) ?? 0) + 1);
  return [...counts].map(([type, count]) => `${count} ${type}${count === 1 ? '' : 's'}`).join(', ');
}

function downloadTextFile(fileName: string, text: string) {
  const url = URL.createObjectURL(new Blob([text], { type: 'text/markdown;charset=utf-8' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

// ─── Video block editor ───────────────────────────────────────────────────────

function VideoBlockEditor({ block, onChange }: { block: VideoBlock; onChange: (block: VideoBlock) => void }) {
  const video = parseVideoUrl(block.url);
  const hasUrl = Boolean(block.url.trim());
  const statusId = useId();
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
      <input
        className="admin-input"
        value={block.url}
        onChange={(e) => onChange({ ...block, url: e.target.value })}
        placeholder="Video link: https://www.youtube.com/watch?v=…"
        aria-describedby={statusId}
        aria-invalid={hasUrl && !video}
      />
      <p id={statusId} className={`admin-field-hint${hasUrl && !video ? ' admin-field-hint--error' : ''}`} role="status">
        {!hasUrl
          ? `Paste a link from ${SUPPORTED_VIDEO_SOURCES}.`
          : video
            ? `${video.label}${video.vertical ? ' (Short, shown upright)' : ''} detected.`
            : `Not a supported video link. Use ${SUPPORTED_VIDEO_SOURCES}.`}
      </p>
      <input
        className="admin-input"
        value={block.title ?? ''}
        onChange={(e) => onChange({ ...block, title: e.target.value })}
        placeholder="Video title (for screen readers, optional)..."
      />
      <input
        className="admin-input"
        value={block.caption ?? ''}
        onChange={(e) => onChange({ ...block, caption: e.target.value })}
        placeholder="Caption (optional)..."
      />
      {video && (
        <div className="admin-video-preview">
          <VideoEmbed url={block.url} title={block.title} />
        </div>
      )}
    </div>
  );
}

// ─── Table block editor ───────────────────────────────────────────────────────

function TableBlockEditor({ block, onChange }: { block: TableBlock; onChange: (block: TableBlock) => void }) {
  const columns = block.headers.length;

  const setHeader = (col: number, value: string) =>
    onChange({ ...block, headers: block.headers.map((h, i) => (i === col ? value : h)) });
  const setCell = (row: number, col: number, value: string) =>
    onChange({
      ...block,
      rows: block.rows.map((r, i) => (i === row ? block.headers.map((_, c) => (c === col ? value : r[c] ?? '')) : r)),
    });
  const addRow = () => onChange({ ...block, rows: [...block.rows, block.headers.map(() => '')] });
  const addColumn = () =>
    onChange({
      ...block,
      headers: [...block.headers, `Column ${columns + 1}`],
      rows: block.rows.map((r) => [...block.headers.map((_, c) => r[c] ?? ''), '']),
    });
  const removeRow = (row: number) => onChange({ ...block, rows: block.rows.filter((_, i) => i !== row) });
  const removeColumn = (col: number) =>
    onChange({
      ...block,
      headers: block.headers.filter((_, i) => i !== col),
      rows: block.rows.map((r) => r.filter((_, i) => i !== col)),
    });

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
      <div className="admin-table-editor-wrap">
        <table className="admin-table-editor">
          <thead>
            <tr>
              {block.headers.map((header, col) => (
                <th key={col}>
                  <div className="admin-table-editor-cell">
                    <input
                      className="admin-input"
                      value={header}
                      onChange={(e) => setHeader(col, e.target.value)}
                      placeholder={`Column ${col + 1}`}
                      aria-label={`Column ${col + 1} heading`}
                    />
                    <button
                      type="button"
                      className="admin-block-action-btn danger"
                      onClick={() => removeColumn(col)}
                      disabled={columns === 1}
                      title="Remove column"
                    >
                      <X size={14} />
                    </button>
                  </div>
                </th>
              ))}
              <th aria-hidden="true" />
            </tr>
          </thead>
          <tbody>
            {block.rows.map((row, rowIdx) => (
              <tr key={rowIdx}>
                {block.headers.map((_, col) => (
                  <td key={col}>
                    <input
                      className="admin-input"
                      value={row[col] ?? ''}
                      onChange={(e) => setCell(rowIdx, col, e.target.value)}
                      aria-label={`Row ${rowIdx + 1}, ${block.headers[col] || `column ${col + 1}`}`}
                    />
                  </td>
                ))}
                <td>
                  <button
                    type="button"
                    className="admin-block-action-btn danger"
                    onClick={() => removeRow(rowIdx)}
                    title="Remove row"
                  >
                    <Trash2 size={14} />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
        <button type="button" className="btn btn-secondary btn-sm" onClick={addRow}>
          <Plus size={14} />
          <span>Add Row</span>
        </button>
        <button type="button" className="btn btn-secondary btn-sm" onClick={addColumn}>
          <Plus size={14} />
          <span>Add Column</span>
        </button>
      </div>
      <input
        className="admin-input"
        value={block.caption || ''}
        onChange={(e) => onChange({ ...block, caption: e.target.value })}
        placeholder="Caption (optional)..."
      />
    </div>
  );
}

function buildSnapshot(
  values: Omit<FormSnapshot, 'blocksJson'> & { blocks: ContentBlock[] }
): FormSnapshot {
  return {
    title: values.title,
    slug: values.slug,
    excerpt: values.excerpt,
    category: values.category,
    tags: values.tags,
    coverImage: values.coverImage,
    readTime: values.readTime,
    isPublished: values.isPublished,
    blocksJson: JSON.stringify(values.blocks),
  };
}

function snapshotsEqual(a: FormSnapshot, b: FormSnapshot): boolean {
  return (
    a.title === b.title &&
    a.slug === b.slug &&
    a.excerpt === b.excerpt &&
    a.category === b.category &&
    a.tags === b.tags &&
    a.coverImage === b.coverImage &&
    a.readTime === b.readTime &&
    a.isPublished === b.isPublished &&
    a.blocksJson === b.blocksJson
  );
}

// ─── In-between Block Insert Divider ──────────────────────────────────────────

interface InsertBlockDividerProps {
  onInsert: (type: ContentBlock['type']) => void;
}

function InsertBlockDivider({ onInsert }: InsertBlockDividerProps) {
  const [isHovered, setIsHovered] = useState(false);
  const [isOpen, setIsOpen] = useState(false);
  const dividerRef = useRef<HTMLDivElement>(null);

  // Close menu when clicking anywhere outside
  useEffect(() => {
    if (!isOpen) return;

    const handleClickOutside = (e: MouseEvent) => {
      if (dividerRef.current && !dividerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
        setIsHovered(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [isOpen]);

  // Keep visible if hovered or menu is actively toggled open
  const isActive = isHovered || isOpen;

  return (
    <div
      ref={dividerRef}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => {
        // Do not auto-hide on mouse leave if menu is already toggled open
        if (!isOpen) {
          setIsHovered(false);
        }
      }}
      style={{
        position: 'relative',
        height: '24px',
        margin: '-6px 0',
        zIndex: isActive ? 35 : 1,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      {/* Visual guide line */}
      <div
        style={{
          position: 'absolute',
          left: 0,
          right: 0,
          height: '2px',
          background: isActive ? 'var(--accent-emerald)' : 'transparent',
          transition: 'background 150ms ease',
        }}
      />

      {/* Floating trigger button */}
      {isActive && (
        <button
          type="button"
          onClick={() => setIsOpen((prev) => !prev)}
          title={isOpen ? 'Close menu' : 'Insert block here'}
          style={{
            position: 'relative',
            width: '24px',
            height: '24px',
            borderRadius: '50%',
            background: 'var(--accent-emerald)',
            color: '#fff',
            border: '2px solid var(--bg-secondary)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            cursor: 'pointer',
            boxShadow: '0 2px 8px rgba(16, 185, 129, 0.4)',
            transition: 'transform 150ms ease',
            transform: isOpen ? 'rotate(45deg)' : 'none',
          }}
        >
          <Plus size={14} />
        </button>
      )}

      {/* Popover type selection menu */}
      {isOpen && (
        <div
          style={{
            position: 'absolute',
            top: '30px',
            background: 'var(--bg-secondary)',
            border: '1px solid var(--border-medium)',
            borderRadius: 'var(--radius-lg)',
            padding: '0.45rem',
            display: 'flex',
            flexWrap: 'wrap',
            gap: '0.35rem',
            zIndex: 50,
            boxShadow: 'var(--shadow-lg)',
            minWidth: '280px',
            maxWidth: '360px',
          }}
        >
          {AVAILABLE_BLOCKS.map(({ type, icon, label }) => (
            <button
              key={type}
              type="button"
              className="admin-nav-link"
              onClick={() => {
                onInsert(type);
                setIsOpen(false);
                setIsHovered(false);
              }}
              style={{ flex: '1 0 45%', padding: '0.4rem 0.6rem', fontSize: '0.78rem' }}
            >
              {icon}
              <span>{label}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

// ─── Component ────────────────────────────────────────────────────────────────

export function BlogEditor({ post, errors, adjacentPosts, successMessage }: BlogEditorProps) {
  const navigation = useNavigation();
  const navigate = useNavigate();
  const isSubmitting = navigation.state === 'submitting';

  // ── Metadata state ────────────────────────────────────────────────────────
  const [title, setTitle] = useState(post?.title ?? '');
  const [slug, setSlug] = useState(post?.slug ?? '');
  const [slugManuallyEdited, setSlugManuallyEdited] = useState(!!post);
  const [excerpt, setExcerpt] = useState(post?.excerpt ?? '');
  const [category, setCategory] = useState(post?.category ?? CATEGORIES[0]);
  const [tags, setTags] = useState(post?.tags.join(', ') ?? '');
  const [coverImage, setCoverImage] = useState(post?.coverImage ?? '');
  const [readTime, setReadTime] = useState(post?.readTime ?? '5 min read');
  const [isPublished, setIsPublished] = useState(post?.isPublished ?? false);

  // ── Block state ───────────────────────────────────────────────────────────
  const [blocks, setBlocks] = useState<ContentBlock[]>(post?.contentBlocks ?? []);
  const [showAddMenu, setShowAddMenu] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [importNotice, setImportNotice] = useState<ImportNotice | null>(null);
  const [importing, setImporting] = useState(false);
  const [copyingImages, setCopyingImages] = useState(false);

  // ── Image storage (Cloudflare R2) ────────────────────────────────────────
  const [media, setMedia] = useState<MediaSettings>({ configured: false, publicUrl: null });
  useEffect(() => {
    let active = true;
    void fetchMediaSettings().then((settings) => active && setMedia(settings));
    return () => {
      active = false;
    };
  }, []);

  // ── Dirty-state tracking ─────────────────────────────────────────────────
  const initialSnapshot = useRef<FormSnapshot>(
    buildSnapshot({
      title: post?.title ?? '',
      slug: post?.slug ?? '',
      excerpt: post?.excerpt ?? '',
      category: post?.category ?? CATEGORIES[0],
      tags: post?.tags.join(', ') ?? '',
      coverImage: post?.coverImage ?? '',
      readTime: post?.readTime ?? '5 min read',
      isPublished: post?.isPublished ?? false,
      blocks: post?.contentBlocks ?? [],
    })
  );

  const currentSnapshot = useMemo<FormSnapshot>(
    () => buildSnapshot({ title, slug, excerpt, category, tags, coverImage, readTime, isPublished, blocks }),
    [title, slug, excerpt, category, tags, coverImage, readTime, isPublished, blocks]
  );

  const isDirty = !snapshotsEqual(initialSnapshot.current, currentSnapshot);

  const wasSubmitting = useRef(false);
  useEffect(() => {
    if (isSubmitting) {
      wasSubmitting.current = true;
    } else if (wasSubmitting.current) {
      wasSubmitting.current = false;
      initialSnapshot.current = currentSnapshot;
    }
  }, [isSubmitting, currentSnapshot]);

  // ── Auto-generate slug from title ─────────────────────────────────────────
  const handleTitleChange = (value: string) => {
    setTitle(value);
    if (!slugManuallyEdited) {
      setSlug(slugify(value));
    }
  };

  // ── Block manipulation ────────────────────────────────────────────────────
  const addBlock = useCallback((type: ContentBlock['type']) => {
    setBlocks((prev) => [...prev, createBlockInstance(type)]);
    setShowAddMenu(false);
  }, []);

  const insertBlockAtIndex = useCallback((index: number, type: ContentBlock['type']) => {
    setBlocks((prev) => {
      const next = [...prev];
      next.splice(index + 1, 0, createBlockInstance(type));
      return next;
    });
  }, []);

  const updateBlock = useCallback((index: number, updated: ContentBlock) => {
    setBlocks((prev) => prev.map((b, i) => (i === index ? updated : b)));
  }, []);

  const removeBlock = useCallback((index: number) => {
    setBlocks((prev) => prev.filter((_, i) => i !== index));
  }, []);

  const moveBlock = useCallback((index: number, direction: -1 | 1) => {
    setBlocks((prev) => {
      const next = [...prev];
      const target = index + direction;
      if (target < 0 || target >= next.length) return prev;
      [next[index], next[target]] = [next[target], next[index]];
      return next;
    });
  }, []);

  // ── Markdown import / export ──────────────────────────────────────────────
  // Markdown is only a file format here: the post is still saved as content blocks.
  // Selected files: one .md file, plus any images it uses by a relative path (![](./images/hero.png)).
  // Those images are uploaded to image storage and their paths replaced with the uploaded URLs.
  const handleImportFiles = async (files: File[]) => {
    const markdownFiles = files.filter((f) => /\.(md|markdown)$/i.test(f.name) || f.type === 'text/markdown');
    const imageFiles = files.filter((f) => !markdownFiles.includes(f) && isImageUploadType(f.type));
    const otherFiles = files.filter((f) => !markdownFiles.includes(f) && !imageFiles.includes(f));

    if (markdownFiles.length !== 1) {
      setImportNotice({
        kind: 'error',
        message: markdownFiles.length
          ? 'Select only one .md file at a time (together with its images, if any).'
          : 'Select a .md file. To upload its images, select them together with it.',
        warnings: [],
      });
      return;
    }
    const [file] = markdownFiles;

    if (file.size > MAX_IMPORT_BYTES) {
      setImportNotice({ kind: 'error', message: `${file.name} is larger than 1 MB. Split it into smaller posts.`, warnings: [] });
      return;
    }

    let result: ReturnType<typeof markdownToPost>;
    try {
      result = markdownToPost(await file.text());
    } catch (error) {
      console.error('[markdown import]', error);
      setImportNotice({ kind: 'error', message: `Could not read ${file.name}. Check that it is a Markdown text file.`, warnings: [] });
      return;
    }

    const { meta, warnings } = result;
    let imported = result.blocks;
    if (!imported.length && !meta.title) {
      setImportNotice({ kind: 'error', message: `${file.name} has no content to import.`, warnings });
      return;
    }

    if (
      (blocks.length || title) &&
      !window.confirm(
        `Replace this post's content with ${file.name}?\n\n` +
          `The ${blocks.length} current block${blocks.length === 1 ? '' : 's'} will be replaced, and any post details in the file (title, slug, excerpt…) will overwrite the current ones.\n` +
          'Nothing is saved until you click Save Now.'
      )
    ) {
      return;
    }

    const notes = [...warnings];
    if (otherFiles.length) {
      notes.push(`Skipped ${otherFiles.map((f) => f.name).join(', ')}: not a Markdown file or a JPEG, PNG, WebP, AVIF or GIF image.`);
    }

    // Images the file refers to by a relative path.
    let cover = meta.coverImage;
    const localRefs = [
      ...new Set([
        ...(isLocalImageRef(cover) ? [cover.trim()] : []),
        ...imported.flatMap((b) => (b.type === 'image' && isLocalImageRef(b.url) ? [b.url.trim()] : [])),
      ]),
    ];
    // Each local path becomes its uploaded URL, or '' (a placeholder to upload into later).
    const uploaded = new Map<string, string>();
    const usedFiles = new Set<File>();

    if (localRefs.length) {
      if (!media.configured) {
        localRefs.forEach((ref) => uploaded.set(ref, ''));
        notes.push(`Image storage is not set up, so ${plural(localRefs.length, 'local image')} became ${localRefs.length === 1 ? 'a placeholder' : 'placeholders'}: ${localRefs.join(', ')}.`);
      } else {
        setImporting(true);
        try {
          for (const [i, ref] of localRefs.entries()) {
            const match = findImageFile(ref, imageFiles);
            if (!match) {
              uploaded.set(ref, '');
              notes.push(`${ref} was not among the selected files, so it became a placeholder. Upload the image in its block, or import again with the file selected.`);
              continue;
            }
            usedFiles.add(match);
            setImportNotice({ kind: 'success', message: `Uploading image ${i + 1} of ${localRefs.length} (${match.name})…`, warnings: [] });
            try {
              uploaded.set(ref, await uploadImageFile(match));
            } catch (error) {
              uploaded.set(ref, '');
              notes.push(`${match.name} was not uploaded, so it became a placeholder: ${error instanceof Error ? error.message : 'upload failed'}`);
            }
          }
        } finally {
          setImporting(false);
        }
      }
      imported = imported.map((b) => (b.type === 'image' && uploaded.has(b.url.trim()) ? { ...b, url: uploaded.get(b.url.trim())! } : b));
      if (cover && uploaded.has(cover.trim())) cover = uploaded.get(cover.trim());
    }
    const uploadedCount = [...uploaded.values()].filter(Boolean).length;
    const placeholders = imported.filter((b) => b.type === 'image' && !b.url.trim()).length;
    if (placeholders) {
      notes.push(`${plural(placeholders, 'image placeholder')} waiting for an image. Placeholders are hidden on the live site until you upload an image into them.`);
    }
    const unused = imageFiles.filter((f) => !usedFiles.has(f));
    if (unused.length && media.configured) {
      notes.push(`Not used in the file, so not uploaded: ${unused.map((f) => f.name).join(', ')}.`);
    }

    if (meta.title !== undefined) handleTitleChange(meta.title);
    if (meta.slug) {
      setSlug(meta.slug);
      setSlugManuallyEdited(true);
      if (post && meta.slug !== post.slug) {
        notes.push(`The file's slug "${meta.slug}" is different from the saved slug "${post.slug}". Saving will change the post's URL.`);
      }
    }
    if (meta.excerpt !== undefined) setExcerpt(meta.excerpt);
    if (meta.category) setCategory(meta.category);
    if (meta.tags) setTags(meta.tags.join(', '));
    if (meta.readTime) setReadTime(meta.readTime);
    if (cover !== undefined) setCoverImage(cover);
    if (meta.published !== undefined) {
      setIsPublished(meta.published);
      if (meta.published) notes.push('The file marks this post as published. It goes live when you save.');
    }
    setBlocks(imported);

    const external = [cover ?? '', ...imported.map((b) => (b.type === 'image' ? b.url : ''))].filter((url) =>
      isExternalImageUrl(url, media.publicUrl)
    );
    if (external.length && media.configured) {
      const count = new Set(external).size;
      notes.push(`${plural(count, 'image')} still ${count === 1 ? 'loads' : 'load'} from other websites. Use "Copy external images to storage" under Content Blocks to keep your own copies.`);
    }

    setImportNotice({
      kind: 'success',
      message:
        `Imported ${plural(imported.length, 'block')} from ${file.name}${imported.length ? ` (${describeBlocks(imported)})` : ''}` +
        `${uploadedCount ? ` and uploaded ${plural(uploadedCount, 'image')}` : ''}. Review the post, then click Save Now.`,
      warnings: notes,
    });
  };

  const placeholderCount = blocks.filter((b) => b.type === 'image' && !b.url.trim()).length;

  // Images that load from other websites; they can be copied into our own image storage.
  const externalImages = useMemo(
    () => [
      ...new Set(
        [coverImage, ...blocks.map((b) => (b.type === 'image' ? b.url : ''))]
          .map((url) => url.trim())
          .filter((url) => isExternalImageUrl(url, media.publicUrl))
      ),
    ],
    [blocks, coverImage, media.publicUrl]
  );

  const handleCopyExternalImages = async () => {
    if (!externalImages.length) return;
    setCopyingImages(true);
    const copied = new Map<string, string>();
    const failed: string[] = [];
    for (const [i, url] of externalImages.entries()) {
      setImportNotice({ kind: 'success', message: `Copying image ${i + 1} of ${externalImages.length} to image storage…`, warnings: [] });
      try {
        copied.set(url, await copyImageUrl(url));
      } catch (error) {
        failed.push(`${url}: ${error instanceof Error ? error.message : 'copy failed'}`);
      }
    }
    setBlocks((prev) => prev.map((b) => (b.type === 'image' && copied.has(b.url.trim()) ? { ...b, url: copied.get(b.url.trim())! } : b)));
    setCoverImage((prev) => copied.get(prev.trim()) ?? prev);
    setCopyingImages(false);
    setImportNotice({
      kind: copied.size ? 'success' : 'error',
      message: copied.size
        ? `Copied ${copied.size} of ${plural(externalImages.length, 'image')} to image storage and updated the links. Click Save Now to keep them.`
        : 'No images were copied.',
      warnings: failed,
    });
  };

  const handleExport = () => {
    const markdown = postToMarkdown(
      {
        title,
        slug,
        excerpt,
        category,
        tags: tags.split(',').map((t) => t.trim()).filter(Boolean),
        readTime,
        coverImage,
        published: isPublished,
      },
      blocks
    );
    downloadTextFile(markdownFileName(slug), markdown);
  };

  // ── Preview handler ───────────────────────────────────────────────────────
  const handlePreview = () => {
    if (post?.slug && typeof window !== 'undefined') {
      window.open(`/blog/${post.slug}`, '_blank', 'noopener,noreferrer');
    }
  };

  // ── Adjacent-post navigation ──────────────────────────────────────────────
  const handleAdjacentNav = useCallback(
    (targetId: string) => {
      if (
        isDirty &&
        typeof window !== 'undefined' &&
        !window.confirm(
          'You have unsaved changes.\nAre you sure you want to navigate away? Your changes will be lost.'
        )
      ) {
        return;
      }
      navigate(`/admin/blogs/${targetId}/edit`);
    },
    [isDirty, navigate]
  );

  // ── Derived values ────────────────────────────────────────────────────────
  const canPreview = Boolean(post?.slug);
  const previewTitle = !canPreview
    ? 'Save the post first to enable preview'
    : isDirty
      ? 'You have unsaved changes — save first to preview the latest version'
      : `Open /blog/${post!.slug} in a new tab`;

  const prevPost = adjacentPosts?.prev ?? null;
  const nextPost = adjacentPosts?.next ?? null;
  const hasPrev = Boolean(prevPost);
  const hasNext = Boolean(nextPost);

  const adjButtonTitle = (adj: AdjacentAdminPost | null, dir: 'Previous' | 'Next'): string => {
    if (!adj) return `No ${dir.toLowerCase()} post`;
    const status = adj.isPublished ? 'Published' : 'Draft';
    return `${dir}: ${adj.title} (${status})${isDirty ? ' — save changes first' : ''}`;
  };

  return (
    <Form method="post">
      <input type="hidden" name="contentBlocks" value={JSON.stringify(blocks)} />
      <input type="hidden" name="tags" value={tags} />
      <input type="hidden" name="isPublished" value={isPublished ? '1' : '0'} />

      {/* ─── Sticky Action Bar ─────────────────────────────────────────── */}
      <div className="editor-action-bar" role="toolbar" aria-label="Article editor actions">
        <div className="editor-action-bar-left">
          <Link
            to="/admin/blogs"
            className="admin-block-action-btn"
            title="Back to all posts"
            style={{
              width: 'auto',
              padding: '0.3rem 0.65rem',
              gap: '0.35rem',
              display: 'inline-flex',
              alignItems: 'center',
              fontSize: '0.82rem',
              textDecoration: 'none',
            }}
          >
            <ArrowLeft size={14} />
            <span style={{ whiteSpace: 'nowrap' }}>Back to Posts</span>
          </Link>

          {adjacentPosts !== undefined && (
            <>
              <span
                aria-hidden="true"
                style={{
                  width: '1px',
                  height: '20px',
                  background: 'var(--border-medium)',
                  flexShrink: 0,
                }}
              />

              <button
                type="button"
                onClick={() => prevPost && handleAdjacentNav(prevPost.id)}
                disabled={!hasPrev}
                aria-disabled={!hasPrev}
                title={adjButtonTitle(prevPost, 'Previous')}
                className="admin-block-action-btn"
                style={{
                  width: 'auto',
                  padding: '0.3rem 0.6rem',
                  gap: '0.25rem',
                  display: 'inline-flex',
                  alignItems: 'center',
                  fontSize: '0.8rem',
                  opacity: hasPrev ? 1 : 0.35,
                  cursor: hasPrev ? 'pointer' : 'not-allowed',
                  pointerEvents: hasPrev ? 'auto' : 'none',
                }}
              >
                <ChevronLeft size={13} />
                <span style={{ whiteSpace: 'nowrap' }}>Prev</span>
              </button>

              <button
                type="button"
                onClick={() => nextPost && handleAdjacentNav(nextPost.id)}
                disabled={!hasNext}
                aria-disabled={!hasNext}
                title={adjButtonTitle(nextPost, 'Next')}
                className="admin-block-action-btn"
                style={{
                  width: 'auto',
                  padding: '0.3rem 0.6rem',
                  gap: '0.25rem',
                  display: 'inline-flex',
                  alignItems: 'center',
                  fontSize: '0.8rem',
                  opacity: hasNext ? 1 : 0.35,
                  cursor: hasNext ? 'pointer' : 'not-allowed',
                  pointerEvents: hasNext ? 'auto' : 'none',
                }}
              >
                <span style={{ whiteSpace: 'nowrap' }}>Next</span>
                <ChevronRight size={13} />
              </button>

              <span
                aria-hidden="true"
                style={{
                  width: '1px',
                  height: '20px',
                  background: 'var(--border-medium)',
                  flexShrink: 0,
                }}
              />
            </>
          )}

          <span
            className={`admin-badge ${isPublished ? 'admin-badge-published' : 'admin-badge-draft'}`}
            title={isPublished ? 'Publicly visible' : 'Draft — not visible to the public'}
          >
            <span
              style={{
                display: 'inline-block',
                width: '6px',
                height: '6px',
                borderRadius: '50%',
                background: isPublished ? 'var(--accent-emerald)' : 'var(--accent-amber)',
                flexShrink: 0,
              }}
            />
            {isPublished ? 'Published' : 'Draft'}
          </span>

          {isDirty && !isSubmitting && (
            <span
              aria-live="polite"
              style={{
                fontSize: '0.75rem',
                color: 'var(--accent-amber)',
                fontWeight: 500,
                whiteSpace: 'nowrap',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.3rem',
              }}
            >
              <span
                style={{
                  width: '5px',
                  height: '5px',
                  borderRadius: '50%',
                  background: 'currentColor',
                  flexShrink: 0,
                }}
              />
              Unsaved changes
            </span>
          )}
        </div>

        <div className="editor-action-bar-right">
          <input
            ref={fileInputRef}
            type="file"
            accept={`.md,.markdown,text/markdown,text/plain,${IMAGE_UPLOAD_ACCEPT}`}
            multiple
            hidden
            onChange={(e) => {
              const files = Array.from(e.target.files ?? []);
              e.target.value = '';
              if (files.length) void handleImportFiles(files);
            }}
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            disabled={importing}
            aria-busy={importing}
            title="Fill this post from a Markdown (.md) file. Select its images together with it to upload them."
            className="btn btn-secondary btn-sm"
            style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}
          >
            {importing ? <Loader2 size={14} className="admin-spin" aria-hidden="true" /> : <Upload size={14} />}
            <span>{importing ? 'Importing…' : 'Import .md'}</span>
          </button>
          <button
            type="button"
            onClick={handleExport}
            title="Download this post as a Markdown (.md) file, including unsaved changes"
            className="btn btn-secondary btn-sm"
            style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}
          >
            <Download size={14} />
            <span>Export .md</span>
          </button>
          <Link
            to="/admin/blogs/markdown-guide"
            target="_blank"
            rel="noopener"
            className="admin-block-action-btn"
            title="Markdown guide and template (opens in a new tab)"
            aria-label="Markdown guide and template"
          >
            <BookOpen size={15} />
          </Link>
          <button
            type="button"
            onClick={handlePreview}
            disabled={!canPreview}
            aria-disabled={!canPreview}
            title={previewTitle}
            className="btn btn-secondary btn-sm"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.4rem',
              opacity: canPreview ? 1 : 0.38,
              cursor: canPreview ? 'pointer' : 'not-allowed',
              pointerEvents: canPreview ? 'auto' : 'none',
              position: 'relative',
            }}
          >
            <Eye size={14} />
            <span>Preview</span>
            {canPreview && isDirty && (
              <span className="editor-preview-warning-dot" aria-hidden="true" />
            )}
          </button>

          <button
            type="submit"
            disabled={!isDirty || isSubmitting}
            aria-disabled={!isDirty || isSubmitting}
            className="btn btn-primary btn-sm"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.4rem',
              opacity: !isDirty && !isSubmitting ? 0.42 : 1,
              cursor: !isDirty && !isSubmitting ? 'not-allowed' : 'pointer',
              pointerEvents: !isDirty && !isSubmitting ? 'none' : 'auto',
              minWidth: '108px',
              justifyContent: 'center',
              transition: 'opacity 150ms ease',
            }}
          >
            {isSubmitting ? (
              <>
                <span className="editor-save-spinner" aria-hidden="true" />
                <span>Saving…</span>
              </>
            ) : (
              <>
                <Save size={14} />
                <span>Save Now</span>
              </>
            )}
          </button>
        </div>
      </div>

      {importNotice && (
        <div
          className={`admin-alert ${importNotice.kind === 'success' ? 'admin-alert-success' : 'admin-alert-error'}`}
          role={importNotice.kind === 'success' ? 'status' : 'alert'}
          style={{ marginBottom: '1.5rem', display: 'flex', gap: '0.75rem', alignItems: 'flex-start' }}
        >
          <div style={{ flex: 1 }}>
            <div>{importNotice.message}</div>
            {importNotice.warnings.length > 0 && (
              <ul style={{ margin: '0.5rem 0 0', paddingLeft: '1.1rem', fontSize: '0.85rem' }}>
                {importNotice.warnings.map((warning) => (
                  <li key={warning}>{warning}</li>
                ))}
              </ul>
            )}
          </div>
          <button
            type="button"
            className="admin-block-action-btn"
            onClick={() => setImportNotice(null)}
            title="Dismiss"
            aria-label="Dismiss import message"
          >
            <X size={14} />
          </button>
        </div>
      )}

      {/* ─── Metadata Section ──────────────────────────────────────────── */}
      <div
        style={{
          background: 'var(--bg-secondary)',
          padding: '1.5rem',
          borderRadius: 'var(--radius-lg)',
          border: '1px solid var(--border-subtle)',
          marginBottom: '2rem',
        }}
      >
        <h2 style={{ fontSize: '1.1rem', fontWeight: 600, marginTop: 0, marginBottom: '1.25rem' }}>
          Article Metadata
        </h2>

        <div className="admin-field">
          <label className="admin-label" htmlFor="title">Title</label>
          <input
            id="title"
            name="title"
            className="admin-input"
            value={title}
            onChange={(e) => handleTitleChange(e.target.value)}
            required
            placeholder="Your article title..."
          />
          {errors?.title && <span style={{ color: 'var(--accent-rose)', fontSize: '0.82rem' }}>{errors.title}</span>}
        </div>

        <div className="admin-field">
          <label className="admin-label" htmlFor="slug">
            Slug
            <span style={{ fontWeight: 400, textTransform: 'none', marginLeft: '0.5rem', color: 'var(--text-muted)' }}>
              (URL path)
            </span>
          </label>
          <input
            id="slug"
            name="slug"
            className="admin-input"
            value={slug}
            onChange={(e) => {
              setSlug(e.target.value);
              setSlugManuallyEdited(true);
            }}
            required
            placeholder="your-article-slug"
          />
          {errors?.slug && <span style={{ color: 'var(--accent-rose)', fontSize: '0.82rem' }}>{errors.slug}</span>}
        </div>

        <div className="admin-field">
          <label className="admin-label" htmlFor="excerpt">Excerpt</label>
          <textarea
            id="excerpt"
            name="excerpt"
            className="admin-textarea"
            value={excerpt}
            onChange={(e) => setExcerpt(e.target.value)}
            required
            rows={3}
            placeholder="Brief article summary for search engines and blog cards..."
          />
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
          <div className="admin-field">
            <label className="admin-label" htmlFor="category">Category</label>
            <select
              id="category"
              name="category"
              className="admin-select"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
            >
              {CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>{cat}</option>
              ))}
            </select>
          </div>

          <div className="admin-field">
            <label className="admin-label" htmlFor="readTime">Read Time</label>
            <input
              id="readTime"
              name="readTime"
              className="admin-input"
              value={readTime}
              onChange={(e) => setReadTime(e.target.value)}
              placeholder="7 min read"
            />
          </div>
        </div>

        <div className="admin-field">
          <label className="admin-label" htmlFor="tagsDisplay">
            Tags
            <span style={{ fontWeight: 400, textTransform: 'none', marginLeft: '0.5rem', color: 'var(--text-muted)' }}>
              (comma-separated)
            </span>
          </label>
          <input
            id="tagsDisplay"
            className="admin-input"
            value={tags}
            onChange={(e) => setTags(e.target.value)}
            placeholder="React, TypeScript, Performance..."
          />
        </div>

        <div className="admin-field">
          <label className="admin-label" htmlFor="coverImage">Cover Image URL (optional)</label>
          <div className="admin-url-row">
            <input
              id="coverImage"
              name="coverImage"
              className="admin-input"
              value={coverImage}
              onChange={(e) => setCoverImage(e.target.value)}
              placeholder="https://media.nazmulcodes.org/blog/… or upload an image"
            />
            <ImageUploadButton enabled={media.configured} onUploaded={setCoverImage} />
          </div>
          <p className="admin-field-hint">Shown on blog cards, at the top of the post and in social previews. Best at 1200 × 630.</p>
          {coverImage.trim() && (
            <img className="admin-cover-preview" src={coverImage.trim()} alt="Cover preview" width={1200} height={630} />
          )}
        </div>

        <div className="admin-toggle-row">
          <div>
            <div style={{ fontWeight: 600, fontSize: '0.92rem', color: 'var(--text-primary)' }}>
              Publish Immediately
            </div>
            <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>
              {isPublished
                ? 'This article will be visible on the public blog.'
                : 'Saved as draft — not visible to the public.'}
            </div>
          </div>
          <label className="admin-toggle">
            <input
              type="checkbox"
              checked={isPublished}
              onChange={(e) => setIsPublished(e.target.checked)}
            />
            <span className="admin-toggle-slider" />
          </label>
        </div>
      </div>

      {/* ─── Block Builder Section ─────────────────────────────────────── */}
      <div
        style={{
          background: 'var(--bg-secondary)',
          padding: '1.5rem',
          borderRadius: 'var(--radius-lg)',
          border: '1px solid var(--border-subtle)',
          marginBottom: '2rem',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1.25rem' }}>
          <h2 style={{ fontSize: '1.1rem', fontWeight: 600, margin: 0 }}>
            Content Blocks ({blocks.length})
          </h2>
          {media.configured && externalImages.length > 0 && (
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => void handleCopyExternalImages()}
              disabled={copyingImages}
              aria-busy={copyingImages}
              title={`These images load from other websites:\n${externalImages.join('\n')}\n\nCopy them into your image storage so the post keeps working if those sites change.`}
              style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}
            >
              {copyingImages ? <Loader2 size={14} className="admin-spin" aria-hidden="true" /> : <CloudUpload size={14} />}
              <span>
                {copyingImages ? 'Copying…' : `Copy ${plural(externalImages.length, 'external image')} to storage`}
              </span>
            </button>
          )}
        </div>
        <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', margin: '-0.5rem 0 1.25rem' }}>
          Text supports <code>**bold**</code>, <code>*italic*</code>, <code>`code`</code> and{' '}
          <code>[link text](https://…)</code>. Plain https:// addresses become links too.
        </p>
        {placeholderCount > 0 && (
          <p className="admin-field-hint" role="status" style={{ margin: '-0.75rem 0 1.25rem' }}>
            {plural(placeholderCount, 'image placeholder')} {placeholderCount === 1 ? 'is' : 'are'} hidden on the live site until an image is added.
          </p>
        )}

        {/* Blocks list */}
        {blocks.map((block, index) => (
          <React.Fragment key={index}>
            <div className="admin-block-card">
              <div className="admin-block-header">
                <span className="admin-block-type-badge">{block.type}</span>
                {block.type === 'image' && !block.url.trim() && (
                  <span className="admin-block-placeholder-badge" title="Hidden on the live site until an image is added">
                    Placeholder
                  </span>
                )}
                <div className="admin-block-actions">
                  <button type="button" className="admin-block-action-btn" onClick={() => moveBlock(index, -1)} disabled={index === 0} title="Move up">
                    <ChevronUp size={16} />
                  </button>
                  <button type="button" className="admin-block-action-btn" onClick={() => moveBlock(index, 1)} disabled={index === blocks.length - 1} title="Move down">
                    <ChevronDown size={16} />
                  </button>
                  <button type="button" className="admin-block-action-btn danger" onClick={() => removeBlock(index)} title="Delete block">
                    <Trash2 size={16} />
                  </button>
                </div>
              </div>

              {/* Type-specific editors */}
              {block.type === 'heading' && (
                <div style={{ display: 'flex', gap: '0.75rem' }}>
                  <select
                    className="admin-select"
                    value={block.level}
                    onChange={(e) => updateBlock(index, { ...block, level: Number(e.target.value) as 1 | 2 | 3 | 4 })}
                    style={{ width: '100px', flexShrink: 0 }}
                  >
                    <option value={1}>H1</option>
                    <option value={2}>H2</option>
                    <option value={3}>H3</option>
                    <option value={4}>H4</option>
                  </select>
                  <input
                    className="admin-input"
                    value={block.text}
                    onChange={(e) => updateBlock(index, { ...block, text: e.target.value })}
                    placeholder="Heading text..."
                  />
                </div>
              )}

              {block.type === 'paragraph' && (
                <textarea
                  className="admin-textarea"
                  value={block.text}
                  onChange={(e) => updateBlock(index, { ...block, text: e.target.value })}
                  placeholder="Write your paragraph..."
                  rows={4}
                />
              )}

              {block.type === 'code' && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                  <div style={{ display: 'flex', gap: '0.75rem' }}>
                    <select
                      className="admin-select"
                      value={block.language}
                      onChange={(e) => updateBlock(index, { ...block, language: e.target.value })}
                      style={{ width: '150px' }}
                    >
                      {!CODE_LANGUAGES.includes(block.language) && (
                        <option value={block.language}>{block.language}</option>
                      )}
                      {CODE_LANGUAGES.map((lang) => (
                        <option key={lang} value={lang}>{lang}</option>
                      ))}
                    </select>
                    <input
                      className="admin-input"
                      value={block.filename || ''}
                      onChange={(e) => updateBlock(index, { ...block, filename: e.target.value })}
                      placeholder="filename.ts (optional)"
                    />
                  </div>
                  <textarea
                    className="admin-textarea admin-textarea-code"
                    value={block.code}
                    onChange={(e) => updateBlock(index, { ...block, code: e.target.value })}
                    placeholder="Paste your code..."
                    rows={6}
                  />
                </div>
              )}

              {block.type === 'callout' && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                  <select
                    className="admin-select"
                    value={block.variant}
                    onChange={(e) => updateBlock(index, { ...block, variant: e.target.value as 'info' | 'warning' | 'tip' })}
                    style={{ width: '150px' }}
                  >
                    <option value="info">ℹ️ Info</option>
                    <option value="warning">⚠️ Warning</option>
                    <option value="tip">💡 Pro Tip</option>
                  </select>
                  <textarea
                    className="admin-textarea"
                    value={block.text}
                    onChange={(e) => updateBlock(index, { ...block, text: e.target.value })}
                    placeholder="Callout message..."
                    rows={3}
                  />
                </div>
              )}

              {block.type === 'image' && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                  <div className="admin-url-row">
                    <input
                      className="admin-input"
                      value={block.url}
                      onChange={(e) => updateBlock(index, { ...block, url: e.target.value })}
                      placeholder="Image URL, or upload an image..."
                      aria-label="Image URL"
                    />
                    {block.url.trim() && (
                      <ImageUploadButton
                        enabled={media.configured}
                        label="Replace"
                        onUploaded={(url) => setBlocks((prev) => prev.map((b, i) => (i === index && b.type === 'image' ? { ...b, url } : b)))}
                      />
                    )}
                  </div>
                  {!block.url.trim() && (
                    <div className="admin-image-placeholder">
                      <Image size={28} aria-hidden="true" />
                      <p>
                        <strong>Image placeholder</strong>
                        <span>Hidden on the live site until an image is added. Upload one, or paste an image URL above.</span>
                      </p>
                      <ImageUploadButton
                        enabled={media.configured}
                        label="Upload image"
                        onUploaded={(url) => setBlocks((prev) => prev.map((b, i) => (i === index && b.type === 'image' ? { ...b, url } : b)))}
                      />
                    </div>
                  )}
                  <input
                    className="admin-input"
                    value={block.alt}
                    onChange={(e) => updateBlock(index, { ...block, alt: e.target.value })}
                    placeholder="Alt text (for accessibility)..."
                  />
                  <input
                    className="admin-input"
                    value={block.caption || ''}
                    onChange={(e) => updateBlock(index, { ...block, caption: e.target.value })}
                    placeholder="Caption (optional)..."
                  />
                  {block.url && (
                    <img
                      src={block.url}
                      alt={block.alt || 'Preview'}
                      style={{
                        maxHeight: '200px',
                        objectFit: 'contain',
                        borderRadius: 'var(--radius-md)',
                        background: 'var(--bg-tertiary)',
                      }}
                    />
                  )}
                </div>
              )}

              {block.type === 'list' && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                  <select
                    className="admin-select"
                    value={block.style}
                    onChange={(e) => updateBlock(index, { ...block, style: e.target.value as 'bullet' | 'ordered' })}
                    style={{ width: '150px' }}
                  >
                    <option value="bullet">• Bullet</option>
                    <option value="ordered">1. Ordered</option>
                  </select>
                  {block.items.map((item, itemIdx) => (
                    <div key={itemIdx} style={{ display: 'flex', gap: '0.5rem' }}>
                      <input
                        className="admin-input"
                        value={item}
                        onChange={(e) => {
                          const newItems = [...block.items];
                          newItems[itemIdx] = e.target.value;
                          updateBlock(index, { ...block, items: newItems });
                        }}
                        placeholder={`Item ${itemIdx + 1}...`}
                      />
                      <button
                        type="button"
                        className="admin-block-action-btn danger"
                        onClick={() => {
                          const newItems = block.items.filter((_, i) => i !== itemIdx);
                          updateBlock(index, { ...block, items: newItems.length ? newItems : [''] });
                        }}
                        title="Remove item"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  ))}
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() => updateBlock(index, { ...block, items: [...block.items, ''] })}
                    style={{ alignSelf: 'flex-start' }}
                  >
                    <Plus size={14} />
                    <span>Add Item</span>
                  </button>
                </div>
              )}
              {block.type === 'table' && (
                <TableBlockEditor block={block} onChange={(updated) => updateBlock(index, updated)} />
              )}

              {block.type === 'video' && (
                <VideoBlockEditor block={block} onChange={(updated) => updateBlock(index, updated)} />
              )}
            </div>

            {/* In-between block insertion divider */}
            <InsertBlockDivider
              onInsert={(type) => insertBlockAtIndex(index, type)}
            />
          </React.Fragment>
        ))}

        {/* Add Block Button (At the bottom) */}
        <div style={{ position: 'relative', marginTop: '1rem' }}>
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => setShowAddMenu(!showAddMenu)}
            style={{
              width: '100%',
              padding: '0.85rem',
              justifyContent: 'center',
              border: '2px dashed var(--border-medium)',
              background: 'transparent',
            }}
          >
            <Plus size={18} />
            <span>Add Content Block</span>
          </button>

          {showAddMenu && (
            <div
              style={{
                position: 'absolute',
                bottom: '100%',
                left: '50%',
                transform: 'translateX(-50%)',
                marginBottom: '0.5rem',
                background: 'var(--bg-secondary)',
                border: '1px solid var(--border-medium)',
                borderRadius: 'var(--radius-lg)',
                padding: '0.5rem',
                display: 'flex',
                flexWrap: 'wrap',
                gap: '0.35rem',
                zIndex: 50,
                boxShadow: 'var(--shadow-lg)',
                minWidth: '320px',
              }}
            >
              {AVAILABLE_BLOCKS.map(({ type, icon, label }) => (
                <button
                  key={type}
                  type="button"
                  className="admin-nav-link"
                  onClick={() => addBlock(type)}
                  style={{ flex: '1 0 45%' }}
                >
                  {icon}
                  <span>{label}</span>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* ─── Footer hint ─────────────────────────────────────────────────── */}
      <p style={{ textAlign: 'center', fontSize: '0.8rem', color: 'var(--text-muted)', paddingBottom: '1.5rem' }}>
        Use the <strong>Save Now</strong> button in the sticky bar above to persist your changes.
      </p>
    </Form>
  );
}