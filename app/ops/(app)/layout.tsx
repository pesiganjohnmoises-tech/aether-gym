import { Suspense, type ReactNode } from "react";
import { connection } from "next/server";
import OpsShell from "@/components/ops/OpsShell";
import { OpsFullSkeleton } from "@/components/ops/OpsLoading";
import { requireUser } from "@/lib/ops/auth";

async function AuthenticatedShell({ children }: { children: ReactNode }) {
  await connection();
  const user = await requireUser();
  return <OpsShell user={user}>{children}</OpsShell>;
}

export default function OpsAppLayout({ children }: { children: ReactNode }) {
  return (
    <Suspense fallback={<OpsFullSkeleton />}>
      <AuthenticatedShell>{children}</AuthenticatedShell>
    </Suspense>
  );
}
