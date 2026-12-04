import { prisma } from "@/lib/prisma";
import { toPublicProfileDTO, type PublicProfileDTO } from "@/lib/privacy";

export interface DirectoryFilters {
  q?: string;
  subject?: string;
  grade?: number;
  skill?: string;
  researchersOnly?: boolean;
}

export interface DirectoryFacets {
  subjects: string[];
  grades: number[];
  skills: string[];
}

export interface DirectoryResponsePayload {
  featured: PublicProfileDTO[];
  students: PublicProfileDTO[];
  total: number;
  totalPublic: number;
  searchMode: "lexical_synonym";
  facets: DirectoryFacets;
}

const STOPWORDS = new Set([
  "a",
  "an",
  "the",
  "and",
  "or",
  "in",
  "on",
  "of",
  "to",
  "for",
  "with",
  "about",
  "from",
  "by",
  "at",
  "is",
  "are",
  "was",
  "were",
  "who",
  "that",
  "which",
  "did",
  "do",
  "does",
  "doing",
  "have",
  "has",
  "using",
  "used",
  "student",
  "students",
  "research",
  "researcher",
  "researchers",
  "project",
  "projects",
  "work",
  "worked",
  "study",
  "studies",
]);

const DOMAIN_SYNONYMS: Record<string, string[]> = {
  climate: [
    "heat-island",
    "albedo",
    "thermal",
    "carbon",
    "satellite",
    "sentinel",
    "landsat",
    "environmental",
    "hydrology",
    "canopy",
    "cooling",
    "emissions",
    "solar",
    "renewable",
    "microclimate",
  ],
  heat: ["heat-island", "thermal", "albedo", "cooling", "climate", "canopy"],
  environment: ["environmental", "climate", "water", "microplastic", "biochar", "filtration"],
  environmental: ["climate", "chemistry", "microplastic", "biochar", "greywater", "filtration"],
  brain: ["eeg", "neural", "neuroscience", "bci", "prosthetic", "motor-imagery", "electrode"],
  eeg: ["brain", "neural", "neuroscience", "bci", "prosthetic", "signal", "electrode"],
  neuroscience: ["eeg", "brain", "neural", "bci", "prosthetic", "signals"],
  signal: ["signals", "eeg", "decoding", "filtering", "telemetry"],
  signals: ["signal", "eeg", "decoding", "filtering", "telemetry"],
  robot: ["robotics", "robotic", "arm", "prosthetic", "embedded", "esp32", "ros2", "actuator"],
  robots: ["robotics", "robotic", "arm", "prosthetic", "embedded", "esp32", "ros2", "actuator"],
  robotics: ["robot", "robotic", "arm", "prosthetic", "embedded", "ros2", "control"],
  control: ["controlling", "actuate", "prosthetic", "robotics", "mppt"],
  controlling: ["control", "actuate", "prosthetic", "robotics", "arm"],
  agri: ["agricultural", "paddy", "rice", "ndvi", "monsoon", "yield", "crop", "soil"],
  agriculture: ["agricultural", "paddy", "rice", "ndvi", "monsoon", "yield", "crop"],
  agricultural: ["agri", "paddy", "rice", "ndvi", "monsoon", "yield", "sentinel-2"],
  farming: ["agricultural", "paddy", "rice", "ndvi", "yield", "crop"],
  crops: ["agricultural", "paddy", "rice", "yield", "ndvi"],
  biotech: [
    "biology",
    "healthcare",
    "medical",
    "peptides",
    "antimicrobial",
    "biopython",
    "esm-2",
    "clinical",
    "conformal",
  ],
  health: ["healthcare", "medical", "clinical", "x-ray", "radiograph", "triage", "biology"],
  healthcare: ["health", "medical", "clinical", "x-ray", "radiograph", "triage", "conformal"],
  medical: ["healthcare", "clinical", "x-ray", "radiograph", "triage", "diagnostics"],
  cancer: ["healthcare", "medical", "clinical", "diagnostics", "biology"],
  water: ["greywater", "microplastic", "filtration", "adsorption", "biochar", "environmental"],
  pollution: ["microplastic", "greywater", "filtration", "environmental", "emissions"],
  hardware: ["esp32", "pcb", "braille", "assistive", "embedded", "sensor", "prototype"],
  assistive: ["braille", "prosthetic", "hardware", "esp32", "accessibility"],
  space: ["astrophysics", "exoplanet", "tess", "transit", "astropy", "light-curve"],
  astro: ["astrophysics", "exoplanet", "tess", "transit", "astropy"],
  astrophysics: ["exoplanet", "tess", "transit", "astropy", "lightkurve", "photometry"],
  ai: ["ml", "pytorch", "xgboost", "transformer", "cnn", "model", "machine learning"],
  ml: ["ai", "machine learning", "pytorch", "scikit-learn", "xgboost", "conformal"],
  energy: ["solar", "renewable", "mppt", "micro-inverter", "pv", "power"],
  solar: ["renewable", "energy", "mppt", "pv", "micro-inverter"],
  hci: ["human-computer", "user research", "behavioral", "figma", "vernacular"],
  fintech: ["savings", "micro-budgeting", "behavioral", "nudges"],
};

function tokenizeQuery(rawQuery: string): {
  directTokens: string[];
  synonymTokens: string[];
  normalizedPhrase: string;
} {
  const cleaned = rawQuery
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, " ")
    .replace(/\s+/g, " ")
    .trim();

  if (!cleaned) {
    return { directTokens: [], synonymTokens: [], normalizedPhrase: "" };
  }

  const rawTokens = cleaned.split(" ").filter(Boolean);
  const meaningful = rawTokens.filter((t) => !STOPWORDS.has(t));
  const directTokens = Array.from(
    new Set(meaningful.length > 0 ? meaningful : rawTokens)
  );

  const synonymSet = new Set<string>();
  for (const token of directTokens) {
    const expansions = DOMAIN_SYNONYMS[token];
    if (expansions) {
      for (const exp of expansions) {
        if (!directTokens.includes(exp)) {
          synonymSet.add(exp);
        }
      }
    }
  }

  return {
    directTokens,
    synonymTokens: Array.from(synonymSet),
    normalizedPhrase: cleaned,
  };
}

function scoreField(
  fieldText: string,
  directTokens: string[],
  synonymTokens: string[]
): number {
  if (!fieldText) return 0;
  const normalized = fieldText.toLowerCase();

  let points = 0;
  for (const token of directTokens) {
    if (normalized.includes(token)) {
      points += 1.0;
    }
  }

  // Synonyms contribute weighted support when exact tokens don't appear verbatim
  let synonymHits = 0;
  for (const syn of synonymTokens) {
    if (normalized.includes(syn)) {
      synonymHits += 1;
    }
  }
  if (synonymHits > 0) {
    points += Math.min(1.0, synonymHits * 0.5) * 0.65;
  }

  const denom = Math.max(1, directTokens.length);
  return Math.min(1, points / denom);
}

function computeProfileLexicalScore(
  profile: PublicProfileDTO,
  directTokens: string[],
  synonymTokens: string[],
  normalizedPhrase: string
): { score: number; hasExactMatch: boolean } {
  const projectsText = profile.projects
    .map((p) => `${p.title} ${p.description} ${p.metricsHighlight ?? ""} ${p.skills.join(" ")}`)
    .join(" ");
  const skillsText = profile.skills.join(" ");
  const summaryText = `${profile.headline} ${profile.researchQuestion ?? ""}`;

  const sName = scoreField(profile.fullName, directTokens, synonymTokens);
  const sSubject = scoreField(profile.primarySubject, directTokens, synonymTokens);
  const sSkills = scoreField(skillsText, directTokens, synonymTokens);
  const sSummary = scoreField(summaryText, directTokens, synonymTokens);
  const sProjects = scoreField(projectsText, directTokens, synonymTokens);

  const score =
    0.15 * sName +
    0.2 * sSubject +
    0.25 * sSkills +
    0.2 * sSummary +
    0.2 * sProjects;

  const combined = `${profile.fullName} ${profile.primarySubject} ${skillsText} ${summaryText} ${projectsText}`.toLowerCase();
  const hasExactMatch =
    normalizedPhrase.length >= 2 && combined.includes(normalizedPhrase);

  return { score, hasExactMatch };
}

function compareDefaultOrder(a: PublicProfileDTO, b: PublicProfileDTO): number {
  if (a.isBuildemicsResearcher !== b.isBuildemicsResearcher) {
    return a.isBuildemicsResearcher ? -1 : 1;
  }
  const timeDiff =
    new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime();
  if (timeDiff !== 0) return timeDiff;
  return a.fullName.localeCompare(b.fullName);
}

/**
 * Fetches all public profiles (publicConsent = true) projected strictly through
 * toPublicProfileDTO() (DEC-006).
 */
export async function getAllPublicProfiles(): Promise<PublicProfileDTO[]> {
  const rows = await prisma.studentProfile.findMany({
    where: { publicConsent: true },
    include: {
      projects: {
        orderBy: { sortOrder: "asc" },
      },
      user: {
        select: { email: true },
      },
    },
    orderBy: [
      { isBuildemicsResearcher: "desc" },
      { updatedAt: "desc" },
      { fullName: "asc" },
    ],
  });

  const projected: PublicProfileDTO[] = [];
  for (const row of rows) {
    const dto = toPublicProfileDTO(row, row.user.email);
    if (dto) {
      projected.push(dto);
    }
  }
  return projected;
}

/**
 * Fetches a single public profile by slug through toPublicProfileDTO() (DEC-006).
 * Returns null if nonexistent OR if publicConsent === false.
 */
export async function getPublicProfileBySlug(
  slug: string
): Promise<PublicProfileDTO | null> {
  const row = await prisma.studentProfile.findFirst({
    where: {
      slug,
      publicConsent: true,
    },
    include: {
      projects: {
        orderBy: { sortOrder: "asc" },
      },
      user: {
        select: { email: true },
      },
    },
  });

  if (!row) return null;
  return toPublicProfileDTO(row, row.user.email);
}

export async function getPublicDirectoryData(
  filters: DirectoryFilters = {}
): Promise<DirectoryResponsePayload> {
  const allPublic = await getAllPublicProfiles();

  const featured = allPublic
    .filter((p) => p.isBuildemicsResearcher)
    .sort(compareDefaultOrder);

  const subjectSet = new Set<string>();
  const gradeSet = new Set<number>();
  const skillSet = new Set<string>();

  for (const p of allPublic) {
    if (p.primarySubject) subjectSet.add(p.primarySubject);
    if (p.grade !== null) gradeSet.add(p.grade);
    for (const s of p.skills) {
      if (s.trim()) skillSet.add(s.trim());
    }
  }

  const facets: DirectoryFacets = {
    subjects: Array.from(subjectSet).sort((a, b) => a.localeCompare(b)),
    grades: Array.from(gradeSet).sort((a, b) => a - b),
    skills: Array.from(skillSet).sort((a, b) => a.localeCompare(b)),
  };

  // Apply structured filters
  const subjectFilter = filters.subject?.trim().toLowerCase() || "";
  const skillFilter = filters.skill?.trim().toLowerCase() || "";
  const gradeFilter = filters.grade;
  const researchersOnly = Boolean(filters.researchersOnly);

  const filtered = allPublic.filter((p) => {
    if (researchersOnly && !p.isBuildemicsResearcher) return false;
    if (subjectFilter && p.primarySubject.toLowerCase() !== subjectFilter) {
      return false;
    }
    if (gradeFilter !== undefined && p.grade !== gradeFilter) return false;
    if (
      skillFilter &&
      !p.skills.some((s) => s.toLowerCase() === skillFilter)
    ) {
      return false;
    }
    return true;
  });

  const query = filters.q?.trim() || "";
  let students: PublicProfileDTO[];

  if (!query) {
    students = filtered.slice().sort(compareDefaultOrder);
  } else {
    const { directTokens, synonymTokens, normalizedPhrase } =
      tokenizeQuery(query);

    const scored = filtered
      .map((profile) => {
        const { score, hasExactMatch } = computeProfileLexicalScore(
          profile,
          directTokens,
          synonymTokens,
          normalizedPhrase
        );
        return { profile, score, hasExactMatch };
      })
      .filter((item) => item.score >= 0.15 || item.hasExactMatch);

    // DEC-009: Verified Buildemics Researchers ALWAYS pin first among matches
    const verifiedMatches = scored
      .filter((item) => item.profile.isBuildemicsResearcher)
      .sort(
        (a, b) =>
          b.score - a.score || compareDefaultOrder(a.profile, b.profile)
      );

    const generalMatches = scored
      .filter((item) => !item.profile.isBuildemicsResearcher)
      .sort(
        (a, b) =>
          b.score - a.score || compareDefaultOrder(a.profile, b.profile)
      );

    students = [...verifiedMatches, ...generalMatches].map(
      (item) => item.profile
    );
  }

  return {
    featured,
    students,
    total: students.length,
    totalPublic: allPublic.length,
    searchMode: "lexical_synonym",
    facets,
  };
}
