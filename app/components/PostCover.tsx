import { useEffect, useRef, useState } from 'react';

interface PostCoverProps {
  src?: string | null;
  /** Empty for cards (the title is right next to it); the post title on the article page. */
  alt?: string;
  /** The article page cover is usually the largest thing on screen, so it loads first. */
  priority?: boolean;
  className?: string;
}

/**
 * A blog post's cover image at the social-preview shape (1200×630).
 * Renders nothing when the post has no cover, or when the image fails to load,
 * so a missing file never shows as a broken image.
 */
export function PostCover({ src, alt = '', priority = false, className = '' }: PostCoverProps) {
  const url = src?.trim();
  const imgRef = useRef<HTMLImageElement>(null);
  // The URL that failed to load; a different cover gets a fresh try.
  const [failedUrl, setFailedUrl] = useState<string | null>(null);

  // An image that failed before React hydrated never fires onError, so check it on mount.
  useEffect(() => {
    const img = imgRef.current;
    if (url && img?.complete && img.naturalWidth === 0) setFailedUrl(url);
  }, [url]);

  if (!url || failedUrl === url) return null;

  return (
    <div className={`post-cover ${className}`.trim()}>
      <img
        ref={imgRef}
        src={url}
        alt={alt}
        width={1200}
        height={630}
        loading={priority ? 'eager' : 'lazy'}
        decoding="async"
        // React 18 only passes this attribute through in lowercase.
        {...(priority ? ({ fetchpriority: 'high' } as Record<string, string>) : {})}
        onError={() => setFailedUrl(url)}
      />
    </div>
  );
}
