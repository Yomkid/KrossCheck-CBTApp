import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { DashboardNav } from "@/components/layout/nav";
import { DashboardSidebar } from "@/components/layout/sidebar";

const inter = Inter({ subsets: ["latin"] });

export const metadata: Metadata = {
  title: "KrossCheck | Dashboard",
  description: "Elegant Computer-Based Testing Platform",
};

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className="h-full">
      <body className={cn(inter.className, "h-full bg-slate-50")}>
        <div className="flex h-full">
          <DashboardSidebar />
          <div className="flex-1 flex flex-col overflow-hidden">
            <DashboardNav />
            <main className="flex-1 overflow-y-auto p-6 bg-slate-50">
              <div className="max-w-7xl mx-auto">{children}</div>
            </main>
          </div>
        </div>
      </body>
    </html>
  );
}

function cn(...classes: string[]) {
  return classes.filter(Boolean).join(" ");
}