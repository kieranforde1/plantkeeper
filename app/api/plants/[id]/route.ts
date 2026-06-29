/* eslint-disable @typescript-eslint/no-explicit-any */
import { NextRequest, NextResponse } from 'next/server';
import { createServerClient } from '@/lib/supabase-server';

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const supabase = createServerClient();
  const { id } = await params;

  const { data, error } = await supabase
    .from('plants')
    .select('*, watering_group:watering_groups(*), care_logs(*), plant_photos(*)')
    .eq('id', id)
    .order('logged_at', { referencedTable: 'care_logs', ascending: false })
    .order('taken_at', { referencedTable: 'plant_photos', ascending: false })
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 404 });
  return NextResponse.json(data);
}

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const supabase = createServerClient();
  const { id } = await params;
  const body = await req.json();

  // Detect room change to log a 'moved' entry
  if (body.room !== undefined) {
    const { data: existing } = await supabase
      .from('plants')
      .select('room')
      .eq('id', id)
      .single();
    if (existing && existing.room !== body.room) {
      await supabase.from('care_logs').insert({
        plant_id: id,
        log_type: 'moved',
        notes: existing.room
          ? `Moved from ${existing.room} to ${body.room ?? 'no room'}`
          : `Moved to ${body.room}`,
      });
    }
  }

  const { data, error } = await supabase
    .from('plants')
    .update(body)
    .eq('id', id)
    .select('*, watering_group:watering_groups(*)')
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json(data);
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const supabase = createServerClient();
  const { id } = await params;
  const { error } = await supabase.from('plants').delete().eq('id', id);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return new NextResponse(null, { status: 204 });
}
