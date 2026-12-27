// The AI routes download the photo they're given. Only allow this app's own photo
// bucket, so a request can't make the server fetch some other address.
export function isOwnPhotoUrl(value: unknown): value is string {
  if (typeof value !== 'string') return false;
  try {
    const url = new URL(value);
    const own = new URL(process.env.NEXT_PUBLIC_SUPABASE_URL!);
    return url.origin === own.origin && url.pathname.startsWith('/storage/v1/object/public/plant-photos/');
  } catch {
    return false;
  }
}
