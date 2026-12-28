import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getAuthenticatedAdmin } from "@/lib/ncs/auth";
import NcsDashboardApp from "@/components/ncs/NcsDashboardApp";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "NCS Account Dashboard",
  robots: {
    index: false,
    follow: false,
    nocache: true,
    googleBot: {
      index: false,
      follow: false,
      noimageindex: true,
    },
  },
};

export default async function DashboardPage() {
  const admin = await getAuthenticatedAdmin();
  if (!admin) {
    notFound();
  }

  return <NcsDashboardApp adminEmail={admin.email} />;
}
