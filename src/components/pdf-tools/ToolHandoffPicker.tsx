"use client";

import * as React from "react";
import type { Locale } from "@/config/site";
import { getDictionary } from "@/lib/i18n";
import { savePendingToolFiles, type ToolFile } from "@/lib/pdf-tools/handoff";
import type { ToolDef } from "@/lib/pdf-tools/registry";
import { ToolFilePicker } from "./parts";

/**
 * Landing-page picker: stores files in IndexedDB and does a full page load
 * into `/editor/<tool>` so no marketing or ad script survives into the tool.
 */
export function ToolHandoffPicker({ tool, locale }: { tool: ToolDef; locale: Locale }) {
  const t = getDictionary(locale).tools;
  const [failed, setFailed] = React.useState(false);

  const onFiles = async (files: ToolFile[]) => {
    const ok = await savePendingToolFiles(tool.id, files);
    if (!ok) {
      setFailed(true);
      return;
    }
    // eslint-disable-next-line @next/next/no-location-assign-relative-destination
    window.location.assign(`${tool.workspacePath}?lang=${locale}`);
  };

  return (
    <div>
      <ToolFilePicker
        multi={tool.multi}
        accept={tool.accept}
        dict={t}
        onFiles={(f) => void onFiles(f)}
      />
      {failed && (
        <p role="alert" className="mt-2 text-sm">
          <a className="font-semibold text-avion underline" href={`${tool.workspacePath}?lang=${locale}`}>
            {t[tool.nameKey]}
          </a>
        </p>
      )}
    </div>
  );
}
