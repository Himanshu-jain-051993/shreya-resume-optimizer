# Step 2B — Keyword Evidence Display & Confirmation Gate

## Note

This spec covers Step 2B (Keyword Review Breakdown) and Step 2C (Confirmation Gate). If Antigravity already implemented these, review them against this spec. If not implemented yet, use this spec.

---

## Step 2B: Keyword Evidence Display (After Keyword Checkbox Selection)

**Trigger:** Shreya checks/unchecks keywords in Step 2 keyword selection screen

**New section appears below checkboxes:**

```
KEYWORD DETAILS & REASONING
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

HIGH COMPATIBILITY (10 keywords)

✅ Full-Cycle Recruitment (Auto-selected)
   Evidence in resume: "Managed end-to-end recruitment across 50+ 
   simultaneous requisitions... intake briefing through offer rollout 
   and onboarding"

✅ Competency-Based Interviewing (Auto-selected)
   Evidence in resume: "Conducted 50+ competency-based behavioral interviews 
   using structured evaluation frameworks"

✅ ATS (Auto-selected)
   Evidence in resume: "managing the complete lifecycle through ATS management" 
   and "Maintained real-time candidate pipeline tracking through ATS"

✅ Talent Pipeline Development (Auto-selected)
   Evidence in resume: "Built proactive talent pipelines through talent mapping 
   and passive candidate sourcing"

✅ Boolean Search (Auto-selected)
   Evidence in resume: "Led non-technical B2B and B2C recruitment... via Boolean 
   search on LinkedIn Recruiter and Naukri"

✅ Time-to-Fill Optimization (Auto-selected)
   Evidence in resume: "Achieved 20% reduction in time-to-fill through process 
   optimisation" (Tata Steel)

✅ Recruitment Metrics & Reporting (Auto-selected)
   Evidence in resume: "Maintaining real-time candidate pipeline tracking through ATS, 
   delivering weekly recruitment metrics and hiring progress dashboards"

✅ Process Standardization (Auto-selected)
   Evidence in resume: "executing process standardization across intake, interviewing, 
   and offer workflows" (Jumbotail)

✅ Hiring Manager Enablement (Auto-selected)
   Evidence in resume: "Enabled hiring managers through role intake briefings, job 
   scoping, and evaluation calibration"

✅ Employer Branding (Auto-selected)
   Evidence in resume: "Drafted 8+ comprehensive job descriptions aligned with 
   competency frameworks and employer branding standards"

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

LOW COMPATIBILITY (1 keyword)

⚠️  TA Program Management (You selected)
   Reasoning: Shreya is specialist-level (2 years TA). This keyword requires 
   program-level experience (managing teams, building operating models, global scope). 
   Shreya has NOT done this. Including this keyword stretches her experience 
   upward toward a manager/director track. Use only if you want to signal 
   career aspiration toward management roles.

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

NO EVIDENCE / UNSELECTED (2 keywords)

❌ Workday
   Why not in resume: Shreya uses LinkedIn Recruiter, Naukri, and ATS systems. 
   No mention of Workday (specific HR platform). Cannot claim experience with 
   tools not in resume.

❌ Diversity & DEI
   Why not in resume: No mention of diversity initiatives, DEI programs, or 
   diversity hiring in Shreya's resume. Cannot claim experience without evidence.
```

**Expandable sections:** User can click to expand/collapse each keyword section

**Data source:** 
- HIGH COMPATIBILITY keywords come from JD_ANALYSIS_PROMPT output (`tier1[]` array)
- Each keyword has corresponding evidence sentence extracted from BASE_RESUME
- LOW COMPATIBILITY keywords have reasoning statement explaining why weaker
- NO EVIDENCE keywords have explanation of why not in resume

---

## Step 2C: Confirmation Gate (Before Proceeding to Generator)

**Trigger:** After Shreya finishes reviewing keywords in Step 2B, she clicks [Proceed to Generator]

**Gate shows:**

```
CONFIRM KEYWORD SELECTION
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

You have selected 11 keywords for integration into your resume.
These keywords will be used to tailor your resume content and skills section.

SELECTED KEYWORDS (Read-only summary):

HIGH COMPATIBILITY (Auto-selected, ready to use):
✅ Full-Cycle Recruitment
✅ Competency-Based Interviewing
✅ ATS Management
✅ Talent Pipeline Development
✅ Boolean Search
✅ Time-to-Fill Optimization
✅ Recruitment Metrics & Reporting
✅ Process Standardization
✅ Hiring Manager Enablement
✅ Employer Branding

LOW COMPATIBILITY (You selected, will stretch):
⚠️  TA Program Management

KEYWORDS NOT SELECTED (Will NOT appear in resume):
❌ Workday
❌ Diversity & DEI

If you want to adjust your selection, [Go Back & Edit]
Otherwise, proceed to resume generation.

[Confirm & Generate Resume] [Go Back & Edit]
```

**Button behaviors:**
- **[Confirm & Generate Resume]** → Calls `/api/generate-resume` with selected_keywords
- **[Go Back & Edit]** → Returns to Step 2 keyword selection screen

**Data to display:**
- All selected_keywords grouped by compatibility tier
- All unselected keywords (missed, no evidence) grouped and labeled as "will NOT appear"
- Clear indication of what will and won't be in the resume

---

## Integration with Existing Step 2

**Current Step 2 flow:**
1. Shreya sees keyword checkboxes (HIGH auto-checked, LOW unchecked, NO EVIDENCE muted)
2. She checks/unchecks keywords

**New Step 2 flow:**
1. Shreya sees keyword checkboxes (as before)
2. **[NEW]** Step 2B section appears showing evidence for each keyword
3. She can expand/collapse keyword sections to review reasoning
4. After reviewing, she clicks [Proceed]
5. **[NEW]** Step 2C confirmation gate appears
6. She reviews final selection one more time
7. Click [Confirm & Generate Resume]
8. Proceed to Step 3

---

## Data Source: JD Analysis Output

The `/api/analyse-keywords` endpoint returns:

```json
{
  "jd_metadata": { "title": "...", "company": "..." },
  "tier1": [
    {
      "keyword": "Full-Cycle Recruitment",
      "evidence_from_jd": "design and manage programs that make hiring predictable, consistent, and efficient",
      "evidence_from_resume": "Managed end-to-end recruitment across 50+ simultaneous requisitions... intake briefing through offer rollout and onboarding"
    },
    ...
  ],
  "tier2": [
    {
      "keyword": "TA Program Management",
      "reasoning": "Shreya is specialist-level (2 years). This keyword requires program-level scope (12-15+ years). Including it signals career aspiration toward management."
    },
    ...
  ],
  "no_evidence": [
    {
      "keyword": "Workday",
      "why_not_in_resume": "Shreya uses LinkedIn Recruiter, Naukri, ATS systems. No mention of Workday."
    },
    ...
  ]
}
```

**Step 2B must populate from these fields:**
- `tier1[].evidence_from_resume` → Display under each HIGH COMPATIBILITY keyword
- `tier2[].reasoning` → Display under each LOW COMPATIBILITY keyword
- `no_evidence[].why_not_in_resume` → Display under UNSELECTED keywords

---

## Implementation Checklist

- [ ] Step 2B: Keyword Evidence Display section (below checkboxes, expandable)
- [ ] Each HIGH COMPATIBILITY keyword shows evidence sentence from BASE_RESUME
- [ ] Each LOW COMPATIBILITY keyword shows reasoning (why it's weaker)
- [ ] Each NO EVIDENCE keyword shows explanation (why not in resume)
- [ ] Step 2C: Confirmation Gate (after [Proceed] click)
- [ ] Gate shows selected keywords grouped by compatibility
- [ ] Gate shows unselected keywords grouped
- [ ] [Confirm & Generate Resume] calls `/api/generate-resume`
- [ ] [Go Back & Edit] returns to Step 2 checkboxes
- [ ] Smooth UX between Step 2B and Step 2C

---

## Notes

- **2B and 2C build trust** — Shreya sees WHY each keyword was categorized, and what will actually be used
- **No surprises** — By Step 3, she's already approved the exact keywords being integrated
- **Transparent** — Clear indication of stretched keywords (LOW COMPATIBILITY) vs strong ones (HIGH)
