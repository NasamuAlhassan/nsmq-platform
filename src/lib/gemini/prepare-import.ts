import mammoth from "mammoth";

export type ImportFormat = "pdf" | "html" | "md" | "docx";

const EXTENSION_MAP: Record<string, ImportFormat> = {
  pdf: "pdf",
  html: "html",
  htm: "html",
  md: "md",
  markdown: "md",
  docx: "docx",
};

const MIME_MAP: Record<string, ImportFormat> = {
  "application/pdf": "pdf",
  "text/html": "html",
  "text/markdown": "md",
  "text/plain": "md",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document":
    "docx",
};

export function detectImportFormat(
  fileName: string,
  mimeType: string
): ImportFormat | null {
  const ext = fileName.split(".").pop()?.toLowerCase() ?? "";
  if (EXTENSION_MAP[ext]) return EXTENSION_MAP[ext];
  if (MIME_MAP[mimeType]) return MIME_MAP[mimeType];
  return null;
}

export type GeminiContentPart =
  | { inlineData: { mimeType: string; data: string } }
  | { text: string };

export async function prepareGeminiContent(
  buffer: Buffer,
  format: ImportFormat,
  fileName: string
): Promise<GeminiContentPart[]> {
  switch (format) {
    case "pdf":
      return [
        {
          inlineData: {
            mimeType: "application/pdf",
            data: buffer.toString("base64"),
          },
        },
      ];

    case "html":
      return [
        {
          text: `Source file: ${fileName} (HTML with LaTeX math)\n\n${buffer.toString("utf8")}`,
        },
      ];

    case "md":
      return [
        {
          text: `Source file: ${fileName} (Markdown with LaTeX math)\n\n${buffer.toString("utf8")}`,
        },
      ];

    case "docx": {
      const result = await mammoth.convertToHtml({ buffer });
      return [
        {
          text: `Source file: ${fileName} (Word document converted to HTML)\n\n${result.value}`,
        },
      ];
    }
  }
}

export const SUPPORTED_IMPORT_EXTENSIONS = [
  ".html",
  ".htm",
  ".pdf",
  ".docx",
  ".md",
  ".markdown",
];

export const SUPPORTED_IMPORT_ACCEPT =
  ".html,.htm,.pdf,.docx,.md,.markdown,application/pdf,text/html,text/markdown,application/vnd.openxmlformats-officedocument.wordprocessingml.document";