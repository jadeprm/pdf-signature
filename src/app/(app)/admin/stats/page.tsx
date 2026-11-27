import type { Metadata } from "next";
import { AdminStatsClient } from "./AdminStatsClient";

export const metadata: Metadata = {
  title: "Admin DB Stats",
  robots: { index: false, follow: false },
};

export default function AdminStatsPage() {
  return <AdminStatsClient />;
}
