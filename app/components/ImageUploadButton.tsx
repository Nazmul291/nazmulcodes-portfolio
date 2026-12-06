import { useRef, useState } from 'react';
import { ImagePlus, Loader2 } from 'lucide-react';
import { IMAGE_UPLOAD_ACCEPT, MAX_IMAGE_BYTES } from '~/utils/imageUpload';
import { uploadImageFile } from '~/utils/imageUploadClient';

interface ImageUploadButtonProps {
  /** Called with the uploaded image's public URL. */
  onUploaded: (url: string) => void;
  /** False when image storage isn't set up: the button explains that instead of uploading. */
  enabled: boolean;
  label?: string;
}

/** Picks an image, uploads it to Cloudflare R2, and hands back its URL. */
export function ImageUploadButton({ onUploaded, enabled, label = 'Upload' }: ImageUploadButtonProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const upload = async (file: File) => {
    setBusy(true);
    setError(null);
    try {
      onUploaded(await uploadImageFile(file));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Upload failed.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="admin-upload">
      <input
        ref={inputRef}
        type="file"
        accept={IMAGE_UPLOAD_ACCEPT}
        hidden
        onChange={(event) => {
          const file = event.target.files?.[0];
          event.target.value = '';
          if (file) void upload(file);
        }}
      />
      <button
        type="button"
        className="btn btn-secondary btn-sm"
        onClick={() => inputRef.current?.click()}
        disabled={!enabled || busy}
        aria-busy={busy}
        title={
          enabled
            ? `Upload a JPEG, PNG, WebP, AVIF or GIF image (up to ${MAX_IMAGE_BYTES / 1024 / 1024} MB)`
            : 'Image storage is not set up yet (R2_* environment variables)'
        }
        style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem', whiteSpace: 'nowrap' }}
      >
        {busy ? <Loader2 size={14} className="admin-spin" aria-hidden="true" /> : <ImagePlus size={14} aria-hidden="true" />}
        <span>{busy ? 'Uploading…' : label}</span>
      </button>
      {error && (
        <span className="admin-upload-error" role="alert">
          {error}
        </span>
      )}
    </div>
  );
}
