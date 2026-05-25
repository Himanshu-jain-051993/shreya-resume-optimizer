# AGENT_INSTRUCTIONS.md
## Antigravity Build Instructions — Shreya Resume Tailoring Tool

Read this file first. Do not start coding until you have read PRODUCT_SPEC.md, all files in /prompts/, and all files in /context/.

---

## What You Are Building

A Next.js 14 web app that lets a talent acquisition professional named Shreya tailor her resume to a specific job posting. The app fetches a job description from a URL, analyses it with Claude, presents keywords for her to review, generates a tailored resume, lets her edit it, and exports it as DOCX and PDF in a specific Rezi template format.

## Existing Assets — Use These, Do Not Recreate

- `context/BASE_RESUME.json` — Shreya's complete base resume. This is the source of truth for all resume content. Never hardcode any resume content in application code.
- `prompts/MASTER_PROMPT.md` — The Claude system prompt for resume generation. Load from file. Do not inline it in code.
- `prompts/JD_ANALYSIS_PROMPT.md` — The Claude system prompt for JD analysis and dynamic keyword extraction. Load from file. Do not inline it in code.
- `build_shreya_BASE.js` — The complete DOCX generation script (docx-js). Port this into `lib/docx-builder.js` as an exported async function `buildDocx(resumeJSON)`. Preserve all spacing, font, colour, and formatting values exactly.

## Build Order

1. Scaffold Next.js 14 project with Tailwind
2. Install dependencies: `docx`, `@anthropic-ai/sdk`, `@tiptap/react`, `@tiptap/starter-kit`, `@tiptap/extension-bold`
3. Build `lib/resume-context.js` — file loaders for all context and prompt files
4. Build `lib/docx-builder.js` — port from `build_shreya_BASE.js`
5. Build `lib/pdf-builder.js` — LibreOffice conversion wrapper
6. Build all API routes (fetch-jd → analyse-keywords → generate-resume → export-docx → export-pdf)
7. Build Step 1 UI (`app/page.jsx`)
8. Build Step 2 UI (`app/keywords/page.jsx`)
9. Build Step 3 UI (`app/editor/page.jsx`)
10. Wire state between steps (use URL params or sessionStorage for ResumeJSON — no database)
11. Test end-to-end with a real job posting URL

## Hard Rules

- Never hardcode any resume content, prompts, or keywords in application code
- All Claude API calls use model `claude-haiku-4-20250514` (cheaper for early dev; swap to `claude-sonnet-4-20250514` later if needed)
- All Claude API calls have max_tokens: 4000
- The DOCX output must be visually identical to the base template — do not change any font, colour, spacing, or formatting constant
- The PDF is generated from the DOCX via LibreOffice — do not use jsPDF or any browser-based PDF library
- The ResumeJSON schema defined in PRODUCT_SPEC.md is fixed — do not modify it
- Bold phrases in bullets are stored as a separate array in ResumeJSON, not as markdown inside the text string
- No user authentication, no database, no session persistence beyond the current browser session

## Do Not Build

- Login / auth
- Resume history
- Mobile layout
- Template switching
- Any UI beyond what is described in PRODUCT_SPEC.md

## Vercel Deployment

- Single environment variable: `ANTHROPIC_API_KEY`
- LibreOffice must be available server-side for PDF generation. Use the `@sparticuz/chromium` pattern or a LibreOffice Vercel layer. If unavailable, fall back to a note in the spec — do not use a browser PDF library as a silent fallback.
- Set `maxDuration: 30` on the export API routes in `vercel.json`
