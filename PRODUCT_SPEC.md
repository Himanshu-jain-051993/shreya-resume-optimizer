# Shreya Resume Tailoring Tool — Product Spec

## Overview

A web app that takes a job posting URL, analyses it against Shreya's base resume, extracts and categorises ATS keywords, generates a tailored resume using a strict prompt, and lets Shreya edit and download it in exact Rezi DOCX and PDF format.

Shreya uses this independently. No login. No accounts. URL is enough.

---

## Tech Stack

| Layer | Choice |
|---|---|
| Framework | Next.js 14 (App Router) |
| Styling | Tailwind CSS — clean, minimal |
| Rich text editor | TipTap (headless, full control) |
| DOCX generation | docx-js (Node.js, existing code in `/lib/docx-builder.js`) |
| PDF generation | LibreOffice server-side via `soffice` (same approach as local build) |
| AI | Claude API — `claude-haiku-4-20250514` (early dev; upgrade to Sonnet later if needed) |
| Deployment | Vercel |
| JD fetching | Next.js API route (server-side, avoids CORS) |

---

## File Structure

```
shreya-resume-tool/
├── PRODUCT_SPEC.md
├── AGENT_INSTRUCTIONS.md
├── prompts/
│   ├── MASTER_PROMPT.md         ← ATS rewrite rules (Shreya-adapted)
│   └── JD_ANALYSIS_PROMPT.md   ← keyword extraction from JD dynamically
├── context/
│   └── BASE_RESUME.json         ← Shreya's full base resume (source of truth)
├── lib/
│   ├── docx-builder.js          ← DOCX generation (ported from build_shreya_BASE.js)
│   ├── pdf-builder.js           ← PDF via LibreOffice
│   └── resume-context.js        ← loads BASE_RESUME.json and prompts from files
├── app/
│   ├── page.jsx                 ← Step 1: JD input
│   ├── keywords/page.jsx        ← Step 2: keyword review
│   ├── editor/page.jsx          ← Step 3: edit + download
│   └── layout.jsx
├── app/api/
│   ├── fetch-jd/route.js        ← scrapes JD from URL
│   ├── analyse-keywords/route.js← Claude: extract keywords from JD
│   ├── generate-resume/route.js ← Claude: rewrite resume with selected keywords
│   ├── export-docx/route.js     ← returns .docx binary
│   └── export-pdf/route.js      ← returns .pdf binary
└── .env.local
    ANTHROPIC_API_KEY=...
```

---

## User Flow (Step by Step)

### Step 1 — JD Input (`/`)

- Single centred input: "Paste the job posting URL"
- One button: "Analyse Job"
- On submit: calls `/api/fetch-jd`, then `/api/analyse-keywords`
- Loading state: spinner with status messages ("Fetching job description… Analysing keywords…")
- On error (URL unreachable, not a job posting): inline error, no crash

### Step 2 — Keyword Review (`/keywords`)

Three sections, displayed as grouped checkbox lists:

**High Confidence** (green label)
- Keywords found with strong evidence in Shreya's base resume
- Auto-checked by default
- Shreya can uncheck any she wants to exclude

**Possible Fit** (amber label)
- Keywords partially supported or inferable from experience
- Unchecked by default
- Shreya checks the ones she wants to include
- Each shows a one-line reason: "Evidence: managed structured interviews at Jumbotail"

**No Evidence** (grey label)
- Keywords in the JD with no base resume support
- Unchecked, visually muted
- Shreya can check these if she wants to stretch (she owns the risk)
- Label: "Including this will require you to add supporting context in the editor"

Also shown:
- Job title extracted from JD
- Company name extracted from JD
- A "Proceed" button at the bottom

### Step 3 — Resume Editor (`/editor`)

Left panel (40% width): resume preview rendered from JSON, editable
Right panel (60% width): nothing — full focus on resume

**Editor behaviour:**
- Each section (Summary, each job's bullets, Skills) is independently editable inline
- TipTap editor per section — supports bold, italic, bullet list
- Clicking any text opens that section for editing
- Changes are stored in React state as structured JSON (not raw HTML)
- Resume JSON structure mirrors `BASE_RESUME.json` exactly

**Top bar:**
- "Download DOCX" button → calls `/api/export-docx`
- "Download PDF" button → calls `/api/export-pdf`
- "Start Over" link

**Resume renders exactly as Rezi template:**
- Calibri font
- Accent colour `#4242a1` for name, section headers, job titles, company names
- Body text `#2e3d50`
- Section headers with black bottom border
- Right-aligned dates via tab stops
- Bullet spacing as per base template

---

## API Routes

### POST `/api/fetch-jd`
```
Request:  { url: string }
Response: { title: string, company: string, location: string, body: string, error?: string }
```
- Server-side fetch of the URL
- Strip HTML, extract readable text
- Use Claude to extract title, company, location, and clean body text from the raw content
- Return error if page is not a job posting

### POST `/api/analyse-keywords`
```
Request:  { jd_body: string, jd_title: string, jd_company: string }
Response: {
  jd_metadata: { job_title, company, location },
  tier1: [{ keyword: string, evidence: string }],
  tier2: [{ keyword: string, evidence: string }],
  no_evidence: [{ keyword: string }]
}
```
- Loads BASE_RESUME.json from `/context/`
- Reads JD_ANALYSIS_PROMPT.md from `/prompts/`
- Calls Claude API with: system = JD_ANALYSIS_PROMPT, user = JD body + base resume content
- Claude extracts ALL keywords from the JD dynamically (not from a fixed list)
- Returns categorised keyword list with evidence for each

### POST `/api/generate-resume`
```
Request:  {
  selected_keywords: string[],
  jd_title: string,
  jd_company: string,
  jd_body: string
}
Response: { resume: ResumeJSON }
```
- Loads BASE_RESUME.json and MASTER_PROMPT.md
- Calls Claude API with: system = MASTER_PROMPT, user = base resume + selected keywords + JD
- Returns full ResumeJSON (same schema as BASE_RESUME.json)
- Claude rewrites bullets and summary only — contact, education, structure unchanged

### POST `/api/export-docx`
```
Request:  { resume: ResumeJSON }
Response: binary .docx file (Content-Type: application/vnd.openxmlformats...)
```
- Passes ResumeJSON into `lib/docx-builder.js`
- Returns DOCX as buffer
- Filename: `Shreya_Palit_[CompanyName]_[Date].docx`

### POST `/api/export-pdf`
```
Request:  { resume: ResumeJSON }
Response: binary .pdf file
```
- Generates DOCX first, then converts via LibreOffice
- Returns PDF as buffer
- Filename: `Shreya_Palit_[CompanyName]_[Date].pdf`

---

## ResumeJSON Schema

This is the shared data structure between the editor, the generator, and the exporters.

```json
{
  "meta": {
    "jd_title": "string",
    "jd_company": "string",
    "generated_at": "ISO date string"
  },
  "candidate": {
    "name": "string",
    "tagline": "string",
    "email": "string",
    "phone": "string",
    "location": "string",
    "linkedin": "string"
  },
  "summary": "string",
  "experience": [
    {
      "id": "string",
      "title": "string",
      "contract": false,
      "company": "string",
      "location": "string",
      "start": "string",
      "end": "string",
      "bullets": [
        {
          "text": "string (plain text, no markdown)",
          "bold_phrases": ["phrase1", "phrase2"]
        }
      ]
    }
  ],
  "skills": {
    "talent_acquisition": ["string"],
    "hr_operations": ["string"],
    "technical_tools": ["string"]
  },
  "education": [
    {
      "degree": "string",
      "institution": "string",
      "location": "string",
      "year": "string"
    }
  ]
}
```

Note: bold phrases are stored separately, not as markdown inside text. The DOCX builder applies bold by matching `bold_phrases` against the `text` string. The editor highlights matched phrases inline.

---

## `lib/docx-builder.js`

Port `build_shreya_BASE.js` directly into this file as a function:

```js
export async function buildDocx(resumeJSON) {
  // All the docx-js logic from build_shreya_BASE.js
  // Replace hardcoded content with resumeJSON fields
  // Return: Buffer
}
```

Key porting rules:
- All text content comes from `resumeJSON` — nothing hardcoded
- Accent colour, fonts, spacing, margins are constants at the top of the file — not from JSON
- Bold is applied by scanning each bullet's `text` for each phrase in `bold_phrases`
- `keepNext` logic for Tata Steel applies to any role that is the last in the list

---

## `lib/resume-context.js`

```js
import baseResume from '../context/BASE_RESUME.json'
import fs from 'fs'
import path from 'path'

export function getBaseResume() { return baseResume }
export function getMasterPrompt() {
  return fs.readFileSync(path.join(process.cwd(), 'prompts/MASTER_PROMPT.md'), 'utf8')
}
export function getJDAnalysisPrompt() {
  return fs.readFileSync(path.join(process.cwd(), 'prompts/JD_ANALYSIS_PROMPT.md'), 'utf8')
}
```

No prompt or resume content is hardcoded in any API route. Everything loads from files. Keywords are extracted dynamically from the JD by Claude — no fixed keyword library.

---

## UI Design Guidelines

- **Font:** Inter (system default via Tailwind)
- **Colour:** White background, `#4242a1` as the only accent (matches resume)
- **Layout:** Full-width, single column for Steps 1 and 2. Step 3 is full-width with the resume centred at ~700px max-width (A4-ish proportions)
- **No sidebars, no dashboards, no nav bars** — Shreya sees only what she needs at each step
- **Step indicator:** Simple 3-dot progress at the top (Step 1 / 2 / 3) — no text labels needed
- **Buttons:** One primary action per screen. No secondary distractions
- **Error states:** Inline, plain English, no technical messages shown to user
- **Mobile:** Not a priority — this is a desktop tool

---

## Environment Variables

```
ANTHROPIC_API_KEY=sk-ant-...
```

That is the only secret. No database, no auth, no other services.

---

## What Not to Build

- No login or user accounts
- No resume history or saved sessions
- No multi-user support
- No drag-and-drop resume builder
- No template switching
- No mobile layout
- No analytics or tracking
