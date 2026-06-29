/* eslint-disable @typescript-eslint/no-explicit-any */
import { NextRequest, NextResponse } from 'next/server';
import { createServerClient } from '@/lib/supabase-server';

export async function POST(req: NextRequest) {
  const supabase = createServerClient();
  const { plant_id, log_type, notes, photo_url } = await req.json();

  const { data, error } = await supabase.rpc('log_care_event', {
    p_plant_id: plant_id,
    p_log_type: log_type,
    p_notes: notes ?? null,
    p_photo_url: photo_url ?? null,
  });

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json(data, { status: 201 });
}
