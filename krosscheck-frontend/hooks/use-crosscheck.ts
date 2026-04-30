'use client'

import { useState, useEffect, useCallback } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { crosscheckService } from '@/lib/services/crosscheck.service'
import type {
    OlevelSubject, CrosscheckCourse, School, AdmissionYear,
    CrosscheckRequest, CrosscheckStatus, PaginatedResponse, SchoolCategory,
    JambGeneralCutoff, CourseOlevelRequirement, CourseJambSubject,
    CourseCutoff, SchoolCourseCutoff, SchoolCourseSubjectOverride,
    AcademicProfile,
} from '@/lib/services/crosscheck.service'

function useFetch<T>(fetcher: () => Promise<T>, deps: any[] = []) {
    const [data, setData] = useState<T | null>(null)
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState<string | null>(null)

    const fetch = useCallback(async () => {
        setLoading(true)
        setError(null)
        try {
            const result = await fetcher()
            setData(result)
        } catch (e: any) {
            setError(e?.response?.data?.message || e?.message || 'Something went wrong')
        } finally {
            setLoading(false)
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, deps)

    useEffect(() => { fetch() }, [fetch])
    return { data, loading, error, refetch: fetch }
}

// ============================================================
// QUERY HOOKS (GET)
// ============================================================

export function useCrosscheckStatus() {
    return useFetch<CrosscheckStatus>(() => crosscheckService.status.get())
}

export function useSubjects(query: Parameters<typeof crosscheckService.subjects.list>[0] = {}) {
    return useFetch<PaginatedResponse<OlevelSubject>>(() => crosscheckService.subjects.list(query), [query.search, query.status, query.page, query.limit])
}

export function useCourses(query: Parameters<typeof crosscheckService.courses.list>[0] = {}) {
    return useFetch<PaginatedResponse<CrosscheckCourse>>(() => crosscheckService.courses.list(query), [query.search, query.category, query.status, query.page])
}

export function useCourse(id: string) {
    return useFetch<CrosscheckCourse>(() => crosscheckService.courses.getOne(id), [id])
}

export function useCourseOlevelRequirements(courseId: string) {
    return useFetch<CourseOlevelRequirement[]>(() => crosscheckService.courses.getOlevelRequirements(courseId), [courseId])
}

export function useCourseJambSubjects(courseId: string) {
    return useFetch<CourseJambSubject[]>(() => crosscheckService.courses.getJambSubjects(courseId), [courseId])
}

export function useCourseCutoff(courseId: string) {
    return useFetch<CourseCutoff | null>(() => crosscheckService.courses.getCutoff(courseId), [courseId])
}

export function useSchools(query: Parameters<typeof crosscheckService.schools.list>[0] = {}) {
    return useFetch<PaginatedResponse<School>>(() => crosscheckService.schools.list(query), [query.search, query.categoryId, query.page])
}

export function useSchool(id: string) {
    return useFetch<School>(() => crosscheckService.schools.getOne(id), [id])
}

export function useSchoolCategories() {
    return useFetch<SchoolCategory[]>(() => crosscheckService.schools.listCategories())
}


// ── School Category Mutations ──
export function useCreateSchoolCategory() {
    const queryClient = useQueryClient()

    return useMutation({
        mutationFn: (dto: { name: string; code: string }) =>
            crosscheckService.schools.createCategory(dto),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['school-categories'] })
        },
    })
}

export function useUpdateSchoolCategory() {
    const queryClient = useQueryClient()

    return useMutation({
        mutationFn: ({ id, dto }: { id: string; dto: { name?: string; code?: string } }) =>
            crosscheckService.schools.updateCategory(id, dto),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['school-categories'] })
        },
    })
}

export function useDeleteSchoolCategory() {
    const queryClient = useQueryClient()

    return useMutation({
        mutationFn: (id: string) => crosscheckService.schools.deleteCategory(id),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['school-categories'] })
        },
    })
}

// export function useSchoolCourseCutoffs(schoolId: string, admissionYearId?: string) {
//     return useFetch<SchoolCourseCutoff[]>(() => crosscheckService.schools.getCourseCutoffs(schoolId, admissionYearId ? { admissionYearId } : {}), [schoolId, admissionYearId])
// }
// In use-crosscheck.ts - replace the existing useSchoolCourseCutoffs with this:

export function useSchoolCourseCutoffs(schoolId: string, admissionYearId?: string) {
    const { data, loading, error, refetch } = useFetch<any>(
        () => crosscheckService.schools.getCourseCutoffs(schoolId, admissionYearId ? { admissionYearId } : {}),
        [schoolId, admissionYearId]
    );

    // Extract and flatten the cutoffs array
    const cutoffsData = data?.cutoffs ? Object.values(data.cutoffs).flat() : [];

    return {
        data: cutoffsData,
        loading,
        error,
        refetch
    };
}

export function useSchoolSubjectOverrides(schoolId: string, courseId: string) {
    return useFetch<SchoolCourseSubjectOverride[]>(() => crosscheckService.schools.getSubjectOverrides(schoolId, courseId), [schoolId, courseId])
}

export function useAdmissionYears() {
    return useFetch<AdmissionYear[]>(() => crosscheckService.admissionYears.list())
}

export function useGeneralCutoffs(admissionYearId: string) {
    return useFetch<JambGeneralCutoff[]>(() => crosscheckService.admissionYears.getGeneralCutoffs(admissionYearId), [admissionYearId])
}

export function useAdminHistory(query: Parameters<typeof crosscheckService.history.list>[0] = {}) {
    return useFetch<PaginatedResponse<CrosscheckRequest>>(() => crosscheckService.history.list(query), [query.search, query.status, query.page])
}

// ============================================================
// MUTATION HOOKS (CREATE/UPDATE/DELETE)
// ============================================================

// ── Admission Years Mutations ──
export function useCreateAdmissionYear() {
    const queryClient = useQueryClient()

    return useMutation({
        mutationFn: (dto: { year: number; isActive?: boolean }) =>
            crosscheckService.admissionYears.create(dto),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['admission-years'] })
        },
    })
}

export function useActivateAdmissionYear() {
    const queryClient = useQueryClient()

    return useMutation({
        mutationFn: (id: string) => crosscheckService.admissionYears.activate(id),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['admission-years'] })
        },
    })
}

// ── General Cutoff Mutations ──
export function useUpsertGeneralCutoff() {
    const queryClient = useQueryClient()

    return useMutation({
        mutationFn: ({ admissionYearId, dto }: { admissionYearId: string; dto: { schoolCategoryId: string; minScore: number } }) =>
            crosscheckService.admissionYears.upsertGeneralCutoff(admissionYearId, dto),
        onSuccess: (_, variables) => {
            queryClient.invalidateQueries({ queryKey: ['general-cutoffs', variables.admissionYearId] })
        },
    })
}

// ── Course Mutations ──
export function useCreateCourse() {
    const queryClient = useQueryClient()

    return useMutation({
        mutationFn: (dto: { name: string; category: string; description?: string; status?: boolean }) =>
            crosscheckService.courses.create(dto),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['courses'] })
        },
    })
}

export function useUpdateCourse() {
    const queryClient = useQueryClient()

    return useMutation({
        mutationFn: ({ id, dto }: { id: string; dto: { name?: string; category?: string; description?: string; status?: boolean } }) =>
            crosscheckService.courses.update(id, dto),
        onSuccess: (_, variables) => {
            queryClient.invalidateQueries({ queryKey: ['courses'] })
            queryClient.invalidateQueries({ queryKey: ['course', variables.id] })
        },
    })
}

export function useDeleteCourse() {
    const queryClient = useQueryClient()

    return useMutation({
        mutationFn: (id: string) => crosscheckService.courses.remove(id),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['courses'] })
        },
    })
}

// ── Course O'Level Requirements Mutations ──
export function useUpdateOlevelRequirements() {
    const queryClient = useQueryClient()

    return useMutation({
        mutationFn: ({ courseId, requirements }: { courseId: string; requirements: { subjectId: string; minGrade: number; isCompulsory?: boolean; groupKey?: string }[] }) =>
            crosscheckService.courses.updateOlevelRequirements(courseId, requirements),
        onSuccess: (_, variables) => {
            queryClient.invalidateQueries({ queryKey: ['olevel-requirements', variables.courseId] })
        },
    })
}

// ── Course JAMB Subjects Mutations ──
export function useUpdateJambSubjects() {
    const queryClient = useQueryClient()

    return useMutation({
        mutationFn: ({ courseId, subjects }: { courseId: string; subjects: { subjectId: string; isCompulsory?: boolean; groupKey?: string; order?: number }[] }) =>
            crosscheckService.courses.updateJambSubjects(courseId, subjects),
        onSuccess: (_, variables) => {
            queryClient.invalidateQueries({ queryKey: ['jamb-subjects', variables.courseId] })
        },
    })
}

// ── Course Cutoff Mutations ──
export function useUpdateCourseCutoff() {
    const queryClient = useQueryClient()

    return useMutation({
        mutationFn: ({ courseId, recommendedScore }: { courseId: string; recommendedScore: number }) =>
            crosscheckService.courses.updateCutoff(courseId, recommendedScore),
        onSuccess: (_, variables) => {
            queryClient.invalidateQueries({ queryKey: ['course-cutoff', variables.courseId] })
            queryClient.invalidateQueries({ queryKey: ['courses'] })
        },
    })
}

// ── Subject Mutations ──
export function useCreateSubject() {
    const queryClient = useQueryClient()

    return useMutation({
        mutationFn: (dto: { name: string; code: string; isGlobalCompulsory?: boolean; status?: boolean }) =>
            crosscheckService.subjects.create(dto),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['subjects'] })
        },
    })
}

export function useUpdateSubject() {
    const queryClient = useQueryClient()

    return useMutation({
        mutationFn: ({ id, dto }: { id: string; dto: { name?: string; code?: string; isGlobalCompulsory?: boolean; status?: boolean } }) =>
            crosscheckService.subjects.update(id, dto),
        onSuccess: (_, variables) => {
            queryClient.invalidateQueries({ queryKey: ['subjects'] })
            queryClient.invalidateQueries({ queryKey: ['subject', variables.id] })
        },
    })
}

export function useDeleteSubject() {
    const queryClient = useQueryClient()

    return useMutation({
        mutationFn: (id: string) => crosscheckService.subjects.remove(id),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['subjects'] })
        },
    })
}

// ── School Mutations ──
export function useCreateSchool() {
    const queryClient = useQueryClient()

    return useMutation({
        mutationFn: (dto: { name: string; categoryId: string; ownership: string; status?: boolean }) =>
            crosscheckService.schools.create(dto),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['schools'] })
        },
    })
}

export function useUpdateSchool() {
    const queryClient = useQueryClient()

    return useMutation({
        mutationFn: ({ id, dto }: { id: string; dto: { name?: string; categoryId?: string; ownership?: string; status?: boolean } }) =>
            crosscheckService.schools.update(id, dto),
        onSuccess: (_, variables) => {
            queryClient.invalidateQueries({ queryKey: ['schools'] })
            queryClient.invalidateQueries({ queryKey: ['school', variables.id] })
        },
    })
}

export function useDeleteSchool() {
    const queryClient = useQueryClient()

    return useMutation({
        mutationFn: (id: string) => crosscheckService.schools.remove(id),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['schools'] })
        },
    })
}

// ── School Course Cutoff Mutations ──
export function useUpsertSchoolCourseCutoff() {
    const queryClient = useQueryClient()

    return useMutation({
        mutationFn: ({ schoolId, dto }: { schoolId: string; dto: { courseId: string; admissionYearId: string; cutoffScore: number } }) =>
            crosscheckService.schools.upsertCourseCutoff(schoolId, dto),
        onSuccess: (_, variables) => {
            queryClient.invalidateQueries({ queryKey: ['school-course-cutoffs', variables.schoolId] })
        },
    })
}

// ── School Subject Override Mutations ──
export function useUpsertSubjectOverride() {
    const queryClient = useQueryClient()

    return useMutation({
        mutationFn: ({ schoolId, courseId, dto }: { schoolId: string; courseId: string; dto: { subjectId: string; ruleType: 'required' | 'forbidden'; note?: string } }) =>
            crosscheckService.schools.upsertSubjectOverride(schoolId, courseId, dto),
        onSuccess: (_, variables) => {
            queryClient.invalidateQueries({ queryKey: ['subject-overrides', variables.schoolId, variables.courseId] })
        },
    })
}

export function useDeleteSubjectOverride() {
    const queryClient = useQueryClient()

    return useMutation({
        mutationFn: ({ schoolId, overrideId }: { schoolId: string; overrideId: string }) =>
            crosscheckService.schools.removeSubjectOverride(schoolId, overrideId),
        onSuccess: (_, variables) => {
            queryClient.invalidateQueries({ queryKey: ['subject-overrides', variables.schoolId] })
        },
    })
}


// ============================================================
// PROFILE MUTATIONS (for authenticated user)
// ============================================================

export function useUserProfile() {
    const { data, error, isLoading, refetch } = useQuery({
        queryKey: ['user-profile'],
        queryFn: () => crosscheckService.profiles.getMyProfile(),
        staleTime: 5 * 60 * 1000,
        retry: false,
    });

    return { data, error, isLoading, refetch };
}

export function useUpdateUserProfile() {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: (data: {
            fullName?: string;
            jambScore?: number;
            jambYear?: number;
            sittings?: number;
            olevelResults?: { subjectId: string; grade: number; sitting?: number }[];
            jambSubjects?: { subjectId: string; score?: number }[];
        }) => crosscheckService.profiles.updateUserProfile(data),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['user-profile'] });
            queryClient.invalidateQueries({ queryKey: ['user-profiles'] });
        },
    });
}

export function useUserProfiles() {
    const { data, error, isLoading } = useQuery({
        queryKey: ['user-profiles'],
        queryFn: () => crosscheckService.profiles.getMyProfiles(),
        staleTime: 5 * 60 * 1000,
        enabled: true,
    });

    return { data: data || [], error, isLoading };
}

// ============================================================
// ACADEMIC PROFILE MUTATIONS (for user's own profile)
// ============================================================

export function useCreateProfile() {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: (dto: {
            fullName?: string;
            jambScore?: number;
            jambYear?: number;
            sittings?: number;
            olevelResults?: { subjectId: string; grade: number; sitting?: number }[];
            jambSubjects?: { subjectId: string; score?: number }[];
        }) => crosscheckService.profiles.create(dto),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['user-profile'] });
            queryClient.invalidateQueries({ queryKey: ['user-profiles'] });
        },
    });
}

export function useUpdateProfile() {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: ({ id, dto }: { id: string; dto: { fullName?: string; jambScore?: number; jambYear?: number; sittings?: number } }) =>
            crosscheckService.profiles.update(id, dto),
        onSuccess: (_, variables) => {
            queryClient.invalidateQueries({ queryKey: ['profile', variables.id] });
            queryClient.invalidateQueries({ queryKey: ['user-profile'] });
        },
    });
}

export function useUpdateProfileOlevelResults() {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: ({ id, results }: { id: string; results: { subjectId: string; grade: number; sitting?: number }[] }) =>
            crosscheckService.profiles.updateOlevelResults(id, results),
        onSuccess: (_, variables) => {
            queryClient.invalidateQueries({ queryKey: ['profile', variables.id] });
            queryClient.invalidateQueries({ queryKey: ['user-profile'] });
        },
    });
}

export function useUpdateProfileJambSubjects() {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: ({ id, subjects }: { id: string; subjects: { subjectId: string; score?: number }[] }) =>
            crosscheckService.profiles.updateJambSubjects(id, subjects),
        onSuccess: (_, variables) => {
            queryClient.invalidateQueries({ queryKey: ['profile', variables.id] });
            queryClient.invalidateQueries({ queryKey: ['user-profile'] });
        },
    });
}

export function useDeleteProfile() {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: (id: string) => crosscheckService.profiles.remove(id),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['user-profile'] });
            queryClient.invalidateQueries({ queryKey: ['user-profiles'] });
        },
    });
}

// ============================================================
// PROFILE QUERIES
// ============================================================

export function useProfile(id: string) {
    return useFetch<AcademicProfile>(() => crosscheckService.profiles.getOne(id), [id]);
}

export function useProfiles(query: Parameters<typeof crosscheckService.profiles.list>[0] = {}) {
    return useFetch<PaginatedResponse<AcademicProfile>>(() => crosscheckService.profiles.list(query), [query.search, query.page]);
}