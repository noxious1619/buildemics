import { PrismaClient, UserRole } from "@prisma/client";
import bcrypt from "bcryptjs";

const seedDatasourceUrl = process.env.DIRECT_URL || process.env.DATABASE_URL;
const prisma = new PrismaClient(
  seedDatasourceUrl
    ? { datasources: { db: { url: seedDatasourceUrl } } }
    : undefined
);

interface SeedProjectInput {
  title: string;
  roleBadge?: string;
  description: string;
  metricsHighlight?: string;
  skills: string[];
  repoUrl?: string;
  paperUrl?: string;
  demoUrl?: string;
  sortOrder: number;
}

interface SeedStudentInput {
  email: string;
  slug: string;
  fullName: string;
  initials: string;
  grade: number;
  school: string;
  showSchool: boolean;
  showEmail: boolean;
  publicConsent: boolean;
  isBuildemicsResearcher: boolean;
  primarySubject: string;
  headline: string;
  researchQuestion: string;
  cohortNote: string | null;
  skills: string[];
  links: {
    github?: string;
    portfolio?: string;
    scholar?: string;
    orcid?: string;
    resumeUrl?: string;
  };
  projects: SeedProjectInput[];
}

const SEED_STUDENTS: SeedStudentInput[] = [
  {
    email: "ananya.rao@buildemics.dev",
    slug: "ananya-rao",
    fullName: "Ananya Rao",
    initials: "AR",
    grade: 12,
    school: "National Public School, Bengaluru",
    showSchool: true,
    showEmail: false,
    publicConsent: true,
    isBuildemicsResearcher: true,
    primarySubject: "Computational Neuroscience & Robotics",
    headline:
      "Non-invasive EEG signal decoding for 4-DOF prosthetic robotic arm control using temporal CNNs.",
    researchQuestion:
      "Can a 4-channel consumer EEG headband classify motor-imagery intent under 120ms for real-time prosthetic control?",
    cohortNote: "Buildemics Spring Cohort · Mentored in Neural Signal Processing",
    skills: [
      "PyTorch",
      "EEG Signal Processing",
      "Embedded C++",
      "Python",
      "ROS2",
    ],
    links: {
      github: "https://github.com/ananyarao-bci",
      portfolio: "https://ananyarao.research.example.org",
    },
    projects: [
      {
        title: "EEG-Guided 4-DOF Prosthetic Arm",
        roleBadge: "Lead Author",
        description:
          "Trained a lightweight 1D temporal convolutional network on bandpass-filtered motor-imagery EEG windows to actuate a 3D-printed 4-DOF prosthetic arm over UART.",
        metricsHighlight: "91.4% intent classification accuracy · 42ms inference latency",
        skills: ["PyTorch", "EEG Signal Processing", "ROS2"],
        repoUrl: "https://github.com/ananyarao-bci/eeg-arm",
        paperUrl: "https://arxiv.org/abs/2501.00001",
        sortOrder: 0,
      },
      {
        title: "Open-Source Dry-Electrode EEG Headset",
        roleBadge: "$38 BOM",
        description:
          "Designed a spring-loaded Ag/AgCl dry-electrode headband with an ADS1299 analog front-end and active shielding for classroom neuroscience labs.",
        metricsHighlight: "$38 bill of materials · 18 dB SNR improvement over baseline",
        skills: ["Embedded C++", "PCB Layout", "Python"],
        repoUrl: "https://github.com/ananyarao-bci/dry-eeg-headset",
        sortOrder: 1,
      },
    ],
  },
  {
    email: "devansh.kulkarni@buildemics.dev",
    slug: "devansh-kulkarni",
    fullName: "Devansh Kulkarni",
    initials: "DK",
    grade: 11,
    school: "Delhi Public School, Pune",
    showSchool: true,
    showEmail: false,
    publicConsent: true,
    isBuildemicsResearcher: true,
    primarySubject: "Agricultural AI",
    headline:
      "Walk-forward validation of satellite NDVI and monsoon anomalies for rice yield forecasting in Karnataka.",
    researchQuestion:
      "Can multi-spectral Sentinel-2 vegetation indices predict district-level paddy yield shocks 6 weeks before harvest?",
    cohortNote: "Buildemics Monsoon Cohort · Mentored in Remote Sensing & AgTech",
    skills: ["XGBoost", "Google Earth Engine", "Python", "Time-Series Forecasting"],
    links: {
      github: "https://github.com/devanshk-agri",
    },
    projects: [
      {
        title: "District-Scale Paddy Yield Shock Forecaster",
        roleBadge: "Preprint",
        description:
          "Combined 7 years of Sentinel-2 NDVI/EVI composites with IMD gridded rainfall deviations using strict walk-forward cross-validation across 24 Karnataka districts.",
        metricsHighlight: "MAPE reduced by 29% vs. historical district average baselines",
        skills: ["XGBoost", "Google Earth Engine", "Python"],
        repoUrl: "https://github.com/devanshk-agri/paddy-ndvi-forecast",
        sortOrder: 0,
      },
    ],
  },
  {
    email: "meera.subramanian@buildemics.dev",
    slug: "meera-subramanian",
    fullName: "Meera Subramanian",
    initials: "MS",
    grade: 12,
    school: "Padma Seshadri Bala Bhavan",
    showSchool: false,
    showEmail: false,
    publicConsent: true,
    isBuildemicsResearcher: true,
    primarySubject: "Machine Learning & Healthcare",
    headline:
      "Conformal prediction intervals for calibrating epistemic uncertainty in clinical chest X-ray triage.",
    researchQuestion:
      "How reliably can split conformal calibration guarantee 95% coverage on out-of-distribution pediatric thoracic radiographs?",
    cohortNote: "Buildemics Winter Cohort · Mentored in Trustworthy Medical ML",
    skills: ["Conformal Prediction", "PyTorch", "scikit-learn", "Medical Imaging"],
    links: {
      github: "https://github.com/meeras-ml",
    },
    projects: [
      {
        title: "Conformal Uncertainty Wrapper for CheXpert Triage",
        roleBadge: "Lead Author",
        description:
          "Evaluated DenseNet-121 and ConvNeXt triage classifiers under hospital-shift splits, wrapping predictions in distribution-free conformal prediction sets.",
        metricsHighlight: "95.3% empirical coverage · 38% fewer false-confident referrals",
        skills: ["Conformal Prediction", "PyTorch", "scikit-learn"],
        repoUrl: "https://github.com/meeras-ml/conformal-cxr",
        sortOrder: 0,
      },
    ],
  },
  {
    email: "rohan.deshmukh@buildemics.dev",
    slug: "rohan-deshmukh",
    fullName: "Rohan Deshmukh",
    initials: "RD",
    grade: 10,
    school: "Dhirubhai Ambani International School",
    showSchool: true,
    showEmail: false,
    publicConsent: true,
    isBuildemicsResearcher: true,
    primarySubject: "Climate & Earth",
    headline:
      "Quantifying urban heat-island mitigation from street-canopy albedo shifts via Sentinel-2 thermal bands.",
    researchQuestion:
      "How much micro-climate cooling does each square meter of urban tree canopy provide across dense transit corridors?",
    cohortNote: "Buildemics Summer Cohort · Mentored in Urban Climate Science",
    skills: [
      "Remote Sensing",
      "QGIS",
      "Python",
      "Landsat Thermal",
      "Spatial Statistics",
    ],
    links: {
      github: "https://github.com/rohand-climate",
    },
    projects: [
      {
        title: "Mumbai Ward-Level Heat-Island Cooling Atlas",
        roleBadge: "Open Dataset",
        description:
          "Fused Landsat-8/9 land-surface temperature retrievals with Sentinel-2 canopy fractions to estimate ward-by-ward cooling returns across 227 electoral wards.",
        metricsHighlight: "2.4°C median cooling per 20% canopy cover increase",
        skills: ["Remote Sensing", "QGIS", "Python"],
        repoUrl: "https://github.com/rohand-climate/urban-canopy-cooling",
        sortOrder: 0,
      },
      {
        title: "Low-Cost Bike-Mounted Microclimate Logger",
        roleBadge: "Hardware Prototype",
        description:
          "Built a GPS-tagged SHT45 temperature/humidity transect sensor mounted on commuter bicycles to validate satellite thermal downscaling.",
        metricsHighlight: "14,200 geo-tagged readings across 68 km of transects",
        skills: ["Python", "Spatial Statistics"],
        sortOrder: 1,
      },
    ],
  },
  {
    email: "sana.patel@buildemics.dev",
    slug: "sana-patel",
    fullName: "Sana Patel",
    initials: "SP",
    grade: 11,
    school: "Ahmedabad International School",
    showSchool: true,
    showEmail: false,
    publicConsent: true,
    isBuildemicsResearcher: false,
    primarySubject: "Environmental Chemistry",
    headline:
      "Adsorption efficiency of biochar-chitosan hydrogel beads for microplastic removal in municipal greywater.",
    researchQuestion:
      "Can agricultural rice-husk biochar crosslinked with chitosan remove sub-50µm polyethylene fragments from laundry effluent?",
    cohortNote: null,
    skills: [
      "Environmental Chemistry",
      "Spectrophotometry",
      "R",
      "Water Filtration",
    ],
    links: {
      portfolio: "https://sanapatel-chem.example.org",
    },
    projects: [
      {
        title: "Biochar-Chitosan Microplastic Filter Column",
        roleBadge: "Lab Study",
        description:
          "Synthesized crosslinked rice-husk biochar-chitosan beads and measured turbidity and Nile Red fluorescence retention across 5 regeneration cycles.",
        metricsHighlight: "86.7% microplastic capture efficiency at pH 7.0",
        skills: ["Environmental Chemistry", "Spectrophotometry", "R"],
        sortOrder: 0,
      },
    ],
  },
  {
    email: "kabir.malhotra@buildemics.dev",
    slug: "kabir-malhotra",
    fullName: "Kabir Malhotra",
    initials: "KM",
    grade: 9,
    school: "The Shri Ram School, Gurugram",
    showSchool: true,
    showEmail: false,
    publicConsent: true,
    isBuildemicsResearcher: false,
    primarySubject: "Assistive Hardware",
    headline:
      "Designing a $28 piezo-actuated refreshable Braille cell driven by an ESP32 and OCR pipeline.",
    researchQuestion:
      "Can compliant 3D-printed flexure hinges replace expensive piezoelectric actuators in single-line Braille readers?",
    cohortNote: null,
    skills: ["ESP32", "Fusion 360", "Tesseract OCR", "C++"],
    links: {
      github: "https://github.com/kabirmalhotra-hw",
    },
    projects: [
      {
        title: "FlexBraille: Low-Cost Refreshable Cell",
        roleBadge: "$28 Prototype",
        description:
          "Engineered a cam-driven 6-dot Braille module using PETG compliant mechanisms and an ESP32-CAM OCR pipeline for printed textbook pages.",
        metricsHighlight: "94% character legibility in blindfolded tactile validation",
        skills: ["ESP32", "Fusion 360", "Tesseract OCR"],
        repoUrl: "https://github.com/kabirmalhotra-hw/flexbraille",
        sortOrder: 0,
      },
    ],
  },
  {
    email: "zoya.khan@buildemics.dev",
    slug: "zoya-khan",
    fullName: "Zoya Khan",
    initials: "ZK",
    grade: 10,
    school: "Modern School, Barakhamba Road",
    showSchool: false,
    showEmail: false,
    publicConsent: true,
    isBuildemicsResearcher: false,
    primarySubject: "Human-Computer Interaction",
    headline:
      "Behavioral nudges and vernacular micro-budgeting tools for improving savings among first-time earners.",
    researchQuestion:
      "Do voice-first Hindi goal-framing prompts increase weekly micro-savings adherence compared to numeric ledger tables?",
    cohortNote: null,
    skills: ["Next.js", "User Research", "Figma", "Behavioral Economics"],
    links: {
      github: "https://github.com/zoyakhan-hci",
    },
    projects: [
      {
        title: "BachatVoice: Vernacular Goal-Framing Study",
        roleBadge: "Field Trial",
        description:
          "Conducted a 4-week randomized usability study with 32 gig-economy apprentices testing visual jar metaphors vs. tabular expense logs.",
        metricsHighlight: "2.1x higher weekly check-in retention in voice-guided group",
        skills: ["Next.js", "User Research", "Figma"],
        repoUrl: "https://github.com/zoyakhan-hci/bachatvoice",
        sortOrder: 0,
      },
    ],
  },
  {
    email: "aditya.menon@buildemics.dev",
    slug: "aditya-menon",
    fullName: "Aditya Menon",
    initials: "AM",
    grade: 12,
    school: "PSBB Senior Secondary, Chennai",
    showSchool: true,
    showEmail: false,
    publicConsent: true,
    isBuildemicsResearcher: false,
    primarySubject: "Computational Biology",
    headline:
      "Transformer-based de novo screening of antimicrobial peptides against ESKAPE bacterial membranes.",
    researchQuestion:
      "Can protein language model embeddings prioritize low-hemolysis antimicrobial peptides without wet-lab brute force?",
    cohortNote: null,
    skills: ["ESM-2", "BioPython", "PyTorch", "Molecular Docking"],
    links: {
      github: "https://github.com/adityamenon-bio",
    },
    projects: [
      {
        title: "ESM-2 Filter for Non-Hemolytic Antimicrobial Peptides",
        roleBadge: "In-Silico Screen",
        description:
          "Fine-tuned an ESM-2 35M sequence classifier on DBAASP peptide records to jointly score MIC potency and red-blood-cell hemolysis risk.",
        metricsHighlight: "0.89 AUROC on held-out ESKAPE pathogen benchmark",
        skills: ["ESM-2", "BioPython", "PyTorch"],
        repoUrl: "https://github.com/adityamenon-bio/amp-esm2",
        sortOrder: 0,
      },
    ],
  },
  {
    email: "tara.nair@buildemics.dev",
    slug: "tara-nair",
    fullName: "Tara Nair",
    initials: "TN",
    grade: 8,
    school: "Greenwood High, Bengaluru",
    showSchool: true,
    showEmail: false,
    publicConsent: true,
    isBuildemicsResearcher: false,
    primarySubject: "Astrophysics",
    headline:
      "Light-curve detrending and transit-timing variation analysis for exoplanet candidates in TESS Sector 72.",
    researchQuestion:
      "Do sinusoidal transit-timing variations in short-period hot Jupiters reveal hidden non-transiting companion planets?",
    cohortNote: null,
    skills: ["Astropy", "Python", "Lightkurve", "Photometry"],
    links: {
      github: "https://github.com/taranair-astro",
    },
    projects: [
      {
        title: "TESS Sector 72 Transit-Timing Pipeline",
        roleBadge: "Open Notebook",
        description:
          "Implemented Savitzky-Golay stellar variability detrending and Box Least Squares periodograms over 120 public TESS target pixel files.",
        metricsHighlight: "3 candidate ephemeris drift signals flagged for follow-up",
        skills: ["Astropy", "Python", "Lightkurve"],
        repoUrl: "https://github.com/taranair-astro/tess-ttv-pipeline",
        sortOrder: 0,
      },
    ],
  },
  {
    email: "vikram.joshi@buildemics.dev",
    slug: "vikram-joshi",
    fullName: "Vikram Joshi",
    initials: "VJ",
    grade: 11,
    school: "Delhi Public School, R.K. Puram",
    showSchool: true,
    showEmail: false,
    publicConsent: false,
    isBuildemicsResearcher: false,
    primarySubject: "Renewable Energy Systems",
    headline:
      "MPPT solar micro-inverter efficiency modeling under partial shading using Simulink and ESP32 telemetry.",
    researchQuestion:
      "How effectively can perturb-and-observe hybrid MPPT recover rooftop array yield during monsoon cloud transients?",
    cohortNote: null,
    skills: ["MATLAB", "Power Electronics", "ESP32", "Solar PV"],
    links: {
      github: "https://github.com/vikramjoshi-energy",
    },
    projects: [
      {
        title: "Cloud-Transient MPPT Micro-Inverter Simulation",
        roleBadge: "Draft Study",
        description:
          "Simulated 4-panel partial shading profiles and benchmarked hybrid incremental-conductance tracking against standard perturb-and-observe.",
        metricsHighlight: "11.2% higher energy harvest under rapid cloud shading",
        skills: ["MATLAB", "Power Electronics", "ESP32"],
        sortOrder: 0,
      },
    ],
  },
];

async function upsertStudent(student: SeedStudentInput, passwordHash: string) {
  const user = await prisma.user.upsert({
    where: { email: student.email },
    update: {
      name: student.fullName,
      role: UserRole.STUDENT,
    },
    create: {
      email: student.email,
      passwordHash,
      name: student.fullName,
      role: UserRole.STUDENT,
    },
  });

  const profile = await prisma.studentProfile.upsert({
    where: { userId: user.id },
    update: {
      slug: student.slug,
      fullName: student.fullName,
      initials: student.initials,
      grade: student.grade,
      school: student.school,
      showSchool: student.showSchool,
      showEmail: student.showEmail,
      publicConsent: student.publicConsent,
      isBuildemicsResearcher: student.isBuildemicsResearcher,
      primarySubject: student.primarySubject,
      headline: student.headline,
      researchQuestion: student.researchQuestion,
      cohortNote: student.cohortNote,
      skills: student.skills,
      links: student.links,
      publishedAt: student.publicConsent ? new Date() : null,
    },
    create: {
      userId: user.id,
      slug: student.slug,
      fullName: student.fullName,
      initials: student.initials,
      grade: student.grade,
      school: student.school,
      showSchool: student.showSchool,
      showEmail: student.showEmail,
      publicConsent: student.publicConsent,
      isBuildemicsResearcher: student.isBuildemicsResearcher,
      primarySubject: student.primarySubject,
      headline: student.headline,
      researchQuestion: student.researchQuestion,
      cohortNote: student.cohortNote,
      skills: student.skills,
      links: student.links,
      publishedAt: student.publicConsent ? new Date() : null,
    },
  });

  await prisma.project.deleteMany({
    where: { profileId: profile.id },
  });

  if (student.projects.length > 0) {
    await prisma.project.createMany({
      data: student.projects.map((p) => ({
        profileId: profile.id,
        title: p.title,
        roleBadge: p.roleBadge ?? null,
        description: p.description,
        metricsHighlight: p.metricsHighlight ?? null,
        skills: p.skills,
        repoUrl: p.repoUrl ?? null,
        paperUrl: p.paperUrl ?? null,
        demoUrl: p.demoUrl ?? null,
        sortOrder: p.sortOrder,
      })),
    });
  }
}

async function main() {
  console.log("Seeding Buildemics database...");
  const studentPasswordHash = await bcrypt.hash("Buildemics2026!", 10);
  const adminPasswordHash = await bcrypt.hash("AdminBuildemics2026!", 10);

  // 1. Seed 10 canonical student profiles
  for (const student of SEED_STUDENTS) {
    await upsertStudent(student, studentPasswordHash);
  }

  // 2. Seed Demo Student Account (User only; StudentProfile is created lazily via ensureStudentProfile on login/demo)
  const demoUser = await prisma.user.upsert({
    where: { email: "demo.student@buildemics.dev" },
    update: {
      name: "Demo Student",
      role: UserRole.STUDENT,
      passwordHash: studentPasswordHash,
    },
    create: {
      email: "demo.student@buildemics.dev",
      passwordHash: studentPasswordHash,
      name: "Demo Student",
      role: UserRole.STUDENT,
    },
  });

  // Ensure re-running seed keeps demo-student clean if previously created during local testing
  await prisma.studentProfile.deleteMany({
    where: { userId: demoUser.id },
  });

  // 3. Seed Demo Admin Account
  await prisma.user.upsert({
    where: { email: "admin@buildemics.dev" },
    update: {
      name: "Siddhant Gupta",
      role: UserRole.ADMIN,
      passwordHash: adminPasswordHash,
    },
    create: {
      email: "admin@buildemics.dev",
      passwordHash: adminPasswordHash,
      name: "Siddhant Gupta",
      role: UserRole.ADMIN,
    },
  });

  const totalProfiles = await prisma.studentProfile.count();
  const publicProfiles = await prisma.studentProfile.count({
    where: { publicConsent: true },
  });
  const verifiedPublic = await prisma.studentProfile.count({
    where: { publicConsent: true, isBuildemicsResearcher: true },
  });

  console.log(
    `Seed complete: ${totalProfiles} StudentProfile rows (${publicProfiles} public, ${verifiedPublic} verified Buildemics Researchers).`
  );
}

main()
  .catch((err) => {
    console.error("Error seeding database:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
