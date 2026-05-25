import { NextResponse } from 'next/server';
import Anthropic from '@anthropic-ai/sdk';
import { getBaseResume, getTaglineRegenPrompt } from '@/lib/resume-context';

const anthropic = new Anthropic({
  apiKey: process.env.ANTHROPIC_API_KEY,
});

function extractJson(text) {
  const match = text.match(/```json\s*([\s\S]*?)\s*```/);
  if (match) {
    return match[1].trim();
  }
  const firstBrace = text.indexOf('{');
  const lastBrace = text.lastIndexOf('}');
  if (firstBrace !== -1 && lastBrace !== -1 && lastBrace > firstBrace) {
    return text.substring(firstBrace, lastBrace + 1).trim();
  }
  return text.trim();
}

export async function POST(req) {
  try {
    const { base_tagline, selected_keywords } = await req.json();

    if (!selected_keywords) {
      return NextResponse.json({ error: 'Selected keywords are required' }, { status: 400 });
    }

    const baseResume = getBaseResume();
    const systemPrompt = getTaglineRegenPrompt();

    // Prepare user prompt
    const userPrompt = `
Current Tagline:
${base_tagline || 'N/A'}

Selected Keywords:
${selected_keywords.join(', ')}

Candidate Base Resume (for capabilities context):
${JSON.stringify(baseResume, null, 2)}
`;

    const claudeRes = await anthropic.messages.create({
      model: 'claude-haiku-4-5',
      max_tokens: 4000,
      system: systemPrompt,
      messages: [
        {
          role: 'user',
          content: userPrompt
        }
      ]
    });

    const outputText = claudeRes.content[0].text.trim();

    let parsed;
    try {
      const jsonStr = extractJson(outputText);
      parsed = JSON.parse(jsonStr);
    } catch (parseError) {
      return NextResponse.json({ error: `Failed to parse Claude tagline output as JSON. Output: ${outputText}` }, { status: 500 });
    }

    // Helper to count words (hyphenated count as separate words)
    const countWords = (str) => {
      const cleaned = str.replace(/\|/g, ' ').replace(/-/g, ' ');
      return cleaned.trim().split(/\s+/).filter(Boolean).length;
    };

    // Post-process the tagline to enforce 10 words maximum (dropping extra keywords)
    if (parsed && parsed.tagline) {
      const segments = parsed.tagline.split('|').map(s => s.trim()).filter(Boolean);
      const keptSegments = [];
      let currentWordCount = 0;

      for (const segment of segments) {
        const segmentWordCount = countWords(segment);
        if (currentWordCount + segmentWordCount <= 10) {
          keptSegments.push(segment);
          currentWordCount += segmentWordCount;
        } else {
          // Drop all subsequent keywords that exceed the maximum limit
          break;
        }
      }

      if (keptSegments.length > 0) {
        parsed.tagline = keptSegments.join(' | ');
      }
      
      console.log(`[Tagline Regen] Final tagline: "${parsed.tagline}" (Word count: ${countWords(parsed.tagline)})`);
    }

    return NextResponse.json(parsed);

  } catch (error) {
    console.error('Error regenerating tagline:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
