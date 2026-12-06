// Cloudflare R2 (S3-compatible) storage for blog images.
// Browsers upload straight to R2 with a short-lived signed URL, so files never pass through
// our server (Vercel limits request bodies to 4.5 MB). Images are served from R2_PUBLIC_URL.

import { lookup } from 'node:dns/promises';
import { isIP } from 'node:net';
import { AwsClient } from 'aws4fetch';
import { IMAGE_UPLOAD_TYPES, MAX_IMAGE_BYTES, imageBaseName, isImageUploadType, type ImageUploadType } from '~/utils/imageUpload';

export class R2NotConfiguredError extends Error {
  constructor() {
    super('Image storage is not set up. Add the R2_* variables to the environment.');
  }
}

/** A problem the admin can fix (wrong file, unreachable link…). The message is safe to show. */
export class ImageUploadError extends Error {}

interface R2Config {
  accountId: string;
  accessKeyId: string;
  secretAccessKey: string;
  bucket: string;
  publicUrl: string;
}

function readConfig(): R2Config | null {
  const accountId = process.env.R2_ACCOUNT_ID?.trim();
  const accessKeyId = process.env.R2_ACCESS_KEY_ID?.trim();
  const secretAccessKey = process.env.R2_SECRET_ACCESS_KEY?.trim();
  const bucket = process.env.R2_BUCKET?.trim();
  const publicUrl = process.env.R2_PUBLIC_URL?.trim().replace(/\/+$/, '');
  if (!accountId || !accessKeyId || !secretAccessKey || !bucket || !publicUrl) return null;
  return { accountId, accessKeyId, secretAccessKey, bucket, publicUrl };
}

function requireConfig(): R2Config {
  const config = readConfig();
  if (!config) throw new R2NotConfiguredError();
  return config;
}

let cachedClient: { key: string; client: AwsClient } | null = null;
function client(config: R2Config): AwsClient {
  const key = `${config.accessKeyId}:${config.secretAccessKey}`;
  if (cachedClient?.key !== key) {
    cachedClient = {
      key,
      client: new AwsClient({
        accessKeyId: config.accessKeyId,
        secretAccessKey: config.secretAccessKey,
        service: 's3',
        region: 'auto',
      }),
    };
  }
  return cachedClient.client;
}

/** The public address images are served from, e.g. https://media.nazmulcodes.org (null when not set up). */
export function mediaPublicUrl(): string | null {
  return readConfig()?.publicUrl ?? null;
}

const encodeKey = (key: string) => key.split('/').map(encodeURIComponent).join('/');
const objectUrl = (config: R2Config, key: string) =>
  `https://${config.accountId}.r2.cloudflarestorage.com/${config.bucket}/${encodeKey(key)}`;
const publicUrlFor = (config: R2Config, key: string) => `${config.publicUrl}/${encodeKey(key)}`;

/**
 * blog/2026/12/hero-image-3f9a1c2b.webp. Uploads from anywhere but the live site go under dev/,
 * so local and preview testing never mixes with real post images.
 */
function newImageKey(fileName: string, type: ImageUploadType): string {
  const now = new Date();
  const month = String(now.getUTCMonth() + 1).padStart(2, '0');
  const random = crypto.getRandomValues(new Uint8Array(4)).reduce((hex, byte) => hex + byte.toString(16).padStart(2, '0'), '');
  const prefix = process.env.VERCEL_ENV === 'production' ? '' : 'dev/';
  return `${prefix}blog/${now.getUTCFullYear()}/${month}/${imageBaseName(fileName)}-${random}.${IMAGE_UPLOAD_TYPES[type]}`;
}

// Long cache: every upload gets a new random name, so a URL's content never changes.
const IMMUTABLE_CACHE = 'public, max-age=31536000, immutable';
const SIGNED_URL_SECONDS = 600;

/**
 * A signed URL the browser can PUT one image to. The file's type and exact size are part of the
 * signature, so R2 rejects any other file sent with it.
 */
export async function createImageUpload(input: { fileName: string; contentType: string; size: number }) {
  const config = requireConfig();
  if (!isImageUploadType(input.contentType)) throw new ImageUploadError('Only JPEG, PNG, WebP, AVIF and GIF images can be uploaded.');
  if (!Number.isInteger(input.size) || input.size <= 0 || input.size > MAX_IMAGE_BYTES) {
    throw new ImageUploadError(`Images must be smaller than ${MAX_IMAGE_BYTES / 1024 / 1024} MB.`);
  }

  const key = newImageKey(input.fileName, input.contentType);
  const url = new URL(objectUrl(config, key));
  url.searchParams.set('X-Amz-Expires', String(SIGNED_URL_SECONDS));
  const signed = await client(config).sign(url.toString(), {
    method: 'PUT',
    headers: { 'content-type': input.contentType, 'content-length': String(input.size) },
    aws: { signQuery: true, allHeaders: true },
  });

  return {
    uploadUrl: signed.url,
    publicUrl: publicUrlFor(config, key),
    contentType: input.contentType,
  };
}

// ─── Copying an image from another website ───────────────────────────────────

/** Loopback, private, link-local, carrier-grade NAT and other non-public addresses. */
function isPrivateAddress(address: string): boolean {
  if (isIP(address) === 4) {
    const [a, b] = address.split('.').map(Number);
    return (
      a === 0 || a === 10 || a === 127 || (a === 100 && b >= 64 && b <= 127) || (a === 169 && b === 254) ||
      (a === 172 && b >= 16 && b <= 31) || (a === 192 && b === 168) || (a === 198 && (b === 18 || b === 19)) || a >= 224
    );
  }
  const ip = address.toLowerCase();
  if (ip === '::' || ip === '::1') return true;
  const mapped = /^::ffff:(\d+\.\d+\.\d+\.\d+)$/.exec(ip);
  if (mapped) return isPrivateAddress(mapped[1]);
  return /^(fc|fd|fe8|fe9|fea|feb|ff)/.test(ip);
}

async function assertPublicHost(url: URL) {
  if (url.protocol !== 'https:' && url.protocol !== 'http:') throw new ImageUploadError('Only http and https image links can be copied.');
  if (url.username || url.password) throw new ImageUploadError('Image links with a user name or password are not supported.');
  const host = url.hostname.replace(/^\[|\]$/g, '');
  if (host === 'localhost' || host.endsWith('.localhost') || host.endsWith('.internal') || host.endsWith('.local')) {
    throw new ImageUploadError(`${url.hostname} is not a public website.`);
  }
  let addresses: { address: string }[];
  try {
    addresses = isIP(host) ? [{ address: host }] : await lookup(host, { all: true });
  } catch {
    throw new ImageUploadError(`Could not find the website ${url.hostname}.`);
  }
  if (!addresses.length || addresses.some(({ address }) => isPrivateAddress(address))) {
    throw new ImageUploadError(`${url.hostname} is not a public website.`);
  }
}

async function readLimited(response: Response, limit: number): Promise<ArrayBuffer> {
  const declared = Number(response.headers.get('content-length'));
  if (declared > limit) throw new ImageUploadError(`The image is larger than ${limit / 1024 / 1024} MB.`);
  const reader = response.body?.getReader();
  if (!reader) throw new ImageUploadError('The image could not be downloaded.');
  const chunks: Uint8Array[] = [];
  let total = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    total += value.byteLength;
    if (total > limit) {
      await reader.cancel();
      throw new ImageUploadError(`The image is larger than ${limit / 1024 / 1024} MB.`);
    }
    chunks.push(value);
  }
  const body = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    body.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return body.buffer;
}

/** Downloads an image from another website and stores a copy in R2. Returns the copy's public URL. */
export async function copyImageToR2(sourceUrl: string): Promise<string> {
  const config = requireConfig();
  let url: URL;
  try {
    url = new URL(sourceUrl.trim());
  } catch {
    throw new ImageUploadError('That is not a valid image link.');
  }
  if (`${url.origin}` === new URL(config.publicUrl).origin) return url.toString();

  // Follow redirects by hand so every hop is checked against private addresses.
  let response: Response | null = null;
  for (let hop = 0; hop <= 3; hop++) {
    await assertPublicHost(url);
    response = await fetch(url, {
      redirect: 'manual',
      signal: AbortSignal.timeout(15_000),
      headers: { accept: Object.keys(IMAGE_UPLOAD_TYPES).join(',') },
    }).catch(() => {
      throw new ImageUploadError(`Could not download the image from ${url.hostname}.`);
    });
    const location = response.headers.get('location');
    if (response.status >= 300 && response.status < 400 && location) {
      url = new URL(location, url);
      response = null;
      continue;
    }
    break;
  }
  if (!response) throw new ImageUploadError('The image link redirects too many times.');
  if (!response.ok) throw new ImageUploadError(`${url.hostname} answered with error ${response.status}.`);

  const type = (response.headers.get('content-type') ?? '').split(';')[0].trim().toLowerCase();
  if (!isImageUploadType(type)) throw new ImageUploadError('The link is not a JPEG, PNG, WebP, AVIF or GIF image.');
  const body = await readLimited(response, MAX_IMAGE_BYTES);

  const fileName = decodeURIComponent(url.pathname.split('/').pop() || 'image');
  const key = newImageKey(fileName, type);
  const stored = await client(config).fetch(objectUrl(config, key), {
    method: 'PUT',
    headers: { 'content-type': type, 'cache-control': IMMUTABLE_CACHE },
    body,
  });
  if (!stored.ok) {
    console.error('[r2] copy failed', stored.status, await stored.text().catch(() => ''));
    throw new Error(`R2 rejected the upload (${stored.status}).`);
  }
  return publicUrlFor(config, key);
}
