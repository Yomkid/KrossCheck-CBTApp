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

// SCHOOL CATEGORIES - FIXED
async function seedSchoolCategories() {
  const categories = [
    { name: 'University', code: 'UNI' },
    { name: 'Polytechnic', code: 'POLY' },
    { name: 'College of Education', code: 'COE' },
    { name: 'Technical Institution', code: 'TECH' },
  ];

  for (const category of categories) {
    await prisma.schoolCategory.upsert({
      where: { code: category.code }, // Use code for unique constraint
      update: {},
      create: category,
    });
  }
}

// COURSES (START SMALL) - FIXED
async function seedCourses() {
  const courses = [
    { name: 'Computer Science', category: 'Science', status: true },
    { name: 'Nursing', category: 'Science', status: true },
    { name: 'Medicine and Surgery', category: 'Science', status: true },
    { name: 'Law', category: 'Arts', status: true },
    { name: 'Accounting', category: 'Commercial', status: true },
    { name: 'Business Administration', category: 'Commercial', status: true },
  ];

  for (const course of courses) {
    await prisma.crosscheckCourse.upsert({ // Changed from 'course' to 'crosscheckCourse'
      where: { name: course.name }, // This will only work if 'name' is @unique in your schema
      update: {},
      create: {
        name: course.name,
        category: course.category,
        status: course.status,
      },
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

// JAMB GENERAL CUT-OFFS (YEARLY RULE) - FIXED
async function seedJambGeneralCutoffs() {
  const year = await prisma.admissionYear.findFirst({
    where: { year: 2025 },
  });

  if (!year) {
    console.error('Admission year not found!');
    return;
  }

  const categories = await prisma.schoolCategory.findMany();

  const cutoffs = {
    'University': 200,
    'Polytechnic': 150,
    'College of Education': 100,
    'Technical Institution': 100,
  };

  for (const category of categories) {
    // Convert category name to proper key
    const categoryName = category.name as keyof typeof cutoffs;
    
    await prisma.jambGeneralCutoff.upsert({
      where: {
        admissionYearId_schoolCategoryId: {
          admissionYearId: year.id,
          schoolCategoryId: category.id,
        },
      },
      update: { minScore: cutoffs[categoryName] || 100 },
      create: {
        admissionYearId: year.id,
        schoolCategoryId: category.id,
        minScore: cutoffs[categoryName] || 100,
      },
    });
  }
}

// COURSE BENCHMARK CUT-OFFS - FIXED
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
    const course = await prisma.crosscheckCourse.findFirst({ // Changed from 'course' to 'crosscheckCourse'
      where: { name: item.course },
    });

    if (!course) {
      console.warn(`Course ${item.course} not found, skipping...`);
      continue;
    }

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