export interface PublicProfileData {
  displayName: string;
  cvHeaderName: string;
  headline: string;
  cvHeadline: string;
  location: string;
  publicEmails: string[];
  primaryEmail: string;
  website: string;
  availability: string;
  yearsOfExperience: string;
  summary: string;
  skills: Array<{
    category: string;
    tenure: string;
    coreResumeGroup: boolean;
    items: string[];
  }>;
  workExperience: Array<{
    id: string;
    company: string;
    role: string;
    period: string;
    bullets: string[];
    tech: string;
  }>;
  keyProjects: Array<{
    id: string;
    name: string;
    subtitle: string;
    bullets: string[];
    tech: string;
  }>;
  education: {
    institution: string;
    city: string;
    credentials: string;
  };
  languages: Array<{
    language: string;
    proficiency: string;
  }>;
}
