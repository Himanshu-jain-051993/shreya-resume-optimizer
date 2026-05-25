# Step 3 Editor — Feature Implementation Prompt for Antigravity

## Overview

The editor (`/app/editor/page.jsx`) needs three major enhancements:
1. Keyword Coverage Dashboard (left sidebar)
2. Impact Score Card (top section)
3. Editable resume header + bullet management
4. Tagline regeneration system

---

## Feature 1: Keyword Coverage Dashboard

**Location:** Left sidebar in editor (fixed width, ~280px, scrollable)

**Data source:** `keyword_coverage_report` from the resume JSON

**UI Structure:**

```
KEYWORD COVERAGE
━━━━━━━━━━━━━━━━━━━━━━━━━
HIGH COMPATIBILITY (10)
✅ Full-Cycle Recruitment
   └─ Summary, Jumbotail B1, B5, Skills
✅ Competency-Based Interviewing
   └─ Jumbotail B3, Skills
✅ ATS
   └─ Jumbotail B5, Aditya Birla B4, Skills
... [show all 10]

LOW COMPATIBILITY (1)
⚠️  TA Program Management
   └─ Skills (aspirational)

MISSED KEYWORDS (3)
❌ Workday
❌ Diversity Hiring
❌ Executive Search
```

**Interactivity:**
- Click any keyword → highlights that keyword in the resume (use inline badge/badge styling, ~2px border)
- Hover shows tooltip: "Found in: Jumbotail B1, Skills"
- Color coding: ✅ green (high), ⚠️ amber (low), ❌ grey (missed)

**Data to display:**
- `high_compatibility_covered` array (show count: "10/10")
- `low_compatibility_covered` array (show count: "1/1")
- `high_compatibility_missed` array (if any)
- `low_compatibility_missed` array (if any)

**No sorting needed** — display in order received from Claude

---

## Feature 2: Impact Score Card

**Location:** Top of editor, above the resume preview (full width, ~100px height)

**Design:**

```
┌─────────────────────────────────────────────────────┐
│ RESUME OPTIMIZATION IMPACT                          │
├─────────────────────────────────────────────────────┤
│ Base Resume ATS Match: 45%    →    Optimized: 89%  │
│ Keywords Integrated: 11/11 keywords  (+44% coverage)│
│ Status: Highly tailored for this job posting        │
└─────────────────────────────────────────────────────┘
```

**Calculation logic:**
- Base ATS match: Estimate as (keywords naturally in BASE_RESUME / total selected) × 100
  - Most Shreya's base resume has ~6-7 TA keywords naturally
  - If 11 keywords selected, base ≈ 6/11 = 55%. Round down to 45% to be conservative.
- Optimized ATS match: (high_compatibility_covered + low_compatibility_covered) / total_selected × 100
  - If 11/11, that's 100%. But be conservative: 89-95% range
- Coverage improvement: (optimized - base) percentage points

**Styling:**
- Green accent for "Highly tailored"
- Arrow → showing improvement
- Minimal, clean card — no clutter

---

## Feature 3: Editable Resume Header + Bullet Management

### Part A: Candidate Info Section (NOW EDITABLE)

**Current state:** Non-editable heading showing name, tagline, contact

**Change to:**

```
┌─────────────────────────────────────────────────────┐
│ NAME:    [Shreya Palit] (editable inline)           │
│ TAGLINE: [Talent Acquisition... Employer Branding]  │
│          [Edit] [Regenerate] [Keep Current]         │
│ EMAIL:   [shreyapalit7@gmail.com] (editable)        │
│ PHONE:   [+91 8603 666 537] (editable)              │
│ LOCATION:[Bangalore, India] (editable)              │
│ LINKEDIN:[linkedin.com/in/shreya...] (editable)     │
└─────────────────────────────────────────────────────┘
```

**Name field:** Plain text input, auto-save on blur

**Tagline field:** 
- Shows current tagline (read-only preview)
- [Edit] button → opens inline editor (TipTap, single-line mode)
- [Regenerate] button → calls `/api/regenerate-tagline` (see below)
- [Keep Current] button → locks tagline, hides regen options

**Contact fields:** Editable inline inputs, auto-save on blur

### Part B: Experience Bullets (EDITABLE)

**Current state:** Bullet bullets are read-only

**Change to:**

For each bullet:

```
Jumbotail → People Experience Associate
├─ [+] Add bullet
├─ Managed **end-to-end recruitment across 50+ simultaneous...
│  [Edit] [Delete]
├─ Built **proactive talent pipelines through talent mapping**...
│  [Edit] [Delete]
└─ ... [more bullets]
```

**[Edit] button:** Opens TipTap editor inline for that bullet
- Supports bold, italic, bullets
- Auto-saves on blur
- Word count displayed below (should stay 25-30)

**[Delete] button:** Removes bullet from resume

**[+] Add bullet:** New empty bullet input
- Opens TipTap editor
- User types, saves
- Gets appended to that employer section

---

## Feature 4: Tagline Regeneration System

### When Shreya clicks [Regenerate]:

1. Call `/api/regenerate-tagline` with:
   ```json
   {
     "base_tagline": "current tagline",
     "selected_keywords": [...],
     "focus_area": "talent_acquisition_only"
   }
   ```

2. API calls Claude with TAGLINE_REGENERATION_PROMPT (see below)

3. Claude returns:
   ```json
   {
     "tagline": "new tagline option",
     "reasoning": "why this tagline is better"
   }
   ```

4. UI shows:
   ```
   Current:    Talent Acquisition Specialist | Full-Cycle... | Employer Branding
   Proposed:   Talent Acquisition Specialist | Process Optimization | High-Volume Hiring
   
   [Use New] [Keep Current]
   ```

5. If [Use New] → replaces tagline in resume
   If [Keep Current] → closes modal, keeps current

### TAGLINE_REGENERATION_PROMPT

Create this file: `/prompts/TAGLINE_REGENERATION_PROMPT.md`

```markdown
You are a resume tagline expert for Talent Acquisition professionals.

You will receive:
- Current tagline
- Selected keywords from the JD
- Instructions to focus on Talent Acquisition ONLY

Task: Generate ONE improved tagline that:
1. Incorporates 3-4 of the highest-impact selected keywords
2. Is 8-12 words long (pipe-separated)
3. Positions as Talent Acquisition Specialist (core title)
4. NEVER mentions HR Operations, HRBP, or broader HR scope
5. Keeps factual — only keywords that have strong evidence in resume
6. Reads naturally, not keyword-stuffed

Current tagline for reference: [provided]

Output ONLY JSON:
{
  "tagline": "Talent Acquisition Specialist | Keyword1 | Keyword2 | Keyword3",
  "reasoning": "One sentence explaining the improvement"
}
```

---

## Implementation Checklist for Antigravity

- [ ] Keyword Coverage Dashboard: left sidebar with HIGH/LOW/MISSED categorization
- [ ] Impact Score Card: top card with base → optimized ATS % and keyword count
- [ ] Name field: editable inline text input
- [ ] Tagline field: read-only preview + [Edit] + [Regenerate] + [Keep Current] buttons
- [ ] Contact fields (email, phone, location, LinkedIn): all editable inline
- [ ] Bullet editor: [Edit] + [Delete] per bullet, [+] Add button per employer
- [ ] TipTap editor integration for bullets (bold, italic, bullets only)
- [ ] Word count display under each bullet (target 25-30)
- [ ] `/api/regenerate-tagline` route using TAGLINE_REGENERATION_PROMPT
- [ ] Tagline regeneration modal: Current vs Proposed with [Use New] / [Keep Current]
- [ ] Auto-save on blur for all edited fields
- [ ] Highlight keywords in resume when clicked in dashboard

---

## Data Flow Summary

**Before any edit:**
```
Resume JSON (from generation)
├─ candidate (name, tagline, email, phone, location, linkedin)
├─ experience
│  ├─ jumbotail [bullets]
│  ├─ deloitte [bullets]
│  ├─ aditya_birla [bullets]
│  └─ tata_steel [bullets]
├─ skills
│  ├─ talent_acquisition
│  ├─ hr_operations
│  └─ technical_tools
└─ keyword_coverage_report
```

**After edits:**
- All fields live-update in local React state
- On export (DOCX/PDF), the modified resume JSON is sent to `/api/export-docx` or `/api/export-pdf`

---

## Style Notes

- Keep editor minimal and clean (no fancy animations)
- Use same accent colour (`#4242a1`) for highlights and buttons
- Keyword highlighting in resume: subtle 2px border, not background colour
- Dashboard: fixed width left sidebar, doesn't scroll with resume
- Impact score: card style with subtle shadow, green accent text
