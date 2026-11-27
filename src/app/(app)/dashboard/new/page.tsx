import type { Metadata } from "next";
import { NewRequestClient } from "./NewRequestClient";

export const metadata: Metadata = {
  title: "New Signature Request",
  robots: { index: false, follow: false },
};

export default function NewRequestPage() {
  return <NewRequestClient />;
}
