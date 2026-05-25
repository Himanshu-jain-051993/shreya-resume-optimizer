# ANTIGRAVITY — Step 1 Update: Mutually Exclusive URL vs Manual Entry

## Change: Two Mutually Exclusive Paths

Update Step 1 (`/app/page.jsx`) so user can enter EITHER:
- **PATH A:** Paste JD URL (disables manual entry)
- **PATH B:** Paste JD text + Company name + Role name (disables URL)

Only one path active at a time.

---

## UI Layout

```
STEP 1: PROVIDE JOB POSTING
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

PATH A: PASTE JD URL
┌──────────────────────────────────────────────┐
│ Paste LinkedIn, Naukri, Indeed URL:          │
│ [https://...]                                │
│ [Fetch from URL]                             │
└──────────────────────────────────────────────┘
(Disabled if user fills PATH B)

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

PATH B: PASTE JD TEXT + MANUAL ENTRY
┌──────────────────────────────────────────────┐
│ Paste job description text:                  │
│ [Paste full JD...]                           │
│                                              │
│ Company Name:  [_____________]               │
│ Role Name:     [_____________]               │
└──────────────────────────────────────────────┘
(Disabled if user fills PATH A)
```

---

## Logic (Smart Disable)

**React state:**
```javascript
const [urlInput, setUrlInput] = useState('');
const [textInput, setTextInput] = useState('');
const [company, setCompany] = useState('');
const [role, setRole] = useState('');

const isPathAActive = urlInput.trim().length > 0;
const isPathBActive = textInput.trim().length > 0 || company.trim().length > 0 || role.trim().length > 0;
```

**Disable rules:**
- If `isPathAActive` → disable text input, company field, role field (greyed out)
- If `isPathBActive` → disable URL input (greyed out)
- If neither → all fields enabled

**User clears URL field:**
- Text/Company/Role fields re-enable immediately

**User clears Text + Company + Role:**
- URL field re-enables immediately

---

## Disabled Styling

When disabled:
- Background: light grey (#f5f5f5)
- Text color: #999
- Cursor: not-allowed
- Opacity: 0.6
- Pointer events: none

Hover tooltip: "Clear the other path to use this"

---

## Validation on [Proceed]

User can only proceed if:
- **PATH A chosen:** URL field filled + successfully fetched JD
- **PATH B chosen:** Text field filled + Company field filled + Role field filled

**Error states:**
- Path A: URL invalid or fetch failed → show error, allow retry or switch to Path B
- Path B: Any field empty → show error "All fields required"

---

## Data Flow to Step 2

**If PATH A (URL):**
```javascript
jd_content: parsed_content,
job_title: extracted_from_jd,
company: extracted_from_jd
```

**If PATH B (Manual):**
```javascript
jd_content: user_pasted_text,
job_title: user_entered_role,
company: user_entered_company
```

Pass both to Step 2 for keyword extraction.

---

## No Other Changes

- Don't modify Step 2, Step 3, or API routes
- Only update Step 1 UI/logic
- [Fetch from URL] button still calls `/api/fetch-jd` (no changes)
- [Proceed to Keywords] button works same way
