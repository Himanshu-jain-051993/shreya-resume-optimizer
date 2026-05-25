# Step 3 Editor — Feature Implementation Prompt for Antigravity (V2)

## Overview

The editor (`/app/editor/page.jsx`) has these features:

1. Keyword Coverage Dashboard (left sidebar)
2. Resume Customization Summary Card (replaces fake ATS %)
3. Editable resume header + bullet management
4. Review Changes tab (maker-checker mechanism)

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
- Click any keyword → highlights that keyword in the resume (2px border, light background)
- Hover shows tooltip: "Found in: Jumbotail B1, Skills"
- Color coding: ✅ green (high), ⚠️ amber (low), ❌ grey (missed)

**Data to display:**
- `high_compatibility_covered` array (show count: "10/10")
- `low_compatibility_covered` array (show count: "1/1")
- `high_compatibility_missed` array (if any)
- `low_compatibility_missed` array (if any)

**No sorting needed** — display in order received from Claude

---

## Feature 2: Resume Customization Summary Card

**Location:** Top of editor, above the resume preview (full width, ~120px height)

**Design (REAL NUMBERS, not fake %):**

```
┌─────────────────────────────────────────────────────┐
│ RESUME CUSTOMIZATION SUMMARY                        │
├─────────────────────────────────────────────────────┤
│ Original Resume Keyword Coverage:      6 keywords   │
│ Tailored Resume Keyword Coverage:     11 keywords   │
│ Keywords Added:                        +5 keywords  │
│                                                     │
│ Keyword Breakdown:                                  │
│ ✅ High Compatibility:  10/10 matched               │
│ ⚠️  Low Compatibility:   1/1 selected               │
│ ❌ Unselected:          2 keywords (not included)   │
└─────────────────────────────────────────────────────┘
```

**Calculation logic (REAL, not estimated):**
- **Original keyword count:** Count HIGH COMPATIBILITY keywords naturally present in BASE_RESUME
  - For Shreya: typically 6 keywords (full-cycle recruitment, competency-based interviewing, ATS, talent pipeline, Boolean search, recruiting metrics)
- **Tailored keyword count:** Sum of high_compatibility_covered + low_compatibility_covered
  - For Shreya example: 10 + 1 = 11 keywords
- **Keywords added:** Tailored count - Original count
  - For Shreya: 11 - 6 = +5 keywords

**Styling:**
- Clean card, no fancy graphics
- Dark accent for keyword counts
- Minimal, readable

---

## Feature 3: Editable Resume Header + Bullet Management

### Part A: Candidate Info Section (NOW EDITABLE)

**Current state:** Non-editable heading showing name, tagline, contact

**Change to:**

```
┌─────────────────────────────────────────────────────┐
│ NAME:    [Shreya Palit] (editable inline)           │
│ TAGLINE: [Talent Acquisition Specialist | ...]      │
│          [Edit Only]                                │
│ EMAIL:   [shreyapalit7@gmail.com] (editable)        │
│ PHONE:   [+91 8603 666 537] (editable)              │
│ LOCATION:[Bangalore, India] (editable)              │
│ LINKEDIN:[linkedin.com/in/shreya...] (editable)     │
└─────────────────────────────────────────────────────┘
```

**Name field:** Plain text input, auto-save on blur

**Tagline field:**
- Shows current tagline from BASE_RESUME (default, read-only preview)
- **[Edit]** button → opens inline editor (TipTap, single-line mode), user can manually change
- **[Regenerate]** button → shows modal with Current vs Proposed options (only if user wants AI suggestions)
- **[Keep Current]** button → dismisses any changes, reverts to original
- Default: original tagline shown, user can edit or regenerate if desired
- On save: stores edited/regenerated tagline to React state

**Contact fields (Email, Phone, Location, LinkedIn):** Editable inline inputs, auto-save on blur

---

### Part B: Experience Bullets (EDITABLE)

**Current state:** Bullets are read-only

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

## Feature 4: Review Changes Tab (Maker-Checker)

**Location:** Tab switcher at top of editor

```
[View Resume] [Edit Bullets] [Review Changes]
```

### Review Changes View

Shows side-by-side comparison of every bullet:

```
JUMBOTAIL — Bullet 1
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

BASE RESUME:
Managed end-to-end recruitment across 50+ simultaneous requisitions 
including senior leadership, partnering with hiring managers from 
intake briefing through offer rollout and onboarding.

TAILORED RESUME:
Managed **end-to-end recruitment across 50+ simultaneous requisitions** 
including senior leadership, executing **process standardization** across 
intake, interviewing, and offer workflows to maintain 95%+ satisfaction.

WHAT CHANGED:
- Added bold: "end-to-end recruitment across 50+"
- Added keyword: "process standardization"
- Added metric: "95%+ satisfaction"
- Added context: "executing across intake, interviewing, offer workflows"

[Approve] [Edit This Bullet] [Revert to Base]

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

JUMBOTAIL — Bullet 2
[similar format for each bullet]
```

**Button behaviors:**
- **[Approve]** → Locks this bullet as-is, moves to next
- **[Edit This Bullet]** → Switches to Edit mode for this bullet
- **[Revert to Base]** → Restores original BASE_RESUME bullet for this role/employer

**Navigation:** Next/Previous arrows to move between bullets

---

## Feature 5: Final Download Gate

**Before user clicks [Download DOCX] or [Download PDF]:**

Show confirmation:

```
Ready to download your tailored resume?

Resume Summary:
- Name: Shreya Palit
- Tagline: Talent Acquisition Specialist | Full-Cycle Recruitment | ...
- Keywords integrated: 11/11
- Bullets edited: 6 modified, 0 reverted
- Deloitte contract: Properly marked ✅

Make final edits in [Edit Bullets] tab if needed.

[Download DOCX] [Download PDF] [Go Back to Edit]
```

---

## Implementation Checklist

- [ ] Keyword Coverage Dashboard: left sidebar with HIGH/LOW/MISSED categorization
- [ ] Resume Customization Summary: REAL keyword counts (original 6 → tailored 11), not fake %
- [ ] Remove all tagline regeneration functionality
- [ ] Lock tagline by default (read-only), [Edit] only
- [ ] Name, email, phone, location, LinkedIn: all editable
- [ ] Bullet editor: [Edit] + [Delete] per bullet, [+] Add button per employer
- [ ] TipTap editor for bullets (bold, italic, bullets)
- [ ] Word count display under each bullet
- [ ] [Review Changes] tab showing side-by-side base vs tailored for EVERY bullet
- [ ] [Review Changes] shows "What Changed" explanation per bullet
- [ ] [Approve], [Edit], [Revert] buttons on review tab
- [ ] Final download gate with summary before DOCX/PDF export
- [ ] Auto-save on blur for all editable fields
- [ ] Highlight keywords in resume when clicked in dashboard

---

## Data Flow Summary

**Resume JSON structure (no changes):**
```
Resume JSON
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
├─ keyword_coverage_report
│  ├─ high_compatibility_covered [array]
│  ├─ high_compatibility_missed [array]
│  ├─ low_compatibility_covered [array]
│  └─ low_compatibility_missed [array]
└─ education
```

**Original keyword count calculation:**
- Load BASE_RESUME.json
- Count keywords in `high_compatibility_covered` that are naturally in BASE_RESUME (no JD selection needed)
- For Shreya: typically 6 keywords

**On export (DOCX/PDF):**
- Send modified resume JSON to `/api/export-docx` or `/api/export-pdf`
- Preserves all edits made in Step 3

---

## Style Notes

- Keep editor minimal, no fancy animations
- Use same accent colour (`#4242a1`) for highlights, keywords, buttons
- Keyword highlighting: subtle 2px border, light background
- Review tab: side-by-side in two columns, monospace font for comparison
- Cards: minimal shadow, clean borders
