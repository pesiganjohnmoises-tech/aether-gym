import type { Metadata } from "next";
import { connection } from "next/server";
import { redirect } from "next/navigation";
import AdminShell from "@/components/admin/AdminShell";
import ContentEditor, { type ContentSection } from "@/components/admin/ContentEditor";
import { isAdminAuthenticated } from "@/lib/admin";
import { getContent } from "@/lib/content-store";
import { getEmailStatus } from "@/lib/email";

export const metadata: Metadata = {
  title: "Site Content Admin",
  robots: { index: false, follow: false },
};

// Reads cookies() and searchParams — must render at request time, not prerender.
export const instant = false;

const SECTIONS: ContentSection[] = ["gym", "rates", "coaching", "coaches", "shakes", "testimonials"];

export default async function AdminContentPage({
  searchParams,
}: {
  searchParams: Promise<{ section?: string }>;
}) {
  // Wait for the request before checking the session — never prerender an auth redirect.
  await connection();
  if (!(await isAdminAuthenticated())) redirect("/admin/login");

  const { section } = await searchParams;
  const active = SECTIONS.includes(section as ContentSection) ? (section as ContentSection) : "gym";
  const content = await getContent();
  const emailStatus = getEmailStatus(content.gym);

  return (
    <AdminShell title={<>Site <span className="text-gold">Content</span></>} active="content">
      <ContentEditor content={content} section={active} emailStatus={emailStatus} />
    </AdminShell>
  );
}
