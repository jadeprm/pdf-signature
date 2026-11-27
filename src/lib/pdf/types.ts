export type FieldKind =
  | "signature"
  | "initials"
  | "name"
  | "date"
  | "text"
  | "checkbox";

export type DateFormat = "th" | "iso";

export interface BoxFraction {
  page: number; // 1-based
  x: number; // 0..1 from displayed top-left
  y: number; // 0..1 from displayed top-left
  w: number; // 0..1 width fraction
  h: number; // 0..1 height fraction
}

export interface PdfField extends BoxFraction {
  id: string;
  kind: FieldKind;
  /** Optional recipient assignment (used in multi-recipient request mode) */
  recipientId?: string;
  recipientLabel?: string;
  recipientColor?: string;
  required?: boolean;
  /** Text content for name/text/date, or "true"/"false" for checkbox */
  value?: string;
  /** PNG data URL for signature/initials (client-side only; server mode stores R2 key) */
  imageDataUrl?: string;
  imageWidth?: number;
  imageHeight?: number;
  dateFormat?: DateFormat;
  fontSize?: number;
}

export interface GhostBox extends BoxFraction {
  id: string;
  cue: string;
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
