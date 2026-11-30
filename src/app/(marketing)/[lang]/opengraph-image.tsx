import { readFile } from "node:fs/promises";
import path from "node:path";
import { ImageResponse } from "next/og";
import { SITE_CONFIG } from "@/config/site";

export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const fontFile = (pkg: string, file: string) =>
  readFile(path.join(process.cwd(), "node_modules/@fontsource", pkg, "files", file));

/**
 * Social card: the airmail envelope from the home page, at poster scale.
 * Fonts are read from the self-hosted @fontsource packages (satori needs
 * woff/ttf, not woff2); Anuphan covers Thai.
 */
export default async function OpenGraphImage({
  params,
}: {
  params: Promise<{ lang: string }>;
}) {
  const { lang } = await params;
  const isTh = lang === "th";

  const [display, body, bodyThai, mark] = await Promise.all([
    fontFile("bricolage-grotesque", "bricolage-grotesque-latin-800-normal.woff"),
    fontFile("anuphan", "anuphan-latin-600-normal.woff"),
    fontFile("anuphan", "anuphan-thai-700-normal.woff"),
    readFile(path.join(process.cwd(), "public/brand/playdf-mark.svg"), "utf8"),
  ]);
  const markSrc = `data:image/svg+xml;base64,${Buffer.from(mark).toString("base64")}`;

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          padding: 22,
          backgroundImage:
            "repeating-linear-gradient(-45deg, #C8102E 0px, #C8102E 26px, #F7F9FC 26px, #F7F9FC 40px, #1D3F8F 40px, #1D3F8F 66px, #F7F9FC 66px, #F7F9FC 80px)",
        }}
      >
        <div
          style={{
            flex: 1,
            display: "flex",
            flexDirection: "column",
            justifyContent: "space-between",
            background: "#F7F9FC",
            padding: "48px 64px",
            color: "#14213D",
          }}
        >
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
            <div
              style={{
                display: "flex",
                flexDirection: "column",
                background: "#1D3F8F",
                color: "#F7F9FC",
                padding: "10px 16px",
                borderRadius: 4,
              }}
            >
              <span style={{ fontFamily: "Display", fontSize: 24, letterSpacing: 4 }}>PAR AVION</span>
              <span style={{ fontFamily: isTh ? "Thai" : "Body", fontSize: 14, letterSpacing: isTh ? 0 : 3, color: "#DDE7F3" }}>
                {isTh ? "ไปรษณีย์อากาศ" : "BY AIR MAIL"}
              </span>
            </div>
            <img src={markSrc} width={150} height={150} alt="" />
          </div>
          <div style={{ display: "flex", flexDirection: "column" }}>
            <div
              style={{
                fontFamily: isTh ? "Thai" : "Display",
                fontSize: isTh ? 64 : 84,
                lineHeight: isTh ? 1.25 : 1,
                letterSpacing: isTh ? 0 : -2,
              }}
            >
              {isTh
                ? "ลงนามเอกสาร PDF และขอลายเซ็นออนไลน์"
                : "Sign PDF documents and collect signatures online."}
            </div>
            <div style={{ fontFamily: "Body", fontSize: 28, color: "#3A4A68", marginTop: 20 }}>
              {SITE_CONFIG.domain}
            </div>
          </div>
        </div>
      </div>
    ),
    {
      ...size,
      fonts: [
        { name: "Display", data: display, weight: 800, style: "normal" },
        { name: "Body", data: body, weight: 600, style: "normal" },
        { name: "Thai", data: bodyThai, weight: 700, style: "normal" },
      ],
    }
  );
}
