import { NextRequest, NextResponse } from 'next/server';
import { anthropic } from '@/lib/claude';

export async function POST(req: NextRequest) {
  const { imageUrl, plantName, commonName, scientificName } = await req.json();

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
    return NextResponse.json(
      { error: `Could not load image: ${err instanceof Error ? err.message : String(err)}` },
      { status: 400 }
    );
  }

  const validMediaTypes = ['image/jpeg', 'image/png', 'image/gif', 'image/webp'];
  const safeMediaType = validMediaTypes.includes(mediaType) ? mediaType : 'image/jpeg';

  const plantInfo = [commonName || plantName, scientificName].filter(Boolean).join(' / ');

  const prompt = `You are a plant health expert. Examine this photo of ${plantInfo} and diagnose its health.

Return ONLY a valid JSON object with exactly these fields:
{
  "overall": "healthy" | "concerning" | "critical",
  "summary": string,
  "issues": [{ "name": string, "description": string, "severity": "low" | "medium" | "high" }],
  "recommendations": string[]
}

If the image is too unclear to assess, return:
{ "overall": "unclear", "summary": "Could not assess plant health from this image.", "issues": [], "recommendations": [] }`;

  try {
    const message = await anthropic.messages.create({
      model: 'claude-sonnet-4-6',
      max_tokens: 1024,
      messages: [{
        role: 'user',
        content: [
          {
            type: 'image',
            source: { type: 'base64', media_type: safeMediaType as 'image/jpeg' | 'image/png' | 'image/gif' | 'image/webp', data: imageData },
          },
          { type: 'text', text: prompt },
        ],
      }],
    });

    const raw = message.content[0].type === 'text' ? message.content[0].text : '';
    const text = raw.replace(/^```(?:json)?\s*/i, '').replace(/\s*```\s*$/i, '').trim();
    try {
      return NextResponse.json(JSON.parse(text));
    } catch {
      return NextResponse.json({ error: 'parse error' }, { status: 500 });
    }
  } catch (err) {
    return NextResponse.json(
      { error: `AI error: ${err instanceof Error ? err.message : String(err)}` },
      { status: 502 }
    );
  }
}
