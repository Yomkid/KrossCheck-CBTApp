// /src/crosscheck/crosscheck.module.ts
import { Module } from '@nestjs/common';
import { PrismaModule } from '../prisma/prisma.module';

// Controllers
import { CrosscheckController } from './crosscheck.controller';
import { SubjectsController } from './subjects/subjects.controller';
import { CoursesController } from './courses/courses.controller';
import { StatusController } from './status/status.controller';
import { AdmissionYearsController } from './admission-years/admission-years.controller';
import { SchoolsController } from './schools/schools.controller';
import { ProfilesController } from './profiles/profiles.controller';

// Services
import { PublicService } from './public/public.service';
import { SubjectsService } from './subjects/subjects.service';
import { CoursesService } from './courses/courses.service';
import { StatusService } from './status/status.service';
import { AdmissionYearsService } from './admission-years/admission-years.service';
import { SchoolsService } from './schools/schools.service';
import { ProfilesService } from './profiles/profiles.service';
import { BulkUploadController } from './bulk/bulk-upload.controller';
import { BulkUploadService } from './bulk/bulk-upload.service';
import { MulterModule } from '@nestjs/platform-express';

@Module({
  imports: [
    PrismaModule,
    MulterModule.register({ limits: { fileSize: 5 * 1024 * 1024 } }), // 5MB max
  ],
  controllers: [
    CrosscheckController,
    SubjectsController,
    CoursesController,
    StatusController,
    AdmissionYearsController,
    SchoolsController,
    ProfilesController,
    BulkUploadController,
  ],
  providers: [
    PublicService,
    SubjectsService,
    CoursesService,
    StatusService,
    AdmissionYearsService,
    SchoolsService,
    ProfilesService,
    BulkUploadService,
  ],
  exports: [
    PublicService,
    SubjectsService,
    CoursesService,
    AdmissionYearsService,
    SchoolsService,
    BulkUploadService,
  ],
})
export class CrossCheckModule {}