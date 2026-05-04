// /src/crosscheck/dto/bulk-import-requirements.dto.ts
export class BulkImportCourseRequirementDto {
  courseName: string;
  courseCategory?: string;
  
  // O'Level Requirements
  olevelCompulsory?: string[];  // Array of subject names
  olevelElective?: string[];    // Array of subject names
  olevelElectiveCount?: number;  // How many needed from elective list (default: 3)
  olevelElectiveGroupKey?: string; // e.g., "ANY_3_ELECTIVE"
  olevelMinGrade?: string; // Default: "C6"
  
  // UTME Requirements
  utmeCompulsory?: string[];
  utmeElective?: string[];
  utmeElectiveCount?: number;
  utmeElectiveGroupKey?: string;
  
  // For complex slashed subjects (e.g., Biology/Agricultural Science)
  olevelGroups?: OlevelGroup[];
  utmeGroups?: UtmeGroup[];
}

interface OlevelGroup {
  groupKey: string;  // e.g., "ANY_1_SCIENCE"
  subjects: string[];
  minGrade?: string;
  required?: number; // Default from groupKey (e.g., "ANY_1" -> 1)
}

interface UtmeGroup {
  groupKey: string;
  subjects: string[];
}

// Simplified row format for CSV/Excel
export interface CourseRequirementRow {
  courseName: string;
  courseCategory?: string;
  olevelCompulsory: string;  // Comma-separated
  olevelElective: string;    // Comma-separated
  olevelElectiveCount: number;
  olevelGroups?: string;      // JSON string of groups
  utmeCompulsory: string;
  utmeElective: string;
  utmeElectiveCount: number;
  utmeGroups?: string;        // JSON string of groups
}