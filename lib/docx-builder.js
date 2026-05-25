import {
  Document, Packer, Paragraph, TextRun, AlignmentType,
  LevelFormat, BorderStyle, TabStopType, TabStopPosition,
  ExternalHyperlink
} from 'docx';

// ── REZI TEMPLATE CONSTANTS ──────────────────────────────────────────────────
const COLOR    = "2e3d50";   // body text colour
const ACCENT   = "4242a1";   // accent – name, section headers, role titles
const MLIGHT   = "Calibri";
const MBOLD    = "Calibri";

// Font sizes in half-points (docx-js unit). Template stores pts; ×2 converts.
const SZ_NAME    = 32;   // 16pt – candidate name
const SZ_SECTION = 22;   // 11pt – section headers
const SZ_TITLE   = 21;   // 10.5pt – job title
const SZ_BODY    = 20;   // 10pt – body / company / dates
const SZ_CONTACT = 18;   // 9pt – contact line
const LINE       = 282;  // line spacing value used throughout template

// ── HELPERS ──────────────────────────────────────────────────────────────────

/** Rezi section header: bold serif, thin grey rule on top, black rule below */
function sectionHeader(text) {
  return new Paragraph({
    border: {
      bottom: { style: BorderStyle.SINGLE, size: 1, color: "000000", space: 1 },
    },
    spacing: { line: LINE, lineRule: "auto", before: 180, after: 60 },
    indent:  { left: 0, right: 0 },
    children: [
      new TextRun({
        text, bold: true, font: MBOLD, size: SZ_SECTION, color: ACCENT
      })
    ]
  });
}

function spacer(before = 0, after = 0) {
  return new Paragraph({
    spacing: { line: LINE, lineRule: "auto", before, after },
    children: [new TextRun({ text: "", size: SZ_BODY })]
  });
}

/** Parses markdown double asterisks into segments for the summary text */
function parseSummary(summaryText) {
  if (!summaryText) return [];
  const parts = summaryText.split('**');
  return parts.map((part, index) => ({
    text: part,
    bold: index % 2 === 1
  }));
}

/** Segment a bullet text by the bold phrases */
function getBulletSegments(text, boldPhrases) {
  if (!boldPhrases || boldPhrases.length === 0) {
    return [{ text, bold: false }];
  }
  
  const matches = [];
  boldPhrases.forEach(phrase => {
    if (!phrase) return;
    let index = text.indexOf(phrase);
    while (index !== -1) {
      matches.push({
        start: index,
        end: index + phrase.length,
        phrase: phrase
      });
      index = text.indexOf(phrase, index + 1);
    }
  });
  
  if (matches.length === 0) {
    return [{ text, bold: false }];
  }
  
  matches.sort((a, b) => a.start - b.start || (b.end - b.start) - (a.end - a.start));
  
  const mergedMatches = [];
  let currentMatch = null;
  
  for (const match of matches) {
    if (!currentMatch) {
      currentMatch = match;
    } else {
      if (match.start >= currentMatch.end) {
        mergedMatches.push(currentMatch);
        currentMatch = match;
      } else if (match.end > currentMatch.end) {
        currentMatch.end = match.end;
      }
    }
  }
  if (currentMatch) {
    mergedMatches.push(currentMatch);
  }
  
  const segments = [];
  let lastIndex = 0;
  
  for (const match of mergedMatches) {
    if (match.start > lastIndex) {
      segments.push({
        text: text.substring(lastIndex, match.start),
        bold: false
      });
    }
    segments.push({
      text: text.substring(match.start, match.end),
      bold: true
    });
    lastIndex = match.end;
  }
  
  if (lastIndex < text.length) {
    segments.push({
      text: text.substring(lastIndex),
      bold: false
    });
  }
  
  return segments;
}

function formatSkillList(skillsVal) {
  if (Array.isArray(skillsVal)) {
    return skillsVal.join(" | ");
  }
  return skillsVal || "";
}

// ── BUILD DOCX FUNCTION ──────────────────────────────────────────────────────
export async function buildDocx(resumeJSON) {
  const { candidate, summary, experience, skills, education } = resumeJSON;

  // Extract contact fields defensively (supporting both flat and nested structures)
  const email = candidate.email || (candidate.contact && candidate.contact.email) || "";
  const phone = candidate.phone || (candidate.contact && candidate.contact.phone) || "";
  const location = candidate.location || (candidate.contact && candidate.contact.location) || "";
  const linkedin = candidate.linkedin || (candidate.contact && candidate.contact.linkedin) || "";
  const linkedinUrl = candidate.linkedin_url || (candidate.contact && candidate.contact.linkedin_url) || `https://${linkedin}`;

  // Split summary into bold/normal segments
  const summarySegments = parseSummary(summary);
  const summaryTextRuns = summarySegments.map(s =>
    new TextRun({
      text: s.text,
      bold: s.bold,
      font: s.bold ? MBOLD : MLIGHT,
      size: SZ_BODY,
      color: COLOR
    })
  );

  // Generate experience items
  const experienceChildren = [];
  experience.forEach((exp, expIdx) => {
    // Spacer before all jobs except the first one
    if (expIdx > 0) {
      experienceChildren.push(spacer(110, 0));
    }

    const isLastRole = expIdx === experience.length - 1;

    // Deloitte (SourceOne) title handling: make sure it has "(Contract)" if contract flag is true
    let displayTitle = exp.title;
    if (exp.contract && !displayTitle.toLowerCase().includes("(contract)")) {
      displayTitle = `${displayTitle} (Contract)`;
    }

    // Job Title Row
    experienceChildren.push(
      new Paragraph({
        spacing: { line: LINE, lineRule: "auto", before: 40, after: 0 },
        keepNext: isLastRole,
        tabStops: [{ type: TabStopType.RIGHT, position: 10800 }],
        children: [
          new TextRun({ text: displayTitle, bold: true, font: MBOLD, size: SZ_TITLE, color: ACCENT }),
          new TextRun({ text: "\t", font: MLIGHT, size: SZ_BODY, color: COLOR }),
          new TextRun({ text: `${exp.start} – ${exp.end}`, font: MLIGHT, size: SZ_BODY, color: COLOR }),
        ]
      })
    );

    // Company Row
    experienceChildren.push(
      new Paragraph({
        spacing: { line: LINE, lineRule: "auto", before: 0, after: 0 },
        keepNext: isLastRole,
        tabStops: [{ type: TabStopType.RIGHT, position: 10800 }],
        children: [
          new TextRun({ text: exp.company, bold: true, font: MBOLD, size: SZ_BODY, color: ACCENT }),
          new TextRun({ text: "\t", font: MLIGHT, size: SZ_BODY, color: COLOR }),
          new TextRun({ text: exp.location, font: MLIGHT, size: SZ_BODY, color: COLOR }),
        ]
      })
    );

    // Bullets
    exp.bullets.forEach((bullet, bulletIdx) => {
      const isLastBulletOfLastRole = isLastRole && (bulletIdx === exp.bullets.length - 1);
      const keepNext = isLastRole && !isLastBulletOfLastRole;
      const segments = getBulletSegments(bullet.text, bullet.bold_phrases);

      experienceChildren.push(
        new Paragraph({
          numbering: { reference: "rezi-bullets", level: 0 },
          spacing: { line: LINE, lineRule: "auto", before: 42, after: 0 },
          keepNext,
          children: segments.map(s =>
            new TextRun({
              text: s.text,
              bold: s.bold,
              font: s.bold ? MBOLD : MLIGHT,
              size: SZ_BODY,
              color: COLOR
            })
          )
        })
      );
    });
  });

  // Generate education items
  const educationChildren = [];
  education.forEach((edu, eduIdx) => {
    educationChildren.push(
      new Paragraph({
        spacing: { line: LINE, lineRule: "auto", before: eduIdx === 0 ? 42 : 10, after: 0 },
        children: [
          new TextRun({ text: edu.degree, bold: true, font: MBOLD, size: SZ_BODY, color: COLOR })
        ]
      })
    );

    educationChildren.push(
      new Paragraph({
        spacing: { line: LINE, lineRule: "auto", before: 0, after: 0 },
        tabStops: [{ type: TabStopType.RIGHT, position: 10800 }],
        children: [
          new TextRun({ text: edu.institution, font: MLIGHT, size: SZ_BODY, color: COLOR }),
          new TextRun({ text: "\t", font: MLIGHT, size: SZ_BODY, color: COLOR }),
          new TextRun({ text: `${edu.location}  ·  ${edu.year}`, font: MLIGHT, size: SZ_BODY, color: COLOR }),
        ]
      })
    );
  });

  // Construct final Document
  const doc = new Document({
    numbering: {
      config: [{
        reference: "rezi-bullets",
        levels: [{
          level: 0,
          format: LevelFormat.BULLET,
          text: "\u2022",
          alignment: AlignmentType.LEFT,
          style: {
            run: { font: "Times New Roman", size: SZ_BODY, color: "000000" },
            paragraph: { indent: { left: 220, hanging: 220 } }
          }
        }]
      }]
    },
    styles: {
      default: {
        document: { run: { font: MLIGHT, size: SZ_BODY, color: COLOR } }
      }
    },
    sections: [{
      properties: {
        page: {
          size: { width: 12240, height: 15840 },
          margin: { top: 720, right: 720, bottom: 720, left: 720 }
        }
      },
      children: [
        // ── NAME ─────────────────────────────────────────────────────────────
        new Paragraph({
          alignment: AlignmentType.CENTER,
          spacing: { line: LINE, lineRule: "auto", before: 0, after: 0 },
          children: [
            new TextRun({ text: candidate.name, bold: true, font: MBOLD, size: SZ_NAME, color: ACCENT })
          ]
        }),

        // ── TAGLINE ──────────────────────────────────────────────────────────
        new Paragraph({
          alignment: AlignmentType.CENTER,
          spacing: { line: LINE, lineRule: "auto", before: 42, after: 0 },
          children: [
            new TextRun({ text: candidate.tagline, font: MLIGHT, size: 20, color: COLOR })
          ]
        }),

        // ── CONTACT LINE ─────────────────────────────────────────────────────
        new Paragraph({
          alignment: AlignmentType.CENTER,
          spacing: { line: LINE, lineRule: "auto", before: 42, after: 0 },
          children: [
            // Location
            new TextRun({ text: "\uD83D\uDCCD ", font: MLIGHT, size: SZ_CONTACT, color: ACCENT }),
            new TextRun({ text: location, font: MLIGHT, size: SZ_CONTACT, color: COLOR }),
            new TextRun({ text: "   \u2022   ", font: MLIGHT, size: SZ_CONTACT, color: ACCENT }),
            // Email – hyperlink
            new ExternalHyperlink({
              link: `mailto:${email}`,
              children: [
                new TextRun({ text: "\u2709 ", font: MLIGHT, size: SZ_CONTACT, color: ACCENT }),
                new TextRun({ text: email, font: MLIGHT, size: SZ_CONTACT, color: COLOR, underline: {} }),
              ]
            }),
            new TextRun({ text: "   \u2022   ", font: MLIGHT, size: SZ_CONTACT, color: ACCENT }),
            // Phone
            new TextRun({ text: "\u260E ", font: MLIGHT, size: SZ_CONTACT, color: ACCENT }),
            new TextRun({ text: phone, font: MLIGHT, size: SZ_CONTACT, color: COLOR }),
            new TextRun({ text: "   \u2022   ", font: MLIGHT, size: SZ_CONTACT, color: ACCENT }),
            // LinkedIn – hyperlink
            new ExternalHyperlink({
              link: linkedinUrl,
              children: [
                new TextRun({ text: "\uD83D\uDD17 ", font: MLIGHT, size: SZ_CONTACT, color: ACCENT }),
                new TextRun({ text: linkedin, font: MLIGHT, size: SZ_CONTACT, color: COLOR, underline: {} }),
              ]
            }),
          ]
        }),

        spacer(110, 0),

        // ── SUMMARY ──────────────────────────────────────────────────────────
        sectionHeader("SUMMARY"),
        new Paragraph({
          spacing: { line: LINE, lineRule: "auto", before: 0, after: 0 },
          indent: { left: 0, right: 0 },
          children: summaryTextRuns
        }),

        // ── EXPERIENCE ───────────────────────────────────────────────────────
        sectionHeader("EXPERIENCE"),
        ...experienceChildren,

        // ── SKILLS ───────────────────────────────────────────────────────────
        sectionHeader("SKILLS"),
        new Paragraph({
          spacing: { line: LINE, lineRule: "auto", before: 42, after: 0 },
          children: [
            new TextRun({ text: "Talent Acquisition: ", bold: true, font: MBOLD, size: SZ_BODY, color: COLOR }),
            new TextRun({ text: formatSkillList(skills.talent_acquisition), font: MLIGHT, size: SZ_BODY, color: COLOR }),
          ]
        }),
        new Paragraph({
          spacing: { line: LINE, lineRule: "auto", before: 20, after: 0 },
          children: [
            new TextRun({ text: "HR Operations: ", bold: true, font: MBOLD, size: SZ_BODY, color: COLOR }),
            new TextRun({ text: formatSkillList(skills.hr_operations), font: MLIGHT, size: SZ_BODY, color: COLOR }),
          ]
        }),
        new Paragraph({
          spacing: { line: LINE, lineRule: "auto", before: 20, after: 0 },
          children: [
            new TextRun({ text: "Technical Tools: ", bold: true, font: MBOLD, size: SZ_BODY, color: COLOR }),
            new TextRun({ text: formatSkillList(skills.technical_tools), font: MLIGHT, size: SZ_BODY, color: COLOR }),
          ]
        }),

        // ── EDUCATION ────────────────────────────────────────────────────────
        sectionHeader("EDUCATION"),
        ...educationChildren,
      ]
    }]
  });

  return Packer.toBuffer(doc);
}
