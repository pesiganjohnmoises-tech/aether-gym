import type { Metadata } from "next";
import { getLeads } from "@/lib/leads";
import { adminLogin, adminLogout, isAdminAuthenticated } from "@/lib/admin";

export const metadata: Metadata = {
  title: "Leads Admin",
  robots: { index: false, follow: false },
};

// Reads cookies() — must render at request time, not prerender
export const instant = false;

export default async function AdminLeadsPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const { error } = await searchParams;
  const authed = await isAdminAuthenticated();

  if (!authed) {
    return (
      <section className="mx-auto max-w-sm px-4 py-24 sm:px-6">
        <p className="kicker">Staff Only</p>
        <h1 className="mt-3 font-display text-4xl uppercase">Leads Admin</h1>
        <form action={adminLogin} className="card mt-8 space-y-4 p-6">
          {error === "1" && (
            <p className="text-sm text-red-300">Wrong password.</p>
          )}
          {error === "notset" && (
            <p className="text-sm text-amber-300">
              ADMIN_PASSWORD is not set on this deployment yet.
            </p>
          )}
          <input
            type="password"
            name="password"
            required
            placeholder="Admin password"
            className="field"
          />
          <button type="submit" className="btn-gold w-full">Log In</button>
        </form>
      </section>
    );
  }

  let leads: Awaited<ReturnType<typeof getLeads>> = [];
  let dbError: string | null = null;
  try {
    leads = await getLeads();
  } catch (err) {
    dbError = err instanceof Error ? err.message : "Database error";
  }

  return (
    <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
      <div className="flex items-center justify-between gap-4">
        <div>
          <p className="kicker">Staff Only</p>
          <h1 className="mt-2 font-display text-4xl uppercase">
            Join <span className="text-gold">Inquiries</span>
          </h1>
        </div>
        <form action={adminLogout}>
          <button type="submit" className="btn-ghost py-2! px-4!">Log Out</button>
        </form>
      </div>

      {dbError ? (
        <p className="card mt-8 p-6 text-sm text-red-300">
          Database error: {dbError}
        </p>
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
    </section>
  );
}
