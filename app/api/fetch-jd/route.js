import { NextResponse } from 'next/server';
import Anthropic from '@anthropic-ai/sdk';

const anthropic = new Anthropic({
  apiKey: process.env.ANTHROPIC_API_KEY,
});

function htmlToText(html) {
  // Remove script and style tags
  let text = html.replace(/<(script|style)\b[^>]*>([\s\S]*?)<\/\1>/gi, '');
  // Remove HTML comments
  text = text.replace(/<!--[\s\S]*?-->/g, '');
  // Replace tags with space
  text = text.replace(/<\/?[a-z][a-z0-9]*\b[^>]*>/gi, ' ');
  // Decode HTML entities
  text = text
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'");
  // Collapse whitespace
  text = text.replace(/\s+/g, ' ').trim();
  return text;
}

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
    const { url } = await req.json();
    if (!url) {
      return NextResponse.json({ error: 'URL is required' }, { status: 400 });
    }

    const res = await fetch(url, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36',
      },
    });

    if (!res.ok) {
      return NextResponse.json({ error: `Failed to fetch page. Status: ${res.status}` }, { status: 400 });
    }

    const html = await res.text();
    const cleanText = htmlToText(html);

    if (!cleanText || cleanText.length < 100) {
      return NextResponse.json({ error: 'Webpage contains insufficient text content' }, { status: 400 });
    }

    // Call Claude to extract job information
    const claudeRes = await anthropic.messages.create({
      model: 'claude-haiku-4-5',
      max_tokens: 4000,
      system: 'You are a job description extraction assistant. Analyze the scraped text from a webpage, verify if it is a job description, and extract key details. If it is NOT a job posting, return a JSON with an "error" field explaining why. If it IS a job posting, return a JSON containing title, company, location, and a cleaned-up body of the job description (omitting generic site headers, footers, and menus). Response MUST be valid JSON only, without any markdown code block wrapper or extra text.',
      messages: [
        {
          role: 'user',
          content: `Verify and extract job description from the following webpage content:
---
${cleanText.substring(0, 15000)}
---
Return JSON in format:
{
  "title": "extracted job title",
  "company": "extracted company name",
  "location": "extracted location",
  "body": "cleaned job description text",
  "error": null
}
or if not a job posting:
{
  "error": "The provided webpage does not appear to be a job posting."
}`,
        },
      ],
    });

    const outputText = claudeRes.content[0].text.trim();
    
    let extracted;
    try {
      const jsonStr = extractJson(outputText);
      extracted = JSON.parse(jsonStr);
    } catch (parseError) {
      return NextResponse.json({ error: `Failed to parse Claude output as JSON. Output: ${outputText}` }, { status: 500 });
    }

    if (extracted.error) {
      return NextResponse.json({ error: extracted.error }, { status: 400 });
    }

    return NextResponse.json(extracted);

  } catch (error) {
    console.error('Error fetching/parsing JD:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
