import { IsOptional, IsNumber, Min, Max, IsBoolean, IsInt } from 'class-validator';

export class UpdateHubSettingsDto {
    @IsOptional() @IsNumber() @Min(0) @Max(100)
    platformFeePercent?: number;

    @IsOptional() @IsNumber() @Min(0)
    verificationFee?: number;

    @IsOptional() @IsInt() @Min(1)
    autoReleaseAfterDays?: number;

    @IsOptional() @IsInt() @Min(0)
    maxRevisions?: number;

    @IsOptional() @IsInt() @Min(1)
    maxBidsPerRequest?: number;

    @IsOptional() @IsInt() @Min(1)
    requestExpiryDays?: number;

    @IsOptional() @IsBoolean()
    allowPublicStore?: boolean;

    @IsOptional() @IsBoolean()
    allowOpenRequests?: boolean;
}