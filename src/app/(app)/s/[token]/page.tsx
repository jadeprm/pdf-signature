import type { Metadata } from "next";
import { SignTokenClient } from "./SignTokenClient";

export const metadata: Metadata = {
  title: "Sign Document",
  robots: { index: false, follow: false },
};

export default async function SignTokenPage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  return <SignTokenClient token={token} />;
}
