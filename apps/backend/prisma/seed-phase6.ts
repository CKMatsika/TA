import "dotenv/config";
import { PrismaClient } from "../src/generated/prisma/index.js";
import { PrismaPg } from "@prisma/adapter-pg";

const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL! });
const prisma = new PrismaClient({ adapter });

async function main() {
  console.log("Seeding Phase 6 data...");

  // ── Curriculum Authorities ────────────────────────────────────────────
  const zimsec = await prisma.curriculumAuthority.upsert({
    where: { code: "ZIMSEC" },
    update: {},
    create: { name: "Zimbabwe School Examinations Council", code: "ZIMSEC", description: "Zimbabwe's national examination board" },
  });

  const cambridge = await prisma.curriculumAuthority.upsert({
    where: { code: "CAIE" },
    update: {},
    create: { name: "Cambridge Assessment International Education", code: "CAIE", description: "Cambridge IGCSE and A-Level qualifications" },
  });

  // ── Curriculum Frameworks ─────────────────────────────────────────────
  const zimsecOLevel = await prisma.curriculumFramework.upsert({
    where: { id: "cf-zimsec-olevel" },
    update: {},
    create: { id: "cf-zimsec-olevel", authorityId: zimsec.id, name: "ZIMSEC O-Level", code: "ZIMSEC-OL" },
  });

  const zimsecALevel = await prisma.curriculumFramework.upsert({
    where: { id: "cf-zimsec-alevel" },
    update: {},
    create: { id: "cf-zimsec-alevel", authorityId: zimsec.id, name: "ZIMSEC A-Level", code: "ZIMSEC-AL" },
  });

  const cambridgeIgcse = await prisma.curriculumFramework.upsert({
    where: { id: "cf-cambridge-igcse" },
    update: {},
    create: { id: "cf-cambridge-igcse", authorityId: cambridge.id, name: "Cambridge IGCSE", code: "CAIE-IGCSE" },
  });

  // ── Curriculum Levels ─────────────────────────────────────────────────
  const levels = [
    { id: "level-form1", curriculumId: zimsecOLevel.id, name: "Form 1", code: "F1", sortOrder: 1 },
    { id: "level-form2", curriculumId: zimsecOLevel.id, name: "Form 2", code: "F2", sortOrder: 2 },
    { id: "level-form3", curriculumId: zimsecOLevel.id, name: "Form 3", code: "F3", sortOrder: 3 },
    { id: "level-form4", curriculumId: zimsecOLevel.id, name: "Form 4", code: "F4", sortOrder: 4 },
    { id: "level-form5", curriculumId: zimsecALevel.id, name: "Lower 6", code: "L6", sortOrder: 5 },
    { id: "level-form6", curriculumId: zimsecALevel.id, name: "Upper 6", code: "U6", sortOrder: 6 },
    { id: "level-y7", curriculumId: cambridgeIgcse.id, name: "Year 7", code: "Y7", sortOrder: 1 },
    { id: "level-y8", curriculumId: cambridgeIgcse.id, name: "Year 8", code: "Y8", sortOrder: 2 },
    { id: "level-y9", curriculumId: cambridgeIgcse.id, name: "Year 9", code: "Y9", sortOrder: 3 },
    { id: "level-y10", curriculumId: cambridgeIgcse.id, name: "Year 10", code: "Y10", sortOrder: 4 },
    { id: "level-y11", curriculumId: cambridgeIgcse.id, name: "Year 11", code: "Y11", sortOrder: 5 },
  ];

  for (const lv of levels) {
    await prisma.curriculumLevel.upsert({ where: { id: lv.id }, update: {}, create: lv });
  }

  // ── Subject Offerings (Form 1-4 core) ─────────────────────────────────
  const subjects = [
    { id: "subj-maths", curriculumId: zimsecOLevel.id, levelId: "level-form1", name: "Mathematics", code: "MATH", isCompulsory: true, sortOrder: 1 },
    { id: "subj-english", curriculumId: zimsecOLevel.id, levelId: "level-form1", name: "English Language", code: "ENG", isCompulsory: true, sortOrder: 2 },
    { id: "subj-shona", curriculumId: zimsecOLevel.id, levelId: "level-form1", name: "Shona", code: "SHO", isCompulsory: false, sortOrder: 3 },
    { id: "subj-science", curriculumId: zimsecOLevel.id, levelId: "level-form1", name: "Integrated Science", code: "SCI", isCompulsory: true, sortOrder: 4 },
    { id: "subj-history", curriculumId: zimsecOLevel.id, levelId: "level-form1", name: "History", code: "HIS", isCompulsory: false, sortOrder: 5 },
    { id: "subj-geography", curriculumId: zimsecOLevel.id, levelId: "level-form1", name: "Geography", code: "GEO", isCompulsory: false, sortOrder: 6 },
    { id: "subj-agric", curriculumId: zimsecOLevel.id, levelId: "level-form1", name: "Agriculture", code: "AGR", isCompulsory: false, sortOrder: 7 },
    { id: "subj-commerce", curriculumId: zimsecOLevel.id, levelId: "level-form1", name: "Commerce", code: "COM", isCompulsory: false, sortOrder: 8 },
  ];

  for (const subj of subjects) {
    await prisma.subjectOffering.upsert({ where: { id: subj.id }, update: {}, create: subj });
  }

  // ── Syllabuses ────────────────────────────────────────────────────────
  const syllabuses = [
    { id: "syl-math-4028", curriculumId: zimsecOLevel.id, subjectId: "subj-maths", name: "Mathematics 4028", code: "4028" },
    { id: "syl-eng-1128", curriculumId: zimsecOLevel.id, subjectId: "subj-english", name: "English Language 1128", code: "1128" },
    { id: "syl-sci-5006", curriculumId: zimsecOLevel.id, subjectId: "subj-science", name: "Integrated Science 5006", code: "5006" },
    { id: "syl-his-2167", curriculumId: zimsecOLevel.id, subjectId: "subj-history", name: "History 2167", code: "2167" },
    { id: "syl-geo-2048", curriculumId: zimsecOLevel.id, subjectId: "subj-geography", name: "Geography 2048", code: "2048" },
  ];

  for (const syl of syllabuses) {
    await prisma.syllabus.upsert({ where: { id: syl.id }, update: {}, create: syl });
  }

  // ── Countries / Provinces / Districts (Zimbabwe) ──────────────────────
  const zimbabwe = await prisma.country.upsert({
    where: { code: "ZW" },
    update: {},
    create: { name: "Zimbabwe", code: "ZW" },
  });

  const provinces = [
    { id: "prov-hre", name: "Harare", countryId: zimbabwe.id },
    { id: "prov-bul", name: "Bulawayo", countryId: zimbabwe.id },
    { id: "prov-man", name: "Manicaland", countryId: zimbabwe.id },
    { id: "prov-mas", name: "Masvingo", countryId: zimbabwe.id },
    { id: "prov-mid", name: "Midlands", countryId: zimbabwe.id },
    { id: "prov-mash-c", name: "Mashonaland Central", countryId: zimbabwe.id },
    { id: "prov-mash-e", name: "Mashonaland East", countryId: zimbabwe.id },
    { id: "prov-mash-w", name: "Mashonaland West", countryId: zimbabwe.id },
    { id: "prov-mat-n", name: "Matabeleland North", countryId: zimbabwe.id },
    { id: "prov-mat-s", name: "Matabeleland South", countryId: zimbabwe.id },
  ];

  for (const prov of provinces) {
    await prisma.province.upsert({ where: { id: prov.id }, update: {}, create: prov });
  }

  const districts = [
    { id: "dist-hre-c", name: "Harare Central", provinceId: "prov-hre" },
    { id: "dist-hre-n", name: "Harare North", provinceId: "prov-hre" },
    { id: "dist-hre-s", name: "Harare South", provinceId: "prov-hre" },
    { id: "dist-bul-c", name: "Bulawayo Central", provinceId: "prov-bul" },
    { id: "dist-mut", name: "Mutare", provinceId: "prov-man" },
    { id: "dist-masv", name: "Masvingo Urban", provinceId: "prov-mas" },
    { id: "dist-gweru", name: "Gweru", provinceId: "prov-mid" },
    { id: "dist-kwekwe", name: "Kwekwe", provinceId: "prov-mid" },
  ];

  for (const dist of districts) {
    await prisma.district.upsert({ where: { id: dist.id }, update: {}, create: dist });
  }

  // ── School Directory ─────────────────────────────────────────────────
  const schools = [
    { id: "sch-mbare", officialName: "Mbare Heritage Secondary School", countryId: zimbabwe.id, provinceId: "prov-hre", districtId: "dist-hre-c", isActive: true, verificationStatus: "VERIFIED" as const, isPublic: true },
    { id: "sch-prince-edward", officialName: "Prince Edward School", countryId: zimbabwe.id, provinceId: "prov-hre", districtId: "dist-hre-n", isActive: true, verificationStatus: "VERIFIED" as const, isPublic: true },
    { id: "sch-girls-high", officialName: "Harare Girls High School", countryId: zimbabwe.id, provinceId: "prov-hre", districtId: "dist-hre-c", isActive: true, verificationStatus: "VERIFIED" as const, isPublic: true },
    { id: "sch-st-georges", officialName: "St. George's College", countryId: zimbabwe.id, provinceId: "prov-hre", districtId: "dist-hre-n", isActive: true, verificationStatus: "VERIFIED" as const, isPublic: true },
    { id: "sch-christian-brothers", officialName: "Christian Brothers College (CBC)", countryId: zimbabwe.id, provinceId: "prov-bul", districtId: "dist-bul-c", isActive: true, verificationStatus: "VERIFIED" as const, isPublic: true },
    { id: "sch-mutare-girls", officialName: "Mutare Girls High School", countryId: zimbabwe.id, provinceId: "prov-man", districtId: "dist-mut", isActive: true, verificationStatus: "VERIFIED" as const, isPublic: true },
  ];

  for (const sch of schools) {
    await prisma.schoolDirectory.upsert({ where: { id: sch.id }, update: {}, create: sch });
  }

  // ── Achievements & Badges ──────────────────────────────────────────────
  const achievements = [
    { id: "ach-first-lesson", code: "FIRST_LESSON", name: "First Steps", description: "Complete your first lesson", pointReward: 50 },
    { id: "ach-beginner-master", code: "BEGINNER_MASTER", name: "Beginner Boss", description: "Pass 5 beginner-level quizzes", pointReward: 100 },
    { id: "ach-mastery-star", code: "MASTERY_STAR", name: "Mastery Star", description: "Master 10 lessons across any subject", pointReward: 200 },
    { id: "ach-streak-7", code: "STREAK_7", name: "Week Warrior", description: "Study for 7 days in a row", pointReward: 150 },
    { id: "ach-streak-30", code: "STREAK_30", name: "Monthly Master", description: "Study for 30 days in a row", pointReward: 500 },
    { id: "ach-perfect-quiz", code: "PERFECT_QUIZ", name: "Perfect Score", description: "Score 100% on any quiz", pointReward: 100 },
    { id: "ach-all-subjects", code: "ALL_SUBJECTS", name: "Well Rounded", description: "Study all enrolled subjects in a week", pointReward: 300 },
    { id: "ach-homework-help", code: "HOMEWORK_HELP", name: "Homework Hero", description: "Complete 10 homework sessions", pointReward: 200 },
  ];

  for (const ach of achievements) {
    await prisma.achievement.upsert({ where: { id: ach.id }, update: {}, create: ach });
  }

  const badges = [
    { id: "badge-first-lesson", achievementId: "ach-first-lesson", name: "First Steps Badge", description: "Awarded for completing your first lesson", tier: 1 },
    { id: "badge-beginner-master", achievementId: "ach-beginner-master", name: "Beginner Boss Badge", description: "Awarded for passing 5 beginner quizzes", tier: 1 },
    { id: "badge-mastery-star", achievementId: "ach-mastery-star", name: "Mastery Star Badge", description: "Awarded for mastering 10 lessons", tier: 2 },
    { id: "badge-streak-7", achievementId: "ach-streak-7", name: "Week Warrior Badge", description: "Awarded for 7-day study streak", tier: 1 },
    { id: "badge-streak-30", achievementId: "ach-streak-30", name: "Monthly Master Badge", description: "Awarded for 30-day study streak", tier: 3 },
  ];

  for (const badge of badges) {
    await prisma.badge.upsert({ where: { id: badge.id }, update: {}, create: badge });
  }

  console.log("✅ Phase 6 seed data created successfully");
  console.log(`   Authorities: 2 (ZIMSEC, Cambridge)`);
  console.log(`   Frameworks: 3 (ZIMSEC O-Level, A-Level, Cambridge IGCSE)`);
  console.log(`   Levels: ${levels.length}`);
  console.log(`   Subjects: ${subjects.length}`);
  console.log(`   Syllabuses: ${syllabuses.length}`);
  console.log(`   Country: 1 (Zimbabwe)`);
  console.log(`   Provinces: ${provinces.length}`);
  console.log(`   Districts: ${districts.length}`);
  console.log(`   Schools: ${schools.length}`);
  console.log(`   Achievements: ${achievements.length}`);
  console.log(`   Badges: ${badges.length}`);
}

main()
  .catch((e) => { console.error("❌ Seed failed:", e); process.exit(1); })
  .finally(() => prisma.$disconnect());
