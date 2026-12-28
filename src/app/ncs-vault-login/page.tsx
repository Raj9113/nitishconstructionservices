import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getAuthenticatedAdmin } from "@/lib/ncs/auth";
import VaultLoginForm from "@/components/ncs/VaultLoginForm";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "NCS Vault Access",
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

export default async function NcsVaultLoginPage() {
  const admin = await getAuthenticatedAdmin();
  if (admin) {
    redirect("/dashboard");
  }

  return <VaultLoginForm />;
}
