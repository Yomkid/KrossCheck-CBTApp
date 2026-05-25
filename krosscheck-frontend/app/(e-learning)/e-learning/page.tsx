// app/(e-learning)/e-learning/page.tsx
'use client'
import { useState, useEffect, useRef } from 'react'
import Link from 'next/link'
import Image from 'next/image'
import { useAuth } from '@/contexts/AuthContext'
import { coursesService, Course, CourseFilterDto } from '@/lib/services/courses.service'
import { courseCategoriesService, CategoryTreeItem } from '@/lib/services/course-categories.service'
import { CourseCard, StarRating } from '@/components/elearning/CourseCard'
import { Skeleton } from '@/components/ui/skeleton'
import { Button } from '@/components/ui/button'
import {
  GraduationCap, Search, Menu, X, ChevronLeft, ChevronRight,
  Trophy, Shield, Monitor, Award, Headphones, TrendingUp,
  Heart, Globe, Camera, Music, Briefcase, BarChart3, Star,
  Users, Clock, BookOpen,
} from 'lucide-react'

// ─── Feature icons config ───────────────────────────────────────────────────
const features = [
  { icon: Monitor, title: 'Learn Anywhere', description: 'Access your courses on desktop, tablet, or mobile devices anytime' },
  { icon: Award, title: 'Certificates', description: 'Earn verifiable certificates upon course completion' },
  { icon: Headphones, title: 'Expert Support', description: 'Get help from instructors and community whenever needed' },
  { icon: Shield, title: 'Lifetime Access', description: 'Learn at your own pace with unlimited access forever' },
]

// ─── Category icon map ──────────────────────────────────────────────────────
const categoryIconMap: Record<string, any> = {
  'web-development': Globe,
  'data-science': BarChart3,
  'design': BarChart3,
  'marketing': TrendingUp,
  'photography': Camera,
  'music': Music,
  'business': Briefcase,
  'health-fitness': Heart,
}

function getCategoryIcon(slug: string) {
  return categoryIconMap[slug] || Globe
}

const categoryBgColors = [
  'bg-teal-50 text-teal-600',
  'bg-blue-50 text-blue-600',
  'bg-purple-50 text-purple-600',
  'bg-orange-50 text-orange-600',
  'bg-pink-50 text-pink-600',
  'bg-indigo-50 text-indigo-600',
  'bg-red-50 text-red-600',
  'bg-rose-50 text-rose-600',
]

// ─── Main Component ─────────────────────────────────────────────────────────
export default function ELearningHomePage() {
  const { org: activeOrg } = useAuth()

  // State
  const [isMenuOpen, setIsMenuOpen] = useState(false)
  const [showMobileSearch, setShowMobileSearch] = useState(false)
  const [activeCategoryTab, setActiveCategoryTab] = useState(0)

  // Real data state
  const [publicCourses, setPublicCourses] = useState<Course[]>([])
  const [categories, setCategories] = useState<CategoryTreeItem[]>([])
  const [loadingCourses, setLoadingCourses] = useState(true)
  const [loadingCategories, setLoadingCategories] = useState(true)

  const coursesScrollRef = useRef<HTMLDivElement>(null)
  const categoriesScrollRef = useRef<HTMLDivElement>(null)

  // ── Fetch real courses ──
  useEffect(() => {
    const fetchCourses = async () => {
      setLoadingCourses(true)
      try {
        const { data } = await coursesService.listPublicCourses({ limit: 12, status: 'PUBLISHED' })
        setPublicCourses(data)
      } catch (err) {
        console.error('Failed to fetch public courses:', err)
      } finally {
        setLoadingCourses(false)
      }
    }
    fetchCourses()
  }, [])

  // ── Fetch real categories ──
  useEffect(() => {
    const fetchCategories = async () => {
      setLoadingCategories(true)
      try {
        const tree = await courseCategoriesService.getPublicTree()
        setCategories(tree)
      } catch (err) {
        console.error('Failed to fetch categories:', err)
      } finally {
        setLoadingCategories(false)
      }
    }
    fetchCategories()
  }, [])

  // ── Scroll helpers ──
  const scrollCourses = (direction: 'left' | 'right') => {
    if (coursesScrollRef.current) {
      coursesScrollRef.current.scrollBy({
        left: direction === 'left' ? -300 : 300,
        behavior: 'smooth',
      })
    }
  }

  const scrollCategories = (direction: 'left' | 'right') => {
    if (categoriesScrollRef.current) {
      categoriesScrollRef.current.scrollBy({
        left: direction === 'left' ? -200 : 200,
        behavior: 'smooth',
      })
    }
  }

  // Active category
  const activeCategory = categories[activeCategoryTab]
  const filteredCourses = publicCourses

  return (
    <div className="min-h-screen bg-white">
      {/* ─── Navbar ─── */}
      <header className="sticky top-0 z-[1020] bg-white shadow-[0_3px_10px_rgba(0,0,0,0.1)]">
        <div className="max-w-7xl mx-auto px-4">
          <div className="flex items-center justify-between h-16">
            <Link href="/" className="flex items-center gap-2 flex-shrink-0">
              <GraduationCap className="w-7 h-7 text-blue-600" />
              <span className="text-2xl font-bold text-gray-900">
                Learn<span className="text-blue-600">X</span>a
              </span>
            </Link>

            <nav className="hidden lg:flex items-center gap-6 ml-8">
              <Link href="/categories" className="text-sm text-gray-900 hover:text-blue-600 transition-colors">Categories</Link>
              <Link href="/courses" className="text-sm text-gray-900 hover:text-blue-600 transition-colors">Courses</Link>
              <Link href="/instructors" className="text-sm text-gray-900 hover:text-blue-600 transition-colors">Instructors</Link>
              <Link href="/about" className="text-sm text-gray-900 hover:text-blue-600 transition-colors">About</Link>
            </nav>

            <div className="hidden lg:flex flex-1 max-w-md mx-8">
              <div className="relative w-full">
                <input type="text" placeholder="Search for anything..." className="w-full bg-gray-50 border border-blue-600 rounded-l pl-4 pr-10 py-2 text-sm placeholder:text-gray-400 focus:outline-none" />
                <button className="absolute right-0 top-0 bottom-0 bg-gray-50 border border-blue-600 border-l-0 rounded-r px-3 text-blue-600">
                  <Search size={16} />
                </button>
              </div>
            </div>

            <div className="hidden lg:flex items-center gap-3">
              <Link href="/login" className="text-sm font-medium text-gray-900 border border-blue-600 rounded px-4 py-2 hover:bg-blue-50">Log In</Link>
              <Link href="/signup" className="text-sm font-medium text-white bg-blue-600 rounded px-4 py-2 hover:bg-blue-700">Sign Up</Link>
            </div>

            <div className="flex lg:hidden items-center gap-2">
              <button onClick={() => setShowMobileSearch(!showMobileSearch)} className="p-2 text-gray-600">
                <Search size={20} />
              </button>
              <button onClick={() => setIsMenuOpen(!isMenuOpen)} className="p-2 text-gray-600">
                {isMenuOpen ? <X size={22} /> : <Menu size={22} />}
              </button>
            </div>
          </div>

          {showMobileSearch && (
            <div className="lg:hidden pb-3">
              <input type="text" placeholder="Search for anything..." className="w-full bg-gray-50 border border-blue-600 rounded px-4 py-2.5 text-sm" />
            </div>
          )}

          {isMenuOpen && (
            <div className="lg:hidden bg-white border-t pb-4">
              <nav className="flex flex-col gap-1 pt-3">
                <Link href="/categories" className="px-4 py-2.5 text-sm text-gray-900 hover:bg-blue-50 rounded">Categories</Link>
                <Link href="/courses" className="px-4 py-2.5 text-sm text-gray-900 hover:bg-blue-50 rounded">Courses</Link>
                <Link href="/instructors" className="px-4 py-2.5 text-sm text-gray-900 hover:bg-blue-50 rounded">Instructors</Link>
                <Link href="/about" className="px-4 py-2.5 text-sm text-gray-900 hover:bg-blue-50 rounded">About</Link>
                <hr className="my-2" />
                <Link href="/login" className="px-4 py-2.5 text-sm font-medium text-gray-900 hover:bg-blue-50 rounded">Log In</Link>
                <Link href="/signup" className="px-4 py-2.5 text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 rounded text-center">Sign Up</Link>
              </nav>
            </div>
          )}
        </div>
      </header>

      <main>
        {/* ─── Hero Section ─── */}
        <section className="relative bg-gradient-to-br from-[#09193c] to-[#0a2247] text-white overflow-hidden" style={{ minHeight: '65vh' }}>
          <div className="absolute inset-0 opacity-20">
            <div className="absolute top-0 right-0 w-96 h-96 bg-blue-500/20 rounded-full blur-3xl" />
            <div className="absolute bottom-0 left-10 w-72 h-72 bg-cyan-500/20 rounded-full blur-3xl" />
          </div>

          <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 lg:py-20">
            <div className="grid lg:grid-cols-2 gap-10 items-center">
              <div className="space-y-6">
                <h1 className="text-3xl sm:text-4xl lg:text-5xl font-bold leading-tight">
                  Learn, e<span className="text-[#00c3ff]">X</span>plore, and Achieve with LearnXa
                </h1>
                <p className="text-lg text-gray-300 leading-relaxed max-w-xl">
                  Discover a dynamic online learning marketplace with a growing selection of courses designed to help you gain new skills. Learn from industry experts and embark on your educational journey for just{' '}
                  <strong className="text-red-400">₦2,000</strong>!
                </p>
                <div className="flex flex-col sm:flex-row gap-3">
                  <Link href="/courses" className="inline-flex items-center justify-center gap-2 bg-blue-600 text-white font-semibold px-6 py-3 rounded hover:bg-blue-700 text-sm">
                    Explore Courses
                  </Link>
                  <Link href="/login" className="inline-flex items-center justify-center gap-2 border border-blue-400 text-blue-400 font-semibold px-6 py-3 rounded hover:bg-blue-400/10 text-sm">
                    Start Learning
                  </Link>
                </div>
                <div className="flex items-center gap-3 pt-4">
                  <div>
                    <p className="text-xs text-gray-400">Powered by:</p>
                    <p className="text-sm font-semibold text-[#00c3ff]">LearnXa</p>
                  </div>
                </div>
              </div>

              <div className="relative flex justify-center">
                <Image src="/assets/img/dashboard-preview.png" alt="LearnXa Hero" width={500} height={400} className="w-full max-w-md h-auto rounded-lg" priority />
                <div className="absolute -bottom-4 -left-4 bg-white rounded-lg shadow-xl p-3 flex items-center gap-3">
                  <div className="w-10 h-10 bg-green-100 rounded-lg flex items-center justify-center">
                    <Trophy size={18} className="text-green-600" />
                  </div>
                  <div>
                    <p className="text-xs text-gray-500">Students</p>
                    <p className="font-bold text-gray-900 text-sm">50,000+</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ─── Categories with Courses ─── */}
        <section className="py-12 border border-gray-900 relative">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <p className="text-2xl font-bold text-center mb-6">
              Develop new skills and launch a new career in just 6 months.
            </p>

            {/* Category Tabs */}
            <div className="flex items-center mb-0">
              <button onClick={() => scrollCategories('left')} className="flex-shrink-0 text-gray-900 hover:text-blue-600 p-1">
                <ChevronLeft size={36} />
              </button>
              <div className="flex-1 overflow-hidden">
                <div ref={categoriesScrollRef} className="flex items-center gap-2 overflow-x-auto scrollbar-hide scroll-smooth py-2">
                  {loadingCategories ? (
                    [...Array(6)].map((_, i) => <Skeleton key={i} className="h-9 w-28 rounded flex-shrink-0" />)
                  ) : (
                    categories.map((category, index) => (
                      <button
                        key={category.id}
                        onClick={() => setActiveCategoryTab(index)}
                        className={`flex-shrink-0 px-5 py-2.5 text-sm font-medium rounded transition-colors whitespace-nowrap ${
                          activeCategoryTab === index ? 'bg-blue-600 text-white' : 'bg-gray-200 text-gray-900 hover:bg-gray-300'
                        }`}
                      >
                        {category.name}
                      </button>
                    ))
                  )}
                </div>
              </div>
              <button onClick={() => scrollCategories('right')} className="flex-shrink-0 text-gray-900 hover:text-blue-600 p-1">
                <ChevronRight size={36} />
              </button>
            </div>

            <hr className="mt-0 mb-4 border-gray-300" />

            {activeCategory && (
              <>
                <h2 className="text-xl font-bold text-gray-900 mb-2">{activeCategory.name}</h2>
                <p className="text-sm text-gray-600 mb-6">{activeCategory.description || `${activeCategory.courseCount} courses available`}</p>
              </>
            )}

            {/* Courses Scroll */}
            <div className="flex items-center gap-2 relative">
              <button onClick={() => scrollCourses('left')} className="absolute left-0 top-1/2 -translate-y-1/2 z-10 bg-black/50 text-white rounded-full w-12 h-12 flex items-center justify-center hover:bg-black/70 -ml-2">
                <ChevronLeft size={20} />
              </button>

              <div ref={coursesScrollRef} className="flex overflow-x-auto scrollbar-hide scroll-smooth gap-2.5 flex-1 px-10">
                {loadingCourses ? (
                  [...Array(4)].map((_, i) => (
                    <div key={i} className="flex-shrink-0 w-[calc(100%-70px)] sm:w-[calc(33.33%-10px)] lg:w-[calc(25%-30px)] min-w-[calc(100%-70px)] sm:min-w-[calc(33.33%-10px)] lg:min-w-[calc(25%-30px)]">
                      <Skeleton className="h-[300px] w-full rounded-lg" />
                    </div>
                  ))
                ) : filteredCourses.length > 0 ? (
                  filteredCourses.map((course) => (
                    <div key={course.id} className="flex-shrink-0 w-[calc(100%-70px)] sm:w-[calc(33.33%-10px)] lg:w-[calc(25%-30px)] min-w-[calc(100%-70px)] sm:min-w-[calc(33.33%-10px)] lg:min-w-[calc(25%-30px)]">
                      <CourseCard course={course} />
                    </div>
                  ))
                ) : (
                  <div className="w-full text-center py-12 text-gray-500">
                    <BookOpen size={40} className="mx-auto mb-3 text-gray-300" />
                    <p>No courses available yet</p>
                  </div>
                )}
              </div>

              <button onClick={() => scrollCourses('right')} className="absolute right-0 top-1/2 -translate-y-1/2 z-10 bg-black/50 text-white rounded-full w-12 h-12 flex items-center justify-center hover:bg-black/70 -mr-2">
                <ChevronRight size={20} />
              </button>
            </div>
          </div>
        </section>

        {/* ─── Popular Courses Section ─── */}
        <section className="py-16">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex justify-between items-center mb-6">
              <Link href="/" className="text-2xl font-bold text-gray-900 hidden sm:block">
                Learn<span className="text-blue-600">X</span>a
              </Link>
              <h2 className="text-2xl font-bold text-gray-900 text-center flex-1 relative">
                Popular Courses
                <span className="block w-[200px] h-[3px] bg-blue-600 mx-auto mt-2.5" />
              </h2>
            </div>

            <div className="relative">
              <button onClick={() => scrollCourses('left')} className="absolute left-0 top-1/2 -translate-y-1/2 z-10 bg-black/50 text-white rounded-full w-12 h-12 flex items-center justify-center hover:bg-black/70">
                <ChevronLeft size={20} />
              </button>

              <div ref={coursesScrollRef} className="flex overflow-x-auto scrollbar-hide scroll-smooth gap-2.5 py-4">
                {loadingCourses ? (
                  [...Array(4)].map((_, i) => (
                    <div key={i} className="flex-shrink-0 w-[calc(100%-70px)] sm:w-[calc(33.33%-10px)] lg:w-[calc(25%-30px)] min-w-[calc(100%-70px)] sm:min-w-[calc(33.33%-10px)] lg:min-w-[calc(25%-30px)]">
                      <Skeleton className="h-[300px] w-full rounded-lg" />
                    </div>
                  ))
                ) : (
                  publicCourses.map((course) => (
                    <div key={course.id} className="flex-shrink-0 w-[calc(100%-70px)] sm:w-[calc(33.33%-10px)] lg:w-[calc(25%-30px)] min-w-[calc(100%-70px)] sm:min-w-[calc(33.33%-10px)] lg:min-w-[calc(25%-30px)]">
                      <CourseCard course={course} />
                    </div>
                  ))
                )}
              </div>

              <button onClick={() => scrollCourses('right')} className="absolute right-0 top-1/2 -translate-y-1/2 z-10 bg-black/50 text-white rounded-full w-12 h-12 flex items-center justify-center hover:bg-black/70">
                <ChevronRight size={20} />
              </button>
            </div>

            <div className="text-center mt-8">
              <Link href="/courses" className="inline-block border-2 border-gray-300 text-gray-700 font-semibold px-6 py-3 rounded hover:bg-gray-100">
                Explore & Enroll
              </Link>
            </div>
          </div>
        </section>

        {/* ─── Features Section ─── */}
        <section className="py-16 bg-[#f7f9fa]">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {features.map((feature, index) => {
                const Icon = feature.icon
                return (
                  <div key={index} className="bg-white p-6 hover:-translate-y-2 transition-all duration-300 text-center flex flex-col items-center">
                    <div className="w-14 h-14 bg-blue-50 rounded-lg flex items-center justify-center mb-4">
                      <Icon size={28} className="text-blue-600" />
                    </div>
                    <h3 className="font-bold text-gray-900 mb-2">{feature.title}</h3>
                    <p className="text-sm text-gray-600">{feature.description}</p>
                  </div>
                )
              })}
            </div>
          </div>
        </section>

        {/* ─── Popular Categories Grid ─── */}
        <section className="py-16">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex items-center justify-center mb-8">
              <h2 className="text-2xl font-bold text-center">Popular Categories</h2>
              <div className="flex-1 ml-3"><div className="border-t-2 border-gray-300" /></div>
            </div>

            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {loadingCategories ? (
                [...Array(8)].map((_, i) => <Skeleton key={i} className="h-32 rounded-lg" />)
              ) : (
                categories.map((category, index) => {
                  const Icon = getCategoryIcon(category.slug)
                  const bgColor = categoryBgColors[index % categoryBgColors.length]
                  return (
                    <Link
                      key={category.id}
                      href={`/categories/${category.slug}`}
                      className="bg-[#f7f9fa] text-[#2d2f31] p-6 flex flex-col items-center justify-center text-center hover:-translate-y-2.5 transition-all duration-300 group"
                    >
                      <div className={`w-14 h-14 ${bgColor} rounded-lg flex items-center justify-center mb-3`}>
                        <Icon size={24} />
                      </div>
                      <h3 className="font-semibold text-sm">{category.name}</h3>
                      {category.courseCount > 0 && (
                        <p className="text-xs text-gray-500 mt-1">{category.courseCount} courses</p>
                      )}
                    </Link>
                  )
                })
              )}
            </div>
          </div>
        </section>

        <hr className="border-gray-200 max-w-7xl mx-auto" />

        {/* ─── Course Listing (List View) ─── */}
        <section className="py-16">
          <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
            {loadingCourses ? (
              <div className="space-y-4">
                {[...Array(4)].map((_, i) => <Skeleton key={i} className="h-24 w-full rounded-lg" />)}
              </div>
            ) : (
              <div className="flex flex-col gap-4">
                {publicCourses.slice(0, 6).map((course) => (
                  <CourseCard key={course.id} course={course} variant="list" />
                ))}
              </div>
            )}
          </div>
        </section>

        {/* ─── Become Instructor ─── */}
        <section className="py-16">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="grid lg:grid-cols-2 gap-10 items-center">
              <div>
                <Image src="/assets/img/dashboard-preview.png" alt="Become an Instructor" width={500} height={350} className="w-full rounded-lg shadow-lg" />
              </div>
              <div className="space-y-5">
                <h2 className="text-3xl font-bold text-gray-900 leading-tight">Become an Instructor on LearnXa</h2>
                <p className="text-gray-600 leading-relaxed">
                  Share your expertise and passion with a global audience. Create and deliver engaging courses, grow your personal brand, and make a difference in the lives of learners worldwide.
                </p>
                <Link href="/become-teacher" className="inline-block bg-gray-900 text-white font-semibold px-6 py-3 rounded hover:bg-gray-800">
                  Start Teaching Today
                </Link>
              </div>
            </div>
          </div>
        </section>

        {/* ─── Stats Strip ─── */}
        <section className="py-16 bg-gradient-to-r from-blue-600 to-indigo-700">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-8 text-center">
              {[
                { value: '50K+', label: 'Students Enrolled' },
                { value: '2,500+', label: 'Courses Available' },
                { value: '500+', label: 'Expert Instructors' },
                { value: '98%', label: 'Satisfaction Rate' },
              ].map((stat, index) => (
                <div key={index}>
                  <div className="text-3xl font-bold text-white mb-1">{stat.value}</div>
                  <div className="text-blue-200 text-sm">{stat.label}</div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ─── CTA Section ─── */}
        <section className="py-20 bg-gradient-to-br from-[#09193c] to-[#0a2247]">
          <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
            <h2 className="text-3xl sm:text-4xl font-bold text-white mb-4">Ready to Start Your Learning Journey?</h2>
            <p className="text-lg text-gray-300 mb-8">Join thousands of students already learning on LearnXa. Start today for as low as ₦2,000.</p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Link href="/signup" className="inline-block bg-white text-blue-600 font-bold px-8 py-3.5 rounded hover:bg-gray-100">Get Started Free</Link>
              <Link href="/courses" className="inline-block border-2 border-white/30 text-white font-semibold px-8 py-3.5 rounded hover:bg-white/10">Browse Courses</Link>
            </div>
          </div>
        </section>
      </main>

      {/* ─── Footer ─── */}
      <footer className="bg-gray-900 text-gray-300 py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-8 mb-12">
            <div className="space-y-4">
              <Link href="/" className="flex items-center gap-2">
                <GraduationCap className="w-7 h-7 text-blue-400" />
                <span className="text-xl font-bold text-white">Learn<span className="text-blue-400">X</span>a</span>
              </Link>
              <p className="text-sm text-gray-400 leading-relaxed">Empowering learners across Africa with quality education and skills for the future.</p>
              <div className="flex gap-3">
                {['F', 'X', 'I'].map((letter) => (
                  <a key={letter} href="#" className="w-10 h-10 bg-gray-800 rounded-lg flex items-center justify-center hover:bg-gray-700 text-sm">{letter}</a>
                ))}
              </div>
            </div>
            <div>
              <h4 className="text-white font-semibold mb-4">Quick Links</h4>
              <ul className="space-y-2">
                {['About Us', 'All Courses', 'Instructors', 'Blog', 'Contact'].map((link) => (
                  <li key={link}><Link href="#" className="text-sm text-gray-400 hover:text-white">{link}</Link></li>
                ))}
              </ul>
            </div>
            <div>
              <h4 className="text-white font-semibold mb-4">Support</h4>
              <ul className="space-y-2">
                {['Help Center', 'FAQs', 'Privacy Policy', 'Terms of Service', 'Refund Policy'].map((link) => (
                  <li key={link}><Link href="#" className="text-sm text-gray-400 hover:text-white">{link}</Link></li>
                ))}
              </ul>
            </div>
            <div>
              <h4 className="text-white font-semibold mb-4">Stay Updated</h4>
              <p className="text-sm text-gray-400 mb-4">Subscribe for course updates and exclusive offers.</p>
              <div className="flex gap-2">
                <input type="email" placeholder="Your email" className="flex-1 bg-gray-800 border border-gray-700 rounded px-4 py-2.5 text-sm text-white placeholder:text-gray-500" />
                <button className="bg-blue-600 text-white px-4 py-2.5 rounded hover:bg-blue-700 text-sm font-semibold">Subscribe</button>
              </div>
            </div>
          </div>
          <div className="pt-8 border-t border-gray-800 flex flex-col sm:flex-row items-center justify-between gap-4">
            <p className="text-sm text-gray-500">© 2024 LearnXa. All rights reserved.</p>
            <div className="flex gap-6">
              <Link href="#" className="text-sm text-gray-500 hover:text-gray-400">Privacy</Link>
              <Link href="#" className="text-sm text-gray-500 hover:text-gray-400">Terms</Link>
              <Link href="#" className="text-sm text-gray-500 hover:text-gray-400">Cookies</Link>
            </div>
          </div>
        </div>
      </footer>

      <style jsx global>{`
        .scrollbar-hide {
          -ms-overflow-style: none;
          scrollbar-width: none;
        }
        .scrollbar-hide::-webkit-scrollbar { display: none; }
      `}</style>
    </div>
  )
}