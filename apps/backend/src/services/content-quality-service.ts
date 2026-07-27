import prisma from "./database.js";
import { defaultRegistry } from "./ai/index.js";

export async function checkContentQuality(params: {
  resourceId?: string;
  lessonId?: string;
  quizId?: string;
  flashcardDeckId?: string;
  content: string;
  subjectId?: string;
  levelId?: string;
}) {
  const check = await prisma.contentQualityCheck.create({
    data: {
      resourceId: params.resourceId,
      lessonId: params.lessonId,
      quizId: params.quizId,
      flashcardDeckId: params.flashcardDeckId,
      status: "RUNNING",
    },
  });

  try {
    const prompt = `You are a content quality reviewer for the Zimbabwean curriculum.

Analyse the following educational content and identify any issues:

${params.content.slice(0, 8000)}

${params.subjectId ? `Subject: ${params.subjectId}` : ""}
${params.levelId ? `Level: ${params.levelId}` : ""}

Check for:
1. Syllabus alignment — does the content match the stated subject/level?
2. Age appropriateness — is it suitable for the target age group?
3. Reading level — is it too complex or too simple?
4. Duplicate content
5. Missing examples (especially Zimbabwean context examples)
6. Missing citations or source references
7. Question ambiguity — are questions clearly worded?
8. Incorrect answers — are any answers demonstrably wrong?
9. Unbalanced difficulty — is there sufficient range?
10. Unsafe content — anything inappropriate?
11. Broken media references
12. Unsupported claims

Return valid JSON: { "overallRating": "PASS"|"WARN"|"FAIL", "issues": [{ "severity": "ERROR"|"WARNING"|"SUGGESTION", "category": string, "description": string, "location"?: string, "suggestion"?: string }] }`;

    const result = await defaultRegistry.chat(
      [
        { role: "system", content: "You are an educational content quality reviewer. Output ONLY valid JSON." },
        { role: "user", content: prompt },
      ],
      { jsonMode: true, temperature: 0.1, maxTokens: 2048, feature: "quality" }
    );

    const parsed = JSON.parse(result.content);
    const rating: string = parsed.overallRating ?? "WARN";

    const issues = (parsed.issues ?? []).map(
      (issue: { severity: string; category: string; description: string; location?: string; suggestion?: string }) =>
        ({
          checkId: check.id,
          severity: issue.severity ?? "SUGGESTION",
          category: issue.category ?? "syllabus_alignment",
          description: issue.description ?? "No description",
          location: issue.location,
          suggestion: issue.suggestion,
        })
    );

    for (const issue of issues) {
      await prisma.contentQualityIssue.create({ data: issue });
    }

    await prisma.contentQualityCheck.update({
      where: { id: check.id },
      data: { status: "COMPLETED", overallRating: rating, checkedAt: new Date() },
    });

    return { id: check.id, overallRating: rating, issueCount: issues.length, issues };
  } catch (err) {
    await prisma.contentQualityCheck.update({
      where: { id: check.id },
      data: { status: "FAILED" },
    });
    throw err;
  }
}

export async function getQualityCheck(checkId: string) {
  return prisma.contentQualityCheck.findUnique({
    where: { id: checkId },
    include: { issues: true },
  });
}

export async function checkReadingLevel(content: string, targetLevel: string) {
  const prompt = `Analyse the reading level of this content for a ${targetLevel} student in Zimbabwe:

${content.slice(0, 4000)}

Return valid JSON: { "estimatedLevel": string, "isAppropriate": boolean, "complexityScore": number (0-100), "suggestedSimplifications": string[] }`;

  const result = await defaultRegistry.chat(
    [
      { role: "system", content: "You analyse reading levels for Zimbabwean educational content. Output ONLY valid JSON." },
      { role: "user", content: prompt },
    ],
    { jsonMode: true, temperature: 0.1, maxTokens: 1024, feature: "quality" }
  );

  return JSON.parse(result.content);
}
