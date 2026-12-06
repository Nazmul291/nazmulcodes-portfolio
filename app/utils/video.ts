// Video links for the blog's Video block: which platform a link belongs to, and how to embed it.
// Videos are never stored on our servers. A post keeps only the link.

export type VideoProvider = 'youtube' | 'vimeo' | 'loom' | 'dailymotion' | 'wistia' | 'streamable' | 'file';

export interface ParsedVideo {
  provider: VideoProvider;
  /** Platform name for people, e.g. "YouTube". */
  label: string;
  /** iframe src, or the file URL for a direct video file. */
  embedUrl: string;
  /** Link that opens the video on its own site. */
  watchUrl: string;
  thumbnailUrl?: string;
  /** YouTube Shorts are portrait. */
  vertical?: boolean;
}

export const VIDEO_PROVIDER_LABELS: Record<VideoProvider, string> = {
  youtube: 'YouTube',
  vimeo: 'Vimeo',
  loom: 'Loom',
  dailymotion: 'Dailymotion',
  wistia: 'Wistia',
  streamable: 'Streamable',
  file: 'Video file',
};

/** Platforms listed in the editor and the Markdown guide. */
export const SUPPORTED_VIDEO_SOURCES = 'YouTube, Vimeo, Loom, Dailymotion, Wistia, Streamable, or a direct .mp4 / .webm file link';

const YOUTUBE_ID = /^[A-Za-z0-9_-]{11}$/;
const VIDEO_FILE = /\.(mp4|webm|ogv|ogg|m4v|mov)$/i;

/** "90", "90s", "1m30s", "1h2m3s" → seconds. */
function parseStartTime(value: string | null): number | undefined {
  if (!value) return undefined;
  if (/^\d+s?$/.test(value)) return parseInt(value, 10) || undefined;
  const match = /^(?:(\d+)h)?(?:(\d+)m)?(?:(\d+)s)?$/.exec(value);
  if (!match || !match[0]) return undefined;
  const seconds = Number(match[1] ?? 0) * 3600 + Number(match[2] ?? 0) * 60 + Number(match[3] ?? 0);
  return seconds || undefined;
}

function youtube(url: URL, host: string): ParsedVideo | null {
  const path = url.pathname.split('/').filter(Boolean);
  let id: string | undefined;
  let vertical = false;
  if (host === 'youtu.be') id = path[0];
  else if (path[0] === 'watch') id = url.searchParams.get('v') ?? undefined;
  else if (['embed', 'live', 'v', 'shorts'].includes(path[0])) {
    id = path[1];
    vertical = path[0] === 'shorts';
  }
  if (!id || !YOUTUBE_ID.test(id)) return null;

  const start = parseStartTime(url.searchParams.get('t') ?? url.searchParams.get('start'));
  const embed = new URL(`https://www.youtube-nocookie.com/embed/${id}`);
  embed.searchParams.set('rel', '0');
  if (start) embed.searchParams.set('start', String(start));
  return {
    provider: 'youtube',
    label: VIDEO_PROVIDER_LABELS.youtube,
    embedUrl: embed.toString(),
    watchUrl: vertical ? `https://www.youtube.com/shorts/${id}` : `https://www.youtube.com/watch?v=${id}${start ? `&t=${start}s` : ''}`,
    thumbnailUrl: `https://i.ytimg.com/vi/${id}/hqdefault.jpg`,
    vertical,
  };
}

function vimeo(url: URL, host: string): ParsedVideo | null {
  const path = url.pathname.split('/').filter(Boolean);
  let id: string | undefined;
  let hash = url.searchParams.get('h') ?? undefined;
  if (host === 'player.vimeo.com') {
    if (path[0] === 'video') id = path[1];
  } else {
    // vimeo.com/123, vimeo.com/123/abcdef (unlisted), vimeo.com/channels/name/123
    const index = path.findIndex((part) => /^\d+$/.test(part));
    if (index >= 0) {
      id = path[index];
      if (!hash && path[index + 1] && /^[0-9a-f]+$/i.test(path[index + 1])) hash = path[index + 1];
    }
  }
  if (!id || !/^\d+$/.test(id)) return null;
  const embed = new URL(`https://player.vimeo.com/video/${id}`);
  if (hash) embed.searchParams.set('h', hash);
  embed.searchParams.set('dnt', '1');
  return {
    provider: 'vimeo',
    label: VIDEO_PROVIDER_LABELS.vimeo,
    embedUrl: embed.toString(),
    watchUrl: `https://vimeo.com/${id}${hash ? `/${hash}` : ''}`,
  };
}

function simple(provider: VideoProvider, embedUrl: string, watchUrl: string): ParsedVideo {
  return { provider, label: VIDEO_PROVIDER_LABELS[provider], embedUrl, watchUrl };
}

/** Works out the platform and embed address for a video link. Returns null for anything else. */
export function parseVideoUrl(raw: string | undefined | null): ParsedVideo | null {
  const text = raw?.trim();
  if (!text) return null;
  let url: URL;
  try {
    url = new URL(text);
  } catch {
    return null;
  }
  if (url.protocol !== 'https:' && url.protocol !== 'http:') return null;

  const host = url.hostname.toLowerCase().replace(/^(www|m|music)\./, '');
  const path = url.pathname.split('/').filter(Boolean);

  if (host === 'youtube.com' || host === 'youtube-nocookie.com' || host === 'youtu.be') return youtube(url, host);
  if (host === 'vimeo.com' || host === 'player.vimeo.com') return vimeo(url, host);

  if (host === 'loom.com' && (path[0] === 'share' || path[0] === 'embed') && /^[0-9a-f]{32}$/i.test(path[1] ?? '')) {
    return simple('loom', `https://www.loom.com/embed/${path[1]}`, `https://www.loom.com/share/${path[1]}`);
  }

  if (host === 'dailymotion.com' || host === 'dai.ly') {
    const raw = host === 'dai.ly' ? path[0] : path[0] === 'video' ? path[1] : path[0] === 'embed' && path[1] === 'video' ? path[2] : undefined;
    const id = raw?.split('_')[0];
    if (id && /^[a-z0-9]+$/i.test(id)) {
      return simple('dailymotion', `https://www.dailymotion.com/embed/video/${id}`, `https://www.dailymotion.com/video/${id}`);
    }
    return null;
  }

  if (host.endsWith('wistia.com') || host.endsWith('wistia.net')) {
    const index = path.findIndex((part) => part === 'medias' || part === 'iframe');
    const id = index >= 0 ? path[index + 1] : undefined;
    if (id && /^[a-z0-9]+$/i.test(id)) {
      return simple('wistia', `https://fast.wistia.net/embed/iframe/${id}`, `https://fast.wistia.net/embed/iframe/${id}`);
    }
    return null;
  }

  if (host === 'streamable.com') {
    const id = path[0] === 'e' ? path[1] : path[0];
    if (id && /^[a-z0-9]+$/i.test(id)) {
      return simple('streamable', `https://streamable.com/e/${id}`, `https://streamable.com/${id}`);
    }
    return null;
  }

  if (VIDEO_FILE.test(url.pathname)) {
    return { provider: 'file', label: VIDEO_PROVIDER_LABELS.file, embedUrl: url.toString(), watchUrl: url.toString() };
  }

  return null;
}
