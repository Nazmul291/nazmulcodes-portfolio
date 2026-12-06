// Browser side of image uploads (see routes/admin.uploads.tsx and models/r2.server.ts).

import { imageUploadError } from './imageUpload';

const ENDPOINT = '/admin/uploads';

async function post<T>(body: Record<string, unknown>): Promise<T> {
  const response = await fetch(ENDPOINT, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error((data as { error?: string }).error || `Upload failed (${response.status}).`);
  return data as T;
}

/** Uploads an image file to R2 and returns its public URL. */
export async function uploadImageFile(file: File): Promise<string> {
  const problem = imageUploadError(file.type, file.size, file.name);
  if (problem) throw new Error(problem);

  const { uploadUrl, publicUrl, contentType } = await post<{ uploadUrl: string; publicUrl: string; contentType: string }>({
    intent: 'sign',
    fileName: file.name,
    contentType: file.type,
    size: file.size,
  });

  const stored = await fetch(uploadUrl, { method: 'PUT', headers: { 'content-type': contentType }, body: file });
  if (!stored.ok) throw new Error(`Image storage rejected ${file.name} (${stored.status}).`);
  return publicUrl;
}

/** Copies an image from another website into R2 and returns the copy's URL. */
export async function copyImageUrl(url: string): Promise<string> {
  const { url: copied } = await post<{ url: string }>({ intent: 'copy', url });
  return copied;
}

export interface MediaSettings {
  configured: boolean;
  publicUrl: string | null;
}

export async function fetchMediaSettings(): Promise<MediaSettings> {
  try {
    const response = await fetch(ENDPOINT, { headers: { accept: 'application/json' } });
    if (!response.ok) return { configured: false, publicUrl: null };
    return (await response.json()) as MediaSettings;
  } catch {
    return { configured: false, publicUrl: null };
  }
}

/** An http(s) image that lives on another website (not our image storage or our own site). */
export function isExternalImageUrl(url: string, mediaPublicUrl: string | null): boolean {
  if (!/^https?:\/\//i.test(url.trim())) return false;
  try {
    const { origin, hostname } = new URL(url.trim());
    if (mediaPublicUrl && origin === new URL(mediaPublicUrl).origin) return false;
    return !/^(www\.)?nazmulcodes\.org$/i.test(hostname);
  } catch {
    return false;
  }
}
