import type { LoaderFunctionArgs } from '@remix-run/node';
import { getPostById } from '~/models/blog.server';
import { requireAdmin } from '~/session.server';
import { markdownFileName, postToMarkdown } from '~/utils/blogMarkdown';

// Resource route: downloads a saved post as a Markdown file. Nothing is stored; the file is built from the blocks.
export const loader = async ({ request, params }: LoaderFunctionArgs) => {
  await requireAdmin(request);
  const post = params.id ? await getPostById(params.id) : null;
  if (!post) throw new Response('Post not found', { status: 404 });

  const markdown = postToMarkdown(
    {
      title: post.title,
      slug: post.slug,
      excerpt: post.excerpt,
      category: post.category,
      tags: post.tags,
      readTime: post.readTime,
      coverImage: post.coverImage ?? '',
      published: post.isPublished,
    },
    post.contentBlocks
  );

  return new Response(markdown, {
    headers: {
      'Content-Type': 'text/markdown; charset=utf-8',
      'Content-Disposition': `attachment; filename="${markdownFileName(post.slug)}"`,
      'Cache-Control': 'no-store',
      'X-Robots-Tag': 'noindex',
    },
  });
};
