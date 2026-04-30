// /src/crosscheck/bulk/bulk-upload.service.ts
import { Injectable, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { parse as csvParse } from 'csv-parse/sync';
import * as XLSX from 'xlsx';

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
}