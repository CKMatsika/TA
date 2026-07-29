-- CreateIndex
CREATE INDEX "AIRequestLog_studentId_idx" ON "AIRequestLog"("studentId");

-- CreateIndex
CREATE INDEX "AIRequestLog_feature_idx" ON "AIRequestLog"("feature");

-- CreateIndex
CREATE INDEX "AIRequestLog_createdAt_idx" ON "AIRequestLog"("createdAt");

-- CreateIndex
CREATE INDEX "AIUsageRecord_userId_idx" ON "AIUsageRecord"("userId");

-- CreateIndex
CREATE INDEX "AIUsageRecord_studentId_idx" ON "AIUsageRecord"("studentId");

-- CreateIndex
CREATE INDEX "AIUsageRecord_date_idx" ON "AIUsageRecord"("date");

-- CreateIndex
CREATE INDEX "AdaptiveDifficultyState_studentId_idx" ON "AdaptiveDifficultyState"("studentId");

-- CreateIndex
CREATE INDEX "AudioGenerationJob_studentId_idx" ON "AudioGenerationJob"("studentId");

-- CreateIndex
CREATE INDEX "AudioGenerationJob_status_idx" ON "AudioGenerationJob"("status");

-- CreateIndex
CREATE INDEX "ContentQualityCheck_status_idx" ON "ContentQualityCheck"("status");

-- CreateIndex
CREATE INDEX "ContentQualityIssue_checkId_idx" ON "ContentQualityIssue"("checkId");

-- CreateIndex
CREATE INDEX "ExamReadinessSnapshot_studentId_idx" ON "ExamReadinessSnapshot"("studentId");

-- CreateIndex
CREATE INDEX "ExamReadinessSnapshot_subjectId_idx" ON "ExamReadinessSnapshot"("subjectId");

-- CreateIndex
CREATE INDEX "FlashcardReview_studentId_idx" ON "FlashcardReview"("studentId");

-- CreateIndex
CREATE INDEX "FlashcardReview_cardId_idx" ON "FlashcardReview"("cardId");

-- CreateIndex
CREATE INDEX "HomeworkMessage_sessionId_idx" ON "HomeworkMessage"("sessionId");

-- CreateIndex
CREATE INDEX "HomeworkSession_studentId_idx" ON "HomeworkSession"("studentId");

-- CreateIndex
CREATE INDEX "HomeworkSession_status_idx" ON "HomeworkSession"("status");

-- CreateIndex
CREATE INDEX "LessonProgression_studentId_idx" ON "LessonProgression"("studentId");

-- CreateIndex
CREATE INDEX "ModerationCase_status_idx" ON "ModerationCase"("status");

-- CreateIndex
CREATE INDEX "ModerationCase_severity_idx" ON "ModerationCase"("severity");

-- CreateIndex
CREATE INDEX "Notification_studentId_idx" ON "Notification"("studentId");

-- CreateIndex
CREATE INDEX "OCRProcessingJob_studentId_idx" ON "OCRProcessingJob"("studentId");

-- CreateIndex
CREATE INDEX "OCRProcessingJob_status_idx" ON "OCRProcessingJob"("status");

-- CreateIndex
CREATE INDEX "ObjectiveMastery_studentId_idx" ON "ObjectiveMastery"("studentId");

-- CreateIndex
CREATE INDEX "ParentChildRelationship_parentProfileId_idx" ON "ParentChildRelationship"("parentProfileId");

-- CreateIndex
CREATE INDEX "ParentChildRelationship_studentId_idx" ON "ParentChildRelationship"("studentId");

-- CreateIndex
CREATE INDEX "ParentGuardianProfile_userId_idx" ON "ParentGuardianProfile"("userId");

-- CreateIndex
CREATE INDEX "ParentGuardianProfile_householdId_idx" ON "ParentGuardianProfile"("householdId");

-- CreateIndex
CREATE INDEX "ParentGuidanceReport_householdId_idx" ON "ParentGuidanceReport"("householdId");

-- CreateIndex
CREATE INDEX "ParentGuidanceReport_studentId_idx" ON "ParentGuidanceReport"("studentId");

-- CreateIndex
CREATE INDEX "PointTransaction_studentId_idx" ON "PointTransaction"("studentId");

-- CreateIndex
CREATE INDEX "PracticeAttempt_studentId_idx" ON "PracticeAttempt"("studentId");

-- CreateIndex
CREATE INDEX "PracticeAttempt_questionId_idx" ON "PracticeAttempt"("questionId");

-- CreateIndex
CREATE INDEX "PracticeQuestion_studentId_idx" ON "PracticeQuestion"("studentId");

-- CreateIndex
CREATE INDEX "QuizAttempt_studentId_idx" ON "QuizAttempt"("studentId");

-- CreateIndex
CREATE INDEX "QuizAttempt_studentProfileId_idx" ON "QuizAttempt"("studentProfileId");

-- CreateIndex
CREATE INDEX "RemediationPlan_studentId_idx" ON "RemediationPlan"("studentId");

-- CreateIndex
CREATE INDEX "RemediationPlan_status_idx" ON "RemediationPlan"("status");

-- CreateIndex
CREATE INDEX "ResourceView_studentId_idx" ON "ResourceView"("studentId");

-- CreateIndex
CREATE INDEX "ResourceView_resourceId_idx" ON "ResourceView"("resourceId");

-- CreateIndex
CREATE INDEX "RevisionPlan_studentId_idx" ON "RevisionPlan"("studentId");

-- CreateIndex
CREATE INDEX "RevisionPlan_isActive_idx" ON "RevisionPlan"("isActive");

-- CreateIndex
CREATE INDEX "RevisionPlanItem_planId_idx" ON "RevisionPlanItem"("planId");

-- CreateIndex
CREATE INDEX "RevisionPlanItem_date_idx" ON "RevisionPlanItem"("date");

-- CreateIndex
CREATE INDEX "SafetyEvent_studentId_idx" ON "SafetyEvent"("studentId");

-- CreateIndex
CREATE INDEX "SafetyEvent_severity_idx" ON "SafetyEvent"("severity");

-- CreateIndex
CREATE INDEX "Streak_studentId_idx" ON "Streak"("studentId");

-- CreateIndex
CREATE INDEX "StudentAchievement_studentId_idx" ON "StudentAchievement"("studentId");

-- CreateIndex
CREATE INDEX "StudentChat_studentId_idx" ON "StudentChat"("studentId");

-- CreateIndex
CREATE INDEX "StudentNotebook_studentId_idx" ON "StudentNotebook"("studentId");

-- CreateIndex
CREATE INDEX "StudentPrivateUpload_studentId_idx" ON "StudentPrivateUpload"("studentId");

-- CreateIndex
CREATE INDEX "StudentProfile_userId_idx" ON "StudentProfile"("userId");

-- CreateIndex
CREATE INDEX "StudentProfile_householdId_idx" ON "StudentProfile"("householdId");

-- CreateIndex
CREATE INDEX "StudentSubjectEnrolment_studentId_idx" ON "StudentSubjectEnrolment"("studentId");

-- CreateIndex
CREATE INDEX "StudySession_studentId_idx" ON "StudySession"("studentId");

-- CreateIndex
CREATE INDEX "StudySession_studentProfileId_idx" ON "StudySession"("studentProfileId");

-- CreateIndex
CREATE INDEX "SubjectMastery_studentId_idx" ON "SubjectMastery"("studentId");

-- CreateIndex
CREATE INDEX "Teacher_role_idx" ON "Teacher"("role");

-- CreateIndex
CREATE INDEX "TopicMastery_studentId_idx" ON "TopicMastery"("studentId");

-- CreateIndex
CREATE INDEX "TutorContext_conversationId_idx" ON "TutorContext"("conversationId");

-- CreateIndex
CREATE INDEX "TutorConversation_studentId_idx" ON "TutorConversation"("studentId");

-- CreateIndex
CREATE INDEX "TutorConversation_updatedAt_idx" ON "TutorConversation"("updatedAt");

-- CreateIndex
CREATE INDEX "TutorMemory_conversationId_idx" ON "TutorMemory"("conversationId");

-- CreateIndex
CREATE INDEX "TutorMessage_conversationId_idx" ON "TutorMessage"("conversationId");

-- CreateIndex
CREATE INDEX "TutorMessage_createdAt_idx" ON "TutorMessage"("createdAt");

-- CreateIndex
CREATE INDEX "TutorSessionSummary_conversationId_idx" ON "TutorSessionSummary"("conversationId");

-- CreateIndex
CREATE INDEX "WritingDraft_sessionId_idx" ON "WritingDraft"("sessionId");

-- CreateIndex
CREATE INDEX "WritingDraft_version_idx" ON "WritingDraft"("version");

-- CreateIndex
CREATE INDEX "WritingSession_studentId_idx" ON "WritingSession"("studentId");

-- CreateIndex
CREATE INDEX "WritingSession_updatedAt_idx" ON "WritingSession"("updatedAt");
