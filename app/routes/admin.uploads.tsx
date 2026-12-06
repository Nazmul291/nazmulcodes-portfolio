import type { ActionFunctionArgs, LoaderFunctionArgs } from '@remix-run/node';
import { json } from '@remix-run/node';
import { requireAdmin } from '~/session.server';
import {
  ImageUploadError,
  R2NotConfiguredError,
  copyImageToR2,
  createImageUpload,
  mediaPublicUrl,
} from '~/models/r2.server';

/**
 * Image storage for the blog editor (Cloudflare R2).
 * GET  → whether uploads are set up, and the public address images are served from.
 * POST {intent: "sign", fileName, contentType, size} → a signed URL the browser PUTs the file to.
 * POST {intent: "copy", url} → copies an image from another website into R2.
 */

export const loader = async ({ request }: LoaderFunctionArgs) => {
  await requireAdmin(request);
  const publicUrl = mediaPublicUrl();
  return json({ configured: Boolean(publicUrl), publicUrl }, { headers: { 'Cache-Control': 'no-store' } });
};

export const action = async ({ request }: ActionFunctionArgs) => {
  await requireAdmin(request);
  if (request.method !== 'POST') return json({ error: 'Method not allowed.' }, { status: 405 });
  // A JSON body can't be sent by a plain cross-site form, which keeps this endpoint safe from CSRF.
  if (!request.headers.get('content-type')?.toLowerCase().startsWith('application/json')) {
    return json({ error: 'Send the request as JSON.' }, { status: 415 });
  }

  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return json({ error: 'The request is not valid JSON.' }, { status: 400 });
  }

  try {
    if (body.intent === 'sign') {
      const upload = await createImageUpload({
        fileName: String(body.fileName ?? 'image'),
        contentType: String(body.contentType ?? ''),
        size: Number(body.size),
      });
      return json(upload, { headers: { 'Cache-Control': 'no-store' } });
    }
    if (body.intent === 'copy') {
      const url = await copyImageToR2(String(body.url ?? ''));
      return json({ url }, { headers: { 'Cache-Control': 'no-store' } });
    }
    return json({ error: 'Unknown request.' }, { status: 400 });
  } catch (error) {
    if (error instanceof R2NotConfiguredError) return json({ error: error.message }, { status: 503 });
    if (error instanceof ImageUploadError) return json({ error: error.message }, { status: 400 });
    console.error('[admin.uploads]', error);
    return json({ error: 'The image could not be stored. Try again in a moment.' }, { status: 502 });
  }
};
