import mammoth from "mammoth";
import { readFile } from "node:fs/promises";
import type { SourceType } from "@teacher-assistant/shared";

export async function extractTextFromFile(
  filePath: string,
  type: SourceType
): Promise<string> {
  const buffer = await readFile(filePath);

  switch (type) {
    case "pdf":
      return extractPdfText(buffer);
    case "docx":
      return extractDocxText(buffer);
    case "text":
    case "past_paper":
    case "syllabus":
      return buffer.toString("utf-8");
  }
}

async function extractPdfText(buffer: Buffer): Promise<string> {
  const pdfParse = require("pdf-parse") as (data: Buffer) => Promise<{ text: string; numpages: number }>;
  const data = await pdfParse(buffer);
  return data.text;
}

async function extractDocxText(buffer: Buffer): Promise<string> {
  const result = await mammoth.extractRawText({ buffer });
  return result.value;
}