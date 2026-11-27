import type { Metadata } from "next";

export const metadata: Metadata = {
  robots: {
    index: false,
    follow: false,
  },
};

/**
 * Private application route group (/editor, /s/*, /dashboard/*, /admin/*, /login).
 * NEVER loads Google AdSense scripts or renders ads.
 */
export default function AppGroupLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
