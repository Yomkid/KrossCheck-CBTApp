import { Metadata } from 'next';
import CourseDetailPage from './CourseDetailPage';
import { coursesService } from '@/lib/services/courses.service';

const baseUrl =
  process.env.NEXT_PUBLIC_APP_URL || 'https://krosscheckapp.com';

type PageProps = {
  params: Promise<{
    slug: string;
  }>;
};

// Generate dynamic metadata based on course
export async function generateMetadata({
  params,
}: PageProps): Promise<Metadata> {
  const { slug } = await params;

  try {
    let course = null;

    try {
      course = await coursesService.getPublicCourseBySlug(slug);
    } catch (error) {
      console.warn('Could not fetch course for metadata:', error);
    }

    if (!course) {
      return {
        title: 'Course Not Found | KrossCheck E-Learning',
        description: 'The course you are looking for could not be found.',

        openGraph: {
          title: 'Course Not Found | KrossCheck E-Learning',
          description: 'The course you are looking for could not be found.',
          type: 'website',
          url: `${baseUrl}/courses/${slug}`,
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

    // Image selection
    let imageUrl = '/assets/img/krosscheck-og.jpg';

    if (course.thumbnail) {
      imageUrl = course.thumbnail;
    } else if (course.videoPreviewUrl) {
      const match = course.videoPreviewUrl.match(
        /(?:youtu\.be\/|v\/|embed\/|watch\?v=)([^#&?]{11})/
      );

      if (match) {
        imageUrl = `https://img.youtube.com/vi/${match[1]}/maxresdefault.jpg`;
      }
    }

    const absoluteImageUrl = imageUrl.startsWith('http')
      ? imageUrl
      : `${baseUrl}${imageUrl.startsWith('/') ? '' : '/'}${imageUrl}`;

    const instructorNames =
      course.instructors
        ?.map((inst: any) =>
          `${inst.user?.firstName || ''} ${inst.user?.lastName || ''}`.trim()
        )
        .filter(Boolean)
        .join(', ') || '';

    const categoryNames =
      course.categories
        ?.map((cat: any) => cat.name)
        .filter(Boolean)
        .join(', ') || '';

    const isFree = !course.price || Number(course.price) === 0;

    return {
      title: `${course.title} | KrossCheck E-Learning`,

      description:
        course.description ||
        `Learn ${course.title} on KrossCheck E-Learning. ${
          isFree ? 'Free' : 'Paid'
        } course with lessons, quizzes, and assignments.`,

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
        course.level?.toLowerCase(),
        isFree ? 'free course' : 'paid course',
      ]
        .filter(Boolean)
        .join(', '),

      openGraph: {
        title: `${course.title} | KrossCheck E-Learning`,
        description:
          course.description ||
          `Learn ${course.title} on KrossCheck E-Learning.`,
        type: 'website',
        url: `${baseUrl}/courses/${slug}`,
        images: [
          {
            url: absoluteImageUrl,
            width: 1200,
            height: 630,
            alt: course.title,
          },
        ],
        siteName: 'KrossCheck',
        locale: 'en_US',
      },

      twitter: {
        card: 'summary_large_image',
        title: `${course.title} | KrossCheck E-Learning`,
        description:
          course.description ||
          `Learn ${course.title} on KrossCheck E-Learning.`,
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
        canonical: `${baseUrl}/courses/${slug}`,
      },

      authors:
        course.instructors?.map((inst: any) => ({
          name: `${inst.user?.firstName || ''} ${
            inst.user?.lastName || ''
          }`.trim(),
          url: `${baseUrl}/instructor/${inst.userId}`,
        })) || [{ name: 'KrossCheck' }],

      category: categoryNames || 'Education',

      other: {
        'article:published_time':
          course.publishedAt || course.createdAt || '',
        'article:modified_time': course.updatedAt || '',
        'article:section': categoryNames || 'Education',
      },
    };
  } catch (error) {
    console.error('Error generating metadata:', error);

    return {
      title: 'Course | KrossCheck E-Learning',
      description:
        'Learn with KrossCheck E-Learning platform. Access lessons, quizzes, assignments, and more.',

      openGraph: {
        title: 'Course | KrossCheck E-Learning',
        description: 'Learn with KrossCheck E-Learning platform.',
        type: 'website',
        url: `${baseUrl}/courses/${slug}`,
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

export default async function CoursePage({ params }: PageProps) {
  await params;

  return <CourseDetailPage />;
}