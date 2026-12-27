import { NextRequest, NextResponse } from 'next/server';
import { anthropic } from '@/lib/claude';
import { isOwnPhotoUrl } from '@/lib/photo-url';

const IDENTIFY_PROMPT = `You are a plant identification expert. Examine this image and identify the plant.
Return ONLY a valid JSON object — no markdown, no prose, just raw JSON — with exactly these fields:
{
  "identified": true,
  "confidence": "high" | "medium" | "low",
  "common_name": string,
  "scientific_name": string,
  "watering_frequency_days": number,
  "feeding_frequency_days": number,
  "feed_type": string,
  "light_requirement": "full sun" | "bright indirect" | "medium indirect" | "low light",
  "humidity_preference": "low" | "medium" | "high",
  "temperature_min_c": number,
  "temperature_max_c": number,
  "difficulty": "easy" | "moderate" | "expert",
  "toxicity": "non-toxic" | "toxic to pets" | "toxic to pets and children",
  "positioning_notes": string,
  "repotting_notes": string,
  "seasonal_notes": string,
  "common_problems": string[],
  "watering_group_suggestion": "daily" | "twice-weekly" | "weekly" | "bi-weekly" | "monthly"
}
If you cannot identify the plant, return:
{ "identified": false, "reason": "brief explanation" }`;

export async function POST(req: NextRequest) {
  const { imageUrl } = await req.json();
  if (!isOwnPhotoUrl(imageUrl)) return NextResponse.json({ identified: false, reason: 'Invalid photo address' }, { status: 400 });

  let imageData: string;
  let mediaType = 'image/jpeg';
  try {
    const res = await fetch(imageUrl);
    if (!res.ok) throw new Error(`Image fetch returned ${res.status}`);
    const contentType = res.headers.get('content-type') ?? 'image/jpeg';
    mediaType = contentType.split(';')[0];
    const buffer = await res.arrayBuffer();
    imageData = Buffer.from(buffer).toString('base64');
  } catch (err) {
    return NextResponse.json({ identified: false, reason: `Could not load image: ${err instanceof Error ? err.message : String(err)}` });
  }

  const validMediaTypes = ['image/jpeg', 'image/png', 'image/gif', 'image/webp'];
  const safeMediaType = validMediaTypes.includes(mediaType) ? mediaType : 'image/jpeg';

  try {
    const message = await anthropic.messages.create({
      model: 'claude-sonnet-4-6',
      max_tokens: 1024,
      messages: [
        {
          role: 'user',
          content: [
            {
              type: 'image',
              source: { type: 'base64', media_type: safeMediaType as 'image/jpeg' | 'image/png' | 'image/gif' | 'image/webp', data: imageData },
            },
            { type: 'text', text: IDENTIFY_PROMPT },
          ],
        },
      ],
    });

    const raw = message.content[0].type === 'text' ? message.content[0].text : '';
    const text = raw.replace(/^```(?:json)?\s*/i, '').replace(/\s*```\s*$/i, '').trim();
    try {
      const result = JSON.parse(text);
      return NextResponse.json(result);
    } catch {
      return NextResponse.json({ identified: false, reason: 'parse error' });
    }
  } catch (err) {
    return NextResponse.json({ identified: false, reason: `AI error: ${err instanceof Error ? err.message : String(err)}` });
  }
}
