"use client";

import React, { useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowDown,
  ArrowUpRight,
  CheckCircle2,
  Eye,
  EyeOff,
  FileText,
  Lock,
  Plus,
  Sparkles,
  Trash2,
  UploadCloud,
  X,
} from "lucide-react";
import { ButtonPrimaryPill, ButtonSecondaryPill } from "@/components/ui/ButtonPill";
import { ToggleSwitch } from "@/components/ui/ToggleSwitch";
import { useToast } from "@/components/ui/ToastProvider";
import { OrbitalGradientBox } from "@/components/layout/OrbitalGradientBox";
import { StudentDirectoryCard } from "@/components/directory/StudentDirectoryCard";
import type { ProfileLinks, PublicProfileDTO } from "@/lib/privacy";

export interface EditableProject {
  title: string;
  roleBadge: string;
  description: string;
  metricsHighlight: string;
  skills: string[];
  repoUrl: string;
  paperUrl: string;
  demoUrl: string;
}

export interface UploadedArtifactItem {
  id: string;
  kind: string;
  fileName: string | null;
  fileSizeBytes: number | null;
  sourceUrl: string | null;
  extractedCharCount: number;
  previewText: string;
  createdAt: string;
}

export interface OwnerProfileInitial {
  id: string;
  slug: string;
  fullName: string;
  initials: string;
  email: string;
  grade: number | null;
  school: string | null;
  primarySubject: string;
  headline: string;
  researchQuestion: string | null;
  cohortNote: string | null;
  skills: string[];
  links: ProfileLinks;
  publicConsent: boolean;
  showSchool: boolean;
  showEmail: boolean;
  isBuildemicsResearcher: boolean;
  projects: Array<{
    id: string;
    title: string;
    roleBadge: string | null;
    description: string;
    metricsHighlight: string | null;
    skills: string[];
    repoUrl: string | null;
    paperUrl: string | null;
    demoUrl: string | null;
    sortOrder: number;
  }>;
  uploads: UploadedArtifactItem[];
}

function computeClientInitials(name: string): string {
  const tokens = name
    .trim()
    .split(/\s+/)
    .map((t) => t.replace(/[^a-zA-Z0-9]/g, ""))
    .filter(Boolean);
  if (tokens.length >= 2) {
    return `${tokens[0][0]}${tokens[tokens.length - 1][0]}`.toUpperCase();
  }
  if (tokens.length === 1) {
    return tokens[0].slice(0, 2).toUpperCase().padEnd(2, tokens[0][0].toUpperCase());
  }
  return "ST";
}

function formatFileBytes(bytes: number | null): string {
  if (!bytes) return "";
  if (bytes < 1024) return `${bytes} B`;
  const kb = Math.round(bytes / 1024);
  if (kb < 1024) return `${kb} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function StudentDashboardClient({
  initialProfile,
}: {
  initialProfile: OwnerProfileInitial;
}) {
  const { showToast } = useToast();
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Consent & visibility
  const [publicConsent, setPublicConsent] = useState(initialProfile.publicConsent);
  const [consentSaving, setConsentSaving] = useState(false);

  // Uploads & Extraction
  const [uploads, setUploads] = useState<UploadedArtifactItem[]>(
    initialProfile.uploads
  );
  const [isDragging, setIsDragging] = useState(false);
  const [isUploadingPdf, setIsUploadingPdf] = useState(false);
  const [projectNoteInput, setProjectNoteInput] = useState("");
  const [isAddingNote, setIsAddingNote] = useState(false);
  const [uploadWarning, setUploadWarning] = useState<string | null>(null);

  const [isExtracting, setIsExtracting] = useState(false);
  const [extractionFeedback, setExtractionFeedback] = useState<{
    status: "SUCCESS" | "PARTIAL" | "FAILED";
    model: string;
    warnings: string[];
  } | null>(null);

  // Editable Profile Fields
  const [fullName, setFullName] = useState(initialProfile.fullName);
  const [grade, setGrade] = useState<string>(
    initialProfile.grade !== null ? String(initialProfile.grade) : ""
  );
  const [primarySubject, setPrimarySubject] = useState(
    initialProfile.primarySubject || "Interdisciplinary Research"
  );
  const [researchQuestion, setResearchQuestion] = useState(
    initialProfile.researchQuestion ?? ""
  );
  const [headline, setHeadline] = useState(initialProfile.headline ?? "");
  const [school, setSchool] = useState(initialProfile.school ?? "");
  const [showSchool, setShowSchool] = useState(initialProfile.showSchool);
  const [showEmail, setShowEmail] = useState(initialProfile.showEmail);
  const [skills, setSkills] = useState<string[]>(initialProfile.skills);
  const [newSkill, setNewSkill] = useState("");

  const [githubUrl, setGithubUrl] = useState(initialProfile.links.github ?? "");
  const [portfolioUrl, setPortfolioUrl] = useState(
    initialProfile.links.portfolio ?? ""
  );
  const [scholarUrl, setScholarUrl] = useState(initialProfile.links.scholar ?? "");
  const [orcidUrl, setOrcidUrl] = useState(initialProfile.links.orcid ?? "");

  const [projects, setProjects] = useState<EditableProject[]>(
    initialProfile.projects.map((p) => ({
      title: p.title,
      roleBadge: p.roleBadge ?? "",
      description: p.description,
      metricsHighlight: p.metricsHighlight ?? "",
      skills: p.skills ?? [],
      repoUrl: p.repoUrl ?? "",
      paperUrl: p.paperUrl ?? "",
      demoUrl: p.demoUrl ?? "",
    }))
  );
  const [expandedProjectIdx, setExpandedProjectIdx] = useState<number | null>(
    null
  );

  const [isSaving, setIsSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const resumeArtifact = uploads.find((u) => u.kind === "RESUME_PDF") ?? null;
  const projectArtifacts = uploads.filter((u) => u.kind !== "RESUME_PDF");

  // Live preview DTO computed in < 50ms client-side
  const previewDto: PublicProfileDTO = useMemo(() => {
    const parsedGrade =
      grade && !Number.isNaN(Number(grade)) ? Number(grade) : null;
    return {
      slug: initialProfile.slug,
      fullName: fullName.trim() || "Your Name",
      initials: computeClientInitials(fullName || initialProfile.fullName),
      grade: parsedGrade,
      school: showSchool ? school.trim() || null : null,
      email: showEmail ? initialProfile.email : null,
      primarySubject: primarySubject.trim() || "Interdisciplinary Research",
      headline:
        headline.trim() ||
        "Your research headline will appear here on the Buildemics directory.",
      researchQuestion: researchQuestion.trim() || null,
      cohortNote: initialProfile.cohortNote,
      skills,
      links: {
        ...(githubUrl.trim() ? { github: githubUrl.trim() } : {}),
        ...(portfolioUrl.trim() ? { portfolio: portfolioUrl.trim() } : {}),
        ...(scholarUrl.trim() ? { scholar: scholarUrl.trim() } : {}),
        ...(orcidUrl.trim() ? { orcid: orcidUrl.trim() } : {}),
      },
      isBuildemicsResearcher: initialProfile.isBuildemicsResearcher,
      projects: [],
      updatedAt: new Date().toISOString(),
    };
  }, [
    fullName,
    grade,
    school,
    showSchool,
    showEmail,
    primarySubject,
    headline,
    researchQuestion,
    skills,
    githubUrl,
    portfolioUrl,
    scholarUrl,
    orcidUrl,
    initialProfile,
  ]);

  async function handleConsentToggle(nextConsent: boolean) {
    if (nextConsent && fullName.trim().length < 2) {
      showToast("Please add your Full Name before making your profile public.", "warning");
      return;
    }

    setConsentSaving(true);
    try {
      const res = await fetch("/api/profile/consent", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ publicConsent: nextConsent }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        showToast(
          data?.error?.message ?? "Unable to update visibility right now.",
          "error"
        );
        return;
      }
      setPublicConsent(Boolean(data.publicConsent));
      showToast(
        data.publicConsent
          ? "Profile is now live in the public directory."
          : "Profile set to private — immediately removed from public routes.",
        "success"
      );
    } catch {
      showToast("Network error updating consent.", "error");
    } finally {
      setConsentSaving(false);
    }
  }

  async function handlePdfFile(file: File) {
    setUploadWarning(null);
    setFormError(null);
    setIsUploadingPdf(true);

    try {
      const formData = new FormData();
      formData.append("file", file);

      const res = await fetch("/api/profile/uploads", {
        method: "POST",
        body: formData,
      });
      const data = await res.json().catch(() => ({}));

      if (!res.ok) {
        const msg = data?.error?.message ?? "Unable to upload PDF.";
        setUploadWarning(msg);
        showToast(msg, "error");
        return;
      }

      const newArtifact: UploadedArtifactItem = data.artifact;
      setUploads((prev) => [
        newArtifact,
        ...prev.filter((u) => u.kind !== "RESUME_PDF"),
      ]);

      if (data.warning) {
        setUploadWarning(data.warning);
        showToast("PDF saved with text extraction notice.", "warning");
      } else {
        showToast(`Uploaded ${newArtifact.fileName ?? "resume PDF"}.`, "success");
      }
    } catch {
      showToast("Network error uploading PDF.", "error");
    } finally {
      setIsUploadingPdf(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
    }
  }

  async function handleAddProjectInput() {
    const trimmed = projectNoteInput.trim();
    if (trimmed.length < 5) {
      showToast("Enter a valid URL or at least 5 characters of project details.", "warning");
      return;
    }

    setIsAddingNote(true);
    try {
      const looksLikeUrl =
        /^https?:\/\//i.test(trimmed) ||
        (/^[a-z0-9.-]+\.[a-z]{2,}\/\S+$/i.test(trimmed) && !trimmed.includes(" "));

      const payload = looksLikeUrl
        ? {
            kind: "PROJECT_LINK",
            sourceUrl: /^https?:\/\//i.test(trimmed)
              ? trimmed
              : `https://${trimmed}`,
            rawText: trimmed,
          }
        : {
            kind: "PROJECT_TEXT",
            rawText: trimmed,
          };

      const res = await fetch("/api/profile/uploads", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        showToast(data?.error?.message ?? "Could not add project entry.", "error");
        return;
      }

      setUploads((prev) => [data.artifact, ...prev]);
      setProjectNoteInput("");
      showToast("Added to extraction inputs.", "success");
    } catch {
      showToast("Network error adding project entry.", "error");
    } finally {
      setIsAddingNote(false);
    }
  }

  async function handleDeleteArtifact(id: string) {
    try {
      const res = await fetch(`/api/profile/uploads/${id}`, {
        method: "DELETE",
      });
      if (!res.ok) {
        showToast("Unable to remove artifact.", "error");
        return;
      }
      setUploads((prev) => prev.filter((u) => u.id !== id));
      showToast("Removed uploaded item.", "success");
    } catch {
      showToast("Network error removing artifact.", "error");
    }
  }

  async function handleRunExtraction() {
    if (uploads.length === 0) {
      showToast("Upload a PDF resume or add a project summary first.", "warning");
      return;
    }

    setIsExtracting(true);
    setExtractionFeedback(null);
    setFormError(null);

    try {
      const res = await fetch("/api/profile/extract", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({}),
      });
      const data = await res.json().catch(() => ({}));

      if (!res.ok) {
        const msg = data?.error?.message ?? "AI extraction failed.";
        showToast(msg, "error");
        return;
      }

      const draft = data.draft;
      if (draft.fullName) setFullName(draft.fullName);
      setGrade(draft.grade !== null && draft.grade !== undefined ? String(draft.grade) : "");
      setSchool(draft.school ?? "");
      if (draft.primarySubject) setPrimarySubject(draft.primarySubject);
      if (draft.headline) setHeadline(draft.headline);
      setResearchQuestion(draft.researchQuestion ?? "");
      if (Array.isArray(draft.skills) && draft.skills.length > 0) {
        setSkills(draft.skills);
      }
      if (draft.links) {
        setGithubUrl(draft.links.github ?? "");
        setPortfolioUrl(draft.links.portfolio ?? "");
        setScholarUrl(draft.links.scholar ?? "");
        setOrcidUrl(draft.links.orcid ?? "");
      }
      if (Array.isArray(draft.projects) && draft.projects.length > 0) {
        setProjects(
          draft.projects.map(
            (p: {
              title: string;
              roleBadge?: string | null;
              description: string;
              metricsHighlight?: string | null;
              skills?: string[];
              repoUrl?: string | null;
              paperUrl?: string | null;
              demoUrl?: string | null;
            }) => ({
              title: p.title ?? "",
              roleBadge: p.roleBadge ?? "",
              description: p.description ?? "",
              metricsHighlight: p.metricsHighlight ?? "",
              skills: p.skills ?? [],
              repoUrl: p.repoUrl ?? "",
              paperUrl: p.paperUrl ?? "",
              demoUrl: p.demoUrl ?? "",
            })
          )
        );
      }

      setExtractionFeedback({
        status: data.status,
        model: data.model ?? "gemini-3.5-flash",
        warnings: Array.isArray(data.warnings) ? data.warnings : [],
      });

      showToast(
        data.status === "SUCCESS"
          ? "Profile extracted & verified against your uploads. Review before publishing."
          : "Partial draft extracted — review and fill any missing fields.",
        data.status === "SUCCESS" ? "success" : "warning"
      );
    } catch {
      showToast("Network error during AI extraction.", "error");
    } finally {
      setIsExtracting(false);
    }
  }

  async function handleSaveProfile(publishNow: boolean) {
    setFormError(null);
    if (fullName.trim().length < 2) {
      setFormError("Full Name must be at least 2 characters.");
      showToast("Please add your Full Name before saving.", "warning");
      return;
    }

    const cleanProjects = projects
      .filter((p) => p.title.trim() && p.description.trim())
      .map((p, idx) => ({
        title: p.title.trim(),
        roleBadge: p.roleBadge.trim() || null,
        description: p.description.trim(),
        metricsHighlight: p.metricsHighlight.trim() || null,
        skills: p.skills,
        repoUrl: p.repoUrl.trim() || null,
        paperUrl: p.paperUrl.trim() || null,
        demoUrl: p.demoUrl.trim() || null,
        sortOrder: idx,
      }));

    setIsSaving(true);
    try {
      const targetConsent = publishNow ? true : publicConsent;
      const res = await fetch("/api/profile/me", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName: fullName.trim(),
          grade: grade ? Number(grade) : null,
          school: school.trim() || null,
          primarySubject: primarySubject.trim() || "Interdisciplinary Research",
          headline: headline.trim(),
          researchQuestion: researchQuestion.trim() || null,
          skills,
          links: {
            github: githubUrl.trim() || null,
            portfolio: portfolioUrl.trim() || null,
            scholar: scholarUrl.trim() || null,
            orcid: orcidUrl.trim() || null,
          },
          showSchool,
          showEmail,
          publicConsent: targetConsent,
          projects: cleanProjects,
        }),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        const msg = data?.error?.message ?? "Unable to save profile changes.";
        setFormError(msg);
        showToast(msg, "error");
        return;
      }

      setPublicConsent(Boolean(data.profile?.publicConsent));
      showToast(
        publishNow
          ? "Changes published — live directory and AI discovery endpoints updated."
          : "Draft saved cleanly.",
        "success"
      );
    } catch {
      showToast("Network error saving profile.", "error");
    } finally {
      setIsSaving(false);
    }
  }

  function addSkillTag() {
    const trimmed = newSkill.trim();
    if (!trimmed) return;
    if (skills.some((s) => s.toLowerCase() === trimmed.toLowerCase())) {
      setNewSkill("");
      return;
    }
    if (skills.length >= 20) {
      showToast("Maximum 20 skills allowed.", "warning");
      return;
    }
    setSkills((prev) => [...prev, trimmed.slice(0, 40)]);
    setNewSkill("");
  }

  function addEmptyProject() {
    const nextIdx = projects.length;
    setProjects((prev) => [
      ...prev,
      {
        title: "",
        roleBadge: "",
        description: "",
        metricsHighlight: "",
        skills: [],
        repoUrl: "",
        paperUrl: "",
        demoUrl: "",
      },
    ]);
    setExpandedProjectIdx(nextIdx);
  }

  const step1Done = publicConsent;
  const step2Done = uploads.length > 0;
  const step3Ready = Boolean(headline.trim() || projects.length > 0);
  const extractionRan = extractionFeedback !== null;

  return (
    <div className="mx-auto w-full max-w-[1200px] px-4 py-6 pb-24 sm:px-6 sm:py-8 lg:px-8 lg:pb-12">
      {/* Top Horizontal Stepper Bar */}
      <div className="hairline-border shadow-card mb-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-white px-4 py-3 sm:px-5">
        <div className="flex flex-wrap items-center gap-2 sm:gap-4">
          <div className="flex items-center gap-1.5 text-xs font-semibold">
            <span
              className={`flex h-5 w-5 items-center justify-center rounded-full text-[11px] ${
                step1Done
                  ? "bg-spark text-white"
                  : "bg-lavender text-spark border border-spark/30"
              }`}
            >
              {step1Done ? "✓" : "1"}
            </span>
            <span className={step1Done ? "text-ink" : "text-spark"}>
              1. Consent
            </span>
          </div>

          <span aria-hidden="true" className="h-px w-5 bg-spark/30 sm:w-8" />

          <div className="flex items-center gap-1.5 text-xs font-semibold">
            <span
              className={`flex h-5 w-5 items-center justify-center rounded-full text-[11px] ${
                step2Done
                  ? "bg-spark text-white"
                  : "bg-lavender text-spark border border-spark/30"
              }`}
            >
              {step2Done ? "✓" : "2"}
            </span>
            <span className={step2Done ? "text-ink" : "text-muted"}>
              2. Upload
            </span>
          </div>

          <span aria-hidden="true" className="h-px w-5 bg-spark/30 sm:w-8" />

          <div className="flex items-center gap-1.5 text-xs font-semibold">
            <span
              className={`flex h-5 w-5 items-center justify-center rounded-full text-[11px] ${
                step3Ready && publicConsent
                  ? "bg-spark text-white"
                  : "bg-pill-cta text-white"
              }`}
            >
              3
            </span>
            <span className="text-spark">3. Review &amp; Publish</span>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <a
            href="#live-preview"
            className="inline-flex items-center gap-1 text-xs font-semibold text-spark hover:underline lg:hidden"
          >
            <span>Preview Card</span>
            <ArrowDown className="h-3 w-3" aria-hidden="true" />
          </a>

          <span
            className={`rounded-full px-3 py-1 text-xs font-semibold ${
              publicConsent
                ? "bg-success-bg text-success"
                : "bg-chalk text-muted"
            }`}
          >
            {publicConsent ? "● Public in Directory" : "○ Private Draft"}
          </span>
        </div>
      </div>

      {/* Split-Screen Workspace */}
      <div className="grid gap-7 lg:grid-cols-12">
        {/* Left 60% Editor Stack */}
        <div className="min-w-0 space-y-6 lg:col-span-7">
          {/* Card 1: Public Visibility Consent */}
          <section
            aria-labelledby="consent-step-heading"
            className="hairline-border shadow-card rounded-2xl bg-white p-5 sm:p-6"
          >
            <p className="text-eyebrow text-muted">STEP 1 · PUBLIC VISIBILITY</p>
            <div className="mt-2.5 flex items-start justify-between gap-4">
              <div>
                <h2
                  id="consent-step-heading"
                  className="text-base font-semibold text-ink"
                >
                  Show my profile in the Buildemics public directory
                </h2>
                <p className="mt-1 text-xs leading-relaxed text-muted">
                  Nothing is public without this enabled. You can turn it off at
                  any time to unpublish your page immediately.
                </p>
              </div>
              <ToggleSwitch
                checked={publicConsent}
                loading={consentSaving}
                onChange={handleConsentToggle}
                ariaLabelledBy="consent-step-heading"
              />
            </div>
          </section>

          {/* Card 2: Resume PDF & Project Inputs */}
          <section
            aria-labelledby="upload-step-heading"
            className="hairline-border shadow-card rounded-2xl bg-white p-5 sm:p-6"
          >
            <p className="text-eyebrow text-muted" id="upload-step-heading">
              STEP 2 · RESUME &amp; PROJECTS
            </p>

            {/* Dropzone */}
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setIsDragging(true);
              }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={(e) => {
                e.preventDefault();
                setIsDragging(false);
                const dropped = e.dataTransfer.files?.[0];
                if (dropped) {
                  void handlePdfFile(dropped);
                }
              }}
              className={`mt-3 rounded-2xl border-2 border-dashed p-4 transition-colors ${
                isDragging
                  ? "border-spark bg-lavender"
                  : "border-lilac/70 bg-lavender/40"
              }`}
            >
              <input
                ref={fileInputRef}
                type="file"
                accept=".pdf,application/pdf"
                className="hidden"
                onChange={(e) => {
                  const selected = e.target.files?.[0];
                  if (selected) {
                    void handlePdfFile(selected);
                  }
                }}
              />

              {resumeArtifact ? (
                <div className="flex items-center justify-between gap-3">
                  <div className="flex min-w-0 items-center gap-3">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white text-spark shadow-xs">
                      <FileText className="h-4 w-4" aria-hidden="true" />
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-xs font-semibold text-ink sm:text-sm">
                        {resumeArtifact.fileName ?? "Uploaded_Resume.pdf"}
                      </p>
                      <p className="text-xs text-muted">
                        {formatFileBytes(resumeArtifact.fileSizeBytes)} ·{" "}
                        {resumeArtifact.extractedCharCount} chars extracted
                      </p>
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center gap-2">
                    <button
                      type="button"
                      disabled={isUploadingPdf}
                      onClick={() => fileInputRef.current?.click()}
                      className="text-xs font-semibold text-spark hover:underline disabled:opacity-50"
                    >
                      Replace
                    </button>
                    <button
                      type="button"
                      aria-label="Remove uploaded PDF"
                      onClick={() => void handleDeleteArtifact(resumeArtifact.id)}
                      className="rounded-full p-1 text-muted hover:bg-white hover:text-destructive"
                    >
                      <X className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              ) : (
                <div className="flex flex-col items-center justify-center py-3 text-center">
                  <UploadCloud
                    className="h-6 w-6 text-spark"
                    aria-hidden="true"
                  />
                  <p className="mt-2 text-xs font-semibold text-ink sm:text-sm">
                    {isUploadingPdf
                      ? "Parsing PDF in memory..."
                      : "Drop your PDF resume here (max 5 MB)"}
                  </p>
                  <button
                    type="button"
                    disabled={isUploadingPdf}
                    onClick={() => fileInputRef.current?.click()}
                    className="mt-2 rounded-full bg-white px-3.5 py-1.5 text-xs font-semibold text-spark shadow-xs hover:bg-lavender"
                  >
                    Choose PDF File
                  </button>
                </div>
              )}
            </div>

            {uploadWarning && (
              <div
                role="status"
                className="mt-3 flex items-start gap-2 rounded-xl border border-amber-200 bg-warning-bg px-3.5 py-2.5 text-xs text-warning"
              >
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{uploadWarning}</span>
              </div>
            )}

            {/* Add Project URL or Summary */}
            <div className="mt-4 flex flex-col gap-2 sm:flex-row">
              <input
                type="text"
                aria-label="Add project URL, GitHub link, paper, or short description"
                value={projectNoteInput}
                onChange={(e) => setProjectNoteInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    void handleAddProjectInput();
                  }
                }}
                placeholder="Add project URL, GitHub link, paper, or short description..."
                className="h-10 flex-1 rounded-xl border border-black/[0.12] bg-white px-3.5 text-xs text-ink placeholder:text-muted/60 focus:border-spark focus:outline-none sm:text-sm"
              />
              <ButtonSecondaryPill
                type="button"
                size="sm"
                loading={isAddingNote}
                onClick={() => void handleAddProjectInput()}
                className="shrink-0"
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Add</span>
              </ButtonSecondaryPill>
            </div>

            {projectArtifacts.length > 0 && (
              <div className="mt-3 flex flex-wrap gap-2">
                {projectArtifacts.map((art) => (
                  <span
                    key={art.id}
                    className="inline-flex max-w-full items-center gap-1.5 rounded-full bg-lavender px-3 py-1 text-xs font-medium text-deep"
                  >
                    <span className="max-w-[240px] truncate">
                      {art.sourceUrl
                        ? art.sourceUrl.replace(/^https?:\/\//, "")
                        : art.previewText}
                    </span>
                    <button
                      type="button"
                      aria-label="Remove project input"
                      onClick={() => void handleDeleteArtifact(art.id)}
                      className="rounded-full p-0.5 text-deep/70 hover:text-destructive"
                    >
                      <X className="h-3 w-3" aria-hidden="true" />
                    </button>
                  </span>
                ))}
              </div>
            )}

            {/* Extract CTA */}
            <div className="mt-4 flex flex-wrap items-center gap-3">
              <ButtonPrimaryPill
                type="button"
                loading={isExtracting}
                disabled={uploads.length === 0 || isExtracting}
                onClick={() => void handleRunExtraction()}
                className="w-full sm:w-auto"
              >
                <Sparkles className="h-4 w-4" aria-hidden="true" />
                <span>
                  {isExtracting
                    ? "Extracting & Verifying..."
                    : "✦ Extract & Build Card with AI"}
                </span>
              </ButtonPrimaryPill>
              <span className="text-xs text-muted">
                AI reads your uploads and populates the editable profile below
              </span>
            </div>

            {/* Grounded Extraction Feedback Banner */}
            {extractionFeedback && (
              <div
                aria-live="polite"
                className={`mt-4 rounded-xl border p-3.5 text-xs ${
                  extractionFeedback.status === "SUCCESS" &&
                  extractionFeedback.warnings.length === 0
                    ? "border-emerald-200 bg-success-bg text-success"
                    : "border-amber-200 bg-warning-bg text-warning"
                }`}
              >
                <p className="font-semibold">
                  Grounded extraction {extractionFeedback.status} ({extractionFeedback.model}) —
                  only facts verified against your uploads were populated.
                </p>
                {extractionFeedback.warnings.length > 0 && (
                  <ul className="mt-1.5 list-disc space-y-1 pl-4">
                    {extractionFeedback.warnings.map((w, i) => (
                      <li key={i}>{w}</li>
                    ))}
                  </ul>
                )}
              </div>
            )}
          </section>

          {/* Card 3: Review & Edit Profile */}
          <section
            aria-labelledby="editor-step-heading"
            className="hairline-border shadow-card rounded-2xl bg-white p-5 sm:p-6"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p id="editor-step-heading" className="text-eyebrow text-muted">
                STEP 3 · REVIEW AI-GENERATED PROFILE
              </p>
              <span className="rounded-full bg-lavender px-2.5 py-0.5 text-xs font-semibold text-spark">
                AI Structured · Editable
              </span>
            </div>

            {formError && (
              <div
                role="alert"
                className="mt-4 rounded-xl border border-red-200 bg-destructive-bg px-3.5 py-2.5 text-xs font-medium text-destructive"
              >
                {formError}
              </div>
            )}

            <div className="mt-4 space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="profile-fullname"
                    className="mb-1.5 block text-xs font-semibold text-ink"
                  >
                    Full Name
                  </label>
                  <input
                    id="profile-fullname"
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Ananya Rao"
                    className="w-full rounded-xl border border-black/[0.12] bg-white px-3.5 py-2.5 text-sm text-ink focus:border-spark focus:outline-none"
                  />
                </div>

                <div>
                  <div className="mb-1.5 flex items-center justify-between">
                    <label
                      htmlFor="profile-grade"
                      className="block text-xs font-semibold text-ink"
                    >
                      Grade
                    </label>
                    {extractionRan && !grade && (
                      <span className="text-[11px] font-medium text-muted">
                        Not found in resume — add manually
                      </span>
                    )}
                  </div>
                  <select
                    id="profile-grade"
                    value={grade}
                    onChange={(e) => setGrade(e.target.value)}
                    className="w-full rounded-xl border border-black/[0.12] bg-white px-3.5 py-2.5 text-sm text-ink focus:border-spark focus:outline-none"
                  >
                    <option value="">Not specified</option>
                    {[6, 7, 8, 9, 10, 11, 12].map((g) => (
                      <option key={g} value={String(g)}>
                        Grade {g}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label
                  htmlFor="profile-subject"
                  className="mb-1.5 block text-xs font-semibold text-ink"
                >
                  Primary Subject / Field
                </label>
                <input
                  id="profile-subject"
                  type="text"
                  value={primarySubject}
                  onChange={(e) => setPrimarySubject(e.target.value)}
                  placeholder="Computational Neuroscience & Robotics"
                  className="w-full rounded-xl border border-black/[0.12] bg-white px-3.5 py-2.5 text-sm text-ink focus:border-spark focus:outline-none"
                />
              </div>

              <div>
                <div className="mb-1.5 flex items-center justify-between gap-2">
                  <label
                    htmlFor="profile-rq"
                    className="block text-xs font-semibold text-ink"
                  >
                    Research Question
                  </label>
                  {extractionRan && !researchQuestion.trim() && (
                    <span className="text-[11px] font-medium text-muted">
                      Not found in resume — add manually
                    </span>
                  )}
                </div>
                <input
                  id="profile-rq"
                  type="text"
                  maxLength={280}
                  value={researchQuestion}
                  onChange={(e) => setResearchQuestion(e.target.value)}
                  placeholder="Can non-invasive EEG signals control a 4-DOF prosthetic arm?"
                  className="w-full rounded-xl border border-black/[0.12] bg-white px-3.5 py-2.5 text-sm text-ink focus:border-spark focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="profile-headline"
                  className="mb-1.5 block text-xs font-semibold text-ink"
                >
                  Bio Headline
                </label>
                <textarea
                  id="profile-headline"
                  rows={3}
                  maxLength={280}
                  value={headline}
                  onChange={(e) => setHeadline(e.target.value)}
                  placeholder="1–2 sentence summary of your research focus and technical approach."
                  className="w-full rounded-xl border border-black/[0.12] bg-white px-3.5 py-2.5 text-sm text-ink focus:border-spark focus:outline-none"
                />
              </div>

              {/* Per-Field Privacy Controls */}
              <div className="space-y-4 rounded-2xl border border-spark/10 bg-lavender/70 p-4">
                <p className="text-eyebrow text-deep">PRIVACY CONTROLS PER FIELD</p>

                <div>
                  <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
                    <label
                      htmlFor="profile-school"
                      className="text-xs font-semibold text-ink"
                    >
                      School Name
                    </label>
                    <div className="flex items-center gap-2">
                      {extractionRan && !school.trim() && (
                        <span className="text-[11px] font-medium text-muted">
                          Not found in resume — add manually
                        </span>
                      )}
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-spark">
                        {showSchool ? (
                          <>
                            <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>Visible</span>
                          </>
                        ) : (
                          <>
                            <EyeOff className="h-3.5 w-3.5 text-muted" aria-hidden="true" />
                            <span className="text-muted">Hidden</span>
                          </>
                        )}
                      </span>
                      <ToggleSwitch
                        checked={showSchool}
                        onChange={setShowSchool}
                        ariaLabel="Toggle school visibility"
                      />
                    </div>
                  </div>
                  <input
                    id="profile-school"
                    type="text"
                    maxLength={160}
                    value={school}
                    onChange={(e) => setSchool(e.target.value)}
                    placeholder="National Public School, Bengaluru"
                    className="w-full rounded-xl border border-black/[0.10] bg-white px-3.5 py-2 text-sm text-ink focus:border-spark focus:outline-none"
                  />
                </div>

                <div>
                  <div className="mb-1.5 flex items-center justify-between gap-2">
                    <label
                      htmlFor="profile-email-display"
                      className="text-xs font-semibold text-ink"
                    >
                      Email Address
                    </label>
                    <div className="flex items-center gap-2">
                      <span className="inline-flex items-center gap-1 text-xs font-semibold">
                        {showEmail ? (
                          <span className="inline-flex items-center gap-1 text-spark">
                            <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>Visible</span>
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-muted">
                            <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>Hidden</span>
                          </span>
                        )}
                      </span>
                      <ToggleSwitch
                        checked={showEmail}
                        onChange={setShowEmail}
                        ariaLabel="Toggle email visibility"
                      />
                    </div>
                  </div>
                  <input
                    id="profile-email-display"
                    type="email"
                    readOnly
                    value={initialProfile.email}
                    className="w-full rounded-xl border border-black/[0.08] bg-white/75 px-3.5 py-2 text-sm text-muted"
                  />
                </div>
              </div>

              {/* Skills Chip Editor */}
              <div>
                <label
                  htmlFor="add-skill-input"
                  className="mb-1.5 block text-xs font-semibold text-ink"
                >
                  Skills
                </label>
                {skills.length > 0 && (
                  <div className="mb-2.5 flex flex-wrap gap-1.5">
                    {skills.map((sk) => (
                      <span
                        key={sk}
                        className="inline-flex items-center gap-1 rounded-full bg-lavender px-3 py-1 text-xs font-medium text-deep"
                      >
                        <span>{sk}</span>
                        <button
                          type="button"
                          aria-label={`Remove skill ${sk}`}
                          onClick={() =>
                            setSkills((prev) => prev.filter((item) => item !== sk))
                          }
                          className="rounded-full p-0.5 text-deep/70 hover:text-destructive"
                        >
                          <X className="h-3 w-3" aria-hidden="true" />
                        </button>
                      </span>
                    ))}
                  </div>
                )}

                <div className="flex gap-2">
                  <input
                    id="add-skill-input"
                    type="text"
                    value={newSkill}
                    onChange={(e) => setNewSkill(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        addSkillTag();
                      }
                    }}
                    placeholder="+ Add skill (e.g. MATLAB)"
                    className="h-9 flex-1 rounded-xl border border-black/[0.12] bg-white px-3 text-xs text-ink focus:border-spark focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={addSkillTag}
                    className="rounded-xl px-3 text-xs font-semibold text-spark hover:bg-lavender"
                  >
                    Add
                  </button>
                </div>
              </div>

              {/* Links */}
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="link-github"
                    className="mb-1 block text-xs font-semibold text-ink"
                  >
                    GitHub URL
                  </label>
                  <input
                    id="link-github"
                    type="url"
                    value={githubUrl}
                    onChange={(e) => setGithubUrl(e.target.value)}
                    placeholder="https://github.com/username"
                    className="w-full rounded-xl border border-black/[0.12] bg-white px-3 py-2 text-xs text-ink focus:border-spark focus:outline-none"
                  />
                </div>
                <div>
                  <label
                    htmlFor="link-portfolio"
                    className="mb-1 block text-xs font-semibold text-ink"
                  >
                    Portfolio / Paper URL
                  </label>
                  <input
                    id="link-portfolio"
                    type="url"
                    value={portfolioUrl}
                    onChange={(e) => setPortfolioUrl(e.target.value)}
                    placeholder="https://example.org"
                    className="w-full rounded-xl border border-black/[0.12] bg-white px-3 py-2 text-xs text-ink focus:border-spark focus:outline-none"
                  />
                </div>
              </div>

              {/* Research & Projects List */}
              <div>
                <div className="mb-2 flex items-center justify-between">
                  <span className="text-xs font-semibold text-ink">
                    Research &amp; Projects ({projects.length})
                  </span>
                  <button
                    type="button"
                    onClick={addEmptyProject}
                    className="text-xs font-semibold text-spark hover:underline"
                  >
                    + Add project
                  </button>
                </div>

                {projects.length === 0 ? (
                  <p className="rounded-xl border border-dashed border-black/[0.12] p-3 text-xs text-muted">
                    No projects added yet. Run AI extraction above or click &quot;+ Add project&quot;.
                  </p>
                ) : (
                  <div className="space-y-2.5">
                    {projects.map((proj, idx) => {
                      const isExpanded = expandedProjectIdx === idx;
                      return (
                        <div
                          key={idx}
                          className="rounded-xl border border-black/[0.08] bg-chalk/40 p-3"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <div className="min-w-0">
                              <p className="truncate text-xs font-semibold text-ink sm:text-sm">
                                {proj.title || `Untitled Project ${idx + 1}`}
                              </p>
                              {proj.metricsHighlight && (
                                <p className="truncate text-xs text-muted">
                                  {proj.metricsHighlight}
                                </p>
                              )}
                            </div>
                            <div className="flex shrink-0 items-center gap-2">
                              <button
                                type="button"
                                onClick={() =>
                                  setExpandedProjectIdx(isExpanded ? null : idx)
                                }
                                className="text-xs font-semibold text-spark hover:underline"
                              >
                                {isExpanded ? "Done" : "Edit"}
                              </button>
                              <button
                                type="button"
                                aria-label="Remove project"
                                onClick={() => {
                                  setProjects((prev) =>
                                    prev.filter((_, i) => i !== idx)
                                  );
                                  if (expandedProjectIdx === idx) {
                                    setExpandedProjectIdx(null);
                                  }
                                }}
                                className="text-xs font-medium text-muted hover:text-destructive"
                              >
                                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                              </button>
                            </div>
                          </div>

                          {isExpanded && (
                            <div className="mt-3 space-y-2.5 border-t border-black/[0.06] pt-3">
                              <div className="grid gap-2.5 sm:grid-cols-3">
                                <input
                                  type="text"
                                  value={proj.title}
                                  onChange={(e) => {
                                    const val = e.target.value;
                                    setProjects((prev) =>
                                      prev.map((item, i) =>
                                        i === idx ? { ...item, title: val } : item
                                      )
                                    );
                                  }}
                                  placeholder="Project title"
                                  className="sm:col-span-2 rounded-lg border border-black/[0.12] bg-white px-3 py-1.5 text-xs text-ink"
                                />
                                <input
                                  type="text"
                                  value={proj.roleBadge}
                                  onChange={(e) => {
                                    const val = e.target.value;
                                    setProjects((prev) =>
                                      prev.map((item, i) =>
                                        i === idx
                                          ? { ...item, roleBadge: val }
                                          : item
                                      )
                                    );
                                  }}
                                  placeholder="Badge (e.g. Lead Author)"
                                  className="rounded-lg border border-black/[0.12] bg-white px-3 py-1.5 text-xs text-ink"
                                />
                              </div>

                              <textarea
                                rows={3}
                                value={proj.description}
                                onChange={(e) => {
                                  const val = e.target.value;
                                  setProjects((prev) =>
                                    prev.map((item, i) =>
                                      i === idx
                                        ? { ...item, description: val }
                                        : item
                                    )
                                  );
                                }}
                                placeholder="Technical abstract or project summary"
                                className="w-full rounded-lg border border-black/[0.12] bg-white px-3 py-1.5 text-xs text-ink"
                              />

                              <input
                                type="text"
                                value={proj.metricsHighlight}
                                onChange={(e) => {
                                  const val = e.target.value;
                                  setProjects((prev) =>
                                    prev.map((item, i) =>
                                      i === idx
                                        ? { ...item, metricsHighlight: val }
                                        : item
                                    )
                                  );
                                }}
                                placeholder="Verified quantitative metric (optional)"
                                className="w-full rounded-lg border border-black/[0.12] bg-white px-3 py-1.5 text-xs text-ink"
                              />

                              <div className="grid gap-2 sm:grid-cols-2">
                                <input
                                  type="url"
                                  value={proj.repoUrl}
                                  onChange={(e) => {
                                    const val = e.target.value;
                                    setProjects((prev) =>
                                      prev.map((item, i) =>
                                        i === idx
                                          ? { ...item, repoUrl: val }
                                          : item
                                      )
                                    );
                                  }}
                                  placeholder="GitHub Repo URL"
                                  className="rounded-lg border border-black/[0.12] bg-white px-3 py-1.5 text-xs text-ink"
                                />
                                <input
                                  type="url"
                                  value={proj.paperUrl}
                                  onChange={(e) => {
                                    const val = e.target.value;
                                    setProjects((prev) =>
                                      prev.map((item, i) =>
                                        i === idx
                                          ? { ...item, paperUrl: val }
                                          : item
                                      )
                                    );
                                  }}
                                  placeholder="Paper / Preprint URL"
                                  className="rounded-lg border border-black/[0.12] bg-white px-3 py-1.5 text-xs text-ink"
                                />
                              </div>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Desktop Action Row */}
              <div className="hidden items-center justify-between border-t border-black/[0.06] pt-4 lg:flex">
                <ButtonSecondaryPill
                  type="button"
                  loading={isSaving}
                  disabled={isSaving}
                  onClick={() => void handleSaveProfile(false)}
                >
                  Save Draft
                </ButtonSecondaryPill>
                <ButtonPrimaryPill
                  type="button"
                  loading={isSaving}
                  disabled={isSaving}
                  onClick={() => void handleSaveProfile(true)}
                >
                  Publish Changes
                </ButtonPrimaryPill>
              </div>
            </div>
          </section>
        </div>

        {/* Right 40% Sticky Preview Column */}
        <aside
          id="live-preview"
          className="min-w-0 space-y-5 lg:sticky lg:top-24 lg:col-span-5 lg:self-start"
        >
          <div>
            <div className="mb-2.5 flex items-baseline justify-between gap-2">
              <p className="text-eyebrow text-muted">
                LIVE DIRECTORY CARD PREVIEW
              </p>
              <span className="text-[11px] text-muted">
                Updates in real time as you edit
              </span>
            </div>
            <StudentDirectoryCard student={previewDto} />
          </div>

          <div className="hairline-border shadow-card rounded-2xl bg-white p-5">
            <p className="text-eyebrow text-muted">PUBLIC VISIBILITY SUMMARY</p>
            <ul className="mt-3 space-y-2.5 text-xs">
              <li className="flex items-center gap-2 text-ink">
                {publicConsent ? (
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-spark" aria-hidden="true" />
                ) : (
                  <Lock className="h-4 w-4 shrink-0 text-muted" aria-hidden="true" />
                )}
                <span>
                  {publicConsent
                    ? "Public directory listing active"
                    : "Private draft — hidden from public directory"}
                </span>
              </li>
              <li className="flex items-center gap-2 text-ink">
                <CheckCircle2 className="h-4 w-4 shrink-0 text-spark" aria-hidden="true" />
                <span className="truncate">
                  Clean URL: <code>/students/{initialProfile.slug}</code>
                </span>
              </li>
              <li className="flex items-center gap-2 text-ink">
                {showSchool ? (
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-spark" aria-hidden="true" />
                ) : (
                  <EyeOff className="h-4 w-4 shrink-0 text-muted" aria-hidden="true" />
                )}
                <span>
                  {showSchool
                    ? "School name visible"
                    : "School name hidden from visitors & AI crawlers"}
                </span>
              </li>
              <li className="flex items-center gap-2 text-ink">
                {showEmail ? (
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-spark" aria-hidden="true" />
                ) : (
                  <EyeOff className="h-4 w-4 shrink-0 text-muted" aria-hidden="true" />
                )}
                <span>
                  {showEmail
                    ? "Email visible publicly"
                    : "Email hidden from visitors & AI crawlers"}
                </span>
              </li>
            </ul>
          </div>

          <OrbitalGradientBox className="rounded-2xl p-5">
            <p className="text-xs font-medium text-white/95">
              Your profile is indexed for AI search (JSON-LD &amp; llms.txt)
            </p>
            <div className="mt-3">
              {publicConsent ? (
                <Link
                  href={`/students/${initialProfile.slug}`}
                  className="inline-flex items-center gap-1.5 rounded-full border border-white/25 bg-white/15 px-3.5 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-white/25"
                >
                  <span>Preview Full Page</span>
                  <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              ) : (
                <span className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/10 px-3.5 py-1.5 text-xs font-medium text-white/80">
                  Enable consent or Publish to view live page
                </span>
              )}
            </div>
          </OrbitalGradientBox>
        </aside>
      </div>

      {/* Fixed Bottom Action Bar (Mobile < lg) */}
      <div className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-2 gap-3 border-t border-black/[0.08] bg-white/95 p-3 backdrop-blur-sm lg:hidden">
        <ButtonSecondaryPill
          type="button"
          size="sm"
          loading={isSaving}
          disabled={isSaving}
          onClick={() => void handleSaveProfile(false)}
        >
          Save Draft
        </ButtonSecondaryPill>
        <ButtonPrimaryPill
          type="button"
          size="sm"
          loading={isSaving}
          disabled={isSaving}
          onClick={() => void handleSaveProfile(true)}
        >
          Publish Changes
        </ButtonPrimaryPill>
      </div>
    </div>
  );
}
