import { NextRequest, NextResponse } from 'next/server';
import { createServerClient } from '@/lib/supabase-server';

// Gives a logged-in browser a one-off link to upload a single photo. This means
// the public Supabase key needs no permission to write to storage.
export async function POST(req: NextRequest) {
  const { folder } = await req.json();
  if (typeof folder !== 'string' || !/^[a-zA-Z0-9-]+$/.test(folder)) {
    return NextResponse.json({ error: 'Invalid folder' }, { status: 400 });
  }

  const bucket = createServerClient().storage.from('plant-photos');
  const path = `plants/${folder}/${crypto.randomUUID()}.jpg`;
  const { data, error } = await bucket.createSignedUploadUrl(path);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  return NextResponse.json({ path, token: data.token, publicUrl: bucket.getPublicUrl(path).data.publicUrl });
}
