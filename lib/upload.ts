import imageCompression from 'browser-image-compression';

export async function compressForStorage(file: File): Promise<File> {
  return imageCompression(file, { maxSizeMB: 0.5, maxWidthOrHeight: 1200, useWebWorker: true });
}

export async function compressForAI(file: File): Promise<File> {
  return imageCompression(file, { maxSizeMB: 0.2, maxWidthOrHeight: 800, useWebWorker: true });
}

export async function uploadToStorage(file: File, plantId: string): Promise<string> {
  const { supabase } = await import('./supabase');
  const path = `plants/${plantId}/${Date.now()}-${Math.random().toString(36).slice(2)}.jpg`;
  const { error } = await supabase.storage.from('plant-photos').upload(path, file);
  if (error) throw error;
  return supabase.storage.from('plant-photos').getPublicUrl(path).data.publicUrl;
}
