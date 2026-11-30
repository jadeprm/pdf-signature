"use client";

import * as React from "react";
import { Grid2X2, Plus, Trash2 } from "lucide-react";
import type { PdfField } from "@/lib/pdf/types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export interface ApprovalBoxRecipientBinding {
  id: string;
  label: string;
  color: string;
}

/**
 * Pure builder for Japan 決裁欄 / 稟議 compact stamp boxes (2..6 boxes).
 * - Places contiguous stamp boxes in a single horizontal or vertical strip.
 * - When `recipients` are provided (in `/dashboard/new` sequential approval chains),
 *   binds each box sequentially to its corresponding approver so each recipient
 *   stamps directly into their designated box on `/s/[token]`.
 */
export function buildApprovalBoxGroupFields(options: {
  page: number;
  labels: string[];
  pageAspect?: number;
  startX?: number;
  startY?: number;
  orientation?: "horizontal" | "vertical";
  recipients?: ApprovalBoxRecipientBinding[];
}): PdfField[] {
  const cleaned = options.labels
    .map((l) => l.trim())
    .filter(Boolean)
    .slice(0, 6);
  const roles = cleaned.length >= 2 ? cleaned : ["担当", "課長", "部長"];
  const pageAspect = options.pageAspect ?? 0.707;
  const boxW = 0.088;
  const boxH = Math.max(0.062, boxW * pageAspect);
  const orientation = options.orientation ?? "horizontal";
  const groupId = `kessai_${Date.now().toString(36)}`;

  const totalW = orientation === "horizontal" ? boxW * roles.length : boxW;
  const totalH = orientation === "vertical" ? boxH * roles.length : boxH;
  const baseX = Math.max(
    0.04,
    Math.min(1 - totalW - 0.04, options.startX ?? 1 - totalW - 0.05)
  );
  const baseY = Math.max(0.04, Math.min(1 - totalH - 0.04, options.startY ?? 0.06));

  return roles.map((roleLabel, idx) => {
    const rec = options.recipients?.[idx];
    return {
      id: `fld_ks_${idx}_${Math.random().toString(36).slice(2, 7)}`,
      kind: "seal",
      page: options.page,
      x: orientation === "horizontal" ? baseX + idx * boxW : baseX,
      y: orientation === "vertical" ? baseY + idx * boxH : baseY,
      w: boxW,
      h: boxH,
      required: true,
      label: roleLabel,
      groupId,
      opacity: 0.9,
      recipientId: rec?.id,
      recipientLabel: rec ? `${roleLabel} (${rec.label})` : roleLabel,
      recipientColor: rec?.color,
    };
  });
}

interface ApprovalBoxGroupToolProps {
  currentPage: number;
  pageAspect: number;
  recipients?: ApprovalBoxRecipientBinding[];
  onInsertFields: (fields: PdfField[]) => void;
}

export function ApprovalBoxGroupTool({
  currentPage,
  pageAspect,
  recipients,
  onInsertFields,
}: ApprovalBoxGroupToolProps) {
  const [labels, setLabels] = React.useState<string[]>(["担当", "課長", "部長"]);

  const handleAdd = () => {
    if (labels.length >= 6) return;
    setLabels((prev) => [...prev, `承認${prev.length + 1}`]);
  };

  const handleRemove = (idx: number) => {
    if (labels.length <= 2) return;
    setLabels((prev) => prev.filter((_, i) => i !== idx));
  };

  const handlePlace = () => {
    const boxes = buildApprovalBoxGroupFields({
      page: currentPage,
      labels,
      pageAspect,
      recipients,
    });
    onInsertFields(boxes);
  };

  return (
    <div
      data-testid="approval-box-group-tool"
      className="rounded-xl border border-air-deep bg-envelope p-3"
    >
      <div className="flex items-center justify-between gap-2">
        <span className="flex items-center gap-1.5 text-xs font-bold text-ink">
          <Grid2X2 className="h-3.5 w-3.5 text-avion" />
          <span>決裁欄 / 稟議 (Approval Boxes)</span>
        </span>
        <button
          type="button"
          onClick={handleAdd}
          disabled={labels.length >= 6}
          className="inline-flex items-center gap-0.5 rounded border border-air-deep bg-white px-1.5 py-0.5 text-[11px] font-semibold text-ink hover:border-avion disabled:opacity-40 cursor-pointer"
        >
          <Plus className="h-3 w-3" />
          <span>枠を追加</span>
        </button>
      </div>

      <div className="mt-2 space-y-1.5">
        {labels.map((lbl, idx) => (
          <div key={idx} className="flex items-center gap-1.5">
            <Input
              value={lbl}
              onChange={(e) =>
                setLabels((prev) =>
                  prev.map((item, i) => (i === idx ? e.target.value : item))
                )
              }
              className="h-8 text-xs"
              maxLength={24}
              aria-label={`Approval box ${idx + 1}`}
            />
            {labels.length > 2 && (
              <button
                type="button"
                aria-label="Remove box"
                onClick={() => handleRemove(idx)}
                className="rounded p-1 text-ink-soft hover:bg-red-50 hover:text-red-600 cursor-pointer"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        ))}
      </div>

      <Button
        type="button"
        size="sm"
        variant="outline"
        className="mt-2.5 w-full"
        data-testid="place-kessai-group-btn"
        onClick={handlePlace}
      >
        決裁欄を配置 ({labels.length}枠)
      </Button>
    </div>
  );
}
