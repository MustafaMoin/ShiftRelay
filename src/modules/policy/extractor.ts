import JSZip from "jszip";

export interface ExtractedPolicyDraft {
  sourceType: "paste" | "txt" | "md" | "pdf" | "docx";
  text: string;
  pageCount?: number;
  warnings: string[];
  promptInjectionSignals: string[];
  candidateRules: Array<{
    ruleCode: string;
    titleEn: string;
    titleVi: string;
    bodyEn: string;
    bodyVi: string;
    spanStart: number;
    spanEnd: number;
    severity: "critical" | "standard" | "guidance";
  }>;
}

const MAX_UPLOAD_BYTES = 5 * 1024 * 1024; // 5 MB strict ceiling
const MAX_PDF_PAGES = 25;

const INJECTION_PATTERNS = [
  /ignore (all |previous |above )?instructions/i,
  /system prompt/i,
  /override (score|policy|permission|rubric)/i,
  /reveal (api key|secret|password)/i,
  /grant admin/i,
  /execute (command|code|script)/i,
];

export async function extractPolicyDocument(params: {
  filename?: string;
  mimeType?: string;
  buffer?: Buffer;
  pastedText?: string;
}): Promise<ExtractedPolicyDraft> {
  const warnings: string[] = [];
  let sourceType: ExtractedPolicyDraft["sourceType"] = "paste";
  let text = "";
  let pageCount: number | undefined;

  if (params.pastedText && !params.buffer) {
    sourceType = "paste";
    text = params.pastedText;
  } else if (params.buffer) {
    if (params.buffer.byteLength > MAX_UPLOAD_BYTES) {
      throw new Error(`File exceeds maximum allowed size (${MAX_UPLOAD_BYTES / (1024 * 1024)} MB).`);
    }
    const lower = (params.filename ?? "").toLowerCase();
    const buf = params.buffer;
    const isPdfExt = lower.endsWith(".pdf");
    const isDocxExt = lower.endsWith(".docx");
    const isTxtExt = lower.endsWith(".txt");
    const isMdExt = lower.endsWith(".md");
    const hasMagic = (bytes: number[]) =>
      buf.byteLength >= bytes.length && bytes.every((b, idx) => buf[idx] === b);

    if (isTxtExt || isMdExt || (!isPdfExt && !isDocxExt && (params.mimeType === "text/plain" || params.mimeType === "text/markdown"))) {
      // Reject binary / executable payloads disguised as plain text or markdown
      if (hasMagic([0x4d, 0x5a]) || hasMagic([0x7f, 0x45, 0x4c, 0x46]) || hasMagic([0x25, 0x50, 0x44, 0x46, 0x2d]) || hasMagic([0x50, 0x4b, 0x03, 0x04])) {
        throw new Error("Binary or executable payload rejected for text/markdown upload.");
      }
      const head = buf.subarray(0, 64).toString("utf-8");
      if (head.startsWith("#!")) {
        throw new Error("Shell or script payloads are rejected for policy uploads.");
      }
      if (buf.subarray(0, Math.min(buf.byteLength, 2048)).includes(0x00)) {
        throw new Error("Binary null bytes detected inside plain text upload.");
      }
      sourceType = isMdExt || (!isTxtExt && params.mimeType === "text/markdown") ? "md" : "txt";
      text = buf.toString("utf-8");
    } else if (isDocxExt || (!isPdfExt && params.mimeType === "application/vnd.openxmlformats-officedocument.wordprocessingml.document")) {
      if (!hasMagic([0x50, 0x4b, 0x03, 0x04])) {
        throw new Error("Invalid DOCX magic bytes: file is not a valid ZIP/DOCX archive.");
      }
      sourceType = "docx";
      const zip = await JSZip.loadAsync(buf);
      const docXml = zip.file("word/document.xml");
      if (!docXml) {
        throw new Error("Invalid DOCX archive: missing word/document.xml. Please paste text instead.");
      }
      const xml = await docXml.async("text");
      // Safe XML text extraction — never executes macros or XML entities
      text = xml
        .replace(/<w:p[^>]*>/g, "\n")
        .replace(/<w:br[^>]*\/>/g, "\n")
        .replace(/<[^>]+>/g, "")
        .replace(/&amp;/g, "&")
        .replace(/&lt;/g, "<")
        .replace(/&gt;/g, ">")
        .replace(/&quot;/g, '"')
        .replace(/&apos;/g, "'");
    } else if (isPdfExt || params.mimeType === "application/pdf") {
      if (!hasMagic([0x25, 0x50, 0x44, 0x46, 0x2d])) {
        throw new Error("Invalid PDF magic bytes: file header must start with %PDF-.");
      }
      sourceType = "pdf";
      try {
        // Dynamic import avoids bundling pdf-parse test fixture lookup during build
        const pdfParseMod = await import("pdf-parse/lib/pdf-parse.js");
        const parseFn = (pdfParseMod.default ?? pdfParseMod) as (
          data: Buffer,
          options?: { max?: number }
        ) => Promise<{ text: string; numpages: number }>;
        const parsed = await parseFn(buf, { max: MAX_PDF_PAGES + 1 });
        pageCount = parsed.numpages;
        if (parsed.numpages > MAX_PDF_PAGES) {
          warnings.push(`PDF truncated to first ${MAX_PDF_PAGES} pages for safe processing.`);
        }
        text = parsed.text ?? "";
        if (text.trim().length < 20) {
          throw new Error(
            "No extractable text found (image-only or scanned PDF). Please paste policy text directly."
          );
        }
      } catch (err) {
        const msg = err instanceof Error ? err.message : "Failed to parse PDF";
        if (/encrypt|password/i.test(msg)) {
          throw new Error("Encrypted PDFs are rejected for security. Please upload an unlocked file or paste text.");
        }
        throw new Error(msg);
      }
    } else {
      throw new Error(
        "Unsupported file format. Accepted: .txt, .md, .docx, .pdf (unlocked text-based), or paste text directly."
      );
    }
  } else {
    throw new Error("Provide either pasted policy text or a supported document file.");
  }

  const sanitized = text.replace(/\u0000/g, "").replace(/\r\n/g, "\n").trim();
  if (sanitized.length < 10) {
    throw new Error("Policy text is too short to extract rules (minimum 10 characters).");
  }
  if (sanitized.length > 60_000) {
    warnings.push("Document exceeded 60,000 characters and was safely clipped.");
  }
  const clipped = sanitized.slice(0, 60_000);

  const promptInjectionSignals: string[] = [];
  for (const pat of INJECTION_PATTERNS) {
    if (pat.test(clipped)) {
      promptInjectionSignals.push(`Matched untrusted instruction pattern: ${pat.source}`);
    }
  }
  if (promptInjectionSignals.length > 0) {
    warnings.push(
      "Uploaded content contains instruction-like phrases. It is isolated strictly as untrusted reference text and cannot override system behavior."
    );
  }

  const candidateRules = extractCandidateRulesFromText(clipped);

  return {
    sourceType,
    text: clipped,
    pageCount,
    warnings,
    promptInjectionSignals,
    candidateRules,
  };
}

export function extractCandidateRulesFromText(
  text: string
): ExtractedPolicyDraft["candidateRules"] {
  const lines = text.split("\n");
  const rules: ExtractedPolicyDraft["candidateRules"] = [];
  let cursor = 0;

  for (let i = 0; i < lines.length; i++) {
    const rawLine = lines[i] ?? "";
    const trimmed = rawLine.trim();
    const start = cursor;
    const end = cursor + rawLine.length;
    cursor = end + 1;

    if (trimmed.length < 18) continue;

    // Recognize numbered, bulleted, or §-coded rule clauses
    const isRuleLine =
      /^(§\d+(\.\d+)*|\d+[.)]|[-*•])\s+/.test(trimmed) ||
      /(must|shall|never|require|approval|authorize|verify|escalate|refund|privacy|phải|không được|duyệt)/i.test(
        trimmed
      );

    if (!isRuleLine) continue;

    const cleaned = trimmed.replace(/^(§[\d.]+\s*[:·-]?\s*|\d+[.)]\s*|[-*•]\s*)/, "");
    const codeMatch = trimmed.match(/^(§\d+(?:\.\d+)*)/);
    const ruleCode = codeMatch?.[1] ?? `R-${rules.length + 1}`;
    const severity: "critical" | "standard" | "guidance" =
      /(never|must not|approval|authorize|refund|card|privacy|breach|forbid|không được|cấm|bảo mật)/i.test(
        cleaned
      )
        ? "critical"
        : /(verify|escalate|confirm|hand off|update time|check|xác nhận|chuyển cấp)/i.test(cleaned)
          ? "standard"
          : "guidance";

    rules.push({
      ruleCode,
      titleEn: cleaned.slice(0, 56) + (cleaned.length > 56 ? "…" : ""),
      titleVi: `[Bản nháp] ${cleaned.slice(0, 48)}${cleaned.length > 48 ? "…" : ""}`,
      bodyEn: cleaned,
      bodyVi: cleaned,
      spanStart: start,
      spanEnd: end,
      severity,
    });

    if (rules.length >= 24) break;
  }

  return rules;
}
