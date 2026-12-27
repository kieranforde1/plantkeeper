import { NextRequest, NextResponse } from 'next/server';
import { anthropic } from '@/lib/claude';
import { isOwnPhotoUrl } from '@/lib/photo-url';

export async function POST(req: NextRequest) {
  const { imageUrl, plantName, commonName, scientificName, symptoms } = await req.json();
  if (!isOwnPhotoUrl(imageUrl)) return NextResponse.json({ error: 'Invalid photo address' }, { status: 400 });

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
  const symptomsText: string | undefined = typeof symptoms === 'string' ? symptoms.trim() : undefined;

  const prompt = `You are a plant health expert. Examine this photo of ${plantInfo} and diagnose its health.
${symptomsText ? `\nThe owner describes the following suspected problem(s): "${symptomsText}"\nTake this into account alongside what you see in the photo — confirm, correct, or reassure as appropriate.\n` : ''}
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
      // No "always latest Sonnet" alias exists in the API - update this string
      // by hand when Anthropic ships a newer Sonnet.
      model: 'claude-sonnet-5',
      max_tokens: 8000,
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

    // Sonnet 5 thinks by default, so the text isn't always the first block.
    const raw = message.content.find(block => block.type === 'text')?.text ?? '';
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
