'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import InlineEditor from './InlineEditor';
import baseResume from '../../context/BASE_RESUME.json';

// ── SEGMENTATION ALGORITHM FOR BULLETS ────────────────────────────────────────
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
  
  // Sort matches by start index, then by length descending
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

// ── FORMAT CONVERSION HELPERS ────────────────────────────────────────────────
function markdownToHtml(md) {
  if (!md) return '';
  const parts = md.split('**');
  return parts.map((part, index) => {
    return index % 2 === 1 ? `<strong>${part}</strong>` : part;
  }).join('');
}

function htmlToMarkdown(html) {
  if (typeof window === 'undefined') return html;
  const parser = new DOMParser();
  const doc = parser.parseFromString(html, 'text/html');
  
  const strongs = doc.querySelectorAll('strong, b');
  strongs.forEach(el => {
    el.replaceWith(`**${el.textContent}**`);
  });
  
  return doc.body.textContent || '';
}

function bulletToHtml(text, boldPhrases) {
  const segments = getBulletSegments(text, boldPhrases);
  return segments.map(seg => {
    return seg.bold ? `<strong>${seg.text}</strong>` : seg.text;
  }).join('');
}

function parseEditorHtml(html) {
  if (typeof window === 'undefined') return { text: html, bold_phrases: [] };
  const parser = new DOMParser();
  const doc = parser.parseFromString(html, 'text/html');
  
  const boldPhrases = [];
  const strongs = doc.querySelectorAll('strong, b');
  strongs.forEach(el => {
    const text = el.textContent.trim();
    if (text) {
      boldPhrases.push(text);
    }
  });
  
  const plainText = doc.body.textContent || '';
  return {
    text: plainText,
    bold_phrases: boldPhrases
  };
}

// ── DYNAMIC COMPARISON CHANGELOG GENERATOR ────────────────────────────────────
const analyzeChanges = (baseText, tailoredText, tailoredBold) => {
  const changes = [];
  
  // 1. Check for bolding changes
  if (tailoredBold && tailoredBold.length > 0) {
    changes.push(`Highlighted key phrases for visual scanning: ${tailoredBold.map(b => `"${b}"`).join(', ')}`);
  }
  
  // 2. Check for keywords added
  const cleanBase = baseText.toLowerCase().replace(/[^a-z0-9\s]/g, '');
  const cleanTailored = tailoredText.toLowerCase().replace(/[^a-z0-9\s]/g, '');
  
  const terms = ['sourcing', 'talent pipeline', 'metrics', 'process standardization', 'compliance', 'competency-based', 'ats', 'satisfaction'];
  const addedTerms = terms.filter(t => cleanTailored.includes(t) && !cleanBase.includes(t));
  if (addedTerms.length > 0) {
    changes.push(`Integrated target keywords: ${addedTerms.map(t => `"${t}"`).join(', ')}`);
  }

  // 3. Check for metrics
  const hasMetricBase = /\b\d+(%|\+)/.test(baseText) || /percent|reduction|improvement|faster/.test(baseText.toLowerCase());
  const hasMetricTailored = /\b\d+(%|\+)/.test(tailoredText) || /percent|reduction|improvement|faster/.test(tailoredText.toLowerCase());
  
  if (hasMetricTailored && !hasMetricBase) {
    changes.push("Injected outcome metric to demonstrate quantitative impact");
  } else if (hasMetricTailored) {
    const baseNums = baseText.match(/\b\d+/g) || [];
    const tailoredNums = tailoredText.match(/\b\d+/g) || [];
    if (JSON.stringify(baseNums) !== JSON.stringify(tailoredNums)) {
      changes.push("Updated performance metrics for alignment");
    }
  }

  // 4. Phrasing structure
  if (baseText.trim() !== tailoredText.trim() && changes.length === 0) {
    changes.push("Restructured sentence phrasing for strong active verbs and clarity");
  } else if (baseText.trim() !== tailoredText.trim()) {
    changes.push("Restructured phrasing to weave in keywords and maintain Caliber formatting guidelines");
  }
  
  return changes;
};

// ── EDITABLE INLINE TEXT INPUT COMPONENT ──────────────────────────────────────
function EditableField({ value, onSave, label, className }) {
  const [editing, setEditing] = useState(false);
  const [tempValue, setTempValue] = useState(value);

  useEffect(() => {
    setTempValue(value);
  }, [value]);

  const handleSave = () => {
    setEditing(false);
    onSave(tempValue);
  };

  if (editing) {
    return (
      <input
        type="text"
        value={tempValue}
        onChange={(e) => setTempValue(e.target.value)}
        onBlur={handleSave}
        onKeyDown={(e) => {
          if (e.key === 'Enter') {
            handleSave();
          }
        }}
        className="border border-slate-300 rounded px-1 py-0.5 text-slate-800 focus:outline-none focus:ring-1 focus:ring-[#4242a1] focus:border-[#4242a1] text-[10px] bg-white inline-block w-40"
        autoFocus
      />
    );
  }

  return (
    <span 
      onClick={() => setEditing(true)}
      className={`hover:bg-slate-100 hover:border-b hover:border-slate-400 cursor-pointer rounded px-1 transition duration-150 ${className}`}
      title={`Click to edit ${label}`}
    >
      {value || `[Click to add ${label}]`}
    </span>
  );
}

// ── MAIN COMPONENT ───────────────────────────────────────────────────────────
export default function ResumeEditor() {
  const router = useRouter();
  const [resume, setResume] = useState(null);
  const [pdfLoading, setPdfLoading] = useState(false);
  const [error, setError] = useState('');
  
  // Navigation Tabs: 'view' (Interactive Preview) | 'review' (Checker Panel)
  const [activeTab, setActiveTab] = useState('view');

  // Maker-Checker state
  const [approvedBullets, setApprovedBullets] = useState({});
  const [reviewIndex, setReviewIndex] = useState(0);

  // Tagline edits
  const [isEditingTagline, setIsEditingTagline] = useState(false);
  const [taglineInput, setTaglineInput] = useState('');

  // Active highlights
  const [highlightedKeyword, setHighlightedKeyword] = useState(null);

  // TipTap editing sections
  const [editingSection, setEditingSection] = useState(null); // 'summary', 'skills_ta', 'skills_ops', 'skills_tools', or 'bullet_expIdx_bulletIdx'

  // LinkedIn Referral Message state
  const [linkedinMessage, setLinkedinMessage] = useState('');
  const [linkedinCharCount, setLinkedinCharCount] = useState(0);
  const [linkedinError, setLinkedinError] = useState(null);
  const [copied, setCopied] = useState(false);
  const [hasFetchedMessage, setHasFetchedMessage] = useState(false);

  const fetchLinkedInMessage = async (currentResume) => {
    if (hasFetchedMessage) return;
    setHasFetchedMessage(true);

    const jd_title = currentResume.meta?.jd_title || currentResume.jd_metadata?.title || 'Role';
    const jd_company = currentResume.meta?.jd_company || currentResume.jd_metadata?.company || 'Company';
    const keywords = currentResume.keyword_coverage_report?.high_compatibility_covered?.slice(0, 3) || [];

    try {
      const response = await fetch('/api/generate-linkedin-message', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          job_title: jd_title,
          company: jd_company,
          top_keywords: keywords
        })
      });

      const data = await response.json();
      if (data.status === 'success') {
        setLinkedinMessage(data.message);
        setLinkedinCharCount(data.character_count);
      } else {
        setLinkedinError('Failed to generate message');
      }
    } catch (err) {
      console.error(err);
      setLinkedinError('Failed to generate message');
    }
  };

  useEffect(() => {
    if (resume && !hasFetchedMessage) {
      fetchLinkedInMessage(resume);
    }
  }, [resume, hasFetchedMessage]);

  useEffect(() => {
    const rawTailored = sessionStorage.getItem('tailored_resume');
    if (!rawTailored) {
      router.push('/');
      return;
    }
    try {
      const parsed = JSON.parse(rawTailored);
      setResume(parsed);
      setTaglineInput(parsed.candidate.tagline);
    } catch (e) {
      console.error(e);
      router.push('/');
    }
  }, [router]);

  // Sync state changes back to sessionStorage for auto-saving persistence
  useEffect(() => {
    if (resume) {
      sessionStorage.setItem('tailored_resume', JSON.stringify(resume));
    }
  }, [resume]);

  // Exporters
  const handleDownloadDocx = async () => {
    if (!resume) return;
    setError('');
    try {
      const res = await fetch('/api/export-docx', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ resume })
      });
      if (!res.ok) throw new Error('DOCX generation failed');
      const blob = await res.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      const company = resume.meta?.jd_company || 'Tailored';
      const dateStr = new Date().toISOString().split('T')[0];
      a.download = `Shreya_Palit_${company.replace(/[^a-zA-Z0-9-_]/g, '_')}_${dateStr}.docx`;
      document.body.appendChild(a);
      a.click();
      a.remove();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleDownloadPdf = async () => {
    if (!resume) return;
    setError('');
    setPdfLoading(true);
    try {
      const res = await fetch('/api/export-pdf', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ resume })
      });
      if (!res.ok) {
        const errData = await res.json();
        throw new Error(errData.error || 'PDF generation failed. Ensure LibreOffice is installed.');
      }
      const blob = await res.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      const company = resume.meta?.jd_company || 'Tailored';
      const dateStr = new Date().toISOString().split('T')[0];
      a.download = `Shreya_Palit_${company.replace(/[^a-zA-Z0-9-_]/g, '_')}_${dateStr}.pdf`;
      document.body.appendChild(a);
      a.click();
      a.remove();
    } catch (err) {
      setError(err.message);
    } finally {
      setPdfLoading(false);
    }
  };

  const handleStartOver = () => {
    sessionStorage.removeItem('jd_data');
    sessionStorage.removeItem('keyword_data');
    sessionStorage.removeItem('tailored_resume');
    router.push('/');
  };

  // Header edits
  const saveCandidateField = (field, val) => {
    setResume(prev => ({
      ...prev,
      candidate: {
        ...prev.candidate,
        [field]: val
      }
    }));
  };

  const handleSaveTagline = () => {
    saveCandidateField('tagline', taglineInput);
    setIsEditingTagline(false);
  };

  // Summary inline edit
  const saveSummary = (html) => {
    const markdown = htmlToMarkdown(html);
    setResume(prev => ({
      ...prev,
      summary: markdown
    }));
    setEditingSection(null);
  };

  // Bullet edits
  const saveBullet = (html, expIdx, bulletIdx) => {
    const parsed = parseEditorHtml(html);
    setResume(prev => {
      const newExp = [...prev.experience];
      newExp[expIdx].bullets[bulletIdx] = parsed;
      return {
        ...prev,
        experience: newExp
      };
    });
    setEditingSection(null);

    // Auto approve on manual edit
    const expId = resume.experience[expIdx].id;
    setApprovedBullets(prev => ({
      ...prev,
      [`${expId}_${bulletIdx}`]: 'approved'
    }));
  };

  const deleteBullet = (expIdx, bulletIdx) => {
    if (resume.experience[expIdx].bullets.length <= 1) {
      setError('Cannot delete last bullet. Each job must have at least one experience bullet.');
      setTimeout(() => setError(''), 5000);
      return;
    }
    setResume(prev => {
      const newExp = [...prev.experience];
      newExp[expIdx].bullets = newExp[expIdx].bullets.filter((_, idx) => idx !== bulletIdx);
      return {
        ...prev,
        experience: newExp
      };
    });
  };

  const addBullet = (expIdx) => {
    setResume(prev => {
      const newExp = [...prev.experience];
      const newBullets = [...newExp[expIdx].bullets, { text: 'New experience bullet description.', bold_phrases: [] }];
      newExp[expIdx].bullets = newBullets;
      
      // Auto-edit newly added bullet
      setTimeout(() => {
        setEditingSection(`bullet_${expIdx}_${newBullets.length - 1}`);
      }, 50);

      return {
        ...prev,
        experience: newExp
      };
    });
  };

  // Skills edits
  const saveSkills = (html, key) => {
    const parser = new DOMParser();
    const doc = parser.parseFromString(html, 'text/html');
    const text = doc.body.textContent || '';
    const list = text.split(/[|,]/).map(s => s.trim()).filter(Boolean);

    setResume(prev => ({
      ...prev,
      skills: {
        ...prev.skills,
        [key]: list
      }
    }));
    setEditingSection(null);
  };

  // Locations scanner for dashboard
  const findKeywordLocations = (kw) => {
    if (!resume || !kw) return [];
    const locations = [];
    const kwLower = kw.toLowerCase();

    if (resume.summary && resume.summary.toLowerCase().includes(kwLower)) {
      locations.push('Summary');
    }

    resume.experience.forEach(exp => {
      exp.bullets.forEach((bullet, bIdx) => {
        if (bullet.text && bullet.text.toLowerCase().includes(kwLower)) {
          locations.push(`${exp.company} B${bIdx + 1}`);
        }
      });
    });

    let inSkills = false;
    Object.values(resume.skills).forEach(skillsArray => {
      skillsArray.forEach(skill => {
        if (skill.toLowerCase().includes(kwLower)) inSkills = true;
      });
    });
    if (inSkills) locations.push('Skills');

    return locations;
  };

  // Click keyword scrolls & outlines
  const handleKeywordClick = (kw) => {
    const active = highlightedKeyword === kw;
    const nextKw = active ? null : kw;
    setHighlightedKeyword(nextKw);

    if (nextKw) {
      setTimeout(() => {
        const target = document.querySelector('.keyword-highlight');
        if (target) {
          target.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }
      }, 80);
    }
  };

  // Multi-format highlighting renderer
  const renderTextWithHighlight = (text, boldPhrases, highlightedKeyword) => {
    const segments = getBulletSegments(text, boldPhrases);
    
    if (!highlightedKeyword) {
      return segments.map((seg, idx) => (
        <span key={idx} className={seg.bold ? 'font-bold text-[#4242a1]' : ''}>
          {seg.text}
        </span>
      ));
    }

    const result = [];
    const kwLower = highlightedKeyword.toLowerCase();
    
    segments.forEach((seg, segIdx) => {
      const segText = seg.text;
      const segTextLower = segText.toLowerCase();
      let startIdx = 0;
      let matchIdx = segTextLower.indexOf(kwLower);
      
      if (matchIdx === -1) {
        result.push(
          <span key={`${segIdx}-flat`} className={seg.bold ? 'font-bold text-[#4242a1]' : ''}>
            {segText}
          </span>
        );
        return;
      }
      
      const subElements = [];
      while (matchIdx !== -1) {
        if (matchIdx > startIdx) {
          subElements.push(
            <span key={`pre-${startIdx}`} className={seg.bold ? 'font-bold text-[#4242a1]' : ''}>
              {segText.substring(startIdx, matchIdx)}
            </span>
          );
        }
        
        const matchedText = segText.substring(matchIdx, matchIdx + highlightedKeyword.length);
        subElements.push(
          <span 
            key={`match-${matchIdx}`} 
            className={`keyword-highlight font-bold border-2 border-[#4242a1] bg-yellow-100/70 text-[#2e3d50] px-0.5 rounded ${seg.bold ? 'text-[#4242a1]' : ''}`}
          >
            {matchedText}
          </span>
        );
        
        startIdx = matchIdx + highlightedKeyword.length;
        matchIdx = segTextLower.indexOf(kwLower, startIdx);
      }
      
      if (startIdx < segText.length) {
        subElements.push(
          <span key={`post-${startIdx}`} className={seg.bold ? 'font-bold text-[#4242a1]' : ''}>
            {segText.substring(startIdx)}
          </span>
        );
      }
      
      result.push(<span key={segIdx}>{subElements}</span>);
    });
    
    return result;
  };

  const highlightSkill = (skill, highlightedKeyword) => {
    if (!highlightedKeyword || !skill) return skill;
    const kwLower = highlightedKeyword.toLowerCase();
    const skillLower = skill.toLowerCase();
    
    if (skillLower.includes(kwLower)) {
      const idx = skillLower.indexOf(kwLower);
      const pre = skill.substring(0, idx);
      const match = skill.substring(idx, idx + highlightedKeyword.length);
      const post = skill.substring(idx + highlightedKeyword.length);
      return (
        <span>
          {pre}
          <span className="keyword-highlight font-bold border-2 border-[#4242a1] bg-yellow-100/70 text-[#2e3d50] px-0.5 rounded">
            {match}
          </span>
          {post}
        </span>
      );
    }
    return skill;
  };

  if (!resume) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <div className="animate-pulse text-slate-500 text-sm">Loading resume editor...</div>
      </div>
    );
  }

  // Dashboard keywords lists
  const highConf = resume.keyword_coverage_report?.high_compatibility_covered || [];
  const lowConf = resume.keyword_coverage_report?.low_compatibility_covered || [];
  const missed = [
    ...(resume.keyword_coverage_report?.high_compatibility_missed || []),
    ...(resume.keyword_coverage_report?.low_compatibility_missed || [])
  ];

  // Selected count
  const totalKeywords = highConf.length + lowConf.length + missed.length;
  const coveredKeywords = highConf.length + lowConf.length;

  // Real Customization Summary Counts
  const originalKeywordCount = 6;
  const tailoredKeywordCount = coveredKeywords;
  const keywordsAdded = tailoredKeywordCount - originalKeywordCount;

  // High compatibility details
  const highConfTotal = highConf.length + (resume.keyword_coverage_report?.high_compatibility_missed || []).length;
  const lowConfTotal = lowConf.length + (resume.keyword_coverage_report?.low_compatibility_missed || []).length;
  const unselectedCount = missed.length;

  // Flattened contact values
  const email = resume.candidate.email || '';
  const phone = resume.candidate.phone || '';
  const location = resume.candidate.location || '';
  const linkedin = resume.candidate.linkedin || '';

  // Get all bullets in flat format for Review Checker Tab
  const getFlatBullets = () => {
    const flat = [];
    resume.experience.forEach((exp, expIdx) => {
      exp.bullets.forEach((bullet, bulletIdx) => {
        const baseExp = baseResume.experience.find(e => e.id === exp.id);
        const baseBullet = baseExp && baseExp.bullets[bulletIdx] ? baseExp.bullets[bulletIdx] : { text: '', bold_phrases: [] };
        flat.push({
          id: `${exp.id}_${bulletIdx}`,
          employer: exp.company,
          role: exp.title,
          expIdx,
          bulletIdx,
          tailoredText: bullet.text,
          tailoredBoldPhrases: bullet.bold_phrases || [],
          baseText: typeof baseBullet === 'string' ? baseBullet : baseBullet.text,
          baseBoldPhrases: typeof baseBullet === 'string' ? [] : (baseBullet.bold_phrases || [])
        });
      });
    });
    return flat;
  };

  const flatBullets = getFlatBullets();
  const currentBullet = flatBullets[reviewIndex];

  // Checker Navigation Actions
  const handleApprove = (bullet) => {
    setApprovedBullets(prev => ({
      ...prev,
      [bullet.id]: 'approved'
    }));

    if (reviewIndex < flatBullets.length - 1) {
      setReviewIndex(reviewIndex + 1);
    }
  };

  const handleRevert = (bullet) => {
    setResume(prev => {
      const newExp = [...prev.experience];
      newExp[bullet.expIdx].bullets[bullet.bulletIdx] = {
        text: bullet.baseText,
        bold_phrases: bullet.baseBoldPhrases
      };
      return {
        ...prev,
        experience: newExp
      };
    });

    setApprovedBullets(prev => ({
      ...prev,
      [bullet.id]: 'reverted'
    }));

    if (reviewIndex < flatBullets.length - 1) {
      setReviewIndex(reviewIndex + 1);
    }
  };

  const handleEditFromReview = (bullet) => {
    setActiveTab('view');
    setEditingSection(`bullet_${bullet.expIdx}_${bullet.bulletIdx}`);
  };

  return (
    <main className="min-h-screen bg-slate-50 flex flex-col">
      {/* Top Header Bar */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-50 px-6 py-4 flex flex-col md:flex-row md:items-center md:justify-between shadow-sm">
        <div className="flex items-center space-x-4 mb-4 md:mb-0">
          <button 
            onClick={handleStartOver} 
            className="text-xs text-slate-500 hover:text-slate-700 bg-slate-100 hover:bg-slate-200 px-3 py-1.5 rounded-lg transition"
          >
            ← Start Over
          </button>
          <div>
            <h1 className="text-md font-bold text-slate-800">
              Shreya Palit&apos;s Resume Editor
            </h1>
            <p className="text-xs text-slate-400">
              Tailored for {resume.meta?.jd_company || 'Target Job'}
            </p>
          </div>
        </div>

        <div className="flex items-center space-x-3">
          {error && (
            <span className="text-xs text-red-500 mr-2 max-w-[250px] truncate" title={error}>
              ⚠️ Error: {error}
            </span>
          )}
          <button
            onClick={handleDownloadDocx}
            className="px-4 py-2 text-sm font-semibold border border-slate-200 bg-white hover:bg-slate-50 text-[#4242a1] rounded-xl transition"
          >
            Download DOCX
          </button>
          {/* Commented out Download PDF button for now
          <button
            onClick={handleDownloadPdf}
            disabled={pdfLoading}
            className="px-4 py-2 text-sm font-semibold bg-[#4242a1] hover:bg-[#343482] text-white rounded-xl shadow-md disabled:opacity-55 disabled:cursor-not-allowed transition flex items-center space-x-1.5"
          >
            {pdfLoading ? (
              <>
                <svg className="animate-spin h-4 w-4 text-white" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                </svg>
                <span>Exporting...</span>
              </>
            ) : (
              <span>Download PDF</span>
            )}
          </button>
          */}
        </div>
      </header>

      {/* Editor Grid Container */}
      <div className="flex-1 flex flex-row overflow-hidden h-[calc(100vh-73px)]">
        
        {/* KEYWORD COVERAGE SIDEBAR */}
        <aside className="w-[280px] bg-white border-r border-slate-200 flex flex-col flex-shrink-0 overflow-y-auto">
          <div className="p-5 border-b border-slate-100">
            <h2 className="text-xs font-extrabold text-[#2e3d50] uppercase tracking-wider">
              Keyword Coverage ({coveredKeywords}/{totalKeywords})
            </h2>
            <p className="text-[10px] text-slate-400 mt-1">
              Click a keyword to highlight its matches in the resume
            </p>
          </div>

          <div className="flex-1 p-5 space-y-6">
            {/* High Confidence */}
            <div>
              <h3 className="text-[11px] font-bold text-slate-800 flex items-center justify-between mb-3">
                <span className="flex items-center space-x-1.5">
                  <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
                  <span>HIGH COMPATIBILITY</span>
                </span>
                <span className="text-[10px] font-semibold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-full">
                  {highConf.length}
                </span>
              </h3>
              <ul className="space-y-2">
                {highConf.map(kw => {
                  const active = highlightedKeyword === kw;
                  const locs = findKeywordLocations(kw);
                  return (
                    <li key={kw} className="text-[11px]">
                      <button
                        onClick={() => handleKeywordClick(kw)}
                        className={`w-full text-left font-semibold px-2 py-1.5 rounded transition ${
                          active 
                            ? 'bg-[#4242a1] text-white' 
                            : 'text-slate-700 hover:bg-slate-50 border border-transparent hover:border-slate-100'
                        }`}
                      >
                        ✅ {kw}
                      </button>
                      <span className="text-[9px] text-slate-400 block ml-5 mt-0.5 leading-tight">
                        └─ {locs.length > 0 ? locs.join(', ') : 'Not found in resume'}
                      </span>
                    </li>
                  );
                })}
              </ul>
            </div>

            {/* Low Confidence */}
            <div>
              <h3 className="text-[11px] font-bold text-slate-800 flex items-center justify-between mb-3">
                <span className="flex items-center space-x-1.5">
                  <span className="w-2 h-2 rounded-full bg-amber-500"></span>
                  <span>LOW COMPATIBILITY</span>
                </span>
                <span className="text-[10px] font-semibold text-amber-600 bg-amber-50 px-2 py-0.5 rounded-full">
                  {lowConf.length}
                </span>
              </h3>
              <ul className="space-y-2">
                {lowConf.map(kw => {
                  const active = highlightedKeyword === kw;
                  const locs = findKeywordLocations(kw);
                  return (
                    <li key={kw} className="text-[11px]">
                      <button
                        onClick={() => handleKeywordClick(kw)}
                        className={`w-full text-left font-semibold px-2 py-1.5 rounded transition ${
                          active 
                            ? 'bg-[#4242a1] text-white' 
                            : 'text-slate-700 hover:bg-slate-50 border border-transparent hover:border-slate-100'
                        }`}
                      >
                        ⚠️ {kw}
                      </button>
                      <span className="text-[9px] text-slate-400 block ml-5 mt-0.5 leading-tight">
                        └─ {locs.length > 0 ? locs.join(', ') : 'Not found in resume'}
                      </span>
                    </li>
                  );
                })}
              </ul>
            </div>

            {/* Missed Keywords */}
            <div>
              <h3 className="text-[11px] font-bold text-slate-800 flex items-center justify-between mb-3">
                <span className="flex items-center space-x-1.5">
                  <span className="w-2 h-2 rounded-full bg-slate-400"></span>
                  <span>MISSED KEYWORDS</span>
                </span>
                <span className="text-[10px] font-semibold text-slate-600 bg-slate-100 px-2 py-0.5 rounded-full">
                  {missed.length}
                </span>
              </h3>
              <ul className="space-y-1.5">
                {missed.map(kw => (
                  <li key={kw} className="text-[11px] text-slate-400 px-2 py-1 bg-slate-50 border border-slate-100 rounded">
                    ❌ {kw}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </aside>

        {/* Scrollable Work Area */}
        <div className="flex-1 flex flex-col overflow-y-auto">
          
          {/* RESUME CUSTOMIZATION SUMMARY CARD */}
          <div className="p-6">
            <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm max-w-[1000px] mx-auto w-full">
              <div className="border-b border-slate-100 pb-3 mb-4">
                <h3 className="text-xs font-bold text-[#2e3d50] uppercase tracking-wider">
                  Resume Customization Summary
                </h3>
              </div>
              
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-4">
                <div className="bg-slate-50 p-4 border border-slate-100 rounded-xl text-center">
                  <span className="text-[10px] font-bold text-slate-400 uppercase">Original Keyword Coverage</span>
                  <p className="text-[#2e3d50] text-xl font-extrabold mt-1">{originalKeywordCount} keywords</p>
                </div>
                <div className="bg-slate-50 p-4 border border-slate-100 rounded-xl text-center">
                  <span className="text-[10px] font-bold text-slate-400 uppercase">Tailored Keyword Coverage</span>
                  <p className="text-[#2e3d50] text-xl font-extrabold mt-1">{tailoredKeywordCount} keywords</p>
                </div>
                <div className="bg-[#4242a1]/5 p-4 border border-[#4242a1]/10 rounded-xl text-center">
                  <span className="text-[10px] font-bold text-[#4242a1] uppercase">Keywords Added</span>
                  <p className="text-[#4242a1] text-xl font-extrabold mt-1">
                    {keywordsAdded >= 0 ? `+${keywordsAdded}` : keywordsAdded} keywords
                  </p>
                </div>
              </div>

              <div className="flex flex-col sm:flex-row space-y-2 sm:space-y-0 sm:space-x-8 text-[11px] font-bold text-slate-500 bg-slate-50/50 p-3 border border-slate-100 rounded-xl justify-around">
                <span className="flex items-center space-x-1">
                  <span>✅ High Compatibility:</span>
                  <span className="text-slate-800">{highConf.length}/{highConfTotal} matched</span>
                </span>
                <span className="flex items-center space-x-1">
                  <span>⚠️ Low Compatibility:</span>
                  <span className="text-slate-800">{lowConf.length}/{lowConfTotal || 1} selected</span>
                </span>
                <span className="flex items-center space-x-1">
                  <span>❌ Unselected:</span>
                  <span className="text-slate-800">{unselectedCount} keywords (not included)</span>
                </span>
              </div>
            </div>
          </div>

          {/* Nav Tabs Selector */}
          <div className="px-6">
            <div className="flex space-x-1 border-b border-slate-200 mb-6 max-w-[1000px] mx-auto w-full">
              <button
                onClick={() => setActiveTab('view')}
                className={`px-4 py-2.5 text-xs font-extrabold border-b-2 transition ${
                  activeTab === 'view'
                    ? 'border-[#4242a1] text-[#4242a1]'
                    : 'border-transparent text-slate-400 hover:text-slate-600'
                }`}
              >
                View Resume
              </button>
              <button
                onClick={() => setActiveTab('review')}
                className={`px-4 py-2.5 text-xs font-extrabold border-b-2 transition ${
                  activeTab === 'review'
                    ? 'border-[#4242a1] text-[#4242a1]'
                    : 'border-transparent text-slate-400 hover:text-slate-600'
                }`}
              >
                Review Changes ({flatBullets.filter(b => approvedBullets[b.id] === 'approved').length}/{flatBullets.length} approved)
              </button>
            </div>
          </div>

          {/* ACTIVE PANELS AREA */}
          <div className="flex-1 p-6 pt-0">

            {/* TAB 1: VIEW RESUME PREVIEW (INLINE EDIT RESTORED) */}
            {activeTab === 'view' && (
              <div className="flex flex-col lg:flex-row lg:items-start lg:justify-center gap-6 max-w-[1200px] mx-auto w-full mb-12">
                <div className="printable-resume-container flex-1 max-w-[800px] w-full bg-white p-8 sm:p-12 text-[#2e3d50] text-[11px] leading-[1.45] rounded shadow-md border border-slate-200 relative">
                
                {/* CANDIDATE INFO */}
                <div className="text-center">
                  <div className="flex justify-center group relative w-full mb-1">
                    <input
                      type="text"
                      value={resume.candidate.name}
                      onChange={(e) => saveCandidateField('name', e.target.value)}
                      placeholder="Candidate Name"
                      className="text-center font-bold text-[#4242a1] text-[18px] tracking-tight uppercase bg-transparent border-b border-dashed border-transparent hover:border-[#4242a1]/30 focus:border-[#4242a1] focus:bg-[#4242a1]/5 outline-none px-2 py-0.5 rounded w-full transition duration-150"
                      title="Click to edit Candidate Name"
                    />
                  </div>

                  {/* Read-only Tagline with [Edit] manual override */}
                  <div className="mt-1 flex flex-col items-center w-full">
                    {isEditingTagline ? (
                      <div className="w-full max-w-md flex flex-col space-y-1.5 p-2 bg-slate-50 border border-slate-200 rounded-lg shadow-sm">
                        <textarea
                          value={taglineInput}
                          onChange={(e) => setTaglineInput(e.target.value)}
                          className="w-full text-center text-[10px] text-slate-700 bg-white border border-slate-200 rounded p-1.5 focus:outline-none focus:ring-1 focus:ring-[#4242a1] focus:border-[#4242a1]"
                          rows={2}
                        />
                        <div className="flex justify-end space-x-1">
                          <button
                            onClick={() => setIsEditingTagline(false)}
                            className="px-2 py-1 text-[9px] font-semibold text-slate-500 hover:text-slate-700 rounded transition"
                          >
                            Cancel
                          </button>
                          <button
                            onClick={handleSaveTagline}
                            className="px-2.5 py-1 text-[9px] bg-[#4242a1] text-white font-semibold rounded hover:bg-[#343482] transition"
                          >
                            Save
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div className="group relative flex flex-col items-center max-w-full">
                        <p className="text-[10px] text-slate-500 font-semibold text-center leading-normal px-4">
                          {resume.candidate.tagline}
                        </p>
                        
                        <div className="flex space-x-1.5 mt-1 items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity duration-150">
                          <button
                            onClick={() => {
                              setTaglineInput(resume.candidate.tagline);
                              setIsEditingTagline(true);
                            }}
                            className="text-[8px] font-bold text-[#4242a1] hover:underline"
                          >
                            [Edit]
                          </button>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Bullet separated contacts */}
                  <div className="text-center text-[9px] text-slate-600 mt-2 space-x-1 flex justify-center items-center flex-wrap">
                    <span>📍</span>
                    <EditableField
                      value={location}
                      onSave={(val) => saveCandidateField('location', val)}
                      label="Location"
                      className="text-slate-600"
                    />
                    <span className="text-[#4242a1]"> • </span>
                    
                    <span>✉️</span>
                    <EditableField
                      value={email}
                      onSave={(val) => saveCandidateField('email', val)}
                      label="Email"
                      className="text-slate-600 underline"
                    />
                    <span className="text-[#4242a1]"> • </span>

                    <span>📞</span>
                    <EditableField
                      value={phone}
                      onSave={(val) => saveCandidateField('phone', val)}
                      label="Phone"
                      className="text-slate-600"
                    />
                    <span className="text-[#4242a1]"> • </span>

                    <span>🔗</span>
                    <EditableField
                      value={linkedin}
                      onSave={(val) => saveCandidateField('linkedin', val)}
                      label="LinkedIn"
                      className="text-slate-600 underline"
                    />
                  </div>
                </div>

                {/* SUMMARY */}
                <div className="mt-5">
                  <div className="text-[#4242a1] font-bold text-[12px] border-b border-black pb-0.5 mb-1.5 uppercase">
                    SUMMARY
                  </div>
                  {editingSection === 'summary' ? (
                    <InlineEditor
                      initialContent={markdownToHtml(resume.summary)}
                      targetRange={[45, 55]}
                      onSave={saveSummary}
                      onCancel={() => setEditingSection(null)}
                    />
                  ) : (
                    <div 
                      onClick={() => setEditingSection('summary')}
                      className="hover:bg-slate-50 cursor-pointer p-1.5 rounded border border-transparent hover:border-slate-200 group relative transition duration-150"
                      title="Click to edit Summary"
                    >
                      <p className="text-[10px] text-slate-700 leading-relaxed text-justify">
                        {renderTextWithHighlight(resume.summary.replace(/\*\*/g, ''), extractBoldPhrases(resume.summary), highlightedKeyword)}
                      </p>
                      <span className="absolute right-2 top-2 text-[8px] text-[#4242a1] font-semibold opacity-0 group-hover:opacity-100 transition duration-150 bg-white/95 px-1.5 py-0.5 rounded shadow-sm border border-slate-100">
                        Edit
                      </span>
                    </div>
                  )}
                </div>

                {/* EXPERIENCE (INLINE EDIT & HOVER CONTROLS RESTORED) */}
                <div className="mt-5">
                  <div className="text-[#4242a1] font-bold text-[12px] border-b border-black pb-0.5 mb-2 uppercase">
                    EXPERIENCE
                  </div>
                  <div className="space-y-4">
                    {resume.experience.map((exp, expIdx) => (
                      <div key={exp.id} className="text-[10px]">
                        
                        <div className="flex justify-between font-bold text-[#4242a1] text-[11px]">
                          <span>{exp.title}</span>
                          <span className="text-slate-600 font-normal">{exp.start} – {exp.end}</span>
                        </div>
                        
                        <div className="flex justify-between font-bold text-[#4242a1] mt-0.5">
                          <span>{exp.company}</span>
                          <span className="text-slate-600 font-normal">{exp.location}</span>
                        </div>

                        <ul className="list-disc pl-4 mt-2 space-y-1 text-slate-700">
                          {exp.bullets.map((bullet, bulletIdx) => {
                            const editKey = `bullet_${expIdx}_${bulletIdx}`;
                            return (
                              <li key={bulletIdx} className="group relative pr-16 py-1 hover:bg-slate-50/50 rounded transition duration-150">
                                {editingSection === editKey ? (
                                  <div className="mt-1">
                                    <InlineEditor
                                      initialContent={bulletToHtml(bullet.text, bullet.bold_phrases)}
                                      targetRange={[25, 30]}
                                      onSave={(html) => saveBullet(html, expIdx, bulletIdx)}
                                      onCancel={() => setEditingSection(null)}
                                    />
                                  </div>
                                ) : (
                                  <div className="flex items-start justify-between">
                                    <span className="leading-relaxed">
                                      {renderTextWithHighlight(bullet.text, bullet.bold_phrases, highlightedKeyword)}
                                    </span>
                                    <div className="absolute right-2 top-1/2 -translate-y-1/2 flex items-center space-x-1.5 opacity-0 group-hover:opacity-100 transition-opacity duration-150">
                                      <button
                                        onClick={() => setEditingSection(editKey)}
                                        className="text-[8px] font-semibold text-[#4242a1] bg-[#4242a1]/5 hover:bg-[#4242a1]/10 px-2 py-0.5 rounded transition border border-[#4242a1]/10"
                                        title="Edit Bullet"
                                      >
                                        Edit
                                      </button>
                                      <button
                                        onClick={() => deleteBullet(expIdx, bulletIdx)}
                                        className="text-[8px] font-semibold text-red-500 bg-red-50 hover:bg-red-100 px-2 py-0.5 rounded transition border border-red-100"
                                        title="Delete Bullet"
                                      >
                                        Delete
                                      </button>
                                    </div>
                                  </div>
                                )}
                              </li>
                            );
                          })}
                        </ul>

                        {/* [+] Add Bullet button per Employer */}
                        <div className="mt-2.5 flex justify-start">
                          <button
                            onClick={() => addBullet(expIdx)}
                            className="text-[8px] font-bold text-[#4242a1] hover:text-[#343482] flex items-center space-x-1 bg-slate-50 hover:bg-slate-100 px-2 py-1 rounded transition border border-slate-200 border-dashed"
                          >
                            <span>+ Add Bullet</span>
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* SKILLS */}
                <div className="mt-5">
                  <div className="text-[#4242a1] font-bold text-[12px] border-b border-black pb-0.5 mb-2 uppercase">
                    SKILLS
                  </div>
                  <div className="space-y-1 text-[10px] text-slate-700">
                    <div>
                      <span className="font-bold text-slate-800">Talent Acquisition: </span>
                      {editingSection === 'skills_ta' ? (
                        <div className="mt-1">
                          <InlineEditor
                            initialContent={resume.skills.talent_acquisition.join(' | ')}
                            onSave={(html) => saveSkills(html, 'talent_acquisition')}
                            onCancel={() => setEditingSection(null)}
                          />
                        </div>
                      ) : (
                        <span 
                          onClick={() => setEditingSection('skills_ta')}
                          className="hover:bg-slate-50 cursor-pointer px-1 rounded hover:border hover:border-slate-200 group relative transition duration-150 inline-block"
                        >
                          {resume.skills.talent_acquisition.map((s, idx) => (
                            <span key={idx}>
                              {idx > 0 && ' | '}
                              {highlightSkill(s, highlightedKeyword)}
                            </span>
                          ))}
                        </span>
                      )}
                    </div>

                    <div>
                      <span className="font-bold text-slate-800">HR Operations: </span>
                      {editingSection === 'skills_ops' ? (
                        <div className="mt-1">
                          <InlineEditor
                            initialContent={resume.skills.hr_operations.join(' | ')}
                            onSave={(html) => saveSkills(html, 'hr_operations')}
                            onCancel={() => setEditingSection(null)}
                          />
                        </div>
                      ) : (
                        <span 
                          onClick={() => setEditingSection('skills_ops')}
                          className="hover:bg-slate-50 cursor-pointer px-1 rounded hover:border hover:border-slate-200 group relative transition duration-150 inline-block"
                        >
                          {resume.skills.hr_operations.map((s, idx) => (
                            <span key={idx}>
                              {idx > 0 && ' | '}
                              {highlightSkill(s, highlightedKeyword)}
                            </span>
                          ))}
                        </span>
                      )}
                    </div>

                    <div>
                      <span className="font-bold text-slate-800">Technical Tools: </span>
                      {editingSection === 'skills_tools' ? (
                        <div className="mt-1">
                          <InlineEditor
                            initialContent={resume.skills.technical_tools.join(' | ')}
                            onSave={(html) => saveSkills(html, 'technical_tools')}
                            onCancel={() => setEditingSection(null)}
                          />
                        </div>
                      ) : (
                        <span 
                          onClick={() => setEditingSection('skills_tools')}
                          className="hover:bg-slate-50 cursor-pointer px-1 rounded hover:border hover:border-slate-200 group relative transition duration-150 inline-block"
                        >
                          {resume.skills.technical_tools.map((s, idx) => (
                            <span key={idx}>
                              {idx > 0 && ' | '}
                              {highlightSkill(s, highlightedKeyword)}
                            </span>
                          ))}
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                {/* EDUCATION */}
                <div className="mt-5">
                  <div className="text-[#4242a1] font-bold text-[12px] border-b border-black pb-0.5 mb-2 uppercase">
                    EDUCATION
                  </div>
                  <div className="space-y-3">
                    {resume.education.map((edu, eduIdx) => (
                      <div key={eduIdx} className="text-[10px] text-slate-700">
                        <div className="font-bold text-slate-800">{edu.degree}</div>
                        <div className="flex justify-between text-slate-500 mt-0.5">
                          <span>{edu.institution}</span>
                          <span>{edu.location}  ·  {edu.year}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                </div>

                {/* LinkedIn referral message */}
                {linkedinMessage && (
                  <div className="no-print lg:sticky lg:top-6 w-full lg:w-[340px] p-5 border border-slate-200 rounded-2xl bg-slate-50 shadow-sm flex-shrink-0">
                    <h3 className="text-xs font-extrabold text-[#2e3d50] uppercase tracking-wider mb-3">
                      LinkedIn Referral Message
                    </h3>
                    
                    <p className="font-mono text-xs leading-relaxed p-4 bg-white border border-slate-200 rounded-xl mb-4 text-slate-700 whitespace-pre-wrap">
                      {linkedinMessage}
                    </p>
                    
                    <div className="flex justify-between items-center">
                      <span className="text-[11px] font-bold text-slate-400">
                        {linkedinCharCount}/180 {linkedinCharCount <= 180 ? '✓' : '⚠️'}
                      </span>
                      <button
                        onClick={() => {
                          navigator.clipboard.writeText(linkedinMessage);
                          setCopied(true);
                          setTimeout(() => setCopied(false), 2000);
                        }}
                        className={`px-4 py-2 text-xs font-semibold text-white rounded-xl shadow-md transition-all duration-200 ${
                          copied ? 'bg-emerald-600' : 'bg-[#4242a1] hover:bg-[#343482]'
                        }`}
                      >
                        {copied ? '✓ Copied!' : 'Copy to Clipboard'}
                      </button>
                    </div>
                  </div>
                )}

              </div>
            )}

            {/* TAB 2: REVIEW CHANGES (MAKER-CHECKER) */}
            {activeTab === 'review' && (
              <div className="flex-1 flex flex-row overflow-hidden border border-slate-200 rounded-2xl bg-white shadow-sm h-[620px] max-w-[1000px] mx-auto w-full mb-12">
                
                {/* Index selector sidebar */}
                <div className="w-[240px] border-r border-slate-200 overflow-y-auto bg-slate-50 flex-shrink-0">
                  <div className="p-4 border-b border-slate-200 bg-white">
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                      Maker-Checker Panel
                    </span>
                    <h4 className="text-xs font-extrabold text-[#2e3d50] mt-1">Review Bullets</h4>
                  </div>
                  <ul className="divide-y divide-slate-100">
                    {flatBullets.map((fb, idx) => {
                      const status = approvedBullets[fb.id] || 'pending';
                      const active = idx === reviewIndex;
                      return (
                        <li key={fb.id}>
                          <button
                            onClick={() => setReviewIndex(idx)}
                            className={`w-full text-left p-3 text-[11px] font-semibold transition ${
                              active 
                                ? 'bg-[#4242a1]/10 text-[#4242a1]' 
                                : 'text-slate-600 hover:bg-slate-100/50'
                            }`}
                          >
                            <div className="flex items-center justify-between">
                              <span className="truncate max-w-[140px]">{fb.employer}</span>
                              <span className="text-xs">
                                {status === 'approved' && '✅'}
                                {status === 'reverted' && '↩️'}
                                {status === 'pending' && '🟡'}
                              </span>
                            </div>
                            <span className="text-[9px] text-slate-400 block mt-0.5 font-semibold uppercase tracking-tight">
                              Bullet {fb.bulletIdx + 1}
                            </span>
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                </div>

                {/* Details comparison pane */}
                <div className="flex-1 flex flex-col overflow-y-auto p-6 bg-white justify-between">
                  {currentBullet ? (
                    <>
                      {/* Comparison pane header */}
                      <div className="flex justify-between items-center mb-6 pb-3 border-b border-slate-100">
                        <div>
                          <span className="text-[10px] font-bold text-[#4242a1] bg-[#4242a1]/10 px-2.5 py-0.5 rounded-full uppercase tracking-wider">
                            {currentBullet.employer} — {currentBullet.role}
                          </span>
                          <h3 className="text-sm font-extrabold text-[#2e3d50] mt-2">
                            Bullet {currentBullet.bulletIdx + 1} of {flatBullets.length}
                          </h3>
                        </div>
                        <div className="flex space-x-1.5">
                          <button
                            onClick={() => setReviewIndex(prev => Math.max(0, prev - 1))}
                            disabled={reviewIndex === 0}
                            className="px-2.5 py-1 text-xs border border-slate-200 hover:bg-slate-50 rounded-lg disabled:opacity-40 disabled:cursor-not-allowed font-semibold text-slate-600 transition"
                          >
                            ← Prev
                          </button>
                          <button
                            onClick={() => setReviewIndex(prev => Math.min(flatBullets.length - 1, prev + 1))}
                            disabled={reviewIndex === flatBullets.length - 1}
                            className="px-2.5 py-1 text-xs border border-slate-200 hover:bg-slate-50 rounded-lg disabled:opacity-40 disabled:cursor-not-allowed font-semibold text-slate-600 transition"
                          >
                            Next →
                          </button>
                        </div>
                      </div>

                      {/* Side-by-side comparison columns */}
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 flex-1 mb-6">
                        {/* Base Bullet */}
                        <div className="border border-slate-200 rounded-xl p-4 bg-slate-50 flex flex-col">
                          <span className="text-[9px] font-bold text-slate-400 uppercase tracking-widest block mb-2">
                            BASE RESUME
                          </span>
                          <p className="text-xs text-slate-600 font-mono leading-relaxed whitespace-pre-wrap">
                            {currentBullet.baseText}
                          </p>
                        </div>

                        {/* Tailored Bullet */}
                        <div className="border border-slate-200 rounded-xl p-4 bg-white flex flex-col">
                          <span className="text-[9px] font-bold text-[#4242a1] uppercase tracking-widest block mb-2">
                            TAILORED RESUME
                          </span>
                          <p className="text-xs text-slate-800 font-mono leading-relaxed whitespace-pre-wrap">
                            {getBulletSegments(currentBullet.tailoredText, currentBullet.tailoredBoldPhrases).map((seg, idx) => (
                              <span key={idx} className={seg.bold ? 'font-bold text-[#4242a1]' : ''}>
                                {seg.text}
                              </span>
                            ))}
                          </p>
                        </div>
                      </div>

                      {/* Explanation details container */}
                      <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 mb-6">
                        <span className="text-[9px] font-bold text-slate-400 uppercase tracking-widest block mb-2">
                          WHAT CHANGED
                        </span>
                        <ul className="list-disc pl-4 space-y-1.5 text-xs text-slate-600 font-medium">
                          {analyzeChanges(currentBullet.baseText, currentBullet.tailoredText, currentBullet.tailoredBoldPhrases).map((c, i) => (
                            <li key={i}>{c}</li>
                          ))}
                        </ul>
                      </div>

                      {/* Footer Actions */}
                      <div className="flex justify-between items-center pt-4 border-t border-slate-100">
                        <div className="flex space-x-2">
                          <button
                            onClick={() => handleRevert(currentBullet)}
                            className="px-4 py-2 border border-red-200 hover:bg-red-50 text-red-600 font-bold rounded-xl text-xs transition"
                          >
                            Revert to Base
                          </button>
                          <button
                            onClick={() => handleEditFromReview(currentBullet)}
                            className="px-4 py-2 border border-slate-200 hover:bg-slate-50 text-slate-600 font-bold rounded-xl text-xs transition"
                          >
                            Edit This Bullet
                          </button>
                        </div>
                        <button
                          onClick={() => handleApprove(currentBullet)}
                          className="px-5 py-2.5 bg-[#4242a1] hover:bg-[#343482] text-white font-extrabold rounded-xl text-xs shadow-md shadow-[#4242a1]/10 transition flex items-center space-x-1.5"
                        >
                          <span>Approve</span>
                          {approvedBullets[currentBullet.id] === 'approved' && <span>✅</span>}
                        </button>
                      </div>
                    </>
                  ) : (
                    <div className="text-center py-12 text-slate-400 text-xs font-semibold">
                      No experience bullets found to review.
                    </div>
                  )}
                </div>
              </div>
            )}

          </div>

        </div>

      </div>

    </main>
  );
}

// Summary bolding helper
function extractBoldPhrases(summaryText) {
  if (!summaryText) return [];
  const boldPhrases = [];
  const regex = /\*\*(.*?)\*\*/g;
  let match;
  while ((match = regex.exec(summaryText)) !== null) {
    boldPhrases.push(match[1]);
  }
  return boldPhrases;
}
