import { ImageResponse } from "next/og";
import { SITE_CONFIG } from "@/config/site";

export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function OpenGraphImage({
  params,
}: {
  params: Promise<{ lang: string }>;
}) {
  const { lang } = await params;
  const isEn = lang === "en";

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          padding: "72px",
          background: "linear-gradient(135deg, #0f172a 0%, #0f766e 100%)",
          color: "#ffffff",
          fontFamily: "sans-serif",
        }}
      >
        <div
          style={{
            fontSize: 28,
            fontWeight: 700,
            color: "#99f6e4",
            marginBottom: 20,
          }}
        >
          {SITE_CONFIG.brandName}
        </div>
        <div style={{ fontSize: 58, fontWeight: 800, lineHeight: 1.15 }}>
          {isEn
            ? "Free Online PDF Sign & Approve"
            : "Sign & Approve PDF Online — Free & Private"}
        </div>
        <div style={{ fontSize: 26, color: "#e2e8f0", marginTop: 24 }}>
          {isEn
            ? "100% client-side self-sign • Email requests with audit trail"
            : "Client-side PDF signing • Thai & English • Email approval workflow"}
        </div>
      </div>
    ),
    { ...size }
  );
}
