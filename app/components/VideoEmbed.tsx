import { useState } from 'react';
import { parseVideoUrl } from '~/utils/video';
import { InlineText } from './InlineText';

const IFRAME_ALLOW = 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share; fullscreen';

function withAutoplay(embedUrl: string): string {
  const url = new URL(embedUrl);
  url.searchParams.set('autoplay', '1');
  return url.toString();
}

/**
 * A Video block on the public blog.
 * YouTube starts as its thumbnail and loads the player only when clicked, so a post with videos stays
 * fast. Other platforms load their player lazily when it scrolls near. A link that isn't a supported
 * video renders nothing.
 */
export function VideoEmbed({ url, title, caption }: { url: string; title?: string; caption?: string }) {
  const video = parseVideoUrl(url);
  const [playing, setPlaying] = useState(false);
  if (!video) return null;

  const label = title?.trim() || `${video.label} video`;
  let player: JSX.Element;

  if (video.provider === 'file') {
    player = <video src={video.embedUrl} controls preload="metadata" playsInline title={label} />;
  } else if (video.provider === 'youtube' && !playing) {
    player = (
      <a
        className="article-video-poster"
        href={video.watchUrl}
        target="_blank"
        rel="noopener noreferrer"
        aria-label={`Play video: ${label}`}
        onClick={(event) => {
          event.preventDefault();
          setPlaying(true);
        }}
      >
        <img src={video.thumbnailUrl} alt="" width={480} height={360} loading="lazy" decoding="async" />
        <span className="article-video-play" aria-hidden="true">
          <svg viewBox="0 0 24 24" width="28" height="28" focusable="false">
            <path d="M8 5.5v13l10.5-6.5z" fill="currentColor" />
          </svg>
        </span>
      </a>
    );
  } else {
    player = (
      <iframe
        src={video.provider === 'youtube' ? withAutoplay(video.embedUrl) : video.embedUrl}
        title={label}
        loading="lazy"
        allow={IFRAME_ALLOW}
        allowFullScreen
        referrerPolicy="strict-origin-when-cross-origin"
      />
    );
  }

  return (
    <figure className={`article-video${video.vertical ? ' article-video--vertical' : ''}`}>
      <div className="article-video-frame">{player}</div>
      {caption?.trim() && (
        <figcaption>
          <InlineText text={caption} />
        </figcaption>
      )}
    </figure>
  );
}
