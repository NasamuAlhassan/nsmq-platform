import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/admin-auth";
import { formatGeminiError } from "@/lib/gemini/errors";
import { extractQuestionsFromFile } from "@/lib/gemini/extract-questions";
import { detectImportFormat } from "@/lib/gemini/prepare-import";

export async function POST(request: Request) {
  const admin = await requireAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const formData = await request.formData();
  const file = formData.get("file");

  if (!(file instanceof File)) {
    return NextResponse.json({ error: "A file is required" }, { status: 400 });
  }

  const format = detectImportFormat(file.name, file.type);
  if (!format) {
    return NextResponse.json(
      {
        error:
          "Unsupported file type. Upload HTML, PDF, DOCX, or Markdown (.md).",
      },
      { status: 400 }
    );
  }

  const maxBytes = 20 * 1024 * 1024;
  if (file.size > maxBytes) {
    return NextResponse.json(
      { error: "File must be under 20 MB" },
      { status: 400 }
    );
  }

  try {
    const buffer = Buffer.from(await file.arrayBuffer());
    const questions = await extractQuestionsFromFile(
      buffer,
      file.name,
      file.type
    );

    return NextResponse.json({ questions, count: questions.length });
  } catch (err) {
    const message = formatGeminiError(err);
    const status = message.includes("quota") ? 429 : 500;
    return NextResponse.json({ error: message }, { status });
  }
}