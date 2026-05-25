'use client'
import { useState, useEffect, useRef } from 'react'
import Link from 'next/link'
import Image from 'next/image'
import {
  GraduationCap,
  ArrowRight,
  Star,
  StarHalf,
  Search,
  Menu,
  X,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  Clock,
  BookOpen,
  Users,
  Trophy,
  Shield,
  Monitor,
  Smartphone,
  Headphones,
  Award,
  TrendingUp,
  Heart,
  Globe,
  Camera,
  Music,
  Briefcase,
  BarChart3,
  Zap,
  Play,
  Filter,
  User,
  Download,
  CheckCircle,
  MessageCircle,
  Share2,
  Bookmark,
  ThumbsUp
} from 'lucide-react'

// ─── Types ────────────────────────────────────────────────────────────────────
interface Course {
  id: number
  slug: string
  title: string
  instructor: string
  rating: number
  ratingCount: number
  price: number
  originalPrice: number
  image: string
  category: string
  duration: string
  lectures: number
  level: string
  badge?: string
  students: number
}

interface Category {
  name: string
  slug: string
  icon: any
  courses: number
  bgColor: string
  description: string
}

// ─── Data ────────────────────────────────────────────────────────────────────
const popularCourses: Course[] = [
  {
    id: 1,
    slug: 'complete-web-development-bootcamp',
    title: 'The Complete Web Development Bootcamp 2024',
    instructor: 'Dr. Angela Yu',
    rating: 4.8,
    ratingCount: 125430,
    price: 25000,
    originalPrice: 45000,
    image: '/assets/img/dashboard-preview.png',
    category: 'Web Development',
    duration: '65',
    lectures: 324,
    level: 'All Levels',
    badge: 'Bestseller',
    students: 450000
  },
  {
    id: 2,
    slug: 'python-data-science-ml',
    title: 'Python for Data Science and Machine Learning Bootcamp',
    instructor: 'Jose Portilla',
    rating: 4.7,
    ratingCount: 89200,
    price: 28000,
    originalPrice: 50000,
    image: '/assets/img/dashboard-preview.png',
    category: 'Data Science',
    duration: '42',
    lectures: 215,
    level: 'Intermediate',
    badge: 'Popular',
    students: 320000
  },
  {
    id: 3,
    slug: 'digital-marketing-masterclass',
    title: 'Digital Marketing Masterclass 2024 - 23 Courses in 1',
    instructor: 'Phil Ebiner',
    rating: 4.6,
    ratingCount: 65430,
    price: 18000,
    originalPrice: 35000,
    image: '/assets/img/dashboard-preview.png',
    category: 'Marketing',
    duration: '38',
    lectures: 198,
    level: 'Beginner',
    badge: 'New',
    students: 210000
  },
  {
    id: 4,
    slug: 'ui-ux-design-complete',
    title: 'UI/UX Design Complete Course: From Zero to Professional',
    instructor: 'Daniel Scott',
    rating: 4.7,
    ratingCount: 47800,
    price: 22000,
    originalPrice: 40000,
    image: '/assets/img/dashboard-preview.png',
    category: 'Design',
    duration: '28',
    lectures: 167,
    level: 'All Levels',
    badge: 'Popular',
    students: 185000
  },
  {
    id: 5,
    slug: 'photography-masterclass',
    title: 'Photography Masterclass: A Complete Guide to Photography',
    instructor: 'Phil Ebiner & Sam Shimizu-Jones',
    rating: 4.5,
    ratingCount: 38200,
    price: 15000,
    originalPrice: 30000,
    image: '/assets/img/dashboard-preview.png',
    category: 'Photography',
    duration: '22',
    lectures: 143,
    level: 'Beginner',
    // badge: null,
    students: 98000
  },
  {
    id: 6,
    slug: 'financial-accounting',
    title: 'Financial Accounting & Bookkeeping - Beginners to Advanced',
    instructor: 'Chris Benjamin',
    rating: 4.4,
    ratingCount: 28900,
    price: 12000,
    originalPrice: 25000,
    image: '/assets/img/dashboard-preview.png',
    category: 'Finance & Accounting',
    duration: '18',
    lectures: 98,
    level: 'All Levels',
    // badge: null,
    students: 75000
  },
  {
    id: 7,
    slug: 'graphic-design-masterclass',
    title: 'Graphic Design Masterclass: Learn GREAT Design',
    instructor: 'Lindsay Marsh',
    rating: 4.7,
    ratingCount: 56300,
    price: 20000,
    originalPrice: 38000,
    image: '/assets/img/dashboard-preview.png',
    category: 'Design',
    duration: '34',
    lectures: 212,
    level: 'All Levels',
    badge: 'Bestseller',
    students: 290000
  },
  {
    id: 8,
    slug: 'cybersecurity-fundamentals',
    title: 'Cybersecurity Fundamentals: Protect Your Digital Life',
    instructor: 'Nathan House',
    rating: 4.6,
    ratingCount: 32100,
    price: 26000,
    originalPrice: 48000,
    image: '/assets/img/dashboard-preview.png',
    category: 'IT & Security',
    duration: '28',
    lectures: 176,
    level: 'Beginner',
    badge: 'Hot',
    students: 156000
  }
]

const categories: Category[] = [
  { name: 'Web Development', slug: 'web-development', icon: Globe, courses: 1250, bgColor: 'bg-teal-50 text-teal-600', description: 'Build responsive websites and web applications from scratch' },
  { name: 'Data Science', slug: 'data-science', icon: BarChart3, courses: 890, bgColor: 'bg-blue-50 text-blue-600', description: 'Analyze data and build machine learning models' },
  { name: 'Design', slug: 'design', icon: BarChart3, courses: 720, bgColor: 'bg-purple-50 text-purple-600', description: 'Create stunning visuals and user experiences' },
  { name: 'Marketing', slug: 'marketing', icon: TrendingUp, courses: 650, bgColor: 'bg-orange-50 text-orange-600', description: 'Master digital marketing and grow your business' },
  { name: 'Photography', slug: 'photography', icon: Camera, courses: 340, bgColor: 'bg-pink-50 text-pink-600', description: 'Capture professional photos and edit like a pro' },
  { name: 'Music', slug: 'music', icon: Music, courses: 280, bgColor: 'bg-indigo-50 text-indigo-600', description: 'Learn instruments and music production' },
  { name: 'Business', slug: 'business', icon: Briefcase, courses: 890, bgColor: 'bg-red-50 text-red-600', description: 'Start and grow your own successful business' },
  { name: 'Health & Fitness', slug: 'health-fitness', icon: Heart, courses: 420, bgColor: 'bg-rose-50 text-rose-600', description: 'Get fit and lead a healthier lifestyle' }
]

const testimonials = [
  {
    name: 'Sarah Johnson',
    role: 'Web Developer at TechCorp',
    image: '/assets/img/dashboard-preview.png',
    quote: 'LearnXa transformed my career completely. The courses are comprehensive and the instructors are truly world-class. I landed my dream job within 3 months!',
    rating: 5
  },
  {
    name: 'Michael Okafor',
    role: 'Data Scientist at DataPro',
    image: '/assets/img/dashboard-preview.png',
    quote: 'I went from zero coding knowledge to landing a data science job in just 6 months. The structured learning path and hands-on projects made all the difference.',
    rating: 5
  },
  {
    name: 'Amina Yusuf',
    role: 'UI/UX Designer at DesignHub',
    image: '/assets/img/dashboard-preview.png',
    quote: 'The design courses gave me practical, real-world skills that I use every single day. It was the best investment I ever made in my career.',
    rating: 5
  }
]

const features = [
  { icon: Monitor, title: 'Learn Anywhere', description: 'Access your courses on desktop, tablet, or mobile devices anytime' },
  { icon: Award, title: 'Certificates', description: 'Earn verifiable certificates upon course completion' },
  { icon: Headphones, title: 'Expert Support', description: 'Get help from instructors and community whenever needed' },
  { icon: Shield, title: 'Lifetime Access', description: 'Learn at your own pace with unlimited access forever' }
]

const brandLogos = [
  '/assets/img/brands/microsoft.svg',
  '/assets/img/brands/google.svg',
  '/assets/img/brands/ibm.svg',
  '/assets/img/brands/amazon.svg',
  '/assets/img/brands/meta.svg'
]

// ─── Helper Components ────────────────────────────────────────────────────────
const Brush = (props: any) => (
  <svg {...props} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
    <path d="M9.06 11.9l8.07-8.06a2.85 2.85 0 1 1 4.03 4.03l-8.06 8.08" />
    <path d="M12 20.35l-8.95-8.96a2 2 0 0 1 0-2.83l.45-.45 11.81 11.81-.45.45a2 2 0 0 1-2.83 0H12Z" />
  </svg>
)

function StarRating({ rating, count, size = 'sm' }: { rating: number; count?: number; size?: 'sm' | 'md' }) {
  const stars = []
  const fullStars = Math.floor(rating)
  const hasHalf = rating - fullStars >= 0.5
  const starSize = size === 'sm' ? 'w-3 h-3' : 'w-4 h-4'
  
  for (let i = 0; i < 5; i++) {
    if (i < fullStars) {
      stars.push(<Star key={i} className={`${starSize} text-yellow-500 fill-yellow-500 flex-shrink-0`} />)
    } else if (i === fullStars && hasHalf) {
      stars.push(<StarHalf key={i} className={`${starSize} text-yellow-500 fill-yellow-500 flex-shrink-0`} />)
    } else {
      stars.push(<Star key={i} className={`${starSize} text-gray-300 flex-shrink-0`} />)
    }
  }

  return (
    <div className="flex items-center gap-1.5">
      <span className="font-bold text-gray-900 text-xs">{rating.toFixed(1)}</span>
      <div className="flex gap-0.5">{stars}</div>
      {count !== undefined && (
        <span className="text-gray-500 text-xs ml-1">({count.toLocaleString()})</span>
      )}
    </div>
  )
}

function CourseCard({ course, variant = 'grid' }: { course: Course; variant?: 'grid' | 'list' }) {
  const [isHovered, setIsHovered] = useState(false)
  const discount = Math.round(((course.originalPrice - course.price) / course.originalPrice) * 100)

  if (variant === 'list') {
    return (
      <Link
        href={`/course/${course.slug}`}
        className="flex items-start gap-4 border-b border-gray-200 pb-4 hover:bg-gray-50 transition-colors group"
      >
        <div className="relative flex-shrink-0">
          <Image
            src={course.image}
            alt={course.title}
            width={120}
            height={80}
            className="w-[120px] h-[80px] object-cover rounded"
          />
        </div>
        <div className="flex flex-col justify-center flex-1 min-w-0">
          <h4 className="font-bold text-sm text-gray-900 group-hover:text-blue-600 transition-colors line-clamp-2 mb-1">
            {course.title}
          </h4>
          <p className="text-gray-600 text-xs mb-1">{course.instructor}</p>
          <StarRating rating={course.rating} count={course.ratingCount} />
          <div className="flex items-center gap-3 text-xs text-gray-500 mt-1">
            <span>{course.duration} total hours</span>
            <span>·</span>
            <span>{course.lectures} lectures</span>
            <span>·</span>
            <span>{course.level}</span>
          </div>
          <p className="font-bold text-sm text-gray-900 mt-1">₦{course.price.toLocaleString()}</p>
        </div>
      </Link>
    )
  }

  return (
    <Link
      href={`/course/${course.slug}`}
      className="bg-white border border-gray-200 overflow-hidden hover:shadow-lg hover:-translate-y-1 transition-all duration-300 flex flex-col group"
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      {/* Image Container */}
      <div className="relative overflow-hidden bg-gray-100" style={{ height: '180px' }}>
        <Image
          src={course.image}
          alt={course.title}
          fill
          className={`object-cover transition-transform duration-500 ${isHovered ? 'scale-110' : 'scale-100'}`}
        />
        {/* Badge */}
        {course.badge && (
          <span className={`absolute top-2.5 left-2.5 text-xs font-bold px-2.5 py-1 rounded ${
            course.badge === 'Bestseller' ? 'bg-yellow-400 text-yellow-900' :
            course.badge === 'Popular' ? 'bg-green-400 text-green-900' :
            course.badge === 'New' ? 'bg-blue-400 text-blue-900' :
            'bg-red-400 text-red-900'
          }`}>
            {course.badge}
          </span>
        )}
        {/* Hover Play Button */}
        <div className={`absolute inset-0 bg-black/40 flex items-center justify-center transition-opacity duration-300 ${isHovered ? 'opacity-100' : 'opacity-0'}`}>
          <div className="bg-white text-gray-900 rounded-full p-3 shadow-lg transform transition-transform hover:scale-110">
            <Play size={18} fill="currentColor" />
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="p-0 flex flex-col flex-1">
        <h3 className="font-bold text-base text-gray-900 group-hover:text-blue-600 transition-colors line-clamp-2 mt-2 mb-2 px-0">
          {course.title}
        </h3>
        <p className="text-gray-600 text-xs mb-2 px-0">{course.instructor}</p>
        
        <div className="mb-2 px-0">
          <StarRating rating={course.rating} count={course.ratingCount} />
        </div>
        
        <p className="font-bold text-base text-gray-900 mt-auto px-0">
          ₦{course.price.toLocaleString()}
        </p>
      </div>
    </Link>
  )
}

// ─── Main Component ───────────────────────────────────────────────────────────
export default function ELearningHomePage() {
  const [isMenuOpen, setIsMenuOpen] = useState(false)
  const [isScrolled, setIsScrolled] = useState(false)
  const [activeCategoryTab, setActiveCategoryTab] = useState(0)
  const [filteredCourses, setFilteredCourses] = useState<Course[]>(popularCourses)
  const [showMobileSearch, setShowMobileSearch] = useState(false)

  const coursesScrollRef = useRef<HTMLDivElement>(null)
  const categoriesScrollRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 50)
    }
    window.addEventListener('scroll', handleScroll)
    return () => window.removeEventListener('scroll', handleScroll)
  }, [])

  const scrollCourses = (direction: 'left' | 'right') => {
    if (coursesScrollRef.current) {
      const scrollAmount = 300
      coursesScrollRef.current.scrollBy({
        left: direction === 'left' ? -scrollAmount : scrollAmount,
        behavior: 'smooth'
      })
    }
  }

  const scrollCategories = (direction: 'left' | 'right') => {
    if (categoriesScrollRef.current) {
      const scrollAmount = 200
      categoriesScrollRef.current.scrollBy({
        left: direction === 'left' ? -scrollAmount : scrollAmount,
        behavior: 'smooth'
      })
    }
  }

  return (
    <div className="min-h-screen bg-white">
      {/* ─── Navbar ─── */}
      <header className={`sticky top-0 z-[1020] bg-white shadow-[0_3px_10px_rgba(0,0,0,0.1)] transition-all duration-300`}>
        <div className="max-w-7xl mx-auto px-4">
          <div className="flex items-center justify-between h-16">
            {/* Logo */}
            <Link href="/" className="flex items-center gap-2 flex-shrink-0">
              <GraduationCap className="w-7 h-7 text-blue-600" />
              <span className="text-2xl font-bold text-gray-900">
                Learn<span className="text-blue-600">X</span>a
              </span>
            </Link>

            {/* Desktop Navigation */}
            <nav className="hidden lg:flex items-center gap-6 ml-8">
              <Link href="/categories" className="text-sm text-gray-900 hover:text-blue-600 transition-colors">Categories</Link>
              <Link href="/courses" className="text-sm text-gray-900 hover:text-blue-600 transition-colors">Courses</Link>
              <Link href="/instructors" className="text-sm text-gray-900 hover:text-blue-600 transition-colors">Instructors</Link>
              <Link href="/about" className="text-sm text-gray-900 hover:text-blue-600 transition-colors">About</Link>
            </nav>

            {/* Search Bar - Desktop */}
            <div className="hidden lg:flex flex-1 max-w-md mx-8">
              <div className="relative w-full">
                <input
                  type="text"
                  placeholder="Search for anything..."
                  className="w-full bg-gray-50 border border-blue-600 rounded-l pl-4 pr-10 py-2 text-sm placeholder:text-gray-400 focus:outline-none focus:bg-white transition-colors"
                />
                <button className="absolute right-0 top-0 bottom-0 bg-gray-50 border border-blue-600 border-l-0 rounded-r px-3 text-blue-600 hover:bg-gray-100 transition-colors">
                  <Search size={16} />
                </button>
              </div>
            </div>

            {/* Right Actions */}
            <div className="hidden lg:flex items-center gap-3">
              <Link
                href="/login"
                className="text-sm font-medium text-gray-900 border border-blue-600 rounded px-4 py-2 hover:bg-blue-50 transition-colors"
              >
                Log In
              </Link>
              <Link
                href="/signup"
                className="text-sm font-medium text-white bg-blue-600 rounded px-4 py-2 hover:bg-blue-700 transition-colors"
              >
                Sign Up
              </Link>
            </div>

            {/* Mobile Actions */}
            <div className="flex lg:hidden items-center gap-2">
              <button
                onClick={() => setShowMobileSearch(!showMobileSearch)}
                className="p-2 text-gray-600 hover:text-blue-600"
              >
                <Search size={20} />
              </button>
              <button
                onClick={() => setIsMenuOpen(!isMenuOpen)}
                className="p-2 text-gray-600 hover:text-blue-600"
              >
                {isMenuOpen ? <X size={22} /> : <Menu size={22} />}
              </button>
            </div>
          </div>

          {/* Mobile Search */}
          {showMobileSearch && (
            <div className="lg:hidden pb-3">
              <div className="relative">
                <input
                  type="text"
                  placeholder="Search for anything..."
                  className="w-full bg-gray-50 border border-blue-600 rounded px-4 py-2.5 text-sm placeholder:text-gray-400 focus:outline-none"
                />
              </div>
            </div>
          )}

          {/* Mobile Menu */}
          {isMenuOpen && (
            <div className="lg:hidden bg-white border-t border-gray-100 pb-4">
              <nav className="flex flex-col gap-1 pt-3">
                <Link href="/categories" className="px-4 py-2.5 text-sm text-gray-900 hover:bg-blue-50 rounded">Categories</Link>
                <Link href="/courses" className="px-4 py-2.5 text-sm text-gray-900 hover:bg-blue-50 rounded">Courses</Link>
                <Link href="/instructors" className="px-4 py-2.5 text-sm text-gray-900 hover:bg-blue-50 rounded">Instructors</Link>
                <Link href="/about" className="px-4 py-2.5 text-sm text-gray-900 hover:bg-blue-50 rounded">About</Link>
                <hr className="my-2 border-gray-200" />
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
          {/* Background Pattern */}
          <div className="absolute inset-0 opacity-20">
            <div className="absolute top-0 right-0 w-96 h-96 bg-blue-500/20 rounded-full blur-3xl" />
            <div className="absolute bottom-0 left-10 w-72 h-72 bg-cyan-500/20 rounded-full blur-3xl" />
          </div>

          <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 lg:py-20">
            <div className="grid lg:grid-cols-2 gap-10 items-center">
              {/* Left Content */}
              <div className="space-y-6">
                <h1 className="text-3xl sm:text-4xl lg:text-5xl font-bold leading-tight">
                  Learn, e<span className="text-[#00c3ff]">X</span>plore, and Achieve with LearnXa
                </h1>
                <p className="text-lg text-gray-300 leading-relaxed max-w-xl">
                  Discover a dynamic online learning marketplace with a growing selection of courses designed to help you gain new skills. Learn from industry experts and embark on your educational journey for just{' '}
                  <strong className="text-red-400">₦2,000</strong>!
                </p>
                <div className="flex flex-col sm:flex-row gap-3">
                  <Link
                    href="/courses"
                    className="inline-flex items-center justify-center gap-2 bg-blue-600 text-white font-semibold px-6 py-3 rounded hover:bg-blue-700 transition-colors text-sm"
                  >
                    Explore Courses
                  </Link>
                  <Link
                    href="/login"
                    className="inline-flex items-center justify-center gap-2 border border-blue-400 text-blue-400 font-semibold px-6 py-3 rounded hover:bg-blue-400/10 transition-colors text-sm"
                  >
                    Start Learning
                  </Link>
                </div>
                {/* Instructor Preview */}
                <div className="flex items-center gap-3 pt-4">
                  <div className="flex items-center gap-2">
                    <div className="w-10 h-10 rounded-full bg-gray-700 border-2 border-[#09193c] overflow-hidden flex-shrink-0">
                      <Image src="/assets/img/dashboard-preview.png" alt="Instructor" width={40} height={40} className="object-cover" />
                    </div>
                    <div>
                      {/* <p className="text-xs text-gray-400">Course by:</p>
                      <p className="text-sm font-semibold text-[#00c3ff]">OMPPEAK TECHNOLOGY</p> */}
                      <p className="text-xs text-gray-400">Powered by:</p>
                      <p className="text-sm font-semibold text-[#00c3ff]">LearnXa</p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Right Image */}
              <div className="relative flex justify-center">
                <Image
                  src="/assets/img/dashboard-preview.png"
                  alt="LearnXa Hero"
                  width={500}
                  height={400}
                  className="w-full max-w-md h-auto rounded-lg"
                  priority
                />
                {/* Floating Stat Card */}
                <div className="absolute -bottom-4 -left-4 bg-white rounded-lg shadow-xl p-3 flex items-center gap-3 animate-bounce">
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

        {/* ─── Brand Partners ─── */}
        <section className="bg-[#f7f9fa] py-12">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
            <p className="text-[#6a6f73] text-base mb-8 max-w-full">
              Trusted by learners from top companies worldwide
            </p>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-8 items-center justify-center">
              {brandLogos.map((logo, index) => (
                <div key={index} className="flex items-center justify-center">
                  <Image src={logo} alt={`Brand ${index + 1}`} width={100} height={40} className="h-8 w-auto object-contain opacity-60 hover:opacity-100 transition-opacity" />
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ─── Topic Pagination / Categories with Courses ─── */}
        <section className="py-12 border border-gray-900 relative">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <p className="text-2xl font-bold text-center mb-6">
              Develop new skills and launch a new career in just 6 months.
            </p>

            {/* Category Tabs with Scroll */}
            <div className="flex items-center mb-0">
              <button
                onClick={() => scrollCategories('left')}
                className="flex-shrink-0 text-gray-900 hover:text-blue-600 transition-colors p-1"
              >
                <ChevronLeft size={36} className="font-bold" />
              </button>
              
              <div className="flex-1 overflow-hidden">
                <div
                  ref={categoriesScrollRef}
                  className="flex items-center gap-2 overflow-x-auto scrollbar-hide scroll-smooth py-2"
                >
                  {categories.map((category, index) => (
                    <button
                      key={index}
                      onClick={() => setActiveCategoryTab(index)}
                      className={`flex-shrink-0 px-5 py-2.5 text-sm font-medium rounded transition-colors whitespace-nowrap ${
                        activeCategoryTab === index
                          ? 'bg-blue-600 text-white'
                          : 'bg-gray-200 text-gray-900 hover:bg-gray-300'
                      }`}
                    >
                      {category.name}
                    </button>
                  ))}
                </div>
              </div>

              <button
                onClick={() => scrollCategories('right')}
                className="flex-shrink-0 text-gray-900 hover:text-blue-600 transition-colors p-1"
              >
                <ChevronRight size={36} className="font-bold" />
              </button>
            </div>

            <hr className="mt-0 mb-4 border-gray-300" />

            {/* Category Header */}
            <h2 className="text-xl font-bold text-gray-900 mb-2">
              {categories[activeCategoryTab]?.name}
            </h2>
            <p className="text-sm text-gray-600 mb-6">
              {categories[activeCategoryTab]?.description}
            </p>

            {/* Courses Horizontal Scroll */}
            <div className="flex items-center gap-2 relative">
              <button
                onClick={() => scrollCourses('left')}
                className="absolute left-0 top-1/2 -translate-y-1/2 z-10 bg-black/50 text-white rounded-full w-12 h-12 flex items-center justify-center hover:bg-black/70 transition-colors flex-shrink-0 -ml-2"
              >
                <ChevronLeft size={20} />
              </button>

              <div
                ref={coursesScrollRef}
                className="flex overflow-x-auto scrollbar-hide scroll-smooth gap-2.5 flex-1 px-10"
              >
                {popularCourses.slice(0, 8).map((course) => (
                  <div key={course.id} className="flex-shrink-0 w-[calc(100%-70px)] sm:w-[calc(33.33%-10px)] lg:w-[calc(25%-30px)] min-w-[calc(100%-70px)] sm:min-w-[calc(33.33%-10px)] lg:min-w-[calc(25%-30px)]">
                    <CourseCard course={course} />
                  </div>
                ))}
              </div>

              <button
                onClick={() => scrollCourses('right')}
                className="absolute right-0 top-1/2 -translate-y-1/2 z-10 bg-black/50 text-white rounded-full w-12 h-12 flex items-center justify-center hover:bg-black/70 transition-colors flex-shrink-0 -mr-2"
              >
                <ChevronRight size={20} />
              </button>
            </div>
          </div>
        </section>

        {/* ─── Popular Courses Section ─── */}
        <section className="py-16">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            {/* Header with LearnXa branding */}
            <div className="flex justify-between items-center mb-6">
              <Link href="/" className="text-2xl font-bold text-gray-900 hidden sm:block">
                Learn<span className="text-blue-600">X</span>a
              </Link>
              <h2 className="text-2xl font-bold text-gray-900 text-center flex-1 relative">
                Popular Courses
                <span className="block w-[200px] h-[3px] bg-blue-600 mx-auto mt-2.5" />
              </h2>
            </div>

            {/* Scrollable Course Section */}
            <div className="relative">
              <button
                onClick={() => scrollCourses('left')}
                className="absolute left-0 top-1/2 -translate-y-1/2 z-10 bg-black/50 text-white rounded-full w-12 h-12 flex items-center justify-center hover:bg-black/70 transition-colors"
              >
                <ChevronLeft size={20} />
              </button>

              <div
                ref={coursesScrollRef}
                className="flex overflow-x-auto scrollbar-hide scroll-smooth gap-2.5 py-4"
              >
                {popularCourses.map((course) => (
                  <div key={course.id} className="flex-shrink-0 w-[calc(100%-70px)] sm:w-[calc(33.33%-10px)] lg:w-[calc(25%-30px)] min-w-[calc(100%-70px)] sm:min-w-[calc(33.33%-10px)] lg:min-w-[calc(25%-30px)]">
                    <CourseCard course={course} />
                  </div>
                ))}
              </div>

              <button
                onClick={() => scrollCourses('right')}
                className="absolute right-0 top-1/2 -translate-y-1/2 z-10 bg-black/50 text-white rounded-full w-12 h-12 flex items-center justify-center hover:bg-black/70 transition-colors"
              >
                <ChevronRight size={20} />
              </button>
            </div>

            <div className="text-center mt-8">
              <Link
                href="/courses"
                className="inline-block border-2 border-gray-300 text-gray-700 font-semibold px-6 py-3 rounded hover:bg-gray-100 transition-colors"
              >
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
              <h2 className="text-2xl font-bold text-center">
                Popular Categories
              </h2>
              <div className="flex-1 ml-3">
                <div className="border-t-2 border-gray-300" />
              </div>
            </div>

            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {categories.map((category, index) => {
                const Icon = category.icon
                return (
                  <Link
                    key={index}
                    href={`/category/${category.slug}`}
                    className="bg-[#f7f9fa] text-[#2d2f31] p-6 flex flex-col items-center justify-center text-center hover:-translate-y-2.5 transition-all duration-300 group"
                  >
                    <div className={`w-14 h-14 ${category.bgColor} rounded-lg flex items-center justify-center mb-3`}>
                      <Icon size={24} />
                    </div>
                    <h3 className="font-semibold text-sm">{category.name}</h3>
                  </Link>
                )
              })}
            </div>
          </div>
        </section>

        <hr className="border-gray-200 max-w-7xl mx-auto" />

        {/* ─── Course Listing (List View) ─── */}
        <section className="py-16">
          <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex flex-col gap-4">
              {popularCourses.map((course) => (
                <CourseCard key={course.id} course={course} variant="list" />
              ))}
            </div>
          </div>
        </section>

        {/* ─── Live Classes CTA ─── */}
        <section className="py-16 bg-[#f7f9fa]">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="grid lg:grid-cols-2 gap-10 items-center">
              <div className="space-y-5">
                <h2 className="text-3xl font-bold text-gray-900 leading-tight">
                  Experience Learning Like Never Before
                </h2>
                <p className="text-gray-600 leading-relaxed">
                  Join our virtual classes and get access to top-notch education from the comfort of your home. Engage with expert instructors and collaborate with peers in real-time.
                </p>
                <Link
                  href="/generate-invoice"
                  className="inline-block bg-green-600 text-white font-semibold px-6 py-3 rounded hover:bg-green-700 transition-colors"
                >
                  Join a Live Class
                </Link>
              </div>
              <div>
                <Image
                  src="/assets/img/dashboard-preview.png"
                  alt="Live Class"
                  width={500}
                  height={350}
                  className="w-full rounded-lg shadow-lg"
                />
              </div>
            </div>
          </div>
        </section>

        {/* ─── Become Instructor ─── */}
        <section className="py-16">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="grid lg:grid-cols-2 gap-10 items-center">
              <div>
                <Image
                  src="/assets/img/dashboard-preview.png"
                  alt="Become an Instructor"
                  width={500}
                  height={350}
                  className="w-full rounded-lg shadow-lg"
                />
              </div>
              <div className="space-y-5">
                <h2 className="text-3xl font-bold text-gray-900 leading-tight">
                  Become an Instructor on LearnXa
                </h2>
                <p className="text-gray-600 leading-relaxed">
                  Share your expertise and passion with a global audience. Create and deliver engaging courses, grow your personal brand, and make a difference in the lives of learners worldwide.
                </p>
                <Link
                  href="/become-teacher"
                  className="inline-block bg-gray-900 text-white font-semibold px-6 py-3 rounded hover:bg-gray-800 transition-colors"
                >
                  Start Teaching Today
                </Link>
              </div>
            </div>
          </div>
        </section>

        {/* ─── Testimonials ─── */}
        <section className="py-16 bg-[#f7f9fa]">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <h2 className="text-3xl font-bold text-center text-gray-900 mb-12">
              What Our Students Say
            </h2>
            <div className="grid md:grid-cols-3 gap-8">
              {testimonials.map((testimonial, index) => (
                <div key={index} className="bg-white p-8 hover:-translate-y-1 transition-all duration-300 shadow-sm hover:shadow-md">
                  <div className="flex gap-1 mb-4">
                    {[...Array(testimonial.rating)].map((_, i) => (
                      <Star key={i} className="w-4 h-4 text-yellow-500 fill-yellow-500" />
                    ))}
                  </div>
                  <p className="text-gray-600 leading-relaxed mb-6">
                    "{testimonial.quote}"
                  </p>
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 rounded-full bg-gray-200 overflow-hidden flex-shrink-0">
                      <Image src={testimonial.image} alt={testimonial.name} width={48} height={48} className="object-cover" />
                    </div>
                    <div>
                      <p className="font-semibold text-gray-900 text-sm">{testimonial.name}</p>
                      <p className="text-xs text-gray-500">{testimonial.role}</p>
                    </div>
                  </div>
                </div>
              ))}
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
                { value: '98%', label: 'Satisfaction Rate' }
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
            <h2 className="text-3xl sm:text-4xl font-bold text-white mb-4">
              Ready to Start Your Learning Journey?
            </h2>
            <p className="text-lg text-gray-300 mb-8">
              Join thousands of students already learning on LearnXa. Start today for as low as ₦2,000.
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Link
                href="/signup"
                className="inline-block bg-white text-blue-600 font-bold px-8 py-3.5 rounded hover:bg-gray-100 transition-colors"
              >
                Get Started Free
              </Link>
              <Link
                href="/courses"
                className="inline-block border-2 border-white/30 text-white font-semibold px-8 py-3.5 rounded hover:bg-white/10 transition-colors"
              >
                Browse Courses
              </Link>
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
                <span className="text-xl font-bold text-white">
                  Learn<span className="text-blue-400">X</span>a
                </span>
              </Link>
              <p className="text-sm text-gray-400 leading-relaxed">
                Empowering learners across Africa with quality education and skills for the future.
              </p>
              <div className="flex gap-3">
                {['facebook', 'twitter', 'instagram'].map((social) => (
                  <a key={social} href="#" className="w-10 h-10 bg-gray-800 rounded-lg flex items-center justify-center hover:bg-gray-700 transition-colors">
                    <span className="text-xs font-bold">{social[0].toUpperCase()}</span>
                  </a>
                ))}
              </div>
            </div>

            <div>
              <h4 className="text-white font-semibold mb-4">Quick Links</h4>
              <ul className="space-y-2">
                {['About Us', 'All Courses', 'Instructors', 'Blog', 'Contact'].map((link) => (
                  <li key={link}>
                    <Link href="#" className="text-sm text-gray-400 hover:text-white transition-colors">{link}</Link>
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <h4 className="text-white font-semibold mb-4">Support</h4>
              <ul className="space-y-2">
                {['Help Center', 'FAQs', 'Privacy Policy', 'Terms of Service', 'Refund Policy'].map((link) => (
                  <li key={link}>
                    <Link href="#" className="text-sm text-gray-400 hover:text-white transition-colors">{link}</Link>
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <h4 className="text-white font-semibold mb-4">Stay Updated</h4>
              <p className="text-sm text-gray-400 mb-4">Subscribe for course updates and exclusive offers.</p>
              <div className="flex gap-2">
                <input
                  type="email"
                  placeholder="Your email"
                  className="flex-1 bg-gray-800 border border-gray-700 rounded px-4 py-2.5 text-sm text-white placeholder:text-gray-500 focus:outline-none focus:border-blue-500"
                />
                <button className="bg-blue-600 text-white px-4 py-2.5 rounded hover:bg-blue-700 transition-colors text-sm font-semibold">
                  Subscribe
                </button>
              </div>
            </div>
          </div>

          <div className="pt-8 border-t border-gray-800 flex flex-col sm:flex-row items-center justify-between gap-4">
            <p className="text-sm text-gray-500">© 2024 LearnXa. All rights reserved.</p>
            <div className="flex gap-6">
              <Link href="#" className="text-sm text-gray-500 hover:text-gray-400 transition-colors">Privacy</Link>
              <Link href="#" className="text-sm text-gray-500 hover:text-gray-400 transition-colors">Terms</Link>
              <Link href="#" className="text-sm text-gray-500 hover:text-gray-400 transition-colors">Cookies</Link>
            </div>
          </div>
        </div>
      </footer>

      {/* Custom Scrollbar Hide Utility */}
      <style jsx global>{`
        .scrollbar-hide {
          -ms-overflow-style: none;
          scrollbar-width: none;
        }
        .scrollbar-hide::-webkit-scrollbar {
          display: none;
        }
      `}</style>
    </div>
  )
}