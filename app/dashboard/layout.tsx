import type { Metadata } from "next";
import { Suspense, type ReactNode } from "react";
import Sidebar from "@/components/dashboard/Sidebar";

export const metadata: Metadata = {
  title: "Namaste Clinic · Dashboard",
  description: "Manage doctors, availability, patients and appointments.",
};

export default function DashboardLayout({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-screen flex-1 flex-col bg-slate-50 md:flex-row">
      <Sidebar />
      <main className="min-w-0 flex-1 px-5 py-6 sm:px-8 sm:py-8">
        {/* Pages read today's date and live data in the browser, so they render under Suspense */}
        <Suspense fallback={<p className="text-sm text-slate-400">Loading…</p>}>{children}</Suspense>
      </main>
    </div>
  );
}
