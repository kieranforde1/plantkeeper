/* eslint-disable @typescript-eslint/no-explicit-any */
import { NextRequest, NextResponse } from 'next/server';
import { createServerClient } from '@/lib/supabase-server';
import { sendReminderEmail } from '@/lib/email';
import { daysUntil, isSnoozeActive } from '@/lib/care-utils';
import { toZonedTime } from 'date-fns-tz';
import type { Plant, Settings } from '@/types/supabase';

export async function GET(req: NextRequest) {
  const auth = req.headers.get('authorization');
  if (auth !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const supabase = createServerClient();
  const { data: settings } = await (supabase as any).from('settings').select('*').eq('id', 1).single();

  if (!settings || !settings.reminder_email) {
    return NextResponse.json({ skipped: 'no email configured' });
  }

  if (isSnoozeActive(settings as Settings)) {
    return NextResponse.json({ skipped: 'snoozed' });
  }

  const tz = settings.reminder_tz ?? 'UTC';
  const localHour = toZonedTime(new Date(), tz).getHours();
  if (localHour !== (settings.reminder_hour ?? 8)) {
    return NextResponse.json({ skipped: 'not the right hour' });
  }

  const { data: plants } = await (supabase as any)
    .from('plants')
    .select('*')
    .eq('is_retired', false);

  if (!plants?.length) return NextResponse.json({ skipped: 'no plants' });

  const needsAttention = plants.filter((plant: Plant) => {
    const waterDays = daysUntil(plant.last_watered_at, plant.watering_frequency_days, settings as Settings);
    const feedDays = daysUntil(plant.last_fed_at, plant.feeding_frequency_days, settings as Settings);
    return (waterDays !== null && waterDays <= 0) || (feedDays !== null && feedDays <= 0);
  });

  if (!needsAttention.length) return NextResponse.json({ skipped: 'all caught up' });

  const rows = needsAttention
    .sort((a: Plant, b: Plant) => {
      const aDays = Math.min(
        daysUntil(a.last_watered_at, a.watering_frequency_days, settings as Settings) ?? 0,
        daysUntil(a.last_fed_at, a.feeding_frequency_days, settings as Settings) ?? 0
      );
      const bDays = Math.min(
        daysUntil(b.last_watered_at, b.watering_frequency_days, settings as Settings) ?? 0,
        daysUntil(b.last_fed_at, b.feeding_frequency_days, settings as Settings) ?? 0
      );
      return aDays - bDays;
    })
    .map((plant: Plant) => {
      const waterDays = daysUntil(plant.last_watered_at, plant.watering_frequency_days, settings as Settings);
      const feedDays = daysUntil(plant.last_fed_at, plant.feeding_frequency_days, settings as Settings);
      const needs: string[] = [];
      if (waterDays !== null && waterDays <= 0) {
        needs.push(`watering (${Math.abs(waterDays)}d overdue)`);
      }
      if (feedDays !== null && feedDays <= 0) {
        needs.push(`feeding (${Math.abs(feedDays)}d overdue)`);
      }
      return `<tr><td style="padding:8px 16px;font-weight:600">${plant.name}</td><td style="padding:8px 16px;color:#6B7280">${needs.join(', ')}</td></tr>`;
    })
    .join('');

  const html = `
    <div style="font-family:system-ui,sans-serif;max-width:600px;margin:0 auto;color:#2C2C2C">
      <h1 style="color:#7B9E87;margin-bottom:8px">🌿 PlantKeeper</h1>
      <p style="color:#6B7280;margin-top:0">${needsAttention.length} plant${needsAttention.length !== 1 ? 's' : ''} need${needsAttention.length === 1 ? 's' : ''} attention today.</p>
      <table style="width:100%;border-collapse:collapse;background:#FAFAF7;border-radius:12px;overflow:hidden">
        <thead><tr style="background:#7B9E87;color:white">
          <th style="padding:10px 16px;text-align:left">Plant</th>
          <th style="padding:10px 16px;text-align:left">Needs</th>
        </tr></thead>
        <tbody>${rows}</tbody>
      </table>
    </div>`;

  await sendReminderEmail(
    settings.reminder_email,
    `PlantKeeper — ${needsAttention.length} plant${needsAttention.length !== 1 ? 's' : ''} need attention today`,
    html
  );

  return NextResponse.json({ sent: needsAttention.length });
}
