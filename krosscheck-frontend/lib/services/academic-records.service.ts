import apiClient from '@/lib/api/client'

// ============================================================
// TYPES
// ============================================================

export interface AcademicSession {
    id: string
    orgId: string
    name: string
    startDate: string | null
    endDate: string | null
    isActive: boolean
    termCount?: number
    enrollmentCount?: number
    terms?: AcademicTerm[]
    createdAt: string
    updatedAt: string
}

export interface AcademicTerm {
    id: string
    sessionId: string
    name: string
    startDate: string | null
    endDate: string | null
    isActive: boolean
    order: number
    scoreCount?: number
    resultCount?: number
    summaryCount?: number
    createdAt: string
    updatedAt: string
}

export interface AcademicClass {
    id: string
    orgId: string
    name: string
    section: string | null
    level: number | null
    description: string | null
    isActive: boolean
    order: number
    subjectCount?: number
    enrollmentCount?: number
    studentCount?: number
    subjects?: ClassSubject[]
    nextClass?: Pick<AcademicClass, 'id' | 'name' | 'section'> | null
    createdAt: string
    updatedAt: string
}

export interface AcademicSubject {
    id: string
    orgId: string
    name: string
    code: string | null
    description: string | null
    isActive: boolean
    classCount?: number
    classes?: ClassSubject[]
    createdAt: string
    updatedAt: string
}

export interface ClassSubject {
    id: string
    classId: string
    subjectId: string
    teacherId: string | null
    isActive: boolean
    subject?: Pick<AcademicSubject, 'id' | 'name' | 'code'>
    teacher?: { id: string; firstName: string; lastName: string; email: string; avatar?: string } | null
    scoreCount?: number
    resultCount?: number
}

export interface ClassProgression {
    id: string
    orgId: string
    fromClassId: string
    toClassId: string
    fromClass?: Pick<AcademicClass, 'id' | 'name' | 'section'>
    toClass?: Pick<AcademicClass, 'id' | 'name' | 'section'>
}

export interface ProgressionMapItem {
    id: string
    name: string
    section: string | null
    level: number | null
    order: number
    nextClass: Pick<AcademicClass, 'id' | 'name' | 'section'> | null
    isTerminal: boolean
}

export interface StudentProfile {
    id: string
    userId: string
    orgId: string
    studentCode: string
    passportUrl: string | null
    currentClassId: string | null
    admittedAt: string
    graduatedAt: string | null
    status: 'ACTIVE' | 'GRADUATED' | 'WITHDRAWN' | 'SUSPENDED'
    metadata: Record<string, any> | null
    user?: {
        id: string
        firstName: string
        lastName: string
        email: string
        avatar?: string
        phone?: string
    }
    currentClass?: Pick<AcademicClass, 'id' | 'name' | 'section'> | null
    enrollments?: StudentEnrollment[]
    scoreCount?: number
    resultCount?: number
    summaryCount?: number
    createdAt: string
    updatedAt: string
}

export interface StudentEnrollment {
    id: string
    studentId: string
    classId: string
    sessionId: string
    termId: string | null
    status: 'ACTIVE' | 'PROMOTED' | 'REPEATED' | 'GRADUATED' | 'TRANSFERRED' | 'WITHDRAWN'
    promotedBy: string | null
    promotedAt: string | null
    note: string | null
    student?: StudentProfile
    class?: Pick<AcademicClass, 'id' | 'name' | 'section'>
    session?: Pick<AcademicSession, 'id' | 'name'>
    term?: Pick<AcademicTerm, 'id' | 'name'> | null
    createdAt: string
    updatedAt: string
}

export interface AssessmentType {
    id: string
    orgId: string
    name: string
    type: 'ca' | 'exam' | 'test' | 'assignment' | 'project' | 'practical'
    maxScore: number
    weight: number
    order: number
    isActive: boolean
    scoreCount?: number
    createdAt: string
}

export interface AcademicScore {
    id: string
    studentId: string
    classSubjectId: string
    assessmentTypeId: string
    sessionId: string
    termId: string
    score: number
    isPublished: boolean
    publishedAt: string | null
    enteredBy: string
    student?: StudentProfile
    assessmentType?: Pick<AssessmentType, 'id' | 'name' | 'maxScore' | 'type'>
    classSubject?: ClassSubject
    createdAt: string
    updatedAt: string
}

export interface ScoreSheetRow {
    student: {
        id: string
        studentCode: string
        firstName: string
        lastName: string
        avatar?: string
    }
    scores: {
        assessmentTypeId: string
        assessmentTypeName: string
        maxScore: number
        score: number | null
        scoreId: string | null
        isPublished: boolean
    }[]
}

export interface ScoreSheet {
    classSubject: {
        id: string
        className: string
        subjectName: string
        teacherId: string | null
    }
    assessmentTypes: AssessmentType[]
    rows: ScoreSheetRow[]
}

export interface AcademicResult {
    id: string
    studentId: string
    classSubjectId: string
    sessionId: string
    termId: string
    caTotal: number
    examScore: number
    totalScore: number
    percentage: number | null
    grade: string | null
    remark: string | null
    position: number | null
    isPublished: boolean
    publishedAt: string | null
    student?: StudentProfile
    classSubject?: ClassSubject & {
        subject?: Pick<AcademicSubject, 'id' | 'name' | 'code'>
        class?: Pick<AcademicClass, 'id' | 'name'>
    }
    scores?: AcademicScore[]
    createdAt: string
    updatedAt: string
}

export interface ResultSummary {
    id: string
    studentId: string
    sessionId: string
    termId: string
    totalSubjects: number
    totalScore: number
    average: number
    positionInClass: number | null
    classSize: number | null
    grade: string | null
    teacherRemark: string | null
    principalRemark: string | null
    status: 'DRAFT' | 'APPROVED' | 'PUBLISHED'
    approvedBy: string | null
    approvedAt: string | null
    publishedBy: string | null
    publishedAt: string | null
    student?: StudentProfile
    term?: AcademicTerm & { session?: Pick<AcademicSession, 'id' | 'name'> }
    createdAt: string
    updatedAt: string
}

export interface StudentReportCard {
    student: StudentProfile
    term: { id: string; name: string; session: { id: string } }
    summary: ResultSummary | null
    results: (AcademicResult & { scores: AcademicScore[] })[]
}

export interface PaginatedResponse<T> {
    items: T[]
    total: number
}

// ============================================================
// SERVICE
// ============================================================

export const academicRecordsService = {

    // ============================================================
    // SESSIONS
    // ============================================================
    sessions: {
        list(orgId: string, query: { search?: string; isActive?: boolean; skip?: number; take?: number } = {}) {
            return apiClient
                .get<PaginatedResponse<AcademicSession>>(`/orgs/${orgId}/academic-records/sessions`, { params: query })
                .then((r) => r.data)
        },

        getOne(orgId: string, sessionId: string) {
            return apiClient
                .get<AcademicSession>(`/orgs/${orgId}/academic-records/sessions/${sessionId}`)
                .then((r) => r.data)
        },

        create(orgId: string, dto: { name: string; startDate?: string; endDate?: string; isActive?: boolean }) {
            return apiClient
                .post<AcademicSession>(`/orgs/${orgId}/academic-records/sessions`, dto)
                .then((r) => r.data)
        },

        update(orgId: string, sessionId: string, dto: { name?: string; startDate?: string; endDate?: string; isActive?: boolean }) {
            return apiClient
                .patch<AcademicSession>(`/orgs/${orgId}/academic-records/sessions/${sessionId}`, dto)
                .then((r) => r.data)
        },

        activate(orgId: string, sessionId: string) {
            return apiClient
                .patch<AcademicSession>(`/orgs/${orgId}/academic-records/sessions/${sessionId}/activate`, {})
                .then((r) => r.data)
        },

        remove(orgId: string, sessionId: string) {
            return apiClient
                .delete<{ success: boolean }>(`/orgs/${orgId}/academic-records/sessions/${sessionId}`)
                .then((r) => r.data)
        },
    },

    // ============================================================
    // TERMS
    // ============================================================
    terms: {
        list(orgId: string, sessionId: string, query: { search?: string; isActive?: boolean; skip?: number; take?: number } = {}) {
            return apiClient
                .get<PaginatedResponse<AcademicTerm>>(`/orgs/${orgId}/academic-records/sessions/${sessionId}/terms`, { params: query })
                .then((r) => r.data)
        },

        getOne(orgId: string, sessionId: string, termId: string) {
            return apiClient
                .get<AcademicTerm>(`/orgs/${orgId}/academic-records/sessions/${sessionId}/terms/${termId}`)
                .then((r) => r.data)
        },

        create(orgId: string, sessionId: string, dto: { name: string; startDate?: string; endDate?: string; order?: number; isActive?: boolean }) {
            return apiClient
                .post<AcademicTerm>(`/orgs/${orgId}/academic-records/sessions/${sessionId}/terms`, dto)
                .then((r) => r.data)
        },

        update(orgId: string, sessionId: string, termId: string, dto: { name?: string; startDate?: string; endDate?: string; order?: number; isActive?: boolean }) {
            return apiClient
                .patch<AcademicTerm>(`/orgs/${orgId}/academic-records/sessions/${sessionId}/terms/${termId}`, dto)
                .then((r) => r.data)
        },

        activate(orgId: string, sessionId: string, termId: string) {
            return apiClient
                .patch<AcademicTerm>(`/orgs/${orgId}/academic-records/sessions/${sessionId}/terms/${termId}/activate`, {})
                .then((r) => r.data)
        },

        remove(orgId: string, sessionId: string, termId: string) {
            return apiClient
                .delete<{ success: boolean }>(`/orgs/${orgId}/academic-records/sessions/${sessionId}/terms/${termId}`)
                .then((r) => r.data)
        },
    },

    // ============================================================
    // CLASSES
    // ============================================================
    classes: {
        list(orgId: string, query: { search?: string; isActive?: boolean; skip?: number; take?: number } = {}) {
            return apiClient
                .get<PaginatedResponse<AcademicClass>>(`/orgs/${orgId}/academic-records/classes`, { params: query })
                .then((r) => r.data)
        },

        getOne(orgId: string, classId: string) {
            return apiClient
                .get<AcademicClass>(`/orgs/${orgId}/academic-records/classes/${classId}`)
                .then((r) => r.data)
        },

        create(orgId: string, dto: { name: string; section?: string; level?: number; description?: string; order?: number; isActive?: boolean }) {
            return apiClient
                .post<AcademicClass>(`/orgs/${orgId}/academic-records/classes`, dto)
                .then((r) => r.data)
        },

        update(orgId: string, classId: string, dto: { name?: string; section?: string; level?: number; description?: string; order?: number; isActive?: boolean }) {
            return apiClient
                .patch<AcademicClass>(`/orgs/${orgId}/academic-records/classes/${classId}`, dto)
                .then((r) => r.data)
        },

        remove(orgId: string, classId: string) {
            return apiClient
                .delete<{ success: boolean }>(`/orgs/${orgId}/academic-records/classes/${classId}`)
                .then((r) => r.data)
        },

        // ── Class Subjects ──
        listSubjects(orgId: string, classId: string) {
            return apiClient
                .get<ClassSubject[]>(`/orgs/${orgId}/academic-records/classes/${classId}/subjects`)
                .then((r) => r.data)
        },

        assignSubject(orgId: string, classId: string, dto: { subjectId: string; teacherId?: string; isActive?: boolean }) {
            return apiClient
                .post<ClassSubject>(`/orgs/${orgId}/academic-records/classes/${classId}/subjects`, dto)
                .then((r) => r.data)
        },

        updateSubjectAssignment(orgId: string, classId: string, classSubjectId: string, dto: { subjectId?: string; teacherId?: string; isActive?: boolean }) {
            return apiClient
                .patch<ClassSubject>(`/orgs/${orgId}/academic-records/classes/${classId}/subjects/${classSubjectId}`, dto)
                .then((r) => r.data)
        },

        removeSubject(orgId: string, classId: string, classSubjectId: string) {
            return apiClient
                .delete<{ success: boolean }>(`/orgs/${orgId}/academic-records/classes/${classId}/subjects/${classSubjectId}`)
                .then((r) => r.data)
        },

        // ── Progressions ──
        getProgressionMap(orgId: string) {
            return apiClient
                .get<ProgressionMapItem[]>(`/orgs/${orgId}/academic-records/classes/progressions/map`)
                .then((r) => r.data)
        },

        setProgression(orgId: string, classId: string, dto: { toClassId: string }) {
            return apiClient
                .post<ClassProgression>(`/orgs/${orgId}/academic-records/classes/${classId}/progression`, dto)
                .then((r) => r.data)
        },

        removeProgression(orgId: string, classId: string) {
            return apiClient
                .delete<{ success: boolean }>(`/orgs/${orgId}/academic-records/classes/${classId}/progression`)
                .then((r) => r.data)
        },
    },

    // ============================================================
    // SUBJECTS
    // ============================================================
    subjects: {
        list(orgId: string, query: { search?: string; isActive?: boolean; skip?: number; take?: number } = {}) {
            return apiClient
                .get<PaginatedResponse<AcademicSubject>>(`/orgs/${orgId}/academic-records/subjects`, { params: query })
                .then((r) => r.data)
        },

        getOne(orgId: string, subjectId: string) {
            return apiClient
                .get<AcademicSubject>(`/orgs/${orgId}/academic-records/subjects/${subjectId}`)
                .then((r) => r.data)
        },

        create(orgId: string, dto: { name: string; code?: string; description?: string; isActive?: boolean }) {
            return apiClient
                .post<AcademicSubject>(`/orgs/${orgId}/academic-records/subjects`, dto)
                .then((r) => r.data)
        },

        bulkCreate(orgId: string, subjects: { name: string; code?: string; description?: string; isActive?: boolean }[]) {
            return apiClient
                .post<{ total: number; created: number; errors: any[]; subjects: AcademicSubject[] }>(
                    `/orgs/${orgId}/academic-records/subjects/bulk`,
                    { subjects },
                )
                .then((r) => r.data)
        },

        update(orgId: string, subjectId: string, dto: { name?: string; code?: string; description?: string; isActive?: boolean }) {
            return apiClient
                .patch<AcademicSubject>(`/orgs/${orgId}/academic-records/subjects/${subjectId}`, dto)
                .then((r) => r.data)
        },

        toggleStatus(orgId: string, subjectId: string) {
            return apiClient
                .patch<AcademicSubject>(`/orgs/${orgId}/academic-records/subjects/${subjectId}/toggle-status`, {})
                .then((r) => r.data)
        },

        remove(orgId: string, subjectId: string) {
            return apiClient
                .delete<{ success: boolean }>(`/orgs/${orgId}/academic-records/subjects/${subjectId}`)
                .then((r) => r.data)
        },
    },

    // ============================================================
    // STUDENTS
    // ============================================================
    students: {
        list(orgId: string, query: { search?: string; status?: string; classId?: string; skip?: number; take?: number } = {}) {
            return apiClient
                .get<PaginatedResponse<StudentProfile>>(`/orgs/${orgId}/academic-records/students`, { params: query })
                .then((r) => r.data)
        },

        getOne(orgId: string, studentId: string) {
            return apiClient
                .get<StudentProfile>(`/orgs/${orgId}/academic-records/students/${studentId}`)
                .then((r) => r.data)
        },

        create(orgId: string, dto: { userId: string; studentCode?: string; passportUrl?: string; currentClassId?: string; admittedAt?: string; metadata?: Record<string, any> }) {
            return apiClient
                .post<StudentProfile>(`/orgs/${orgId}/academic-records/students`, dto)
                .then((r) => r.data)
        },

        update(orgId: string, studentId: string, dto: { studentCode?: string; passportUrl?: string; currentClassId?: string; admittedAt?: string; metadata?: Record<string, any> }) {
            return apiClient
                .patch<StudentProfile>(`/orgs/${orgId}/academic-records/students/${studentId}`, dto)
                .then((r) => r.data)
        },

        updateStatus(orgId: string, studentId: string, dto: { status: 'ACTIVE' | 'GRADUATED' | 'WITHDRAWN' | 'SUSPENDED'; note?: string }) {
            return apiClient
                .patch<StudentProfile>(`/orgs/${orgId}/academic-records/students/${studentId}/status`, dto)
                .then((r) => r.data)
        },

        remove(orgId: string, studentId: string) {
            return apiClient
                .delete<{ success: boolean }>(`/orgs/${orgId}/academic-records/students/${studentId}`)
                .then((r) => r.data)
        },
    },

    // ============================================================
    // ENROLLMENTS
    // ============================================================
    enrollments: {
        list(orgId: string, query: { sessionId?: string; classId?: string; studentId?: string; status?: string; skip?: number; take?: number } = {}) {
            return apiClient
                .get<PaginatedResponse<StudentEnrollment>>(`/orgs/${orgId}/academic-records/enrollments`, { params: query })
                .then((r) => r.data)
        },

        getOne(orgId: string, enrollmentId: string) {
            return apiClient
                .get<StudentEnrollment>(`/orgs/${orgId}/academic-records/enrollments/${enrollmentId}`)
                .then((r) => r.data)
        },

        create(orgId: string, dto: { studentId: string; classId: string; sessionId: string; termId?: string; note?: string }) {
            return apiClient
                .post<StudentEnrollment>(`/orgs/${orgId}/academic-records/enrollments`, dto)
                .then((r) => r.data)
        },

        bulkEnroll(orgId: string, dto: { studentIds: string[]; classId: string; sessionId: string; termId?: string; note?: string }) {
            return apiClient
                .post<{ total: number; enrolled: number; errors: any[] }>(
                    `/orgs/${orgId}/academic-records/enrollments/bulk`,
                    dto,
                )
                .then((r) => r.data)
        },

        promote(orgId: string, enrollmentId: string, dto: { toSessionId: string; toClassId?: string; action?: 'PROMOTED' | 'REPEATED'; note?: string }) {
            return apiClient
                .post<StudentEnrollment>(`/orgs/${orgId}/academic-records/enrollments/${enrollmentId}/promote`, dto)
                .then((r) => r.data)
        },

        promoteClass(orgId: string, dto: { fromClassId: string; sessionId: string; toSessionId: string; note?: string }) {
            return apiClient
                .post<{ total: number; promoted: number; errors: any[]; students: any[] }>(
                    `/orgs/${orgId}/academic-records/enrollments/promote-class`,
                    dto,
                )
                .then((r) => r.data)
        },

        remove(orgId: string, enrollmentId: string) {
            return apiClient
                .delete<{ success: boolean }>(`/orgs/${orgId}/academic-records/enrollments/${enrollmentId}`)
                .then((r) => r.data)
        },
    },

    // ============================================================
    // ASSESSMENT TYPES
    // ============================================================
    assessmentTypes: {
        list(orgId: string) {
            return apiClient
                .get<AssessmentType[]>(`/orgs/${orgId}/academic-records/assessment-types`)
                .then((r) => r.data)
        },

        getOne(orgId: string, typeId: string) {
            return apiClient
                .get<AssessmentType>(`/orgs/${orgId}/academic-records/assessment-types/${typeId}`)
                .then((r) => r.data)
        },

        create(orgId: string, dto: { name: string; type: string; maxScore: number; weight?: number; order?: number; isActive?: boolean }) {
            return apiClient
                .post<AssessmentType>(`/orgs/${orgId}/academic-records/assessment-types`, dto)
                .then((r) => r.data)
        },

        update(orgId: string, typeId: string, dto: { name?: string; type?: string; maxScore?: number; weight?: number; order?: number; isActive?: boolean }) {
            return apiClient
                .patch<AssessmentType>(`/orgs/${orgId}/academic-records/assessment-types/${typeId}`, dto)
                .then((r) => r.data)
        },

        remove(orgId: string, typeId: string) {
            return apiClient
                .delete<{ success: boolean }>(`/orgs/${orgId}/academic-records/assessment-types/${typeId}`)
                .then((r) => r.data)
        },
    },

    // ============================================================
    // SCORES
    // ============================================================
    scores: {
        list(orgId: string, query: { termId?: string; classSubjectId?: string; studentId?: string; assessmentTypeId?: string; isPublished?: boolean; skip?: number; take?: number } = {}) {
            return apiClient
                .get<PaginatedResponse<AcademicScore>>(`/orgs/${orgId}/academic-records/scores`, { params: query })
                .then((r) => r.data)
        },

        getScoreSheet(orgId: string, classSubjectId: string, termId: string) {
            return apiClient
                .get<ScoreSheet>(`/orgs/${orgId}/academic-records/scores/sheet`, {
                    params: { classSubjectId, termId },
                })
                .then((r) => r.data)
        },

        upsert(orgId: string, dto: { studentId: string; classSubjectId: string; assessmentTypeId: string; termId: string; score: number }) {
            return apiClient
                .post<AcademicScore>(`/orgs/${orgId}/academic-records/scores/upsert`, dto)
                .then((r) => r.data)
        },

        bulkUpsert(orgId: string, dto: { classSubjectId: string; termId: string; entries: { studentId: string; assessmentTypeId: string; score: number }[] }) {
            return apiClient
                .post<{ total: number; saved: number; errors: any[] }>(
                    `/orgs/${orgId}/academic-records/scores/bulk-upsert`,
                    dto,
                )
                .then((r) => r.data)
        },

        publish(orgId: string, scoreId: string) {
            return apiClient
                .patch<AcademicScore>(`/orgs/${orgId}/academic-records/scores/${scoreId}/publish`, {})
                .then((r) => r.data)
        },

        publishBatch(orgId: string, dto: { classSubjectId: string; termId: string }) {
            return apiClient
                .post<{ published: number }>(`/orgs/${orgId}/academic-records/scores/publish-batch`, dto)
                .then((r) => r.data)
        },

        remove(orgId: string, scoreId: string) {
            return apiClient
                .delete<{ success: boolean }>(`/orgs/${orgId}/academic-records/scores/${scoreId}`)
                .then((r) => r.data)
        },
    },

    // ============================================================
    // RESULTS
    // ============================================================
    results: {
        list(orgId: string, query: { termId?: string; studentId?: string; classSubjectId?: string; isPublished?: boolean; skip?: number; take?: number } = {}) {
            return apiClient
                .get<PaginatedResponse<AcademicResult>>(`/orgs/${orgId}/academic-records/results`, { params: query })
                .then((r) => r.data)
        },

        getStudentReport(orgId: string, studentId: string, termId: string) {
            return apiClient
                .get<StudentReportCard>(`/orgs/${orgId}/academic-records/results/student/${studentId}/term/${termId}`)
                .then((r) => r.data)
        },

        compute(orgId: string, dto: { classSubjectId: string; termId: string }) {
            return apiClient
                .post<{ computed: number; results: any[] }>(`/orgs/${orgId}/academic-records/results/compute`, dto)
                .then((r) => r.data)
        },

        computeClass(orgId: string, dto: { classId: string; termId: string }) {
            return apiClient
                .post<{ subjects: { classSubjectId: string; computed: number; error?: string }[] }>(
                    `/orgs/${orgId}/academic-records/results/compute-class`,
                    dto,
                )
                .then((r) => r.data)
        },

        updateRemark(orgId: string, resultId: string, dto: { remark: string }) {
            return apiClient
                .patch<AcademicResult>(`/orgs/${orgId}/academic-records/results/${resultId}/remark`, dto)
                .then((r) => r.data)
        },

        generateSummaries(orgId: string, dto: { classId: string; termId: string }) {
            return apiClient
                .post<{ generated: number }>(`/orgs/${orgId}/academic-records/results/summaries/generate`, dto)
                .then((r) => r.data)
        },

        updateSummaryRemarks(orgId: string, summaryId: string, dto: { teacherRemark?: string; principalRemark?: string }) {
            return apiClient
                .patch<ResultSummary>(`/orgs/${orgId}/academic-records/results/summaries/${summaryId}/remarks`, dto)
                .then((r) => r.data)
        },

        publishSummaries(orgId: string, dto: { classId: string; termId: string }) {
            return apiClient
                .post<{ published: number }>(`/orgs/${orgId}/academic-records/results/summaries/publish`, dto)
                .then((r) => r.data)
        },

        getStudentSummary(orgId: string, studentId: string, termId: string) {
            return apiClient
                .get<ResultSummary>(`/orgs/${orgId}/academic-records/results/summaries/student/${studentId}/term/${termId}`)
                .then((r) => r.data)
        },
    },
}