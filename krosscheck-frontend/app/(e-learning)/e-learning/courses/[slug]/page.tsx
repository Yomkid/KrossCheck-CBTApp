// app/courses/[slug]/page.tsx
import { Metadata } from 'next';
import { notFound } from 'next/navigation';
import CourseDetailPage from './CourseDetailPage';
import { coursesService } from '@/lib/services/courses.service';

const baseUrl = process.env.NEXT_PUBLIC_APP_URL || 'https://krosscheckapp.com';

// Generate dynamic metadata based on course
export async function generateMetadata({ 
  params 
}: { 
  params: { slug: string } 
}): Promise<Metadata> {
  try {
    // Try to fetch course data
    let course = null;
    
    try {
      // Try to get course by slug (public)
      course = await coursesService.getPublicCourseBySlug(params.slug);
    } catch (error) {
      console.warn('Could not fetch course for metadata:', error);
    }

    // Fallback data if course not found
    const courseTitle = course?.title || 'Course';
    const courseDescription = course?.description || 'Learn with KrossCheck E-Learning platform. Access video lessons, quizzes, assignments, and more.';
    
    // ─── IMAGE SELECTION LOGIC ──────────────────────────────────────────────
    let imageUrl = '/assets/img/krosscheck-og.jpg'; // Default fallback
    
    // Priority 1: Use course thumbnail if available
    if (course?.thumbnail) {
      imageUrl = course.thumbnail;
    } 
    // Priority 2: Try to get YouTube thumbnail from video preview
    else if (course?.videoPreviewUrl) {
      const match = course.videoPreviewUrl.match(/(?:youtu\.be\/|v\/|embed\/|watch\?v=)([^#&?]{11})/);
      if (match) {
        imageUrl = `https://img.youtube.com/vi/${match[1]}/maxresdefault.jpg`;
      }
    }
    // Priority 3: Use course image if available (if your course has an image field)
    else if (course?.thumbnail) {
      imageUrl = course.thumbnail;
    }
    // Priority 4: Use default OG image (already set)

    // Generate absolute image URL
    const absoluteImageUrl = imageUrl.startsWith('http') 
      ? imageUrl 
      : `${baseUrl}${imageUrl.startsWith('/') ? '' : '/'}${imageUrl}`;

    // Get instructor names for keywords
    const instructorNames = course?.instructors?.map((inst: any) => 
      inst.user?.firstName || ''
    ).filter(Boolean).join(', ') || '';

    // Get category names for keywords
    const categoryNames = course?.categories?.map((cat: any) => cat.name).join(', ') || '';

    return {
      title: `${courseTitle} | KrossCheck E-Learning`,
      description: courseDescription,
      
      keywords: [
        courseTitle,
        'e-learning',
        'online course',
        'video lessons',
        'quizzes',
        'assignments',
        'KrossCheck',
        'CBT practice',
        'exam preparation',
        'online learning',
        'Nigeria education',
        categoryNames,
        instructorNames,
        'course',
        'learn online'
      ].filter(Boolean).join(', '),
      
      openGraph: {
        title: `${courseTitle} | KrossCheck E-Learning`,
        description: courseDescription,
        type: 'website',
        url: `${baseUrl}/courses/${params.slug}`,
        images: [
          {
            url: absoluteImageUrl,
            width: 1200,
            height: 630,
            alt: courseTitle,
            type: absoluteImageUrl.endsWith('.png') ? 'image/png' : 'image/jpeg',
          },
        ],
        siteName: 'KrossCheck',
        locale: 'en_US',
        // Additional OG tags for better sharing
        determiner: 'the',
        emails: ['support@krosscheckapp.com'],
      },
      
      twitter: {
        card: 'summary_large_image',
        title: `${courseTitle} | KrossCheck E-Learning`,
        description: courseDescription,
        images: [absoluteImageUrl],
        site: '@krosscheckapp',
        creator: '@mayomi_odewaye',
      },
      
      robots: {
        index: true,
        follow: true,
        googleBot: {
          index: true,
          follow: true,
          'max-image-preview': 'large',
          'max-snippet': -1,
        },
      },
      
      alternates: {
        canonical: `${baseUrl}/courses/${params.slug}`,
      },
      
      // Additional SEO meta tags
      authors: course?.instructors?.map((inst: any) => ({
        name: `${inst.user?.firstName || ''} ${inst.user?.lastName || ''}`.trim(),
      })) || [{ name: 'KrossCheck' }],
      
      category: categoryNames || 'Education',
      classification: 'E-Learning Course',
    };
  } catch (error) {
    console.error('Error generating metadata:', error);
    // Return default metadata if course not found
    return {
      title: 'Course | KrossCheck E-Learning',
      description: 'Learn with KrossCheck E-Learning platform. Access video lessons, quizzes, assignments, and more.',
      openGraph: {
        title: 'Course | KrossCheck E-Learning',
        description: 'Learn with KrossCheck E-Learning platform.',
        type: 'website',
        images: [
          {
            url: '/assets/img/krosscheck-og.jpg',
            width: 1200,
            height: 630,
            alt: 'KrossCheck E-Learning',
          },
        ],
        siteName: 'KrossCheck',
      },
      twitter: {
        card: 'summary_large_image',
        images: ['/assets/img/krosscheck-og.jpg'],
        site: '@krosscheckapp',
      },
    };
  }
}

export default function CoursePage({ params }: { params: { slug: string } }) {
  return <CourseDetailPage />;
}