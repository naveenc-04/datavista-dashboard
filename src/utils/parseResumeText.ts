// src/utils/parseResumeText.ts
export type ParsedResume = {
  id: string;
  name?: string;
  email?: string;
  phone?: string;
  city?: string;
  twelfthPercent?: number;
  education?: string;
  skills?: string;
  projects?: string;
  hasExperience?: boolean;
  rawText: string;
  score?: number;
};

function extractPercent(text: string, patterns: RegExp[]): number | undefined {
  for (const pattern of patterns) {
    const match = text.match(pattern);
    if (match) {
      const num = Number(match[2] ?? match[1]);
      if (!Number.isNaN(num)) return num;
    }
  }
  return undefined;
}

const SKILL_KEYWORDS = [
  "python",
  "java",
  "javascript",
  "typescript",
  "react",
  "node",
  "express",
  "flask",
  "fastapi",
  "sql",
  "mongodb",
  "mysql",
  "html",
  "css",
  "tailwind",
  "aws",
  "docker",
  "git",
  "dsa",
];

export function parseResumeText(text: string): ParsedResume {
  const resume: ParsedResume = {
    id: crypto.randomUUID(),
    rawText: text,
  };

  const lower = text.toLowerCase();

  // Email
  const emailMatch = text.match(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i);
  if (emailMatch) resume.email = emailMatch[0];

  // Phone
  const phoneMatch = text.match(/(\+91[-\s]?)?[0-9]{10}/);
  if (phoneMatch) resume.phone = phoneMatch[0];

  // City
  const cityMatch = text.match(
    /\b(Pune|Mumbai|Delhi|Bangalore|Bengaluru|Hyderabad|Chennai|Kolkata|Noida|Gurgaon|Nagpur|Jaipur)\b/i
  );
  if (cityMatch) resume.city = cityMatch[0];

  // 12th / HSC / XII %
  resume.twelfthPercent = extractPercent(text, [
    /HSC[^0-9]{0,40}(\d{2}(?:\.\d+)?)/i,
    /Higher Secondary[^0-9]{0,40}(\d{2}(?:\.\d+)?)/i,
    /12(th)?[^0-9]{0,40}(\d{2}(?:\.\d+)?)/i,
    /XII[^0-9]{0,40}(\d{2}(?:\.\d+)?)/i,
  ]);

  // Education
  const eduIdx = lower.indexOf("education");
  if (eduIdx !== -1) {
    const after = text.slice(eduIdx).split(/\r?\n/).slice(0, 8);
    const cleaned = after
      .map(l => l.trim())
      .filter(l => l.length > 0)
      .join(" · ")
      .slice(0, 220);
    resume.education = cleaned;
  }

  // Skills
  const skillsSectionMatch = text.match(/skills?\s*[:\-]\s*([\s\S]{0,300})/i);
  if (skillsSectionMatch) {
    const rawSkills = skillsSectionMatch[1]
      .split(/\r?\n/)[0]
      .replace(/•|\-/g, " ")
      .trim();
    resume.skills = rawSkills;
  } else {
    const found = new Set<string>();
    for (const skill of SKILL_KEYWORDS) {
      if (lower.includes(skill)) {
        found.add(skill[0].toUpperCase() + skill.slice(1));
      }
    }
    if (found.size) {
      resume.skills = Array.from(found).join(", ");
    }
  }

  // Projects – only names
  const projectsMatch = text.match(/projects?\s*[:\-]?\s*([\s\S]{0,600})/i);
  if (projectsMatch) {
    const lines = projectsMatch[1]
      .split(/\r?\n/)
      .map(l => l.trim())
      .filter(l => l.length > 0);

    const projectNames: string[] = [];

    for (const line of lines) {
      if (/experience|education|skills?/i.test(line)) break;
      const namePart = line.split(/[–\-:]/)[0].trim();
      if (!namePart) continue;
      if (namePart.length > 80) continue;
      if (!projectNames.includes(namePart)) projectNames.push(namePart);
      if (projectNames.length >= 4) break;
    }

    if (projectNames.length) {
      resume.projects = projectNames.join(" | ");
    }
  }

  // Experience flag
  resume.hasExperience = /work\s+experience|experience\s*[:\-]|internship|intern\b/i.test(text);

  // Name – heuristic
  const lines = text
    .split(/\r?\n/)
    .map(l => l.trim())
    .filter(l => l.length > 0);

  if (lines.length) {
    const collegeWords = ["college", "university", "institute", "school", "engineering"];

    const looksLikeContact = (line: string) =>
      /@/.test(line) || /(\+91[-\s]?)?[0-9]{10}/.test(line);

    const looksLikeName = (line: string) => {
      const words = line.split(/\s+/).filter(Boolean);
      if (words.length < 1 || words.length > 4) return false;
      if (!words.every(w => /^[A-Za-z.]+$/.test(w))) return false;
      if (collegeWords.some(w => line.toLowerCase().includes(w))) return false;
      if (line.toLowerCase().includes("education")) return false;
      if (looksLikeContact(line)) return false;
      return true;
    };

    const candidate = lines.find(looksLikeName) || lines[0];
    resume.name = candidate.slice(0, 60);
  }

  // Score: 40% 12th, 40% skills count, 20% experience
  let score = 0;

  if (resume.twelfthPercent != null) {
    const pct = Math.max(0, Math.min(100, resume.twelfthPercent));
    score += (pct / 100) * 40;
  }

  let skillCount = 0;
  if (resume.skills) {
    skillCount = resume.skills.split(/[,|]/).map(s => s.trim()).filter(Boolean).length;
    const capped = Math.min(skillCount, 8); // max 8 skills → full 40
    score += (capped / 8) * 40;
  }

  if (resume.hasExperience) {
    score += 20;
  }

  resume.score = Math.round(score);

  return resume;
}