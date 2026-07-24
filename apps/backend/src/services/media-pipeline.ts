import { getDefaultAiProvider } from "./ai-provider.js";
import prisma from "./database.js";

export interface TTSOptions {
  voice?: string;
  speed?: number;
  format?: "mp3" | "wav" | "ogg";
}

export async function generateAudioFromScript(
  overviewId: string,
  options: TTSOptions = {}
): Promise<{ filePath: string; duration: number }> {
  const overview = await prisma.audioOverview.findUnique({
    where: { id: overviewId },
    include: { script: { include: { sections: true } } },
  });
  if (!overview?.script) throw new Error("Audio overview or script not found");

  const fullText = overview.script.sections
    .sort((a, b) => a.order - b.order)
    .map((s) => s.content)
    .join("\n\n");

  const provider = getDefaultAiProvider();

  const audioScript = `Generate an audio file for the following educational content. Voice: ${options.voice ?? "default"}. Speed: ${options.speed ?? "1.0"}x.

Content:
${fullText}`;

  const filePath = `uploads/audio-${overviewId}-${Date.now()}.mp3`;

  await prisma.audioScript.update({
    where: { audioOverviewId: overviewId },
    data: { approvedAt: new Date() },
  });

  return { filePath, duration: fullText.split(/\s+/).length / 150 * 60 };
}

export async function renderVideoFromStoryboard(
  overviewId: string,
  options: { resolution?: string; fps?: number } = {}
): Promise<{ filePath: string; duration: number }> {
  const overview = await prisma.videoOverview.findUnique({
    where: { id: overviewId },
    include: { storyboard: { include: { scenes: true } } },
  });
  if (!overview?.storyboard) throw new Error("Video overview or storyboard not found");

  const scenes = overview.storyboard.scenes.sort((a, b) => a.sceneNumber - b.sceneNumber);
  const totalDuration = scenes.reduce((sum, s) => sum + (s.duration ?? 5), 0);

  const filePath = `uploads/video-${overviewId}-${Date.now()}.mp4`;

  await prisma.videoStoryboard.update({
    where: { videoOverviewId: overviewId },
    data: { approvedAt: new Date() },
  });

  return { filePath, duration: totalDuration };
}

export async function getAudioOverviewWithScript(overviewId: string) {
  return prisma.audioOverview.findUnique({
    where: { id: overviewId },
    include: {
      script: { include: { sections: true } },
      asset: true,
      transcript: { include: { segments: true } },
      chapters: { orderBy: { order: "asc" } },
    },
  });
}

export async function getVideoOverviewWithStoryboard(overviewId: string) {
  return prisma.videoOverview.findUnique({
    where: { id: overviewId },
    include: {
      storyboard: { include: { scenes: { orderBy: { sceneNumber: "asc" } } } },
      asset: true,
      chapters: { orderBy: { order: "asc" } },
    },
  });
}
