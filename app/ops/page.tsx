import { connection } from "next/server";
import { redirect } from "next/navigation";
import Link from "next/link";
import OpsShell from "@/components/ops/OpsShell";
import { requireUser } from "@/lib/ops/auth";
import { first, type OpsPageProps } from "@/lib/ops/ui";

export const instant = false;

export default async function OpsHomePage({ searchParams }: OpsPageProps) {
  await connection();
  const user = await requireUser();
  const sp = await searchParams;
  const error = first(sp.error);

  if (error) {
    return (
      <OpsShell user={user} active="" error={error}>
        <div className="ops-card">
          <h1 className="ops-h1">Gym Ops</h1>
          <p className="ops-sub">Pick a section from the menu above.</p>
          <div className="mt-4 flex flex-wrap gap-2">
            <Link href="/ops/desk" className="ops-btn ops-btn-primary">
              Open desk
            </Link>
          </div>
        </div>
      </OpsShell>
    );
  }

  if (user.role === "owner") redirect("/ops/dashboard");
  if (user.role === "coach") redirect("/ops/coach");
  redirect("/ops/desk");
}
