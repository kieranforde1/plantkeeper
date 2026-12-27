import { NextRequest, NextResponse } from 'next/server';
import { anthropic } from '@/lib/claude';
import { MAX_SCHEDULE_DAYS } from '@/lib/schedule';

const isDays = (value: unknown): value is number =>
  Number.isInteger(value) && (value as number) >= 1 && (value as number) <= MAX_SCHEDULE_DAYS;

export async function POST(req: NextRequest) {
  const { species } = await req.json().catch(() => ({}));
  const name = typeof species === 'string' ? species.trim().slice(0, 100) : '';
  if (!name) return NextResponse.json({ error: 'No plant type given' }, { status: 400 });

  const prompt = `How often should a typical indoor houseplant of this type be watered and fed during the growing season? The app stretches the interval in winter itself, so don't allow for that.
Plant type, as typed by the owner: ${JSON.stringify(name)}
Return ONLY a valid JSON object, no prose:
{ "known": true, "watering_frequency_days": whole number, "feeding_frequency_days": whole number }
If it isn't a type of plant you recognise, return: { "known": false }`;

  try {
    const message = await anthropic.messages.create({
      model: 'claude-sonnet-5', // same model as /api/diagnose
      max_tokens: 4000,
      messages: [{ role: 'user', content: prompt }],
    });
    const raw = message.content.find(block => block.type === 'text')?.text ?? '';
    const result = JSON.parse(raw.replace(/^```(?:json)?\s*/i, '').replace(/\s*```\s*$/i, '').trim());
    if (!result.known || !isDays(result.watering_frequency_days) || !isDays(result.feeding_frequency_days)) {
      return NextResponse.json({ known: false });
    }
    return NextResponse.json({
      known: true,
      watering_frequency_days: result.watering_frequency_days,
      feeding_frequency_days: result.feeding_frequency_days,
    });
  } catch (err) {
    console.error('Schedule suggestion failed:', err);
    return NextResponse.json({ error: 'Could not suggest a schedule' }, { status: 502 });
  }
}
