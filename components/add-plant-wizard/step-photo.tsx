'use client';
import { useRef, useState } from 'react';
import Image from 'next/image';
import { compressForStorage, uploadToStorage } from '@/lib/upload';
import { LeafPlaceholder } from '../leaf-placeholder';

interface StepPhotoProps {
  photoUrl: string | null;
  onPhotoUploaded: (url: string) => void;
  onIdentify: (url: string) => void;
  onSkip: () => void;
}

export function StepPhoto({ photoUrl, onPhotoUploaded, onIdentify, onSkip }: StepPhotoProps) {
  const cameraRef = useRef<HTMLInputElement>(null);
  const galleryRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);

  async function handleFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const compressed = await compressForStorage(file);
      const tempId = crypto.randomUUID();
      const url = await uploadToStorage(compressed, tempId);
      onPhotoUploaded(url);
    } catch (err) {
      const msg = err instanceof Error ? err.message : JSON.stringify(err);
      alert('Upload failed: ' + msg);
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  }

  return (
    <div className="space-y-4">
      <h2 className="text-xl font-bold" style={{ color: 'var(--color-text)' }}>Add a photo</h2>
      <p className="text-sm" style={{ color: 'var(--color-muted-text)' }}>Take a photo of your plant for AI identification</p>

      <div
        className="w-full h-56 rounded-2xl border-2 border-dashed flex items-center justify-center relative overflow-hidden"
        style={{ borderColor: 'var(--color-primary-brand)', background: 'var(--color-surface)' }}
      >
        {photoUrl ? (
          <Image src={photoUrl} alt="Plant preview" fill className="object-cover" />
        ) : uploading ? (
          <div className="text-center">
            <div className="text-3xl mb-2">⏳</div>
            <p className="text-sm" style={{ color: 'var(--color-muted-text)' }}>Uploading…</p>
          </div>
        ) : (
          <div className="text-center">
            <div className="text-4xl mb-2">🌿</div>
            <p className="text-sm font-medium" style={{ color: 'var(--color-muted-text)' }}>No photo yet</p>
          </div>
        )}
      </div>

      <div className="grid grid-cols-2 gap-3">
        <button
          onClick={() => cameraRef.current?.click()}
          disabled={uploading}
          className="py-2.5 rounded-xl font-medium text-sm flex items-center justify-center gap-2 transition-opacity disabled:opacity-40"
          style={{ background: 'var(--color-surface)', border: '1px solid #e5e7eb', color: 'var(--color-text)' }}
        >
          📷 Take photo
        </button>
        <button
          onClick={() => galleryRef.current?.click()}
          disabled={uploading}
          className="py-2.5 rounded-xl font-medium text-sm flex items-center justify-center gap-2 transition-opacity disabled:opacity-40"
          style={{ background: 'var(--color-surface)', border: '1px solid #e5e7eb', color: 'var(--color-text)' }}
        >
          🖼️ Choose from gallery
        </button>
      </div>

      <input ref={cameraRef} type="file" accept="image/*" capture="environment" className="hidden" onChange={handleFile} />
      <input ref={galleryRef} type="file" accept="image/*" className="hidden" onChange={handleFile} />

      <div className="flex flex-col gap-3">
        <button
          disabled={!photoUrl}
          onClick={() => photoUrl && onIdentify(photoUrl)}
          className="w-full py-3 rounded-xl font-semibold text-white transition-opacity disabled:opacity-40"
          style={{ background: 'var(--color-primary-brand)' }}
        >
          🔍 Identify with AI
        </button>
        <button
          onClick={onSkip}
          className="w-full py-2.5 rounded-xl font-medium text-sm"
          style={{ color: 'var(--color-muted-text)', background: 'var(--color-surface)', border: '1px solid #e5e7eb' }}
        >
          Skip — enter details manually
        </button>
      </div>
    </div>
  );
}
