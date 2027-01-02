import type { Metadata } from "next";
import { connection } from "next/server";
import { redirect } from "next/navigation";
import AdminShell from "@/components/admin/AdminShell";
import { isAdminAuthenticated } from "@/lib/admin";
import { getLeads } from "@/lib/leads";

export const metadata: Metadata = {
  title: "Inquiries Admin",
  robots: { index: false, follow: false },
};

// Reads cookies() — must render at request time, not prerender.
export const instant = false;

export default async function AdminLeadsPage() {
  // Wait for the request before checking the session — never prerender an auth redirect.
  await connection();
  if (!(await isAdminAuthenticated())) redirect("/admin/login");

  let leads: Awaited<ReturnType<typeof getLeads>> = [];
  let dbError: string | null = null;
  try {
    leads = await getLeads();
  } catch (err) {
    dbError = err instanceof Error ? err.message : "Database error";
  }

  return (
    <AdminShell title={<>Join <span className="text-gold">Inquiries</span></>} active="leads">
      {dbError ? (
        <p className="card mt-8 p-6 text-sm text-red-300">Database error: {dbError}</p>
      ) : leads.length === 0 ? (
        <p className="card mt-8 p-6 text-sm text-paper/60">No inquiries yet.</p>
      ) : (
        <div className="card mt-8 overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-line font-mono text-xs uppercase tracking-wider text-gold">
              <tr>
                <th className="px-4 py-3">Date</th>
                <th className="px-4 py-3">Name</th>
                <th className="px-4 py-3">Contact</th>
                <th className="px-4 py-3">Interest</th>
                <th className="px-4 py-3">Message</th>
              </tr>
            </thead>
            <tbody className="text-paper/80">
              {leads.map((lead) => (
                <tr key={lead.id} className="border-b border-line/60">
                  <td className="whitespace-nowrap px-4 py-3 font-mono text-xs text-paper/50">
                    {new Date(lead.created_at).toISOString().slice(0, 16).replace("T", " ")}
                  </td>
                  <td className="px-4 py-3 font-medium text-paper">{lead.name}</td>
                  <td className="px-4 py-3">
                    <div>{lead.phone}</div>
                    {lead.email && <div className="text-xs text-paper/50">{lead.email}</div>}
                  </td>
                  <td className="px-4 py-3">
                    <span className="rounded-full border border-gold/30 px-2 py-0.5 font-mono text-xs text-gold">
                      {lead.interest}
                    </span>
                  </td>
                  <td className="max-w-xs px-4 py-3 text-xs text-paper/60">{lead.message ?? "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </AdminShell>
  );
}
