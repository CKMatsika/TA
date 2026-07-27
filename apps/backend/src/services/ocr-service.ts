import prisma from "./database.js";
import { defaultRegistry } from "./ai/index.js";

export async function createOcrJob(params: {
  studentId: string;
  imagePath: string;
  originalImagePath?: string;
}) {
  return prisma.oCRProcessingJob.create({
    data: {
      studentId: params.studentId,
      imagePath: params.imagePath,
      originalImagePath: params.originalImagePath ?? params.imagePath,
      status: "PENDING",
    },
  });
}

export async function getOcrJob(jobId: string) {
  return prisma.oCRProcessingJob.findUnique({ where: { id: jobId } });
}

export async function listOcrJobs(studentId: string, limit = 20) {
  return prisma.oCRProcessingJob.findMany({
    where: { studentId },
    orderBy: { createdAt: "desc" },
    take: limit,
  });
}

export async function processOcr(jobId: string) {
  const job = await prisma.oCRProcessingJob.findUnique({ where: { id: jobId } });
  if (!job) throw new Error("OCR job not found");

  await prisma.oCRProcessingJob.update({
    where: { id: jobId },
    data: { status: "PROCESSING" },
  });

  try {
    const prompt = `You are an OCR processor for the Zimbabwean Teacher Assistant platform.
Extract all text from this image, preserving mathematical formulas, diagrams descriptions, and any handwritten notes.

If there are:
- Mathematical expressions, wrap them in $$...$$
- Handwritten content, mark it with [handwritten]
- Diagrams, describe them in [diagram: description]
- Tables, format them as markdown tables

Detect: rotation needed, if a diagram is present, if math is present.
Predict: subject and topic based on content.

Return valid JSON: {
  "extractedText": string,
  "rotationAngle": number,
  "diagramDetected": boolean,
  "mathDetected": boolean,
  "predictedSubject": string | null,
  "predictedTopic": string | null
}`;

    const result = await defaultRegistry.chat(
      [
        { role: "system", content: "You are an OCR text extraction assistant. Output ONLY valid JSON." },
        { role: "user", content: `[Image path: ${job.imagePath}] Please extract and analyse the text from this image.` },
      ],
      { jsonMode: true, temperature: 0.1, maxTokens: 2048, feature: "ocr", studentId: job.studentId }
    );

    const parsed = JSON.parse(result.content);

    await prisma.oCRProcessingJob.update({
      where: { id: jobId },
      data: {
        status: "COMPLETED",
        extractedText: parsed.extractedText ?? "",
        rotationAngle: parsed.rotationAngle ?? 0,
        diagramDetected: parsed.diagramDetected ?? false,
        mathDetected: parsed.mathDetected ?? false,
        predictedSubjectId: parsed.predictedSubject,
        predictedTopicId: parsed.predictedTopic,
        completedAt: new Date(),
      },
    });

    return parsed;
  } catch (err) {
    await prisma.oCRProcessingJob.update({
      where: { id: jobId },
      data: { status: "FAILED", errorMessage: (err as Error).message },
    });
    throw err;
  }
}

export async function confirmOcrText(jobId: string, correctedText: string) {
  return prisma.oCRProcessingJob.update({
    where: { id: jobId },
    data: { correctedText, status: "AWAITING_CONFIRMATION", studentConfirmedAt: new Date() },
  });
}

export async function updateOcrSubject(jobId: string, subjectId: string, topicId?: string) {
  return prisma.oCRProcessingJob.update({
    where: { id: jobId },
    data: {
      confirmedSubjectId: subjectId,
      ...(topicId ? { confirmedTopicId: topicId } : {}),
    },
  });
}
