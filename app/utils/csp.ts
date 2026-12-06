// The site's Content-Security-Policy, in one place.
// Used by app/entry.server.tsx (every page) and vite.config.ts (dev server).
// vercel.json sends the same header on Vercel and must stay identical to buildCsp({ dev: false }):
// when a response carries two policies, the browser enforces both, so any difference blocks content.

const ADS = [
  'https://pagead2.googlesyndication.com',
  'https://partner.googleadservices.com',
  'https://tpc.googlesyndication.com',
  'https://www.googletagservices.com',
  'https://adservice.google.com',
  'https://*.adtrafficquality.google',
  'https://googleads.g.doubleclick.net',
];

/** Video players the Video block embeds (see app/utils/video.ts). */
export const VIDEO_FRAME_SOURCES = [
  'https://www.youtube-nocookie.com',
  'https://www.youtube.com',
  'https://player.vimeo.com',
  'https://vimeo.com',
  'https://www.loom.com',
  'https://www.dailymotion.com',
  'https://geo.dailymotion.com',
  'https://fast.wistia.net',
  'https://streamable.com',
];

/** Cloudflare R2's upload endpoint: the editor sends images straight there with a signed URL. */
const R2_UPLOADS = 'https://*.r2.cloudflarestorage.com';

export function buildCsp({ dev }: { dev: boolean }): string {
  return [
    "default-src 'self'",
    ["script-src 'self' 'unsafe-inline'", 'https://static.cloudflareinsights.com', ...ADS].join(' '),
    "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
    "font-src 'self' https://fonts.gstatic.com data:",
    "img-src 'self' data: blob: https: http:",
    // Direct video files (.mp4, .webm) can live on any https host.
    "media-src 'self' blob: https:",
    [
      "connect-src 'self'",
      ...(dev ? ['ws:', 'wss:'] : []),
      'https://cloudflareinsights.com',
      'https://pagead2.googlesyndication.com',
      'https://adservice.google.com',
      'https://*.adtrafficquality.google',
      'https://googleads.g.doubleclick.net',
      'https://*.google.com',
      R2_UPLOADS,
    ].join(' '),
    [
      "frame-src 'self'",
      ...VIDEO_FRAME_SOURCES,
      'https://googleads.g.doubleclick.net',
      'https://tpc.googlesyndication.com',
      'https://www.google.com',
      'https://*.adtrafficquality.google',
    ].join(' '),
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'self'",
    'upgrade-insecure-requests',
  ].join('; ');
}
