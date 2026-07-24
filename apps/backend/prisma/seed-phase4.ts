import "dotenv/config";
import { PrismaClient } from "../src/generated/prisma/index.js";
import { PrismaPg } from "@prisma/adapter-pg";

const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL! });
const prisma = new PrismaClient({ adapter });

async function main() {
  console.log("Seeding Phase 4 data...");

  // ── Users ───────────────────────────────────────────────────────────
  const admin = await prisma.teacher.upsert({
    where: { email: "admin@mbare-secondary.sz" },
    update: {},
    create: { id: "user-admin-001", name: "Dr. T. Ndlovu", email: "admin@mbare-secondary.sz", school: "Mbare Heritage Secondary School", role: "PLATFORM_ADMIN" },
  });

  const schoolAdmin = await prisma.teacher.upsert({
    where: { email: "schooladmin@mbare-secondary.sz" },
    update: {},
    create: { id: "user-schooladmin-001", name: "Mr. P. Moyo", email: "schooladmin@mbare-secondary.sz", school: "Mbare Heritage Secondary School", role: "SCHOOL_ADMIN" },
  });

  const specialist = await prisma.teacher.upsert({
    where: { email: "specialist@mbare-secondary.sz" },
    update: {},
    create: { id: "user-specialist-001", name: "Mrs. R. Chikowore", email: "specialist@mbare-secondary.sz", school: "Mbare Heritage Secondary School", role: "SUBJECT_SPECIALIST" },
  });

  const teacher = await prisma.teacher.upsert({
    where: { email: "teacher@mbare-secondary.sz" },
    update: {},
    create: { id: "user-teacher-001", name: "Ms. C. Matsika", email: "teacher@mbare-secondary.sz", school: "Mbare Heritage Secondary School", role: "TEACHER" },
  });

  const reviewer = await prisma.teacher.upsert({
    where: { email: "reviewer@mbare-secondary.sz" },
    update: {},
    create: { id: "user-reviewer-001", name: "Dr. J. Dlamini", email: "reviewer@mbare-secondary.sz", school: "Mbare Heritage Secondary School", role: "SUBJECT_SPECIALIST" },
  });

  // ── Education Levels & Grades ───────────────────────────────────────
  const secLevel = await prisma.educationLevel.upsert({
    where: { name: "Secondary" },
    update: {},
    create: { name: "Secondary", description: "Zimbabwe Secondary Education (Form 1-6)" },
  });

  const form3 = await prisma.gradeLevel.upsert({
    where: { id: "grade-form3" },
    update: {},
    create: { id: "grade-form3", name: "Form 3", level: 3, educationLevelId: secLevel.id },
  });

  // ── Subject ─────────────────────────────────────────────────────────
  const curriculum = await prisma.curriculum.upsert({
    where: { code: "ZIMSEC-SCIENCE" },
    update: {},
    create: { name: "Zimbabwe Secondary Science", code: "ZIMSEC-SCIENCE", description: "ZIMSEC Secondary Science Curriculum", educationLevelId: secLevel.id },
  });

  const curriculumVersion = await prisma.curriculumVersion.create({
    data: { curriculumId: curriculum.id, version: 1, label: "2025-2026", isActive: true },
  });

  const subject = await prisma.subject.upsert({
    where: { id: "subject-combined-science" },
    update: {},
    create: { id: "subject-combined-science", name: "Combined Science", code: "CS301", gradeLevelId: form3.id, curriculumId: curriculumVersion.id },
  });

  const unit = await prisma.unit.upsert({
    where: { id: "unit-biology-1" },
    update: {},
    create: { id: "unit-biology-1", title: "Biology: Plant Physiology", description: "Study of plant processes", subjectId: subject.id, order: 1 },
  });

  const topic = await prisma.topic.upsert({
    where: { id: "topic-photosynthesis" },
    update: {},
    create: { id: "topic-photosynthesis", title: "Photosynthesis", description: "The process by which plants make food", unitId: unit.id },
  });

  // ── Notebook ────────────────────────────────────────────────────────
  const notebook = await prisma.notebook.upsert({
    where: { id: "notebook-photosynthesis" },
    update: {},
    create: {
      id: "notebook-photosynthesis",
      title: "Photosynthesis - Form 3 Combined Science",
      subject: "Combined Science",
      teacherId: teacher.id,
      status: "ACTIVE",
    },
  });

  // ── Source Documents ────────────────────────────────────────────────
  const syllabus = await prisma.source.upsert({
    where: { id: "source-syllabus-photosynthesis" },
    update: {},
    create: {
      id: "source-syllabus-photosynthesis",
      title: "ZIMSEC Syllabus Extract - Photosynthesis",
      description: "Official syllabus section on photosynthesis",
      subjectId: subject.id,
      gradeLevelId: form3.id,
      topicId: topic.id,
      ownerId: specialist.id,
      schoolId: "school-mbare",
      language: "en",
      fileName: "syllabus_photosynthesis.pdf",
      filePath: "/storage/sources/syllabus_photosynthesis.pdf",
      mimeType: "application/pdf",
      extractedText: "Photosynthesis is the process by which green plants use sunlight to synthesise nutrients from carbon dioxide and water. The equation is: 6CO2 + 6H2O + light energy → C6H12O6 + 6O2. Students should understand the factors affecting photosynthesis: light intensity, temperature, carbon dioxide concentration, and water availability. Practical investigations should demonstrate the products of photosynthesis. Local examples include maize, sugarcane, and indigenous trees like the msasa tree.",
      wordCount: 85,
      sourceType: "pdf",
      approvalStatus: "APPROVED",
      tags: ["syllabus", "photosynthesis", "form3"],
    },
  });

  const teacherNotes = await prisma.source.upsert({
    where: { id: "source-teachernotes-photosynthesis" },
    update: {},
    create: {
      id: "source-teachernotes-photosynthesis",
      title: "Mrs. Matsika's Teaching Notes - Photosynthesis",
      description: "Personal teaching notes with Zimbabwean examples",
      subjectId: subject.id,
      gradeLevelId: form3.id,
      topicId: topic.id,
      ownerId: teacher.id,
      schoolId: "school-mbare",
      language: "en",
      fileName: "teachernotes_photosynthesis.md",
      filePath: "/storage/sources/teachernotes_photosynthesis.md",
      mimeType: "text/markdown",
      extractedText: "Teaching Notes: Photosynthesis\n\nLesson 1: Introduction to Photosynthesis\n- Start with the simple equation\n- Use local examples: maize fields in Marondera, sugarcane in Chiredzi\n- Show how light affects plant growth using window vs shade experiments\n\nLesson 2: Factors Affecting Photosynthesis\n- Light intensity: use lamps at different distances\n- Temperature: effect of Zimbabwean seasons\n- CO2 concentration: sealed vs open containers\n- Water availability: drought vs irrigated plants\n\nLesson 3: Products of Photosynthesis\n- Oxygen testing with glowing splint\n- Starch testing with iodine\n- Glucose and its uses in the plant\n\nAssessment: Past ZIMSEC questions on photosynthesis",
      wordCount: 180,
      sourceType: "markdown",
      approvalStatus: "APPROVED",
      tags: ["teaching-notes", "photosynthesis", "form3"],
    },
  });

  const textbook = await prisma.source.upsert({
    where: { id: "source-textbook-photosynthesis" },
    update: {},
    create: {
      id: "source-textbook-photosynthesis",
      title: "Oxford Combined Science Form 3 - Chapter 5",
      description: "Textbook extract on photosynthesis",
      subjectId: subject.id,
      gradeLevelId: form3.id,
      topicId: topic.id,
      ownerId: specialist.id,
      schoolId: "school-mbare",
      language: "en",
      fileName: "oxford_cs_ch5_photosynthesis.pdf",
      filePath: "/storage/sources/oxford_cs_ch5_photosynthesis.pdf",
      mimeType: "application/pdf",
      extractedText: "Chapter 5: Photosynthesis\n\n5.1 The Process of Photosynthesis\nPhotosynthesis occurs mainly in the leaves of plants. The green pigment chlorophyll, found in chloroplasts, absorbs light energy. This energy is used to convert carbon dioxide from the air and water from the soil into glucose and oxygen.\n\nThe word equation is:\nCarbon dioxide + Water → Glucose + Oxygen\n(with light energy and chlorophyll)\n\n5.2 Factors Affecting Photosynthesis\nThe rate of photosynthesis is affected by:\n- Light intensity: higher light = faster photosynthesis (up to a maximum)\n- Temperature: optimum at 25-35°C, enzymes denature above 40°C\n- Carbon dioxide concentration: more CO2 = faster rate (up to saturation)\n- Water: essential raw material, shortage slows the process\n\n5.3 Investigations\nPractical 1: Testing for starch in leaves\nPractical 2: Demonstrating oxygen production\nPractical 3: Effect of light intensity on photosynthesis rate\n\n5.4 Importance of Photosynthesis\n- Provides food for plants and all organisms that eat plants\n- Produces oxygen for respiration\n- Maintains CO2/O2 balance in atmosphere\n- Basis of most food chains",
      wordCount: 280,
      sourceType: "pdf",
      approvalStatus: "APPROVED",
      tags: ["textbook", "photosynthesis", "form3"],
    },
  });

  // Add chunks
  for (const [sourceId, chunks] of [
    [syllabus.id, [
      "Photosynthesis is the process by which green plants use sunlight to synthesise nutrients from carbon dioxide and water.",
      "The equation is: 6CO2 + 6H2O + light energy → C6H12O6 + 6O2.",
      "Students should understand the factors affecting photosynthesis: light intensity, temperature, carbon dioxide concentration, and water availability.",
    ]],
    [teacherNotes.id, [
      "Teaching Notes: Lesson 1 - Start with the simple equation. Use local examples: maize fields in Marondera, sugarcane in Chiredzi.",
      "Lesson 2: Factors Affecting Photosynthesis. Light intensity using lamps at different distances. Temperature effect of Zimbabwean seasons.",
      "Lesson 3: Products of Photosynthesis. Oxygen testing with glowing splint. Starch testing with iodine.",
    ]],
    [textbook.id, [
      "5.1 The Process of Photosynthesis occurs mainly in the leaves. Chlorophyll in chloroplasts absorbs light energy to convert CO2 and water into glucose and oxygen.",
      "5.2 Factors Affecting Photosynthesis: Light intensity, Temperature (optimum 25-35°C), Carbon dioxide concentration, Water availability.",
      "5.3 Investigations: Testing for starch, demonstrating oxygen production, effect of light intensity on photosynthesis rate.",
    ]],
  ] as [string, string[]][]) {
    for (let i = 0; i < chunks.length; i++) {
      await prisma.sourceChunk.create({
        data: { sourceId, chunkIndex: i, text: chunks[i] },
      });
    }
  }

  // Add sources to notebook
  await prisma.notebook.update({
    where: { id: notebook.id },
    data: { sourceIds: [syllabus.id, teacherNotes.id, textbook.id] },
  });

  // ── Prompt Templates ────────────────────────────────────────────────
  const templateTypes = [
    { resourceType: "LESSON_SUMMARY", name: "Standard Lesson Summary", system: "You are an expert Zimbabwean educator generating lesson summaries. Output valid JSON with fields: title, briefSummary, detailedSummary, keyPoints[], importantFacts[], definitions[], realLifeApplications[], revisionChecklist[], citations[].", user: "Generate a lesson summary for '{{title}}' in {{language}}.\n\nSource Materials:\n{{sourceContext}}" },
    { resourceType: "STUDY_GUIDE", name: "Standard Study Guide", system: "You are an expert Zimbabwean educator generating study guides. Output valid JSON with fields: title, learningObjectives[], prerequisites[], introduction, mainExplanation, keyConcepts[], definitions[], workedExamples[], activities[], revisionQuestions[], examTips[], summary, citations[].", user: "Generate a study guide for '{{title}}' in {{language}}.\n\nSource Materials:\n{{sourceContext}}" },
    { resourceType: "FAQ", name: "Standard FAQ", system: "You are an expert Zimbabwean educator generating FAQs. Output valid JSON with fields: title, items: [{ question, answer, difficulty, relatedTopic, citationIds[] }]. Generate 8-12 questions.", user: "Generate FAQs for '{{title}}' in {{language}}.\n\nSource Materials:\n{{sourceContext}}" },
    { resourceType: "FLASHCARD_DECK", name: "Standard Flashcard Deck", system: "You are an expert Zimbabwean educator generating flashcards. Output valid JSON with fields: title, description, cards: [{ type, front, back, hint, explanation, difficulty }]. Generate 15-25 cards.", user: "Generate flashcards for '{{title}}' in {{language}}.\n\nSource Materials:\n{{sourceContext}}" },
    { resourceType: "QUIZ", name: "Standard Quiz", system: "You are an expert Zimbabwean educator generating quizzes. Output valid JSON with fields: title, questions: [{ type, text, options, correctAnswer, explanation, marks, difficulty }]. Generate 10-20 questions.", user: "Generate a quiz for '{{title}}' in {{language}}.\n\nSource Materials:\n{{sourceContext}}" },
    { resourceType: "MIND_MAP", name: "Standard Mind Map", system: "You are an expert Zimbabwean educator generating mind maps. Output valid JSON with fields: title, description, nodes: [{ id, type, label, description, position: {x,y}, citationIds[] }], edges: [{ id, source, target, label }].", user: "Generate a mind map for '{{title}}' in {{language}}.\n\nSource Materials:\n{{sourceContext}}" },
  ];

  for (const t of templateTypes) {
    await prisma.promptTemplate.upsert({
      where: { id: `template-${t.resourceType.toLowerCase()}` },
      update: {},
      create: {
        id: `template-${t.resourceType.toLowerCase()}`,
        name: t.name,
        resourceType: t.resourceType as any,
        language: "en",
        tone: "educational",
        systemInstructions: t.system,
        userPromptTemplate: t.user,
        version: 1,
        isActive: true,
        isPlatformDefault: true,
        createdById: admin.id,
      },
    });
  }

  console.log("Phase 4 seed data created successfully!");
  console.log(`  - 5 users (admin, school admin, specialist, teacher, reviewer)`);
  console.log(`  - 1 education level, 1 grade level, 1 curriculum`);
  console.log(`  - 1 subject, 1 unit, 1 topic`);
  console.log(`  - 1 notebook with 3 approved sources`);
  console.log(`  - 6 prompt templates`);
}

main()
  .catch((e) => {
    console.error("Seed failed:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
