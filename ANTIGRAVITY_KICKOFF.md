# START HERE — Antigravity Project Kickoff

You are building a **Shreya Resume Tailoring Tool** — a Next.js web app that lets a talent acquisition professional tailor her resume to job postings.

## READ THESE FILES FIRST (in order)

1. **AGENT_INSTRUCTIONS.md** — Your build instructions, hard rules, build order
2. **PRODUCT_SPEC.md** — Full product blueprint (all screens, APIs, schemas)
3. **EDITOR_ENHANCEMENT_PROMPT.md** — Step 3 editor features (keyword dashboard, impact score, editable fields)
4. **MASTER_PROMPT.md** — Claude system prompt for resume generation
5. **TAGLINE_REGENERATION_PROMPT.md** — Claude system prompt for tagline regeneration
6. **JD_ANALYSIS_PROMPT.md** — Claude system prompt for JD analysis
7. **BASE_RESUME.json** — Shreya's complete resume (source of truth)
8. **build_shreya_BASE.js** — DOCX generation code to port

## DO NOT START CODING until you have read all 8 files.

---

## What You're Building

### User Flow (3 Steps)

**Step 1 — JD Input** (`/`)
- Shreya pastes a job posting URL
- System fetches the JD, analyzes it with Claude
- Displays loading states

**Step 2 — Keyword Review** (`/keywords`)
- Keywords categorized: HIGH COMPATIBILITY (auto-checked), LOW COMPATIBILITY (user selects), NO EVIDENCE (optional)
- Shreya reviews, checks/unchecks keywords to include
- Click [Proceed to Generator]

**Step 3 — Resume Editor** (`/editor`)
- **NEW:** Left sidebar shows Keyword Coverage Dashboard
- **NEW:** Top card shows Impact Score (base ATS % → optimized %)
- **NEW:** All header fields editable (name, tagline, email, phone, location, LinkedIn)
- **NEW:** Tagline regeneration option ([Regenerate], [Keep Current])
- **NEW:** Bullet editor — [Edit], [Delete], [+] Add bullets per employer
- TipTap rich text editor for bullets (bold, italic, bullets)
- Download buttons: DOCX, PDF
- Download includes all edits

---

## Key Implementation Files

### New Prompts (Load from `/prompts/` — never hardcode)

1. **MASTER_PROMPT.md** — Resume generation (existing, updated)
2. **JD_ANALYSIS_PROMPT.md** — Keyword extraction (existing, updated)
3. **TAGLINE_REGENERATION_PROMPT.md** — Tagline generation (NEW)

### New API Route

- **POST `/api/regenerate-tagline`**
  - Input: current tagline, selected_keywords, focus_area: "talent_acquisition_only"
  - Calls Claude with TAGLINE_REGENERATION_PROMPT
  - Returns: new tagline + reasoning
  - Response: `{ tagline: string, reasoning: string }`

### Updated Editor UI (`/app/editor/page.jsx`)

From EDITOR_ENHANCEMENT_PROMPT.md:
- Keyword Coverage Dashboard (left sidebar, 280px fixed)
- Impact Score Card (top section)
- Editable candidate info: name, tagline (with regen), email, phone, location, linkedin
- Editable bullets: [Edit], [Delete], [+] Add
- TipTap integration for bullet editing
- Word count feedback

---

## Critical Rules

- **All resume content & prompts load from files** — never hardcode
- **All Claude API calls use `claude-haiku-4-5`**
- **No hallucination:** Only keywords in selected_keywords list appear in resume
- **Tagline regeneration:** TALENT ACQUISITION ONLY — never suggest HR Operations language
- **Resume structure:** Never change BASE_RESUME schema — always respect structure
- **Bold formatting:** Inline markdown (`**text**`), parsed by DOCX builder
- **Edits:** Auto-save to React state, sent to export APIs when user clicks Download

---

## Build Order (from AGENT_INSTRUCTIONS.md)

1. Scaffold Next.js 14 with Tailwind
2. Install: docx, @anthropic-ai/sdk, @tiptap/react
3. Build `lib/resume-context.js` — file loaders for prompts
4. Build `lib/docx-builder.js` — port from build_shreya_BASE.js
5. Build `lib/pdf-builder.js` — LibreOffice wrapper
6. Build all API routes (fetch-jd, analyse-keywords, generate-resume, regenerate-tagline, export-docx, export-pdf)
7. Build Step 1 UI (`/app/page.jsx`)
8. Build Step 2 UI (`/app/keywords/page.jsx`)
9. Build Step 3 UI (`/app/editor/page.jsx`) — with all enhancements from EDITOR_ENHANCEMENT_PROMPT
10. Wire state between steps
11. Test end-to-end

---

## Questions to Answer Before Building

1. Are all 8 files clear? Any sections need clarification?
2. Keyword Coverage Dashboard — should clicking a keyword highlight it in real-time or navigate to that bullet?
3. Impact Score ATS % — is the estimation formula (base ~45%, optimized ~89%) reasonable, or should it be different?
4. Tagline regeneration — should Shreya see multiple options, or just current vs proposed?
5. Bullet editing — can users delete bullets, or should deletions be blocked if it drops bullet count below minimums?

---

## Notes

- **LibreOffice on Vercel:** If unavailable, flag in deployment. Don't silently fall back to jsPDF.
- **DOCX generation:** The `build_shreya_BASE.js` code is tested and works — port it carefully, preserve all formatting constants (fonts, colours, margins, spacing)
- **No database, no auth** — everything is stateless within a session
- **Mobile:** Not a priority — desktop tool only

---

## Ready to proceed?

Confirm you've read all files, ask clarifications, then start building Step 1.
