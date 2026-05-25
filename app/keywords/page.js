'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';

export default function Step2Keywords() {
  const router = useRouter();
  const [jdMetadata, setJdMetadata] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  
  // Keyword checkbox states
  const [checkedKeywords, setCheckedKeywords] = useState({});
  const [tiers, setTiers] = useState({ tier1: [], tier2: [], no_evidence: [] });

  // Navigation steps: 'select' (Step 2A + 2B) | 'confirm' (Step 2C)
  const [step, setStep] = useState('select');

  // Expandable sections for Step 2B
  const [expandedSections, setExpandedSections] = useState({
    high: true,
    low: true,
    noEvidence: true
  });

  useEffect(() => {
    // Load from sessionStorage
    const jdDataRaw = sessionStorage.getItem('jd_data');
    const keywordDataRaw = sessionStorage.getItem('keyword_data');

    if (!jdDataRaw || !keywordDataRaw) {
      router.push('/');
      return;
    }

    try {
      const jdData = JSON.parse(jdDataRaw);
      const keywordData = JSON.parse(keywordDataRaw);

      setJdMetadata(keywordData.jd_metadata || {
        job_title: jdData.title,
        company: jdData.company,
        location: jdData.location
      });

      setTiers({
        tier1: keywordData.tier1 || [],
        tier2: keywordData.tier2 || [],
        no_evidence: keywordData.no_evidence || []
      });

      // Initialize checkbox states
      const initialChecked = {};
      
      // Tier 1 (High Confidence): Auto-checked by default
      (keywordData.tier1 || []).forEach(kw => {
        initialChecked[kw.keyword] = true;
      });

      // Tier 2 (Possible Fit): Unchecked by default
      (keywordData.tier2 || []).forEach(kw => {
        initialChecked[kw.keyword] = false;
      });

      // No Evidence: Unchecked by default
      (keywordData.no_evidence || []).forEach(kw => {
        initialChecked[kw.keyword] = false;
      });

      setCheckedKeywords(initialChecked);

    } catch (err) {
      console.error('Failed to load session data', err);
      router.push('/');
    }
  }, [router]);

  const handleCheckboxChange = (keyword) => {
    setCheckedKeywords(prev => ({
      ...prev,
      [keyword]: !prev[keyword]
    }));
  };

  const toggleSection = (section) => {
    setExpandedSections(prev => ({
      ...prev,
      [section]: !prev[section]
    }));
  };

  const handleGenerate = async () => {
    // Collect all checked keywords
    const selected = Object.keys(checkedKeywords).filter(kw => checkedKeywords[kw]);
    
    setLoading(true);
    setError('');

    try {
      const jdDataRaw = sessionStorage.getItem('jd_data');
      if (!jdDataRaw) throw new Error('Session expired. Please restart the analysis.');
      
      const jdData = JSON.parse(jdDataRaw);

      const generateRes = await fetch('/api/generate-resume', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          selected_keywords: selected,
          jd_title: jdMetadata.job_title,
          jd_company: jdMetadata.company,
          jd_body: jdData.body
        })
      });

      if (!generateRes.ok) {
        const errData = await generateRes.json();
        throw new Error(errData.error || 'Failed to generate tailored resume.');
      }

      const { resume } = await generateRes.json();
      
      // Save tailored resume JSON to session storage
      sessionStorage.setItem('tailored_resume', JSON.stringify(resume));
      
      router.push('/editor');

    } catch (err) {
      console.error(err);
      setError(err.message || 'An unexpected error occurred during generation.');
      setLoading(false);
      setStep('select'); // return to edit if error happens
    }
  };

  if (!jdMetadata) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <div className="animate-pulse text-slate-500 text-sm">Loading session...</div>
      </div>
    );
  }

  // Filter lists for Step 2B details display
  const selectedTier1 = tiers.tier1.filter(kw => checkedKeywords[kw.keyword]);
  const selectedTier2 = tiers.tier2.filter(kw => checkedKeywords[kw.keyword]);
  

  const totalSelectedCount = Object.values(checkedKeywords).filter(Boolean).length;

  return (
    <main className="min-h-screen flex flex-col items-center justify-between p-6 bg-slate-50">
      {/* Step Indicator */}
      <div className="flex justify-center space-x-3 my-6">
        <div className="w-3 h-3 rounded-full bg-[#4242a1]/40 transition-all duration-300"></div>
        <div className="w-3 h-3 rounded-full bg-[#4242a1] shadow-sm transition-all duration-300"></div>
        <div className="w-3 h-3 rounded-full bg-slate-300 transition-all duration-300"></div>
      </div>

      <div className="flex-1 max-w-4xl w-full flex flex-col justify-start">
        {/* Header Metadata block */}
        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-6 mb-6">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between">
            <div>
              <span className="text-xs font-semibold text-[#4242a1] bg-[#4242a1]/10 px-3 py-1 rounded-full uppercase tracking-wider">
                Target Role
              </span>
              <h1 className="text-2xl font-extrabold text-[#2e3d50] mt-2 mb-1">
                {jdMetadata.job_title}
              </h1>
              <p className="text-slate-500 text-sm">
                {jdMetadata.company} {jdMetadata.location ? `• ${jdMetadata.location}` : ''}
              </p>
            </div>
            <div className="mt-4 md:mt-0 flex flex-col sm:flex-row items-start sm:items-center space-y-2 sm:space-y-0 sm:space-x-4">
              <button
                onClick={() => router.push('/')}
                className="text-xs text-slate-400 hover:text-slate-600 transition-all font-medium"
              >
                Change Job URL
              </button>
              <button
                onClick={handleGenerate}
                disabled={loading || totalSelectedCount === 0}
                className="px-6 py-2.5 bg-[#4242a1] hover:bg-[#343482] disabled:bg-slate-200 disabled:cursor-not-allowed text-white text-xs font-bold rounded-xl shadow-md transition-all flex items-center justify-center space-x-1.5"
              >
                {loading ? (
                  <>
                    <svg className="animate-spin h-3.5 w-3.5 text-white" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                    </svg>
                    <span>Generating...</span>
                  </>
                ) : (
                  <span>Generate Tailored Resume ({totalSelectedCount})</span>
                )}
              </button>
            </div>
          </div>
        </div>

        {error && (
          <div className="p-4 bg-red-50 rounded-xl border border-red-100 text-red-600 text-sm text-center mb-6 font-medium">
            {error}
          </div>
        )}

        {/* STEP 2A + 2B: Selection Screen */}
        {step === 'select' && (
          <div className="space-y-6">
            
            {/* Keywords Selector Checkboxes */}
            <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
              <div className="px-6 py-4 bg-slate-50 border-b border-slate-100">
                <h2 className="text-sm font-bold text-[#2e3d50]">
                  Select Keywords for Integration
                </h2>
                <p className="text-xs text-slate-400 mt-1">
                  Check keywords you wish to target. High confidence keywords are auto-selected.
                </p>
              </div>

              <div className="p-6 space-y-6">
                {/* High Confidence List */}
                <div>
                  <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-3">
                    High Confidence
                  </h3>
                  <div className="flex flex-wrap gap-2">
                    {tiers.tier1.map(kw => (
                      <div key={kw.keyword} className="group relative">
                        <button
                          onClick={() => handleCheckboxChange(kw.keyword)}
                          className={`text-xs px-3 py-2 rounded-xl font-semibold border transition-all flex items-center space-x-1.5 ${
                            checkedKeywords[kw.keyword]
                              ? 'bg-emerald-50 border-emerald-200 text-emerald-800 shadow-sm'
                              : 'bg-white border-slate-200 text-slate-500 hover:bg-slate-50'
                          }`}
                        >
                          <span>{checkedKeywords[kw.keyword] ? '✅' : '⬜'}</span>
                          <span>{kw.keyword}</span>
                        </button>
                        
                        {/* Tooltip Hover Card */}
                        <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 w-72 bg-slate-900 text-white text-[10px] p-3 rounded-xl shadow-2xl hidden group-hover:block z-50 pointer-events-none transition-all duration-200">
                          <div className="font-extrabold text-amber-300 border-b border-slate-800 pb-1 mb-1.5 uppercase tracking-wide text-[9px]">
                            {kw.keyword} Context
                          </div>
                          {kw.jd_context && (
                            <div className="mb-2">
                              <span className="text-slate-400 block font-extrabold uppercase text-[8px] tracking-wider mb-0.5">JD Context:</span>
                              <span className="italic text-slate-200 leading-relaxed">&quot;{kw.jd_context}&quot;</span>
                            </div>
                          )}
                          {kw.meaning && (
                            <div>
                              <span className="text-slate-400 block font-extrabold uppercase text-[8px] tracking-wider mb-0.5">TA Definition:</span>
                              <span className="text-slate-200 leading-relaxed">{kw.meaning}</span>
                            </div>
                          )}
                          <div className="absolute top-full left-1/2 -translate-x-1/2 -mt-1 w-2.5 h-2.5 bg-slate-900 rotate-45"></div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Possible Fit List */}
                <div>
                  <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-3">
                    Possible Fit
                  </h3>
                  <div className="flex flex-wrap gap-2">
                    {tiers.tier2.map(kw => (
                      <div key={kw.keyword} className="group relative">
                        <button
                          onClick={() => handleCheckboxChange(kw.keyword)}
                          className={`text-xs px-3 py-2 rounded-xl font-semibold border transition-all flex items-center space-x-1.5 ${
                            checkedKeywords[kw.keyword]
                              ? 'bg-amber-50 border-amber-200 text-amber-800 shadow-sm'
                              : 'bg-white border-slate-200 text-slate-500 hover:bg-slate-50'
                          }`}
                        >
                          <span>{checkedKeywords[kw.keyword] ? '✅' : '⬜'}</span>
                          <span>{kw.keyword}</span>
                        </button>
                        
                        {/* Tooltip Hover Card */}
                        <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 w-72 bg-slate-900 text-white text-[10px] p-3 rounded-xl shadow-2xl hidden group-hover:block z-50 pointer-events-none transition-all duration-200">
                          <div className="font-extrabold text-amber-300 border-b border-slate-800 pb-1 mb-1.5 uppercase tracking-wide text-[9px]">
                            {kw.keyword} Context
                          </div>
                          {kw.jd_context && (
                            <div className="mb-2">
                              <span className="text-slate-400 block font-extrabold uppercase text-[8px] tracking-wider mb-0.5">JD Context:</span>
                              <span className="italic text-slate-200 leading-relaxed">&quot;{kw.jd_context}&quot;</span>
                            </div>
                          )}
                          {kw.meaning && (
                            <div>
                              <span className="text-slate-400 block font-extrabold uppercase text-[8px] tracking-wider mb-0.5">TA Definition:</span>
                              <span className="text-slate-200 leading-relaxed">{kw.meaning}</span>
                            </div>
                          )}
                          <div className="absolute top-full left-1/2 -translate-x-1/2 -mt-1 w-2.5 h-2.5 bg-slate-900 rotate-45"></div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* No Evidence List */}
                <div>
                  <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-3">
                    No Evidence (Aspirational)
                  </h3>
                  <div className="flex flex-wrap gap-2">
                    {tiers.no_evidence.map(kw => (
                      <div key={kw.keyword} className="group relative">
                        <button
                          onClick={() => handleCheckboxChange(kw.keyword)}
                          className={`text-xs px-3 py-2 rounded-xl font-semibold border transition-all flex items-center space-x-1.5 ${
                            checkedKeywords[kw.keyword]
                              ? 'bg-slate-100 border-slate-300 text-slate-800 shadow-sm'
                              : 'bg-white border-slate-200 text-slate-400 hover:bg-slate-50'
                          }`}
                        >
                          <span>{checkedKeywords[kw.keyword] ? '✅' : '⬜'}</span>
                          <span>{kw.keyword}</span>
                        </button>
                        
                        {/* Tooltip Hover Card */}
                        <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 w-72 bg-slate-900 text-white text-[10px] p-3 rounded-xl shadow-2xl hidden group-hover:block z-50 pointer-events-none transition-all duration-200">
                          <div className="font-extrabold text-amber-300 border-b border-slate-800 pb-1 mb-1.5 uppercase tracking-wide text-[9px]">
                            {kw.keyword} Context
                          </div>
                          {kw.jd_context && (
                            <div className="mb-2">
                              <span className="text-slate-400 block font-extrabold uppercase text-[8px] tracking-wider mb-0.5">JD Context:</span>
                              <span className="italic text-slate-200 leading-relaxed">&quot;{kw.jd_context}&quot;</span>
                            </div>
                          )}
                          {kw.meaning && (
                            <div>
                              <span className="text-slate-400 block font-extrabold uppercase text-[8px] tracking-wider mb-0.5">TA Definition:</span>
                              <span className="text-slate-200 leading-relaxed">{kw.meaning}</span>
                            </div>
                          )}
                          <div className="absolute top-full left-1/2 -translate-x-1/2 -mt-1 w-2.5 h-2.5 bg-slate-900 rotate-45"></div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            {/* STEP 2B: KEYWORD DETAILS & REASONING (collapsible) */}
            <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
              <div className="px-6 py-4 bg-slate-50 border-b border-slate-100">
                <h2 className="text-sm font-bold text-[#2e3d50]">
                  Keyword Details & Reasoning
                </h2>
                <p className="text-xs text-slate-400 mt-1">
                  Review the evidence from Shreya&apos;s base resume for each keyword tier.
                </p>
              </div>

              <div className="divide-y divide-slate-100">
                {/* 2B.1 HIGH COMPATIBILITY COLLAPSIBLE */}
                <div>
                  <button
                    onClick={() => toggleSection('high')}
                    className="w-full px-6 py-4 flex items-center justify-between hover:bg-slate-50/50 transition"
                  >
                    <span className="text-xs font-extrabold text-slate-700 uppercase tracking-wider flex items-center space-x-2">
                      <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
                      <span>High Compatibility ({selectedTier1.length} keywords selected)</span>
                    </span>
                    <span className="text-xs text-slate-400">{expandedSections.high ? '▲ Hide' : '▼ Expand'}</span>
                  </button>
                  {expandedSections.high && (
                    <div className="px-6 pb-4 space-y-3">
                      {selectedTier1.length === 0 ? (
                        <p className="text-xs text-slate-400 italic">No high compatibility keywords checked.</p>
                      ) : (
                        selectedTier1.map(kw => (
                          <div key={kw.keyword} className="p-3 bg-emerald-50/10 border border-emerald-100 rounded-xl text-xs">
                            <span className="font-bold text-emerald-800">✅ {kw.keyword}</span>
                            <p className="text-slate-600 mt-1 font-medium leading-relaxed">
                              <span className="text-[10px] text-slate-400 block uppercase font-bold tracking-wider">Evidence in resume:</span>
                              &quot;{kw.evidence || 'Direct support in experience sections'}&quot;
                            </p>
                          </div>
                        ))
                      )}
                    </div>
                  )}
                </div>

                {/* 2B.2 LOW COMPATIBILITY COLLAPSIBLE */}
                <div>
                  <button
                    onClick={() => toggleSection('low')}
                    className="w-full px-6 py-4 flex items-center justify-between hover:bg-slate-50/50 transition"
                  >
                    <span className="text-xs font-extrabold text-slate-700 uppercase tracking-wider flex items-center space-x-2">
                      <span className="w-2 h-2 rounded-full bg-amber-500"></span>
                      <span>Low Compatibility ({selectedTier2.length} keywords selected)</span>
                    </span>
                    <span className="text-xs text-slate-400">{expandedSections.low ? '▲ Hide' : '▼ Expand'}</span>
                  </button>
                  {expandedSections.low && (
                    <div className="px-6 pb-4 space-y-3">
                      {selectedTier2.length === 0 ? (
                        <p className="text-xs text-slate-400 italic">No low compatibility keywords checked.</p>
                      ) : (
                        selectedTier2.map(kw => (
                          <div key={kw.keyword} className="p-3 bg-amber-50/10 border border-amber-100 rounded-xl text-xs">
                            <span className="font-bold text-amber-800">⚠️ {kw.keyword}</span>
                            <p className="text-slate-600 mt-1 font-medium leading-relaxed">
                              <span className="text-[10px] text-slate-400 block uppercase font-bold tracking-wider">Reasoning / Fit:</span>
                              {kw.evidence || 'No direct program-level experience. Stretches current capabilities toward aspirational level.'}
                            </p>
                          </div>
                        ))
                      )}
                    </div>
                  )}
                </div>

              </div>
            </div>

          </div>
        )}

      </div>

      {/* Footer */}
      <footer className="py-8 text-center text-slate-400 text-xs">
        Shreya Resume Tailoring Tool • Dynamic ATS Optimizer
      </footer>
    </main>
  );
}
