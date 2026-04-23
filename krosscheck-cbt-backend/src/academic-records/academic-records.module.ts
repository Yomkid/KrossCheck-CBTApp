import { Module } from '@nestjs/common';
import { SessionsModule } from './sessions/sessions.module';
import { TermsModule } from './terms/terms.module';
import { ClassesModule } from './classes/classes.module';
import { SubjectsModule } from './subjects/subjects.module';
import { StudentsModule } from './students/students.module';
import { EnrollmentsModule } from './enrollments/enrollments.module';
import { AssessmentTypesModule } from './assessment-types/assessment-types.module';
import { ScoresModule } from './scores/scores.module';
import { ResultsModule } from './results/results.module';

@Module({
    imports: [
        SessionsModule,
        TermsModule,
        ClassesModule,
        SubjectsModule,
        StudentsModule,
        EnrollmentsModule,
        AssessmentTypesModule,
        ScoresModule,
        ResultsModule,
    ],
})
export class AcademicRecordsModule { }