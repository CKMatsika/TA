import prisma from "../database.js";

const TASK_TYPES = ["lesson", "quiz", "practice", "flashcard_review", "tutor_session", "revision"] as const;

export interface CreateInterventionData {
  studentId: string;
  planType: string;
  objective: string;
  evidence?: any[];
  startDate?: string;
  reviewDate?: string;
  expectedCompletionDate?: string;
  estimatedDailyMinutes?: number;
  expectedOutcome?: string;
  createdBy?: string;
  tasks?: Array<{
    taskType: string;
    order: number;
    subjectId?: string;
    topicId?: string;
    lessonId?: string;
    estimatedDuration?: number;
    dueDate?: string;
  }>;
}

export interface AddTaskData {
  taskType: string;
  order: number;
  subjectId?: string;
  topicId?: string;
  lessonId?: string;
  estimatedDuration?: number;
  dueDate?: string;
}

export async function createInterventionPlan(data: CreateInterventionData) {
  const plan = await prisma.interventionPlan.create({
    data: {
      studentId: data.studentId,
      planType: data.planType,
      objective: data.objective,
      evidence: data.evidence ?? [],
      startDate: data.startDate ? new Date(data.startDate) : undefined,
      reviewDate: data.reviewDate ? new Date(data.reviewDate) : undefined,
      expectedCompletionDate: data.expectedCompletionDate ? new Date(data.expectedCompletionDate) : undefined,
      estimatedDailyMinutes: data.estimatedDailyMinutes,
      expectedOutcome: data.expectedOutcome,
      createdBy: data.createdBy,
      status: "PROPOSED",
      adjustmentHistory: [],
    },
  });

  if (data.tasks && data.tasks.length > 0) {
    await prisma.interventionTask.createMany({
      data: data.tasks.map((t) => ({
        planId: plan.id,
        taskType: t.taskType,
        order: t.order,
        subjectId: t.subjectId,
        topicId: t.topicId,
        lessonId: t.lessonId,
        estimatedDuration: t.estimatedDuration,
        dueDate: t.dueDate ? new Date(t.dueDate) : undefined,
        status: "PENDING",
      })),
    });
  }

  return prisma.interventionPlan.findUnique({
    where: { id: plan.id },
    include: { tasks: { orderBy: { order: "asc" } }, reviews: { orderBy: { createdAt: "desc" } } },
  });
}

export async function getInterventionPlans(studentId: string, status?: string) {
  const where: any = { studentId };
  if (status) where.status = status;

  return prisma.interventionPlan.findMany({
    where,
    orderBy: { createdAt: "desc" },
    include: {
      tasks: { orderBy: { order: "asc" } },
      reviews: { orderBy: { createdAt: "desc" }, take: 1 },
    },
  });
}

export async function getInterventionPlan(id: string) {
  return prisma.interventionPlan.findUnique({
    where: { id },
    include: {
      tasks: { orderBy: { order: "asc" } },
      reviews: { orderBy: { createdAt: "desc" } },
    },
  });
}

export async function updateInterventionPlanStatus(
  id: string,
  status: string,
  feedback?: { studentFeedback?: string; parentApprovalStatus?: string; parentDeclinedReason?: string },
) {
  const data: any = { status };

  if (feedback?.studentFeedback) data.studentFeedback = feedback.studentFeedback;
  if (feedback?.parentApprovalStatus) {
    data.parentApprovalStatus = feedback.parentApprovalStatus;
    if (feedback.parentApprovalStatus === "APPROVED") {
      data.parentApprovedAt = new Date();
    }
    if (feedback.parentApprovalStatus === "DECLINED" && feedback.parentDeclinedReason) {
      data.parentDeclinedReason = feedback.parentDeclinedReason;
    }
  }

  if (status === "ACTIVE" && !data.startDate) {
    data.startDate = new Date();
  }
  if (status === "COMPLETED") {
    data.progressPercentage = 100;
  }

  return prisma.interventionPlan.update({ where: { id }, data });
}

export async function addInterventionTask(planId: string, task: AddTaskData) {
  return prisma.interventionTask.create({
    data: {
      planId,
      taskType: task.taskType,
      order: task.order,
      subjectId: task.subjectId,
      topicId: task.topicId,
      lessonId: task.lessonId,
      estimatedDuration: task.estimatedDuration,
      dueDate: task.dueDate ? new Date(task.dueDate) : undefined,
      status: "PENDING",
    },
  });
}

export async function updateTaskStatus(
  taskId: string,
  status: string,
  completionEvidence?: any,
) {
  const now = new Date();
  const data: any = { status };

  if (status === "IN_PROGRESS") {
    data.startedAt = now;
    data.attemptCount = { increment: 1 };
  }
  if (status === "COMPLETED") {
    data.completedAt = now;
    if (completionEvidence) data.completionEvidence = completionEvidence;
  }

  const task = await prisma.interventionTask.update({ where: { id: taskId }, data });

  // Recalculate plan progress
  const planTasks = await prisma.interventionTask.findMany({
    where: { planId: task.planId },
  });
  const total = planTasks.length;
  const completed = planTasks.filter((t) => t.status === "COMPLETED").length;
  const progress = total > 0 ? Math.round((completed / total) * 100) : 0;

  await prisma.interventionPlan.update({
    where: { id: task.planId },
    data: { progressPercentage: progress },
  });

  return task;
}

export async function reviewInterventionPlan(
  planId: string,
  review: {
    reviewType: string;
    reviewerId?: string;
    progress?: number;
    notes?: string;
    adjustment?: any;
    nextReviewDate?: string;
  },
) {
  const reviewEntry = await prisma.interventionReview.create({
    data: {
      planId,
      reviewType: review.reviewType,
      reviewerId: review.reviewerId,
      progress: review.progress,
      notes: review.notes,
      adjustment: review.adjustment ?? {},
      nextReviewDate: review.nextReviewDate ? new Date(review.nextReviewDate) : undefined,
    },
  });

  // Track adjustments
  if (review.adjustment && Object.keys(review.adjustment).length > 0) {
    const plan = await prisma.interventionPlan.findUnique({ where: { id: planId } });
    const history = (plan?.adjustmentHistory as any[]) ?? [];
    history.push({
      ...review.adjustment,
      reviewedAt: new Date(),
      reviewId: reviewEntry.id,
    });
    await prisma.interventionPlan.update({
      where: { id: planId },
      data: { adjustmentHistory: history as any },
    });
  }

  if (review.progress != null) {
    await prisma.interventionPlan.update({
      where: { id: planId },
      data: { progressPercentage: review.progress },
    });
  }

  return reviewEntry;
}

export async function adjustPlanTime(planId: string, dailyMinutes: number) {
  const plan = await prisma.interventionPlan.findUnique({ where: { id: planId } });
  if (!plan) throw new Error("Plan not found");

  const previousMinutes = plan.estimatedDailyMinutes;
  const history = (plan.adjustmentHistory as any[]) ?? [];
  history.push({
    type: "time_adjustment",
    previousDailyMinutes: previousMinutes,
    newDailyMinutes: dailyMinutes,
    adjustedAt: new Date(),
  });

  return prisma.interventionPlan.update({
    where: { id: planId },
    data: {
      estimatedDailyMinutes: dailyMinutes,
      adjustmentHistory: history as any,
    },
  });
}
