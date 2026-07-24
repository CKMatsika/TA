import mammoth from "mammoth";
import { readFile } from "node:fs/promises";
import type { SourceType } from "@teacher-assistant/shared";
import { PDFDocument } from "pdf-lib";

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
    default:
      return buffer.toString("utf-8");
  }
}

async function extractPdfText(buffer: Buffer): Promise<string> {
  const pdfDoc = await PDFDocument.load(buffer);
  const pages = pdfDoc.getPages();
  const texts = pages.map((page) => {
    const textContent = page.getTextContent();
    return textContent.items.map((item) => item.str).join(" ");
  });
  return texts.join("\n\n");
}

async function extractDocxText(buffer: Buffer): Promise<string> {
  const result = await mammoth.extractRawText({ buffer });
  return result.value;
}