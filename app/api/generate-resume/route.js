import { NextResponse } from 'next/server';
import Anthropic from '@anthropic-ai/sdk';
import { getBaseResume, getMasterPrompt } from '@/lib/resume-context';

const anthropic = new Anthropic({
  apiKey: process.env.ANTHROPIC_API_KEY,
});

function parseMarkdownBullet(bulletStr) {
  const boldPhrases = [];
  const regex = /\*\*(.*?)\*\*/g;
  let match;
  while ((match = regex.exec(bulletStr)) !== null) {
    boldPhrases.push(match[1]);
  }
  const plainText = bulletStr.replace(/\*\*/g, '');
  return {
    text: plainText,
    bold_phrases: boldPhrases
  };
}

function parseSkills(skillsVal) {
  if (!skillsVal) return [];
  if (Array.isArray(skillsVal)) {
    return skillsVal.map(s => s.trim()).filter(Boolean);
  }
  if (typeof skillsVal === 'string') {
    return skillsVal.split(/[|,\n]/).map(s => s.trim()).filter(Boolean);
  }
  return [];
}

function categorizeSkill(skill) {
  const s = skill.toLowerCase();
  
  const tools = [
    'ats', 'applicant tracking', 'linkedin recruiter', 'naukri', 'tableau', 'lms', 
    'cornerstone', 'excel', 'workday', 'sap', 'greenhouse', 'bamboo', 'zoho',
    'software', 'platform', 'tool', 'system', 'database', 'ai tools', 'artificial intelligence'
  ];
  if (tools.some(t => s.includes(t))) {
    return 'technical_tools';
  }
  
  const hrOps = [
    'compliance', 'audit', 'regulatory', 'onboarding', 'pre-boarding', 'metrics', 
    'analytics', 'headcount planning', 'process optimization', 'workflow', 
    'funnel management', 'stakeholder', 'vendor', 'reporting', 'governance', 
    'branding', 'hris', 'operations'
  ];
  if (hrOps.some(o => s.includes(o))) {
    return 'hr_operations';
  }
  
  return 'talent_acquisition';
}

function isValidSkill(skill) {
  if (!skill) return false;
  const s = skill.trim().toLowerCase();
  
  // Rule 4: Reject metrics, outcomes, or candidate feedback
  if (/\d/.test(s) || s.includes('%') || s.includes('+')) return false;
  if (
    s.includes('satisfaction') || 
    s.includes('reduction') || 
    s.includes('improvement') || 
    s.includes('turnaround') || 
    s.includes('outcomes') ||
    s.includes('metrics') && !s.includes('reporting') && !s.includes('analytics')
  ) {
    return false;
  }
  
  // Banned lists:
  // Role labels
  const roleLabels = [
    'talent acquisition manager', 'recruiter', 'hr business partner', 
    'people manager', 'learning operations analyst', 'hr executive', 
    'hr trainee'
  ];
  if (roleLabels.includes(s) || s.endsWith(' analyst') || s.endsWith(' specialist') || s.endsWith(' manager') || s.endsWith(' executive') || s.endsWith(' partner')) {
    return false;
  }
  
  // Mindsets/traits
  const traits = [
    'continuous improvement', 'cross-functional', 'knowledge sharing', 
    'distributed teams', 'leadership', 'strategic thinking', 'problem solving', 
    'communication', 'team player', 'time management', 'active listening',
    'collaboration', 'adaptability'
  ];
  if (traits.some(t => s.includes(t))) return false;
  
  // Vague descriptors & jargon
  const vague = [
    'talent strategy', 'human resources', 'people management', 'workforce optimisation', 
    'recruitment operations', 'hiring strategy', 'embedded domain hiring', 'domain hiring'
  ];
  if (vague.some(v => s === v || s.includes(v))) return false;
  
  // Responsibility phrases
  const responsibilityPhrases = [
    'managing candidates', 'working with', 'coordinating interviews', 'candidate communications',
    'handling candidates', 'screening resumes', 'sourcing candidates'
  ];
  if (responsibilityPhrases.some(r => s.includes(r))) return false;
  
  return true;
}

function getOpeningVerb(bulletStr) {
  if (!bulletStr) return '';
  const clean = bulletStr.replace(/\*\*/g, '').trim();
  const firstWord = clean.split(/\s+/)[0];
  if (!firstWord) return '';
  return firstWord.replace(/[^a-zA-Z]/g, '').toLowerCase();
}

function checkDuplicates(experience) {
  if (!experience) return null;
  const duplicates = {};
  for (const employer in experience) {
    const bullets = experience[employer];
    if (!Array.isArray(bullets)) continue;
    const verbsSeen = new Set();
    const dups = [];
    for (const b of bullets) {
      const text = typeof b === 'string' ? b : (b.bullet || b.text || '');
      const verb = getOpeningVerb(text);
      if (verb) {
        if (verbsSeen.has(verb)) {
          dups.push(verb);
        } else {
          verbsSeen.add(verb);
        }
      }
    }
    if (dups.length > 0) {
      duplicates[employer] = dups;
    }
  }
  return Object.keys(duplicates).length > 0 ? duplicates : null;
}

function hasMetric(bulletText) {
  if (!bulletText) return false;
  // 1. Numeric metric (e.g. 50+, 95%+, 15%, etc.)
  const numericRegex = /\d+(%|\+)/;
  if (numericRegex.test(bulletText)) return true;

  // 2. Conservative qualitative metrics
  const lower = bulletText.toLowerCase();
  const qualitativeIndicators = [
    'decision consistency', 'evaluation quality', 'calibration sessions',
    'process cycle time', 'turnaround for', 'time-to-fill',
    'candidate readiness', 'sourcing speed', 'vendor delivery consistency',
    'partnership quality', 'delivery standards', 'audit readiness',
    'regulatory compliance', 'zero audit exceptions', 'recruiter efficiency',
    'pipeline visibility', 'data-driven hiring decisions'
  ];
  return qualitativeIndicators.some(indicator => lower.includes(indicator));
}

function checkMissingMetrics(experience) {
  if (!experience) return null;
  const missing = {};
  for (const employer in experience) {
    const bullets = experience[employer];
    if (!Array.isArray(bullets)) continue;
    const indexes = [];
    for (let i = 0; i < bullets.length; i++) {
      const text = typeof bullets[i] === 'string' ? bullets[i] : (bullets[i].bullet || bullets[i].text || '');
      if (!hasMetric(text)) {
        indexes.push(i);
      }
    }
    if (indexes.length > 0) {
      missing[employer] = indexes;
    }
  }
  return Object.keys(missing).length > 0 ? missing : null;
}

function checkMetricRepetitions(experience) {
  if (!experience) return null;
  const repetitions = {};
  
  const explicitMetrics = {
    jumbotail: ['50+', '95%', '500+'],
    deloitte: ['15%'],
    aditya_birla: ['100+', '60+', '40+', '25%', '95%'],
    tata_steel: ['20%', '8+']
  };

  for (const employer in explicitMetrics) {
    const bullets = experience[employer];
    if (!Array.isArray(bullets)) continue;

    const metricsToSearch = explicitMetrics[employer];
    const metricCounts = {};

    for (const b of bullets) {
      const text = typeof b === 'string' ? b : (b.bullet || b.text || '');
      
      metricsToSearch.forEach(metric => {
        if (text.includes(metric)) {
          metricCounts[metric] = (metricCounts[metric] || 0) + 1;
        }
      });
    }

    const dups = [];
    for (const metric in metricCounts) {
      if (metricCounts[metric] > 1) {
        dups.push(metric);
      }
    }

    if (dups.length > 0) {
      repetitions[employer] = dups;
    }
  }

  return Object.keys(repetitions).length > 0 ? repetitions : null;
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
    const { selected_keywords, jd_title, jd_company, jd_body } = await req.json();

    if (!selected_keywords) {
      return NextResponse.json({ error: 'Selected keywords are required' }, { status: 400 });
    }

    const baseResume = getBaseResume();
    const systemPrompt = getMasterPrompt();

    // Prepare user prompt
    const userPrompt = `
Selected Keywords:
${selected_keywords.join(', ')}

Job Metadata:
Title: ${jd_title || 'N/A'}
Company: ${jd_company || 'N/A'}

Job Description:
${jd_body || 'N/A'}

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
      return NextResponse.json({ error: `Failed to parse Claude resume output as JSON. Output: ${outputText}` }, { status: 500 });
    }

    // Post-processing validation: Ensure NO DUPLICATE OPENING VERBS, NO MISSING METRICS, and NO REPETITIVE EXPLICIT METRICS per employer section
    try {
      const duplicateReport = checkDuplicates(parsed.experience);
      const missingReport = checkMissingMetrics(parsed.experience);
      const repetitionReport = checkMetricRepetitions(parsed.experience);

      if (duplicateReport || missingReport || repetitionReport) {
        console.log('Validation issues found in experience. Duplicates:', duplicateReport, 'Missing metrics:', missingReport, 'Repetitions:', repetitionReport);
        
        let issueDescription = '';
        if (duplicateReport) {
          issueDescription += `1. DUPLICATE OPENING VERBS: Under each employer, every bullet MUST start with a DIFFERENT action verb.
Duplicates found: ${JSON.stringify(duplicateReport, null, 2)}
Please change the starting verb or phrasing of duplicate bullets to make them unique. Do NOT change metrics, bolding, keywords, or meaning.\n\n`;
        }
        if (missingReport) {
          issueDescription += `2. MISSING MANDATORY METRICS: Every single experience bullet MUST contain at least one outcome metric (e.g. 50+, 95%+, 15%, 20%, 100+, 60+, 40+, 25+, 8+, etc.) directly from Shreya's BASE_RESUME, or a defensible conservative metric (e.g., improved hiring manager decision consistency, streamlined recruitment workflows, reduced process cycle time, optimized ATS workflows, etc.).
Missing metrics found in these bullets: ${JSON.stringify(missingReport, null, 2)}
To fix this, you must rewrite these specific bullets to integrate one of the verified metrics from the SAME employer in the BASE_RESUME:
- Jumbotail: associate/integrate '50+ simultaneous requisitions', '95%+ candidate satisfaction', or '500+ store expansion'.
- Deloitte: associate/integrate '15% learning outcomes improvement'.
- Aditya Birla: associate/integrate '100+ resumes', '60+ interviews', '40+ candidates', '25+ new hires', or '95% on-time execution'.
- Tata Steel: associate/integrate '20% time-to-fill reduction' or '8+ job descriptions'.
Alternatively, if no direct metric fits, you can use a conservative, defensible metric derived from the keyword context (e.g., 'improved hiring manager decision consistency', 'reducing process cycle time', 'optimized ATS workflows', 'regulatory compliance with zero audit exceptions', etc.).
Do NOT invent arbitrary new numbers. Rewrite the sentences to naturally include a valid metric from the base resume or a defensible conservative metric.\n\n`;
        }
        if (repetitionReport) {
          issueDescription += `3. REPETITIVE EXPLICIT METRICS: Each explicit metric from Shreya's BASE_RESUME can appear in AT MOST ONE bullet per employer. Under the same employer, you must not repeat any of the explicit base resume metrics. Other bullets in the same employer section must use conservative inferred metrics.
Repetitions found: ${JSON.stringify(repetitionReport, null, 2)}
Please change the repeated metrics in these bullets to use defensible conservative metrics (e.g., 'improved hiring manager decision consistency', 'streamlined recruitment workflows', 'reducing process cycle time', 'optimized ATS workflows', etc.) instead of repeating the same explicit base resume metric.\n\n`;
        }

        const fixPrompt = `
You are an expert resume editor. In the generated resume experience section, there are some validation issues.

Here is the current experience JSON:
${JSON.stringify(parsed.experience, null, 2)}

Issues to fix:
${issueDescription}

Please correct the experience section to solve all the issues above. Keep all formatting, inline bolding, keywords, and general meanings.

Return ONLY the corrected "experience" JSON block. No markdown wrapper, no other keys, no preamble. Follow the exact same JSON format:
{
  "jumbotail": [
    { "bullet": "string with **inline bold**" }
  ],
  "deloitte": [
    ...
  ],
  "aditya_birla": [
    ...
  ],
  "tata_steel": [
    ...
  ]
}
`;

        const fixRes = await anthropic.messages.create({
          model: 'claude-haiku-4-5',
          max_tokens: 2000,
          system: 'You are a precise JSON corrector. You only return valid JSON. Do not include markdown codeblock tags or explanations.',
          messages: [
            {
              role: 'user',
              content: fixPrompt
            }
          ]
        });

        const fixText = fixRes.content[0].text.trim();
        const jsonStr = extractJson(fixText);
        const fixedExperience = JSON.parse(jsonStr);
        if (fixedExperience && typeof fixedExperience === 'object') {
          parsed.experience = fixedExperience;
          console.log('Successfully corrected experience section (duplicates / missing metrics) via API post-processing.');
        }
      }
    } catch (fixError) {
      console.error('Error during automatic experience correcting/fixing step:', fixError);
    }

    // Now, merge parsed Claude output with the base resume to construct full ResumeJSON
    const talentAcquisition = parseSkills(parsed.skills?.talent_acquisition).filter(isValidSkill);
    const hrOperations = parseSkills(parsed.skills?.hr_operations).filter(isValidSkill);
    const technicalTools = parseSkills(parsed.skills?.technical_tools).filter(isValidSkill);

    // Guardrail: Ensure every selected keyword is present in the resume.
    // If a keyword is not found in summary, experience bullets, or existing skills list, append it to the appropriate skills category.
    const allResumeText = [
      parsed.summary || '',
      ...Object.values(parsed.experience || {}).flatMap(bullets => 
        bullets.map(b => typeof b === 'string' ? b : (b.bullet || b.text || ''))
      )
    ].join(' ').toLowerCase();

    if (Array.isArray(selected_keywords)) {
      selected_keywords.forEach(kw => {
        if (!kw) return;
        const kwLower = kw.toLowerCase();
        
        // Check if it's in the text already (summary or experience)
        const inText = allResumeText.includes(kwLower);
        
        // Check if it's in any skill category
        const inSkills = [
          ...talentAcquisition,
          ...hrOperations,
          ...technicalTools
        ].some(s => s.toLowerCase().includes(kwLower) || kwLower.includes(s.toLowerCase()));

        if (!inText && !inSkills && isValidSkill(kw)) {
          // Find category to append
          const category = categorizeSkill(kw);
          if (category === 'technical_tools') {
            technicalTools.push(kw);
          } else if (category === 'hr_operations') {
            hrOperations.push(kw);
          } else {
            talentAcquisition.push(kw);
          }
        }
      });
    }

    const fullResume = {
      meta: {
        jd_title: jd_title || parsed.job_title || '',
        jd_company: jd_company || '',
        generated_at: new Date().toISOString()
      },
      candidate: {
        name: baseResume.candidate.name,
        tagline: baseResume.candidate.tagline,
        // Defensively flatten contact details to fit spec schema while keeping base details
        email: baseResume.candidate.contact.email,
        phone: baseResume.candidate.contact.phone,
        location: baseResume.candidate.contact.location,
        linkedin: baseResume.candidate.contact.linkedin,
        linkedin_url: baseResume.candidate.contact.linkedin_url,
        // Keep contact object as well for backward compatibility
        contact: baseResume.candidate.contact
      },
      summary: parsed.summary,
      skills: {
        talent_acquisition: talentAcquisition,
        hr_operations: hrOperations,
        technical_tools: technicalTools
      },
      experience: baseResume.experience.map(exp => {
        const key = exp.id;
        const claudeBullets = parsed.experience[key];
        
        let displayBullets = exp.bullets; // Default fallback to base bullets
        if (claudeBullets && Array.isArray(claudeBullets)) {
          displayBullets = claudeBullets.map(b => parseMarkdownBullet(b.bullet || b));
        }

        let title = exp.title;
        // Deloitte role title includes "(Contract)" marker
        if (exp.id === 'deloitte' && !title.toLowerCase().includes('(contract)')) {
          title = `${title} (Contract)`;
        }

        return {
          id: exp.id,
          title: title,
          contract: exp.contract,
          company: exp.company,
          location: exp.location,
          start: exp.start,
          end: exp.end,
          bullets: displayBullets
        };
      }),
      education: baseResume.education,
      keyword_coverage_report: parsed.keyword_coverage_report || null
    };

    return NextResponse.json({ resume: fullResume });

  } catch (error) {
    console.error('Error generating resume:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
