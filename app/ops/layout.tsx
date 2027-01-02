import type { Metadata } from "next";
import SwRegister from "@/components/ops/SwRegister";
import "./ops.css";
import "./desk.css";
import "./treasury.css";

export const metadata: Metadata = {
  title: "Gym Ops",
  description: "Aether Gym staff operations",
  robots: { index: false, follow: false },
  manifest: "/ops/manifest.webmanifest",
  appleWebApp: { capable: true, title: "Gym Ops", statusBarStyle: "black-translucent" },
};

export default function OpsLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      {children}
      <SwRegister />
    </>
  );
}
