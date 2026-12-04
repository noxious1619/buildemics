import { extractText } from "unpdf";

export const MAX_PDF_BYTES = 5 * 1024 * 1024; // 5 MB
export const MIN_SELECTABLE_CHARS = 40;

export interface ParsedPdfResult {
  rawText: string;
  totalPages: number;
  warning: string | null;
}

export function hasPdfMagicBytes(bytes: Uint8Array): boolean {
  if (bytes.length < 5) return false;
  // %PDF-
  return (
    bytes[0] === 0x25 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x44 &&
    bytes[3] === 0x46 &&
    bytes[4] === 0x2d
  );
}

export function cleanExtractedText(text: string): string {
  return text
    .replace(/\u0000/g, "")
    .replace(/\r\n/g, "\n")
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

export async function parsePdfBuffer(bytes: Uint8Array): Promise<ParsedPdfResult> {
  if (bytes.byteLength > MAX_PDF_BYTES) {
    throw new Error("PDF_TOO_LARGE");
  }

  if (!hasPdfMagicBytes(bytes)) {
    throw new Error("INVALID_PDF_MAGIC");
  }

  const result = await extractText(bytes, { mergePages: true });
  const rawText = cleanExtractedText(result.text ?? "");

  const warning =
    rawText.length < MIN_SELECTABLE_CHARS
      ? "We couldn't read selectable text from this PDF—try pasting a short project summary or filling fields manually."
      : null;

  return {
    rawText: rawText.slice(0, 40_000),
    totalPages: result.totalPages ?? 1,
    warning,
  };
}
