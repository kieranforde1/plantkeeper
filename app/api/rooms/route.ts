/* eslint-disable @typescript-eslint/no-explicit-any */
import { NextRequest, NextResponse } from 'next/server';
import { createServerClient } from '@/lib/supabase-server';

export async function GET() {
  const supabase = createServerClient();
  const { data, error } = await supabase
    .from('plants')
    .select('room')
    .eq('is_retired', false)
    .not('room', 'is', null)
    .order('room');

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  const rooms = [...new Set(data.map(p => p.room).filter(Boolean))] as string[];
  return NextResponse.json(rooms);
}

export async function POST(req: NextRequest) {
  const supabase = createServerClient();
  const { oldName, newName } = await req.json();
  const { data, error } = await supabase.rpc('rename_room', { p_old: oldName, p_new: newName });
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ count: data });
}

export async function DELETE(req: NextRequest) {
  const supabase = createServerClient();
  const name = new URL(req.url).searchParams.get('name');
  if (!name) return NextResponse.json({ error: 'name required' }, { status: 400 });
  const { error } = await supabase.from('plants').update({ room: null }).eq('room', name);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return new NextResponse(null, { status: 204 });
}
