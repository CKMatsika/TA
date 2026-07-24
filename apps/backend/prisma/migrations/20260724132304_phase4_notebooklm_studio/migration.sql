/*
  Warnings:

  - You are about to drop the column `citations` on the `GeneratedResource` table. All the data in the column will be lost.
  - You are about to drop the column `content` on the `GeneratedResource` table. All the data in the column will be lost.
  - You are about to drop the column `kind` on the `GeneratedResource` table. All the data in the column will be lost.
  - You are about to drop the column `sourceId` on the `GeneratedResource` table. All the data in the column will be lost.
  - Added the required column `creatorId` to the `GeneratedResource` table without a default value. This is not possible if the table is not empty.
  - Added the required column `resourceType` to the `GeneratedResource` table without a default value. This is not possible if the table is not empty.
  - Added the required column `updatedAt` to the `GeneratedResource` table without a default value. This is not possible if the table is not empty.

*/
-- CreateEnum
CREATE TYPE "UserRole" AS ENUM ('PLATFORM_ADMIN', 'SCHOOL_ADMIN', 'SUBJECT_SPECIALIST', 'TEACHER', 'STUDENT');

-- CreateEnum
CREATE TYPE "ResourceStatus" AS ENUM ('DRAFT', 'GENERATING', 'GENERATED', 'IN_REVIEW', 'CHANGES_REQUESTED', 'APPROVED', 'SCHEDULED', 'PUBLISHED', 'ARCHIVED', 'FAILED');

-- CreateEnum
CREATE TYPE "ReviewStatus" AS ENUM ('PENDING', 'APPROVED', 'CHANGES_REQUESTED', 'REJECTED');

-- CreateEnum
CREATE TYPE "PublicationStatus" AS ENUM ('NOT_PUBLISHED', 'PUBLISHED', 'ARCHIVED');

-- CreateEnum
CREATE TYPE "Visibility" AS ENUM ('PRIVATE', 'ORGANISATION', 'PUBLIC');

-- CreateEnum
CREATE TYPE "ResourceType" AS ENUM ('LESSON_SUMMARY', 'STUDY_GUIDE', 'FAQ', 'BRIEFING_DOCUMENT', 'REVISION_NOTES', 'FLASHCARD_DECK', 'QUIZ', 'MIND_MAP', 'AUDIO_OVERVIEW', 'VIDEO_OVERVIEW', 'EXAM_GUIDE', 'KEY_TERMS', 'MISCONCEPTIONS');

-- CreateEnum
CREATE TYPE "JobStatus" AS ENUM ('QUEUED', 'RETRIEVING_SOURCES', 'GENERATING', 'VALIDATING', 'SAVING', 'RENDERING', 'AWAITING_REVIEW', 'COMPLETE', 'FAILED', 'CANCELLED');

-- CreateEnum
CREATE TYPE "FlashcardType" AS ENUM ('TERM_DEFINITION', 'QUESTION_ANSWER', 'FILL_IN_THE_BLANK', 'TRUE_FALSE', 'FORMULA', 'IMAGE', 'AUDIO', 'TIMELINE', 'EXAMPLE');

-- CreateEnum
CREATE TYPE "QuestionType" AS ENUM ('MULTIPLE_CHOICE', 'MULTIPLE_RESPONSE', 'TRUE_FALSE', 'FILL_IN_THE_BLANK', 'MATCHING', 'ORDERING', 'SHORT_ANSWER', 'ESSAY', 'CALCULATION', 'IMAGE_BASED', 'AUDIO_BASED', 'COMPREHENSION', 'STRUCTURED_EXAM');

-- CreateEnum
CREATE TYPE "AudioFormat" AS ENUM ('SINGLE_NARRATOR', 'TWO_HOST_DISCUSSION', 'REVISION_MODE', 'EXAM_PREPARATION', 'YOUNG_LEARNER', 'STORYTELLING');

-- CreateEnum
CREATE TYPE "AudioDurationTarget" AS ENUM ('SHORT', 'STANDARD', 'DETAILED');

-- CreateEnum
CREATE TYPE "VideoMode" AS ENUM ('SHORT_OVERVIEW', 'STANDARD_LESSON', 'DETAILED_LESSON', 'EXAM_REVISION');

-- CreateEnum
CREATE TYPE "VideoOrientation" AS ENUM ('LANDSCAPE', 'PORTRAIT');

-- DropForeignKey
ALTER TABLE "GeneratedResource" DROP CONSTRAINT "GeneratedResource_sourceId_fkey";

-- AlterTable
ALTER TABLE "GeneratedResource" DROP COLUMN "citations",
DROP COLUMN "content",
DROP COLUMN "kind",
DROP COLUMN "sourceId",
ADD COLUMN     "aiModel" TEXT,
ADD COLUMN     "aiProvider" TEXT,
ADD COLUMN     "approvedAt" TIMESTAMP(3),
ADD COLUMN     "approvedById" TEXT,
ADD COLUMN     "archivedAt" TIMESTAMP(3),
ADD COLUMN     "autoPublish" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "contentJson" TEXT NOT NULL DEFAULT '{}',
ADD COLUMN     "creatorId" TEXT NOT NULL,
ADD COLUMN     "description" TEXT,
ADD COLUMN     "errorDetails" TEXT,
ADD COLUMN     "estimatedCost" DOUBLE PRECISION NOT NULL DEFAULT 0,
ADD COLUMN     "generationJobId" TEXT,
ADD COLUMN     "generationParams" TEXT DEFAULT '{}',
ADD COLUMN     "language" TEXT NOT NULL DEFAULT 'en',
ADD COLUMN     "lessonId" TEXT,
ADD COLUMN     "organisationId" TEXT,
ADD COLUMN     "plainText" TEXT,
ADD COLUMN     "promptVersion" TEXT,
ADD COLUMN     "publicationStatus" "PublicationStatus" NOT NULL DEFAULT 'NOT_PUBLISHED',
ADD COLUMN     "publishedAt" TIMESTAMP(3),
ADD COLUMN     "resourceType" "ResourceType" NOT NULL,
ADD COLUMN     "reviewStatus" "ReviewStatus" NOT NULL DEFAULT 'PENDING',
ADD COLUMN     "reviewerId" TEXT,
ADD COLUMN     "schoolId" TEXT,
ADD COLUMN     "status" "ResourceStatus" NOT NULL DEFAULT 'DRAFT',
ADD COLUMN     "subjectId" TEXT,
ADD COLUMN     "tokenInput" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "tokenOutput" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "topicId" TEXT,
ADD COLUMN     "updatedAt" TIMESTAMP(3) NOT NULL,
ADD COLUMN     "version" INTEGER NOT NULL DEFAULT 1,
ADD COLUMN     "visibility" "Visibility" NOT NULL DEFAULT 'PRIVATE';

-- AlterTable
ALTER TABLE "Teacher" ADD COLUMN     "role" "UserRole" NOT NULL DEFAULT 'TEACHER';

-- DropEnum
DROP TYPE "ResourceKind";

-- CreateTable
CREATE TABLE "GeneratedResourceVersion" (
    "id" TEXT NOT NULL,
    "resourceId" TEXT NOT NULL,
    "version" INTEGER NOT NULL,
    "contentJson" TEXT NOT NULL,
    "plainText" TEXT,
    "title" TEXT NOT NULL,
    "changedById" TEXT NOT NULL,
    "changeNote" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "GeneratedResourceVersion_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ResourceCitation" (
    "id" TEXT NOT NULL,
    "resourceId" TEXT NOT NULL,
    "sourceId" TEXT NOT NULL,
    "sourceChunkId" TEXT,
    "excerpt" TEXT NOT NULL,
    "pageNumber" INTEGER,
    "paragraph" INTEGER,
    "section" TEXT,
    "confidence" DOUBLE PRECISION,

    CONSTRAINT "ResourceCitation_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "GeneratedResourceSource" (
    "id" TEXT NOT NULL,
    "resourceId" TEXT NOT NULL,
    "sourceId" TEXT NOT NULL,
    "chunkCount" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "GeneratedResourceSource_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ContentReview" (
    "id" TEXT NOT NULL,
    "resourceId" TEXT NOT NULL,
    "reviewerId" TEXT NOT NULL,
    "status" "ReviewStatus" NOT NULL,
    "comment" TEXT,
    "sectionRef" TEXT,
    "citationRef" TEXT,
    "resolved" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ContentReview_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PublicationRecord" (
    "id" TEXT NOT NULL,
    "resourceId" TEXT NOT NULL,
    "publishedById" TEXT NOT NULL,
    "publishedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "version" INTEGER NOT NULL,
    "notes" TEXT,

    CONSTRAINT "PublicationRecord_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ResourceAttachment" (
    "id" TEXT NOT NULL,
    "resourceId" TEXT NOT NULL,
    "fileName" TEXT NOT NULL,
    "filePath" TEXT NOT NULL,
    "mimeType" TEXT NOT NULL,
    "fileSize" INTEGER,
    "attachmentType" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ResourceAttachment_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "GenerationJob" (
    "id" TEXT NOT NULL,
    "organisationId" TEXT,
    "userId" TEXT NOT NULL,
    "resourceId" TEXT,
    "resourceType" "ResourceType" NOT NULL,
    "notebookId" TEXT,
    "status" "JobStatus" NOT NULL DEFAULT 'QUEUED',
    "progress" INTEGER NOT NULL DEFAULT 0,
    "stage" TEXT,
    "error" TEXT,
    "errorDetails" TEXT,
    "retryCount" INTEGER NOT NULL DEFAULT 0,
    "maxRetries" INTEGER NOT NULL DEFAULT 3,
    "lastAttemptAt" TIMESTAMP(3),
    "provider" TEXT,
    "model" TEXT,
    "tokenInput" INTEGER NOT NULL DEFAULT 0,
    "tokenOutput" INTEGER NOT NULL DEFAULT 0,
    "estimatedCost" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "params" TEXT DEFAULT '{}',
    "resultJson" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "completedAt" TIMESTAMP(3),

    CONSTRAINT "GenerationJob_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "GenerationJobEvent" (
    "id" TEXT NOT NULL,
    "jobId" TEXT NOT NULL,
    "stage" TEXT NOT NULL,
    "message" TEXT,
    "metadata" TEXT DEFAULT '{}',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "GenerationJobEvent_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PromptTemplate" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "resourceType" "ResourceType" NOT NULL,
    "educationLevel" TEXT,
    "gradeOrForm" TEXT,
    "subject" TEXT,
    "language" TEXT NOT NULL DEFAULT 'en',
    "ageGroup" TEXT,
    "difficulty" TEXT,
    "tone" TEXT NOT NULL DEFAULT 'educational',
    "systemInstructions" TEXT NOT NULL,
    "userPromptTemplate" TEXT NOT NULL,
    "outputSchema" TEXT DEFAULT '{}',
    "version" INTEGER NOT NULL DEFAULT 1,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "isPlatformDefault" BOOLEAN NOT NULL DEFAULT false,
    "organisationId" TEXT,
    "createdById" TEXT NOT NULL,
    "approvedById" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "PromptTemplate_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "FlashcardDeck" (
    "id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT,
    "notebookId" TEXT,
    "lessonId" TEXT,
    "topicId" TEXT,
    "subjectId" TEXT,
    "gradeOrForm" TEXT,
    "language" TEXT NOT NULL DEFAULT 'en',
    "status" "ResourceStatus" NOT NULL DEFAULT 'DRAFT',
    "visibility" "Visibility" NOT NULL DEFAULT 'PRIVATE',
    "creatorId" TEXT NOT NULL,
    "version" INTEGER NOT NULL DEFAULT 1,
    "estimatedStudyTime" INTEGER,
    "cardCount" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "FlashcardDeck_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Flashcard" (
    "id" TEXT NOT NULL,
    "deckId" TEXT NOT NULL,
    "type" "FlashcardType" NOT NULL DEFAULT 'TERM_DEFINITION',
    "front" TEXT NOT NULL,
    "back" TEXT NOT NULL,
    "hint" TEXT,
    "explanation" TEXT,
    "difficulty" "DifficultyLevel" NOT NULL DEFAULT 'MEDIUM',
    "tags" TEXT[],
    "sourceId" TEXT,
    "chunkId" TEXT,
    "position" INTEGER NOT NULL DEFAULT 0,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Flashcard_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "FlashcardReview" (
    "id" TEXT NOT NULL,
    "studentId" TEXT NOT NULL,
    "cardId" TEXT NOT NULL,
    "deckId" TEXT NOT NULL,
    "rating" INTEGER NOT NULL,
    "stability" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "difficulty" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "interval" INTEGER NOT NULL DEFAULT 0,
    "nextReview" TIMESTAMP(3) NOT NULL,
    "reviewCount" INTEGER NOT NULL DEFAULT 0,
    "correctCount" INTEGER NOT NULL DEFAULT 0,
    "incorrectCount" INTEGER NOT NULL DEFAULT 0,
    "masteryStatus" TEXT NOT NULL DEFAULT 'new',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "FlashcardReview_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Quiz" (
    "id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT,
    "notebookId" TEXT,
    "lessonId" TEXT,
    "topicId" TEXT,
    "subjectId" TEXT,
    "gradeOrForm" TEXT,
    "language" TEXT NOT NULL DEFAULT 'en',
    "status" "ResourceStatus" NOT NULL DEFAULT 'DRAFT',
    "visibility" "Visibility" NOT NULL DEFAULT 'PRIVATE',
    "creatorId" TEXT NOT NULL,
    "version" INTEGER NOT NULL DEFAULT 1,
    "totalMarks" INTEGER NOT NULL DEFAULT 0,
    "duration" INTEGER,
    "isPractice" BOOLEAN NOT NULL DEFAULT false,
    "isZimsec" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Quiz_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Question" (
    "id" TEXT NOT NULL,
    "quizId" TEXT NOT NULL,
    "type" "QuestionType" NOT NULL DEFAULT 'MULTIPLE_CHOICE',
    "text" TEXT NOT NULL,
    "instructions" TEXT,
    "options" TEXT DEFAULT '[]',
    "correctAnswer" TEXT NOT NULL,
    "explanation" TEXT,
    "marks" INTEGER NOT NULL DEFAULT 1,
    "difficulty" "DifficultyLevel" NOT NULL DEFAULT 'MEDIUM',
    "cognitiveLevel" TEXT,
    "topicId" TEXT,
    "learningObjectiveId" TEXT,
    "competencyId" TEXT,
    "sourceId" TEXT,
    "chunkId" TEXT,
    "markingGuide" TEXT,
    "rubric" TEXT,
    "estimatedTime" INTEGER,
    "isZimsec" BOOLEAN NOT NULL DEFAULT false,
    "position" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Question_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "QuizAttempt" (
    "id" TEXT NOT NULL,
    "quizId" TEXT NOT NULL,
    "studentId" TEXT NOT NULL,
    "startTime" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "endTime" TIMESTAMP(3),
    "answers" TEXT NOT NULL DEFAULT '{}',
    "score" DOUBLE PRECISION,
    "percentage" DOUBLE PRECISION,
    "feedback" TEXT,
    "completionState" TEXT NOT NULL DEFAULT 'in_progress',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "QuizAttempt_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "MindMap" (
    "id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT,
    "notebookId" TEXT,
    "lessonId" TEXT,
    "contentJson" TEXT NOT NULL DEFAULT '{}',
    "status" "ResourceStatus" NOT NULL DEFAULT 'DRAFT',
    "creatorId" TEXT NOT NULL,
    "version" INTEGER NOT NULL DEFAULT 1,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "MindMap_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AudioOverview" (
    "id" TEXT NOT NULL,
    "title" TEXT,
    "notebookId" TEXT NOT NULL,
    "lessonId" TEXT,
    "format" "AudioFormat" NOT NULL DEFAULT 'SINGLE_NARRATOR',
    "language" TEXT NOT NULL DEFAULT 'en',
    "durationTarget" "AudioDurationTarget" NOT NULL DEFAULT 'STANDARD',
    "status" "ResourceStatus" NOT NULL DEFAULT 'DRAFT',
    "creatorId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "AudioOverview_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AudioScript" (
    "id" TEXT NOT NULL,
    "audioOverviewId" TEXT NOT NULL,
    "content" TEXT NOT NULL,
    "approvedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "AudioScript_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AudioScriptSection" (
    "id" TEXT NOT NULL,
    "scriptId" TEXT NOT NULL,
    "order" INTEGER NOT NULL,
    "heading" TEXT NOT NULL,
    "content" TEXT NOT NULL,
    "citationIds" TEXT[],
    "speaker" TEXT,
    "durationEstimate" INTEGER,

    CONSTRAINT "AudioScriptSection_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AudioAsset" (
    "id" TEXT NOT NULL,
    "audioOverviewId" TEXT NOT NULL,
    "filePath" TEXT NOT NULL,
    "fileSize" INTEGER,
    "format" TEXT NOT NULL DEFAULT 'mp3',
    "duration" DOUBLE PRECISION,
    "provider" TEXT,
    "status" TEXT NOT NULL DEFAULT 'generated',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "AudioAsset_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AudioTranscript" (
    "id" TEXT NOT NULL,
    "audioOverviewId" TEXT NOT NULL,
    "fullText" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "AudioTranscript_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AudioTranscriptSegment" (
    "id" TEXT NOT NULL,
    "transcriptId" TEXT NOT NULL,
    "startTime" DOUBLE PRECISION NOT NULL,
    "endTime" DOUBLE PRECISION NOT NULL,
    "text" TEXT NOT NULL,
    "speaker" TEXT,

    CONSTRAINT "AudioTranscriptSegment_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AudioChapter" (
    "id" TEXT NOT NULL,
    "audioOverviewId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "startTime" DOUBLE PRECISION NOT NULL,
    "endTime" DOUBLE PRECISION NOT NULL,
    "description" TEXT,
    "order" INTEGER NOT NULL,

    CONSTRAINT "AudioChapter_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "VideoOverview" (
    "id" TEXT NOT NULL,
    "title" TEXT,
    "notebookId" TEXT NOT NULL,
    "lessonId" TEXT,
    "format" "VideoMode" NOT NULL DEFAULT 'STANDARD_LESSON',
    "orientation" "VideoOrientation" NOT NULL DEFAULT 'LANDSCAPE',
    "status" "ResourceStatus" NOT NULL DEFAULT 'DRAFT',
    "creatorId" TEXT NOT NULL,
    "transcript" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "VideoOverview_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "VideoStoryboard" (
    "id" TEXT NOT NULL,
    "videoOverviewId" TEXT NOT NULL,
    "narrationScript" TEXT,
    "approvedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "VideoStoryboard_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "VideoScene" (
    "id" TEXT NOT NULL,
    "storyboardId" TEXT NOT NULL,
    "sceneNumber" INTEGER NOT NULL,
    "title" TEXT NOT NULL,
    "narration" TEXT NOT NULL,
    "onScreenText" TEXT,
    "visualType" TEXT,
    "visualAsset" TEXT,
    "duration" DOUBLE PRECISION,
    "transition" TEXT,
    "citationIds" TEXT[],
    "order" INTEGER NOT NULL,

    CONSTRAINT "VideoScene_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "VideoAsset" (
    "id" TEXT NOT NULL,
    "videoOverviewId" TEXT NOT NULL,
    "filePath" TEXT NOT NULL,
    "fileSize" INTEGER,
    "format" TEXT NOT NULL DEFAULT 'mp4',
    "duration" DOUBLE PRECISION,
    "resolution" TEXT,
    "status" TEXT NOT NULL DEFAULT 'generated',
    "provider" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "VideoAsset_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "VideoChapter" (
    "id" TEXT NOT NULL,
    "videoOverviewId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "startTime" DOUBLE PRECISION NOT NULL,
    "endTime" DOUBLE PRECISION NOT NULL,
    "description" TEXT,
    "order" INTEGER NOT NULL,

    CONSTRAINT "VideoChapter_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AuditLog" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "action" TEXT NOT NULL,
    "entityType" TEXT NOT NULL,
    "entityId" TEXT,
    "details" TEXT DEFAULT '{}',
    "ipAddress" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "AuditLog_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ResourceView" (
    "id" TEXT NOT NULL,
    "studentId" TEXT NOT NULL,
    "resourceId" TEXT NOT NULL,
    "resourceType" "ResourceType" NOT NULL,
    "timeSpent" INTEGER NOT NULL DEFAULT 0,
    "completed" BOOLEAN NOT NULL DEFAULT false,
    "openedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "lastViewedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ResourceView_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "StudySession" (
    "id" TEXT NOT NULL,
    "studentId" TEXT NOT NULL,
    "sessionId" TEXT NOT NULL,
    "sessionType" TEXT NOT NULL,
    "startTime" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "endTime" TIMESTAMP(3),
    "metadata" TEXT DEFAULT '{}',

    CONSTRAINT "StudySession_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "PublicationRecord_resourceId_key" ON "PublicationRecord"("resourceId");

-- CreateIndex
CREATE UNIQUE INDEX "PromptTemplate_resourceType_version_organisationId_key" ON "PromptTemplate"("resourceType", "version", "organisationId");

-- CreateIndex
CREATE UNIQUE INDEX "FlashcardReview_studentId_cardId_key" ON "FlashcardReview"("studentId", "cardId");

-- CreateIndex
CREATE UNIQUE INDEX "AudioScript_audioOverviewId_key" ON "AudioScript"("audioOverviewId");

-- CreateIndex
CREATE UNIQUE INDEX "AudioAsset_audioOverviewId_key" ON "AudioAsset"("audioOverviewId");

-- CreateIndex
CREATE UNIQUE INDEX "AudioTranscript_audioOverviewId_key" ON "AudioTranscript"("audioOverviewId");

-- CreateIndex
CREATE UNIQUE INDEX "VideoStoryboard_videoOverviewId_key" ON "VideoStoryboard"("videoOverviewId");

-- CreateIndex
CREATE UNIQUE INDEX "VideoAsset_videoOverviewId_key" ON "VideoAsset"("videoOverviewId");

-- AddForeignKey
ALTER TABLE "GeneratedResource" ADD CONSTRAINT "GeneratedResource_creatorId_fkey" FOREIGN KEY ("creatorId") REFERENCES "Teacher"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "GeneratedResource" ADD CONSTRAINT "GeneratedResource_reviewerId_fkey" FOREIGN KEY ("reviewerId") REFERENCES "Teacher"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "GeneratedResource" ADD CONSTRAINT "GeneratedResource_approvedById_fkey" FOREIGN KEY ("approvedById") REFERENCES "Teacher"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "GeneratedResourceVersion" ADD CONSTRAINT "GeneratedResourceVersion_resourceId_fkey" FOREIGN KEY ("resourceId") REFERENCES "GeneratedResource"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ResourceCitation" ADD CONSTRAINT "ResourceCitation_resourceId_fkey" FOREIGN KEY ("resourceId") REFERENCES "GeneratedResource"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ResourceCitation" ADD CONSTRAINT "ResourceCitation_sourceChunkId_fkey" FOREIGN KEY ("sourceChunkId") REFERENCES "SourceChunk"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "GeneratedResourceSource" ADD CONSTRAINT "GeneratedResourceSource_resourceId_fkey" FOREIGN KEY ("resourceId") REFERENCES "GeneratedResource"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "GeneratedResourceSource" ADD CONSTRAINT "GeneratedResourceSource_sourceId_fkey" FOREIGN KEY ("sourceId") REFERENCES "Source"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ContentReview" ADD CONSTRAINT "ContentReview_resourceId_fkey" FOREIGN KEY ("resourceId") REFERENCES "GeneratedResource"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PublicationRecord" ADD CONSTRAINT "PublicationRecord_resourceId_fkey" FOREIGN KEY ("resourceId") REFERENCES "GeneratedResource"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ResourceAttachment" ADD CONSTRAINT "ResourceAttachment_resourceId_fkey" FOREIGN KEY ("resourceId") REFERENCES "GeneratedResource"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "GenerationJob" ADD CONSTRAINT "GenerationJob_userId_fkey" FOREIGN KEY ("userId") REFERENCES "Teacher"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "GenerationJobEvent" ADD CONSTRAINT "GenerationJobEvent_jobId_fkey" FOREIGN KEY ("jobId") REFERENCES "GenerationJob"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PromptTemplate" ADD CONSTRAINT "PromptTemplate_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "Teacher"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PromptTemplate" ADD CONSTRAINT "PromptTemplate_approvedById_fkey" FOREIGN KEY ("approvedById") REFERENCES "Teacher"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FlashcardDeck" ADD CONSTRAINT "FlashcardDeck_notebookId_fkey" FOREIGN KEY ("notebookId") REFERENCES "Notebook"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FlashcardDeck" ADD CONSTRAINT "FlashcardDeck_creatorId_fkey" FOREIGN KEY ("creatorId") REFERENCES "Teacher"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Flashcard" ADD CONSTRAINT "Flashcard_deckId_fkey" FOREIGN KEY ("deckId") REFERENCES "FlashcardDeck"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FlashcardReview" ADD CONSTRAINT "FlashcardReview_studentId_fkey" FOREIGN KEY ("studentId") REFERENCES "Student"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FlashcardReview" ADD CONSTRAINT "FlashcardReview_cardId_fkey" FOREIGN KEY ("cardId") REFERENCES "Flashcard"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FlashcardReview" ADD CONSTRAINT "FlashcardReview_deckId_fkey" FOREIGN KEY ("deckId") REFERENCES "FlashcardDeck"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Quiz" ADD CONSTRAINT "Quiz_notebookId_fkey" FOREIGN KEY ("notebookId") REFERENCES "Notebook"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Quiz" ADD CONSTRAINT "Quiz_creatorId_fkey" FOREIGN KEY ("creatorId") REFERENCES "Teacher"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Question" ADD CONSTRAINT "Question_quizId_fkey" FOREIGN KEY ("quizId") REFERENCES "Quiz"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "QuizAttempt" ADD CONSTRAINT "QuizAttempt_quizId_fkey" FOREIGN KEY ("quizId") REFERENCES "Quiz"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "QuizAttempt" ADD CONSTRAINT "QuizAttempt_studentId_fkey" FOREIGN KEY ("studentId") REFERENCES "Student"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MindMap" ADD CONSTRAINT "MindMap_notebookId_fkey" FOREIGN KEY ("notebookId") REFERENCES "Notebook"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AudioOverview" ADD CONSTRAINT "AudioOverview_notebookId_fkey" FOREIGN KEY ("notebookId") REFERENCES "Notebook"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AudioScript" ADD CONSTRAINT "AudioScript_audioOverviewId_fkey" FOREIGN KEY ("audioOverviewId") REFERENCES "AudioOverview"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AudioScriptSection" ADD CONSTRAINT "AudioScriptSection_scriptId_fkey" FOREIGN KEY ("scriptId") REFERENCES "AudioScript"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AudioAsset" ADD CONSTRAINT "AudioAsset_audioOverviewId_fkey" FOREIGN KEY ("audioOverviewId") REFERENCES "AudioOverview"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AudioTranscript" ADD CONSTRAINT "AudioTranscript_audioOverviewId_fkey" FOREIGN KEY ("audioOverviewId") REFERENCES "AudioOverview"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AudioTranscriptSegment" ADD CONSTRAINT "AudioTranscriptSegment_transcriptId_fkey" FOREIGN KEY ("transcriptId") REFERENCES "AudioTranscript"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AudioChapter" ADD CONSTRAINT "AudioChapter_audioOverviewId_fkey" FOREIGN KEY ("audioOverviewId") REFERENCES "AudioOverview"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "VideoOverview" ADD CONSTRAINT "VideoOverview_notebookId_fkey" FOREIGN KEY ("notebookId") REFERENCES "Notebook"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "VideoStoryboard" ADD CONSTRAINT "VideoStoryboard_videoOverviewId_fkey" FOREIGN KEY ("videoOverviewId") REFERENCES "VideoOverview"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "VideoScene" ADD CONSTRAINT "VideoScene_storyboardId_fkey" FOREIGN KEY ("storyboardId") REFERENCES "VideoStoryboard"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "VideoAsset" ADD CONSTRAINT "VideoAsset_videoOverviewId_fkey" FOREIGN KEY ("videoOverviewId") REFERENCES "VideoOverview"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "VideoChapter" ADD CONSTRAINT "VideoChapter_videoOverviewId_fkey" FOREIGN KEY ("videoOverviewId") REFERENCES "VideoOverview"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AuditLog" ADD CONSTRAINT "AuditLog_userId_fkey" FOREIGN KEY ("userId") REFERENCES "Teacher"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ResourceView" ADD CONSTRAINT "ResourceView_studentId_fkey" FOREIGN KEY ("studentId") REFERENCES "Student"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StudySession" ADD CONSTRAINT "StudySession_studentId_fkey" FOREIGN KEY ("studentId") REFERENCES "Student"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
