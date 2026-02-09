import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { 
  IsString, IsOptional, IsDateString, IsBoolean, 
  IsNotEmpty, IsEnum, IsArray, IsNumber 
} from 'class-validator';

export enum CertificateStatus {
  ACTIVE = 'ACTIVE',
  REVOKED = 'REVOKED',
  EXPIRED = 'EXPIRED'
}

export class CreateCertificateDto {
  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  title: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  description?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  templateUrl?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  issuedBy?: string;
}

export class UpdateCertificateDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  title?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  description?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  templateUrl?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  issuedBy?: string;
}

export class IssueCertificateDto {
  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  userId: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  courseId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  pathId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  templateId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsDateString()
  expiresAt?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  customFields?: string[];
}

export class RevokeCertificateDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  reason?: string;
}

export class CertificateFilterDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  userId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  courseId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  pathId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  certificateCode?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsEnum(CertificateStatus)
  status?: CertificateStatus;
}

export class CertificateResponseDto {
  @ApiProperty()
  id: string;

  @ApiProperty()
  title: string;

  @ApiPropertyOptional()
  description?: string;

  @ApiPropertyOptional()
  templateUrl?: string;

  @ApiPropertyOptional()
  issuedBy?: string;

  @ApiPropertyOptional()
  orgId?: string;

  @ApiProperty()
  createdAt: Date;

  @ApiProperty()
  updatedAt: Date;
}

export class IssuedCertificateResponseDto {
  @ApiProperty()
  id: string;

  @ApiProperty()
  userId: string;

  @ApiPropertyOptional()
  courseId?: string;

  @ApiPropertyOptional()
  pathId?: string;

  @ApiProperty()
  certificateCode: string;

  @ApiPropertyOptional()
  templateId?: string;

  @ApiProperty()
  issuedAt: Date;

  @ApiPropertyOptional()
  expiresAt?: Date;

  @ApiProperty()
  status: string;

  @ApiPropertyOptional()
  revokedReason?: string;

  @ApiProperty()
  user: {
    id: string;
    email: string;
    firstName?: string;
    lastName?: string;
  };

  @ApiPropertyOptional()
  course?: {
    id: string;
    title: string;
  };

  @ApiPropertyOptional()
  path?: {
    id: string;
    title: string;
  };

  @ApiPropertyOptional()
  template?: {
    id: string;
    name: string;
    templateUrl?: string;
  };
}

export class CertificateTemplateDto {
  @ApiProperty()
  id: string;

  @ApiProperty()
  orgId: string;

  @ApiProperty()
  name: string;

  @ApiPropertyOptional()
  description?: string;

  @ApiPropertyOptional()
  templateUrl?: string;

  @ApiPropertyOptional()
  variables?: any;

  @ApiProperty()
  isDefault: boolean;

  @ApiProperty()
  createdAt: Date;

  @ApiProperty()
  updatedAt: Date;
}