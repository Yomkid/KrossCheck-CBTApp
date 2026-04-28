// /src/crosscheck/admission-years/admission-years.controller.ts
import {
    Controller,
    Get,
    Post,
    Put,
    Delete,
    Param,
    Body,
    Query,
    UseGuards,
    Patch,
} from '@nestjs/common';
import { AdmissionYearsService } from './admission-years.service';
import { CreateAdmissionYearDto } from '../dto/create-admission-year.dto';
import { UpdateAdmissionYearDto } from '../dto/update-admission-year.dto';
import { CreateGeneralCutoffDto } from '../dto/create-general-cutoff.dto';
import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard';
import { OrgContextGuard } from '../../auth/guards/org-context.guard';
import { PermissionsGuard } from '../../auth/guards/permissions.guard';

@Controller('crosscheck/admission-years')
@UseGuards(JwtAuthGuard)
export class AdmissionYearsController {
    constructor(private readonly admissionYearsService: AdmissionYearsService) { }

    @Get()
    async list() {
        return this.admissionYearsService.list();
    }

    @Get(':id')
    async findOne(@Param('id') id: string) {
        return this.admissionYearsService.findOne(id);
    }

    @Post()
    @UseGuards(OrgContextGuard, PermissionsGuard)
    async create(@Body() dto: CreateAdmissionYearDto) {
        return this.admissionYearsService.create(dto);
    }

    // Add to admission-years.controller.ts
    @Put(':id')
    @UseGuards(OrgContextGuard, PermissionsGuard)
    async update(
        @Param('id') id: string,
        @Body() dto: UpdateAdmissionYearDto,
    ) {
        return this.admissionYearsService.update(id, dto);
    }

    @Patch(':id/activate')
    @UseGuards(OrgContextGuard, PermissionsGuard)
    async activate(@Param('id') id: string) {
        return this.admissionYearsService.activate(id);
    }

    @Get(':id/cutoffs')
    async getGeneralCutoffs(@Param('id') id: string) {
        return this.admissionYearsService.getGeneralCutoffs(id);
    }

    @Post(':id/cutoffs')
    @UseGuards(OrgContextGuard, PermissionsGuard)
    async upsertGeneralCutoff(
        @Param('id') id: string,
        @Body() dto: CreateGeneralCutoffDto,
    ) {
        return this.admissionYearsService.upsertGeneralCutoff(id, dto);
    }
}