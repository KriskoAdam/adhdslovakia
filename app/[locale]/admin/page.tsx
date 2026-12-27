import type { Metadata } from "next";
import AdminClient from "./AdminClient";

export const metadata: Metadata = {
  title: "Admin",
  robots: { index: false, follow: false },
  manifest: "/admin-manifest.json",
  appleWebApp: { capable: true, title: "ADHD admin", statusBarStyle: "default" },
  icons: { apple: "/admin-icon.png" },
};

export default function AdminPage() {
  return <AdminClient />;
}
