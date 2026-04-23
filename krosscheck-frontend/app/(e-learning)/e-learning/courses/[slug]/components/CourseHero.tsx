'use client'

import { useState } from 'react'
import { BookOpen, Clock, Users, Play, X } from 'lucide-react'
import { Course } from '@/lib/services/courses.service'
import { StarRating } from './StarRating'
import { formatDuration, getLevelColor } from './course-detail.helpers'

interface CourseHeroProps {
    course: Course
    totalLessons: number
    totalDuration: number
}

export function CourseHero({ course, totalLessons, totalDuration }: CourseHeroProps) {
    const [showVideoModal, setShowVideoModal] = useState(false)

    const getYouTubeId = (url: string) => {
        const regExp = /^.*(youtu.be\/|v\/|u\/\w\/|embed\/|watch\?v=|&v=)([^#&?]*).*/
        const match = url.match(regExp)
        return match && match[2].length === 11 ? match[2] : null
    }

    const videoId = course.videoPreviewUrl ? getYouTubeId(course.videoPreviewUrl) : null

    return (
        <>
            <div className="relative bg-gradient-to-r from-gray-900 via-gray-800 to-gray-900 overflow-hidden">
                <div className="absolute inset-0 opacity-10">
                    <div className="absolute inset-0" style={{
                        backgroundImage: 'radial-gradient(circle at 2px 2px, rgba(255,255,255,0.15) 1px, transparent 1px)',
                        backgroundSize: '40px 40px'
                    }} />
                </div>

                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-16">
                    <div className="lg:max-w-[60%]">

                        {/* Breadcrumb - dynamic from categories */}
                        <nav className="flex items-center gap-2 text-sm mb-6">
                            <span className="text-gray-400">Courses</span>
                            {course.categories && course.categories.length > 0 && (
                                <>
                                    <span className="text-gray-600">/</span>
                                    <span className="text-gray-300">{course.categories[0].name}</span>
                                </>
                            )}
                        </nav>

                        {/* Featured badge - only if isFeatured is true */}
                        {course.isFeatured && (
                            <div className="inline-flex items-center gap-2 bg-amber-500/10 backdrop-blur-sm border border-amber-500/20 rounded-full px-3 py-1 mb-4">
                                <span className="text-amber-400 text-sm">⭐</span>
                                <span className="text-amber-400 text-xs font-semibold">BESTSELLER</span>
                            </div>
                        )}

                        {/* Title */}
                        <h1 className="text-3xl sm:text-4xl lg:text-5xl font-bold text-white leading-tight mb-4 tracking-tight">
                            {course.title}
                        </h1>

                        {/* Subtitle - only if exists */}
                        {course.subtitle && (
                            <p className="text-gray-300 text-lg mb-6">
                                {course.subtitle}
                            </p>
                        )}

                        {/* Description - only if exists */}
                        {course.description && (
                            <p className="text-gray-400 text-base leading-relaxed mb-6 max-w-2xl line-clamp-2">
                                {course.description}
                            </p>
                        )}

                        {/* Stats row - using actual course data */}
                        <div className="flex flex-wrap items-center gap-5 mb-6">
                            {course.averageRating && course.averageRating > 0 && (
                                <div className="flex items-center gap-2">
                                    <span className="text-amber-400 font-bold text-lg">{course.averageRating.toFixed(1)}</span>
                                    <StarRating rating={course.averageRating} size={18} />
                                    <span className="text-gray-400 text-sm">
                                        ({course.totalReviews?.toLocaleString()} ratings)
                                    </span>
                                </div>
                            )}
                            <div className="flex items-center gap-2 text-gray-400 text-sm">
                                <Users className="h-4 w-4" />
                                <span>{course.currentEnrollments?.toLocaleString()} students</span>
                            </div>
                            {totalLessons > 0 && (
                                <div className="flex items-center gap-2 text-gray-400 text-sm">
                                    <BookOpen className="h-4 w-4" />
                                    <span>{totalLessons} lessons</span>
                                </div>
                            )}
                            {totalDuration > 0 && (
                                <div className="flex items-center gap-2 text-gray-400 text-sm">
                                    <Clock className="h-4 w-4" />
                                    <span>{formatDuration(totalDuration)}</span>
                                </div>
                            )}
                        </div>

                        {/* Instructors - using actual instructor data */}
                        {/* Instructors - using actual instructor data */}
                        {(course.instructors?.length ?? 0) > 0 && (
                            <div className="flex items-center gap-4 flex-wrap">
                                <span className="text-gray-400 text-sm">Created by</span>
                                {course.instructors.map((inst, idx) => (
                                    <div key={inst.id} className="flex items-center gap-2">
                                        <div className="h-8 w-8 rounded-full bg-gradient-to-br from-blue-500 to-blue-700 flex items-center justify-center text-white text-xs font-bold">
                                            {inst.user?.firstName?.[0] ?? inst.user?.email?.[0]?.toUpperCase() ?? '?'}
                                        </div>
                                        <span className="text-gray-300 text-sm font-medium">
                                            {inst.user?.firstName
                                                ? `${inst.user.firstName} ${inst.user.lastName ?? ''}`
                                                : inst.user?.email?.split('@')[0]}
                                        </span>
                                        <span className="text-gray-500 text-xs ml-1">
                                            ({inst.roleName ?? 'Instructor'})
                                        </span>
                                        {idx < (course.instructors?.length ?? 0) - 1 && (
                                            <span className="text-gray-600 text-xs">,</span>
                                        )}
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                </div>

                <div className="absolute bottom-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-gray-700 to-transparent" />
            </div>

            {/* Video Preview Modal - only if videoPreviewUrl exists */}
            {showVideoModal && videoId && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 backdrop-blur-sm" onClick={() => setShowVideoModal(false)}>
                    <div className="relative w-full max-w-4xl mx-4" onClick={(e) => e.stopPropagation()}>
                        <button
                            onClick={() => setShowVideoModal(false)}
                            className="absolute -top-12 right-0 text-white hover:text-gray-300 transition-colors"
                        >
                            <X className="h-8 w-8" />
                        </button>
                        <div className="relative pt-[56.25%]">
                            <iframe
                                className="absolute inset-0 w-full h-full rounded-xl shadow-2xl"
                                src={`https://www.youtube.com/embed/${videoId}?autoplay=1`}
                                title="Course Preview"
                                frameBorder="0"
                                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                                allowFullScreen
                            />
                        </div>
                    </div>
                </div>
            )}
        </>
    )
}