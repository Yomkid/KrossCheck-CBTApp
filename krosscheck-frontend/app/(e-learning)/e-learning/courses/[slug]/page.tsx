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
    // Fetch course data using the public endpoint
    let course = null;
    
    try {
      // Use the correct public endpoint
      course = await coursesService.getPublicCourseBySlug(params.slug);
    } catch (error) {
      console.warn('Could not fetch course for metadata:', error);
    }

    // If no course found, return default metadata
    if (!course) {
      return {
        title: 'Course Not Found | KrossCheck E-Learning',
        description: 'The course you are looking for could not be found.',
        openGraph: {
          title: 'Course Not Found | KrossCheck E-Learning',
          description: 'The course you are looking for could not be found.',
          type: 'website',
          images: [
            {
              url: `${baseUrl}/assets/img/krosscheck-og.jpg`,
              width: 1200,
              height: 630,
              alt: 'KrossCheck E-Learning',
            },
          ],
          siteName: 'KrossCheck',
        },
        twitter: {
          card: 'summary_large_image',
          images: [`${baseUrl}/assets/img/krosscheck-og.jpg`],
          site: '@krosscheckapp',
        },
        robots: {
          index: false,
          follow: false,
        },
      };
    }

    // ─── IMAGE SELECTION LOGIC ──────────────────────────────────────────────
    let imageUrl = '/assets/img/krosscheck-og.jpg'; // Default fallback
    
    // Priority 1: Use course thumbnail if available
    if (course.thumbnail) {
      imageUrl = course.thumbnail;
    } 
    // Priority 2: Try to get YouTube thumbnail from video preview
    else if (course.videoPreviewUrl) {
      const match = course.videoPreviewUrl.match(/(?:youtu\.be\/|v\/|embed\/|watch\?v=)([^#&?]{11})/);
      if (match) {
        imageUrl = `https://img.youtube.com/vi/${match[1]}/maxresdefault.jpg`;
      }
    }

    // Generate absolute image URL
    const absoluteImageUrl = imageUrl.startsWith('http') 
      ? imageUrl 
      : `${baseUrl}${imageUrl.startsWith('/') ? '' : '/'}${imageUrl}`;

    // Get instructor names for keywords
    const instructorNames = course.instructors?.map((inst: any) => 
      `${inst.user?.firstName || ''} ${inst.user?.lastName || ''}`.trim()
    ).filter(Boolean).join(', ') || '';

    // Get category names for keywords
    const categoryNames = course.categories?.map((cat: any) => cat.name).join(', ') || '';

    // Determine if course is free or paid
    const isFree = !course.price || course.price === 0;

    return {
      title: `${course.title} | KrossCheck E-Learning`,
      description: course.description || `Learn ${course.title} on KrossCheck E-Learning platform. ${isFree ? 'Free' : 'Paid'} course with video lessons, quizzes, and assignments.`,
      
      keywords: [
        course.title,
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
        course.level?.toLowerCase() || '',
        'course',
        'learn online',
        isFree ? 'free course' : 'paid course'
      ].filter(Boolean).join(', '),
      
      openGraph: {
        title: `${course.title} | KrossCheck E-Learning`,
        description: course.description || `Learn ${course.title} on KrossCheck E-Learning platform.`,
        type: 'website',
        url: `${baseUrl}/courses/${params.slug}`,
        images: [
          {
            url: absoluteImageUrl,
            width: 1200,
            height: 630,
            alt: course.title,
            type: absoluteImageUrl.endsWith('.png') ? 'image/png' : 'image/jpeg',
          },
        ],
        siteName: 'KrossCheck',
        locale: 'en_US',
        determiner: 'the',
        emails: ['support@krosscheckapp.com'],
        // Add price info to OG if available
        ...(course.price && {
          'og:price:amount': course.price.toString(),
          'og:price:currency': 'NGN',
        }),
      },
      
      twitter: {
        card: 'summary_large_image',
        title: `${course.title} | KrossCheck E-Learning`,
        description: course.description || `Learn ${course.title} on KrossCheck E-Learning platform.`,
        images: [absoluteImageUrl],
        site: '@krosscheckapp',
        creator: '@OPMayomi',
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
      
      // Authors
      authors: course.instructors?.map((inst: any) => ({
        name: `${inst.user?.firstName || ''} ${inst.user?.lastName || ''}`.trim(),
        url: `${baseUrl}/instructor/${inst.userId}`,
      })) || [{ name: 'KrossCheck' }],
      
      category: categoryNames || 'Education',
      classification: 'E-Learning Course',
      
      // Additional meta for better SEO
      other: {
        'article:published_time': course.publishedAt || course.createdAt,
        'article:modified_time': course.updatedAt,
        'article:section': categoryNames || 'Education',
        ...(course.instructors?.[0] && {
          'article:author': `${course.instructors[0].user?.firstName || ''} ${course.instructors[0].user?.lastName || ''}`.trim(),
        }),
      },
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
            url: `${baseUrl}/assets/img/krosscheck-og.jpg`,
            width: 1200,
            height: 630,
            alt: 'KrossCheck E-Learning',
          },
        ],
        siteName: 'KrossCheck',
      },
      twitter: {
        card: 'summary_large_image',
        images: [`${baseUrl}/assets/img/krosscheck-og.jpg`],
        site: '@krosscheckapp',
      },
    };
  }
}

export default function CoursePage({ params }: { params: { slug: string } }) {
  return <CourseDetailPage />;
}