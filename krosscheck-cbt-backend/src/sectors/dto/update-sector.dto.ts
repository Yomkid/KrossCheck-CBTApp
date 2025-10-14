import { PartialType } from '@nestjs/mapped-types';
import { CreateSectorDto } from './create-sector.dto';
import { IsOptional } from 'class-validator';

export class UpdateSectorDto extends PartialType(CreateSectorDto) {
    // Override orgId to be explicitly optional for updates
    @IsOptional()
    orgId?: string; // orgId is optional and must be a string
}
