import { Module } from '@nestjs/common';
import { AnalyticsModule } from './analytics/analytics.module';
import { AssignmentsModule } from './assignments/assignments.module';
import { CertificatesModule } from './certificates/certificates.module';
import { CoursesModule } from './courses/courses.module';
import { DiscussionsModule } from './discussions/discussion.module';
import { EnrollmentsModule } from './enrollments/enrollments.module';
import { LessonsModule } from './lessons/lessons.module';
import { CourseModulesModule } from './modules/module.module';
import { QuizzesModule } from './quizzes/quiz.module';
import { LiveSessionsModule } from './live-sessions/live-session.module';
import { InstructorsModule } from './instructors/instructors.module';
import { CourseCategoriesModule } from './course-categories/course-categories.module';

@Module({
  imports: [
    AnalyticsModule,
    AssignmentsModule,
    CertificatesModule,
    CoursesModule,
    DiscussionsModule,
    EnrollmentsModule,
    LessonsModule,
    CourseModulesModule,
    QuizzesModule,
    LiveSessionsModule,
    InstructorsModule,
    CourseCategoriesModule,
  ],
  exports: [
    AnalyticsModule,
    AssignmentsModule,
    CertificatesModule,
    CoursesModule,
    DiscussionsModule,
    EnrollmentsModule,
    LessonsModule,
    CourseModulesModule,
    QuizzesModule,
    LiveSessionsModule,
    InstructorsModule,
    CourseCategoriesModule,
  ],
})
export class ElearningModule {}