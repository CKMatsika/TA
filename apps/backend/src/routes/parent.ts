import { Router } from "express";
import * as parentService from "../services/parent-service.js";
import * as addChildService from "../services/add-child-service.js";
import { requireAuth, AuthenticatedRequest } from "../middleware/auth-middleware.js";
import prisma from "../services/database.js";

const router = Router();

// ── Parent Registration ────────────────────────────────────────────────

router.post("/register", async (req, res) => {
  try {
    const { firstName, lastName, email, password, mobile, relationshipToChild, country, language, preferredContact, agreedToTerms, agreedToPrivacy } = req.body;
    if (!firstName || !lastName || !email || !password) {
      return res.status(400).json({ error: "firstName, lastName, email, and password are required" });
    }
    if (!agreedToTerms || !agreedToPrivacy) {
      return res.status(400).json({ error: "You must agree to terms and privacy policy" });
    }
    if (password.length < 6) {
      return res.status(400).json({ error: "Password must be at least 6 characters" });
    }
    const result = await parentService.registerParent({ firstName, lastName, email, password, mobile, relationshipToChild, country, language, preferredContact, agreedToTerms, agreedToPrivacy });
    res.status(201).json(result);
  } catch (err) {
    const msg = (err as Error).message;
    if (msg.includes("already registered")) return res.status(409).json({ error: msg });
    res.status(500).json({ error: msg });
  }
});

router.post("/verify-email", async (req, res) => {
  try {
    const { token } = req.body;
    if (!token) return res.status(400).json({ error: "Verification token is required" });
    const result = await parentService.verifyEmail(token);
    res.json(result);
  } catch (err) {
    res.status(400).json({ error: (err as Error).message });
  }
});

router.post("/resend-verification", requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const result = await parentService.resendVerification(req.user!.sub);
    res.json(result);
  } catch (err) {
    res.status(400).json({ error: (err as Error).message });
  }
});

router.get("/profile", requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const profile = await parentService.getParentProfile(req.user!.sub);
    res.json(profile);
  } catch (err) {
    res.status(404).json({ error: (err as Error).message });
  }
});

router.get("/children", requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const profile = await prisma.parentGuardianProfile.findUnique({ where: { userId: req.user!.sub } });
    if (!profile) return res.status(404).json({ error: "Parent profile not found" });
    const children = await parentService.getChildren(profile.id);
    res.json(children);
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

// ── Add Child Wizard (8 steps) ─────────────────────────────────────────

router.post("/child/step1", requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const profile = await prisma.parentGuardianProfile.findUnique({ where: { userId: req.user!.sub } });
    if (!profile) return res.status(404).json({ error: "Parent profile not found" });
    const { firstName, lastName, preferredName, dateOfBirth, language } = req.body;
    if (!firstName || !lastName) return res.status(400).json({ error: "firstName and lastName are required" });
    const result = await addChildService.step1PersonalInfo({
      parentProfileId: profile.id,
      householdId: profile.householdId,
      firstName,
      lastName,
      preferredName,
      dateOfBirth,
      language,
    });
    res.status(201).json(result);
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

router.post("/child/step2", requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const { studentProfileId, curriculumAuthorityId, curriculumFrameworkId, programmeId, levelId } = req.body;
    if (!studentProfileId || !curriculumAuthorityId || !curriculumFrameworkId || !levelId) {
      return res.status(400).json({ error: "studentProfileId, curriculumAuthorityId, curriculumFrameworkId, and levelId are required" });
    }
    const result = await addChildService.step2AcademicLevel({ studentProfileId, curriculumAuthorityId, curriculumFrameworkId, programmeId, levelId });
    res.json(result);
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

router.post("/child/step3", requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const { studentProfileId, enrolments } = req.body;
    if (!studentProfileId || !enrolments || !Array.isArray(enrolments) || enrolments.length === 0) {
      return res.status(400).json({ error: "studentProfileId and enrolments array are required" });
    }
    const result = await addChildService.step3SubjectEnrolment({ studentProfileId, enrolments });
    res.json(result);
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

router.post("/child/step4", requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const { studentProfileId, schoolId, country, provinceId, districtId } = req.body;
    if (!studentProfileId) return res.status(400).json({ error: "studentProfileId is required" });
    const result = await addChildService.step4SchoolInfo({ studentProfileId, schoolId, country, provinceId, districtId });
    res.json(result);
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

router.post("/child/submit-school", requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const { studentProfileId, schoolName, countryId, provinceId, districtId, notes } = req.body;
    if (!studentProfileId || !schoolName) return res.status(400).json({ error: "studentProfileId and schoolName are required" });
    const result = await addChildService.submitPendingSchool({ studentProfileId, schoolName, countryId, provinceId, districtId, notes });
    res.json(result);
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

router.post("/child/step5", requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const profile = await prisma.parentGuardianProfile.findUnique({ where: { userId: req.user!.sub } });
    if (!profile) return res.status(404).json({ error: "Parent profile not found" });
    const { studentProfileId, consentType, granted, consentVersion } = req.body;
    if (!studentProfileId || !consentType) return res.status(400).json({ error: "studentProfileId and consentType are required" });
    const result = await addChildService.step5Consent({ parentProfileId: profile.id, studentProfileId, consentType, granted: granted ?? true, consentVersion });
    res.json(result);
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

router.post("/child/step6", requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const { studentProfileId, username, temporaryPin } = req.body;
    if (!studentProfileId || !username || !temporaryPin) {
      return res.status(400).json({ error: "studentProfileId, username, and temporaryPin are required" });
    }
    const result = await addChildService.step6Credentials({ studentProfileId, username, temporaryPin });
    res.json(result);
  } catch (err) {
    const msg = (err as Error).message;
    if (msg.includes("already taken")) return res.status(409).json({ error: msg });
    res.status(500).json({ error: msg });
  }
});

router.post("/child/step7", requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const { studentProfileId, learningStyle, difficultyPreference, dailyGoalMinutes } = req.body;
    if (!studentProfileId) return res.status(400).json({ error: "studentProfileId is required" });
    const result = await addChildService.step7Preferences({ studentProfileId, learningStyle, difficultyPreference, dailyGoalMinutes });
    res.json(result);
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

router.post("/child/step8", requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const profile = await prisma.parentGuardianProfile.findUnique({ where: { userId: req.user!.sub } });
    if (!profile) return res.status(404).json({ error: "Parent profile not found" });
    const { studentProfileId, relationship } = req.body;
    if (!studentProfileId) return res.status(400).json({ error: "studentProfileId is required" });
    const result = await addChildService.step8Confirm({ studentProfileId, parentProfileId: profile.id, relationship: relationship ?? "GUARDIAN" });
    res.json(result);
  } catch (err) {
    res.status(400).json({ error: (err as Error).message });
  }
});

router.get("/child/:studentProfileId/progress", requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const result = await addChildService.getWizardProgress(req.params.studentProfileId);
    res.json(result);
  } catch (err) {
    res.status(404).json({ error: (err as Error).message });
  }
});

// ── Curriculum Lookups (for wizard dropdowns) ──────────────────────────

router.get("/curriculum/authorities", async (_req, res) => {
  try {
    const authorities = await prisma.curriculumAuthority.findMany({ orderBy: { name: "asc" } });
    res.json(authorities);
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

router.get("/curriculum/authorities/:id/frameworks", async (req, res) => {
  try {
    const frameworks = await prisma.curriculumFramework.findMany({
      where: { authorityId: req.params.id },
      orderBy: { name: "asc" },
    });
    res.json(frameworks);
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

router.get("/curriculum/frameworks/:id/programmes", async (req, res) => {
  try {
    const programmes = await prisma.curriculumProgramme.findMany({
      where: { curriculumId: req.params.id },
      orderBy: { name: "asc" },
    });
    res.json(programmes);
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

router.get("/curriculum/frameworks/:id/levels", async (req, res) => {
  try {
    const levels = await prisma.curriculumLevel.findMany({
      where: { curriculumId: req.params.id },
      orderBy: { sortOrder: "asc" },
    });
    res.json(levels);
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

router.get("/curriculum/levels/:id/subjects", async (req, res) => {
  try {
    const subjects = await prisma.subjectOffering.findMany({
      where: { levelId: req.params.id },
      include: { syllabuses: true },
      orderBy: { sortOrder: "asc" },
    });
    res.json(subjects);
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

router.get("/curriculum/programmes/:id/levels", async (req, res) => {
  try {
    const levels = await prisma.curriculumLevel.findMany({
      where: { programmeId: req.params.id },
      orderBy: { sortOrder: "asc" },
    });
    res.json(levels);
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

// ── School Directory ───────────────────────────────────────────────────

router.get("/schools/search", async (req, res) => {
  try {
    const q = (req.query.q as string) ?? "";
    const schools = await prisma.schoolDirectory.findMany({
      where: {
        isActive: true,
        OR: [
          { officialName: { contains: q, mode: "insensitive" } },
          { alternativeNames: { has: q } },
        ],
      },
      take: 20,
      orderBy: { officialName: "asc" },
    });
    res.json(schools);
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

router.get("/geography/countries", async (_req, res) => {
  try {
    const countries = await prisma.country.findMany({ orderBy: { name: "asc" } });
    res.json(countries);
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

router.get("/geography/countries/:id/provinces", async (req, res) => {
  try {
    const provinces = await prisma.province.findMany({
      where: { countryId: req.params.id },
      orderBy: { name: "asc" },
    });
    res.json(provinces);
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

router.get("/geography/provinces/:id/districts", async (req, res) => {
  try {
    const districts = await prisma.district.findMany({
      where: { provinceId: req.params.id },
      orderBy: { name: "asc" },
    });
    res.json(districts);
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

export default router;
