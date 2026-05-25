const {
  Document, Packer, Paragraph, TextRun, AlignmentType,
  LevelFormat, BorderStyle, TabStopType, TabStopPosition,
  ExternalHyperlink, PageOrientation
} = require('docx');
const fs = require('fs');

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
function section(text) {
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

/** Job title (left) | dates (right-aligned) */
function jobTitle(title, dates) {
  return new Paragraph({
    spacing: { line: LINE, lineRule: "auto", before: 40, after: 0 },
    indent:  { left: 0, right: 0 },
    tabStops: [{ type: TabStopType.RIGHT, position: 10800 }],
    children: [
      new TextRun({ text: title, bold: true, font: MBOLD, size: SZ_TITLE, color: ACCENT }),
      new TextRun({ text: "\t",  font: MLIGHT, size: SZ_BODY, color: COLOR }),
      new TextRun({ text: dates, font: MLIGHT, size: SZ_BODY, color: COLOR }),
    ]
  });
}

/** Company name in accent (left) | location (right-aligned) */
function companyLine(company, location) {
  return new Paragraph({
    spacing: { line: LINE, lineRule: "auto", before: 0, after: 0 },
    indent:  { left: 0, right: 0 },
    tabStops: [{ type: TabStopType.RIGHT, position: 10800 }],
    children: [
      new TextRun({ text: company,  bold: true, font: MBOLD,  size: SZ_BODY, color: ACCENT }),
      new TextRun({ text: "\t",     font: MLIGHT, size: SZ_BODY, color: COLOR }),
      new TextRun({ text: location, font: MLIGHT, size: SZ_BODY, color: COLOR }),
    ]
  });
}

/** Body paragraph (summary, etc.) */
function body(segments) {
  const children = segments.map(s =>
    new TextRun({
      text: s.text,
      bold: s.bold || false,
      font: s.bold ? MBOLD : MLIGHT,
      size: SZ_BODY,
      color: COLOR
    })
  );
  return new Paragraph({
    spacing: { line: LINE, lineRule: "auto", before: 0, after: 0 },
    indent:  { left: 0, right: 0 },
    children
  });
}

function spacer(before = 0, after = 0) {
  return new Paragraph({
    spacing: { line: LINE, lineRule: "auto", before, after },
    children: [new TextRun({ text: "", size: SZ_BODY })]
  });
}

// bold / norm helpers
const b = t => ({ text: t, bold: true });
const n = t => ({ text: t, bold: false });

// ── DOCUMENT ─────────────────────────────────────────────────────────────────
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

      // ── NAME ───────────────────────────────────────────────────────────────
      new Paragraph({
        alignment: AlignmentType.CENTER,
        spacing: { line: LINE, lineRule: "auto", before: 0, after: 0 },
        children: [
          new TextRun({ text: "Shreya Palit", bold: true, font: MBOLD, size: SZ_NAME, color: ACCENT })
        ]
      }),

      // ── TAGLINE ────────────────────────────────────────────────────────────
      new Paragraph({
        alignment: AlignmentType.CENTER,
        spacing: { line: LINE, lineRule: "auto", before: 42, after: 0 },
        children: [
          new TextRun({ text: "Talent Acquisition Specialist  |  Full-Cycle Recruitment  |  IT & Non-Tech Hiring  |  Employer Branding", font: MLIGHT, size: 20, color: COLOR })
        ]
      }),

      // ── CONTACT LINE ───────────────────────────────────────────────────────
      new Paragraph({
        alignment: AlignmentType.CENTER,
        spacing: { line: LINE, lineRule: "auto", before: 42, after: 0 },
        children: [
          // Location
          new TextRun({ text: "\uD83D\uDCCD ", font: MLIGHT, size: SZ_CONTACT, color: ACCENT }),
          new TextRun({ text: "Bangalore, India", font: MLIGHT, size: SZ_CONTACT, color: COLOR }),
          new TextRun({ text: "   \u2022   ", font: MLIGHT, size: SZ_CONTACT, color: ACCENT }),
          // Email – hyperlink
          new ExternalHyperlink({
            link: "mailto:shreyapalit7@gmail.com",
            children: [
              new TextRun({ text: "\u2709 ", font: MLIGHT, size: SZ_CONTACT, color: ACCENT }),
              new TextRun({ text: "shreyapalit7@gmail.com", font: MLIGHT, size: SZ_CONTACT, color: COLOR, underline: {} }),
            ]
          }),
          new TextRun({ text: "   \u2022   ", font: MLIGHT, size: SZ_CONTACT, color: ACCENT }),
          // Phone
          new TextRun({ text: "\u260E ", font: MLIGHT, size: SZ_CONTACT, color: ACCENT }),
          new TextRun({ text: "+91 8603 666 537", font: MLIGHT, size: SZ_CONTACT, color: COLOR }),
          new TextRun({ text: "   \u2022   ", font: MLIGHT, size: SZ_CONTACT, color: ACCENT }),
          // LinkedIn – hyperlink
          new ExternalHyperlink({
            link: "https://linkedin.com/in/shreya-palit-59b5471a7",
            children: [
              new TextRun({ text: "\uD83D\uDD17 ", font: MLIGHT, size: SZ_CONTACT, color: ACCENT }),
              new TextRun({ text: "linkedin.com/in/shreya-palit-59b5471a7", font: MLIGHT, size: SZ_CONTACT, color: COLOR, underline: {} }),
            ]
          }),
        ]
      }),

      spacer(110, 0),

      // ── SUMMARY ────────────────────────────────────────────────────────────
      section("SUMMARY"),
      body([
        n("HR professional with "),
        b("2+ years of full-cycle talent acquisition experience"),
        n(" across high-growth startups and enterprise environments. Proven ability to manage "),
        b("50+ simultaneous roles with 95%+ candidate satisfaction"),
        n(", support a "),
        b("500+ store expansion strategy"),
        n(", and deliver a "),
        b("20% reduction in time-to-hire"),
        n(" through structured process optimization. Experienced in non-tech, SDE, and Product Manager hiring across Executive to Director levels, with strong ATS proficiency and data-driven reporting."),
      ]),

      // ── EXPERIENCE ─────────────────────────────────────────────────────────
      section("EXPERIENCE"),

      // JUMBOTAIL
      jobTitle("People Experience Associate", "August 2025 – Present"),
      companyLine("Jumbotail", "Bangalore"),

      ...[
        // Bold: the achievement (what scale) + the scope. Remove: process step details
        [b("Managed end-to-end recruitment"), n(" across "), b("50+ simultaneous requisitions"), n(" including senior leadership positions, partnering with hiring managers from intake briefing through offer rollout and onboarding.")],
        // Bold: the pipeline outcome + the business context
        [n("Built proactive talent pipelines through talent mapping and passive sourcing, supporting "), b("headcount planning for the J24 B2C 500+ store expansion strategy"), n(".")],
        // Bold: the metric that proves quality — 2 phrases, clean
        [n("Conducted "), b("50+ competency-based behavioral interviews"), n(" using a structured evaluation framework, maintaining "), b("95%+ candidate satisfaction scores"), n(" through transparent, timely communication.")],
        // Bold: just the deliverable — the calibration work is the point
        [n("Partnered with hiring managers across business and tech functions for "), b("role intake briefings, job scoping, and evaluation calibration"), n(", ensuring alignment between talent strategy and business hiring goals.")],
        // Fixed: ATS is a tool, not something with a lifecycle. Bold: role type + seniority range
        [n("Led "), b("non-technical B2B and B2C recruitment from Executive to Director level"), n(", sourcing via LinkedIn Recruiter and Naukri using Boolean search, and managing the end-to-end recruitment lifecycle through the ATS.")],
        // Bold: the roles recruited for — that's the key signal. Remove: "technical recruitment" and "cross-functional"
        [n("Delivered end-to-end hiring for "), b("Software Development Engineer and Product Manager roles"), n(", assessing technical depth and product thinking across multi-round panels with engineering and business stakeholders.")],
      ].map(segs => new Paragraph({
        numbering: { reference: "rezi-bullets", level: 0 },
        spacing: { line: LINE, lineRule: "auto", before: 42, after: 0 },
        children: segs.map(s => new TextRun({ text: s.text, bold: s.bold || false, font: s.bold ? MBOLD : MLIGHT, size: SZ_BODY, color: COLOR }))
      })),

      spacer(110, 0),

      // DELOITTE
      jobTitle("Learning Operations Analyst (Contract)", "November 2024 – January 2025"),
      companyLine("Deloitte (SourceOne)", "Bangalore"),

      ...[
        [n("Delivered training programs for offshore clients across multiple organizational levels, improving program relevance through "), b("structured feedback integration"), n(" and continuous iteration on content.")],
        [n("Leveraged "), b("Tableau dashboards and Cornerstone LMS"), n(" to track learner performance metrics, identifying skill gaps and optimising training content delivery for measurable outcomes.")],
        [n("Improved "), b("reporting accuracy and learning outcomes by 15%"), n(" through data-driven HR analytics and targeted process optimisation recommendations across program cycles.")],
      ].map(segs => new Paragraph({
        numbering: { reference: "rezi-bullets", level: 0 },
        spacing: { line: LINE, lineRule: "auto", before: 42, after: 0 },
        children: segs.map(s => new TextRun({ text: s.text, bold: s.bold || false, font: s.bold ? MBOLD : MLIGHT, size: SZ_BODY, color: COLOR }))
      })),

      spacer(110, 0),

      // ADITYA BIRLA
      jobTitle("HR Executive", "May 2024 – October 2024"),
      companyLine("Aditya Birla Housing Finance", "Bangalore"),

      ...[
        [n("Screened "), b("100+ resumes and conducted 60+ structured interviews"), n(", maintaining detailed evaluation and compliance documentation for hiring team reference and audit readiness.")],
        [n("Coordinated interview scheduling for "), b("40+ candidates across multi-round processes"), n(", achieving a "), b("95% on-time execution rate"), n(" while managing competing stakeholder availability.")],
        [n("Managed pre-boarding and onboarding documentation for "), b("25+ new hires"), n(", ensuring regulatory compliance and smooth organisational entry across all administrative requirements.")],
        [n("Maintained real-time candidate pipeline tracking through ATS, delivering "), b("weekly recruitment metrics and hiring progress dashboards"), n(" to management for data-driven decision-making.")],
      ].map(segs => new Paragraph({
        numbering: { reference: "rezi-bullets", level: 0 },
        spacing: { line: LINE, lineRule: "auto", before: 42, after: 0 },
        children: segs.map(s => new TextRun({ text: s.text, bold: s.bold || false, font: s.bold ? MBOLD : MLIGHT, size: SZ_BODY, color: COLOR }))
      })),

      spacer(110, 0),

      // TATA STEEL
      new Paragraph({
        spacing: { line: LINE, lineRule: "auto", before: 40, after: 0 },
        keepNext: true,
        tabStops: [{ type: TabStopType.RIGHT, position: 10800 }],
        children: [
          new TextRun({ text: "HR Trainee", bold: true, font: MBOLD, size: SZ_TITLE, color: ACCENT }),
          new TextRun({ text: "\t",  font: MLIGHT, size: SZ_BODY, color: COLOR }),
          new TextRun({ text: "May 2023 – July 2023", font: MLIGHT, size: SZ_BODY, color: COLOR }),
        ]
      }),
      new Paragraph({
        spacing: { line: LINE, lineRule: "auto", before: 0, after: 0 },
        keepNext: true,
        tabStops: [{ type: TabStopType.RIGHT, position: 10800 }],
        children: [
          new TextRun({ text: "Tata Steel",  bold: true, font: MBOLD,  size: SZ_BODY, color: ACCENT }),
          new TextRun({ text: "\t",     font: MLIGHT, size: SZ_BODY, color: COLOR }),
          new TextRun({ text: "Jamshedpur", font: MLIGHT, size: SZ_BODY, color: COLOR }),
        ]
      }),

      ...[
        { segs: [n("Drafted "), b("8+ comprehensive job descriptions"), n(" aligned with competency frameworks and employer branding standards, supporting structured requisition management across departments.")], keepNext: true },
        { segs: [n("Reduced "), b("time-to-fill by 20%"), n(" through interview scheduling optimisation and systematic recruitment process streamlining across multiple hiring functions.")], keepNext: false },
      ].map(({ segs, keepNext }) => new Paragraph({
        numbering: { reference: "rezi-bullets", level: 0 },
        spacing: { line: LINE, lineRule: "auto", before: 42, after: 0 },
        keepNext,
        children: segs.map(s => new TextRun({ text: s.text, bold: s.bold || false, font: s.bold ? MBOLD : MLIGHT, size: SZ_BODY, color: COLOR }))
      })),

      // ── SKILLS ─────────────────────────────────────────────────────────────
      section("SKILLS"),

      new Paragraph({
        spacing: { line: LINE, lineRule: "auto", before: 42, after: 0 },
        children: [
          new TextRun({ text: "Talent Acquisition: ",  bold: true, font: MBOLD,  size: SZ_BODY, color: COLOR }),
          new TextRun({ text: "Full-Cycle Recruitment, High-Volume Hiring, Talent Pipeline Development, Boolean Search, Passive Candidate Sourcing, Talent Mapping, Competency-Based Interviewing, Offer Negotiation, Onboarding & Compliance", font: MLIGHT, size: SZ_BODY, color: COLOR }),
        ]
      }),
      new Paragraph({
        spacing: { line: LINE, lineRule: "auto", before: 20, after: 0 },
        children: [
          new TextRun({ text: "HR Operations: ",       bold: true, font: MBOLD,  size: SZ_BODY, color: COLOR }),
          new TextRun({ text: "Requisition Management, Headcount Planning, Recruitment Funnel Management, Stakeholder Management, Candidate Experience, Employer Branding, Recruitment Metrics & Reporting, HR Analytics, Process Optimization", font: MLIGHT, size: SZ_BODY, color: COLOR }),
        ]
      }),
      new Paragraph({
        spacing: { line: LINE, lineRule: "auto", before: 20, after: 0 },
        children: [
          new TextRun({ text: "Technical Tools: ",     bold: true, font: MBOLD,  size: SZ_BODY, color: COLOR }),
          new TextRun({ text: "Applicant Tracking Systems (ATS), LinkedIn Recruiter, Naukri, Tableau, Cornerstone LMS, Microsoft Excel", font: MLIGHT, size: SZ_BODY, color: COLOR }),
        ]
      }),

      // ── EDUCATION ──────────────────────────────────────────────────────────
      section("EDUCATION"),

      new Paragraph({
        spacing: { line: LINE, lineRule: "auto", before: 42, after: 0 },
        children: [
          new TextRun({ text: "Master of Business Administration in Human Resource Management", bold: true, font: MBOLD, size: SZ_BODY, color: COLOR })
        ]
      }),
      new Paragraph({
        spacing: { line: LINE, lineRule: "auto", before: 0, after: 0 },
        tabStops: [{ type: TabStopType.RIGHT, position: 10800 }],
        children: [
          new TextRun({ text: "Christ University",   font: MLIGHT, size: SZ_BODY, color: COLOR }),
          new TextRun({ text: "\t",                  font: MLIGHT, size: SZ_BODY, color: COLOR }),
          new TextRun({ text: "Bangalore  ·  2024",  font: MLIGHT, size: SZ_BODY, color: COLOR }),
        ]
      }),

      new Paragraph({
        spacing: { line: LINE, lineRule: "auto", before: 10, after: 0 },
        children: [
          new TextRun({ text: "Bachelor of Arts in Journalism and Mass Communication", bold: true, font: MBOLD, size: SZ_BODY, color: COLOR })
        ]
      }),
      new Paragraph({
        spacing: { line: LINE, lineRule: "auto", before: 0, after: 0 },
        tabStops: [{ type: TabStopType.RIGHT, position: 10800 }],
        children: [
          new TextRun({ text: "Adamas University",  font: MLIGHT, size: SZ_BODY, color: COLOR }),
          new TextRun({ text: "\t",                 font: MLIGHT, size: SZ_BODY, color: COLOR }),
          new TextRun({ text: "Kolkata  ·  2022",   font: MLIGHT, size: SZ_BODY, color: COLOR }),
        ]
      }),

    ]
  }]
});

Packer.toBuffer(doc).then(buffer => {
  fs.writeFileSync("/home/claude/Shreya_Palit_Resume_Rezi.docx", buffer);
  console.log("DOCX created.");
});
