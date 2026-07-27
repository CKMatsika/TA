ALTER TABLE "LearnerProfile" ADD COLUMN IF NOT EXISTS "learningStyle" TEXT;
ALTER TABLE "LearnerProfile" ADD COLUMN IF NOT EXISTS "difficultyPreference" TEXT;
ALTER TABLE "LearnerProfile" ADD COLUMN IF NOT EXISTS "dailyGoalMinutes" INTEGER;
