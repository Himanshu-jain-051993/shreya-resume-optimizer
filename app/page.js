'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';

export default function Step1Input() {
  const [urlInput, setUrlInput] = useState('');
  const [textInput, setTextInput] = useState('');
  const [company, setCompany] = useState('');
  const [role, setRole] = useState('');

  const [loading, setLoading] = useState(false);
  const [statusText, setStatusText] = useState('');
  const [error, setError] = useState('');
  const router = useRouter();

  // Smart checking of active paths
  const isPathAActive = urlInput.trim().length > 0;
  const isPathBActive = textInput.trim().length > 0 || company.trim().length > 0 || role.trim().length > 0;

  const handleAnalyze = async (e) => {
    e.preventDefault();
    setError('');

    if (isPathAActive) {
      if (!urlInput.trim()) return;

      setLoading(true);
      setStatusText('Fetching job description...');

      try {
        // Step A: Fetch job description details
        const fetchRes = await fetch('/api/fetch-jd', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ url: urlInput }),
        });

        if (!fetchRes.ok) {
          const errData = await fetchRes.json();
          throw new Error(errData.error || 'Failed to fetch the webpage. Make sure the URL is accessible.');
        }

        const jdData = await fetchRes.json();

        // Step B: Analyse keywords
        setStatusText('Analyzing keywords against base resume...');
        const analyzeRes = await fetch('/api/analyse-keywords', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            jd_body: jdData.body,
            jd_title: jdData.title,
            jd_company: jdData.company,
            jd_location: jdData.location || '',
          }),
        });

        if (!analyzeRes.ok) {
          const errData = await analyzeRes.json();
          throw new Error(errData.error || 'Failed to analyze keywords.');
        }

        const keywordData = await analyzeRes.json();

        // Step C: Save to sessionStorage and transition
        sessionStorage.setItem('jd_data', JSON.stringify({
          url: urlInput,
          title: jdData.title,
          company: jdData.company,
          location: jdData.location || '',
          body: jdData.body
        }));
        sessionStorage.setItem('keyword_data', JSON.stringify(keywordData));

        router.push('/keywords');

      } catch (err) {
        console.error(err);
        setError(err.message || 'An unexpected error occurred. Please try again.');
        setLoading(false);
      }
    } else if (isPathBActive) {
      // Validate all manual fields
      if (!textInput.trim() || !company.trim() || !role.trim()) {
        setError('All manual fields (Job Description, Company Name, and Role Name) are required.');
        return;
      }

      setLoading(true);
      setStatusText('Analyzing keywords against base resume...');

      try {
        // Step B: Analyse keywords directly
        const analyzeRes = await fetch('/api/analyse-keywords', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            jd_body: textInput,
            jd_title: role,
            jd_company: company,
            jd_location: '',
          }),
        });

        if (!analyzeRes.ok) {
          const errData = await analyzeRes.json();
          throw new Error(errData.error || 'Failed to analyze keywords.');
        }

        const keywordData = await analyzeRes.json();

        // Save to sessionStorage and transition
        sessionStorage.setItem('jd_data', JSON.stringify({
          url: '',
          title: role,
          company: company,
          location: '',
          body: textInput
        }));
        sessionStorage.setItem('keyword_data', JSON.stringify(keywordData));

        router.push('/keywords');

      } catch (err) {
        console.error(err);
        setError(err.message || 'An unexpected error occurred. Please try again.');
        setLoading(false);
      }
    } else {
      setError('Please provide either a Job URL (Path A) or manual details (Path B) to proceed.');
    }
  };

  return (
    <main className="min-h-screen flex flex-col items-center justify-between p-6 bg-slate-50">
      {/* 3-Dot Progress Step Indicator */}
      <div className="flex justify-center space-x-3 my-8">
        <div className="w-3 h-3 rounded-full bg-[#4242a1] shadow-sm transition-all duration-300"></div>
        <div className="w-3 h-3 rounded-full bg-slate-300 transition-all duration-300"></div>
        <div className="w-3 h-3 rounded-full bg-slate-300 transition-all duration-300"></div>
      </div>

      {/* Centered Main Form Container */}
      <div className="flex-1 flex flex-col justify-center max-w-xl w-full">
        <div className="bg-white rounded-2xl shadow-xl border border-slate-100 p-8 sm:p-12 transition-all-300 hover:shadow-2xl">
          <div className="text-center mb-8">
            <h1 className="text-3xl font-extrabold text-[#2e3d50] tracking-tight mb-2">
              Resume Tailoring Tool
            </h1>
            <p className="text-slate-500 text-sm">
              Provide a job posting using either a URL or manual entry to get started
            </p>
          </div>

          <form onSubmit={handleAnalyze} className="space-y-6">
            
            {/* PATH A: Paste JD URL */}
            <div 
              className={`p-5 rounded-2xl border transition-all duration-300 ${
                isPathAActive ? 'border-[#4242a1] bg-[#4242a1]/5' : 'border-slate-100 bg-white'
              } ${
                isPathBActive ? 'opacity-60 bg-[#f5f5f5] text-[#999] cursor-not-allowed pointer-events-none' : ''
              }`}
              title={isPathBActive ? "Clear the other path to use this" : ""}
            >
              <h2 className={`text-xs font-extrabold uppercase tracking-wider mb-3 ${isPathBActive ? 'text-slate-400' : 'text-[#4242a1]'}`}>
                Path A: Paste JD URL
              </h2>
              <input
                type="url"
                disabled={isPathBActive || loading}
                placeholder="Paste LinkedIn, Naukri, or Indeed URL here..."
                value={urlInput}
                onChange={(e) => setUrlInput(e.target.value)}
                className="w-full px-4 py-3 border border-slate-200 rounded-xl text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-[#4242a1]/20 focus:border-[#4242a1] disabled:bg-[#f5f5f5] disabled:text-[#999] disabled:cursor-not-allowed transition-all duration-200 text-xs"
              />
            </div>

            {/* OR DIVIDER */}
            <div className="flex items-center my-6">
              <div className="flex-grow border-t border-slate-200"></div>
              <span className="mx-4 text-[10px] font-bold text-slate-400 uppercase tracking-widest">OR</span>
              <div className="flex-grow border-t border-slate-200"></div>
            </div>

            {/* PATH B: Paste JD Text + Manual Entry */}
            <div 
              className={`p-5 rounded-2xl border transition-all duration-300 ${
                isPathBActive ? 'border-[#4242a1] bg-[#4242a1]/5' : 'border-slate-100 bg-white'
              } ${
                isPathAActive ? 'opacity-60 bg-[#f5f5f5] text-[#999] cursor-not-allowed pointer-events-none' : ''
              }`}
              title={isPathAActive ? "Clear the other path to use this" : ""}
            >
              <h2 className={`text-xs font-extrabold uppercase tracking-wider mb-3 ${isPathAActive ? 'text-slate-400' : 'text-[#4242a1]'}`}>
                Path B: Manual Entry
              </h2>
              
              <div className="space-y-4">
                <div>
                  <label className="block text-[9px] font-extrabold text-slate-400 uppercase tracking-wider mb-1">
                    Job Description Text
                  </label>
                  <textarea
                    disabled={isPathAActive || loading}
                    rows={5}
                    placeholder="Paste full job description text here..."
                    value={textInput}
                    onChange={(e) => setTextInput(e.target.value)}
                    className="w-full px-4 py-3 border border-slate-200 rounded-xl text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-[#4242a1]/20 focus:border-[#4242a1] disabled:bg-[#f5f5f5] disabled:text-[#999] disabled:cursor-not-allowed transition-all duration-200 text-xs leading-relaxed resize-y"
                  />
                </div>
                
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-[9px] font-extrabold text-slate-400 uppercase tracking-wider mb-1">
                      Company Name
                    </label>
                    <input
                      type="text"
                      disabled={isPathAActive || loading}
                      placeholder="e.g. Meesho"
                      value={company}
                      onChange={(e) => setCompany(e.target.value)}
                      className="w-full px-4 py-3 border border-slate-200 rounded-xl text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-[#4242a1]/20 focus:border-[#4242a1] disabled:bg-[#f5f5f5] disabled:text-[#999] disabled:cursor-not-allowed transition-all duration-200 text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-[9px] font-extrabold text-slate-400 uppercase tracking-wider mb-1">
                      Role Name
                    </label>
                    <input
                      type="text"
                      disabled={isPathAActive || loading}
                      placeholder="e.g. Manager - Tech Recruitment"
                      value={role}
                      onChange={(e) => setRole(e.target.value)}
                      className="w-full px-4 py-3 border border-slate-200 rounded-xl text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-[#4242a1]/20 focus:border-[#4242a1] disabled:bg-[#f5f5f5] disabled:text-[#999] disabled:cursor-not-allowed transition-all duration-200 text-xs"
                    />
                  </div>
                </div>
              </div>
            </div>

            {error && (
              <div className="p-4 bg-red-50 rounded-xl border border-red-100 text-red-600 text-xs text-center font-medium">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={loading || (!isPathAActive && !isPathBActive)}
              className="w-full py-4 bg-[#4242a1] hover:bg-[#343482] disabled:bg-slate-200 disabled:cursor-not-allowed text-white font-semibold rounded-xl shadow-lg shadow-[#4242a1]/10 transition-all duration-200 active:scale-[0.98] flex items-center justify-center space-x-2 text-xs"
            >
              {loading ? (
                <>
                  <svg className="animate-spin h-4 w-4 text-white" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                  </svg>
                  <span>{statusText}</span>
                </>
              ) : (
                <span>Analyse Job</span>
              )}
            </button>
          </form>
        </div>
      </div>

      {/* Footer */}
      <footer className="py-8 text-center text-slate-400 text-xs">
        Shreya Resume Tailoring Tool • Dynamic ATS Optimizer
      </footer>
    </main>
  );
}
