import { NextResponse } from 'next/server';
import Anthropic from '@anthropic-ai/sdk';

const anthropic = new Anthropic({
  apiKey: process.env.ANTHROPIC_API_KEY,
});

export async function POST(req) {
  try {
    const { job_title, company, top_keywords } = await req.json();

    const systemPrompt = `You are a LinkedIn networking expert. Generate ONE polished cold outreach message for seeking a referral to a specific job.

Rules:
- Keep name as "_____" (user fills in on LinkedIn)
- Include exact job title and company provided
- Reference 1-2 keywords from the list (pick most relevant)
- MUST be exactly 180 characters or under (including spaces)
- Professional but conversational tone
- No emojis, links, or special characters
- Structure: "Hi _____! I found the [Job Title] role at [Company] which resonates with my experience in [Key Skill]. Would you consider referring me?"

Output ONLY the message text. No explanation.`;

    const userMessage = `Job Title: ${job_title}
Company: ${company}
Top Keywords: ${top_keywords.join(', ')}

Generate the referral message (max 180 characters).`;

    const claudeRes = await anthropic.messages.create({
      model: 'claude-haiku-4-5',
      max_tokens: 500,
      system: systemPrompt,
      messages: [
        {
          role: 'user',
          content: userMessage
        }
      ]
    });

    const message = claudeRes.content[0].text.trim();

    return NextResponse.json({
      message: message,
      character_count: message.length,
      status: 'success'
    });
  } catch (error) {
    console.error('Error generating LinkedIn message:', error);
    return NextResponse.json({
      error: error.message,
      status: 'failed'
    }, { status: 500 });
  }
}
