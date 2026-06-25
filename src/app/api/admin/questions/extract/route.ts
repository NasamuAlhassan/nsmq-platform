import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/admin-auth";
import {
  formatExtractError,
  resolveExtractProvider,
  validateGeminiApiKey,
  validateGroqApiKey,
} from "@/lib/ai-extract/errors";
import { detectImportFormat, extractQuestionsFromFile } from "@/lib/ai-extract";

export const runtime = "nodejs";
export const maxDuration = 120;

export async function POST(request: Request) {
  const admin = await requireAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const provider = resolveExtractProvider();
  const keyError =
    provider === "gemini"
      ? validateGeminiApiKey(process.env.GEMINI_API_KEY)
      : validateGroqApiKey(process.env.GROQ_API_KEY);

  if (keyError) {
    return NextResponse.json({ error: keyError }, { status: 400 });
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

    if (questions.length === 0) {
      return NextResponse.json(
        {
          error:
            "No questions found in this file. Try a smaller section or add questions manually.",
        },
        { status: 422 }
      );
    }

    return NextResponse.json({ questions, count: questions.length });
  } catch (err) {
    const message = formatExtractError(err);
    const status =
      message.includes("quota") || message.includes("rate limit")
        ? 429
        : message.includes("timed out")
          ? 504
          : 500;
    return NextResponse.json({ error: message }, { status });
  }
}