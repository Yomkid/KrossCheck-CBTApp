import { IsString, IsOptional } from 'class-validator';
import { CreateOrganizationDto } from './create-organization.dto';

export class RegisterOrgWithPlanDto extends CreateOrganizationDto {
    @IsString()
    planId: string;
}