import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  await seedOlevelSubjects();
  await seedSchoolCategories();
  await seedCourses();
  await seedAdmissionYear();
  await seedJambGeneralCutoffs();
  await seedCourseBenchmarks();
}

main()
  .catch(e => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

// O’LEVEL SUBJECTS (VERY IMPORTANT)
  async function seedOlevelSubjects() {
  const subjects = [
    { name: 'English Language', code: 'ENG', isGlobalCompulsory: true },
    { name: 'Mathematics', code: 'MTH' },
    { name: 'Biology', code: 'BIO' },
    { name: 'Chemistry', code: 'CHE' },
    { name: 'Physics', code: 'PHY' },
    { name: 'Economics', code: 'ECO' },
    { name: 'Government', code: 'GOV' },
    { name: 'Literature in English', code: 'LIT' },
    { name: 'Geography', code: 'GEO' },
    { name: 'Agricultural Science', code: 'AGR' },
    { name: 'Commerce', code: 'COM' },
    { name: 'Financial Accounting', code: 'ACC' },
    { name: 'Further Mathematics', code: 'FUR' },
    { name: 'Technical Drawing', code: 'TD' },
  ];

  for (const subject of subjects) {
    await prisma.olevelSubject.upsert({
      where: { code: subject.code },
      update: {},
      create: subject,
    });
  }
}


// SCHOOL CATEGORIES
async function seedSchoolCategories() {
  const categories = [
    'University',
    'Polytechnic',
    'College of Education',
    'Technical Institution',
  ];

  for (const name of categories) {
    await prisma.schoolCategory.upsert({
      where: { name },
      update: {},
      create: { name },
    });
  }
}


// COURSES (START SMALL)
async function seedCourses() {
  const courses = [
    { name: 'Computer Science', category: 'Science' },
    { name: 'Nursing', category: 'Science' },
    { name: 'Medicine and Surgery', category: 'Science' },
    { name: 'Law', category: 'Arts' },
    { name: 'Accounting', category: 'Commercial' },
    { name: 'Business Administration', category: 'Commercial' },
  ];

  for (const course of courses) {
    await prisma.course.upsert({
      where: { name: course.name },
      update: {},
      create: course,
    });
  }
}

// ADMISSION YEAR (YEARLY SWITCH)
async function seedAdmissionYear() {
  await prisma.admissionYear.upsert({
    where: { year: 2025 },
    update: { isActive: true },
    create: {
      year: 2025,
      isActive: true,
    },
  });
}


// JAMB GENERAL CUT-OFFS (YEARLY RULE)
async function seedJambGeneralCutoffs() {
  const year = await prisma.admissionYear.findFirst({
    where: { year: 2025 },
  });

  const categories = await prisma.schoolCategory.findMany();

  const cutoffs = {
    University: 200,
    Polytechnic: 150,
    'College of Education': 100,
    'Technical Institution': 100,
  };

  for (const category of categories) {
    await prisma.jambGeneralCutoff.upsert({
      where: {
        admissionYearId_schoolCategoryId: {
          admissionYearId: year.id,
          schoolCategoryId: category.id,
        },
      },
      update: { minScore: cutoffs[category.name] },
      create: {
        admissionYearId: year.id,
        schoolCategoryId: category.id,
        minScore: cutoffs[category.name],
      },
    });
  }
}


// COURSE BENCHMARK CUT-OFFS
async function seedCourseBenchmarks() {
  const benchmarks = [
    { course: 'Medicine and Surgery', score: 250 },
    { course: 'Law', score: 240 },
    { course: 'Nursing', score: 230 },
    { course: 'Computer Science', score: 200 },
    { course: 'Accounting', score: 190 },
    { course: 'Business Administration', score: 180 },
  ];

  for (const item of benchmarks) {
    const course = await prisma.course.findFirst({
      where: { name: item.course },
    });

    if (!course) continue;

    await prisma.courseCutoff.upsert({
      where: { courseId: course.id },
      update: { recommendedScore: item.score },
      create: {
        courseId: course.id,
        recommendedScore: item.score,
      },
    });
  }
}

