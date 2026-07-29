-- AlterEnum
-- This migration adds more than one value to an enum.
-- With PostgreSQL versions 11 and earlier, this is not possible
-- in a single migration. This can be worked around by creating
-- multiple migrations, each migration adding only one value to
-- the enum.


ALTER TYPE "LessonStatus" ADD VALUE 'SUBMITTED';
ALTER TYPE "LessonStatus" ADD VALUE 'IN_REVIEW';
ALTER TYPE "LessonStatus" ADD VALUE 'RETURNED';
ALTER TYPE "LessonStatus" ADD VALUE 'CHANGES_REQUESTED';
ALTER TYPE "LessonStatus" ADD VALUE 'APPROVED';

-- AlterEnum
-- This migration adds more than one value to an enum.
-- With PostgreSQL versions 11 and earlier, this is not possible
-- in a single migration. This can be worked around by creating
-- multiple migrations, each migration adding only one value to
-- the enum.


ALTER TYPE "ResourceStatus" ADD VALUE 'SUBMITTED';
ALTER TYPE "ResourceStatus" ADD VALUE 'RETURNED';
