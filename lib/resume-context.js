import baseResume from '../context/BASE_RESUME.json';
import fs from 'fs';
import path from 'path';

export function getBaseResume() {
  return baseResume;
}

export function getMasterPrompt() {
  return fs.readFileSync(path.join(process.cwd(), 'prompts/MASTER_PROMPT.md'), 'utf8');
}

export function getJDAnalysisPrompt() {
  return fs.readFileSync(path.join(process.cwd(), 'prompts/JD_ANALYSIS_PROMPT.md'), 'utf8');
}

export function getTaglineRegenPrompt() {
  return fs.readFileSync(path.join(process.cwd(), 'prompts/TAGLINE_REGENERATION_PROMPT.md'), 'utf8');
}
