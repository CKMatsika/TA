import prisma from "./database.js";

// ── Audio Overview ───────────────────────────────────────────────────────

export async function createAudioOverview(data: {
  notebookId: string;
  lessonId?: string;
  format?: string;
  language?: string;
  durationTarget?: string;
  creatorId: string;
  title?: string;
}) {
  return prisma.audioOverview.create({
    data: {
      title: data.title,
      notebookId: data.notebookId,
      lessonId: data.lessonId,
      format: (data.format as any) ?? "SINGLE_NARRATOR",
      language: data.language ?? "en",
      durationTarget: (data.durationTarget as any) ?? "STANDARD",
      creatorId: data.creatorId,
    },
  });
}

export async function getAudioOverview(id: string) {
  return prisma.audioOverview.findUnique({
    where: { id },
    include: {
      script: { include: { sections: { orderBy: { order: "asc" } } } },
      asset: true,
      transcript: { include: { segments: { orderBy: { startTime: "asc" } } } },
      chapters: { orderBy: { order: "asc" } },
    },
  });
}

export async function listAudioOverviews(filters?: {
  notebookId?: string;
  lessonId?: string;
  creatorId?: string;
}) {
  const where: Record<string, unknown> = {};
  if (filters?.notebookId) where.notebookId = filters.notebookId;
  if (filters?.lessonId) where.lessonId = filters.lessonId;
  if (filters?.creatorId) where.creatorId = filters.creatorId;
  return prisma.audioOverview.findMany({
    where,
    orderBy: { createdAt: "desc" },
  });
}

export async function saveAudioScript(audioOverviewId: string, data: {
  content: string;
  sections: Array<{
    heading: string;
    content: string;
    speaker?: string;
    citationIds?: string[];
    durationEstimate?: number;
  }>;
}) {
  const existing = await prisma.audioScript.findUnique({ where: { audioOverviewId } });
  if (existing) {
    await prisma.audioScriptSection.deleteMany({ where: { scriptId: existing.id } });
    return prisma.audioScript.update({
      where: { id: existing.id },
      data: {
        content: data.content,
        sections: {
          create: data.sections.map((s, i) => ({
            order: i,
            heading: s.heading,
            content: s.content,
            speaker: s.speaker,
            citationIds: s.citationIds ?? [],
            durationEstimate: s.durationEstimate,
          })),
        },
      },
      include: { sections: { orderBy: { order: "asc" } } },
    });
  }
  return prisma.audioScript.create({
    data: {
      audioOverviewId,
      content: data.content,
      sections: {
        create: data.sections.map((s, i) => ({
          order: i,
          heading: s.heading,
          content: s.content,
          speaker: s.speaker,
          citationIds: s.citationIds ?? [],
          durationEstimate: s.durationEstimate,
        })),
      },
    },
    include: { sections: { orderBy: { order: "asc" } } },
  });
}

export async function saveAudioChapters(audioOverviewId: string, chapters: Array<{
  title: string;
  startTime: number;
  endTime: number;
  description?: string;
}>) {
  await prisma.audioChapter.deleteMany({ where: { audioOverviewId } });
  return prisma.$transaction(
    chapters.map((c, i) =>
      prisma.audioChapter.create({
        data: {
          audioOverviewId,
          title: c.title,
          startTime: c.startTime,
          endTime: c.endTime,
          description: c.description,
          order: i,
        },
      })
    )
  );
}

export async function saveAudioAsset(audioOverviewId: string, data: {
  filePath: string;
  fileSize?: number;
  format?: string;
  duration?: number;
  provider?: string;
}) {
  return prisma.audioAsset.create({
    data: {
      audioOverviewId,
      filePath: data.filePath,
      fileSize: data.fileSize,
      format: data.format ?? "mp3",
      duration: data.duration,
      provider: data.provider,
    },
  });
}

export async function deleteAudioOverview(id: string) {
  return prisma.audioOverview.delete({ where: { id } });
}

// ── Video Overview ───────────────────────────────────────────────────────

export async function createVideoOverview(data: {
  notebookId: string;
  lessonId?: string;
  format?: string;
  orientation?: string;
  creatorId: string;
  title?: string;
}) {
  return prisma.videoOverview.create({
    data: {
      title: data.title,
      notebookId: data.notebookId,
      lessonId: data.lessonId,
      format: (data.format as any) ?? "STANDARD_LESSON",
      orientation: (data.orientation as any) ?? "LANDSCAPE",
      creatorId: data.creatorId,
    },
  });
}

export async function getVideoOverview(id: string) {
  return prisma.videoOverview.findUnique({
    where: { id },
    include: {
      storyboard: { include: { scenes: { orderBy: { order: "asc" } } } },
      asset: true,
      chapters: { orderBy: { order: "asc" } },
    },
  });
}

export async function listVideoOverviews(filters?: {
  notebookId?: string;
  lessonId?: string;
  creatorId?: string;
}) {
  const where: Record<string, unknown> = {};
  if (filters?.notebookId) where.notebookId = filters.notebookId;
  if (filters?.lessonId) where.lessonId = filters.lessonId;
  if (filters?.creatorId) where.creatorId = filters.creatorId;
  return prisma.videoOverview.findMany({
    where,
    orderBy: { createdAt: "desc" },
  });
}

export async function saveVideoStoryboard(videoOverviewId: string, data: {
  narrationScript?: string;
  scenes: Array<{
    sceneNumber: number;
    title: string;
    narration: string;
    onScreenText?: string;
    visualType?: string;
    duration?: number;
    citationIds?: string[];
  }>;
}) {
  const existing = await prisma.videoStoryboard.findUnique({ where: { videoOverviewId } });
  if (existing) {
    await prisma.videoScene.deleteMany({ where: { storyboardId: existing.id } });
    return prisma.videoStoryboard.update({
      where: { id: existing.id },
      data: {
        narrationScript: data.narrationScript,
        scenes: {
          create: data.scenes.map((s, i) => ({
            sceneNumber: s.sceneNumber,
            title: s.title,
            narration: s.narration,
            onScreenText: s.onScreenText,
            visualType: s.visualType,
            duration: s.duration,
            citationIds: s.citationIds ?? [],
            order: i,
          })),
        },
      },
      include: { scenes: { orderBy: { order: "asc" } } },
    });
  }
  return prisma.videoStoryboard.create({
    data: {
      videoOverviewId,
      narrationScript: data.narrationScript,
      scenes: {
        create: data.scenes.map((s, i) => ({
          sceneNumber: s.sceneNumber,
          title: s.title,
          narration: s.narration,
          onScreenText: s.onScreenText,
          visualType: s.visualType,
          duration: s.duration,
          citationIds: s.citationIds ?? [],
          order: i,
        })),
      },
    },
    include: { scenes: { orderBy: { order: "asc" } } },
  });
}

export async function saveVideoChapters(videoOverviewId: string, chapters: Array<{
  title: string;
  startTime: number;
  endTime: number;
  description?: string;
}>) {
  await prisma.videoChapter.deleteMany({ where: { videoOverviewId } });
  return prisma.$transaction(
    chapters.map((c, i) =>
      prisma.videoChapter.create({
        data: {
          videoOverviewId,
          title: c.title,
          startTime: c.startTime,
          endTime: c.endTime,
          description: c.description,
          order: i,
        },
      })
    )
  );
}

export async function saveVideoAsset(videoOverviewId: string, data: {
  filePath: string;
  fileSize?: number;
  format?: string;
  duration?: number;
  resolution?: string;
  provider?: string;
}) {
  return prisma.videoAsset.create({
    data: {
      videoOverviewId,
      filePath: data.filePath,
      fileSize: data.fileSize,
      format: data.format ?? "mp4",
      duration: data.duration,
      resolution: data.resolution,
      provider: data.provider,
    },
  });
}

export async function deleteVideoOverview(id: string) {
  return prisma.videoOverview.delete({ where: { id } });
}

// ── Student Analytics ────────────────────────────────────────────────────

export async function recordResourceView(data: {
  studentId: string;
  resourceId: string;
  resourceType: string;
}) {
  const existing = await prisma.resourceView.findFirst({
    where: { studentId: data.studentId, resourceId: data.resourceId },
  });
  if (existing) {
    return prisma.resourceView.update({
      where: { id: existing.id },
      data: { timeSpent: { increment: 1 }, lastViewedAt: new Date() },
    });
  }
  return prisma.resourceView.create({
    data: {
      studentId: data.studentId,
      resourceId: data.resourceId,
      resourceType: data.resourceType as any,
    },
  });
}

export async function getStudentProgress(studentId: string) {
  return prisma.resourceView.findMany({
    where: { studentId },
    orderBy: { lastViewedAt: "desc" },
  });
}
