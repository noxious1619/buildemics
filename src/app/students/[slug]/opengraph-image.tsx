import { ImageResponse } from "next/og";
import { getPublicProfileBySlug } from "@/lib/search";
import { getSiteUrl } from "@/lib/site";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const alt = "Buildemics Student Researcher Profile";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function OpenGraphImage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const student = await getPublicProfileBySlug(slug);

  if (!student) {
    return new Response("Not Found", { status: 404 });
  }

  const siteHost = getSiteUrl().replace(/^https?:\/\//, "");
  const researchFocus =
    student.researchQuestion || student.headline || student.primarySubject;
  const topSkills = student.skills.slice(0, 3);
  const metaLine = [
    student.grade !== null ? `Grade ${student.grade}` : null,
    student.primarySubject,
  ]
    .filter(Boolean)
    .join(" · ");

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "56px 64px",
          background:
            "linear-gradient(128deg, #BA8CEE 0%, #7B42DF 34%, #5C1FD0 68%, #2F1AA3 100%)",
          color: "#FFFFFF",
          fontFamily: "sans-serif",
        }}
      >
        {/* Top Brand + Badge Row */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            width: "100%",
          }}
        >
          <div style={{ display: "flex", alignItems: "center" }}>
            <div
              style={{
                width: "40px",
                height: "40px",
                borderRadius: "10px",
                backgroundColor: "rgba(255, 255, 255, 0.2)",
                border: "1px solid rgba(255, 255, 255, 0.35)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontSize: "20px",
                fontWeight: 700,
                marginRight: "14px",
              }}
            >
              B
            </div>
            <div style={{ display: "flex", fontSize: "24px", fontWeight: 700 }}>
              buildemics
            </div>
          </div>

          {student.isBuildemicsResearcher ? (
            <div
              style={{
                display: "flex",
                alignItems: "center",
                borderRadius: "9999px",
                border: "1px solid rgba(255, 255, 255, 0.35)",
                backgroundColor: "rgba(47, 26, 163, 0.42)",
                padding: "10px 20px",
                fontSize: "18px",
                fontWeight: 600,
              }}
            >
              ✓ Buildemics Researcher
            </div>
          ) : (
            <div
              style={{
                display: "flex",
                alignItems: "center",
                borderRadius: "9999px",
                border: "1px solid rgba(255, 255, 255, 0.25)",
                backgroundColor: "rgba(47, 26, 163, 0.3)",
                padding: "10px 20px",
                fontSize: "18px",
                fontWeight: 600,
              }}
            >
              Student Research Profile
            </div>
          )}
        </div>

        {/* Center Identity + Research Focus */}
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            backgroundColor: "rgba(47, 26, 163, 0.32)",
            border: "1px solid rgba(255, 255, 255, 0.22)",
            borderRadius: "28px",
            padding: "36px 40px",
          }}
        >
          <div style={{ display: "flex", alignItems: "center" }}>
            <div
              style={{
                width: "80px",
                height: "80px",
                borderRadius: "9999px",
                backgroundColor: "#FFFFFF",
                color: "#2F1AA3",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontSize: "30px",
                fontWeight: 700,
                marginRight: "24px",
              }}
            >
              {student.initials}
            </div>
            <div style={{ display: "flex", flexDirection: "column" }}>
              <div style={{ display: "flex", fontSize: "42px", fontWeight: 700 }}>
                {student.fullName}
              </div>
              <div
                style={{
                  display: "flex",
                  fontSize: "20px",
                  color: "rgba(255, 255, 255, 0.85)",
                  marginTop: "6px",
                }}
              >
                {metaLine}
              </div>
            </div>
          </div>

          <div
            style={{
              display: "flex",
              fontSize: "26px",
              lineHeight: 1.35,
              fontWeight: 600,
              marginTop: "28px",
              color: "#FFFFFF",
            }}
          >
            {researchFocus.length > 155
              ? `${researchFocus.slice(0, 152)}...`
              : researchFocus}
          </div>
        </div>

        {/* Bottom Skills + Canonical URL */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            width: "100%",
          }}
        >
          <div style={{ display: "flex", alignItems: "center" }}>
            {topSkills.map((skill) => (
              <div
                key={skill}
                style={{
                  display: "flex",
                  borderRadius: "9999px",
                  border: "1px solid rgba(255, 255, 255, 0.3)",
                  backgroundColor: "rgba(255, 255, 255, 0.14)",
                  padding: "8px 18px",
                  fontSize: "18px",
                  fontWeight: 600,
                  marginRight: "12px",
                }}
              >
                {skill}
              </div>
            ))}
          </div>

          <div
            style={{
              display: "flex",
              fontSize: "18px",
              color: "rgba(255, 255, 255, 0.85)",
            }}
          >
            {`${siteHost}/students/${student.slug}`}
          </div>
        </div>
      </div>
    ),
    {
      ...size,
    }
  );
}
