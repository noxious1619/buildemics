import { NextResponse } from "next/server";
import { z } from "zod";

export function apiError(
  status: number,
  code: string,
  message: string,
  details?: Record<string, unknown>
) {
  return NextResponse.json(
    {
      error: {
        code,
        message,
        ...(details ? { details } : {}),
      },
    },
    { status }
  );
}

export const registerSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Full name must be at least 2 characters.")
    .max(120, "Full name must be 120 characters or fewer."),
  email: z
    .string()
    .trim()
    .toLowerCase()
    .email("Please enter a valid email address.")
    .max(255),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters.")
    .max(72, "Password must be 72 characters or fewer."),
});

export const loginSchema = z.object({
  email: z
    .string()
    .trim()
    .toLowerCase()
    .email("Please enter a valid email address.")
    .max(255),
  password: z
    .string()
    .min(1, "Password is required.")
    .max(72),
});

export const demoLoginSchema = z.object({
  persona: z.enum(["student", "admin"]),
});

export const directoryQuerySchema = z.object({
  q: z.string().trim().max(200).optional().default(""),
  subject: z.string().trim().max(100).optional().default(""),
  grade: z.preprocess(
    (val) => {
      if (val === undefined || val === null || val === "") return undefined;
      const num = Number(val);
      return Number.isNaN(num) ? val : num;
    },
    z.number().int().min(6).max(12).optional()
  ),
  skill: z.string().trim().max(80).optional().default(""),
  researchersOnly: z.preprocess(
    (val) => val === true || val === "true" || val === "1",
    z.boolean().optional().default(false)
  ),
});

export const consentPatchSchema = z.object({
  publicConsent: z.boolean(),
});

const optionalUrlField = z
  .string()
  .trim()
  .max(500)
  .nullable()
  .optional()
  .or(z.literal(""));

export const profileLinksInputSchema = z
  .object({
    github: optionalUrlField,
    portfolio: optionalUrlField,
    scholar: optionalUrlField,
    orcid: optionalUrlField,
    resumeUrl: optionalUrlField,
  })
  .optional()
  .default({});

export const projectInputSchema = z.object({
  title: z
    .string()
    .trim()
    .min(1, "Project title is required.")
    .max(160, "Project title must be 160 characters or fewer."),
  roleBadge: z.string().trim().max(40).nullable().optional(),
  description: z
    .string()
    .trim()
    .min(1, "Project description is required.")
    .max(1200, "Project description must be 1200 characters or fewer."),
  metricsHighlight: z.string().trim().max(180).nullable().optional(),
  skills: z.array(z.string().trim().min(1).max(40)).max(10).optional().default([]),
  repoUrl: optionalUrlField,
  paperUrl: optionalUrlField,
  demoUrl: optionalUrlField,
  sortOrder: z.number().int().min(0).max(50).optional(),
});

export const profileUpdateSchema = z.object({
  fullName: z
    .string()
    .trim()
    .min(2, "Full name must be at least 2 characters.")
    .max(120, "Full name must be 120 characters or fewer."),
  grade: z.number().int().min(6).max(12).nullable().optional(),
  school: z.string().trim().max(160).nullable().optional(),
  primarySubject: z
    .string()
    .trim()
    .min(1, "Primary subject is required.")
    .max(100),
  headline: z.string().trim().max(280).optional().default(""),
  researchQuestion: z.string().trim().max(280).nullable().optional(),
  cohortNote: z.string().trim().max(180).nullable().optional(),
  skills: z.array(z.string().trim().min(1).max(40)).max(20).optional().default([]),
  links: profileLinksInputSchema,
  showSchool: z.boolean().optional(),
  showEmail: z.boolean().optional(),
  publicConsent: z.boolean().optional(),
  projects: z.array(projectInputSchema).max(10).optional().default([]),
});

export const uploadArtifactJsonSchema = z.object({
  kind: z.enum(["PROJECT_LINK", "PROJECT_TEXT"]),
  sourceUrl: optionalUrlField,
  rawText: z
    .string()
    .trim()
    .min(5, "Please provide at least 5 characters.")
    .max(4000, "Project description must be 4,000 characters or fewer."),
});

export const extractRequestSchema = z
  .object({
    artifactIds: z.array(z.string().min(1)).max(15).optional(),
  })
  .optional()
  .default({});

export const adminStudentsQuerySchema = z.object({
  q: z.string().trim().max(120).optional().default(""),
  filter: z.enum(["all", "verified", "unverified"]).optional().default("all"),
});

export const adminBadgePatchSchema = z.object({
  isBuildemicsResearcher: z.boolean(),
  cohortNote: z.string().trim().max(180).nullable().optional(),
});

export type RegisterInput = z.infer<typeof registerSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
export type DemoLoginInput = z.infer<typeof demoLoginSchema>;
export type DirectoryQueryInput = z.infer<typeof directoryQuerySchema>;
export type ProfileUpdateInput = z.infer<typeof profileUpdateSchema>;
