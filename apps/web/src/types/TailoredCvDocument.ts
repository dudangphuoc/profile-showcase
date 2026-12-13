import type { TailoredCvExperienceEntry } from './TailoredCvExperienceEntry';
import type { TailoredCvProjectEntry } from './TailoredCvProjectEntry';
import type { TailoredCvSkillRow } from './TailoredCvSkillRow';

export interface TailoredCvDocument {
  headerName: string;
  headline: string;
  contactLine: string;
  summary: string;
  skills: TailoredCvSkillRow[];
  experience: TailoredCvExperienceEntry[];
  projects: TailoredCvProjectEntry[];
  educationInstitution: string;
  educationCity: string;
  educationCredentials: string;
  languages: Array<{ language: string; proficiency: string }>;
  matchedKeywords: string[];
}
