// Image upload rules shared by the editor (checks before uploading) and the server (checks before signing).

/** Accepted image types and the file extension each is stored with. SVG is left out: it can carry scripts. */
export const IMAGE_UPLOAD_TYPES = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'image/avif': 'avif',
  'image/gif': 'gif',
} as const;

export type ImageUploadType = keyof typeof IMAGE_UPLOAD_TYPES;

export const MAX_IMAGE_BYTES = 10 * 1024 * 1024;

export const IMAGE_UPLOAD_ACCEPT = Object.keys(IMAGE_UPLOAD_TYPES).join(',');

export function isImageUploadType(type: string): type is ImageUploadType {
  return Object.prototype.hasOwnProperty.call(IMAGE_UPLOAD_TYPES, type);
}

/** Why a file can't be uploaded, or null when it can. */
export function imageUploadError(type: string, size: number, name = 'This file'): string | null {
  if (!isImageUploadType(type)) return `${name} is not a JPEG, PNG, WebP, AVIF or GIF image.`;
  if (size <= 0) return `${name} is empty.`;
  if (size > MAX_IMAGE_BYTES) return `${name} is larger than ${MAX_IMAGE_BYTES / 1024 / 1024} MB.`;
  return null;
}

/** A readable, URL-safe base name for the stored file, from the original file name. */
export function imageBaseName(fileName: string): string {
  const base = fileName
    .replace(/\.[^.]*$/, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60);
  return base || 'image';
}
