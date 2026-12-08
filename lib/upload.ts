import imageCompression from 'browser-image-compression';

export async function compressForStorage(file: File): Promise<File> {
  return imageCompression(file, { maxSizeMB: 0.5, maxWidthOrHeight: 1200, useWebWorker: true });
}

export async function compressForAI(file: File): Promise<File> {
  return imageCompression(file, { maxSizeMB: 0.2, maxWidthOrHeight: 800, useWebWorker: true });
}

export async function uploadToStorage(file: File, folder: string): Promise<string> {
  const res = await fetch('/api/photos/upload-url', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ folder }),
  });
  const body = await res.json();
  if (!res.ok) throw new Error(body.error ?? 'Could not start the upload');

  const { supabase } = await import('./supabase');
  const { error } = await supabase.storage.from('plant-photos').uploadToSignedUrl(body.path, body.token, file);
  if (error) throw error;
  return body.publicUrl;
}
