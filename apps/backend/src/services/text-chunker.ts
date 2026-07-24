const CHUNK_SIZE = 800;
const CHUNK_OVERLAP = 200;

export interface TextChunk {
  text: string;
  index: number;
  startOffset: number;
  endOffset: number;
  pageNumber?: number;
}

export function chunkText(text: string, options?: { chunkSize?: number; overlap?: number }): TextChunk[] {
  const size = options?.chunkSize ?? CHUNK_SIZE;
  const overlap = options?.overlap ?? CHUNK_OVERLAP;
  const chunks: TextChunk[] = [];

  if (!text || !text.trim()) return chunks;

  const paragraphs = text.split(/\n\s*\n/);
  let currentChunk = "";
  let chunkIndex = 0;
  let charOffset = 0;

  for (const para of paragraphs) {
    const trimmed = para.trim();
    if (!trimmed) continue;

    if (currentChunk.length + trimmed.length + 2 > size && currentChunk.length > 0) {
      chunks.push({
        text: currentChunk.trim(),
        index: chunkIndex,
        startOffset: charOffset - currentChunk.length,
        endOffset: charOffset,
      });
      chunkIndex++;
      const words = currentChunk.split(/\s+/);
      const overlapWords = words.slice(-Math.floor(overlap / 6));
      currentChunk = overlapWords.join(" ") + "\n\n" + trimmed;
    } else {
      currentChunk = currentChunk ? currentChunk + "\n\n" + trimmed : trimmed;
    }
    charOffset += trimmed.length + 2;
  }

  if (currentChunk.trim()) {
    chunks.push({
      text: currentChunk.trim(),
      index: chunkIndex,
      startOffset: Math.max(0, charOffset - currentChunk.length),
      endOffset: charOffset,
    });
  }

  return chunks;
}
