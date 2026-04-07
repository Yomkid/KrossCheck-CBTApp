'use client'

import { Course } from '@/lib/services/courses.service'
import { CourseModule } from '@/lib/services/modules.service'
import { ModuleAccordion } from './ModuleAccordion'
import { formatDuration } from './course-detail.helpers'
import { CheckCircle, FileText, Target, Users, Globe, Award, Download, MessageCircle, HelpCircle, BookOpen, Clock } from 'lucide-react'

interface CourseBodyProps {
    course: Course
    modules: CourseModule[]
    isEnrolled: boolean
    totalLessons: number
    totalDuration: number
}

function SectionTitle({ children, icon }: { children: React.ReactNode; icon?: React.ReactNode }) {
    return (
        <div className="flex items-center gap-3 mb-5">
            {icon && <div className="h-8 w-8 rounded-lg bg-blue-100 flex items-center justify-center text-blue-600">{icon}</div>}
            <h2 className="text-xl font-bold text-gray-900">{children}</h2>
        </div>
    )
}

export function CourseBody({
    course,
    modules,
    isEnrolled,
    totalLessons,
    totalDuration,
}: CourseBodyProps) {
    return (
        <div className="space-y-8">
            {/* What you'll learn section - only if learningObjectives exist */}
            {(course.learningObjectives?.length ?? 0) > 0 && (
                <section className="bg-white rounded-2xl border border-gray-100 p-6 shadow-sm">
                    <SectionTitle icon={<Target className="h-5 w-5" />}>What you'll learn</SectionTitle>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        {course.learningObjectives?.map((objective, idx) => (
                            <div key={idx} className="flex items-start gap-2">
                                <CheckCircle className="h-5 w-5 text-green-500 shrink-0 mt-0.5" />
                                <span className="text-sm text-gray-700">{String(objective)}</span>
                            </div>
                        ))}
                    </div>
                </section>
            )}

            {/* Requirements - only if requirements exist */}
            {(course.requirements?.length ?? 0) > 0 && (
                <section className="bg-white rounded-2xl border border-gray-100 p-6 shadow-sm">
                    <SectionTitle icon={<FileText className="h-5 w-5" />}>Requirements</SectionTitle>
                    <ul className="space-y-2">
                        {course.requirements?.map((req, idx) => (
                            <li key={idx} className="flex items-start gap-2 text-sm text-gray-700">
                                <div className="h-1.5 w-1.5 rounded-full bg-blue-500 mt-2" />
                                <span>{String(req)}</span>
                            </li>
                        ))}
                    </ul>
                </section>
            )}

            {/* Description / About - only if description exists */}
            {course.description && (
                <section className="bg-white rounded-2xl border border-gray-100 p-6 shadow-sm">
                    <SectionTitle icon={<FileText className="h-5 w-5" />}>Description</SectionTitle>
                    <p className="text-gray-700 text-sm leading-relaxed whitespace-pre-line">
                        {course.description}
                    </p>
                </section>
            )}

            {/* Target Audience - only if targetAudience exists */}
            {course.targetAudience && (
                <section className="bg-white rounded-2xl border border-gray-100 p-6 shadow-sm">
                    <SectionTitle icon={<Users className="h-5 w-5" />}>Who this course is for</SectionTitle>
                    <p className="text-gray-700 text-sm leading-relaxed">{course.targetAudience}</p>
                </section>
            )}

            {/* Course Features - show only features that are enabled */}
            {(course.hasCertificate || course.hasDiscussions || course.hasQA || course.hasDownloadables || (course.language && course.language !== 'en') || course.estimatedHours) && (
                <section className="bg-white rounded-2xl border border-gray-100 p-6 shadow-sm">
                    <SectionTitle icon={<Award className="h-5 w-5" />}>Course Features</SectionTitle>
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                        {course.hasCertificate && (
                            <div className="flex items-center gap-2 text-sm text-gray-700">
                                <Award className="h-4 w-4 text-amber-500" />
                                <span>Certificate</span>
                            </div>
                        )}
                        {course.hasDiscussions && (
                            <div className="flex items-center gap-2 text-sm text-gray-700">
                                <MessageCircle className="h-4 w-4 text-blue-500" />
                                <span>Discussions</span>
                            </div>
                        )}
                        {course.hasQA && (
                            <div className="flex items-center gap-2 text-sm text-gray-700">
                                <HelpCircle className="h-4 w-4 text-green-500" />
                                <span>Q&A Support</span>
                            </div>
                        )}
                        {course.hasDownloadables && (
                            <div className="flex items-center gap-2 text-sm text-gray-700">
                                <Download className="h-4 w-4 text-purple-500" />
                                <span>Downloadable Resources</span>
                            </div>
                        )}
                        {course.language && course.language !== 'en' && (
                            <div className="flex items-center gap-2 text-sm text-gray-700">
                                <Globe className="h-4 w-4 text-indigo-500" />
                                <span>{course.language.toUpperCase()}</span>
                            </div>
                        )}
                        {course.estimatedHours && (
                            <div className="flex items-center gap-2 text-sm text-gray-700">
                                <Clock className="h-4 w-4 text-gray-500" />
                                <span>{course.estimatedHours} hours estimated</span>
                            </div>
                        )}
                    </div>
                </section>
            )}

            {/* Curriculum - always show if there are modules */}
            <section className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
                <div className="p-6 border-b border-gray-100">
                    <SectionTitle icon={<BookOpen className="h-5 w-5" />}>Course Curriculum</SectionTitle>
                    <div className="flex items-center gap-3 text-sm text-gray-500 mt-2">
                        <span>{modules.length} sections</span>
                        <span>•</span>
                        <span>{totalLessons} lessons</span>
                        {totalDuration > 0 && (
                            <>
                                <span>•</span>
                                <span>{formatDuration(totalDuration)} total</span>
                            </>
                        )}
                    </div>
                </div>

                {modules.length === 0 ? (
                    <div className="p-12 text-center text-gray-400">
                        <BookOpen className="h-12 w-12 mx-auto mb-3 text-gray-300" />
                        <p className="text-sm">No modules have been added yet.</p>
                    </div>
                ) : (
                    <div className="divide-y divide-gray-100">
                        {modules.map(module => (
                            <ModuleAccordion key={module.id} module={module} isEnrolled={isEnrolled} />
                        ))}
                    </div>
                )}
            </section>

            {/* Instructors - only if instructors exist */}
            {(course.instructors?.length ?? 0) > 0 && (
                <section className="bg-white rounded-2xl border border-gray-100 p-6 shadow-sm">
                    <SectionTitle icon={<Users className="h-5 w-5" />}>
                        Instructor{course.instructors.length > 1 ? 's' : ''}
                    </SectionTitle>
                    <div className="space-y-4">
                        {course.instructors.map(inst => {
                            const initials = `${inst.user?.firstName?.[0] ?? ''}${inst.user?.lastName?.[0] ?? ''}` || '?'
                            const name = inst.user?.firstName
                                ? `${inst.user.firstName} ${inst.user.lastName ?? ''}`
                                : inst.user?.email ?? 'Unknown'

                            return (
                                <div key={inst.id} className="flex items-center gap-4 p-4 bg-gray-50 rounded-xl">
                                    <div className="h-12 w-12 rounded-full bg-gradient-to-br from-blue-500 to-blue-700 flex items-center justify-center text-white font-bold text-lg">
                                        {initials.toUpperCase()}
                                    </div>
                                    <div>
                                        <p className="font-semibold text-gray-900">{name}</p>
                                        {/* In the instructors section */}
                                        <p className="text-sm text-blue-600 font-medium">
                                            {inst.roleName ?? 'Instructor'}
                                        </p>
                                    </div>
                                </div>
                            )
                        })}
                    </div>
                </section>
            )}

            {/* Tags - only if tags exist - FIXED: extract name from tag object */}
            {(course.tags?.length ?? 0) > 0 && (
                <section className="bg-white rounded-2xl border border-gray-100 p-6 shadow-sm">
                    <SectionTitle icon={<FileText className="h-5 w-5" />}>Topics Covered</SectionTitle>
                    <div className="flex flex-wrap gap-2">
                        {course.tags.map(tag => (
                            <span
                                key={tag.id}
                                className="text-xs px-3 py-1.5 rounded-full bg-gray-100 text-gray-600 font-medium"
                            >
                                {tag.name}
                            </span>
                        ))}
                    </div>
                </section>
            )}
        </div>
    )
}