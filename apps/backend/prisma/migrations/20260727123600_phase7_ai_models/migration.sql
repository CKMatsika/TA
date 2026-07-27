-- CreateTable
CREATE TABLE "AIProviderConfig" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "providerType" TEXT NOT NULL,
    "displayName" TEXT NOT NULL,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "priority" INTEGER NOT NULL DEFAULT 0,
    "capabilities" TEXT[],
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "AIProviderConfig_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AIModelConfig" (
    "id" TEXT NOT NULL,
    "providerId" TEXT NOT NULL,
    "modelId" TEXT NOT NULL,
    "displayName" TEXT NOT NULL,
    "capabilities" TEXT[],
    "maxTokens" INTEGER NOT NULL DEFAULT 4096,
    "maxInputTokens" INTEGER NOT NULL DEFAULT 128000,
    "costPer1KInput" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "costPer1KOutput" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "isFallback" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "AIModelConfig_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AIRequestLog" (
    "id" TEXT NOT NULL,
    "traceId" TEXT NOT NULL,
    "userId" TEXT,
    "userRole" TEXT,
    "studentId" TEXT,
    "householdId" TEXT,
    "feature" TEXT NOT NULL,
    "provider" TEXT NOT NULL,
    "model" TEXT NOT NULL,
    "endpoint" TEXT,
    "inputTokens" INTEGER NOT NULL DEFAULT 0,
    "outputTokens" INTEGER NOT NULL DEFAULT 0,
    "estimatedCost" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "durationMs" INTEGER NOT NULL DEFAULT 0,
    "status" TEXT NOT NULL,
    "errorCode" TEXT,
    "errorMessage" TEXT,
    "inputHash" TEXT,
    "safetyFlagged" BOOLEAN NOT NULL DEFAULT false,
    "moderationAction" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "AIRequestLog_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AIUsageRecord" (
    "id" TEXT NOT NULL,
    "date" TIMESTAMP(3) NOT NULL,
    "userId" TEXT,
    "studentId" TEXT,
    "householdId" TEXT,
    "feature" TEXT NOT NULL,
    "provider" TEXT NOT NULL,
    "model" TEXT NOT NULL,
    "requestCount" INTEGER NOT NULL DEFAULT 0,
    "totalInputTokens" INTEGER NOT NULL DEFAULT 0,
    "totalOutputTokens" INTEGER NOT NULL DEFAULT 0,
    "estimatedCost" DOUBLE PRECISION NOT NULL DEFAULT 0,

    CONSTRAINT "AIUsageRecord_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AIUsageLimit" (
    "id" TEXT NOT NULL,
    "scope" TEXT NOT NULL,
    "scopeId" TEXT,
    "feature" TEXT NOT NULL,
    "limitType" TEXT NOT NULL,
    "maxValue" DOUBLE PRECISION NOT NULL,
    "currentValue" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "resetAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "AIUsageLimit_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "TutorConversation" (
    "id" TEXT NOT NULL,
    "studentId" TEXT NOT NULL,
    "title" TEXT,
    "source" TEXT NOT NULL,
    "sourceId" TEXT,
    "subjectId" TEXT,
    "levelId" TEXT,
    "curriculumId" TEXT,
    "mode" TEXT NOT NULL DEFAULT 'explain',
    "explanationStyle" TEXT DEFAULT 'simple',
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "messageCount" INTEGER NOT NULL DEFAULT 0,
    "tokenInputTotal" INTEGER NOT NULL DEFAULT 0,
    "tokenOutputTotal" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "TutorConversation_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "TutorMessage" (
    "id" TEXT NOT NULL,
    "conversationId" TEXT NOT NULL,
    "role" TEXT NOT NULL,
    "content" TEXT NOT NULL,
    "citations" TEXT DEFAULT '[]',
    "contentType" TEXT NOT NULL DEFAULT 'text',
    "metadata" TEXT DEFAULT '{}',
    "parentVisible" BOOLEAN NOT NULL DEFAULT false,
    "safetyChecked" BOOLEAN NOT NULL DEFAULT false,
    "safetyAction" TEXT,
    "tokenInput" INTEGER NOT NULL DEFAULT 0,
    "tokenOutput" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "TutorMessage_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "TutorContext" (
    "id" TEXT NOT NULL,
    "conversationId" TEXT NOT NULL,
    "curriculumContext" TEXT DEFAULT '{}',
    "lessonContext" TEXT DEFAULT '{}',
    "studentProfile" TEXT DEFAULT '{}',
    "masterySnapshot" TEXT DEFAULT '{}',
    "retrievedSources" TEXT DEFAULT '[]',
    "activeMemoryIds" TEXT DEFAULT '[]',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "TutorContext_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "TutorMemory" (
    "id" TEXT NOT NULL,
    "conversationId" TEXT NOT NULL,
    "sessionSummary" TEXT,
    "studentGoals" TEXT DEFAULT '[]',
    "preferences" TEXT DEFAULT '{}',
    "masteredTopics" TEXT DEFAULT '[]',
    "weakAreas" TEXT DEFAULT '[]',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "TutorMemory_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "TutorSessionSummary" (
    "id" TEXT NOT NULL,
    "conversationId" TEXT NOT NULL,
    "summary" TEXT NOT NULL,
    "keyConcepts" TEXT DEFAULT '[]',
    "studentQuestions" TEXT DEFAULT '[]',
    "topicsCovered" TEXT DEFAULT '[]',
    "misconceptions" TEXT DEFAULT '[]',
    "recommendedFollowup" TEXT DEFAULT '[]',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "TutorSessionSummary_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PracticeQuestion" (
    "id" TEXT NOT NULL,
    "studentId" TEXT NOT NULL,
    "curriculumId" TEXT,
    "levelId" TEXT,
    "subjectId" TEXT,
    "topicId" TEXT,
    "objectiveId" TEXT,
    "questionType" TEXT NOT NULL,
    "difficulty" TEXT NOT NULL,
    "questionText" TEXT NOT NULL,
    "options" TEXT DEFAULT '[]',
    "correctAnswer" TEXT NOT NULL,
    "explanation" TEXT NOT NULL,
    "distractorRationale" TEXT DEFAULT '{}',
    "sourceIds" TEXT DEFAULT '[]',
    "isAiGenerated" BOOLEAN NOT NULL DEFAULT true,
    "validationStatus" TEXT NOT NULL DEFAULT 'PENDING',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "PracticeQuestion_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PracticeAttempt" (
    "id" TEXT NOT NULL,
    "questionId" TEXT NOT NULL,
    "studentId" TEXT NOT NULL,
    "studentAnswer" TEXT NOT NULL,
    "isCorrect" BOOLEAN NOT NULL,
    "responseTimeMs" INTEGER,
    "hintsUsed" INTEGER NOT NULL DEFAULT 0,
    "confidence" TEXT,
    "feedback" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "PracticeAttempt_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AdaptiveDifficultyState" (
    "id" TEXT NOT NULL,
    "studentId" TEXT NOT NULL,
    "subjectId" TEXT,
    "currentBand" TEXT NOT NULL DEFAULT 'DEVELOPING',
    "currentScore" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "totalQuestions" INTEGER NOT NULL DEFAULT 0,
    "correctQuestions" INTEGER NOT NULL DEFAULT 0,
    "recentScores" TEXT DEFAULT '[]',
    "weakObjectiveIds" TEXT DEFAULT '[]',
    "lastUpdated" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "AdaptiveDifficultyState_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "RevisionPlan" (
    "id" TEXT NOT NULL,
    "studentId" TEXT NOT NULL,
    "title" TEXT NOT NULL DEFAULT 'Revision Plan',
    "type" TEXT NOT NULL DEFAULT 'auto',
    "dailyGoalMinutes" INTEGER NOT NULL DEFAULT 60,
    "startDate" TIMESTAMP(3) NOT NULL,
    "endDate" TIMESTAMP(3),
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "RevisionPlan_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "RevisionPlanItem" (
    "id" TEXT NOT NULL,
    "planId" TEXT NOT NULL,
    "date" TIMESTAMP(3) NOT NULL,
    "subjectId" TEXT,
    "topicId" TEXT,
    "lessonId" TEXT,
    "itemType" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT,
    "durationMinutes" INTEGER NOT NULL DEFAULT 30,
    "priority" INTEGER NOT NULL DEFAULT 0,
    "isCompleted" BOOLEAN NOT NULL DEFAULT false,
    "completedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "RevisionPlanItem_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ExamReadinessSnapshot" (
    "id" TEXT NOT NULL,
    "studentId" TEXT NOT NULL,
    "subjectId" TEXT,
    "levelId" TEXT,
    "readiness" TEXT NOT NULL,
    "topicMasteryCoverage" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "advancedQuizScore" DOUBLE PRECISION,
    "practiceConsistency" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "retentionScore" DOUBLE PRECISION,
    "weakTopicCount" INTEGER NOT NULL DEFAULT 0,
    "objectiveCoverage" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "uncompletedSyllabusCount" INTEGER NOT NULL DEFAULT 0,
    "supportingReasons" TEXT DEFAULT '[]',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ExamReadinessSnapshot_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "WritingSession" (
    "id" TEXT NOT NULL,
    "studentId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "prompt" TEXT,
    "stage" TEXT NOT NULL DEFAULT 'understand',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "WritingSession_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "WritingDraft" (
    "id" TEXT NOT NULL,
    "sessionId" TEXT NOT NULL,
    "version" INTEGER NOT NULL,
    "content" TEXT NOT NULL,
    "aiFeedback" TEXT DEFAULT '{}',
    "changesFromPrevious" TEXT DEFAULT '{}',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "WritingDraft_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ContentQualityCheck" (
    "id" TEXT NOT NULL,
    "resourceId" TEXT,
    "lessonId" TEXT,
    "quizId" TEXT,
    "flashcardDeckId" TEXT,
    "status" TEXT NOT NULL DEFAULT 'PENDING',
    "overallRating" TEXT,
    "checkedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ContentQualityCheck_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ContentQualityIssue" (
    "id" TEXT NOT NULL,
    "checkId" TEXT NOT NULL,
    "severity" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "location" TEXT,
    "suggestion" TEXT,
    "isResolved" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ContentQualityIssue_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ModerationCase" (
    "id" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'OPEN',
    "severity" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "source" TEXT NOT NULL,
    "sourceId" TEXT,
    "studentId" TEXT,
    "reportedBy" TEXT,
    "content" TEXT NOT NULL,
    "aiResponse" TEXT,
    "action" TEXT,
    "resolution" TEXT,
    "reviewedBy" TEXT,
    "reviewedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ModerationCase_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SafetyEvent" (
    "id" TEXT NOT NULL,
    "eventType" TEXT NOT NULL,
    "severity" TEXT NOT NULL,
    "studentId" TEXT,
    "userId" TEXT,
    "source" TEXT NOT NULL,
    "sourceId" TEXT,
    "details" TEXT DEFAULT '{}',
    "ipAddress" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "SafetyEvent_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PromptVersion" (
    "id" TEXT NOT NULL,
    "templateId" TEXT NOT NULL,
    "version" INTEGER NOT NULL,
    "systemInstructions" TEXT NOT NULL,
    "userPromptTemplate" TEXT NOT NULL,
    "outputSchema" TEXT,
    "changeNotes" TEXT,
    "createdBy" TEXT,
    "isActive" BOOLEAN NOT NULL DEFAULT false,
    "activatedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "PromptVersion_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PromptTemplateBase" (
    "id" TEXT NOT NULL,
    "key" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "category" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "PromptTemplateBase_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AudioGenerationJob" (
    "id" TEXT NOT NULL,
    "studentId" TEXT,
    "text" TEXT NOT NULL,
    "textHash" TEXT NOT NULL,
    "voice" TEXT NOT NULL DEFAULT 'default',
    "speed" DOUBLE PRECISION NOT NULL DEFAULT 1.0,
    "format" TEXT NOT NULL DEFAULT 'mp3',
    "status" TEXT NOT NULL DEFAULT 'PENDING',
    "outputPath" TEXT,
    "durationMs" INTEGER,
    "fileSizeBytes" INTEGER,
    "provider" TEXT,
    "model" TEXT,
    "estimatedCost" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "errorMessage" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "completedAt" TIMESTAMP(3),

    CONSTRAINT "AudioGenerationJob_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "OCRProcessingJob" (
    "id" TEXT NOT NULL,
    "studentId" TEXT NOT NULL,
    "imagePath" TEXT NOT NULL,
    "originalImagePath" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'PENDING',
    "extractedText" TEXT,
    "correctedText" TEXT,
    "rotationAngle" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "contrastEnhanced" BOOLEAN NOT NULL DEFAULT false,
    "diagramDetected" BOOLEAN NOT NULL DEFAULT false,
    "mathDetected" BOOLEAN NOT NULL DEFAULT false,
    "predictedSubjectId" TEXT,
    "predictedTopicId" TEXT,
    "confirmedSubjectId" TEXT,
    "confirmedTopicId" TEXT,
    "provider" TEXT,
    "model" TEXT,
    "estimatedCost" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "errorMessage" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "completedAt" TIMESTAMP(3),
    "studentConfirmedAt" TIMESTAMP(3),

    CONSTRAINT "OCRProcessingJob_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ParentGuidanceReport" (
    "id" TEXT NOT NULL,
    "householdId" TEXT NOT NULL,
    "studentId" TEXT,
    "type" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "summary" TEXT NOT NULL,
    "subjectStrengths" TEXT DEFAULT '[]',
    "topicsNeedingSupport" TEXT DEFAULT '[]',
    "suggestedQuestions" TEXT DEFAULT '[]',
    "homeActivities" TEXT DEFAULT '[]',
    "revisionReminders" TEXT DEFAULT '[]',
    "inactivityAlert" BOOLEAN NOT NULL DEFAULT false,
    "positiveMessages" TEXT DEFAULT '[]',
    "recommendedStudyMinutes" INTEGER,
    "breakRecommended" BOOLEAN NOT NULL DEFAULT false,
    "evidenceSummary" TEXT,
    "parentRead" BOOLEAN NOT NULL DEFAULT false,
    "parentFeedback" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ParentGuidanceReport_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AIFeatureFlag" (
    "id" TEXT NOT NULL,
    "feature" TEXT NOT NULL,
    "isEnabled" BOOLEAN NOT NULL DEFAULT true,
    "minRole" TEXT DEFAULT 'STUDENT',
    "limits" TEXT DEFAULT '{}',
    "config" TEXT DEFAULT '{}',
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "AIFeatureFlag_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ExplanationStyleEvent" (
    "id" TEXT NOT NULL,
    "studentId" TEXT NOT NULL,
    "style" TEXT NOT NULL,
    "source" TEXT NOT NULL,
    "context" TEXT,
    "engagementScore" DOUBLE PRECISION,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ExplanationStyleEvent_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "TutorModeEvent" (
    "id" TEXT NOT NULL,
    "studentId" TEXT NOT NULL,
    "conversationId" TEXT,
    "mode" TEXT NOT NULL,
    "source" TEXT NOT NULL,
    "sourceId" TEXT,
    "rating" INTEGER,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "TutorModeEvent_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "AIProviderConfig_name_key" ON "AIProviderConfig"("name");

-- CreateIndex
CREATE UNIQUE INDEX "AIRequestLog_traceId_key" ON "AIRequestLog"("traceId");

-- CreateIndex
CREATE UNIQUE INDEX "AIUsageRecord_date_userId_feature_provider_model_key" ON "AIUsageRecord"("date", "userId", "feature", "provider", "model");

-- CreateIndex
CREATE UNIQUE INDEX "TutorContext_conversationId_key" ON "TutorContext"("conversationId");

-- CreateIndex
CREATE UNIQUE INDEX "TutorMemory_conversationId_key" ON "TutorMemory"("conversationId");

-- CreateIndex
CREATE UNIQUE INDEX "TutorSessionSummary_conversationId_key" ON "TutorSessionSummary"("conversationId");

-- CreateIndex
CREATE UNIQUE INDEX "AdaptiveDifficultyState_studentId_key" ON "AdaptiveDifficultyState"("studentId");

-- CreateIndex
CREATE UNIQUE INDEX "PromptTemplateBase_key_key" ON "PromptTemplateBase"("key");

-- CreateIndex
CREATE UNIQUE INDEX "AIFeatureFlag_feature_key" ON "AIFeatureFlag"("feature");

-- AddForeignKey
ALTER TABLE "AIModelConfig" ADD CONSTRAINT "AIModelConfig_providerId_fkey" FOREIGN KEY ("providerId") REFERENCES "AIProviderConfig"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TutorConversation" ADD CONSTRAINT "TutorConversation_studentId_fkey" FOREIGN KEY ("studentId") REFERENCES "StudentProfile"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TutorMessage" ADD CONSTRAINT "TutorMessage_conversationId_fkey" FOREIGN KEY ("conversationId") REFERENCES "TutorConversation"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TutorContext" ADD CONSTRAINT "TutorContext_conversationId_fkey" FOREIGN KEY ("conversationId") REFERENCES "TutorConversation"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TutorMemory" ADD CONSTRAINT "TutorMemory_conversationId_fkey" FOREIGN KEY ("conversationId") REFERENCES "TutorConversation"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TutorSessionSummary" ADD CONSTRAINT "TutorSessionSummary_conversationId_fkey" FOREIGN KEY ("conversationId") REFERENCES "TutorConversation"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PracticeQuestion" ADD CONSTRAINT "PracticeQuestion_studentId_fkey" FOREIGN KEY ("studentId") REFERENCES "StudentProfile"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PracticeAttempt" ADD CONSTRAINT "PracticeAttempt_questionId_fkey" FOREIGN KEY ("questionId") REFERENCES "PracticeQuestion"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AdaptiveDifficultyState" ADD CONSTRAINT "AdaptiveDifficultyState_studentId_fkey" FOREIGN KEY ("studentId") REFERENCES "StudentProfile"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RevisionPlan" ADD CONSTRAINT "RevisionPlan_studentId_fkey" FOREIGN KEY ("studentId") REFERENCES "StudentProfile"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RevisionPlanItem" ADD CONSTRAINT "RevisionPlanItem_planId_fkey" FOREIGN KEY ("planId") REFERENCES "RevisionPlan"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ExamReadinessSnapshot" ADD CONSTRAINT "ExamReadinessSnapshot_studentId_fkey" FOREIGN KEY ("studentId") REFERENCES "StudentProfile"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "WritingSession" ADD CONSTRAINT "WritingSession_studentId_fkey" FOREIGN KEY ("studentId") REFERENCES "StudentProfile"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "WritingDraft" ADD CONSTRAINT "WritingDraft_sessionId_fkey" FOREIGN KEY ("sessionId") REFERENCES "WritingSession"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ContentQualityIssue" ADD CONSTRAINT "ContentQualityIssue_checkId_fkey" FOREIGN KEY ("checkId") REFERENCES "ContentQualityCheck"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PromptVersion" ADD CONSTRAINT "PromptVersion_templateId_fkey" FOREIGN KEY ("templateId") REFERENCES "PromptTemplateBase"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "OCRProcessingJob" ADD CONSTRAINT "OCRProcessingJob_studentId_fkey" FOREIGN KEY ("studentId") REFERENCES "StudentProfile"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ParentGuidanceReport" ADD CONSTRAINT "ParentGuidanceReport_householdId_fkey" FOREIGN KEY ("householdId") REFERENCES "Household"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ParentGuidanceReport" ADD CONSTRAINT "ParentGuidanceReport_studentId_fkey" FOREIGN KEY ("studentId") REFERENCES "StudentProfile"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ExplanationStyleEvent" ADD CONSTRAINT "ExplanationStyleEvent_studentId_fkey" FOREIGN KEY ("studentId") REFERENCES "StudentProfile"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TutorModeEvent" ADD CONSTRAINT "TutorModeEvent_studentId_fkey" FOREIGN KEY ("studentId") REFERENCES "StudentProfile"("id") ON DELETE CASCADE ON UPDATE CASCADE;
