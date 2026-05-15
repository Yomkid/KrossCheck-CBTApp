// utils/courseHelpers.ts
import { Course, coursesService } from '@/lib/services/courses.service'

export async function fetchCourseBySlug(slug: string, orgId?: string): Promise<Course | null> {
  // If user has an org, search within org courses + public
  if (orgId) {
    // search in org courses
    const orgCourses = await coursesService.list(orgId, { search: slug, limit: 50 })
    const found = orgCourses.data.find(c => c.slug === slug)
    if (found) return found

    // if not found, search public courses
    const publicCourses = await coursesService.listPublicCourses({ search: slug, limit: 50 })
    return publicCourses.data.find(c => c.slug === slug) || null
  } else {
    // only public courses
    const publicCourses = await coursesService.listPublicCourses({ search: slug, limit: 50 })
    return publicCourses.data.find(c => c.slug === slug) || null
  }
}