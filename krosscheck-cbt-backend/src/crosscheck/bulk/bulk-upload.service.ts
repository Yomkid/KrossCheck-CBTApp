// /src/crosscheck/bulk/bulk-upload.service.ts
import { Injectable, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { parse as csvParse } from 'csv-parse/sync';
import * as XLSX from 'xlsx';
import {
  CourseOlevelRequirement,
  CourseJambSubject
} from '@prisma/client';

// Define types for the requirement objects
type OlevelRequirementInput = {
  courseId: string;
  subjectId: string;
  minGrade: number;
  isCompulsory: boolean;
  groupKey: string | null;
};

type JambRequirementInput = {
  courseId: string;
  subjectId: string;
  isCompulsory: boolean;
  groupKey: string | null;
  order: number;
};

@Injectable()
export class BulkUploadService {
  constructor(private prisma: PrismaService) { }

  // ─── Universal parser ───────────────────────────────────────────
  async parseFile(
    file: Express.Multer.File | undefined,
    jsonBody: string | undefined,
    expectedFields: string[],
  ): Promise<Record<string, any>[]> {
    // JSON body (no file) — admin pasted raw JSON
    if (!file && jsonBody) {
      try {
        const parsed = JSON.parse(jsonBody);
        return Array.isArray(parsed) ? parsed : [parsed];
      } catch {
        throw new BadRequestException('Invalid JSON');
      }
    }

    if (!file) throw new BadRequestException('No file or data provided');

    const ext = file.originalname.split('.').pop()?.toLowerCase();

    if (ext === 'json') {
      try {
        return JSON.parse(file.buffer.toString('utf-8'));
      } catch {
        throw new BadRequestException('Invalid JSON file');
      }
    }

    if (ext === 'csv') {
      return this.parseCSV(file.buffer, expectedFields);
    }

    if (ext === 'xlsx' || ext === 'xls') {
      return this.parseXLSX(file.buffer, expectedFields);
    }

    throw new BadRequestException(`Unsupported file type: .${ext}. Use .csv, .xlsx, or .json`);
  }

  private parseCSV(buffer: Buffer, expectedFields: string[]): Record<string, any>[] {
    try {
      const records = csvParse<Record<string, any>>(buffer, {
        columns: true,         // use first row as headers
        skip_empty_lines: true,
        trim: true,
        cast: true,            // auto-cast numbers and booleans
      });

      this.validateHeaders(records[0] ? Object.keys(records[0]) : [], expectedFields);
      return records;
    } catch (e: any) {
      throw new BadRequestException(`CSV parse error: ${e.message}`);
    }
  }

  private parseXLSX(buffer: Buffer, expectedFields: string[]): Record<string, any>[] {
    try {
      const workbook = XLSX.read(buffer, { type: 'buffer' });
      const sheetName = workbook.SheetNames[0]; // always use first sheet
      const sheet = workbook.Sheets[sheetName];
      const records = XLSX.utils.sheet_to_json(sheet, { defval: null });

      if (records.length === 0) throw new BadRequestException('Sheet is empty');

      this.validateHeaders(Object.keys(records[0] as object), expectedFields);
      return records as Record<string, any>[];
    } catch (e: any) {
      if (e instanceof BadRequestException) throw e;
      throw new BadRequestException(`XLSX parse error: ${e.message}`);
    }
  }

  private validateHeaders(actual: string[], expected: string[]) {
    // Only require fields that are in expected — warn on extras, fail on missing required
    const requiredFields = expected.filter(f => !f.startsWith('?')); // prefix ? = optional
    const missing = requiredFields.filter(f => !actual.includes(f));
    if (missing.length > 0) {
      throw new BadRequestException(
        `Missing required columns: ${missing.join(', ')}. Expected: ${expected.join(', ')}`
      );
    }
  }

  // ─── Import handlers ─────────────────────────────────────────────

  async importSubjects(rows: Record<string, any>[]) {
    const result = { total: rows.length, created: 0, skipped: 0, errors: [] as string[] };

    for (const row of rows) {
      const name = String(row.name || '').trim();
      const code = String(row.code || '').trim().toUpperCase();

      if (!name || !code) {
        result.errors.push(`Row skipped — missing name or code: ${JSON.stringify(row)}`);
        result.skipped++;
        continue;
      }

      try {
        const existing = await this.prisma.olevelSubject.findUnique({ where: { code } });
        if (existing) {
          result.skipped++;
          result.errors.push(`Subject with code ${code} already exists — skipped`);
          continue;
        }

        await this.prisma.olevelSubject.create({
          data: {
            name,
            code,
            isGlobalCompulsory: this.parseBool(row.isGlobalCompulsory, false),
            status: this.parseBool(row.status, true),
          },
        });
        result.created++;
      } catch (e: any) {
        result.errors.push(`${name}: ${e.message}`);
        result.skipped++;
      }
    }

    return result;
  }

  async importCourses(rows: Record<string, any>[]) {
    const result = { total: rows.length, created: 0, skipped: 0, errors: [] as string[] };

    for (const row of rows) {
      const name = String(row.name || '').trim();
      const category = String(row.category || '').trim();

      if (!name || !category) {
        result.errors.push(`Row skipped — missing name or category: ${JSON.stringify(row)}`);
        result.skipped++;
        continue;
      }

      try {
        const existing = await this.prisma.crosscheckCourse.findFirst({ where: { name } });
        if (existing) {
          result.skipped++;
          result.errors.push(`Course "${name}" already exists — skipped`);
          continue;
        }

        await this.prisma.crosscheckCourse.create({
          data: {
            name,
            category,
            description: row.description ? String(row.description).trim() : null,
            status: this.parseBool(row.status, true),
          },
        });
        result.created++;
      } catch (e: any) {
        result.errors.push(`${name}: ${e.message}`);
        result.skipped++;
      }
    }

    return result;
  }

  async importSchools(rows: Record<string, any>[]) {
    const result = { total: rows.length, created: 0, skipped: 0, errors: [] as string[] };

    // Pre-fetch all categories for lookup by code or name
    const categories = await this.prisma.schoolCategory.findMany();
    const catByCode = new Map(categories.map(c => [c.code.toUpperCase(), c]));
    const catByName = new Map(categories.map(c => [c.name.toLowerCase(), c]));

    for (const row of rows) {
      const name = String(row.name || '').trim();
      const ownership = String(row.ownership || '').trim().toUpperCase();
      const categoryRef = String(row.categoryCode || row.categoryName || '').trim();

      if (!name || !ownership || !categoryRef) {
        result.errors.push(`Row skipped — missing name, ownership, or category: ${JSON.stringify(row)}`);
        result.skipped++;
        continue;
      }

      // Resolve category by code first, then by name
      const category = catByCode.get(categoryRef.toUpperCase()) || catByName.get(categoryRef.toLowerCase());
      if (!category) {
        result.errors.push(`School "${name}" skipped — unknown category: ${categoryRef}`);
        result.skipped++;
        continue;
      }

      try {
        const existing = await this.prisma.school.findFirst({ where: { name } });
        if (existing) {
          result.skipped++;
          result.errors.push(`School "${name}" already exists — skipped`);
          continue;
        }

        await this.prisma.school.create({
          data: {
            name,
            categoryId: category.id,
            ownership,
            status: this.parseBool(row.status, true),
          },
        });
        result.created++;
      } catch (e: any) {
        result.errors.push(`${name}: ${e.message}`);
        result.skipped++;
      }
    }

    return result;
  }

  async importCutoffs(rows: Record<string, any>[]) {
    const result = { total: rows.length, upserted: 0, skipped: 0, errors: [] as string[] };

    // Pre-fetch lookup maps
    const [schools, courses, years] = await Promise.all([
      this.prisma.school.findMany({ select: { id: true, name: true } }),
      this.prisma.crosscheckCourse.findMany({ select: { id: true, name: true } }),
      this.prisma.admissionYear.findMany({ select: { id: true, year: true } }),
    ]);

    const schoolByName = new Map(schools.map(s => [s.name.toLowerCase(), s]));
    const courseByName = new Map(courses.map(c => [c.name.toLowerCase(), c]));
    const yearByValue = new Map(years.map(y => [y.year, y]));

    for (const row of rows) {
      const schoolName = String(row.schoolName || '').trim();
      const courseName = String(row.courseName || '').trim();
      const yearValue = parseInt(String(row.admissionYear || ''));
      const score = parseInt(String(row.cutoffScore || ''));

      if (!schoolName || !courseName || isNaN(yearValue) || isNaN(score)) {
        result.errors.push(`Row skipped — missing or invalid fields: ${JSON.stringify(row)}`);
        result.skipped++;
        continue;
      }

      const schoolItem = schoolByName.get(schoolName.toLowerCase());
      const courseItem = courseByName.get(courseName.toLowerCase());
      const yearItem = yearByValue.get(yearValue);

      if (!schoolItem) {
        result.errors.push(`Unknown school: ${schoolName}`);
        result.skipped++;
        continue;
      }
      if (!courseItem) {
        result.errors.push(`Unknown course: ${courseName}`);
        result.skipped++;
        continue;
      }
      if (!yearItem) {
        result.errors.push(`Unknown admission year: ${yearValue}`);
        result.skipped++;
        continue;
      }

      try {
        await this.prisma.schoolCourseCutoff.upsert({
          where: {
            admissionYearId_schoolId_courseId: {
              admissionYearId: yearItem.id,
              schoolId: schoolItem.id,
              courseId: courseItem.id,
            },
          },
          update: { cutoffScore: score },
          create: {
            schoolId: schoolItem.id,
            courseId: courseItem.id,
            admissionYearId: yearItem.id,
            cutoffScore: score,
          },
        });
        result.upserted++;
      } catch (e: any) {
        result.errors.push(`${schoolName}/${courseName}: ${e.message}`);
        result.skipped++;
      }
    }

    return result;
  }

  // Also fix the importCutoffsForYear method (if you keep it)
  async importCutoffsForYear(
    rows: Record<string, any>[],
    admissionYearId: string,
  ) {
    const result = { total: rows.length, upserted: 0, skipped: 0, errors: [] as string[] };

    // Pre-fetch lookup maps
    const [schools, courses] = await Promise.all([
      this.prisma.school.findMany({ select: { id: true, name: true } }),
      this.prisma.crosscheckCourse.findMany({ select: { id: true, name: true } }),
    ]);

    const schoolByName = new Map(schools.map(s => [s.name.toLowerCase(), s]));
    const courseByName = new Map(courses.map(c => [c.name.toLowerCase(), c]));

    for (const row of rows) {
      const schoolName = String(row.schoolName || '').trim();
      const courseName = String(row.courseName || '').trim();
      const score = parseInt(String(row.cutoffScore || ''));

      if (!schoolName || !courseName || isNaN(score)) {
        result.errors.push(`Row skipped — missing or invalid fields: ${JSON.stringify(row)}`);
        result.skipped++;
        continue;
      }

      const schoolItem = schoolByName.get(schoolName.toLowerCase());
      const courseItem = courseByName.get(courseName.toLowerCase());

      if (!schoolItem) {
        result.errors.push(`Unknown school: ${schoolName}`);
        result.skipped++;
        continue;
      }
      if (!courseItem) {
        result.errors.push(`Unknown course: ${courseName}`);
        result.skipped++;
        continue;
      }

      try {
        await this.prisma.schoolCourseCutoff.upsert({
          where: {
            admissionYearId_schoolId_courseId: {
              admissionYearId,
              schoolId: schoolItem.id,
              courseId: courseItem.id,
            },
          },
          update: { cutoffScore: score },
          create: {
            schoolId: schoolItem.id,
            courseId: courseItem.id,
            admissionYearId,
            cutoffScore: score,
          },
        });
        result.upserted++;
      } catch (e: any) {
        result.errors.push(`${schoolName}/${courseName}: ${e.message}`);
        result.skipped++;
      }
    }

    return result;
  }

  // ─── Template generator ─────────────────────────────────────────
  // Returns a CSV string the admin can download as a starting point
  getTemplate(entity: 'subjects' | 'courses' | 'schools' | 'cutoffs'): string {
    const templates: Record<string, string> = {
      subjects: 'name,code,isGlobalCompulsory,status\nMathematics,MTH,false,true\nEnglish Language,ENG,true,true',
      courses: 'name,category,description,status\nMedicine,Health Sciences,MBBS programme,true\nLaw,Social Sciences,,true',
      schools: 'name,categoryCode,ownership,status\nUniversity of Lagos,FEDERAL,Government,true\nCovenant University,PRIVATE,Private,true',
      cutoffs: 'schoolName,courseName,admissionYear,cutoffScore\nUniversity of Lagos,Medicine,2024,280\nUniversity of Lagos,Law,2024,240',
    };

    return templates[entity] ?? '';
  }

  // ─── Utility ─────────────────────────────────────────────────────
  private parseBool(value: any, defaultVal: boolean): boolean {
    if (value === undefined || value === null || value === '') return defaultVal;
    if (typeof value === 'boolean') return value;
    const s = String(value).toLowerCase().trim();
    if (s === 'true' || s === 'yes' || s === '1') return true;
    if (s === 'false' || s === 'no' || s === '0') return false;
    return defaultVal;
  }








  // ============================================
  // NEW: COURSE REQUIREMENTS BULK IMPORT
  // ============================================

  /**
   * Import course requirements from CSV/Excel/JSON
   * Expected columns:
   * - courseName (required)
   * - courseCategory (optional)
   * - olevelCompulsory: comma-separated subject names (e.g., "English Language, Mathematics")
   * - olevelElective: comma-separated subject names
   * - olevelElectiveCount: number required from elective list (default: 3)
   * - olevelMinGrade: e.g., "C6" (default: C6)
   * - olevelGroups: JSON array for slashed subjects (optional)
   * - utmeCompulsory: comma-separated subject names
   * - utmeElective: comma-separated subject names
   * - utmeElectiveCount: number required from elective list (default: 2)
   */
  // ============================================
  // COURSE REQUIREMENTS BULK IMPORT
  // ============================================

  async importCourseRequirements(rows: Record<string, any>[]) {
    const result = {
      total: rows.length,
      processed: 0,
      skipped: 0,
      errors: [] as string[],
      details: [] as { courseName: string; action: string; warnings?: string[] }[]
    };

    // Pre-fetch all subjects for fast lookup
    const subjects = await this.prisma.olevelSubject.findMany({
      where: { status: true },
      select: { id: true, name: true, code: true }
    });

    const subjectByName = new Map(
      subjects.map(s => [this.normalizeSubjectName(s.name), s])
    );

    // Fixed: Handle null codes safely
    const subjectByCode = new Map(
      subjects.filter(s => s.code !== null).map(s => [s.code!.toLowerCase(), s])
    );

    for (const row of rows) {
      try {
        const courseName = this.normalizeString(row.courseName || row.course || '');
        if (!courseName) {
          result.errors.push(`Row ${result.processed + 1}: Missing courseName`);
          result.skipped++;
          continue;
        }

        // Find or create course
        let course = await this.prisma.crosscheckCourse.findFirst({
          where: { name: { mode: 'insensitive', equals: courseName } }
        });

        let action = 'updated';
        if (!course) {
          // Normalize to Title Case before creating
          const normalizedName = this.normalizeCourseName(courseName);
          course = await this.prisma.crosscheckCourse.create({
            data: {
              name: normalizedName,
              category: row.courseCategory || 'General',
              status: true,
            }
          });
          action = 'created';
        }

        const warnings: string[] = [];

        // Process O'Level Requirements
        await this.processOlevelRequirementsBulk(
          course.id,
          row,
          subjectByName,
          subjectByCode,
          warnings
        );

        // Process UTME Requirements
        await this.processUtmeRequirementsBulk(
          course.id,
          row,
          subjectByName,
          subjectByCode,
          warnings
        );

        result.processed++;
        result.details.push({ courseName, action, warnings: warnings.length ? warnings : undefined });

      } catch (e: any) {
        result.errors.push(`${row.courseName || 'Unknown'}: ${e.message}`);
        result.skipped++;
      }
    }

    return result;
  }

  private async processOlevelRequirementsBulk(
    courseId: string,
    row: Record<string, any>,
    subjectByName: Map<string, any>,
    subjectByCode: Map<string, any>,
    warnings: string[]
  ) {
    // Delete existing O'Level requirements
    await this.prisma.courseOlevelRequirement.deleteMany({
      where: { courseId }
    });

    const requirementsMap = new Map<string, OlevelRequirementInput>(); // Use Map to deduplicate by subjectId
    const minGrade = this.gradeToNumber(row.olevelMinGrade || 'C6');

    // 1. Process compulsory subjects
    const compulsorySubjects = this.parseCommaList(row.olevelCompulsory);
    for (const subjectName of compulsorySubjects) {
      const subject = this.findSubject(subjectName, subjectByName, subjectByCode);
      if (!subject) {
        warnings.push(`O'Level subject not found: ${subjectName}`);
        continue;
      }
      // Only add if not already present
      if (!requirementsMap.has(subject.id)) {
        requirementsMap.set(subject.id, {
          courseId,
          subjectId: subject.id,
          minGrade,
          isCompulsory: true,
          groupKey: null,
        });
      }
    }

    // 2. Process elective subjects with group
    const electiveSubjects = this.parseCommaList(row.olevelElective);
    const electiveCount = parseInt(row.olevelElectiveCount) || 3;
    const electiveGroupKey = row.olevelElectiveGroupKey || `ANY_${electiveCount}_ELECTIVE`;

    for (const subjectName of electiveSubjects) {
      const subject = this.findSubject(subjectName, subjectByName, subjectByCode);
      if (!subject) {
        warnings.push(`O'Level elective subject not found: ${subjectName}`);
        continue;
      }
      // Only add if not already present (and not already compulsory)
      if (!requirementsMap.has(subject.id)) {
        requirementsMap.set(subject.id, {
          courseId,
          subjectId: subject.id,
          minGrade,
          isCompulsory: false,
          groupKey: electiveGroupKey,
        });
      }
    }

    // 3. Process custom groups
    let customGroups = row.olevelGroups;
    if (customGroups) {
      if (typeof customGroups === 'string') {
        try {
          customGroups = JSON.parse(customGroups);
        } catch {
          warnings.push('Invalid JSON in olevelGroups');
          customGroups = null;
        }
      }

      if (customGroups && Array.isArray(customGroups)) {
        for (const group of customGroups) {
          const groupKey = group.groupKey;
          const groupMinGrade = this.gradeToNumber(group.minGrade || 'C6');
          const requiredCount = this.extractRequiredCount(groupKey) || 1;

          const finalGroupKey = groupKey.startsWith('ANY_')
            ? groupKey
            : `ANY_${requiredCount}_${groupKey.toUpperCase()}`;

          for (const subjectName of group.subjects) {
            const subject = this.findSubject(subjectName, subjectByName, subjectByCode);
            if (!subject) {
              warnings.push(`Subject not found for group ${groupKey}: ${subjectName}`);
              continue;
            }
            // Only add if not already present
            if (!requirementsMap.has(subject.id)) {
              requirementsMap.set(subject.id, {
                courseId,
                subjectId: subject.id,
                minGrade: groupMinGrade,
                isCompulsory: false,
                groupKey: finalGroupKey,
              });
            }
          }
        }
      }
    }

    const requirements = Array.from(requirementsMap.values());

    if (requirements.length > 0) {
      // Use createMany with skipDuplicates option (Prisma 5.0+)
      await this.prisma.courseOlevelRequirement.createMany({
        data: requirements,
        skipDuplicates: true, // This prevents unique constraint errors
      });
    }
  }

  private async processUtmeRequirementsBulk(
    courseId: string,
    row: Record<string, any>,
    subjectByName: Map<string, any>,
    subjectByCode: Map<string, any>,
    warnings: string[]
  ) {
    // Delete existing UTME requirements
    await this.prisma.courseJambSubject.deleteMany({
      where: { courseId }
    });

    const requirementsMap = new Map<string, JambRequirementInput>();
    let order = 1;

    // 1. Process compulsory subjects
    const compulsorySubjects = this.parseCommaList(row.utmeCompulsory);
    for (const subjectName of compulsorySubjects) {
      const subject = this.findSubject(subjectName, subjectByName, subjectByCode);
      if (!subject) {
        warnings.push(`UTME subject not found: ${subjectName}`);
        continue;
      }
      if (!requirementsMap.has(subject.id)) {
        requirementsMap.set(subject.id, {
          courseId,
          subjectId: subject.id,
          isCompulsory: true,
          groupKey: null,
          order: order++,
        });
      }
    }

    // 2. Process elective subjects with group
    const electiveSubjects = this.parseCommaList(row.utmeElective);
    const electiveCount = parseInt(row.utmeElectiveCount) || 2;
    const electiveGroupKey = row.utmeElectiveGroupKey || `ANY_${electiveCount}_UTME`;

    for (const subjectName of electiveSubjects) {
      const subject = this.findSubject(subjectName, subjectByName, subjectByCode);
      if (!subject) {
        warnings.push(`UTME elective subject not found: ${subjectName}`);
        continue;
      }
      if (!requirementsMap.has(subject.id)) {
        requirementsMap.set(subject.id, {
          courseId,
          subjectId: subject.id,
          isCompulsory: false,
          groupKey: electiveGroupKey,
          order: order++,
        });
      }
    }

    // 3. Process custom UTME groups
    let customGroups = row.utmeGroups;
    if (customGroups) {
      if (typeof customGroups === 'string') {
        try {
          customGroups = JSON.parse(customGroups);
        } catch {
          warnings.push('Invalid JSON in utmeGroups');
          customGroups = null;
        }
      }

      if (customGroups && Array.isArray(customGroups)) {
        for (const group of customGroups) {
          const groupKey = group.groupKey;
          const requiredCount = this.extractRequiredCount(groupKey) || 1;

          const finalGroupKey = groupKey.startsWith('ANY_')
            ? groupKey
            : `ANY_${requiredCount}_${groupKey.toUpperCase()}`;

          for (const subjectName of group.subjects) {
            const subject = this.findSubject(subjectName, subjectByName, subjectByCode);
            if (!subject) {
              warnings.push(`UTME subject not found for group ${groupKey}: ${subjectName}`);
              continue;
            }
            if (!requirementsMap.has(subject.id)) {
              requirementsMap.set(subject.id, {
                courseId,
                subjectId: subject.id,
                isCompulsory: false,
                groupKey: finalGroupKey,
                order: order++,
              });
            }
          }
        }
      }
    }

    const requirements = Array.from(requirementsMap.values());

    if (requirements.length > 0) {
      await this.prisma.courseJambSubject.createMany({
        data: requirements,
        skipDuplicates: true,
      });
    }
  }



  // Add this method with other helpers (around line 700)
  private normalizeCourseName(name: string): string {
    if (!name) return '';
    return name
      .toLowerCase()
      .split(' ')
      .map(word => word.charAt(0).toUpperCase() + word.slice(1))
      .join(' ');
  }


  // ============================================
  // TEMPLATE GENERATORS
  // ============================================


  getCourseRequirementsTemplate(): string {
    const headers = [
      'courseName',
      'courseCategory',
      'olevelCompulsory',
      'olevelElective',
      'olevelElectiveCount',
      'olevelMinGrade',
      'olevelGroups',
      'utmeCompulsory',
      'utmeElective',
      'utmeElectiveCount',
      'utmeGroups'
    ];

    const exampleRow = [
      'ACCOUNTANCY',
      'Management',
      '"English Language, Mathematics"',
      '"Economics, Business Methods, Business Studies, Principles of Accounts, Book Keeping"',
      '3',
      'C6',
      '[{"groupKey":"ANY_1_SCIENCE","subjects":["Biology","Agricultural Science"],"minGrade":"C6"}]',
      '"English Language, Mathematics"',
      '"Principal of Account, Economics, Commerce, Government, Geography"',
      '2',
      ''
    ];

    return [headers.join(','), exampleRow.join(',')].join('\n');
  }

  // ============================================
  // HELPER METHODS
  // ============================================

  private normalizeString(str: string): string {
    return str?.trim().replace(/\s+/g, ' ') || '';
  }

  private normalizeSubjectName(name: string): string {
    return name
      .toLowerCase()
      .trim()
      .replace(/[\/\-\(\)]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  }

  private findSubject(name: string, byName: Map<string, any>, byCode: Map<string, any>): any {
    const normalized = this.normalizeSubjectName(name);

    let subject = byName.get(normalized);
    if (subject) return subject;

    subject = byCode.get(normalized);
    if (subject) return subject;

    for (const [key, value] of byName) {
      if (key.includes(normalized) || normalized.includes(key)) {
        return value;
      }
    }

    return null;
  }

  private parseCommaList(value: any): string[] {
    if (!value) return [];
    if (Array.isArray(value)) return value;
    if (typeof value === 'string') {
      return value.split(',').map(s => s.trim()).filter(s => s);
    }
    return [];
  }

  private gradeToNumber(grade: string): number {
    const gradeMap: Record<string, number> = {
      'A1': 1, 'A': 1,
      'B2': 2, 'B': 2,
      'B3': 3,
      'C4': 4,
      'C5': 5,
      'C6': 6, 'C': 6,
      'D7': 7, 'D': 7, 'P7': 7,
      'E8': 8, 'E': 8, 'P8': 8,
      'F9': 9, 'F': 9,
    };
    return gradeMap[grade.toUpperCase()] || 6;
  }

  private extractRequiredCount(groupKey: string): number | null {
    const match = groupKey.match(/ANY_(\d+)/);
    return match ? parseInt(match[1]) : null;
  }


  async importCourseCutoffs(rows: Record<string, any>[]) {
    const result = {
      total: rows.length,
      upserted: 0,
      skipped: 0,
      errors: [] as string[]
    };

    // Pre-fetch all courses for lookup
    const courses = await this.prisma.crosscheckCourse.findMany({
      select: { id: true, name: true }
    });

    const courseByName = new Map(
      courses.map(c => [c.name.toLowerCase().trim(), c])
    );

    for (const row of rows) {
      const courseName = String(row.courseName || row.course || '').trim();
      const score = parseInt(String(row.recommendedScore || row.cutoffScore || ''));

      if (!courseName || isNaN(score)) {
        result.errors.push(`Row skipped — missing courseName or score: ${JSON.stringify(row)}`);
        result.skipped++;
        continue;
      }

      const course = courseByName.get(courseName.toLowerCase().trim());
      if (!course) {
        result.errors.push(`Unknown course: ${courseName}`);
        result.skipped++;
        continue;
      }

      try {
        await this.prisma.courseCutoff.upsert({
          where: { courseId: course.id },
          update: { recommendedScore: score },
          create: {
            courseId: course.id,
            recommendedScore: score,
          },
        });
        result.upserted++;
      } catch (e: any) {
        result.errors.push(`${courseName}: ${e.message}`);
        result.skipped++;
      }
    }

    return result;
  }

}