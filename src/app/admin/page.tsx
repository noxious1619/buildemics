import type { Metadata } from "next";
import { requirePageAdmin } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { AuthenticatedNavbar } from "@/components/layout/AuthenticatedNavbar";
import { Footer } from "@/components/layout/Footer";
import {
  AdminDashboardClient,
  type AdminStudentRow,
} from "@/components/admin/AdminDashboardClient";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Admin Verification Panel",
};

export default async function AdminPage() {
  const session = await requirePageAdmin();

  const rows = await prisma.studentProfile.findMany({
    orderBy: [
      { isBuildemicsResearcher: "desc" },
      { updatedAt: "desc" },
      { fullName: "asc" },
    ],
    select: {
      id: true,
      slug: true,
      fullName: true,
      initials: true,
      grade: true,
      school: true,
      showSchool: true,
      primarySubject: true,
      headline: true,
      publicConsent: true,
      isBuildemicsResearcher: true,
      cohortNote: true,
      updatedAt: true,
    },
  });

  const initialStudents: AdminStudentRow[] = rows.map((r) => ({
    ...r,
    updatedAt: r.updatedAt.toISOString(),
  }));

  return (
    <div className="flex min-h-screen flex-col bg-chalk">
      <AuthenticatedNavbar
        variant="admin"
        activeRoute="admin"
        user={{
          name: session.name,
          initials: session.initials,
          role: session.role,
        }}
      />

      <main className="flex-1">
        <AdminDashboardClient initialStudents={initialStudents} />
      </main>

      <Footer />
    </div>
  );
}
