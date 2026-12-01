export type FieldKind =
  | "signature"
  | "initials"
  | "name"
  | "date"
  | "text"
  | "checkbox"
  | "place"
  | "seal"
  | "thumb";

export type NumeralSystem = "latin" | "thai" | "deva" | "beng" | "arabext";

export type DateFormat =
  | "th"
  | "iso"
  | "dmy_slash"
  | "dmy_dash"
  | "ymd_cjk"
  | "jp_reiwa"
  | "roc"
  | "kr_dot"
  | "indian_saka"
  | "hijri_umalqura"
  | "hijri_civil"
  | "cn_lunar"
  | "kr_dangi"
  | "bangla";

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

export type NormalizedBox = BoxFraction;

export interface PdfField extends BoxFraction {
  id: string;
  kind: FieldKind;
  /** Plain text value for name/date/text/place, or "true"/"false" for checkbox */
  value?: string;
  /** Transparent PNG data URL for signature/initials/seal (client-only self-sign) */
  imageDataUrl?: string;
  /** Natural image dimensions to preserve aspect ratio on resize */
  imageWidth?: number;
  imageHeight?: number;
  aspectRatio?: number;
  /** Opacity 0.2..1 for seal/stamp overlays */
  opacity?: number;
  /** Optional display label (e.g. thumb box caption or Japan 決裁欄 role label) */
  label?: string;
  /** Optional group ID linking approval stamp boxes or cross-page seal slices */
  groupId?: string;
  /** Date format per date field */
  dateFormat?: DateFormat;
  /** Optional native numeral system for date fields */
  numeralSystem?: NumeralSystem;
  /** Multi-recipient fields metadata */
  recipientId?: string;
  recipientLabel?: string;
  recipientColor?: string;
  required?: boolean;
}

export interface SavedSignature {
  id: string;
  kind: "signature" | "initials" | "seal";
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
  /** Suggested field type (signature, parenthesized name line, date, seal, or place) */
  kind: "signature" | "name" | "date" | "seal" | "place";
  /** Visual line orientation derived from viewport-transformed text matrix */
  orientation: "horizontal" | "vertical";
}

export interface SnapGuide {
  axis: "x" | "y";
  /** Fraction 0..1 */
  position: number;
}
