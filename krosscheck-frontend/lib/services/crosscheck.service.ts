// /src/lib/api/services/crosscheck.service.ts
import apiClient from '@/lib/api/client'

// ============================================================
// TYPES
// ============================================================

export interface OlevelSubject {
    id: string
    name: string
    code: string | null
    isGlobalCompulsory: boolean
    status: boolean
    createdAt: string
    updatedAt: string
    _count?: {
        courseOlevelRequirements: number
        courseJambSubjects: number
        olevelResults: number
    }
}

export interface CrosscheckCourse {
    id: string
    name: string
    category: string
    description: string | null
    status: boolean
    createdAt: string
    updatedAt: string
    cutoffs?: CourseCutoff | null
    _count?: {
        olevelRequirements: number
        jambSubjects: number
        schoolCourses: number
        crosscheckRequests: number
    }
}

export interface CourseOlevelRequirement {
    id: string
    courseId: string
    subjectId: string
    minGrade: number
    isCompulsory: boolean
    groupKey: string | null
    subject?: Pick<OlevelSubject, 'id' | 'name' | 'code'>
    createdAt: string
    updatedAt: string
}

export interface CourseJambSubject {
    id: string
    courseId: string
    subjectId: string
    isCompulsory: boolean
    groupKey: string | null
    order: number
    subject?: Pick<OlevelSubject, 'id' | 'name' | 'code'>
    createdAt: string
    updatedAt: string
}

export interface CourseCutoff {
    id: string
    courseId: string
    recommendedScore: number
    createdAt: string
    updatedAt: string
}

export interface School {
    id: string
    name: string
    categoryId: string
    ownership: string
    status: boolean
    category?: SchoolCategory
    createdAt: string
    updatedAt: string
    _count?: {
        courses: number
        cutoffs: number
        crosscheckRequests: number
    }
}

export interface SchoolCategory {
    id: string
    name: string
    code: string
    createdAt: string
    updatedAt: string
}

export interface AdmissionYear {
    id: string
    year: number
    isActive: boolean
    createdAt: string
    updatedAt: string
}

export interface JambGeneralCutoff {
    id: string
    admissionYearId: string
    schoolCategoryId: string
    minScore: number
    year?: Pick<AdmissionYear, 'id' | 'year'>
    category?: Pick<SchoolCategory, 'id' | 'name' | 'code'>
    createdAt: string
    updatedAt: string
}

export interface SchoolCourseCutoff {
    id: string
    admissionYearId: string
    schoolId: string
    courseId: string
    cutoffScore: number
    year?: Pick<AdmissionYear, 'id' | 'year'>
    school?: Pick<School, 'id' | 'name'>
    course?: Pick<CrosscheckCourse, 'id' | 'name'>
    createdAt: string
    updatedAt: string
}

export interface SchoolCourseSubjectOverride {
    id: string
    schoolId: string
    courseId: string
    subjectId: string
    ruleType: 'required' | 'forbidden'
    note: string | null
    school?: Pick<School, 'id' | 'name'>
    course?: Pick<CrosscheckCourse, 'id' | 'name'>
    subject?: Pick<OlevelSubject, 'id' | 'name' | 'code'>
    createdAt: string
    updatedAt: string
}

export interface AcademicProfile {
    id: string;
    createdByUserId: string;
    userId?: string;  // Add this
    fullName: string | null;
    jambScore: number | null;
    jambYear: number | null;
    sittings: number;
    isTemporary?: boolean;  // Add this
    createdAt: string;
    updatedAt: string;
    olevelResults?: OlevelResult[];
    jambSubjects?: ProfileJambSubject[];
}


export interface OlevelResult {
    id: string
    profileId: string
    subjectId: string
    grade: number
    sitting: number
    subject?: Pick<OlevelSubject, 'id' | 'name' | 'code'>
    createdAt: string
    updatedAt: string
}

export interface ProfileJambSubject {
    id: string
    profileId: string
    subjectId: string
    score: number | null
    subject?: Pick<OlevelSubject, 'id' | 'name' | 'code'>
    createdAt: string
    updatedAt: string
}

export interface CrosscheckFailReason {
    id: string
    crosscheckId: string
    reasonType: 'olevel' | 'jamb' | 'cutoff' | 'general'
    message: string
    details: any | null
    createdAt: string
}

export interface CrosscheckRequest {
    id: string
    userId: string
    profileId: string
    courseId: string
    schoolId: string | null
    admissionYearId: string
    finalCutoff: number | null
    eligibilityStatus: EligibilityStatus
    failReasons?: CrosscheckFailReason[]
    course?: Pick<CrosscheckCourse, 'id' | 'name' | 'category'>
    school?: Pick<School, 'id' | 'name'> | null
    year?: Pick<AdmissionYear, 'id' | 'year'>
    createdAt: string
}

// ─── Eligibility Check Types ───
export type EligibilityStatus = 'eligible' | 'partial' | 'not_eligible'

export interface OlevelCheckResult {
    passed: boolean
    message: string
    details: {
        fails: string[]
        warnings: string[]
        totalRequirements: number
        metRequirements: number
    }
}

export interface JambCheckResult {
    passed: boolean
    message: string
    details: {
        fails: string[]
        totalRequired: number
        metCount: number
    }
}

export interface CutoffCheckResult {
    passed: boolean
    cutoff: number | null
    message: string
    details: {
        jambScore: number
        requiredCutoff: number | null
        difference: number | null
    }
}

export interface EligibilityChecks {
    isEligible: boolean
    finalCutoff: number | null
    failReasons: { type: string; message: string; details: any }[]
    olevel: OlevelCheckResult
    jamb: JambCheckResult
    cutoff: CutoffCheckResult
}

export interface EligibilityResponse extends CrosscheckRequest {
    checks: EligibilityChecks
}

// ─── Simple Run Result (from /crosscheck/run) ───
export interface RunCrosscheckResult {
    status: EligibilityStatus
    finalCutoff: number | null
    reasons: string[]
}

// ─── System Status ───
export interface CrosscheckStatus {
    summary: {
        totalSubjects: number
        totalCourses: number
        englishSubjectConfigured: boolean
        coursesWithOlevel: number
        coursesWithJamb: number
        coursesWithCutoff: number
    }
    status: {
        subjects: 'complete' | 'warning' | 'missing'
        courses: 'complete' | 'warning' | 'missing'
        jamb: 'complete' | 'warning' | 'missing'
        cutoffs: 'complete' | 'warning' | 'missing'
    }
    missing: {
        englishSubject: boolean
        coursesWithoutOlevel: number
        coursesWithoutJamb: number
        coursesWithoutCutoff: number
    }
}

export interface PaginatedResponse<T> {
    items: T[]
    pagination: {
        page: number
        limit: number
        total: number
        pages: number
    }
}

// ============================================================
// SERVICE
// ============================================================

export const crosscheckService = {

    // ============================================================
    // SUBJECTS
    // ============================================================
    subjects: {
        list(query: { search?: string; status?: 'active' | 'inactive' | 'all'; page?: number; limit?: number } = {}) {
            return apiClient
                .get<PaginatedResponse<OlevelSubject>>('/crosscheck/subjects', { params: query })
                .then((r) => r.data)
        },

        getOne(id: string) {
            return apiClient
                .get<OlevelSubject>(`/crosscheck/subjects/${id}`)
                .then((r) => r.data)
        },

        create(dto: { name: string; code: string; isGlobalCompulsory?: boolean; status?: boolean }) {
            return apiClient
                .post<OlevelSubject>('/crosscheck/subjects', dto)
                .then((r) => r.data)
        },

        update(id: string, dto: { name?: string; code?: string; isGlobalCompulsory?: boolean; status?: boolean }) {
            return apiClient
                .put<OlevelSubject>(`/crosscheck/subjects/${id}`, dto)
                .then((r) => r.data)
        },

        remove(id: string) {
            return apiClient
                .delete<{ success: boolean }>(`/crosscheck/subjects/${id}`)
                .then((r) => r.data)
        },
    },

    // ============================================================
    // COURSES
    // ============================================================
    courses: {
        list(query: { search?: string; category?: string; status?: 'active' | 'inactive' | 'all'; page?: number; limit?: number } = {}) {
            return apiClient
                .get<PaginatedResponse<CrosscheckCourse>>('/crosscheck/courses', { params: query })
                .then((r) => r.data)
        },

        getOne(id: string) {
            return apiClient
                .get<CrosscheckCourse>(`/crosscheck/courses/${id}`)
                .then((r) => r.data)
        },

        create(dto: { name: string; category: string; description?: string; status?: boolean }) {
            return apiClient
                .post<CrosscheckCourse>('/crosscheck/courses', dto)
                .then((r) => r.data)
        },

        update(id: string, dto: { name?: string; category?: string; description?: string; status?: boolean }) {
            return apiClient
                .put<CrosscheckCourse>(`/crosscheck/courses/${id}`, dto)
                .then((r) => r.data)
        },

        remove(id: string) {
            return apiClient
                .delete<{ success: boolean }>(`/crosscheck/courses/${id}`)
                .then((r) => r.data)
        },

        // ── O'Level Requirements ──
        getOlevelRequirements(courseId: string) {
            return apiClient
                .get<CourseOlevelRequirement[]>(`/crosscheck/courses/${courseId}/olevel-requirements`)
                .then((r) => r.data)
        },

        updateOlevelRequirements(courseId: string, requirements: { subjectId: string; minGrade: number; isCompulsory?: boolean; groupKey?: string }[]) {
            return apiClient
                .post<CourseOlevelRequirement[]>(`/crosscheck/courses/${courseId}/olevel-requirements`, { requirements })
                .then((r) => r.data)
        },

        // ── JAMB Subjects ──
        getJambSubjects(courseId: string) {
            return apiClient
                .get<CourseJambSubject[]>(`/crosscheck/courses/${courseId}/jamb-subjects`)
                .then((r) => r.data)
        },

        updateJambSubjects(courseId: string, subjects: { subjectId: string; isCompulsory?: boolean; groupKey?: string; order?: number }[]) {
            return apiClient
                .post<CourseJambSubject[]>(`/crosscheck/courses/${courseId}/jamb-subjects`, { subjects })
                .then((r) => r.data)
        },

        // ── Cutoff ──
        getCutoff(courseId: string) {
            return apiClient
                .get<CourseCutoff | null>(`/crosscheck/courses/${courseId}/cutoff`)
                .then((r) => r.data)
        },

        updateCutoff(courseId: string, recommendedScore: number) {
            return apiClient
                .post<CourseCutoff>(`/crosscheck/courses/${courseId}/cutoff`, { recommendedScore })
                .then((r) => r.data)
        },
    },

    // ============================================================
    // SCHOOLS
    // ============================================================
    schools: {
        list(query: { search?: string; categoryId?: string; status?: boolean; page?: number; limit?: number } = {}) {
            return apiClient
                .get<PaginatedResponse<School>>('/crosscheck/schools', { params: query })
                .then((r) => r.data)
        },

        getOne(id: string) {
            return apiClient
                .get<School>(`/crosscheck/schools/${id}`)
                .then((r) => r.data)
        },

        create(dto: { name: string; categoryId: string; ownership: string; status?: boolean }) {
            return apiClient
                .post<School>('/crosscheck/schools', dto)
                .then((r) => r.data)
        },

        update(id: string, dto: { name?: string; categoryId?: string; ownership?: string; status?: boolean }) {
            return apiClient
                .put<School>(`/crosscheck/schools/${id}`, dto)
                .then((r) => r.data)
        },

        remove(id: string) {
            return apiClient
                .delete<{ success: boolean }>(`/crosscheck/schools/${id}`)
                .then((r) => r.data)
        },

        // ── School Categories ──
        listCategories() {
            return apiClient
                .get<SchoolCategory[]>('/crosscheck/schools/categories')
                .then((r) => r.data)
        },


        // ── School Categories CRUD (Full operations) ──
        createCategory(dto: { name: string; code: string }) {
            return apiClient
                .post<SchoolCategory>('/crosscheck/schools/categories', dto)
                .then((r) => r.data)
        },

        updateCategory(id: string, dto: { name?: string; code?: string }) {
            return apiClient
                .put<SchoolCategory>(`/crosscheck/schools/categories/${id}`, dto)
                .then((r) => r.data)
        },

        deleteCategory(id: string) {
            return apiClient
                .delete<{ success: boolean }>(`/crosscheck/schools/categories/${id}`)
                .then((r) => r.data)
        },

        getCategory(id: string) {
            return apiClient
                .get<SchoolCategory>(`/crosscheck/schools/categories/${id}`)
                .then((r) => r.data)
        },

        // ── School Course Cutoffs ──
        getCourseCutoffs(schoolId: string, query: { admissionYearId?: string } = {}) {
            return apiClient
                .get<SchoolCourseCutoff[]>(`/crosscheck/schools/${schoolId}/cutoffs`, { params: query })
                .then((r) => r.data)
        },

        upsertCourseCutoff(schoolId: string, dto: { courseId: string; admissionYearId: string; cutoffScore: number }) {
            return apiClient
                .post<SchoolCourseCutoff>(`/crosscheck/schools/${schoolId}/cutoffs`, dto)
                .then((r) => r.data)
        },

        // ── School Subject Overrides ──
        // ── School Subject Overrides ──
        getSubjectOverrides(schoolId: string, courseId: string) {
            // If courseId is empty, return empty array immediately
            if (!courseId || courseId.length === 0) {
                return Promise.resolve([]);
            }
            return apiClient
                .get<SchoolCourseSubjectOverride[]>(`/crosscheck/schools/${schoolId}/courses/${courseId}/overrides`)
                .then((r) => r.data)
                .catch(() => []); // Return empty array on error
        },

        upsertSubjectOverride(schoolId: string, courseId: string, dto: { subjectId: string; ruleType: 'required' | 'forbidden'; note?: string }) {
            return apiClient
                .post<SchoolCourseSubjectOverride>(`/crosscheck/schools/${schoolId}/courses/${courseId}/overrides`, dto)
                .then((r) => r.data)
        },

        removeSubjectOverride(schoolId: string, overrideId: string) {
            return apiClient
                .delete<{ success: boolean }>(`/crosscheck/schools/${schoolId}/overrides/${overrideId}`)
                .then((r) => r.data)
        },



    },


    // Add to crosscheck.service.ts

    // ============================================================
    // SCHOOL CUTOFFS
    // ============================================================
    schoolCutoffs: {
        get(schoolId: string, params?: {
            admissionYearId?: string;
            search?: string;
            minScore?: number;
            maxScore?: number;
        }) {
            return apiClient
                .get(`/crosscheck/schools/${schoolId}/cutoffs`, { params })
                .then((r) => r.data);
        },
    },

    // ============================================================
    // ADMISSION YEARS
    // ============================================================
    admissionYears: {
        list() {
            return apiClient
                .get<AdmissionYear[]>('/crosscheck/admission-years')
                .then((r) => r.data)
        },

        getOne(id: string) {
            return apiClient
                .get<AdmissionYear>(`/crosscheck/admission-years/${id}`)
                .then((r) => r.data)
        },

        create(dto: { year: number; isActive?: boolean }) {
            return apiClient
                .post<AdmissionYear>('/crosscheck/admission-years', dto)
                .then((r) => r.data)
        },

        activate(id: string) {
            return apiClient
                .patch<AdmissionYear>(`/crosscheck/admission-years/${id}/activate`, {})
                .then((r) => r.data)
        },

        // ── JAMB General Cutoffs ──
        getGeneralCutoffs(admissionYearId: string) {
            return apiClient
                .get<JambGeneralCutoff[]>(`/crosscheck/admission-years/${admissionYearId}/cutoffs`)
                .then((r) => r.data)
        },

        upsertGeneralCutoff(admissionYearId: string, dto: { schoolCategoryId: string; minScore: number }) {
            return apiClient
                .post<JambGeneralCutoff>(`/crosscheck/admission-years/${admissionYearId}/cutoffs`, dto)
                .then((r) => r.data)
        },
    },

    // ============================================================
    // ACADEMIC PROFILES (Student Credentials)
    // ============================================================
    profiles: {
        list(query: { search?: string; page?: number; limit?: number } = {}) {
            return apiClient
                .get<PaginatedResponse<AcademicProfile>>('/crosscheck/profiles', { params: query })
                .then((r) => r.data)
        },

        getOne(id: string) {
            return apiClient
                .get<AcademicProfile>(`/crosscheck/profiles/${id}`)
                .then((r) => r.data)
        },

        create(dto: {
            fullName?: string
            jambScore?: number
            jambYear?: number
            sittings?: number
            olevelResults?: { subjectId: string; grade: number; sitting?: number }[]
            jambSubjects?: { subjectId: string; score?: number }[]
        }) {
            return apiClient
                .post<AcademicProfile>('/crosscheck/profiles', dto)
                .then((r) => r.data)
        },

        update(id: string, dto: {
            fullName?: string
            jambScore?: number
            jambYear?: number
            sittings?: number
        }) {
            return apiClient
                .put<AcademicProfile>(`/crosscheck/profiles/${id}`, dto)
                .then((r) => r.data)
        },

        updateOlevelResults(id: string, results: { subjectId: string; grade: number; sitting?: number }[]) {
            return apiClient
                .put<OlevelResult[]>(`/crosscheck/profiles/${id}/olevel-results`, { results })
                .then((r) => r.data)
        },

        updateJambSubjects(id: string, subjects: { subjectId: string; score?: number }[]) {
            return apiClient
                .put<ProfileJambSubject[]>(`/crosscheck/profiles/${id}/jamb-subjects`, { subjects })
                .then((r) => r.data)
        },

        remove(id: string) {
            return apiClient
                .delete<{ success: boolean }>(`/crosscheck/profiles/${id}`)
                .then((r) => r.data)
        },
        getMyProfiles() {
            return apiClient
                .get<AcademicProfile[]>('/crosscheck/my-profiles')
                .then((r) => r.data)
        },

        getMyProfile() {
            return apiClient
                .get<AcademicProfile>('/crosscheck/my-profile')
                .then((r) => r.data)
                .catch(() => null);
        },

        updateUserProfile(data: {
            fullName?: string;
            jambScore?: number;
            jambYear?: number;
            sittings?: number;
            olevelResults?: { subjectId: string; grade: number; sitting?: number }[];
            jambSubjects?: { subjectId: string; score?: number }[];
        }) {
            return apiClient
                .put<AcademicProfile>('/crosscheck/my-profile', data)
                .then((r) => r.data);
        },
    },

    // ============================================================
    // ELIGIBILITY CHECK
    // ============================================================
    check: {
        // Full detailed check — returns per-gate breakdown
        run(dto: { profileId: string; courseId: string; admissionYearId: string; schoolId?: string }) {
            return apiClient
                .post<EligibilityResponse>('/crosscheck/run', dto)
                .then((r) => r.data)
        },

        // NEW: Run check with full details (creates/updates profile automatically)
        runWithDetails(dto: {
            checkForSelf?: boolean;
            fullName?: string;
            isTemporary?: boolean;
            jambScore: number;
            jambYear: number;
            sittings: number;
            olevelResults: { subjectId: string; grade: number; sitting: number }[];
            jambSubjects: { subjectId: string; score?: number }[];
            courseId: string;
            admissionYearId: string;
            schoolId?: string;
        }) {
            return apiClient
                .post<EligibilityResponse>('/crosscheck/run-with-details', dto)
                .then((r) => r.data)
        },

        // Quick check — returns simple status + reasons
        quick(dto: { profileId: string; courseId: string; admissionYearId: string; schoolId?: string }) {
            return apiClient
                .post<RunCrosscheckResult>('/crosscheck/run', dto)
                .then((r) => r.data)
        },

        // Get a saved result by ID
        getResult(id: string) {
            return apiClient
                .get<CrosscheckRequest>(`/crosscheck/results/${id}`)
                .then((r) => r.data)
        },

        // Get history for current user
        getHistory(query: { page?: number; limit?: number } = {}) {
            return apiClient
                .get<PaginatedResponse<CrosscheckRequest>>('/crosscheck/history', { params: query })
                .then((r) => r.data)
        },
    },

    // ============================================================
    // SYSTEM STATUS (Admin)
    // ============================================================
    status: {
        get() {
            return apiClient
                .get<CrosscheckStatus>('/crosscheck/status')
                .then((r) => r.data)
        },
    },

    // ============================================================
    // HISTORY (Admin)
    // ============================================================
    history: {
        list(query: { search?: string; status?: string; page?: number; limit?: number } = {}) {
            return apiClient
                .get<PaginatedResponse<CrosscheckRequest>>('/crosscheck/history', { params: query })
                .then((r) => r.data)
        },

        getOne(id: string) {
            return apiClient
                .get<CrosscheckRequest>(`/crosscheck/history/${id}`)
                .then((r) => r.data)
        },
    },




    // ============================================================
    // NEW CHECK METHODS
    // ============================================================

    // JAMB Only Check - Find courses that match JAMB subject combination
    jambOnly: {
        check(dto: {
            jambSubjects: { subjectId: string; score?: number }[];
            jambScore?: number;
            schoolId?: string;
            admissionYearId: string;
        }) {
            return apiClient
                .post<{
                    course: { id: string; name: string; category: string };
                    jambMatch: { matched: boolean; matchedSubjects: string[]; missingSubjects: string[]; extraSubjects: string[] };
                    cutoff: { passed: boolean; required: number | null; hasScore: boolean };
                    eligible: boolean;
                }[]>('/crosscheck/check/jamb-only', dto)
                .then((r) => r.data);
        },
    },

    // O'Level Only Check - Find courses where O'Level meets requirements
    olevelOnly: {
        check(dto: {
            olevelResults: { subjectId: string; grade: number; sitting?: number }[];
            sittings?: number;
            schoolId?: string;
            admissionYearId: string;
        }) {
            return apiClient
                .post<{
                    course: { id: string; name: string; category: string };
                    olevelCheck: {
                        passed: boolean;
                        fails: string[];
                        warnings: string[];
                        metRequirements: number;
                        totalRequirements: number;
                    };
                    eligible: boolean;
                }[]>('/crosscheck/check/olevel-only', dto)
                .then((r) => r.data);
        },
    },

    // Score-Based Course Finder
    scoreBased: {
        search(dto: { jambScore: number; schoolId?: string; admissionYearId: string }) {
            return apiClient
                .post<{
                    schoolName?: string;
                    category?: string;
                    courses: { id: string; name: string; category: string }[];
                }[]>('/crosscheck/check/by-score', dto)
                .then((r) => r.data);
        },
    },

    // JAMB + O'Level Consistency Check
    consistency: {
        check(dto: {
            jambSubjects: { subjectId: string }[];
            olevelResults: { subjectId: string; grade: number }[];
        }) {
            return apiClient
                .post<{
                    isValid: boolean;
                    validSubjects: { subjectId: string; grade: number; gradeText: string }[];
                    inconsistencies: { subjectId: string; issue: string; severity: string }[];
                    summary: { totalJambSubjects: number; validCount: number; invalidCount: number };
                }>('/crosscheck/check/consistency', dto)
                .then((r) => r.data);
        },
    },


    // ============================================================
    // SYSTEM SUMMARY
    // ============================================================
    summary: {
        get() {
            return apiClient
                .get('/crosscheck/summary')
                .then((r) => r.data);
        },
    },


    // /src/lib/api/services/crosscheck.service.ts

    bulk: {
        // Upload methods
        uploadSubjects(file: File, jsonData?: any[]) {
            const formData = new FormData();
            formData.append('file', file);
            if (jsonData) {
                formData.append('data', JSON.stringify(jsonData));
            }
            return apiClient
                .post('/crosscheck/bulk/subjects', formData, {
                    headers: { 'Content-Type': 'multipart/form-data' }
                })
                .then(r => r.data);
        },

        uploadCourses(file: File, jsonData?: any[]) {
            const formData = new FormData();
            formData.append('file', file);
            if (jsonData) {
                formData.append('data', JSON.stringify(jsonData));
            }
            return apiClient
                .post('/crosscheck/bulk/courses', formData, {
                    headers: { 'Content-Type': 'multipart/form-data' }
                })
                .then(r => r.data);
        },

        uploadSchools(file: File, jsonData?: any[]) {
            const formData = new FormData();
            formData.append('file', file);
            if (jsonData) {
                formData.append('data', JSON.stringify(jsonData));
            }
            return apiClient
                .post('/crosscheck/bulk/schools', formData, {
                    headers: { 'Content-Type': 'multipart/form-data' }
                })
                .then(r => r.data);
        },

        uploadCutoffs(file: File, admissionYearId?: string, jsonData?: any[]) {
            const formData = new FormData();
            formData.append('file', file);
            if (admissionYearId) {
                formData.append('admissionYearId', admissionYearId);
            }
            if (jsonData) {
                formData.append('data', JSON.stringify(jsonData));
            }
            return apiClient
                .post('/crosscheck/bulk/cutoffs', formData, {
                    headers: { 'Content-Type': 'multipart/form-data' }
                })
                .then(r => r.data);
        },

        // Download template
        downloadTemplate(entity: 'subjects' | 'courses' | 'schools' | 'cutoffs') {
            return apiClient
                .get(`/crosscheck/bulk/template/${entity}`, { responseType: 'blob' })
                .then(r => {
                    const url = window.URL.createObjectURL(new Blob([r.data]));
                    const link = document.createElement('a');
                    link.href = url;
                    link.setAttribute('download', `${entity}-template.csv`);
                    document.body.appendChild(link);
                    link.click();
                    link.remove();
                    window.URL.revokeObjectURL(url);
                });
        },


        // NEW: Upload Course Requirements
        uploadCourseRequirements(file: File, jsonData?: any[]) {
            const formData = new FormData();
            formData.append('file', file);
            if (jsonData) {
                formData.append('data', JSON.stringify(jsonData));
            }
            return apiClient
                .post('/crosscheck/bulk/course-requirements', formData, {
                    headers: { 'Content-Type': 'multipart/form-data' }
                })
                .then(r => r.data);
        },

        // NEW: Download Course Requirements Template
        downloadCourseRequirementsTemplate() {
            return apiClient
                .get('/crosscheck/bulk/template/course-requirements', {
                    responseType: 'blob'
                })
                .then(r => {
                    const url = window.URL.createObjectURL(new Blob([r.data], { type: 'text/csv' }));
                    const link = document.createElement('a');
                    link.href = url;
                    link.setAttribute('download', 'course-requirements-template.csv');
                    document.body.appendChild(link);
                    link.click();
                    link.remove();
                    window.URL.revokeObjectURL(url);
                });
        },

        // In crosscheck.service.ts, add to bulk object:

        uploadCourseCutoffs(file: File, jsonData?: any[]) {
            const formData = new FormData();
            formData.append('file', file);
            if (jsonData) {
                formData.append('data', JSON.stringify(jsonData));
            }
            return apiClient
                .post('/crosscheck/bulk/course-cutoffs', formData, {
                    headers: { 'Content-Type': 'multipart/form-data' }
                })
                .then(r => r.data);
        },

        downloadCourseCutoffsTemplate() {
            return apiClient
                .get('/crosscheck/bulk/template/course-cutoffs', { responseType: 'blob' })
                .then(r => {
                    const url = window.URL.createObjectURL(new Blob([r.data]));
                    const link = document.createElement('a');
                    link.href = url;
                    link.setAttribute('download', 'course-cutoffs-template.csv');
                    document.body.appendChild(link);
                    link.click();
                    link.remove();
                    window.URL.revokeObjectURL(url);
                });
        },

    },
}