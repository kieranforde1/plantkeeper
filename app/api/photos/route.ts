/* eslint-disable @typescript-eslint/no-explicit-any */
import { NextRequest, NextResponse } from 'next/server';
import { createServerClient } from '@/lib/supabase-server';

export async function POST(req: NextRequest) {
  const supabase = createServerClient();
  const { plant_id, url, caption, tags } = await req.json();

  const [photoResult, logResult] = await Promise.all([
    supabase.from('plant_photos').insert({ plant_id, url, caption, tags }).select().single(),
    supabase.from('care_logs').insert({ plant_id, log_type: 'photo', photo_url: url }).select().single(),
  ]);

  if (photoResult.error) return NextResponse.json({ error: photoResult.error.message }, { status: 500 });
  if (logResult.error) return NextResponse.json({ error: logResult.error.message }, { status: 500 });

  return NextResponse.json({ photo: photoResult.data, log: logResult.data }, { status: 201 });
}
