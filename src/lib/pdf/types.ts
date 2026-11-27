export type FieldKind =
  | "signature"
  | "initials"
  | "name"
  | "date"
  | "text"
  | "checkbox";

export type DateFormat = "th" | "iso";

export interface BoxFraction {
  /** 1-based page number */
  page: number;
  /** Top-left fraction of displayed page width (0..1) */
  x: number;
  /** Top-left fraction of displayed page height (0..1) */
  y: number;
  /** Width fraction of displayed page width (0..1) */
  w: number;
  /** Height fraction of displayed page height (0..1) */
  h: number;
}

export interface PdfField extends BoxFraction {
  id: string;
  kind: FieldKind;
  /** Plain text value for name/date/text, or "true"/"false" for checkbox */
  value?: string;
  /** Transparent PNG data URL for signature/initials (client-only self-sign) */
  imageDataUrl?: string;
  /** Natural image dimensions to preserve aspect ratio on resize */
  imageWidth?: number;
  imageHeight?: number;
  aspectRatio?: number;
  /** Date format per date field */
  dateFormat?: DateFormat;
  /** Multi-recipient fields metadata */
  recipientId?: string;
  recipientLabel?: string;
  recipientColor?: string;
  required?: boolean;
}

export interface SavedSignature {
  id: string;
  kind: "signature" | "initials";
  dataUrl: string;
  width: number;
  height: number;
  createdAt: number;
}

export interface PendingPdfRecord {
  id: string;
  name: string;
  bytes: ArrayBuffer;
  createdAt: number;
}

export interface GhostBox {
  id: string;
  page: number;
  x: number;
  y: number;
  w: number;
  h: number;
  cue: string;
  /** Suggested field type (signature, parenthesized name line, or date) */
  kind: "signature" | "name" | "date";
  /** Visual line orientation derived from viewport-transformed text matrix */
  orientation: "horizontal" | "vertical";
}

export interface SnapGuide {
  axis: "x" | "y";
  /** Fraction 0..1 */
  position: number;
}
