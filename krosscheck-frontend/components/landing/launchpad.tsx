// src/components/landing/Hero.tsx
'use client';

import { useState, useEffect, useCallback } from 'react';
import { Button } from '@/components/ui/button';
import {
  CheckCircle,
  GraduationCap,
  FileText,
  BookOpen,
  ArrowRight,
  Laptop,
  FolderOpen,
  CreditCard,
  Video,
  ClipboardList,
  BarChart3,
  Target,
  MessageCircle,
  FolderKanban,
  Award,
  Calendar,
  Clock,
  Users,
  Share2,
  Loader2,
  AlertCircle,
  ExternalLink,
} from 'lucide-react';
import Link from 'next/link';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/contexts/AuthContext';
import { coursesService, Course } from '@/lib/services/courses.service';
import { enrollmentsService, Enrollment, EnrollmentStatus } from '@/lib/services/enrollments.service';
import { useToast } from '@/components/ui/use-toast';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';

// ─── CONFIGURATION ──────────────────────────────────────────────────────────
const LAUNCHPAD_COURSE_SLUG = '21-day-web-development-launchpad';
const ENROLLMENT_DEADLINE = new Date('2026-05-30T23:59:59'); // May 30, 2026
const TOTAL_SEATS = 20;

// ─── Component ──────────────────────────────────────────────────────────────
export function Launchpad() {
  const { user } = useAuth();
  const router = useRouter();
  const { toast } = useToast();

  // State
  const [course, setCourse] = useState<Course | null>(null);
  const [enrollment, setEnrollment] = useState<Enrollment | null>(null);
  const [loading, setLoading] = useState(true);
  const [enrolling, setEnrolling] = useState(false);
  const [showFilledDialog, setShowFilledDialog] = useState(false);
  const [showDeadlineDialog, setShowDeadlineDialog] = useState(false);

  const isAuthenticated = !!user;
  const isDeadlinePassed = new Date() > ENROLLMENT_DEADLINE;
  const enrolledCount = course?.currentEnrollments ?? 0;
  const seatsRemaining = TOTAL_SEATS - enrolledCount;
  const isFull = seatsRemaining <= 0;
  const isEnrolled = enrollment?.status === EnrollmentStatus.ACTIVE || enrollment?.status === EnrollmentStatus.COMPLETED;
  const canEnroll = isAuthenticated && !isEnrolled && !isFull && !isDeadlinePassed;

  // ── Fetch course data ────────────────────────────────────────────────────
  const fetchCourseData = useCallback(async () => {
    setLoading(true);
    try {
      // Try to get the course by slug (public endpoint)
      const courseData = await coursesService.getPublicCourseBySlug(LAUNCHPAD_COURSE_SLUG);
      setCourse(courseData);

      // If user is logged in, check their enrollment status
      if (user) {
        try {
          const enrollments = await enrollmentsService.getMyGlobalEnrollments();
          const myEnrollment = enrollments.find((e: Enrollment) => e.courseId === courseData.id);
          if (myEnrollment) {
            setEnrollment(myEnrollment);
          }
        } catch (err) {
          console.warn('Failed to fetch enrollments:', err);
        }
      }
    } catch (err: any) {
      console.error('Failed to fetch launchpad course:', err);
      toast({
        title: 'Error loading course',
        description: 'Could not load the launchpad course details.',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    fetchCourseData();
  }, [fetchCourseData]);

  // ── Handle Enroll ────────────────────────────────────────────────────────
  const handleEnroll = async () => {
    // Check if user is logged in
    if (!isAuthenticated) {
      // Save current URL to return after login
      sessionStorage.setItem('redirectUrl', window.location.pathname);
      const currentPath =
  window.location.pathname + window.location.search

router.push(
  `/login?redirect=${encodeURIComponent(currentPath)}`
);
      return;
    }

    // Check deadline
    if (isDeadlinePassed) {
      setShowDeadlineDialog(true);
      return;
    }

    // Check if full
    if (isFull) {
      setShowFilledDialog(true);
      return;
    }

    // Check if course exists
    if (!course) {
      toast({
        title: 'Error',
        description: 'Course not found. Please try again later.',
        variant: 'destructive',
      });
      return;
    }

    setEnrolling(true);
    try {
      // Enroll using the public enrollment endpoint (free course)
      const result = await coursesService.enrollInPublicCourse(course.id);

      // Update enrollment state
      setEnrollment({
        id: result.id,
        courseId: course.id,
        userId: user?.id || '',
        progress: 0,
        status: EnrollmentStatus.ACTIVE,
        startedAt: new Date().toISOString(),
        certificateEligible: false,
        certificateIssued: false,
        completedLessons: 0,
        totalLessons: 0,
        timeSpent: 0,
        course: {
          id: course.id,
          title: course.title,
        },
        user: {
          id: user?.id || '',
          email: user?.email || '',
        },
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      } as Enrollment);

      // Refresh course data to update enrollment count
      await fetchCourseData();

      toast({
        title: '🎉 Enrolled Successfully!',
        description: 'Welcome to the 21-Day Web Development Launchpad!',
      });
    } catch (err: any) {
      console.error('Enrollment failed:', err);
      toast({
        title: 'Enrollment failed',
        description: err?.response?.data?.message || err.message || 'Please try again.',
        variant: 'destructive',
      });
    } finally {
      setEnrolling(false);
    }
  };

  // ── Course Features ──────────────────────────────────────────────────────
  const courseFeatures = [
    { title: 'Live Sessions', icon: Video, color: 'bg-blue-50 text-blue-600' },
    { title: 'Assignments', icon: ClipboardList, color: 'bg-green-50 text-green-600' },
    { title: 'Exams', icon: FileText, color: 'bg-purple-50 text-purple-600' },
    { title: 'Progress tracking', icon: BarChart3, color: 'bg-orange-50 text-orange-600' },
    { title: 'Accountability', icon: Target, color: 'bg-red-50 text-red-600' },
    { title: 'Discussion Forum | Threads', icon: MessageCircle, color: 'bg-indigo-50 text-indigo-600' },
    { title: 'Projects', icon: FolderKanban, color: 'bg-pink-50 text-pink-600' },
    { title: 'Certificate of Completion', icon: Award, color: 'bg-yellow-50 text-yellow-600' },
  ];

  return (
    <section className="relative pt-20 min-h-screen flex items-center overflow-hidden">
      {/* Background Image with Overlay */}
      <div className="absolute inset-0 z-0">
        <Image
          src="/assets/img/dashboard-preview.png"
          alt="Students studying background"
          fill
          className="object-cover object-center"
          priority
          quality={100}
        />
        <div className="absolute inset-0 bg-gradient-to-r from-white/95 via-white/90 to-white/70"></div>
      </div>

      <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-16 md:py-20 relative z-10">
        <div className="grid lg:grid-cols-2 gap-8 md:gap-12 items-start">
          {/* Left Column - Text Content */}
          <div className="order-1 lg:order-1">
            <h1 className="text-4xl sm:text-5xl md:text-6xl font-bold text-slate-900 leading-tight mb-6">
              <span className="text-blue-600">21-DAY</span> FREE Web Development Launchpad
              <span className="bg-blue-600 text-white text-sm p-1 ml-2 align-top">1.0</span>
            </h1>

            <p className="text-lg sm:text-xl text-blue-600 mb-8 leading-relaxed max-w-2xl">
              Build and Launch Your First Website As a Beginner!
            </p>

            {/* ── Enrollment Stats ─────────────────────────────────────────── */}
            <div className="flex items-center gap-4 mb-6 flex-wrap">
              {/* Enrolled count */}
              <div className="flex items-center gap-2 bg-white/80 backdrop-blur-sm rounded-xl px-4 py-2 border border-blue-200 shadow-sm">
                <Users className="h-5 w-5 text-blue-600" />
                <span className="text-sm font-semibold text-slate-900">
                  {loading ? (
                    <span className="inline-block w-8 h-4 bg-gray-200 animate-pulse rounded" />
                  ) : (
                    <>{enrolledCount} / {TOTAL_SEATS} enrolled</>
                  )}
                </span>
              </div>

              {/* Seats remaining */}
              {!loading && !isFull && (
                <div className="flex items-center gap-2 bg-red-50 rounded-xl px-4 py-2 border border-red-200">
                  <Clock className="h-5 w-5 text-red-600" />
                  <span className="text-sm font-semibold text-red-700">
                    {seatsRemaining} seat{seatsRemaining !== 1 ? 's' : ''} left
                  </span>
                </div>
              )}

              {/* Deadline warning */}
              {!isDeadlinePassed && (
                <div className="flex items-center gap-2 bg-amber-50 rounded-xl px-4 py-2 border border-amber-200">
                  <Calendar className="h-5 w-5 text-amber-600" />
                  <span className="text-sm font-semibold text-amber-700">
                    Enrollment ends May 30
                  </span>
                </div>
              )}
            </div>

            {/* ── CTA Button ───────────────────────────────────────────────── */}
            <div className="flex flex-col sm:flex-row gap-4 mb-6">
              {loading ? (
                <Button
                  size="lg"
                  disabled
                  className="bg-gray-400 text-white px-8 h-12 sm:h-14 text-base sm:text-lg"
                >
                  <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                  Loading...
                </Button>
              ) : isEnrolled ? (
                // Already enrolled — show "Go to Course" and "Enrolled" badge
                <div className="flex flex-col sm:flex-row gap-3 items-start sm:items-center">
                  <div className="flex items-center gap-2 bg-green-100 border border-green-300 rounded-xl px-4 py-2.5">
                    <CheckCircle className="h-5 w-5 text-green-600" />
                    <span className="text-sm font-semibold text-green-700">You're enrolled!</span>
                  </div>
                  <Button
                    size="lg"
                    asChild
                    className="bg-blue-600 hover:bg-blue-700 text-white px-8 h-12 sm:h-14 text-base sm:text-lg shadow-lg hover:shadow-xl transition-all"
                  >
                   
                    {/* <Link href={`/e-learning/${LAUNCHPAD_COURSE_SLUG}/learn`}>
                      Go to Course <ArrowRight className="ml-2 h-5 w-5" />
                    </Link> */}
                    
                    <Link href={`/dashboard`}>
                      Explore <ArrowRight className="ml-2 h-5 w-5" />
                    </Link>
                  </Button>
                </div>
              ) : isFull ? (
                // Full — show "Filled Up" button that opens contact dialog
                <Button
                  size="lg"
                  onClick={() => setShowFilledDialog(true)}
                  className="bg-gray-800 hover:bg-gray-900 text-white px-8 h-12 sm:h-14 text-base sm:text-lg"
                >
                  <Users className="mr-2 h-5 w-5" />
                  Filled Up — Contact Support
                </Button>
              ) : isDeadlinePassed ? (
                // Deadline passed
                <Button
                  size="lg"
                  onClick={() => setShowDeadlineDialog(true)}
                  className="bg-gray-500 text-white px-8 h-12 sm:h-14 text-base sm:text-lg"
                  disabled
                >
                  <Calendar className="mr-2 h-5 w-5" />
                  Enrollment Closed
                </Button>
              ) : (
                // Can enroll — show ENROLL button
                <Button
                  size="lg"
                  onClick={handleEnroll}
                  disabled={enrolling}
                  className="bg-blue-600 hover:bg-blue-700 text-white px-8 h-12 sm:h-14 text-base sm:text-lg shadow-lg hover:shadow-xl transition-all"
                >
                  {enrolling ? (
                    <>
                      <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                      Enrolling...
                    </>
                  ) : (
                    <>
                      ENROLL NOW! <ArrowRight className="ml-2 h-5 w-5" />
                    </>
                  )}
                </Button>
              )}
            </div>

            {/* ── Progress bar for seats ───────────────────────────────────── */}
            {!loading && (
              <div className="max-w-md mb-6">
                <div className="flex justify-between text-xs text-slate-600 mb-1">
                  <span>Seats filled</span>
                  <span className="font-semibold">{Math.round((enrolledCount / TOTAL_SEATS) * 100)}%</span>
                </div>
                <div className="h-2.5 bg-gray-200 rounded-full overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-700 ${
                      isFull ? 'bg-red-500' : enrolledCount > TOTAL_SEATS * 0.8 ? 'bg-amber-500' : 'bg-blue-500'
                    }`}
                    style={{ width: `${Math.min((enrolledCount / TOTAL_SEATS) * 100, 100)}%` }}
                  />
                </div>
              </div>
            )}
          </div>

          {/* Right Column - Features + Details */}
          <div className="order-2 lg:order-2">
            {/* Course Features Grid */}
            <div className="mb-8">
              <h2 className="text-2xl font-bold text-slate-900 mb-4">What's Inside:</h2>
              <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-2 gap-3">
                {courseFeatures.map((feature, index) => (
                  <div key={index} className="flex items-center gap-3">
                    <div className={`w-8 h-8 rounded-lg ${feature.color} flex items-center justify-center flex-shrink-0`}>
                      <feature.icon className="h-4 w-4" />
                    </div>
                    <span className="text-sm text-slate-700 font-medium">{feature.title}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Course Details */}
            <div className="bg-gradient-to-r from-blue-50 to-indigo-50 rounded-xl p-5 mb-6 border border-blue-200">
              <div className="space-y-3">
                <div className="flex items-start gap-3">
                  <Laptop className="h-5 w-5 text-blue-600 mt-0.5 flex-shrink-0" />
                  <div>
                    <span className="font-semibold text-slate-900">Venue:</span>
                    <span className="text-slate-700 ml-2">KrossCheck E-Learning platform (Online)</span>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <Calendar className="h-5 w-5 text-blue-600 mt-0.5 flex-shrink-0" />
                  <div>
                    <span className="font-semibold text-slate-900">Date:</span>
                    <span className="text-slate-700 ml-2">Sunday May 31, 2026 to Saturday June 20, 2026.</span>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <Clock className="h-5 w-5 text-blue-600 mt-0.5 flex-shrink-0" />
                  <div>
                    <span className="font-semibold text-slate-900">Time:</span>
                    <span className="text-slate-700 ml-2">8PM - 9PM WAT (Live Session Everyday)</span>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <Users className="h-5 w-5 text-red-600 mt-0.5 flex-shrink-0" />
                  <div>
                    <span className="font-semibold text-red-600">
                      Only {TOTAL_SEATS} Slots Available — {loading ? '...' : `${seatsRemaining} left`}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* Social Media Requirement */}
            <div className="bg-amber-50 border border-amber-200 rounded-xl p-5 mb-6">
              <div className="flex items-start gap-3">
                <Share2 className="h-5 w-5 text-amber-600 mt-0.5 flex-shrink-0" />
                <div>
                  <p className="text-sm text-slate-800 font-semibold mb-1">IMPORTANT:</p>
                  <p className="text-sm text-slate-700">
                    Post daily progress on your social media networks and tag{' '}
                    <span className="font-semibold text-blue-600">@krosscheckapp</span> and{' '}
                    <span className="font-semibold text-blue-600">@learnxa</span> with your daily results,
                    progress and photos and what you learn each day using hashtag{' '}
                    <span className="font-semibold text-amber-700">#21DayWebDevLaunchpad</span>
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ── Filled Up Dialog ────────────────────────────────────────────────── */}
      <Dialog open={showFilledDialog} onOpenChange={setShowFilledDialog}>
        <DialogContent className="max-w-md rounded-2xl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-xl">
              <Users className="h-6 w-6 text-red-500" />
              All Slots Filled!
            </DialogTitle>
            <DialogDescription className="text-base text-slate-600 pt-2">
              All {TOTAL_SEATS} slots for the 21-Day Web Development Launchpad have been taken.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 pt-4">
            <div className="bg-amber-50 border border-amber-200 rounded-xl p-4">
              <p className="text-sm text-slate-700">
                <strong>Don't worry!</strong> Contact our support team to be added to the waiting list
                or to inquire about the next cohort.
              </p>
            </div>
            <div className="flex flex-col gap-3">
              <a
                href="mailto:krosscheckapp@gmail.com?subject=Launchpad%20Waiting%20List"
                className="w-full bg-blue-600 hover:bg-blue-700 text-white font-semibold py-3 px-4 rounded-xl text-center transition-colors"
              >
                <ExternalLink className="h-4 w-4 inline mr-2" />
                Email Support
              </a>
              <a
                href="https://wa.me/+2348149594986?text=I'm%20interested%20in%20the%2021-Day%20Web%20Development%20Launchpad"
                target="_blank"
                rel="noopener noreferrer"
                className="w-full bg-green-600 hover:bg-green-700 text-white font-semibold py-3 px-4 rounded-xl text-center transition-colors"
              >
                <ExternalLink className="h-4 w-4 inline mr-2" />
                Chat on WhatsApp
              </a>
              <Button
                variant="outline"
                onClick={() => setShowFilledDialog(false)}
                className="w-full"
              >
                Close
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* ── Deadline Passed Dialog ──────────────────────────────────────────── */}
      <Dialog open={showDeadlineDialog} onOpenChange={setShowDeadlineDialog}>
        <DialogContent className="max-w-md rounded-2xl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-xl">
              <Calendar className="h-6 w-6 text-amber-500" />
              Enrollment Closed
            </DialogTitle>
            <DialogDescription className="text-base text-slate-600 pt-2">
              Enrollment for the 21-Day Web Development Launchpad ended on May 30, 2026.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 pt-4">
            <div className="bg-blue-50 border border-blue-200 rounded-xl p-4">
              <p className="text-sm text-slate-700">
                Stay tuned for the next cohort! Follow{' '}
                <strong>@krosscheckapp</strong> on X for announcements.
              </p>
            </div>
            <Button
              variant="outline"
              onClick={() => setShowDeadlineDialog(false)}
              className="w-full"
            >
              Close
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </section>
  );
}