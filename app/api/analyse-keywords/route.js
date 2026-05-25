import { NextResponse } from 'next/server';
import Anthropic from '@anthropic-ai/sdk';
import { getBaseResume, getJDAnalysisPrompt } from '@/lib/resume-context';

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
    const { jd_body, jd_title, jd_company, jd_location } = await req.json();
    
    if (!jd_body) {
      return NextResponse.json({ error: 'Job description body is required' }, { status: 400 });
    }

    const baseResume = getBaseResume();
    const systemPrompt = getJDAnalysisPrompt();

    // Prepare user prompt
    const userPrompt = `
Job Metadata:
Title: ${jd_title || 'N/A'}
Company: ${jd_company || 'N/A'}
Location: ${jd_location || 'N/A'}

Job Description:
${jd_body}

Candidate Base Resume:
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
      return NextResponse.json({ error: `Failed to parse Claude analysis output as JSON. Output: ${outputText}` }, { status: 500 });
    }

    const responseData = {
      jd_metadata: {
        job_title: parsed.job_title || jd_title,
        company: parsed.company || jd_company,
        location: parsed.location || jd_location || ''
      },
      tier1: parsed.high_confidence || [],
      tier2: parsed.possible_fit || [],
      no_evidence: parsed.no_evidence || []
    };

    return NextResponse.json(responseData);

  } catch (error) {
    console.error('Error in analyse-keywords:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
